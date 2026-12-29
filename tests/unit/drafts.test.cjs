const {test}=require('node:test');
const assert=require('node:assert/strict');
const {canRebaseDrafts}=require('../../rateio-core');
const base=()=>({people:['Ana','Bia'],notes:[{id:'n',name:'Mercado',payer:'Ana',items:[{id:'i',name:'Compra',value:'10',type:'pessoal',owner:'Bia',notes:''}]}]});
const drafts=(fields={})=>({item:{dirty:false},note:{dirty:false},editingNote:null,editingItem:null,editingPerson:null,...fields});
test('rebase: mudanças independentes preservam todos os rascunhos',()=>{
  const before=base(),after=base();
  after.people.push('Caio');after.notes[0].items.push({id:'remote'});
  assert.equal(canRebaseDrafts(before,after,drafts({
    item:{dirty:true,noteId:'n',type:'pessoal',owner:'Bia'},
    note:{dirty:true,payer:'Ana'},editingItem:{noteId:'n',itemId:'i',type:'pessoal',owner:'Bia'},
    editingNote:{noteId:'n',payer:'Bia'},editingPerson:{original:'Ana'}
  })),true);
});
test('rebase: não retargeta item se a nota original é removida ou alterada',()=>{
  const before=base(),removed=base(),changed=base();
  removed.notes=[];changed.notes[0].payer='Bia';
  const draft=drafts({item:{dirty:true,noteId:'n',type:'rateio'}});
  assert.equal(canRebaseDrafts(before,removed,draft),false);
  assert.equal(canRebaseDrafts(before,changed,draft),false);
});
test('rebase: não sobrescreve o mesmo item editado ou excluído remotamente',()=>{
  const before=base(),changed=base(),removed=base();
  changed.notes[0].items[0].value='20';removed.notes[0].items=[];
  const draft=drafts({editingItem:{noteId:'n',itemId:'i',type:'pessoal',owner:'Bia'}});
  assert.equal(canRebaseDrafts(before,changed,draft),false);
  assert.equal(canRebaseDrafts(before,removed,draft),false);
});
test('rebase: recusa referências removidas de rascunhos de item, nota e participante',()=>{
  const before=base(),after=base();after.people=['Ana'];
  assert.equal(canRebaseDrafts(before,after,drafts({item:{dirty:true,noteId:'n',type:'pessoal',owner:'Bia'}})),false);
  assert.equal(canRebaseDrafts(before,after,drafts({note:{dirty:true,payer:'Bia'}})),false);
  assert.equal(canRebaseDrafts(before,after,drafts({editingNote:{noteId:'n',payer:'Bia'}})),false);
  assert.equal(canRebaseDrafts(before,after,drafts({editingPerson:{original:'Bia'}})),false);
});
