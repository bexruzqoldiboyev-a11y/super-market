// ===== Do'kon sahifasi mantiqi =====
const $ = s => document.querySelector(s);

const state = { category: null, query: '', sort: 'popular', drawerMode: 'cart', slide: 0 };

// ---------- Yordamchilar ----------
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2000);
}
function discount(p) {
  return p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
}

// ---------- Kategoriyalar ----------
function renderCategories() {
  const cats = Store.data.categories;
  $('#catBar').innerHTML =
    `<button data-cat="" class="${!state.category ? 'active' : ''}">Hammasi</button>` +
    cats.map(c => `<button data-cat="${c.id}" class="${state.category === c.id ? 'active' : ''}">${esc(c.icon)} ${esc(c.name)}</button>`).join('');
  $('#catalogList').innerHTML = cats.map(c => {
    const count = Store.data.products.filter(p => p.category === c.id).length;
    return `<li data-cat="${c.id}"><span>${esc(c.icon)}</span>${esc(c.name)}<small>${count}</small></li>`;
  }).join('');
}
function selectCategory(id) {
  state.category = id || null;
  state.query = '';
  $('#searchInput').value = '';
  renderCategories();
  renderGrid();
  closeAll();
  window.scrollTo({ top: $('.toolbar').offsetTop - 120, behavior: 'smooth' });
}
$('#catBar').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (b) selectCategory(b.dataset.cat);
});
$('#catalogList').addEventListener('click', e => {
  const li = e.target.closest('[data-cat]');
  if (li) selectCategory(li.dataset.cat);
});

// ---------- Banner slayder ----------
function renderSlider() {
  const banners = Store.data.banners;
  $('#slider').hidden = banners.length === 0;
  $('#slides').innerHTML = banners.map(b =>
    `<div class="slide" style="background:linear-gradient(120deg, ${esc(b.color)}, ${esc(b.color)}cc)"><h2>${esc(b.title)}</h2><p>${esc(b.subtitle)}</p></div>`
  ).join('');
  $('#dots').innerHTML = banners.map((_, i) => `<button data-i="${i}"></button>`).join('');
  goSlide(0);
}
function goSlide(i) {
  const n = Store.data.banners.length;
  if (!n) return;
  state.slide = (i + n) % n;
  $('#slides').style.transform = `translateX(-${state.slide * 100}%)`;
  document.querySelectorAll('#dots button').forEach((d, k) => d.classList.toggle('active', k === state.slide));
}
$('#prevSlide').onclick = () => goSlide(state.slide - 1);
$('#nextSlide').onclick = () => goSlide(state.slide + 1);
$('#dots').onclick = e => { if (e.target.dataset.i) goSlide(+e.target.dataset.i); };
setInterval(() => goSlide(state.slide + 1), 5000);

// ---------- Mahsulotlar ro'yxati ----------
function filteredProducts() {
  let list = Store.data.products.slice();
  if (state.category) list = list.filter(p => p.category === state.category);
  if (state.query) {
    const q = state.query.toLowerCase();
    list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }
  const sorters = {
    popular: (a, b) => (b.sold || 0) - (a.sold || 0),
    cheap: (a, b) => a.price - b.price,
    expensive: (a, b) => b.price - a.price,
    rating: (a, b) => (b.rating || 0) - (a.rating || 0),
    discount: (a, b) => discount(b) - discount(a)
  };
  return list.sort(sorters[state.sort]);
}

function cardHTML(p) {
  const fav = Store.getFav().includes(p.id);
  const d = discount(p);
  return `
  <article class="card" data-id="${p.id}">
    <div class="card-img">
      ${productVisual(p)}
      <button class="fav-btn ${fav ? 'on' : ''}" data-fav="${p.id}" aria-label="Saralanganga">${fav ? '♥' : '♡'}</button>
      ${d ? `<span class="tag">-${d}%</span>` : ''}
    </div>
    <div class="card-body">
      <div class="card-name">${esc(p.name)}</div>
      <div class="rating"><b>★</b> ${p.rating || 0} (${p.reviews || 0} sharh)</div>
      <span class="installment">${fmt(p.price / 12)}/oyiga</span>
      <div class="price-box">
        <div>
          ${p.oldPrice > p.price ? `<div class="old">${fmt(p.oldPrice)}</div>` : ''}
          <div class="price">${fmt(p.price)}</div>
          ${p.stock <= 0 ? '<div class="out">Sotuvda yo\'q</div>' : ''}
        </div>
        <button class="add-btn" data-add="${p.id}" ${p.stock <= 0 ? 'disabled' : ''} aria-label="Savatga">🛒</button>
      </div>
    </div>
  </article>`;
}

