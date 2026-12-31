const harnessConfig = {
  origin: 'https://rateio.test',
  scope: 'https://rateio.test/',
  cacheKeys: ['other-app', 'rateio-pwa-v9', 'rateio-pwa-v13', 'rateio-pwa-v14'],
  cachedShell: { path: './index.html', body: 'app shell' },
  fetchError: 'offline'
};

const precache = [
  './', './index.html', './app.js',
  './src/domain/money.mjs',
  './src/domain/ledger.mjs',
  './src/domain/allocation.mjs',
  './src/domain/settlement.mjs',
  './src/infrastructure/state-codec.mjs',
  './src/application/drafts.mjs',
  './manifest.json', './icon.svg'
];
const activation = {
  expectedDeleted: ['rateio-pwa-v9', 'rateio-pwa-v13'],
  message: { data: { type: 'SKIP_WAITING' } }
};
const fallback = {
  navigation: { url: 'https://rateio.test/rota', method: 'GET', mode: 'navigate' },
  scripts: [
    { url: 'https://rateio.test/app.js', method: 'GET', mode: 'cors' },
    { url: 'https://rateio.test/src/domain/money.mjs', method: 'GET', mode: 'cors' }
  ],
  missing: { url: 'https://rateio.test/missing.js', method: 'GET', mode: 'cors' },
  expected: { shell: 'app shell', scriptType: 'error' }
};
const ignoredRequests = [
  { url: 'https://other.test/', method: 'GET', mode: 'navigate' },
  { url: 'https://rateio.test/', method: 'POST', mode: 'navigate' }
];

module.exports = { harnessConfig, precache, activation, fallback, ignoredRequests };
