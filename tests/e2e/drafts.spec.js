const { test, expect } = require('../fixtures/e2e/rateio.fixture');
const { basicRateio } = require('../fixtures/e2e/data/expenses.data');
const {
  warnings, newItem, newNoteAndPerson, existingItem, existingNote,
  existingPerson, itemConflict, removedNote
} = require('../fixtures/e2e/data/drafts.data');
const { readState } = require('../support/storage');
const { brl } = require('../helpers/currency');

test('rascunho de item novo sobrevive à atualização de outra aba e mantém a nota original', async ({ seededRateio: rateio }) => {
  await rateio.items.add(newItem.existing);
  await rateio.notes.add(newItem.secondNote);
  await rateio.notes.select(basicRateio.note.name);
  const second = await rateio.newTab();

  await rateio.items.name.fill(newItem.draft.name);
  await rateio.items.value.fill(newItem.draft.value);
  await rateio.items.destination.selectOption(newItem.draft.destination);
  await rateio.items.owner.selectOption(newItem.draft.owner);
  await rateio.items.observation.fill(newItem.draft.observation);

  await second.notes.collapseDetails();
  await expect(rateio.storageWarning).toContainText(warnings.remoteChange);
  await expect(rateio.items.name).toHaveValue(newItem.draft.name);
  await expect(rateio.items.value).toHaveValue(newItem.draft.value);
  await expect(rateio.items.observation).toBeFocused();

  await second.notes.select(newItem.secondNote.name);
  await second.items.add(newItem.remoteItem);
  await expect(rateio.items.owner).toHaveValue(newItem.draft.owner);
  await expect(rateio.items.observation).toHaveValue(newItem.draft.observation);
  await rateio.items.submit();

  const saved = rateio.items.row(newItem.draft.name);
  await expect(saved).toContainText(basicRateio.note.name);
  await expect(saved).toContainText(newItem.draft.owner);
  await expect(rateio.summary.total).toHaveText(brl(newItem.expected.total));
  await expect(second.items.row(newItem.draft.name)).toBeVisible();
});

test('rascunhos de nota e participante novos sobrevivem à sincronização', async ({ seededRateio: rateio }) => {
  const second = await rateio.newTab();
  await rateio.notes.name.fill(newNoteAndPerson.draftNote.name);
  await rateio.notes.payer.selectOption(newNoteAndPerson.draftNote.payer);
  await rateio.people.open();
  await rateio.people.name.fill(newNoteAndPerson.draftPerson);

  await second.people.addMany(newNoteAndPerson.remotePeople);
  await expect(rateio.people.alert).toContainText(warnings.draftPreserved);
  await expect(rateio.people.name).toHaveValue(newNoteAndPerson.draftPerson);
  await rateio.people.submit();
  await expect(rateio.people.row(newNoteAndPerson.remotePeople[0])).toBeVisible();
  await expect(rateio.people.row(newNoteAndPerson.draftPerson)).toBeVisible();
  await rateio.people.close();

  await expect(rateio.notes.name).toHaveValue(newNoteAndPerson.draftNote.name);
  await expect(rateio.notes.payer).toHaveValue(newNoteAndPerson.draftNote.payer);
  await rateio.notes.submit();
  await expect(second.notes.row(newNoteAndPerson.draftNote.name)).toContainText(newNoteAndPerson.draftNote.payer);
});

test('edição de item existente preserva campos e alterações remotas independentes', async ({ seededRateio: rateio }) => {
  await rateio.items.add(existingItem.item);
  const second = await rateio.newTab();

  await rateio.items.startEdit();
  const edit = rateio.items.edit;
  await edit.name.fill(existingItem.edit.name);
  await edit.value.fill(existingItem.edit.value);
  await edit.destination.selectOption(existingItem.edit.destination);
  await edit.owner.selectOption(existingItem.edit.owner);
  await edit.observation.fill(existingItem.edit.observation);

  await second.items.add(existingItem.remoteItem);
  await expect(rateio.storageWarning).toContainText(warnings.draftPreserved);
  await expect(edit.name).toHaveValue(existingItem.edit.name);
  await expect(edit.value).toHaveValue(existingItem.edit.value);
  await expect(edit.owner).toHaveValue(existingItem.edit.owner);
  await expect(edit.observation).toHaveValue(existingItem.edit.observation);
  await expect(edit.observation).toBeFocused();
  await rateio.items.saveEdit();

  await expect(rateio.summary.total).toHaveText(brl(existingItem.expected.total));
  await expect(rateio.items.row(existingItem.edit.name)).toContainText(existingItem.edit.owner);
  await expect(second.items.row(existingItem.edit.name)).toBeVisible();
});

