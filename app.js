import { money, itemCents } from './src/domain/money.mjs';
import { validateItem, removeParticipant } from './src/domain/ledger.mjs';
import { getSummary as summarize, getPaymentPlan } from './src/domain/settlement.mjs';
import { decodeState } from './src/infrastructure/state-codec.mjs';
import { canRebaseDrafts } from './src/application/drafts.mjs';

let people=[], notes=[], activeNoteId=null, editingItem=null, editingNote=null, editingPerson=null, expandedNotes=new Set();
const els={managePeopleButton:document.getElementById('managePeopleButton'),tutorialButton:document.getElementById('tutorialButton'),installButton:document.getElementById('installButton'),installHintBanner:document.getElementById('installHintBanner'),installNeverShowAgain:document.getElementById('installNeverShowAgain'),installBannerAction:document.getElementById('installBannerAction'),installBannerDismiss:document.getElementById('installBannerDismiss'),installModal:document.getElementById('installModal'),closeInstallModal:document.getElementById('closeInstallModal'),updateBanner:document.getElementById('updateBanner'),updateNowButton:document.getElementById('updateNowButton'),tutorialOverlay:document.getElementById('tutorialOverlay'),tutorialHighlight:document.getElementById('tutorialHighlight'),tutorialCard:document.getElementById('tutorialCard'),tutorialTitle:document.getElementById('tutorialTitle'),tutorialDescription:document.getElementById('tutorialDescription'),tutorialBackButton:document.getElementById('tutorialBackButton'),tutorialNextButton:document.getElementById('tutorialNextButton'),tutorialFinishButton:document.getElementById('tutorialFinishButton'),peopleModal:document.getElementById('peopleModal'),closePeopleModal:document.getElementById('closePeopleModal'),newPersonName:document.getElementById('newPersonName'),addPersonButton:document.getElementById('addPersonButton'),peopleList:document.getElementById('peopleList'),noPeopleAlertNotes:document.getElementById('noPeopleAlertNotes'),noteName:document.getElementById('noteName'),notePayer:document.getElementById('notePayer'),addNoteButton:document.getElementById('addNoteButton'),notesList:document.getElementById('notesList'),noNoteAlert:document.getElementById('noNoteAlert'),currentNoteBox:document.getElementById('currentNoteBox'),form:document.getElementById('itemForm'),name:document.getElementById('itemName'),value:document.getElementById('itemValue'),type:document.getElementById('itemType'),owner:document.getElementById('itemOwner'),notes:document.getElementById('itemNotes'),saveButton:document.getElementById('saveButton'),clearFormButton:document.getElementById('clearFormButton'),printButton:document.getElementById('printButton'),resetButton:document.getElementById('resetButton'),itemsList:document.getElementById('itemsList'),invoiceTotal:document.getElementById('invoiceTotal'),sharedTotal:document.getElementById('sharedTotal'),sharedShare:document.getElementById('sharedShare'),paymentPlan:document.getElementById('paymentPlan'),peopleSummary:document.getElementById('peopleSummary'),details:document.getElementById('details'),printArea:document.getElementById('printArea')};
const STORAGE_KEY='rateio_facil_state_v1';
const createId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
function escapeHtml(text){return String(text??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;')}
function getActiveNote(){return notes.find(n=>n.id===activeNoteId)||null}
function flattenItems(){return notes.flatMap(note=>note.items.map(item=>({...item,noteId:note.id,noteName:note.name,payer:note.payer})))}

let storageBaseline=null, storageBlocked=false, storageUnavailable=false, mutationSnapshot=null, notePayerTouched=false;
function storageWarning(message, offerDiscard=false){
  for(const id of ['storageWarning','peopleStorageWarning']){
    const banner=document.getElementById(id);
    banner.textContent=message;banner.hidden=!message;
  }
  for(const id of ['discardRemoteDrafts','discardPeopleDrafts'])
    document.getElementById(id).hidden=!offerDiscard;
}
function readPreference(key){try{return localStorage.getItem(key)}catch{return null}}
function writePreference(key,value){try{localStorage.setItem(key,value)}catch{/* Preferences are optional. */}}
function currentState(){return {people,notes,activeNoteId,expandedNotes:[...expandedNotes]}}
function applyState(state){
  ({people,notes,activeNoteId}=state);
  expandedNotes=new Set(state.expandedNotes);
  editingItem=editingNote=editingPerson=null;
}
function captureDrafts(){
  const item={noteId:activeNoteId,name:els.name.value,value:els.value.value,type:els.type.value,
    owner:els.owner.value,notes:els.notes.value};
  item.dirty=Boolean(item.name||item.value||item.notes||item.type==='pessoal');
  const note={name:els.noteName.value,payer:els.notePayer.value,payerTouched:notePayerTouched};
  note.dirty=Boolean(note.name||note.payerTouched);
  return {item,note,newPersonName:els.newPersonName.value,
    editingItem:editingItem&&{...editingItem},editingNote:editingNote&&{...editingNote},
    editingPerson:editingPerson&&{...editingPerson}};
}
function hasDrafts(drafts){
  return Boolean(drafts.item.dirty||drafts.note.dirty||drafts.newPersonName||
    drafts.editingItem||drafts.editingNote||drafts.editingPerson);
}
function hasUnpersistedData(){
  try{
    const baseline=decodeState(storageBaseline);
    return JSON.stringify([people,notes])!==JSON.stringify([baseline.people,baseline.notes]);
  }catch{return Boolean(people.length||notes.length)}
}
function renderSyncedState(state,drafts=null){
  applyState(state);
  if(drafts){
    if(drafts.item.dirty)activeNoteId=drafts.item.noteId;
    editingItem=drafts.editingItem;editingNote=drafts.editingNote;editingPerson=drafts.editingPerson;
  }
  els.name.value=drafts?.item.name??'';els.value.value=drafts?.item.value??'';
  els.type.value=drafts?.item.type??'rateio';els.notes.value=drafts?.item.notes??'';
  els.noteName.value=drafts?.note.name??'';els.newPersonName.value=drafts?.newPersonName??'';
  notePayerTouched=Boolean(drafts?.note.payerTouched);
  renderAll(false);renderPeopleList();
  els.notePayer.value=people.includes(drafts?.note.payer)?drafts.note.payer:people[0]??'';
  els.owner.value=people.includes(drafts?.item.owner)?drafts.item.owner:people[0]??'';
}
function loadState(){
  try{storageBaseline=localStorage.getItem(STORAGE_KEY)}
  catch{storageUnavailable=true;storageWarning('Armazenamento indisponível. Os dados desta sessão não serão salvos.');return}
  try{applyState(decodeState(storageBaseline));storageBlocked=false}
  catch{storageBlocked=true;storageWarning('Dados salvos inválidos. Os dados originais foram preservados. Para começar de novo, use Limpar tudo após confirmar.');}
}
function deferSync(message='Há alterações em outra aba. Seus rascunhos foram preservados. Ao salvar, as alterações compatíveis serão sincronizadas.'){
  storageWarning(message,true);
}
function discardIncomingDrafts(){
  try{
    const current=localStorage.getItem(STORAGE_KEY), next=decodeState(current);
    if(!confirm('Descartar todos os rascunhos e alterações locais não salvas e carregar os dados da outra aba?'))return;
    // Read again after confirmation, since an older tab may have written meanwhile.
    const latest=localStorage.getItem(STORAGE_KEY);
    const state=latest===current?next:decodeState(latest);
    storageBaseline=latest;storageBlocked=false;
    renderSyncedState(state);
    storageWarning('Dados atualizados por outra aba. Rascunhos descartados após confirmação.');
  }catch{
    deferSync('Não foi possível carregar a atualização da outra aba. Os dados locais foram preservados.');
  }
}
function prepareMutation(action){
  if(storageUnavailable||action===discardIncomingDrafts)return true;
  let current;
  try{current=localStorage.getItem(STORAGE_KEY)}catch{return true}
  if(current===storageBaseline)return true;

  const drafts=captureDrafts(), dirty=hasDrafts(drafts);
  let next;
  try{next=decodeState(current)}catch{
    deferSync('Dados da outra aba inválidos. A alteração atual não foi salva; os rascunhos foram preservados.');
    return false;
  }
  // Never silently replace data that only exist in memory after a failed write.
  if(hasUnpersistedData()||(dirty&&!canRebaseDrafts(currentState(),next,drafts))){
    deferSync('Conflito com alterações de outra aba. A alteração atual não foi salva. Seus rascunhos foram preservados; cancele a edição conflitante ou descarte os rascunhos para atualizar.');
    return false;
  }
  storageBaseline=current;storageBlocked=false;
  renderSyncedState(next,drafts);
  // Only submit a draft after safely rebasing it. A stale destructive or
  // navigation click must be repeated against the fresh state.
  if(dirty&&draftSaveActions.has(action)){
    storageWarning('Dados atualizados por outra aba. Seus rascunhos foram preservados.');
    return true;
  }
  storageWarning('Os dados mudaram em outra aba. A alteração atual não foi salva. Confira os dados antes de tentar novamente.');
  return false;
}
function saveState({reset=false}={}){
  if(storageUnavailable)return true;
  if(storageBlocked&&!reset){
    storageWarning('Dados originais preservados. Alterações nesta sessão não serão salvas. Use Limpar tudo somente se desejar descartá-los.');
    return true;
  }
  try{
    const current=localStorage.getItem(STORAGE_KEY);
    if(current!==storageBaseline){
      // Optimistic fallback: the change may arrive after preflight (older
      // tabs and browsers without Web Locks). Roll back the local mutation
      // before rendering, retaining the exact draft for a later attempt.
      if(mutationSnapshot)renderSyncedState(mutationSnapshot.state,mutationSnapshot.drafts);
      deferSync('Os dados mudaram em outra aba. A alteração atual não foi salva. Seus rascunhos foram preservados; tente novamente.');
      return false;
    }
    const next=JSON.stringify(currentState());
    localStorage.setItem(STORAGE_KEY,next);
    storageBaseline=next;storageBlocked=false;storageWarning('');
    return true;
  }catch{
    storageWarning('Não foi possível salvar. As alterações estão apenas nesta sessão; mantenha esta aba aberta.');
    return false;
  }
}
function syncFromStorage(){
  if(storageUnavailable||mutationPending||mutationSnapshot)return;
  try{
    const current=localStorage.getItem(STORAGE_KEY);
    if(current===storageBaseline)return;
    // Do not replace the DOM, current note, selected options or editing
    // models while the user has a draft, even for remote UI-only changes.
    const drafts=captureDrafts();
    if(hasDrafts(drafts)||hasUnpersistedData()){deferSync();return}
    const next=decodeState(current);
    storageBaseline=current;storageBlocked=false;
    renderSyncedState(next,drafts);
    storageWarning('Dados atualizados por outra aba. Confira as informações antes de continuar.');
  }catch{
    deferSync('Não foi possível carregar a atualização da outra aba. Os dados originais foram preservados.');
  }
}
window.addEventListener('storage',e=>{
  if(e.key===STORAGE_KEY||e.key===null)syncFromStorage();
});
function refreshPeopleSelects(){
  const options=people.map(p=>`<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
  for(const select of [els.notePayer,els.owner]){
    const selected=select.value;
    select.innerHTML=options;
    if(people.includes(selected))select.value=selected;
  }
  els.notePayer.disabled=people.length===0;els.addNoteButton.disabled=people.length===0;els.noPeopleAlertNotes.style.display=people.length===0?'block':'none';
}
function setItemFormEnabled(enabled){[els.name,els.value,els.type,els.notes,els.saveButton,els.clearFormButton].forEach(f=>f.disabled=!enabled); if(!enabled){els.owner.disabled=true;els.form.classList.add('disabled');els.noNoteAlert.style.display='block';els.currentNoteBox.style.display='none'}else{els.owner.disabled=els.type.value==='rateio';els.form.classList.remove('disabled');els.noNoteAlert.style.display='none';els.currentNoteBox.style.display='block'}}
function clearForm(){els.name.value='';els.value.value='';els.type.value='rateio';els.owner.value=people[0]||'';els.owner.disabled=true;els.notes.value='';if(notes.length>0)els.name.focus()}
function addPerson(){const name=els.newPersonName.value.trim(); if(!name){els.newPersonName.focus();return} if(people.some(p=>p.toLowerCase()===name.toLowerCase())){alert('Essa pessoa já existe.');return} people.push(name); els.newPersonName.value=''; renderAll(); renderPeopleList()}
function startEditPerson(name){editingPerson={original:name,name};renderPeopleList();els.peopleList.querySelector('[data-field=name]')?.focus()} function updatePersonEdit(value){editingPerson={...editingPerson,name:value}} function cancelEditPerson(){editingPerson=null;renderPeopleList();syncFromStorage()}
function savePersonEdit(){if(!editingPerson)return; const newName=editingPerson.name.trim(); if(!newName)return; if(people.some(p=>p!==editingPerson.original&&p.toLowerCase()===newName.toLowerCase())){alert('Essa pessoa já existe.');return} const old=editingPerson.original; people=people.map(p=>p===old?newName:p); notes=notes.map(n=>({...n,payer:n.payer===old?newName:n.payer,items:n.items.map(i=>({...i,owner:i.owner===old?newName:i.owner}))})); editingPerson=null; editingNote=editingItem=null; renderAll(); renderPeopleList()}
function removePerson(name){const used=notes.some(n=>n.payer===name||n.items.some(i=>i.type==='pessoal'&&i.owner===name)); if(used&&!confirm(`"${name}" já está em notas ou itens. Remover também apagará as notas/itens relacionados. Continuar?`))return; people=people.filter(p=>p!==name); notes=removeParticipant(notes,name);expandedNotes=new Set([...expandedNotes].filter(id=>notes.some(n=>n.id===id)));editingItem=editingNote=null; if(activeNoteId&&!notes.some(n=>n.id===activeNoteId))activeNoteId=notes[0]?.id||null; editingPerson=null; editingNote=editingItem=null; renderAll(); renderPeopleList()}
function renderPeopleList(){if(people.length===0){els.peopleList.innerHTML='<div class="empty">Nenhuma pessoa cadastrada.</div>';return} els.peopleList.innerHTML=people.map(p=>`<div class="people-row" data-testid="person-row"><strong>${escapeHtml(p)}</strong><div><button class="secondary" data-action="startEditPerson" data-arg0="${escapeHtml(p)}">Editar</button> <button class="danger" data-action="removePerson" data-arg0="${escapeHtml(p)}">Remover</button></div>${editingPerson?.original===p?`<div class="people-edit" data-testid="person-edit"><input value="${escapeHtml(editingPerson.name)}" data-field="name" aria-label="Nome da pessoa"/><button class="success" data-action="savePersonEdit">Salvar</button><button class="secondary" data-action="cancelEditPerson">Cancelar</button></div>`:''}</div>`).join('')}
function itemFromForm(fields){
  return {name:fields.name.trim(),value:fields.value.trim(),type:fields.type,owner:fields.type==='pessoal'?fields.owner:'',notes:fields.notes.trim()};
}
function acceptItems(item, candidate){
  const error=validateItem(item,people);
  if(error){alert(error);return false}
  try{summarize(candidate,people)}catch(error){alert(error.message);return false}
  return true;
}
function saveItem(){
  const active=getActiveNote();
  if(!active){alert('Crie uma nota antes de adicionar itens.');return}
  const item={id:createId(),...itemFromForm({name:els.name.value,value:els.value.value,type:els.type.value,owner:els.owner.value,notes:els.notes.value})};
  const candidate=notes.map(n=>n.id===active.id?{...n,items:[...n.items,item]}:n);
  if(!acceptItems(item,candidate)){els.value.focus();return}
  notes=candidate;expandedNotes.add(active.id);clearForm();renderAll();
}
function addNote(){if(people.length===0){alert('Adicione uma pessoa antes de criar uma nota.');return} const note={id:createId(),name:els.noteName.value.trim()||`Nota ${notes.length+1}`,payer:els.notePayer.value||people[0],items:[]}; notes.push(note); activeNoteId=note.id; expandedNotes.add(note.id); editingNote=null; els.noteName.value='';notePayerTouched=false; clearForm(); renderAll()} function selectNote(id){if(!notes.some(n=>n.id===id))return;activeNoteId=id;clearForm();renderAll()} function startEditNote(id){const note=notes.find(n=>n.id===id);if(!note)return;editingNote={noteId:id,name:note.name,payer:note.payer};renderNotesList();els.notesList.querySelector('[data-field=name]')?.focus()} function updateNoteEditField(f,v){editingNote={...editingNote,[f]:v}} function cancelEditNote(){editingNote=null;renderNotesList();syncFromStorage()} function saveNoteEdit(){if(!editingNote||!people.includes(editingNote.payer))return;notes=notes.map(n=>n.id===editingNote.noteId?{...n,name:editingNote.name.trim()||n.name,payer:editingNote.payer}:n);editingNote=null;renderAll()} function removeNote(id){const note=notes.find(n=>n.id===id);if(!note)return;if(!confirm(note.items.length>0?`A nota "${note.name}" possui ${note.items.length} item(ns). Remover essa nota também removerá esses itens. Deseja continuar?`:`Deseja remover a nota "${note.name}"?`))return;notes=notes.filter(n=>n.id!==id);expandedNotes.delete(id);if(activeNoteId===id)activeNoteId=notes[0]?.id||null;editingNote=null;editingItem=null;clearForm();renderAll()}
function removeItem(noteId,itemId){notes=notes.map(n=>n.id===noteId?{...n,items:n.items.filter(i=>i.id!==itemId)}:n); if(editingItem?.itemId===itemId)editingItem=null;renderAll()} function startEdit(noteId,itemId){const n=notes.find(n=>n.id===noteId), item=n?.items.find(i=>i.id===itemId); if(!item)return; editingItem={noteId,itemId,name:item.name,value:item.value,type:item.type,owner:item.owner||people[0]||'',notes:item.notes};renderItemsList();els.itemsList.querySelector('[data-field=name]')?.focus()} function cancelEdit(){editingItem=null;renderItemsList();syncFromStorage()} function updateEditField(f,v){editingItem={...editingItem,[f]:v}} function saveEdit(){
  if(!editingItem)return;
  const item=itemFromForm(editingItem);
  const candidate=notes.map(n=>n.id!==editingItem.noteId?n:{...n,items:n.items.map(i=>i.id===editingItem.itemId?{...i,...item}:i)});
  if(!acceptItems(item,candidate))return;
  notes=candidate;editingItem=null;renderAll();
}
function resetAll(){
  if(!confirm(storageBlocked?'Os dados originais estão inválidos. Deseja descartá-los definitivamente?':'Deseja limpar todas as notas, pessoas e itens salvos?'))return;
  applyState(decodeState(null));clearForm();els.noteName.value='';els.newPersonName.value='';notePayerTouched=false;saveState({reset:true});renderAll(false);renderPeopleList();
}
function getSummary(){return summarize(notes,people)}
function shareLabel(shares){
  if(!shares.length)return money(0);
  const low=Math.min(...shares),high=Math.max(...shares);
  return low===high?money(low):money(low)+' a '+money(high);
}
function renderNotesList(){refreshPeopleSelects(); if(notes.length===0){els.notesList.innerHTML='<div class="empty">Nenhuma nota criada ainda.</div>';els.currentNoteBox.innerHTML='';setItemFormEnabled(false);return} const active=getActiveNote(); setItemFormEnabled(true); els.currentNoteBox.innerHTML=active?`Adicionando item em: <strong>${escapeHtml(active.name)}</strong> · Pagador: <strong>${escapeHtml(active.payer)}</strong>`:''; els.notesList.innerHTML=notes.map(n=>{const total=n.items.reduce((s,i)=>s+itemCents(i.value),0), isEditing=editingNote?.noteId===n.id; return `<div data-testid="note-row" class="note-card ${n.id===activeNoteId?'active':''}"><div><div class="note-title">${escapeHtml(n.name)}</div><div class="note-meta">Pagador: ${escapeHtml(n.payer)} · Itens: ${n.items.length} · Total: ${money(total)}</div></div><div class="note-actions"><button class="secondary" data-action="selectNote" data-arg0="${escapeHtml(n.id)}">Selecionar</button><button class="secondary" data-action="startEditNote" data-arg0="${escapeHtml(n.id)}">Editar</button><button class="danger" data-action="removeNote" data-arg0="${escapeHtml(n.id)}">Remover</button></div>${isEditing?`<div class="note-edit-row" data-testid="note-edit"><div><label>Nome da nota</label><input value="${escapeHtml(editingNote.name)}" data-field="name" aria-label="Nome da nota" /></div><div><label>Pagador</label><select data-field="payer" aria-label="Pagador">${people.map(p=>`<option ${editingNote.payer===p?'selected':''} value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}</select></div><button class="success" data-action="saveNoteEdit">Salvar</button><button class="secondary" data-action="cancelEditNote">Cancelar</button></div>`:''}</div>`}).join('')}
function renderItemsList(){const all=flattenItems(); if(all.length===0){els.itemsList.innerHTML='<div class="empty">Nenhum item salvo ainda.</div>';return} els.itemsList.innerHTML=`<div class="items-list"><div class="items-header"><span>Item</span><span>Valor</span><span>Destino</span><span>Dono</span><span>Nota</span><span>Ações</span></div>${all.map(i=>`<div class="saved-item" data-testid="item-row"><span data-label="Item">${escapeHtml(i.name||'Item sem nome')}</span><span data-label="Valor"><strong>${money(itemCents(i.value))}</strong></span><span data-label="Destino">${i.type==='rateio'?'Rateio':'Pessoal'}</span><span data-label="Dono">${i.type==='rateio'?'-':escapeHtml(i.owner)}</span><span data-label="Nota">${escapeHtml(i.noteName)} · ${escapeHtml(i.payer)}</span><span data-label="Ações"><button class="secondary" data-action="startEdit" data-arg0="${escapeHtml(i.noteId)}" data-arg1="${escapeHtml(i.id)}">Editar</button> <button class="danger" data-action="removeItem" data-arg0="${escapeHtml(i.noteId)}" data-arg1="${escapeHtml(i.id)}">Remover</button></span>${editingItem?.noteId===i.noteId&&editingItem?.itemId===i.id?`<div class="edit-row" data-testid="item-edit"><div><label>Item</label><input value="${escapeHtml(editingItem.name)}" data-field="name" aria-label="Nome" /></div><div><label>Valor</label><input value="${escapeHtml(editingItem.value)}" inputmode="decimal" data-field="value" aria-label="Valor" /></div><div><label>Destino</label><select data-field="type" aria-label="Destino"><option value="rateio" ${editingItem.type==='rateio'?'selected':''}>Rateio</option><option value="pessoal" ${editingItem.type==='pessoal'?'selected':''}>Pessoal</option></select></div><div><label>Dono</label><select ${editingItem.type==='rateio'?'disabled':''} data-field="owner" aria-label="Dono">${people.map(p=>`<option ${editingItem.owner===p?'selected':''} value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('')}</select></div><div><label>Observação</label><input value="${escapeHtml(editingItem.notes)}" data-field="notes" aria-label="Observação" /></div><button class="success" data-action="saveEdit">Salvar</button><button class="secondary" data-action="cancelEdit">Cancelar</button></div>`:''}</div>`).join('')}</div>`}
function renderSummary(){const s=getSummary(), plan=getPaymentPlan(s.settlements); els.invoiceTotal.textContent=money(s.invoiceTotal); els.sharedTotal.textContent=money(s.sharedTotal); els.sharedShare.textContent=shareLabel(s.shares); els.paymentPlan.innerHTML=plan.length===0?'<div class="empty">Nenhum pagamento pendente.</div>':plan.map(p=>`<div class="payment-line"><strong>${escapeHtml(p.from)}</strong> paga <strong>${money(p.amount)}</strong> para <strong>${escapeHtml(p.to)}</strong>.</div>`).join(''); els.peopleSummary.innerHTML=people.length===0?'<div class="empty">Nenhuma pessoa cadastrada.</div>':s.settlements.map(({person,total,personal,sharedShare,alreadyPaid,balance})=>`<div class="person" data-testid="person-summary"><div class="person-header"><strong>${escapeHtml(person)}</strong><span class="amount-pill">${money(total)}</span></div><div class="mini-line"><span>Rateio</span><span>${money(sharedShare)}</span></div><div class="mini-line"><span>Itens pessoais</span><span>${money(personal)}</span></div><div class="mini-line"><span>Já pagou em notas</span><span>${money(alreadyPaid)}</span></div><div class="settlement">${balance<0?`Pagou a mais. Deve receber <strong>${money(Math.abs(balance))}</strong>.`:balance>0?`Ainda precisa pagar <strong>${money(balance)}</strong>.`:'Está certinho. Não precisa pagar nem receber.'}</div></div>`).join('')}
function toggleNoteDetails(id){if(expandedNotes.has(id))expandedNotes.delete(id);else expandedNotes.add(id);if(saveState())renderDetails();else{renderAll(false);renderPeopleList()}[...els.details.querySelectorAll('button[data-action]')].find(b=>b.dataset.arg0===id)?.focus()} function renderDetails(){const withItems=notes.filter(n=>n.items.length>0); if(withItems.length===0){els.details.innerHTML='<p>Nenhum item salvo ainda.</p>';return} els.details.innerHTML=withItems.map(n=>{const total=n.items.reduce((s,i)=>s+itemCents(i.value),0), expanded=expandedNotes.has(n.id); return `<div class="detail-note ${expanded?'expanded':''}"><div class="detail-note-header"><div><div class="detail-note-title">${expanded?'▾':'▸'} ${escapeHtml(n.name)}</div><div class="detail-sub">Pagador: ${escapeHtml(n.payer)} · Itens: ${n.items.length} · Total: ${money(total)}</div></div><button class="secondary" data-action="toggleNoteDetails" data-arg0="${escapeHtml(n.id)}" aria-expanded="${expanded}">${expanded?'Retrair':'Expandir'}</button></div><div class="detail-note-body">${n.items.map(i=>`<div class="detail-item"><div class="detail-main"><span>${escapeHtml(i.name||'Item sem nome')}</span><span>${money(itemCents(i.value))}</span></div><div class="detail-sub">${i.type==='rateio'?'Rateio':`Pessoal: ${escapeHtml(i.owner)}`}${i.notes?` · ${escapeHtml(i.notes)}`:''}</div></div>`).join('')}</div></div>`}).join('')}
function buildPrintArea(){const s=getSummary(), plan=getPaymentPlan(s.settlements), today=new Date().toLocaleDateString('pt-BR'); const notesTables=notes.filter(n=>n.items.length>0).map(n=>{const total=n.items.reduce((sum,i)=>sum+itemCents(i.value),0);return `<h2>${escapeHtml(n.name)} — Pagador: ${escapeHtml(n.payer)} — Total: ${money(total)}</h2><table><thead><tr><th>Item</th><th>Valor</th><th>Destino</th><th>Dono</th><th>Obs.</th></tr></thead><tbody>${n.items.map(i=>`<tr><td>${escapeHtml(i.name||'Item sem nome')}</td><td>${money(itemCents(i.value))}</td><td>${i.type==='rateio'?'Rateio':'Pessoal'}</td><td>${i.type==='rateio'?'-':escapeHtml(i.owner)}</td><td>${escapeHtml(i.notes||'-')}</td></tr>`).join('')}</tbody></table>`}).join(''); const rows=s.settlements.map(({person,total,personal,sharedShare,alreadyPaid,balance})=>`<tr><td>${escapeHtml(person)}</td><td>${money(sharedShare)}</td><td>${money(personal)}</td><td>${money(total)}</td><td>${money(alreadyPaid)}</td><td>${balance<0?`Receber ${money(Math.abs(balance))}`:balance>0?`Pagar ${money(balance)}`:'Quitado'}</td></tr>`).join(''); els.printArea.innerHTML=`<h1>Relatório de rateio</h1><p>Gerado em ${today}</p><div class="print-summary"><div class="print-box"><strong>Total geral</strong><br>${money(s.invoiceTotal)}</div><div class="print-box"><strong>Total do rateio</strong><br>${money(s.sharedTotal)}</div><div class="print-box"><strong>Parte por pessoa (pode variar 1 centavo)</strong><br>${shareLabel(s.shares)}</div></div><h2>Quem paga para quem</h2>${plan.length?`<table><thead><tr><th>Quem paga</th><th>Para quem</th><th>Valor</th></tr></thead><tbody>${plan.map(p=>`<tr><td>${escapeHtml(p.from)}</td><td>${escapeHtml(p.to)}</td><td>${money(p.amount)}</td></tr>`).join('')}</tbody></table>`:'<p>Nenhum pagamento pendente.</p>'}<h2>Distribuição</h2><table><thead><tr><th>Pessoa</th><th>Rateio</th><th>Itens pessoais</th><th>Total devido</th><th>Já pagou</th><th>Resultado</th></tr></thead><tbody>${rows}</tbody></table><h2>Itens por nota</h2>${notesTables||'<p>Nenhum item salvo.</p>'}`}

const TUTORIAL_STORAGE_KEY='rateio_facil_tutorial_done_v1', INSTALL_PREFS_KEY='rateio_facil_install_prefs_v1'; let tutorialStepIndex=0, tutorialRunning=false, waitingWorker=null, refreshingForUpdate=false, deferredInstallPrompt=null;
let installPrefs={bannerDismissedAt:0,bannerDismissedAccessCount:0,accessCount:0,neverShowAgain:false};
function loadInstallPrefs(){try{const raw=localStorage.getItem(INSTALL_PREFS_KEY);if(raw){installPrefs={...installPrefs,...JSON.parse(raw)}}}catch(error){console.warn('Falha ao carregar preferências de instalação',error)} installPrefs.accessCount=(installPrefs.accessCount||0)+1; saveInstallPrefs()}
function saveInstallPrefs(){writePreference(INSTALL_PREFS_KEY,JSON.stringify(installPrefs))}
function isIos(){return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function isInstalledMode(){return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true}
function hasRealUsage(){const itemsCount=notes.reduce((sum,n)=>sum+n.items.length,0); return notes.length>=1&&itemsCount>=3}
function shouldShowInstallBanner(){if(isInstalledMode()||installPrefs.neverShowAgain)return false; if(!(hasRealUsage()||readPreference(TUTORIAL_STORAGE_KEY)==='1'))return false; const hiddenByDays=installPrefs.bannerDismissedAt&&Date.now()-installPrefs.bannerDismissedAt<7*24*60*60*1000; const hiddenByAccess=installPrefs.bannerDismissedAccessCount&&installPrefs.accessCount-installPrefs.bannerDismissedAccessCount<10; return !(hiddenByDays||hiddenByAccess)}
const dialogStack=[];
let mutationPending=false;
function syncModalBackground(){
  const active=dialogStack.at(-1)?.element;
  for(const element of [document.querySelector('.container'),els.updateBanner,els.tutorialCard,els.peopleModal,els.installModal]){
    element.inert=mutationPending||Boolean(active&&element!==active);
  }
}
function showDialog(element, initial, display='flex'){
  if(dialogStack.some(entry=>entry.element===element))return;
  const previous=document.activeElement;
  element.style.display=display;
  dialogStack.push({element,previous});
  syncModalBackground();
  initial.focus();
}
function hideDialog(element){
  const entry=dialogStack.at(-1);
  if(entry?.element!==element)return;
  dialogStack.pop();element.style.display='none';syncModalBackground();
  if(entry.previous?.isConnected&&!entry.previous.closest('[inert]'))entry.previous.focus();
  if(!element.contains(document.activeElement)&&document.activeElement===document.body&&dialogStack.length)
    (dialogStack.at(-1).element.querySelector('[role=dialog]')||dialogStack.at(-1).element).focus();
}
function openPeopleModal(){renderPeopleList();showDialog(els.peopleModal,els.newPersonName)}
function closePeopleModal(){editingPerson=null;hideDialog(els.peopleModal);syncFromStorage()}
function openInstallModal(){showDialog(els.installModal,els.closeInstallModal)}
function closeInstallModal(){hideDialog(els.installModal)}
document.addEventListener('keydown',event=>{
  const active=dialogStack.at(-1)?.element;
  if(!active)return;
  if(event.key==='Escape'){
    event.preventDefault();
    if(active===els.peopleModal)closePeopleModal();
    else if(active===els.installModal)closeInstallModal();
    else closeTutorial(true);
  }else if(event.key==='Tab'){
    const focusable=[...active.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);
    if(!focusable.length){event.preventDefault();return}
    const first=focusable[0],last=focusable.at(-1);
    if(!active.contains(document.activeElement)||(event.shiftKey&&document.activeElement===first)||(!event.shiftKey&&document.activeElement===last)){
      event.preventDefault();(event.shiftKey?last:first).focus();
    }
  }
});
async function triggerInstallPrompt(){if(isInstalledMode())return; if(isIos()){openInstallModal();return} if(deferredInstallPrompt){deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice.catch(()=>null); deferredInstallPrompt=null; return} alert('A instalação não está disponível neste navegador no momento.')}
function syncInstallUI(){const installed=isInstalledMode(); els.installButton.style.display=installed?'none':'inline-block'; els.installHintBanner.style.display=shouldShowInstallBanner()?'block':'none'}
const tutorialSteps=[
  {selector:'#managePeopleButton',title:'Gerenciar pessoas',description:'Cadastre, edite ou remova as pessoas participantes do rateio.'},
  {selector:'#tutorial-notes',title:'Notas / compras',description:'Crie notas separadas por compra e informe quem pagou cada uma.'},
  {selector:'#tutorial-add-item',title:'Adicionar item',description:'Adicione itens na nota ativa com valor, destino e observações.'},
  {selector:'#tutorial-saved-items-title',title:'Itens salvos',description:'Aqui você visualiza e edita os itens já cadastrados.'},
  {selector:'#tutorial-summary',title:'Resumo geral',description:'Mostra total geral, total do rateio e cota por pessoa.'},
  {selector:'#tutorial-payment-plan',title:'Quem paga para quem',description:'Exibe o plano final de acerto entre os participantes.'},
  {selector:'#tutorial-people-summary',title:'Quanto cada um paga',description:'Detalha o quanto cada pessoa deve pagar ou receber.'},
  {selector:'#tutorial-details',title:'Detalhamento dos itens por nota',description:'Apresenta cada nota e os itens incluídos nela.'},
  {selector:'#printButton',title:'Imprimir relatório',description:'Gera uma versão pronta para impressão com todo o rateio.'},
  {selector:'#installButton',title:'📲 Instale o aplicativo',description:'Você pode instalar o Rateio Fácil para acessar mais rapidamente, usar em tela cheia e continuar utilizando offline.'}
];
function getVisibleTutorialSteps(){return tutorialSteps.filter(step=>!(step.selector==='#installButton'&&isInstalledMode()))}
function positionTutorial(){ if(!tutorialRunning)return; const steps=getVisibleTutorialSteps(); const step=steps[tutorialStepIndex], target=step?document.querySelector(step.selector):null; if(!target||!step)return;
  const r=target.getBoundingClientRect(); const pad=8;
  els.tutorialHighlight.style.display='block'; els.tutorialHighlight.style.top=(r.top-pad)+'px'; els.tutorialHighlight.style.left=(r.left-pad)+'px'; els.tutorialHighlight.style.width=(r.width+pad*2)+'px'; els.tutorialHighlight.style.height=(r.height+pad*2)+'px'; els.tutorialTitle.textContent=step.title; els.tutorialDescription.textContent=step.description; els.tutorialBackButton.disabled=tutorialStepIndex===0;
  const showInstallStep=step.selector==='#installButton';
  els.tutorialNextButton.disabled=!showInstallStep&&tutorialStepIndex===steps.length-1;
  els.tutorialFinishButton.textContent=showInstallStep?'Pular':'Finalizar'; els.tutorialNextButton.textContent=showInstallStep?(isIos()?'Ver instruções':'Instalar agora'):'Próximo';
  const cardHeight=els.tutorialCard.offsetHeight,cardWidth=els.tutorialCard.offsetWidth;
  const roomBelow=window.innerHeight-r.bottom-18, roomAbove=r.top-18;
  let top=roomBelow>=cardHeight ? r.bottom+14 : (roomAbove>=cardHeight ? r.top-cardHeight-14 : Math.max(12, Math.min(window.innerHeight-cardHeight-12, r.bottom+14)));
  let left=Math.max(12, Math.min(window.innerWidth-cardWidth-12, r.left));
  const overlapX = left < r.right && left + cardWidth > r.left;
  const overlapY = top < r.bottom && top + cardHeight > r.top;
  if(overlapX && overlapY){top = roomAbove>=roomBelow ? Math.max(12, r.top-cardHeight-14) : Math.min(window.innerHeight-cardHeight-12, r.bottom+14)}
  els.tutorialCard.style.top=Math.max(12,Math.min(top,window.innerHeight-cardHeight-12))+'px'; els.tutorialCard.style.left=left+'px';
}
function scrollToTutorialStep(){
  const step=getVisibleTutorialSteps()[tutorialStepIndex];
  document.querySelector(step?.selector)?.scrollIntoView({block:'center',inline:'nearest'});
  positionTutorial();
}
function openTutorial(step=0){
  if(dialogStack.length)return;
  tutorialRunning=true;tutorialStepIndex=step;els.tutorialOverlay.style.display='block';
  showDialog(els.tutorialCard,els.tutorialCard,'block');scrollToTutorialStep();
  els.tutorialNextButton.focus();
}
function closeTutorial(markDone){tutorialRunning=false;els.tutorialOverlay.style.display='none';els.tutorialHighlight.style.display='none';hideDialog(els.tutorialCard);if(markDone)writePreference(TUTORIAL_STORAGE_KEY,'1')}
function registerServiceWorkerUpdates(reg){
  if(!reg)return;
  if(reg.waiting){waitingWorker=reg.waiting;els.updateBanner.style.display='flex'}
  reg.addEventListener('updatefound',()=>{
    const nw=reg.installing;
    if(!nw)return;
    nw.addEventListener('statechange',()=>{
      if(nw.state==='installed'&&navigator.serviceWorker.controller){
        waitingWorker=nw;els.updateBanner.style.display='flex';
      }
    });
  });
}
function observeServiceWorker(){
  // Observe BEFORE registering. The first claim is not an update and must
  // never reload a page just as a user begins entering their data.
  let controller=navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    const next=navigator.serviceWorker.controller;
    if(!next||next===controller)return;
    const replacingExisting=Boolean(controller);
    controller=next;
    if(!replacingExisting||refreshingForUpdate)return;
    refreshingForUpdate=true;window.location.reload();
  });
}
function renderAll(persist=true){if(persist&&!saveState())renderPeopleList();renderNotesList();renderItemsList();renderSummary();renderDetails();buildPrintArea();syncInstallUI()}
const draftSaveActions=new Set([saveItem,addNote,addPerson,saveEdit,saveNoteEdit,savePersonEdit]);
function executeMutation(action,args){
  if(!prepareMutation(action))return;
  mutationSnapshot={state:JSON.parse(JSON.stringify(currentState())),drafts:captureDrafts()};
  try{return action(...args)}
  finally{mutationSnapshot=null}
}
function runMutation(action,...args){
  let locks;try{locks=navigator.locks}catch{return executeMutation(action,args)}
  if(!locks?.request)return executeMutation(action,args);
  if(mutationPending)return;
  // Keep a click's form values stable while waiting for the cross-tab lock.
  const previous=document.activeElement;
  mutationPending=true;
  document.body.setAttribute('aria-busy','true');
  syncModalBackground();
  let started=false;
  function unlockUI(){
    mutationPending=false;
    syncModalBackground();
    if(previous?.isConnected&&!previous.closest('[inert]'))previous.focus();
  }
  function execute(){
    started=true;
    unlockUI();
    try{return executeMutation(action,args)}
    finally{document.body.removeAttribute('aria-busy')}
  }
  return locks.request(STORAGE_KEY,execute).catch(error=>{
    if(!started)return execute();
    console.error('Falha na alteração do rateio.',error);
    storageWarning('Não foi possível concluir a alteração. Confira os dados.');
  });
}
const mutations=new Set([removePerson,savePersonEdit,selectNote,removeNote,saveNoteEdit,removeItem,saveEdit,toggleNoteDetails]);
function bindList(list, actions, update){
  list.addEventListener('click',event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||!list.contains(button)||!Object.hasOwn(actions,button.dataset.action))return;
    const action=actions[button.dataset.action];
    if(mutations.has(action))runMutation(action,button.dataset.arg0,button.dataset.arg1);
    else action(button.dataset.arg0,button.dataset.arg1);
  });
  if(update){
    const handle=event=>{
      const field=event.target.dataset.field;
      if(field)update(field,event.target.value,event.target);
    };
    list.addEventListener('input',handle);
    list.addEventListener('change',handle);
  }
}
bindList(els.peopleList,{startEditPerson,removePerson,savePersonEdit,cancelEditPerson},(_,value)=>updatePersonEdit(value));
bindList(els.notesList,{selectNote,startEditNote,removeNote,saveNoteEdit,cancelEditNote},updateNoteEditField);
bindList(els.itemsList,{startEdit,removeItem,saveEdit,cancelEdit},(field,value,target)=>{
  updateEditField(field,value);
  if(field==='type'){
    const owner=target.closest('.edit-row').querySelector('[data-field=owner]');
    owner.disabled=value==='rateio';
    if(value==='pessoal')updateEditField('owner',owner.value);
  }
});
bindList(els.details,{toggleNoteDetails});
for(const id of ['discardRemoteDrafts','discardPeopleDrafts'])
  document.getElementById(id).addEventListener('click',()=>runMutation(discardIncomingDrafts));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;syncInstallUI()});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;syncInstallUI()});
els.notePayer.addEventListener('change',()=>{notePayerTouched=true});
els.type.addEventListener('change',()=>{els.owner.disabled=els.type.value==='rateio'}); els.form.addEventListener('submit',e=>{e.preventDefault();runMutation(saveItem)}); [els.name,els.value,els.notes].forEach(input=>input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runMutation(saveItem)}})); els.saveButton.addEventListener('click',()=>runMutation(saveItem));els.clearFormButton.addEventListener('click',()=>{clearForm();syncFromStorage()});els.printButton.addEventListener('click',()=>{buildPrintArea();window.print()});els.resetButton.addEventListener('click',()=>runMutation(resetAll));els.addNoteButton.addEventListener('click',()=>runMutation(addNote));els.noteName.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runMutation(addNote)}});els.managePeopleButton.addEventListener('click',openPeopleModal);els.closePeopleModal.addEventListener('click',closePeopleModal);els.peopleModal.addEventListener('click',e=>{if(e.target===els.peopleModal)closePeopleModal()});els.addPersonButton.addEventListener('click',()=>runMutation(addPerson));els.newPersonName.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runMutation(addPerson)}});
els.installButton.addEventListener('click',triggerInstallPrompt); els.closeInstallModal.addEventListener('click',closeInstallModal); els.installModal.addEventListener('click',e=>{if(e.target===els.installModal)closeInstallModal()});
els.installBannerAction.addEventListener('click',triggerInstallPrompt); els.installBannerDismiss.addEventListener('click',()=>{if(els.installNeverShowAgain.checked)installPrefs.neverShowAgain=true; installPrefs.bannerDismissedAt=Date.now(); installPrefs.bannerDismissedAccessCount=installPrefs.accessCount; saveInstallPrefs(); syncInstallUI()});
loadState();loadInstallPrefs();if('serviceWorker' in navigator){observeServiceWorker();navigator.serviceWorker.register('./service-worker.js').then(registerServiceWorkerUpdates).catch(console.error)}renderAll(false);renderPeopleList();if(!readPreference(TUTORIAL_STORAGE_KEY)&&!isInstalledMode())openTutorial(0);els.tutorialButton.addEventListener('click',()=>openTutorial(0));els.tutorialBackButton.addEventListener('click',()=>{if(tutorialStepIndex>0){tutorialStepIndex--;scrollToTutorialStep();els.tutorialNextButton.focus()}});
els.tutorialNextButton.addEventListener('click',async()=>{const steps=getVisibleTutorialSteps(); const step=steps[tutorialStepIndex]; if(step?.selector==='#installButton'){await triggerInstallPrompt(); return} if(tutorialStepIndex<steps.length-1){tutorialStepIndex++;scrollToTutorialStep();(els.tutorialNextButton.disabled?els.tutorialFinishButton:els.tutorialNextButton).focus()}});
els.tutorialFinishButton.addEventListener('click',()=>closeTutorial(true));window.addEventListener('resize',positionTutorial);window.addEventListener('scroll',positionTutorial,true);els.updateNowButton.addEventListener('click',()=>{if(waitingWorker){waitingWorker.postMessage({type:'SKIP_WAITING'});els.updateBanner.style.display='none';}});
