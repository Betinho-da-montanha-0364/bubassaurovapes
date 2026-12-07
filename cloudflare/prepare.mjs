import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const from = path => new URL('../outputs/' + path, import.meta.url);
const to = path => new URL('./site/' + path, import.meta.url);
const input = (await readFile(from('catalogo.js'), 'utf8')).trim();
const catalog = JSON.parse(input.replace(/^const items = /, '').replace(/;$/, '')).filter(item => String(item.id) !== '80');
const photos = new Set();
const prices = {};
for (const item of catalog) {
  const images = [item.photo, ...(item.photos ?? [])].filter(Boolean);
  for (const path of [...images, ...(item.variants ?? []).map(variant => variant.photo)]) {
    if (path && !path.startsWith('https://')) photos.add(path);
  }
  if (!images.length) continue;
  const variants = item.variants ?? [];
  for (const variant of variants.length ? variants : [item]) {
    if (variant.stock !== true || !Number.isFinite(variant.price) || variant.price < 0.01) continue;
    const id = variant === item ? String(item.id) : item.id + ':' + variant.id;
    const name = variant === item ? item.name : item.name + ' · ' + variant.name;
    prices[id] = [name, Math.round(variant.price * 100)];
  }
}
await writeFile(new URL('./catalog-prices.mjs', import.meta.url), 'export default ' + JSON.stringify(prices) + ';\n');
await mkdir(to(''), {recursive:true});
const html = await readFile(from('index.html'), 'utf8');
for (const match of html.matchAll(/src="([\w.-]+\.(?:webp|png))"/g)) photos.add(match[1]);
const directories = new Set([...photos].filter(path=>path.includes('/')).map(path=>path.slice(0,path.lastIndexOf('/')+1)));
await Promise.all([...directories].map(path=>mkdir(to(path), {recursive:true})));
await Promise.all([...photos,'gestao.js','loja.css'].map(path=>copyFile(from(path),to(path))));
await writeFile(to('catalogo.js'), 'const items = ' + JSON.stringify(catalog) + ';\n');
await writeFile(to('index.html'), html.replace('<head>', '<head>\n<meta name="orders-api" content="/api/demo-orders">'));
console.log(Object.keys(prices).length + ' itens aptos à simulação e ' + photos.size + ' imagens preparados.');
