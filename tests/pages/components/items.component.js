const { waitForSettled, respondToDialog } = require('../../support/browser');

class ItemsComponent {
  constructor(page) {
    this.page = page;
    this.name = page.getByRole('textbox', { name: 'Item', exact: true });
    this.value = page.getByRole('textbox', { name: 'Valor', exact: true });
    this.destination = page.getByRole('combobox', { name: 'Destino', exact: true });
    this.owner = page.getByRole('combobox', { name: 'Dono do item' });
    this.observation = page.getByRole('textbox', { name: 'Observação' });
    this.saveButton = page.getByRole('button', { name: 'Salvar item' });
    this.clearButton = page.getByRole('button', { name: 'Limpar formulário' });
    this.rows = page.getByTestId('item-row');
    this.list = page.getByTestId('itemsList');
    this.images = this.list.getByRole('img');
    const edit = page.getByTestId('item-edit');
    this.edit = {
      root: edit,
      name: edit.getByRole('textbox', { name: 'Nome' }),
      value: edit.getByRole('textbox', { name: 'Valor' }),
      destination: edit.getByRole('combobox', { name: 'Destino' }),
      owner: edit.getByRole('combobox', { name: 'Dono' }),
      observation: edit.getByRole('textbox', { name: 'Observação' }),
      saveButton: edit.getByRole('button', { name: 'Salvar' })
    };
  }

  row(name) { return name === undefined ? this.rows : this.rows.filter({ hasText: name }); }

  async submit() {
    await this.saveButton.click();
    await waitForSettled(this.page);
  }

  async add({ name, value, owner }) {
    await this.name.fill(name);
    await this.value.fill(value);
    if (owner) {
      await this.destination.selectOption('pessoal');
      await this.owner.selectOption(owner);
    }
    await this.submit();
    await this.row(name).waitFor({ state: 'visible', timeout: 5000 });
  }

  startEdit(name) { return this.row(name).getByRole('button', { name: 'Editar' }).click(); }

  async saveEdit() {
    await this.edit.saveButton.click();
    await waitForSettled(this.page);
  }

  acceptValidationDialog({ editing = false } = {}) {
    return respondToDialog(this.page, editing ? this.edit.saveButton : this.saveButton, 'accept');
  }

  clear() { return this.clearButton.click(); }
}

module.exports = { ItemsComponent };
