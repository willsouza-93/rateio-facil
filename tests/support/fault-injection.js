const { STORAGE_KEY } = require('./storage');

async function suppressStorageEvents(page) {
  // Simulates a suspended tab that has not processed storage events.
  await page.addInitScript(() => window.addEventListener('storage', event => event.stopImmediatePropagation(), true));
}

async function blockStorage(page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Blocked', 'SecurityError'); }
    });
  });
}

async function rejectStorageWrites(page) {
  // WebKit's native Storage proxy may bypass prototype overrides.
  await page.addInitScript(key => {
    const actual = window.localStorage;
    const adapter = {
      getItem: k => actual.getItem(k),
      setItem: (k, v) => {
        if (k === key) throw new DOMException('quota', 'QuotaExceededError');
        return actual.setItem(k, v);
      }
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => adapter });
  }, STORAGE_KEY);
}

async function injectConcurrentParticipant(page, participant) {
  // Imitates a legacy tab writing between preflight and the optimistic check.
  await page.evaluate(({ key, participant }) => {
    const actual = window.localStorage;
    let reads = 0;
    const adapter = {
      getItem: k => {
        if (k === key && ++reads === 2) {
          const remote = JSON.parse(actual.getItem(k));
          remote.people.push(participant);
          actual.setItem(k, JSON.stringify(remote));
        }
        return actual.getItem(k);
      },
      setItem: (k, v) => actual.setItem(k, v)
    };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: () => adapter });
  }, { key: STORAGE_KEY, participant });
}

module.exports = { suppressStorageEvents, blockStorage, rejectStorageWrites, injectConcurrentParticipant };
