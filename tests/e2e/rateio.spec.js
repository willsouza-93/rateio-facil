const {test,expect}=require('@playwright/test');
const KEY='rateio_facil_state_v1';
const TUTORIAL='rateio_facil_tutorial_done_v1';
const brl=value=>new RegExp('R\\$\\s*'+value.replace('.','\\.'));
const nameField=page=>page.getByRole('textbox',{name:'Item',exact:true});
const valueField=page=>page.getByRole('textbox',{name:'Valor',exact:true});
const peopleDialog=page=>page.getByRole('dialog',{name:'Gerenciar pessoas'});
async function settled(page){
  await expect.poll(()=>page.evaluate(()=>document.body.getAttribute('aria-busy'))).toBeNull();
}
async function acceptDialog(page,button,expected){
  const handled=page.waitForEvent('dialog').then(async d=>{
    const message=d.message();await d.accept();
    if(expected)expect(message).toContain(expected);
  });
  await Promise.all([handled,button.click()]);
  await settled(page);
}
async function openApp(page){
  await page.addInitScript(key=>localStorage.setItem(key,'1'),TUTORIAL);
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Rateio: divisão + itens pessoais'})).toBeVisible();
}
async function people(page,names,{rejected=false}={}){
  await page.getByRole('button',{name:'Gerenciar pessoas'}).click();
  for(const name of names){
    await peopleDialog(page).getByRole('textbox',{name:'Nome da pessoa'}).fill(name);
    await peopleDialog(page).getByRole('button',{name:'Adicionar pessoa'}).click();
    await settled(page);
    if(!rejected)await expect(page.getByTestId('person-row').filter({hasText:name})).toBeVisible();
  }
  await peopleDialog(page).getByRole('button',{name:'Fechar'}).click();
}
async function note(page,name,payer){
  await page.getByRole('textbox',{name:'Nome da nota'}).fill(name);
  await page.getByRole('combobox',{name:'Quem pagou essa nota?'}).selectOption(payer);
  await page.getByRole('button',{name:'Adicionar nota'}).click();
  await settled(page);
  await expect(page.getByTestId('note-row').filter({hasText:name})).toBeVisible();
}
async function item(page,name,value,owner){
  await nameField(page).fill(name);
  await valueField(page).fill(value);
  if(owner){
    await page.getByRole('combobox',{name:'Destino',exact:true}).selectOption('pessoal');
    await page.getByRole('combobox',{name:'Dono do item'}).selectOption(owner);
  }
  await page.getByRole('button',{name:'Salvar item'}).click();
  await settled(page);
  await expect(page.getByTestId('item-row').filter({hasText:name})).toBeVisible();
}
async function basic(page){
  await openApp(page);
  await people(page,['Ana','Bia','Caio']);
  await note(page,'Mercado','Ana');
}
test('fluxo funcional: bloqueios iniciais, notas, rateio, centavos, plano e relatório',async({page})=>{
  await openApp(page);
  await expect(page.getByRole('button',{name:'Adicionar nota'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Salvar item'})).toBeDisabled();
  await people(page,['Ana','Bia','Caio']);
  await note(page,'Mercado','Ana');
  await item(page,'Compra','100,00');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('100,00'));
  await expect(page.getByTestId('sharedShare')).toHaveText(/33,33.*33,34/);
  await expect(page.getByTestId('person-summary').filter({hasText:'Ana'})).toContainText(brl('66,66'));
  await expect(page.getByTestId('paymentPlan')).toContainText(/Bia paga.*33,33.*Ana/);
  await expect(page.getByTestId('paymentPlan')).toContainText(/Caio paga.*33,33.*Ana/);
  await note(page,'Padaria','Bia');
  await item(page,'Doce','12.90','Caio');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('112,90'));
  await expect(page.getByTestId('person-summary').filter({hasText:'Caio'})).toContainText(brl('46,23'));
  await page.emulateMedia({media:'print'});
  await expect(page.getByTestId('printArea')).toBeVisible();
  await expect(page.getByTestId('printArea')).toContainText(brl('112,90'));
  await expect(page.getByTestId('printArea')).toContainText('Doce');
});
test('remover participante preserva item compartilhado e remove apenas os pessoais relacionados',async({page})=>{
  // Bia is first, the old default owner for every shared item.
  await openApp(page);
  await people(page,['Bia','Ana','Caio']);
  await note(page,'Mercado','Ana');
  await item(page,'Compartilhado','20');
  await item(page,'Pessoal','5','Bia');
  await page.getByRole('button',{name:'Gerenciar pessoas'}).click();
  await acceptDialog(page,page.getByTestId('person-row').filter({hasText:'Bia'}).getByRole('button',{name:'Remover'}));
  await peopleDialog(page).getByRole('button',{name:'Fechar'}).click();
  await expect(page.getByTestId('itemsList')).toContainText('Compartilhado');
  await expect(page.getByTestId('item-row')).toHaveCount(1);
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('20,00'));
  await page.reload();
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('20,00'));
});
test('nomes com apóstrofos e HTML são texto; editar pessoa preserva foco e vínculos',async({page})=>{
  const payload="D'Ávila <img src=x onerror=alert(1)>";
  await openApp(page);
  page.on('dialog',async dialog=>{await dialog.dismiss();throw Error('Diálogo inesperado: '+dialog.message())});
  await people(page,[payload,'Bia']);
  await note(page,'Mercado',payload);
  await item(page,'Compra','10');
  await page.getByRole('button',{name:'Gerenciar pessoas'}).click();
  const row=page.getByTestId('person-row').filter({hasText:payload});
  await expect(row).toBeVisible();
  await row.getByRole('button',{name:'Editar'}).click();
  const field=page.getByTestId('person-edit').getByRole('textbox',{name:'Nome da pessoa'});
  await field.fill('');
  await field.pressSequentially("D'Ávila");
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("D'Ávila");
  await page.getByTestId('person-edit').getByRole('button',{name:'Salvar'}).click();
  await settled(page);
  await peopleDialog(page).getByRole('button',{name:'Fechar'}).click();
  await expect(page.getByTestId('notesList')).toContainText("D'Ávila");
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
  await expect(page.getByTestId('itemsList').getByRole('img')).toHaveCount(0);
});
test('validação idêntica na inclusão e edição, mudança de destino e edição sem perder foco',async({page})=>{
  await basic(page);
  await nameField(page).fill('Compra');
  for(const invalid of ['abc','1e3','-10','']){
    await valueField(page).fill(invalid);
    await acceptDialog(page,page.getByRole('button',{name:'Salvar item'}),'valor válido');
    await expect(page.getByTestId('item-row')).toHaveCount(0);
  }
  await item(page,'Compra','12.90');
  await page.getByTestId('item-row').getByRole('button',{name:'Editar'}).click();
  const edit=page.getByTestId('item-edit');
  const field=edit.getByRole('textbox',{name:'Nome'});
  await field.fill('');
  await field.pressSequentially('Carvão');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Carvão');
  await edit.getByRole('textbox',{name:'Valor'}).fill('abc');
  await acceptDialog(page,edit.getByRole('button',{name:'Salvar'}),'valor válido');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('12,90'));
  await edit.getByRole('textbox',{name:'Valor'}).fill('15,50');
  await edit.getByRole('combobox',{name:'Destino'}).selectOption('pessoal');
  await expect(edit.getByRole('combobox',{name:'Dono'})).toBeEnabled();
  await edit.getByRole('combobox',{name:'Dono'}).selectOption('Bia');
  await edit.getByRole('button',{name:'Salvar'}).click();
  await settled(page);
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('15,50'));
  await expect(page.getByTestId('sharedTotal')).toHaveText(brl('0,00'));
  await expect(page.getByTestId('item-row')).toContainText('Carvão');
  await expect(page.getByTestId('item-row')).toContainText('Bia');
});
test('editar nota sem perder foco, manter pagador escolhido, excluir e resetar',async({page})=>{
  await basic(page);
  await item(page,'Compra','12,50');
  await page.getByTestId('note-row').getByRole('button',{name:'Editar'}).click();
  const edit=page.getByTestId('note-edit');
  const field=edit.getByRole('textbox',{name:'Nome da nota'});
  await field.fill('');
  await field.pressSequentially('Novo mercado');
  await expect(field).toBeFocused();
  await edit.getByRole('combobox',{name:'Pagador'}).selectOption('Bia');
  await edit.getByRole('button',{name:'Salvar'}).click();
  await settled(page);
  await expect(page.getByTestId('note-row')).toContainText('Novo mercado');
  await expect(page.getByTestId('note-row')).toContainText('Bia');
  await page.getByRole('combobox',{name:'Quem pagou essa nota?'}).selectOption('Caio');
  await page.getByTestId('details').getByRole('button',{name:'Retrair'}).click();
  await expect(page.getByRole('combobox',{name:'Quem pagou essa nota?'})).toHaveValue('Caio');
  await acceptDialog(page,page.getByTestId('note-row').getByRole('button',{name:'Remover'}));
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('0,00'));
  await expect(page.getByRole('button',{name:'Salvar item'})).toBeDisabled();
  await acceptDialog(page,page.getByRole('button',{name:'Limpar tudo'}));
  await page.reload();
  await expect(page.getByRole('button',{name:'Adicionar nota'})).toBeDisabled();
});
test('persistência entre abas: sincroniza participantes e recarregamento',async({page,context})=>{
  await openApp(page);
  await people(page,['Ana']);
  const second=await context.newPage();
  await second.goto('/');
  await people(second,['Bia']);
  await expect(page.getByRole('combobox',{name:'Quem pagou essa nota?'})).toHaveValue('Ana');
  await expect(page.getByTestId('storageWarning')).toContainText('outra aba');
  await note(page,'Mercado','Bia');
  await expect(second.getByTestId('note-row')).toContainText('Mercado');
  await second.reload();
  await expect(second.getByTestId('note-row')).toContainText('Bia');
});
test('localStorage inválido não derruba app nem sobrescreve dados originais',async({page})=>{
  await page.addInitScript(({key,tutorial})=>{
    localStorage.setItem(tutorial,'1');
    localStorage.setItem(key,'{"people":[],"notes":[null]}');
  },{key:KEY,tutorial:TUTORIAL});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await expect(page.getByTestId('storageWarning')).toContainText('Dados salvos inválidos');
  await people(page,['Ana']);
  expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBe('{"people":[],"notes":[null]}');
  expect(errors).toEqual([]);
});
test('localStorage indisponível mantém sessão funcional e alerta',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}});
  });
  await page.goto('/');
  await page.getByRole('dialog',{name:'Gerenciar pessoas'}).getByRole('button',{name:'Finalizar'}).click();
  await expect(page.getByTestId('storageWarning')).toContainText('Armazenamento indisponível');
  await people(page,['Ana']);
  await note(page,'Mercado','Ana');
  await item(page,'Compra','10,00');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
});
test('acessibilidade: diálogo nomeado, foco inicial, Tab, Escape e retorno de foco',async({page})=>{
  await openApp(page);
  const button=page.getByRole('button',{name:'Gerenciar pessoas'});
  await button.click();
  const field=peopleDialog(page).getByRole('textbox',{name:'Nome da pessoa'});
  await expect(field).toBeFocused();
  await peopleDialog(page).getByRole('button',{name:'Adicionar pessoa'}).focus();
  await page.keyboard.press('Tab');
  await expect(peopleDialog(page).getByRole('button',{name:'Fechar'})).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(peopleDialog(page).getByRole('button',{name:'Adicionar pessoa'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(peopleDialog(page)).toBeHidden();
  await expect(button).toBeFocused();
  await page.getByRole('button',{name:'Ver tutorial'}).click();
  await expect(page.getByRole('dialog',{name:'Gerenciar pessoas'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Ver tutorial'})).toBeFocused();
});
test('responsividade: sem overflow horizontal, inclusive tutorial e textos longos',async({page})=>{
  await basic(page);
  await item(page,'X'.repeat(100),'123,45');
  for(const width of [320,390,768,1100,1101,1201,1280,1440]){
    await page.setViewportSize({width,height:780});
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.setViewportSize({width:320,height:568});
  await page.getByRole('button',{name:'Ver tutorial'}).click();
  const bounds=await page.getByRole('dialog',{name:'Gerenciar pessoas'}).boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(320);
});
test('PWA offline: recarrega shell e dados persistidos',async({page,context,browserName},testInfo)=>{
  test.skip(browserName!=='chromium'||testInfo.project.name.includes('mobile'),'Teste offline dedicado ao Chromium desktop');
  await basic(page);
  await item(page,'Offline','7,50');
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('7,50'));
  await item(page,'Mais um','2,50');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('10,00'));
  await context.setOffline(false);
});
test('aba desatualizada: bloqueia sobrescrita e sinaliza conflito',async({page,context})=>{
  // Simulates a suspended tab which has not yet processed storage events.
  await page.addInitScript(()=>window.addEventListener('storage',e=>e.stopImmediatePropagation(),true));
  await openApp(page);
  await people(page,['Ana']);
  const second=await context.newPage();
  await second.goto('/');
  await people(second,['Bia']);
  await people(page,['Caio'],{rejected:true});
  await expect(page.getByTestId('storageWarning')).toContainText('alteração atual não foi salva');
  const persisted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
  expect(persisted.people).toEqual(['Ana','Bia']);
  await people(page,['Caio']);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).people,KEY)).toEqual(['Ana','Bia','Caio']);
});
test('falha ao gravar: avisa que a sessão não foi persistida e mantém dados em memória',async({page})=>{
  // WebKit's native Storage proxy may bypass prototype overrides.
  // Replace only this page's storage accessor with a fault-injection adapter.
  await page.addInitScript(key=>{
    const actual=window.localStorage;
    const adapter={
      getItem:k=>actual.getItem(k),
      setItem:(k,v)=>{
        if(k===key)throw new DOMException('quota','QuotaExceededError');
        return actual.setItem(k,v);
      }
    };
    Object.defineProperty(window,'localStorage',{configurable:true,get:()=>adapter});
  },KEY);
  await openApp(page);
  expect(await page.evaluate(key=>{
    try{localStorage.setItem(key,'probe');return 'unexpected success'}
    catch(error){return error.name}
  },KEY)).toBe('QuotaExceededError');
  await people(page,['Ana']);
  await expect(page.getByTestId('storageWarning')).toContainText('Não foi possível salvar');
  await note(page,'Mercado','Ana');
  await item(page,'Compra','3,50');
  await expect(page.getByTestId('invoiceTotal')).toHaveText(brl('3,50'));
  expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBeNull();
});

test('PWA: primeira ativação não recarrega a página durante o uso',async({page})=>{
  await page.addInitScript(()=>{
    sessionStorage.setItem('qa_navigation_count',String(Number(sessionStorage.getItem('qa_navigation_count')||0)+1));
  });
  await openApp(page);
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await people(page,['Ana']);
  await note(page,'Mercado','Ana');
  await item(page,'Compra','1,00');
  expect(await page.evaluate(()=>Number(sessionStorage.getItem('qa_navigation_count')))).toBe(1);
});
