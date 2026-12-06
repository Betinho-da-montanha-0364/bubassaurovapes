import { readFile, writeFile } from 'node:fs/promises';

const catalogFile = new URL('../outputs/catalogo.js', import.meta.url);
const csvFile = new URL('./catalogo-medusa.csv', import.meta.url);
const assetBase = new URL(process.env.CATALOG_ASSET_BASE || 'https://bubassaurovapes-pedidos.da6021217.workers.dev/');
const catalogText = await readFile(catalogFile,'utf8');
const catalog = JSON.parse(catalogText.trim().replace(/^const items = /,'').replace(/;$/,''));

const entries = catalog.flatMap(item => {
  const photos = [...new Set([item.photo,...(item.photos ?? [])].filter(Boolean))];
  if (!photos.length) return [];
  return [{item,photos:photos.map(photo=>new URL(photo,assetBase).href)}];
});
const imageCount = Math.max(0,...entries.map(entry=>entry.photos.length));
const header = [
  'Product Handle','Product Title','Product Status','Product Subtitle','Product External Id','Product Thumbnail',
  ...Array.from({length:imageCount},(_,i)=>'Product Image '+(i+1)),
  'Variant Title','Variant Sku','Variant Manage Inventory','Variant Allow Backorder',
  'Variant Option 1 Name','Variant Option 1 Value','Variant Price BRL','Variant Metadata'
];

const lines = [header];
for (const {item,photos} of entries) {
  const variants = item.variants?.length ? item.variants : [item];
  const used = new Set();
  for (const variant of variants) {
    const simple = variant === item;
    const key = simple ? String(item.id) : item.id + '-' + variant.id;
    let name = simple ? 'Padrão' : String(variant.name || 'Variante');
    if (used.has(name)) name += ' ('+variant.id+')';
    used.add(name);
    const price = Number.isFinite(variant.price) && variant.price >= 0.01 ? variant.price.toFixed(2) : '';
    lines.push([
      'bubassauro-'+item.id,item.name,'draft',item.category,String(item.id),photos[0],
      ...Array.from({length:imageCount},(_,i)=>photos[i] ?? ''),
      name,'BUBA-'+key,true,false,'Modelo',name,price,
      JSON.stringify({source_store:item.store,source_url:item.source || null,source_sku:item.sku || null,
        reference_stock:variant.stock ?? null,brand:item.brand || null,variant_photo:variant.photo ? new URL(variant.photo,assetBase).href : null})
    ]);
  }
}
const escape = value=>'"'+String(value).replaceAll('"','""')+'"';
await writeFile(csvFile,lines.map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n','utf8');
console.log(entries.length+' registros de catálogo e '+(lines.length-1)+' linhas de variantes em BRL, como rascunho.');
