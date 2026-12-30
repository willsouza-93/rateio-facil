const { expect } = require('@playwright/test');

async function waitForSettled(page) {
  await expect.poll(() => page.evaluate(() => document.body.getAttribute('aria-busy'))).toBeNull();
}

async function respondToDialog(page, button, response) {
  const handled = page.waitForEvent('dialog').then(async dialog => {
    const message = dialog.message();
    await dialog[response]();
    return message;
  });
  const [message] = await Promise.all([handled, button.click()]);
  await waitForSettled(page);
  return message;
}

function collectPageErrors(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  return errors;
}

function rejectUnexpectedDialogs(page) {
  page.on('dialog', async dialog => {
    await dialog.dismiss();
    throw Error('Diálogo inesperado: ' + dialog.message());
  });
}

const fitsViewport = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

module.exports = { waitForSettled, respondToDialog, collectPageErrors, rejectUnexpectedDialogs, fitsViewport };