function renderGrid() {
  const list = filteredProducts();
  let title = 'Tavsiyalar';
  if (state.query) title = `"${state.query}" bo'yicha natijalar`;
  else if (state.category) title = Store.category(state.category)?.name || title;
  $('#listTitle').textContent = title;
  $('#grid').innerHTML = list.map(cardHTML).join('');
  $('#emptyMsg').hidden = list.length > 0;
}

$('#grid').addEventListener('click', e => {
  const fav = e.target.closest('[data-fav]');
  if (fav) { e.stopPropagation(); toggleFav(fav.dataset.fav); return; }
  const add = e.target.closest('[data-add]');
  if (add) { e.stopPropagation(); addToCart(add.dataset.add); return; }
  const card = e.target.closest('.card');
  if (card) openProduct(card.dataset.id);
});
$('#sortSelect').onchange = e => { state.sort = e.target.value; renderGrid(); };
$('#searchForm').onsubmit = e => {
  e.preventDefault();
  state.query = $('#searchInput').value.trim();
  state.category = null;
  renderCategories();
  renderGrid();
};
$('#searchInput').addEventListener('input', e => {
  if (!e.target.value) { state.query = ''; renderGrid(); }
});

// ---------- Saralanganlar ----------
function toggleFav(id) {
  let fav = Store.getFav();
  if (fav.includes(id)) { fav = fav.filter(x => x !== id); toast('Saralanganlardan olib tashlandi'); }
  else { fav.push(id); toast('Saralanganlarga qo\'shildi ♥'); }
  Store.setFav(fav);
  updateCounters();
  renderGrid();
  if (state.drawerMode === 'fav' && $('#cartDrawer').classList.contains('open')) renderDrawer();
}

// ---------- Savat ----------
function addToCart(id, qty = 1) {
  const p = Store.product(id);
  if (!p || p.stock <= 0) return toast('Mahsulot tugagan');
  const cart = Store.getCart();
  const item = cart.find(i => i.id === id);
  const current = item ? item.qty : 0;
  if (current + qty > p.stock) return toast(`Omborda faqat ${p.stock} dona bor`);
  if (item) item.qty += qty; else cart.push({ id, qty });
  Store.setCart(cart);
  updateCounters();
  toast('Savatga qo\'shildi ✓');
}
function changeQty(id, delta) {
  let cart = Store.getCart();
  const item = cart.find(i => i.id === id);
  const p = Store.product(id);
  if (!item) return;
  item.qty += delta;
  if (p && item.qty > p.stock) { item.qty = p.stock; toast(`Omborda faqat ${p.stock} dona bor`); }
  if (item.qty <= 0) cart = cart.filter(i => i.id !== id);
  Store.setCart(cart);
  updateCounters();
  renderDrawer();
}
function cartLines() {
  // O'chirilgan mahsulotlarni savatdan tozalab yuboramiz
  const cart = Store.getCart().filter(i => Store.product(i.id));
  return cart.map(i => ({ ...i, product: Store.product(i.id) }));
}
function cartTotal() {
  return cartLines().reduce((s, l) => s + l.product.price * l.qty, 0);
}
function updateCounters() {
  $('#cartCount').textContent = cartLines().reduce((s, l) => s + l.qty, 0);
  $('#favCount').textContent = Store.getFav().filter(id => Store.product(id)).length;
}

