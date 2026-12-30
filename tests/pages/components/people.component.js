const { waitForSettled, respondToDialog } = require('../../support/browser');

class PeopleComponent {
  constructor(page) {
    this.page = page;
    this.openButton = page.getByRole('button', { name: 'Gerenciar pessoas' });
    this.dialog = page.getByRole('dialog', { name: 'Gerenciar pessoas' });
    this.name = this.dialog.getByRole('textbox', { name: 'Nome da pessoa' });
    this.addButton = this.dialog.getByRole('button', { name: 'Adicionar pessoa' });
    this.closeButton = this.dialog.getByRole('button', { name: 'Fechar' });
    this.finishButton = this.dialog.getByRole('button', { name: 'Finalizar' });
    this.alert = this.dialog.getByRole('alert');
    this.rows = page.getByTestId('person-row');
    const edit = page.getByTestId('person-edit');
    this.edit = {
      name: edit.getByRole('textbox', { name: 'Nome da pessoa' }),
      saveButton: edit.getByRole('button', { name: 'Salvar' })
    };
  }

  row(name) { return this.rows.filter({ hasText: name }); }
  open() { return this.openButton.click(); }
  close() { return this.closeButton.click(); }
  finishTutorial() { return this.finishButton.click(); }

  async submit() {
    await this.addButton.click();
    await waitForSettled(this.page);
  }

  async addMany(names) {
    await this.open();
    for (const name of names) {
      await this.name.fill(name);
      await this.submit();
      await this.row(name).waitFor({ state: 'visible', timeout: 5000 });
    }
    await this.close();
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

module.exports = { PeopleComponent };
