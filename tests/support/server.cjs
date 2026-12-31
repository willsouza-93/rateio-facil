const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const assets = new Map([
  ['/', 'index.html'],
  ...[
    'index.html',
    'app.js',
    'src/domain/money.mjs',
    'src/domain/ledger.mjs',
    'src/domain/allocation.mjs',
    'src/domain/settlement.mjs',
    'src/infrastructure/state-codec.mjs',
    'src/application/drafts.mjs',
    'service-worker.js',
    'manifest.json',
    'icon.svg'
  ].map(file => [`/${file}`, file])
]);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};

http.createServer((request, response) => {
  const file = assets.get(new URL(request.url, 'http://localhost').pathname);
  if (!file) {
    response.writeHead(404);
    return response.end('Not found');
  }
  response.writeHead(200, {
    'Content-Type': types[path.extname(file)],
    'Cache-Control': 'no-store'
  });
  fs.createReadStream(path.join(root, file)).pipe(response);
}).listen(Number(process.env.PORT || 4173), '127.0.0.1');
