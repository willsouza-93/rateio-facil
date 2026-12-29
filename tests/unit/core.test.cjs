const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parseMoneyCents, itemCents, validateItem, splitCents, getSummary, getPaymentPlan, removeParticipant, decodeState, money} = require('../../rateio-core');
const item = (id, value, type='rateio', owner='') => ({id, name:id, value, type, owner, notes:''});
const note = (id, payer, items) => ({id, name:id, payer, items});
const sum = values => values.reduce((a,b)=>a+b,0);

for (const [input,expected] of [
  ['12,90',1290],['12.90',1290],['R$ 1.234,56',123456],['1.234',123400],
  ['0',0],['0,01',1],['12,9',1290],['  20  ',2000],['0.02',2],['999.999.999,99',99999999999]
]) test('parse válido: '+input,()=>assert.equal(parseMoneyCents(input),expected));
for (const input of ['', 'abc', '1e3', 'Infinity', '-10', '1,234', '1.2.3', '12,90x', '1 2', '1.000.000.000,00', null]) {
  test('rejeita valor inválido: '+input,()=>assert.equal(parseMoneyCents(input),null));
}
test('validação de criação/edição: zero nomeado, dono, tipo e valor obrigatório',()=>{
  assert.equal(validateItem(item('Grátis','0'),['Ana']),null);
  assert.ok(validateItem(item('','0'),['Ana']));
  assert.ok(validateItem(item('A',''),['Ana']));
  assert.ok(validateItem(item('A','-1'),['Ana']));
  assert.ok(validateItem(item('A','2','pessoal','Bia'),['Ana']));
  assert.ok(validateItem(item('A','2','outro'),['Ana']));
  assert.equal(validateItem(item('A','2','pessoal','Ana'),['Ana']),null);
});
test('rateio de R$ 100/3: cada centavo e transferência conferem',()=>{
  const s=getSummary([note('n','Ana',[item('i','100,00')])],['Ana','Bia','Caio']);
  assert.deepEqual(s.shares,[3334,3333,3333]);
  assert.equal(s.settlements[0].balance,-6666);
  assert.deepEqual(getPaymentPlan(s.settlements),[{from:'Bia',to:'Ana',amount:3333},{from:'Caio',to:'Ana',amount:3333}]);
  assert.equal(s.invoiceTotal,10000);
  assert.equal(money(s.shares[0]).replace(/\s/g,' '),'R$ 33,34');
});
test('rateio R$ 0,02/3 não cria centavos',()=>{
  assert.deepEqual(splitCents(2,3),[1,1,0]);
  const s=getSummary([note('n','Caio',[item('i','0,02')])],['Ana','Bia','Caio']);
  assert.equal(sum(s.settlements.map(x=>x.total)),2);
  assert.equal(sum(getPaymentPlan(s.settlements).map(x=>x.amount)),2);
});
test('itens pessoais, múltiplas notas e pagadores',()=>{
  const s=getSummary([note('n','A',[item('i','30')]),note('m','B',[item('j','6','pessoal','C')])],['A','B','C']);
  assert.deepEqual(s.settlements.map(x=>[x.total,x.alreadyPaid,x.balance]),[[1000,3000,-2000],[1000,600,400],[1600,0,1600]]);
  assert.deepEqual(getPaymentPlan(s.settlements),[{from:'B',to:'A',amount:400},{from:'C',to:'A',amount:1600}]);
});
test('estado vazio e nomes reservados JavaScript',()=>{
  assert.deepEqual(getSummary([],[]).settlements,[]);
  const s=getSummary([note('n','__proto__',[item('i','1','pessoal','constructor')])],['__proto__','constructor']);
  assert.deepEqual(s.settlements.map(x=>x.balance),[-100,100]);
});
test('remover pessoa preserva itens compartilhados de outras notas',()=>{
  const notes=[note('n','Ana',[item('a','3','rateio','Bia'),item('b','2','pessoal','Bia'),item('c','1','pessoal','Ana')]),note('m','Bia',[item('d','1')])];
  assert.deepEqual(removeParticipant(notes,'Bia').map(n=>[n.id,n.items.map(i=>i.id)]),[['n',['a','c']]]);
});
test('migração: remove dono fantasma sem perder itens e mantém valores históricos vazios/negativos',()=>{
  const state={people:['Ana','Bia'],notes:[note('n','Ana',[item('i','10','rateio','Bia'),item('j',''),item('k','-1,00')])],activeNoteId:'missing',expandedNotes:['missing','n']};
  const migrated=decodeState(JSON.stringify(state));
  assert.equal(migrated.notes[0].items[0].owner,'');
  assert.equal(migrated.notes[0].items.length,3);
  assert.equal(migrated.activeNoteId,'n');
  assert.deepEqual(migrated.expandedNotes,['n']);
  assert.equal(itemCents(''),0);
  assert.equal(itemCents('-1,00'),-100);
});
for(const raw of ['{','null','[]','{"people":[],"notes":[null]}','{"people":["A","a"],"notes":[]}']) {
  test('estado inválido rejeitado: '+raw,()=>assert.throws(()=>decodeState(raw)));
}
test('não aceita nota sem pagador, itens inválidos ou dono inexistente',()=>{
  for(const n of [note('n','B',[item('x','1')]),note('n','A',[item('x','abc')]),note('n','A',[item('x','1','pessoal','B')])]){
    assert.throws(()=>decodeState(JSON.stringify({people:['A'],notes:[n]})));
  }
});
test('limite agregado evita perda de precisão',()=>{
  assert.throws(()=>getSummary([note('n','A',[item('x','999.999.999,99'),item('y','0,01')])],['A']),/limite/);
});
test('1000 cenários determinísticos: conservação de dinheiro, acerto integral, diferença de cotas <=1 centavo',()=>{
  let seed=1729;
  const rand=max=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%max};
  for(let scenario=0;scenario<1000;scenario++){
    const people=Array.from({length:1+rand(8)},(_,i)=>'P'+i);
    const notes=Array.from({length:1+rand(5)},(_,n)=>note('n'+n,people[rand(people.length)],Array.from({length:1+rand(8)},(_,i)=>{
      const cents=rand(100001);
      return item(n+'-'+i,(cents/100).toFixed(2),rand(2)?'rateio':'pessoal',people[rand(people.length)]);
    })));
    const s=getSummary(notes,people);
    assert.equal(sum(s.settlements.map(x=>x.total)),s.invoiceTotal);
    assert.equal(sum(s.settlements.map(x=>x.alreadyPaid)),s.invoiceTotal);
    assert.equal(sum(s.shares),s.sharedTotal);
    assert.ok(Math.max(...s.shares)-Math.min(...s.shares)<=1);
    const balances=new Map(s.settlements.map(x=>[x.person,x.balance]));
    for(const payment of getPaymentPlan(s.settlements)){
      assert.ok(Number.isInteger(payment.amount)&&payment.amount>0);
      assert.notEqual(payment.from,payment.to);
      balances.set(payment.from,balances.get(payment.from)-payment.amount);
      balances.set(payment.to,balances.get(payment.to)+payment.amount);
    }
    assert.ok([...balances.values()].every(v=>v===0),'cenário '+scenario);
  }
});
