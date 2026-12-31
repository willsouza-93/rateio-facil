const serviceWorkerReady = page => page.evaluate(() => navigator.serviceWorker.ready);
const hasServiceWorkerController = page => page.evaluate(() => Boolean(navigator.serviceWorker.controller));

async function trackNavigationCount(page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('qa_navigation_count', String(Number(sessionStorage.getItem('qa_navigation_count') || 0) + 1));
  });
}

const navigationCount = page => page.evaluate(() => Number(sessionStorage.getItem('qa_navigation_count')));

module.exports = { serviceWorkerReady, hasServiceWorkerController, trackNavigationCount, navigationCount };