function renderDrawer() {
  const box = $('#cartItems');
  if (state.drawerMode === 'fav') {
    $('#drawerTitle').textContent = 'Saralanganlar';
    $('#cartFoot').hidden = true;
    const favs = Store.getFav().map(id => Store.product(id)).filter(Boolean);
    box.innerHTML = favs.length ? favs.map(p => `
      <div class="cart-item">
        <div class="thumb">${productVisual(p)}</div>
        <div class="ci-info">
          <span>${esc(p.name)}</span><b>${fmt(p.price)}</b>
          <div class="qty"><button class="btn primary" style="width:auto;padding:6px 12px;font-size:13px" data-add="${p.id}">Savatga</button>
          <button class="remove" data-unfav="${p.id}">O'chirish</button></div>
        </div>
      </div>`).join('') : `<div class="cart-empty"><div>♡</div><p>Saralangan mahsulotlar yo'q</p></div>`;
    return;
  }
  $('#drawerTitle').textContent = 'Savat';
  const lines = cartLines();
  $('#cartFoot').hidden = lines.length === 0;
  box.innerHTML = lines.length ? lines.map(l => `
    <div class="cart-item">
      <div class="thumb">${productVisual(l.product)}</div>
      <div class="ci-info">
        <span>${esc(l.product.name)}</span>
        <b>${fmt(l.product.price * l.qty)}</b>
        <div class="qty">
          <button data-dec="${l.id}">−</button><span>${l.qty}</span><button data-inc="${l.id}">+</button>
          <button class="remove" data-del="${l.id}">O'chirish</button>
        </div>
      </div>
    </div>`).join('') : `<div class="cart-empty"><div>🛒</div><p>Savatda hozircha mahsulot yo'q</p></div>`;
  $('#cartTotal').textContent = fmt(cartTotal());
}
$('#cartItems').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.inc) changeQty(t.dataset.inc, 1);
  if (t.dataset.dec) changeQty(t.dataset.dec, -1);
  if (t.dataset.del) changeQty(t.dataset.del, -9999);
  if (t.dataset.add) addToCart(t.dataset.add);
  if (t.dataset.unfav) toggleFav(t.dataset.unfav);
});

// ---------- Panellar va oynalar ----------
function openDrawer(id) {
  $('#overlay').classList.add('show');
  $(id).classList.add('open');
}
function closeAll() {
  document.querySelectorAll('.drawer.open, .modal.open').forEach(el => el.classList.remove('open'));
  $('#overlay').classList.remove('show');
}
$('#btnCatalog').onclick = () => openDrawer('#catalogDrawer');
$('#btnCart').onclick = () => { state.drawerMode = 'cart'; renderDrawer(); openDrawer('#cartDrawer'); };
$('#btnFav').onclick = () => { state.drawerMode = 'fav'; renderDrawer(); openDrawer('#cartDrawer'); };
$('#overlay').onclick = closeAll;
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) closeAll();
  if (e.target.classList.contains('modal')) closeAll();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

