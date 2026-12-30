class SummaryComponent {
  constructor(page) {
    this.total = page.getByTestId('invoiceTotal');
    this.sharedShare = page.getByTestId('sharedShare');
    this.sharedTotal = page.getByTestId('sharedTotal');
    this.people = page.getByTestId('person-summary');
    this.paymentPlan = page.getByTestId('paymentPlan');
    this.report = page.getByTestId('printArea');
  }

  person(name) { return this.people.filter({ hasText: name }); }
}

module.exports = { SummaryComponent };
