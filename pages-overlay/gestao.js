(() => {
  'use strict';
  const get = byId;
  const storage = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
    }
  };
  const changesKey = 'bubassauro-edicoes-v1';
  const cartKey = 'bubassauro-carrinho-v1';
  const undoKey = 'bubassauro-desfazer-v1';
  const edits = Object.assign(Object.create(null), storage.read(changesKey, {}));
  const cart = Object.assign(Object.create(null), storage.read(cartKey, {}));
  let undo = storage.read(undoKey, []);
  if (!Array.isArray(undo)) undo=[];
  const original = new Map(items.map(item => [item.id, { ...item }]));
  const editor = get('editor-form');
  const admin = get('admin');
  const details = get('details');
  const bag = get('bag');
  const setStatus = (id,text) => { get(id).textContent=text; };
  const availability = { true:'Em estoque', false:'Indisponível', null:'A confirmar' };
  const formatPrice = price => !validCatalogPrice(price) ? 'Preço a confirmar' : money.format(price);

  function validPhoto(path) {
    if (/^[\w-]+(?:\/[\w.-]+)*\.(?:webp|png|jpe?g|avif)$/i.test(path) && !path.split('/').some(part => part === '..')) return true;
    try { return new URL(path).protocol === 'https:'; } catch { return false; }
  }

  function applyEdit(item, change) {
    if (!change || typeof change !== 'object') return;
    if (typeof change.name === 'string' && change.name.trim()) item.name=change.name.trim();
    if (change.price === null || validCatalogPrice(change.price)) item.price=change.price;
    if (change.stock === null || typeof change.stock === 'boolean') item.stock=change.stock;
    if (Array.isArray(change.photos) && change.photos.every(path => typeof path === 'string' && validPhoto(path))) {
      item.photos=[...new Set(change.photos)];
      item.photo=item.photos[0] || '';
      item.photoUnavailable=!item.photo;
    }
    if (item.price !== original.get(item.id).price) item.note='Preço editado';
  }

  const sourceKey='bubassauro-dados-de-origem-v1';
  const sourceData=Object.assign(Object.create(null),storage.read(sourceKey,{}));
  let reviewedSources=[];
  function applySource(item, source) {
    const base=original.get(item.id);
    const price=validCatalogPrice(source.price) ? source.price : null;
    const updated={...base,sourcePrice:price,price,photos:source.photos,
      photo:source.photos[0] || '',photoUnavailable:!source.photos.length,
      priceChecked:source.checked || base.priceChecked};
    original.set(item.id,updated);
    Object.assign(item,updated);
    applyEdit(item,edits[item.id]);
  }
  for (const item of items) {
    if (sourceData[item.id]) applySource(item,sourceData[item.id]);
    else applyEdit(item,edits[item.id]);
  }

  function photosFor(item) {
    return item.photos ?? (item.photo ? [item.photo] : []);
  }

  function renderDetails(item, variantId = '') {
    const variant=item.variants?.find(v=>String(v.id)===String(variantId));
    const active=variant ? {...item,price:variant.price,stock:variant.stock,note:'Variante na origem'} : item;
    const photos=photosFor(item);
    const canAdd=validCatalogPrice(active.price) && active.stock === true && (!item.variants?.length || Boolean(variant));
    const cartId=item.id+(variant ? ':'+variant.id : '');
    get('details-title').textContent=item.name;
    get('details-body').innerHTML=product(active,'',false);
    observeGalleries(get('details-body'));
    const card=get('details-body').querySelector('.card');
    const title=card.querySelector('h3');
    title.remove();
    const actions=document.createElement('div');
    actions.className='actions';
    actions.innerHTML='<p class="muted">'+safe(availability[String(active.stock)] || 'A confirmar')+' · '+photos.length+' '+(photos.length === 1 ? 'foto' : 'fotos')+'</p><button type="button" class="primary" data-add-cart="'+cartId+'"'+(canAdd ? '' : ' disabled')+'>Adicionar ao carrinho de teste</button>';
    card.append(actions);
    const review = document.createElement('div');
    review.className = 'actions';
    review.innerHTML = '<label class="field">Sua avaliação neste navegador<select><option value="">Sem avaliação</option>'+[1,2,3,4,5].map(score=>'<option value="'+score+'">'+score+' de 5</option>').join('')+'</select></label>';
    const rating = review.querySelector('select');
    rating.value = localRatings[item.id] ?? '';
    rating.addEventListener('change', () => {
      if (rating.value) localRatings[item.id] = Number(rating.value);
      else delete localRatings[item.id];
      const saved = saveDemoData('bubassauro-avaliacoes', localRatings);
      renderDetails(item, variantId);
      get('details-body').querySelector('[data-local-review] select')?.focus();
      setStatus('details-status', saved ? 'Avaliação atualizada neste navegador.' : 'Avaliação disponível nesta sessão.');
      resetCatalog();
    });
    review.dataset.localReview = '';
    card.append(review);
    const fields={...(item.sku ? {'Código na origem':item.sku} : {}),...item.specs,...(item.compatibility ? {'Compatibilidade':item.compatibility} : {})};
    const specs=Object.entries(fields).map(([key,value])=>{
      const source=item.specSources?.[key];
      return '<dt>'+safe(key)+'</dt><dd>'+safe(value)+(source ? '<small>'+safe(source.tipo)+'</small>' : '')+'</dd>';
    }).join('');
    const equivalents=item.groupKey ? items.filter(other=>hasCatalogPhoto(other) && other.id!==item.id && other.store!==item.store && other.groupKey===item.groupKey) : [];
    const options=item.variants?.length ? '<label class="field">Variante<select id="detail-variant" data-model="'+item.id+'"><option value="">Escolha uma variante</option>'+item.variants.map(v=>'<option value="'+v.id+'"'+(v===variant ? ' selected' : '')+'>'+safe(v.name)+' · '+safe(formatPrice(v.price))+(v.stock === false ? ' · indisponível' : '')+'</option>').join('')+'</select></label>' : '';
    get('details-options').innerHTML=options+(specs ? '<h3>Especificações verificadas</h3><dl>'+specs+'</dl>' : '')+
      (equivalents.length ? '<h3>Outras fontes do mesmo modelo</h3><ul>'+equivalents.map(other=>'<li><button data-details="'+other.id+'">'+safe(other.store)+' · '+safe(formatPrice(other.price))+'</button></li>').join('')+'</ul>' : '')+
      '<p class="muted">Fonte: '+(/^https:\/\//.test(item.source) ? '<a href="'+safe(item.source)+'" target="_blank" rel="noopener">'+safe(item.store)+'</a>' : safe(item.store))+(item.priceChecked ? ' · '+item.priceChecked.split('-').reverse().join('/') : '')+'</p><div class="actions">'+(photos.length ? '<button type="button" id="enlarge-photo">Ampliar foto atual</button>' : '')+'<button type="button" id="copy-detail">Copiar link da ficha</button></div>';
    if (variant?.photo && photos.includes(variant.photo)) {
      card.querySelector('[data-photo-select="'+photos.indexOf(variant.photo)+'"]')?.click();
    }
    setStatus('details-status',variant && !variant.photo ? 'Foto específica a confirmar. A galeria mostra o modelo.' : '');
  }

  function cartProduct(key) {
    const [id,variation]=String(key).split(':');
    const model=productsById.get(Number(id));
    if (!hasCatalogPhoto(model)) return null;
    if (!variation) return model;
    const v=model.variants?.find(value=>String(value.id)===variation);
    return v ? {...model,name:model.name+' · '+v.name,price:v.price,stock:v.stock} : null;
  }

  function getCartLines() {
    return Object.entries(cart).flatMap(([id,quantity]) => {
      const item=cartProduct(id);
      return item && Number.isInteger(quantity) && quantity > 0 && quantity <= 99 ? [{id,item,quantity}] : [];
    });
  }

  const ordersApi = document.querySelector?.('meta[name="orders-api"]')?.content;
  let submittingOrder = false;
  let pendingOrder;
  function renderCart() {
    const lines=getCartLines();
    setStatus('bag-count',String(lines.reduce((sum,line) => sum + line.quantity,0)));
    const total=lines.reduce((sum,{item,quantity}) => sum + Math.round((item.price ?? 0)*100)*quantity,0);
    const delivery=lines.length ? Number(get('demo-delivery').value) : 0;
    setStatus('bag-total',money.format((total+delivery)/100));
    get('bag-items').innerHTML=lines.length ? lines.map(({id,item,quantity}) =>
      '<li><div><strong>'+safe(item.name)+'</strong><br><span class="muted">'+safe(formatPrice(item.price))+' por unidade</span></div><div class="quantity"><button type="button" data-cart-id="'+safe(id)+'" data-cart-delta="-1" aria-label="Diminuir quantidade">−</button><span>'+quantity+'</span><button type="button" data-cart-id="'+safe(id)+'" data-cart-delta="1" aria-label="Aumentar quantidade">+</button><button type="button" data-cart-id="'+safe(id)+'" data-cart-delta="0">Remover</button></div></li>'
    ).join('') : '<li>O carrinho de teste está vazio.</li>';
    get('simulate-order').disabled=submittingOrder || !lines.length || lines.some(({item}) => item.stock !== true || !validCatalogPrice(item.price));
    return lines;
  }

  function updateCart(id, delta) {
    const item=cartProduct(id);
    if (!item || delta > 0 && (item.stock !== true || !validCatalogPrice(item.price))) return false;
    const quantity=delta === 0 ? 0 : Math.min(99, Math.max(0, (Number(cart[id]) || 0)+delta));
    if (quantity) cart[id]=quantity;
    else delete cart[id];
    storage.write(cartKey,cart);
    renderCart();
    return true;
  }

  function renderAdminList() {
    const query=normalize(get('admin-search').value.trim());
    const missing=get('admin-missing').checked;
    const matches=items.filter(item => (!missing || !validCatalogPrice(item.price) || !photosFor(item).length || item.stock === null || item.missingGallery) &&
      normalize(item.name+' '+item.store).includes(query));
    const select=get('admin-product');
    const previous=select.value;
    select.replaceChildren(new Option('Selecione um produto',''));
    for (const item of matches) select.add(new Option(item.name+' · '+item.store,item.id));
    select.value=matches.some(item => String(item.id) === previous) ? previous : '';
    setStatus('admin-count',matches.length+' produtos');
    loadEditor();
  }

  function loadEditor() {
    const item=productsById.get(Number(get('admin-product').value));
    editor.hidden=!item;
    if (!item) return;
    get('admin-name').value=item.name;
    get('admin-price').value=item.price ?? '';
    get('admin-stock').value=String(item.stock);
    get('admin-photos').value=photosFor(item).join('\n');
    const source=original.get(item.id);
    const date=source.priceChecked ? ' · '+source.priceChecked.split('-').reverse().join('/') : '';
    setStatus('admin-origin','Preço de origem · '+formatPrice(source.sourcePrice ?? source.price)+date);
    setStatus('admin-current-price','Preço atual · '+formatPrice(item.price));
  }

  function exportCatalog() {
    const file=new Blob(['const items = '+JSON.stringify(items,null,2).replace(/</g,'\\u003c')+';\n'],{type:'text/javascript;charset=utf-8'});
    const url=URL.createObjectURL(file);
    const link=document.createElement('a');
    link.href=url;
    link.download='catalogo.js';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    setStatus('admin-status','Arquivo exportado. Substitua o catalogo.js na pasta do site para aplicar a todos que abrirem essa cópia.');
  }

  get('open-admin').addEventListener('click',() => {
    setStatus('admin-status','');
    renderAdminList();
    renderHistory();
    get('undo-edit').disabled=!undo.length;
    admin.showModal();
  });
  get('admin-search').addEventListener('input',renderAdminList);
  get('admin-missing').addEventListener('change',renderAdminList);
  get('admin-product').addEventListener('change',loadEditor);
  get('export-catalog').addEventListener('click',exportCatalog);
  editor.addEventListener('submit',event => {
    event.preventDefault();
    const item=productsById.get(Number(get('admin-product').value));
    if (!item) return;
    const name=get('admin-name').value.trim();
    const priceInput=get('admin-price');
    const price=priceInput.value === '' ? null : priceInput.valueAsNumber;
    const stockValue=get('admin-stock').value;
    const stock=stockValue === 'null' ? null : stockValue === 'true';
    const photos=get('admin-photos').value.split(/\r?\n/).map(path => path.trim()).filter(Boolean);
    if (!name || price !== null && !validCatalogPrice(price) || !photos.every(validPhoto)) {
      setStatus('admin-status','Confira o nome, o preço (mínimo de R$ 0,01) e os endereços das fotos.');
      return;
    }
    const change={name,price,stock,photos};
    const before=item.price;
    rememberUndo([item.id]);
    edits[item.id]=change;
    applyEdit(item,change);
    recordHistory([{id:item.id,name:item.name,before,after:price}]);
    item.note=price === original.get(item.id).price ? original.get(item.id).note : 'Preço editado';
    const saved=storage.write(changesKey,edits);
    renderCatalog();
    renderQuiz();
    renderCart();
    renderAdminList();
    setStatus('admin-status',saved ? 'Alterações salvas neste navegador.' : 'Alterações aplicadas nesta sessão. Exporte o catálogo para guardar.');
  });

  let pixPanel;
  let pixPoll;
  function clearPixPanel() {
    clearTimeout(pixPoll);
    pixPanel?.remove();
    pixPanel = undefined;
  }
  function showSandboxPix(order, pix) {
    clearPixPanel();
    const panel = document.createElement('section');
    pixPanel = panel;
    panel.className = 'panel';
    panel.setAttribute('aria-label','Pix de teste');
    const heading = document.createElement('h3');
    heading.textContent = 'Pix de teste da Woovi';
    const status = document.createElement('p');
    status.setAttribute('role','status');
    panel.append(heading,status);
    const update = state => {
      status.textContent = {ACTIVE:'Aguardando confirmação no ambiente de teste.',COMPLETED:'Pix de teste confirmado pela Woovi.',EXPIRED:'O Pix de teste expirou.'}[state];
      if (state !== 'ACTIVE') for (const control of panel.querySelectorAll('img, label')) control.remove();
    };
    if (pix.status === 'ACTIVE') {
      const label = document.createElement('label');
      label.className = 'field';
      label.textContent = 'Pix Copia e Cola de teste';
      const input = document.createElement('input');
      input.readOnly = true;
      input.value = pix.brCode || '';
      input.addEventListener('focus',()=>input.select());
      label.append(input);
      if (pix.qrCodeImage) {
        const image = document.createElement('img');
        image.src = pix.qrCodeImage;
        image.width = 180;
        image.height = 180;
        image.alt = 'QR Code Pix de teste';
        panel.append(image);
      }
      panel.append(label);
      const poll = async () => {
        let state = 'ACTIVE';
        try {
          const response = await fetch(ordersApi+'/'+encodeURIComponent(order.id)+'/pix',{cache:'no-store'});
          if (response.ok) state = (await response.json()).status;
        } catch {}
        if (panel !== pixPanel) return;
        update(state);
        if (state === 'ACTIVE' && bag.open) pixPoll = setTimeout(poll,5000);
      };
      pixPoll = setTimeout(poll,5000);
    }
    update(pix.status);
    get('bag-status').after(panel);
  }
  bag.addEventListener('close',clearPixPanel);
  get('open-bag').addEventListener('click',() => {
    renderCart();
    setStatus('bag-status','');
    bag.showModal();
  });
  get('demo-delivery').addEventListener('change',renderCart);
  get('simulate-order').addEventListener('click',async () => {
    const lines=renderCart();
    if (!lines.length || get('simulate-order').disabled) return;
    const order = {
      date: new Date().toLocaleString('pt-BR'),
      payment: get('demo-payment').value,
      total: get('bag-total').textContent,
      products: lines.map(({item,quantity}) => quantity+' × '+item.name)
    };
    if (ordersApi) {
      const delivery = get('demo-delivery');
      const request = {
        payment:order.payment,
        region:delivery.selectedOptions[0].textContent.split(' · ')[0],
        items:lines.map(({id,quantity})=>({id,quantity})),
        expectedTotal:lines.reduce((sum,{item,quantity})=>sum + Math.round(item.price*100)*quantity,Number(delivery.value))
      };
      const signature = JSON.stringify(request);
      if (pendingOrder?.signature !== signature) pendingOrder = {signature,id:crypto.randomUUID()};
      clearPixPanel();
      submittingOrder = true;
      get('simulate-order').disabled = true;
      setStatus('bag-status','Registrando pedido simulado…');
      try {
        const response = await fetch(ordersApi,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...request,id:pendingOrder.id})});
        const result = await response.json();
        if (!response.ok) {
          setStatus('bag-status',result.error || 'Não foi possível registrar. Tente novamente.');
          return;
        }
        order.id = result.id;
        order.date = new Date(result.createdAt).toLocaleString('pt-BR');
        order.total = money.format(result.totalCents/100);
        setStatus('bag-status','Pedido simulado '+result.id+' registrado. Total '+order.total+'.');
        if (result.pix && bag.open) showSandboxPix(order,result.pix);
      } catch {
        setStatus('bag-status','Não foi possível confirmar o registro. Tente novamente.');
        return;
      } finally {
        submittingOrder = false;
        renderCart();
      }
    }
    const saved = saveDemoData('bubassauro-pedidos-teste', [order,...readDemoData('bubassauro-pedidos-teste',[]).filter(entry=>!order.id || entry.id!==order.id)].slice(0,50));
    if (ordersApi) return;
    setStatus('bag-status','Simulação concluída. Total '+order.total+(saved ? '. Pedido registrado neste navegador.' : '. O navegador não salvou o histórico.'));
  });
  get('open-demo-history').addEventListener('click', () => {
    const orders = readDemoData('bubassauro-pedidos-teste', []);
    get('demo-order-list').innerHTML = orders.length ? orders.map(order => '<li><strong>'+safe(order.total)+'</strong> · '+safe(order.date)+'<br>'+safe(order.payment)+'<br>'+(order.id ? 'Pedido '+safe(order.id)+'<br>' : '')+safe(order.products.join(' · '))+'</li>').join('') : '<li>Nenhum pedido simulado neste navegador.</li>';
    get('demo-history').showModal();
  });
  function showProduct(id) {
    const item=productsById.get(Number(id));
    if (!hasCatalogPhoto(item)) { history.replaceState(null,'','#catalogo'); return; }
    renderDetails(item);
    if (!details.open) details.showModal();
  }
  function route() {
    const match=location.hash.match(/^#produto-(\d+)$/);
    if (match) showProduct(match[1]);
  }
  details.addEventListener('close',() => {
    if (location.hash.startsWith('#produto-')) history.replaceState(null,'','#catalogo');
  });
  window.addEventListener('hashchange',route);
  get('details-options').addEventListener('change',event=>{
    const select=event.target.closest('[data-model]');
    if (!select) return;
    renderDetails(productsById.get(Number(select.dataset.model)),select.value);
    get('detail-variant')?.focus();
  });
  get('details-options').addEventListener('click',async event=>{
    if (event.target.id==='enlarge-photo') {
      const image=get('details-body').querySelector('.product-photo');
      if (!image) return;
      get('zoom-image').src=image.src;
      get('zoom-image').alt=image.alt;
      get('zoom').showModal();
    }
    if (event.target.id==='copy-detail') {
      try { await navigator.clipboard.writeText(location.href); setStatus('details-status','Link da ficha copiado.'); }
      catch { setStatus('details-status','Copie o endereço na barra do navegador.'); }
    }
  });
  document.addEventListener('click',event=>{
    const target=event.target.closest('[data-details],[data-buy],[data-add-cart],[data-cart-id]');
    if (!target) return;
    if (target.dataset.details || target.dataset.buy) {
      const id = target.dataset.details || target.dataset.buy;
      const item = productsById.get(Number(id));
      if (target.dataset.buy && item && !item.variants?.length && item.stock === true && validCatalogPrice(item.price) && updateCart(id,1)) {
        get('open-bag').click();
        setStatus('bag-status','Produto adicionado ao carrinho.');
        return;
      }
      history.replaceState(null,'','#produto-'+id);
      showProduct(id);
      if (target.dataset.buy) get('detail-variant')?.focus();
    } else if (target.dataset.addCart) {
      if (updateCart(target.dataset.addCart,1)) setStatus('details-status','Produto adicionado ao carrinho de teste.');
    } else {
      updateCart(target.dataset.cartId,Number(target.dataset.cartDelta));
      get('bag-items').querySelector('[data-cart-id="'+target.dataset.cartId+'"]')?.focus();
    }
  });

  const historyKey='bubassauro-historico-v1';
  const timeline=storage.read(historyKey,[]);
  let pendingBatch=[];

  function renderHistory() {
    get('admin-history').innerHTML=timeline.length ? timeline.map(entry=>
      '<li>'+safe(new Date(entry.when).toLocaleString('pt-BR'))+' · '+safe(entry.name)+' · '+safe(formatPrice(entry.before))+' → '+safe(formatPrice(entry.after))+'</li>'
    ).join('') : '<li>Sem alterações registradas.</li>';
  }

  function recordHistory(changes) {
    const when=new Date().toISOString();
    for (const change of changes) timeline.unshift({...change,when});
    timeline.splice(200);
    storage.write(historyKey,timeline);
    renderHistory();
  }

  get('download-prices').addEventListener('click',()=>{
    const entries=items.map(item=>{
      const name=item.name.replace(/[\r\n]/g,' ').replace(/"/g,'""');
      return item.id+';'+(!validCatalogPrice(item.price) ? '' : item.price.toFixed(2).replace('.',','))+';"'+name+'"';
    });
    const file=new Blob(['\ufeffid;preco;produto\n'+entries.join('\n')],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(file);
    const link=document.createElement('a');
    link.href=url;
    link.download='precos-bubassaurovapes.csv';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });

  function clearPreview() {
    pendingBatch=[];
    get('save-bulk').disabled=true;
    setStatus('bulk-review','');
  }
  get('bulk-data').addEventListener('input',clearPreview);
  get('preview-bulk').addEventListener('click',()=>{
    clearPreview();
    const lines=get('bulk-data').value.trim().replace(/^\ufeff/,'').split(/\r?\n/).filter(Boolean);
    if (lines[0]?.toLowerCase().startsWith('id;')) lines.shift();
    const prices=new Map();
    for (const line of lines) {
      const [id,value]=line.split(';');
      const item=productsById.get(Number(id));
      const raw=value?.trim();
      if (!item || raw===undefined || raw && !/^\d+(?:[.,]\d{1,2})?$/.test(raw) || prices.has(item.id)) {
        setStatus('bulk-review','Confira IDs, preços e linhas repetidas. Nenhuma alteração foi aplicada.');
        return;
      }
      const price=raw ? Number(raw.replace(',','.')) : null;
      if (price !== null && !validCatalogPrice(price)) {
        setStatus('bulk-review','Use preços maiores que zero ou deixe o campo vazio. Nenhuma alteração foi aplicada.');
        return;
      }
      prices.set(item.id,price);
    }
    pendingBatch=[...prices].filter(([id,price])=>productsById.get(id).price!==price);
    get('save-bulk').disabled=!pendingBatch.length;
    const summary=pendingBatch.slice(0,30).map(([id,price])=>{
      const item=productsById.get(id);
      return item.name+': '+formatPrice(item.price)+' → '+formatPrice(price);
    });
    setStatus('bulk-review',pendingBatch.length ? pendingBatch.length+' preços para revisar.\n'+summary.join('\n')+(pendingBatch.length>30 ? '\n+'+(pendingBatch.length-30)+' outras alterações.' : '') : 'Nenhum preço mudou.');
  });
  get('save-bulk').addEventListener('click',()=>{
    if (!pendingBatch.length) return;
    rememberUndo(pendingBatch.map(([id])=>id));
    const audit=[];
    for (const [id,price] of pendingBatch) {
      const item=productsById.get(id);
      audit.push({id,name:item.name,before:item.price,after:price});
      const change={...edits[id],price};
      edits[id]=change;
      applyEdit(item,change);
      item.note=price===original.get(id).price ? original.get(id).note : 'Preço editado';
    }
    const saved=storage.write(changesKey,edits);
    recordHistory(audit);
    clearPreview();
    renderCatalog();
    renderQuiz();
    renderCart();
    renderAdminList();
    setStatus('admin-status',audit.length+(saved ? ' preços salvos neste navegador.' : ' preços aplicados nesta sessão. Exporte para guardar.'));
  });


  function referenceData(item) {
    const source=original.get(item.id);
    return {id:item.id,store:item.store,price:source.sourcePrice ?? source.price,photos:photosFor(source),checked:source.priceChecked || ''};
  }
  get('export-source').addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(items.map(referenceData),null,2)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='base-dos-fornecedores.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  get('source-file').addEventListener('change',async event=>{
    reviewedSources=[];
    get('apply-source').disabled=true;
    const file=event.target.files.item(0);
    if (!file) return;
    try {
      const updates=JSON.parse(await file.text());
      if (!Array.isArray(updates)) throw new Error();
      const seen=new Set();
      for (const source of updates) {
        const item=productsById.get(source.id);
        if (!item || source.store!==item.store || seen.has(item.id) ||
          !(source.price===null || validCatalogPrice(source.price)) ||
          !Array.isArray(source.photos) || !source.photos.every(photo=>typeof photo==='string' && validPhoto(photo)) ||
          source.checked && !/^\d{4}-\d{2}-\d{2}$/.test(source.checked)) throw new Error();
        seen.add(item.id);
        const before=referenceData(item);
        if (before.price!==source.price || JSON.stringify(before.photos)!==JSON.stringify(source.photos)) reviewedSources.push({item,before,source});
      }
      const sample=reviewedSources.slice(0,20).map(({item,before,source})=>item.name+' · '+formatPrice(before.price)+' → '+formatPrice(source.price)+' · fotos '+before.photos.length+' → '+source.photos.length);
      setStatus('source-review',reviewedSources.length ? reviewedSources.length+' registros com diferenças.\n'+sample.join('\n') : 'Nenhuma diferença na base importada.');
      get('apply-source').disabled=!reviewedSources.length;
    } catch {
      reviewedSources=[];
      setStatus('source-review','Arquivo inválido. Use a base exportada como modelo.');
    }
  });
  get('apply-source').addEventListener('click',()=>{
    if (!reviewedSources.length) return;
    const audit=[];
    for (const {item,before,source} of reviewedSources) {
      sourceData[item.id]={price:source.price,photos:[...new Set(source.photos)],checked:source.checked || ''};
      applySource(item,sourceData[item.id]);
      audit.push({id:item.id,name:'Origem · '+item.name,before:before.price,after:source.price});
    }
    const saved=storage.write(sourceKey,sourceData);
    recordHistory(audit);
    reviewedSources=[];
    get('apply-source').disabled=true;
    get('source-file').value='';
    setStatus('source-review',audit.length+(saved ? ' registros atualizados. As edições locais foram preservadas.' : ' registros aplicados nesta sessão. Exporte para guardar.'));
    renderCatalog();
    renderQuiz();
    renderCart();
    renderAdminList();
  });


  function rememberUndo(ids) {
    undo=ids.map(id=>({id,edit:edits[id] ? {...edits[id]} : null}));
    storage.write(undoKey,undo);
    get('undo-edit').disabled=false;
  }
  get('undo-edit').addEventListener('click',()=>{
    if (!undo.length) return;
    const audit=[];
    for (const record of undo) {
      const item=productsById.get(record.id);
      if (!item) continue;
      const before=item.price;
      if (record.edit) edits[item.id]=record.edit;
      else delete edits[item.id];
      Object.assign(item,original.get(item.id));
      applyEdit(item,edits[item.id]);
      audit.push({id:item.id,name:'Desfeita · '+item.name,before,after:item.price});
    }
    undo=[];
    storage.write(undoKey,undo);
    const saved=storage.write(changesKey,edits);
    get('undo-edit').disabled=true;
    recordHistory(audit);
    renderCatalog();
    renderQuiz();
    renderCart();
    renderAdminList();
    setStatus('admin-status',saved ? 'Última edição desfeita.' : 'Edição desfeita nesta sessão. Exporte para guardar.');
  });

  route();

  renderCatalog();
  renderQuiz();
  renderCart();
})();

