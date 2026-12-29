const { expect } = require('@playwright/test');
const { waitForSettled } = require('./interactions');

const itemNameField = page => page.getByRole('textbox', { name: 'Item', exact: true });
const itemValueField = page => page.getByRole('textbox', { name: 'Valor', exact: true });
const peopleDialog = page => page.getByRole('dialog', { name: 'Gerenciar pessoas' });

async function addPeople(page, names) {
  await page.getByRole('button', { name: 'Gerenciar pessoas' }).click();

  for (const name of names) {
    await peopleDialog(page).getByRole('textbox', { name: 'Nome da pessoa' }).fill(name);
    await peopleDialog(page).getByRole('button', { name: 'Adicionar pessoa' }).click();
    await waitForSettled(page);
    await expect(page.getByTestId('person-row').filter({ hasText: name })).toBeVisible();
  }

  await peopleDialog(page).getByRole('button', { name: 'Fechar' }).click();
}

async function addNote(page, name, payer) {
  await page.getByRole('textbox', { name: 'Nome da nota' }).fill(name);
  await page.getByRole('combobox', { name: 'Quem pagou essa nota?' }).selectOption(payer);
  await page.getByRole('button', { name: 'Adicionar nota' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('note-row').filter({ hasText: name })).toBeVisible();
}

async function addItem(page, name, value, owner) {
  await itemNameField(page).fill(name);
  await itemValueField(page).fill(value);

  if (owner) {
    await page.getByRole('combobox', { name: 'Destino', exact: true }).selectOption('pessoal');
    await page.getByRole('combobox', { name: 'Dono do item' }).selectOption(owner);
  }

  await page.getByRole('button', { name: 'Salvar item' }).click();
  await waitForSettled(page);
  await expect(page.getByTestId('item-row').filter({ hasText: name })).toBeVisible();
}

module.exports = { addPeople, addNote, addItem, itemNameField, itemValueField, peopleDialog };
