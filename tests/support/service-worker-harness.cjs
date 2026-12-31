const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');

function createServiceWorkerHarness({ origin, scope, cacheKeys, cachedShell, fetchError }) {
  const handlers = {};
  const deleted = [];
  const precached = [];
  let claimed = false;
  let skipped = false;

  const cache = {
    addAll: async assets => precached.push(...assets),
    match: async request => request === cachedShell.path ? new Response(cachedShell.body) : undefined
  };

  runInNewContext(readFileSync(require.resolve('../../service-worker.js'), 'utf8'), {
    self: {
      location: { origin },
      registration: { scope },
      addEventListener: (name, handler) => handlers[name] = handler,
      clients: { claim: async () => { claimed = true; } },
      skipWaiting: async () => { skipped = true; }
    },
    caches: {
      open: async () => cache,
      keys: async () => [...cacheKeys],
      delete: async key => deleted.push(key)
    },
    URL,
    Response,
    fetch: async () => { throw Error(fetchError); }
  });

  const dispatch = (name, props = {}) => {
    let promise;
    handlers[name]({ ...props, waitUntil: p => promise = p, respondWith: p => promise = p });
    return promise;
  };

  return {
    dispatch,
    deleted,
    precached,
    claimed: () => claimed,
    skipped: () => skipped
  };
}

module.exports = { createServiceWorkerHarness };
