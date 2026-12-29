const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
function harness() {
  const handlers={}, deleted=[], cacheMatches=[], precached=[];
  let claimed=false, skipped=false;
  const cache={
    addAll:async assets=>precached.push(...assets),
    match:async request=>{cacheMatches.push(request);return request==='./index.html'?new Response('app shell'):undefined}
  };
  runInNewContext(readFileSync(require.resolve('../../service-worker.js'),'utf8'),{
    self:{location:{origin:'https://rateio.test'},registration:{scope:'https://rateio.test/'},
      addEventListener:(name,handler)=>handlers[name]=handler,clients:{claim:async()=>{claimed=true}},skipWaiting:async()=>{skipped=true}},
    caches:{open:async()=>cache,keys:async()=>['other-app','rateio-pwa-v9','rateio-pwa-v13'],delete:async key=>deleted.push(key)},
    URL,Response,fetch:async()=>{throw Error('offline')}
  });
  const dispatch=(name,props={})=>{let promise;handlers[name]({...props,waitUntil:p=>promise=p,respondWith:p=>promise=p});return promise};
  return {dispatch,deleted,precached,cacheMatches,claimed:()=>claimed,skipped:()=>skipped};
}
test('SW: pre-cache inclui scripts novos e manifest',async()=>{
  const h=harness(); await h.dispatch('install');
  for (const asset of ['./index.html','./app.js','./rateio-core.js','./manifest.json']) assert.ok(h.precached.includes(asset));
});
test('SW: limpa apenas caches do Rateio e aguarda clients.claim',async()=>{
  const h=harness();await h.dispatch('activate');
  assert.deepEqual(h.deleted,['rateio-pwa-v9']);assert.equal(h.claimed(),true);
  await h.dispatch('message',{data:{type:'SKIP_WAITING'}});assert.equal(h.skipped(),true);
});
test('SW: fallback HTML só para navegação; recurso ausente não recebe HTML',async()=>{
  const h=harness();
  const res=await h.dispatch('fetch',{request:{url:'https://rateio.test/rota',method:'GET',mode:'navigate'}});
  assert.equal(await res.text(),'app shell');
  const script=await h.dispatch('fetch',{request:{url:'https://rateio.test/app.js',method:'GET',mode:'cors'}});
  assert.equal(script.type,'error');
  assert.equal(h.dispatch('fetch',{request:{url:'https://rateio.test/missing.js',method:'GET',mode:'cors'}}),undefined);
});
test('SW: ignora requests externas e método POST',()=>{
  const h=harness();
  for(const request of [{url:'https://other.test/',method:'GET',mode:'navigate'},{url:'https://rateio.test/',method:'POST',mode:'navigate'}]){
    assert.equal(h.dispatch('fetch',{request}),undefined);
  }
});
