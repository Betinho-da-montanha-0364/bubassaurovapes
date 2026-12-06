import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import prices from './catalog-prices.mjs';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(readFileSync(new URL('./migrations/0001_demo_orders.sql', import.meta.url), 'utf8'));
const DB = { prepare(sql) {
  const statement = sqlite.prepare(sql);
  return {bind(...params) {return {first:()=>statement.get(...params),run:()=>statement.run(...params)};}};
}};
const origin = 'https://checkout.example';
const id = Object.keys(prices)[0];
const order = {id:crypto.randomUUID(),payment:'Pix',region:'Sul',items:[{id,quantity:2}],expectedTotal:1599+2*prices[id][1]};
function submit(body, headers = {}) {
  return worker.fetch(new Request(origin+'/api/demo-orders',{
    method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...headers},body:JSON.stringify(body)
  }),{DB});
}
assert.equal((await submit(order,{Origin:'https://other.example'})).status,403);
assert.equal((await submit({...order,expectedTotal:1})).status,409);
assert.equal((await submit({...order,region:'Nordeste'})).status,400);
assert.equal((await submit({...order,items:[{id:'99999999',quantity:1}]})).status,409);
const first = await submit(order);
assert.equal(first.status,200);
const result = await first.json();
assert.equal(result.totalCents,order.expectedTotal);
assert.equal(result.status,'simulado');
assert.deepEqual(await (await submit(order)).json(),result);
assert.equal((await submit({...order,region:'Sudeste'})).status,409);
assert.equal(sqlite.prepare('SELECT count(*) AS count FROM demo_orders').get().count,1);
console.log('Pedido persistido. Total, região, origem, indisponibilidade e repetição validados.');
sqlite.exec(readFileSync(new URL('./migrations/0002_woovi_sandbox.sql', import.meta.url), 'utf8'));
let status = 'ACTIVE';
let calls = 0;
globalThis.fetch = async (url, options) => {
  assert.match(url,/^https:\/\/api\.woovi-sandbox\.com\/api\/v1\/charge/);
  assert.equal(options.headers.Authorization,'test-fixture');
  calls++;
  const body = options.body ? JSON.parse(options.body) : null;
  return Response.json({charge:{correlationID:body?.correlationID ?? order.id,value:order.expectedTotal,status,brCode:'test-pix',qrCodeImage:'https://api.woovi-sandbox.com/test.png'}});
};
const env = {DB,WOOVI_SANDBOX_APP_ID:'test-fixture'};
const create = await worker.fetch(new Request(origin+'/api/demo-orders',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(order)
}),env);
assert.equal((await create.json()).pix.brCode,'test-pix');
status='COMPLETED';
const request = () => new Request(origin+'/api/demo-orders/'+order.id+'/pix');
assert.equal((await (await worker.fetch(request(),env)).json()).status,'COMPLETED');
assert.equal((await (await worker.fetch(request(),env)).json()).status,'COMPLETED');
assert.equal(calls,2);
assert.equal(sqlite.prepare('SELECT status FROM pix_sandbox').get().status,'COMPLETED');
console.log('Woovi sandbox simulada: cobrança, QR de teste e confirmação gravada no banco.');
