import prices from './catalog-prices.mjs';
import {createSandboxPix,sandboxPixStatus} from './woovi-sandbox.mjs';

const regions = new Set(['Centro-Oeste','Sudeste','Sul']);
const methods = new Set(['Pix','Cartão de débito']);
const shipping = 1599;
const json = (data, status = 200) => Response.json(data, {status, headers:{'Cache-Control':'no-store'}});

async function createOrder(request, env) {
  const db = env.DB;
  const url = new URL(request.url);
  if (request.headers.get('Origin') !== url.origin) return json({error:'Origem inválida.'}, 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({error:'Envie JSON.'}, 415);
  const reader = request.body?.getReader();
  if (!reader) return json({error:'Pedido vazio.'}, 400);
  const decoder = new TextDecoder();
  let data = '';
  let bytes = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 6000) {
      await reader.cancel();
      return json({error:'Pedido acima do limite.'}, 413);
    }
    data += decoder.decode(value, {stream:true});
  }
  data += decoder.decode();
  let body;
  try { body = JSON.parse(data); } catch { return json({error:'JSON inválido.'}, 400); }
  if (typeof body?.id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.id)
    || !methods.has(body.payment) || !regions.has(body.region) || !Array.isArray(body.items)
    || !body.items.length || body.items.length > 50 || !Number.isSafeInteger(body.expectedTotal)) {
    return json({error:'Revise os dados do pedido.'}, 400);
  }
  const selected = new Map();
  for (const line of body.items) {
    if (typeof line?.id !== 'string' || !/^\d+(?::[\w-]+)?$/.test(line.id)
      || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 99 || selected.has(line.id)) {
      return json({error:'Revise os itens do carrinho.'}, 400);
    }
    selected.set(line.id,line.quantity);
  }
  const normalized = [...selected].sort(([a],[b])=>a.localeCompare(b));
  const fingerprint = JSON.stringify([body.payment,body.region,body.expectedTotal,normalized]);
  const lookup = db.prepare('SELECT id, created_at, total_cents, request_json FROM demo_orders WHERE id = ?').bind(body.id);
  const previous = await lookup.first();
  if (previous) return orderResponse(previous, fingerprint, body.payment, env);
  const items = [];
  let total = shipping;
  for (const [id,quantity] of normalized) {
    if (!Object.hasOwn(prices,id)) return json({error:'Há itens indisponíveis. Revise o carrinho.'}, 409);
    const [name,unitCents] = prices[id];
    total += unitCents * quantity;
    items.push({id,name,quantity,unitCents});
  }
  if (total !== body.expectedTotal) return json({error:'O total mudou. Atualize o catálogo e confira o pedido.'}, 409);
  await db.prepare(`INSERT INTO demo_orders
    (id,payment,region,shipping_cents,total_cents,items_json,request_json)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`)
    .bind(body.id,body.payment,body.region,shipping,total,JSON.stringify(items),fingerprint).run();
  return orderResponse(await lookup.first(), fingerprint, body.payment, env);
}

async function orderResponse(order, fingerprint, payment, env) {
  if (order.request_json !== fingerprint) return json({error:'O código do pedido já está em uso.'}, 409);
  const data = {id:order.id,createdAt:order.created_at,totalCents:order.total_cents,status:'simulado'};
  if (payment === 'Pix' && env.WOOVI_SANDBOX_APP_ID) data.pix = await createSandboxPix(env,order);
  return json(data);

}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      const pixPath = pathname.match(/^\/api\/demo-orders\/([0-9a-f-]{36})\/pix$/);
      if (pixPath && request.method === 'GET' && env.WOOVI_SANDBOX_APP_ID) {
        const status = await sandboxPixStatus(env,pixPath[1]);
        return status ? json(status) : json({error:'Cobrança de teste não encontrada.'},404);
      }
      if (pathname !== '/api/demo-orders') return json({error:'Rota inexistente.'}, 404);
      if (request.method !== 'POST') return json({error:'Método não permitido.'}, 405);
      return await createOrder(request, env);
    } catch (error) {
      console.error('Falha no registro simulado',error);
      return json({error:'O registro está temporariamente indisponível.'}, 503);
    }
  }
};
