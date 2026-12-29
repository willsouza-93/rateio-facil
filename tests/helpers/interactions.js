const { expect } = require('@playwright/test');

async function waitForSettled(page) {
  await expect.poll(() => page.evaluate(() => document.body.getAttribute('aria-busy'))).toBeNull();
}

async function acceptDialog(page, button, expected) {
  const handled = page.waitForEvent('dialog').then(async dialog => {
    const message = dialog.message();
    await dialog.accept();
    if (expected) expect(message).toContain(expected);
  });

  await Promise.all([handled, button.click()]);
  await waitForSettled(page);
}

module.exports = { waitForSettled, acceptDialog };