// ---------- Mahsulot sahifasi (oyna) ----------
function openProduct(id) {
  const p = Store.product(id);
  if (!p) return;
  const cat = Store.category(p.category);
  const d = discount(p);
  const gallery = (p.images && p.images.length ? p.images : [p.image]).filter(Boolean);
  const reviews = p.reviewList || [];
  $('#productBody').innerHTML = `
    <div class="pd">
      <div>
        <div class="pd-img" id="pdMain">${productVisual(p)}</div>
        ${gallery.length > 1 ? `<div class="pd-thumbs">${gallery.map((src, i) =>
          `<button class="${i === 0 ? 'active' : ''}" data-src="${esc(src)}"><img src="${esc(src)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      </div>
      <div class="pd-info">
        <span class="pd-meta">${cat ? esc(cat.icon + ' ' + cat.name) : ''}${p.brand ? ' · <b>' + esc(p.brand) + '</b>' : ''}</span>
        <h2>${esc(p.name)}</h2>
        <div class="rating"><b>★</b> ${p.rating || 0} · ${p.reviews || 0} sharh · ${p.sold || 0} ta sotildi</div>
        <div>
          ${p.oldPrice > p.price ? `<span class="old">${fmt(p.oldPrice)}</span> <span class="tag" style="position:static">-${d}%</span>` : ''}
          <div class="pd-price">${fmt(p.price)}</div>
        </div>
        <span class="installment">Muddatli to'lov: ${fmt(p.price / 12)} × 12 oy</span>
        <div class="pd-meta">Omborda: ${p.stock > 0 ? p.stock + ' dona' : 'qolmagan'}</div>
        <p class="pd-desc">${esc(p.description || '')}</p>
        ${p.warranty || p.shipping ? `<ul class="pd-facts">
          ${p.shipping ? `<li>🚚 ${esc(p.shipping)}</li>` : ''}
          ${p.warranty ? `<li>🛡️ ${esc(p.warranty)}</li>` : ''}
        </ul>` : ''}
        <div class="pd-actions">
          <button class="btn primary" id="pdAdd" ${p.stock <= 0 ? 'disabled' : ''}>Savatga qo'shish</button>
          <button class="btn" id="pdFav">${Store.getFav().includes(p.id) ? '♥ Saralangan' : '♡ Saralash'}</button>
        </div>
      </div>
    </div>
    ${reviews.length ? `<div class="pd-reviews"><h3>Sharhlar (${reviews.length})</h3>
      ${reviews.map(r => `<div class="review">
        <div class="review-head"><b>${esc(r.name)}</b><span class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
        <small>${new Date(r.date).toLocaleDateString('ru-RU')}</small></div>
        <p>${esc(r.comment)}</p></div>`).join('')}
    </div>` : ''}`;
  document.querySelectorAll('.pd-thumbs button').forEach(b => b.onclick = () => {
    $('#pdMain').innerHTML = productVisual({ ...p, image: b.dataset.src });
    document.querySelectorAll('.pd-thumbs button').forEach(x => x.classList.toggle('active', x === b));
  });
  $('#pdAdd').onclick = () => addToCart(p.id);
  $('#pdFav').onclick = () => { toggleFav(p.id); openProduct(p.id); };
  $('#productModal').classList.add('open');
}

// ---------- Buyurtma berish ----------
$('#btnCheckout').onclick = () => {
  if (!cartLines().length) return;
  closeAll();
  $('#checkoutTotal').textContent = fmt(cartTotal());
  $('#checkoutModal').classList.add('open');
};
$('#checkoutForm').onsubmit = e => {
  e.preventDefault();
  const lines = cartLines();
  if (!lines.length) return closeAll();
  for (const l of lines) {
    if (l.qty > l.product.stock) return toast(`"${l.product.name}" omborda yetarli emas`);
  }
  const f = new FormData(e.target);
  const order = {
    id: 'ORD-' + Date.now().toString().slice(-6),
    date: new Date().toISOString(),
    customer: { name: f.get('name'), phone: f.get('phone'), address: f.get('address') },
    payment: f.get('payment'),
    items: lines.map(l => ({ id: l.id, name: l.product.name, price: l.product.price, qty: l.qty })),
    total: cartTotal(),
    status: 'Yangi'
  };
  lines.forEach(l => { l.product.stock -= l.qty; l.product.sold = (l.product.sold || 0) + l.qty; });
  Store.data.orders.unshift(order);
  Store.save();
  Store.setCart([]);
  e.target.reset();
  closeAll();
  updateCounters();
  renderGrid();
  toast(`Buyurtma ${order.id} qabul qilindi! ✓`);
};

// ---------- Ishga tushirish ----------
function renderAll() {
  renderCategories();
  renderSlider();
  renderGrid();
  updateCounters();
}
window.onStoreChange = renderAll; // admin panelda o'zgarish bo'lsa

$('#grid').innerHTML = Array.from({ length: 10 }, () => '<div class="card skeleton"><div class="card-img"></div><div class="sk-line"></div><div class="sk-line short"></div></div>').join('');
Store.ready.then(() => {
  renderAll();
  if (!Store.data.products.length) {
    $('#emptyMsg').textContent = "Mahsulotlarni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang.";
    $('#emptyMsg').hidden = false;
  }
});
