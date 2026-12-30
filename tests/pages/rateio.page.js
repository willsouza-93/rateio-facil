const { PeopleComponent } = require('./components/people.component');
const { NotesComponent } = require('./components/notes.component');
const { ItemsComponent } = require('./components/items.component');
const { SummaryComponent } = require('./components/summary.component');
const { skipTutorial } = require('../support/storage');
const { respondToDialog } = require('../support/browser');

class RateioPage {
  constructor(page) {
    this.page = page;
    this.people = new PeopleComponent(page);
    this.notes = new NotesComponent(page);
    this.items = new ItemsComponent(page);
    this.summary = new SummaryComponent(page);
    this.heading = page.getByRole('heading', { name: 'Rateio: divisão + itens pessoais' });
    this.tutorialButton = page.getByRole('button', { name: 'Ver tutorial' });
    this.resetButton = page.getByRole('button', { name: 'Limpar tudo' });
    this.storageWarning = page.getByTestId('storageWarning');
    this.discardButton = page.getByRole('button', { name: 'Descartar rascunhos e atualizar' });
  }

  navigate() { return this.page.goto('/'); }

  async open() {
    await skipTutorial(this.page);
    await this.navigate();
    await this.heading.waitFor({ state: 'visible', timeout: 5000 });
  }

  async newTab() {
    const second = new RateioPage(await this.page.context().newPage());
    await second.navigate();
    return second;
  }

  reload() { return this.page.reload(); }
  openTutorial() { return this.tutorialButton.click(); }
  reset() { return respondToDialog(this.page, this.resetButton, 'accept'); }
  discardDrafts(response = 'accept') {
    return respondToDialog(this.page, this.discardButton, response);
  }
}

module.exports = { RateioPage };
