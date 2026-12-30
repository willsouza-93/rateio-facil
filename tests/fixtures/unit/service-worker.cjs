const harnessConfig = {
  origin: 'https://rateio.test',
  scope: 'https://rateio.test/',
  cacheKeys: ['other-app', 'rateio-pwa-v9', 'rateio-pwa-v13'],
  cachedShell: { path: './index.html', body: 'app shell' },
  fetchError: 'offline'
};

const precache = ['./index.html', './app.js', './rateio-core.js', './manifest.json'];
const activation = {
  expectedDeleted: ['rateio-pwa-v9'],
  message: { data: { type: 'SKIP_WAITING' } }
};
const fallback = {
  navigation: { url: 'https://rateio.test/rota', method: 'GET', mode: 'navigate' },
  script: { url: 'https://rateio.test/app.js', method: 'GET', mode: 'cors' },
  missing: { url: 'https://rateio.test/missing.js', method: 'GET', mode: 'cors' },
  expected: { shell: 'app shell', scriptType: 'error' }
};
const ignoredRequests = [
  { url: 'https://other.test/', method: 'GET', mode: 'navigate' },
  { url: 'https://rateio.test/', method: 'POST', mode: 'navigate' }
];

module.exports = { harnessConfig, precache, activation, fallback, ignoredRequests };
