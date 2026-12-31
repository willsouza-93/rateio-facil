const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'..','..');
const assets = {'/':'index.html','/index.html':'index.html','/app.js':'app.js','/rateio-core.js':'rateio-core.js','/service-worker.js':'service-worker.js','/manifest.json':'manifest.json','/icon.svg':'icon.svg'};
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.svg':'image/svg+xml'};
http.createServer((request,response)=>{
  const file=assets[new URL(request.url,'http://localhost').pathname];
  if(!file){response.writeHead(404);return response.end('Not found')}
  response.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'});
  fs.createReadStream(path.join(root,file)).pipe(response);
}).listen(Number(process.env.PORT||4173),'127.0.0.1');
