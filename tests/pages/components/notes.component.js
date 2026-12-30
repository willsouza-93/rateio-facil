const { waitForSettled, respondToDialog } = require('../../support/browser');

class NotesComponent {
  constructor(page) {
    this.page = page;
    this.name = page.getByRole('textbox', { name: 'Nome da nota' });
    this.payer = page.getByRole('combobox', { name: 'Quem pagou essa nota?' });
    this.addButton = page.getByRole('button', { name: 'Adicionar nota' });
    this.rows = page.getByTestId('note-row');
    this.list = page.getByTestId('notesList');
    this.collapseButton = page.getByTestId('details').getByRole('button', { name: 'Retrair' });
    const edit = page.getByTestId('note-edit');
    this.edit = {
      name: edit.getByRole('textbox', { name: 'Nome da nota' }),
      payer: edit.getByRole('combobox', { name: 'Pagador' }),
      saveButton: edit.getByRole('button', { name: 'Salvar' })
    };
  }

  row(name) { return name === undefined ? this.rows : this.rows.filter({ hasText: name }); }

  async submit() {
    await this.addButton.click();
    await waitForSettled(this.page);
  }

  async add({ name, payer }) {
    await this.name.fill(name);
    await this.payer.selectOption(payer);
    await this.submit();
    await this.row(name).waitFor({ state: 'visible', timeout: 5000 });
  }

  async select(name) {
    await this.row(name).getByRole('button', { name: 'Selecionar' }).click();
    await waitForSettled(this.page);
  }

  async collapseDetails() {
    await this.collapseButton.click();
    await waitForSettled(this.page);
  }

  startEdit(name) { return this.row(name).getByRole('button', { name: 'Editar' }).click(); }

  async saveEdit() {
    await this.edit.saveButton.click();
    await waitForSettled(this.page);
  }

  remove(name) {
    return respondToDialog(this.page, this.row(name).getByRole('button', { name: 'Remover' }), 'accept');
  }
}

module.exports = { NotesComponent };
