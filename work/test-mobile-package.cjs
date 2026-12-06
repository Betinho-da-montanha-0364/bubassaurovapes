const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('outputs/BUBASSAUROVAPES-celular.html','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(r=>r[1]);
assert.equal(scripts.length,3);
assert(!/<(?:script|link|img)\b[^>]*(?:src|href)="(?!data:)[^"]*\.(?:js|css|png|webp)"/.test(html));
const ids=new Map();
const byId=id=>{
  if(!ids.has(id))ids.set(id,{value:'',innerHTML:'',textContent:'',listeners:{},options:[],add(x){this.options.push(x)},addEventListener(type,fn){this.listeners[type]=fn}});
  return ids.get(id);
};
const context={document:{getElementById:byId,addEventListener(){}},window:{addEventListener(){}},location:{hash:''},Intl,Option:function(text,value){this.text=text;this.value=value}};
vm.createContext(context);
for(const script of scripts)vm.runInContext(script,context);
assert.equal((byId('catalog').innerHTML.match(/<article /g)||[]).length,24);
assert.match(byId('catalog').innerHTML,/src="data:image\/webp;base64,/);
assert.match(byId('quiz').innerHTML,/Pergunta/);
assert.equal(vm.runInContext('Object.keys(mobileImages).length',context),1739);
console.log('HTML único validado: catálogo, imagens e guia carregam sem arquivos externos.');
