const base = 'https://api.woovi-sandbox.com/api/v1/charge';
const knownStates = new Set(['ACTIVE','COMPLETED','EXPIRED']);

async function woovi(appId, path, method, body) {
  const response = await fetch(base + path,{
    method, headers:{Authorization:appId,'Content-Type':'application/json'},
    body:body ? JSON.stringify(body) : undefined,
    redirect:'error', signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Falha na API sandbox ('+response.status+').');
  return (await response.json()).charge;
}

function safeImage(value) {
  try {
    const url = new URL(value);
    return url.origin === 'https://api.woovi-sandbox.com' ? url.href : null;
  } catch { return null; }
}

async function saveStatus(db, order, charge) {
  if (charge?.correlationID !== order.id || charge.value !== order.total_cents || !knownStates.has(charge.status)) {
    throw new Error('A cobrança sandbox não corresponde ao pedido.');
  }
  await db.prepare(`INSERT INTO pix_sandbox (order_id,status)
    VALUES (?,?) ON CONFLICT(order_id) DO UPDATE SET status=excluded.status,updated_at=CURRENT_TIMESTAMP
    WHERE pix_sandbox.status != 'COMPLETED'`).bind(order.id,charge.status).run();
  return db.prepare('SELECT status FROM pix_sandbox WHERE order_id = ?').bind(order.id).first();
}

export async function createSandboxPix(env, order) {
  const charge = await woovi(env.WOOVI_SANDBOX_APP_ID,'?return_existing=true','POST',{
    correlationID:order.id,value:order.total_cents,comment:'Simulação BubassauroVapes'
  });
  const {status} = await saveStatus(env.DB,order,charge);
  return {status, brCode:status === 'ACTIVE' ? charge.brCode : null, qrCodeImage:status === 'ACTIVE' ? safeImage(charge.qrCodeImage) : null};
}

export async function sandboxPixStatus(env, id) {
  const order = await env.DB.prepare(`SELECT o.id,o.total_cents,p.status FROM demo_orders o
    JOIN pix_sandbox p ON p.order_id=o.id WHERE o.id=? AND o.payment='Pix'`).bind(id).first();
  if (!order) return null;
  if (order.status !== 'ACTIVE') return {status:order.status};
  const charge = await woovi(env.WOOVI_SANDBOX_APP_ID,'/'+id,'GET');
  return saveStatus(env.DB,order,charge);
}