test('edição de nota preserva nome e pagador enquanto outra aba adiciona item', async ({ seededRateio: rateio }) => {
  const second = await rateio.newTab();
  await rateio.notes.startEdit();
  const edit = rateio.notes.edit;
  await edit.name.fill(existingNote.edit.name);
  await edit.payer.selectOption(existingNote.edit.payer);

  await second.items.add(existingNote.remoteItem);
  await expect(rateio.storageWarning).toContainText(warnings.draftPreserved);
  await expect(edit.name).toHaveValue(existingNote.edit.name);
  await expect(edit.payer).toHaveValue(existingNote.edit.payer);
  await rateio.notes.saveEdit();

  await expect(rateio.notes.rows).toContainText(existingNote.edit.name);
  await expect(rateio.notes.rows).toContainText(existingNote.edit.payer);
  await expect(second.items.rows).toContainText(existingNote.edit.name);
  await expect(rateio.summary.total).toHaveText(brl(existingNote.expected.total));
});

test('edição de participante sobrevive à sincronização e mantém vínculos novos', async ({ seededRateio: rateio }) => {
  const second = await rateio.newTab();
  await rateio.people.open();
  await rateio.people.startEdit(existingPerson.originalName);
  const edit = rateio.people.edit;
  await edit.name.fill(existingPerson.updatedName);

  await second.items.add(existingPerson.remoteItem);
  await expect(rateio.people.alert).toContainText(warnings.draftPreserved);
  await expect(edit.name).toHaveValue(existingPerson.updatedName);
  await rateio.people.saveEdit();
  await rateio.people.close();

  await expect(rateio.notes.rows).toContainText(existingPerson.updatedName);
  await expect(rateio.items.rows).toContainText(existingPerson.updatedName);
  await expect(second.summary.person(existingPerson.updatedName)).toBeVisible();
});

test('conflito na edição do mesmo item: bloqueia sobrescrita e só descarta após confirmação', async ({ seededRateio: rateio, page }) => {
  await rateio.items.add(itemConflict.item);
  const second = await rateio.newTab();

  await rateio.items.startEdit();
  const local = rateio.items.edit;
  await local.name.fill(itemConflict.local.name);
  await local.value.fill(itemConflict.local.value);
  await second.items.startEdit();
  await second.items.edit.value.fill(itemConflict.remote.value);
  await second.items.saveEdit();

  await expect(rateio.storageWarning).toContainText(warnings.remoteChange);
  await rateio.items.saveEdit();
  await expect(rateio.storageWarning).toContainText(warnings.conflict);
  await expect(local.name).toHaveValue(itemConflict.local.name);
  await expect(local.value).toHaveValue(itemConflict.local.value);
  expect((await readState(page)).notes[0].items[0].value).toBe(itemConflict.remote.value);

  await rateio.discardDrafts('dismiss');
  await expect(local.name).toHaveValue(itemConflict.local.name);
  expect(await rateio.discardDrafts()).toContain(warnings.discard);
  await expect(local.root).toBeHidden();
  await expect(rateio.summary.total).toHaveText(brl(itemConflict.expected.total));
  await expect(rateio.items.rows).toContainText(itemConflict.item.name);
});

test('nota removida por outra aba não redireciona silenciosamente um item novo', async ({ seededRateio: rateio, page }) => {
  await rateio.notes.add(removedNote.secondNote);
  await rateio.notes.select(basicRateio.note.name);
  const second = await rateio.newTab();

  await rateio.items.name.fill(removedNote.draft.name);
  await rateio.items.value.fill(removedNote.draft.value);
  await second.notes.remove(basicRateio.note.name);
  await expect(rateio.storageWarning).toContainText(warnings.remoteChange);

  await rateio.items.submit();
  await expect(rateio.storageWarning).toContainText(warnings.conflict);
  await expect(rateio.items.name).toHaveValue(removedNote.draft.name);
  await expect(rateio.items.value).toHaveValue(removedNote.draft.value);
  const remote = await readState(page);
  expect(remote.notes.map(note => ({ name: note.name, items: note.items.length }))).toEqual(removedNote.expected.notes);

  await rateio.items.clear();
  await expect(rateio.items.name).toHaveValue('');
  await expect(rateio.notes.rows).toHaveCount(1);
  await expect(rateio.notes.rows).toContainText(removedNote.secondNote.name);
});
