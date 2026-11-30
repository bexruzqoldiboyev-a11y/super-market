// ===== Admin panel mantiqi =====
const $ = s => document.querySelector(s);
const ADMIN = { login: 'admin', password: 'admin123' }; // o'quv loyihasi uchun oddiy kirish
const SESSION_KEY = 'savat_admin_session';
const STATUSES = ['Yangi', 'Tasdiqlandi', "Yo'lda", 'Yetkazildi', 'Bekor qilindi'];

let editingId = null;
let currentTab = 'dashboard';

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2000);
}
function statusClass(s) { return 'status status-' + s.split(' ')[0]; }
function fmtDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('ru-RU') + ' ' + d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

// ---------- Kirish ----------
function isLogged() {
  try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
}
function showPanel() {
  $('#loginView').hidden = true;
  $('#panelView').hidden = false;
  $('#stats').innerHTML = '<div class="stat"><span>Mahsulotlar yuklanmoqda...</span><b>⏳</b></div>';
  Store.ready.then(renderAll);
}
$('#loginForm').onsubmit = e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const login = String(f.get('login')).trim().toLowerCase();
  const password = String(f.get('password')).trim();
  if (login === ADMIN.login && password === ADMIN.password) {
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (err) {}
    showPanel();
  } else if (/[а-яё]/i.test(login + password)) {
    $('#loginErr').textContent = "Klaviatura rus tilida turibdi — inglizchaga o'tkazing (Alt + Shift)";
  } else {
    $('#loginErr').textContent = "Login yoki parol noto'g'ri";
  }
};
// Parolni ko'rsatish / yashirish
$('#togglePass').onclick = () => {
  const inp = $('#loginForm').elements.password;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  $('#togglePass').textContent = inp.type === 'password' ? '👁' : '🙈';
};
// Caps Lock yoqilganini ogohlantirish
$('#loginForm').addEventListener('keyup', e => {
  if (e.getModifierState) $('#capsWarn').hidden = !e.getModifierState('CapsLock');
});
$('#logout').onclick = () => {
  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
  location.reload();
};

// ---------- Navigatsiya ----------
$('#nav').onclick = e => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  currentTab = b.dataset.tab;
  document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.tab').forEach(t => t.hidden = t.id !== 'tab-' + currentTab);
  renderAll();
};

// ---------- Bosh sahifa ----------
function renderDashboard() {
  const { products, orders, categories } = Store.data;
  const valid = orders.filter(o => o.status !== 'Bekor qilindi');
  const revenue = valid.reduce((s, o) => s + o.total, 0);
  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.date).toDateString() === today).length;
  const stats = [
    ['Umumiy tushum', fmt(revenue)],
    ['Buyurtmalar', `${orders.length} (bugun ${todayOrders})`],
    ['Mahsulotlar', products.length],
    ['Kategoriyalar', categories.length],
    ["O'rtacha chek", fmt(valid.length ? revenue / valid.length : 0)]
  ];
  $('#stats').innerHTML = stats.map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join('');

  $('#recentOrders').innerHTML = orders.slice(0, 5).map(o => `
    <div class="mini-row"><span>${esc(o.id)} · ${esc(o.customer.name)}</span><span>${fmt(o.total)} <span class="${statusClass(o.status)}">${esc(o.status)}</span></span></div>
  `).join('') || '<p class="muted">Hali buyurtma yo\'q</p>';

  $('#topProducts').innerHTML = products.slice().sort((a, b) => (b.sold || 0) - (a.sold || 0)).slice(0, 5).map(p => `
    <div class="mini-row"><span>${esc(p.emoji || '')} ${esc(p.name)}</span><b>${p.sold || 0} ta</b></div>
  `).join('');

  const low = products.filter(p => p.stock <= 10);
  $('#lowStock').innerHTML = low.map(p => `
    <div class="mini-row"><span>${esc(p.name)}</span><span class="low">${p.stock} dona</span></div>
  `).join('') || '<p class="muted">Hammasi yetarli ✓</p>';
}

// ---------- Mahsulotlar ----------
function catOptions(withAll) {
  return (withAll ? '<option value="">Barcha kategoriyalar</option>' : '') +
    Store.data.categories.map(c => `<option value="${c.id}">${esc(c.icon)} ${esc(c.name)}</option>`).join('');
}
function renderProducts() {
  const sel = $('#prodCat');
  const keep = sel.value;
  sel.innerHTML = catOptions(true);
  sel.value = keep;
  const q = $('#prodSearch').value.trim().toLowerCase();
  const list = Store.data.products.filter(p =>
    (!sel.value || p.category === sel.value) && (!q || p.name.toLowerCase().includes(q)));
  $('#prodTable').innerHTML = `
    <tr><th></th><th>Nomi</th><th>Kategoriya</th><th>Narxi</th><th>Omborda</th><th>Sotildi</th><th></th></tr>
    ${list.map(p => `
      <tr>
        <td><div class="thumb">${productVisual(p)}</div></td>
        <td>${esc(p.name)}</td>
        <td>${esc(Store.category(p.category)?.name || '—')}</td>
        <td>${fmt(p.price)}${p.oldPrice > p.price ? `<br><small class="muted"><s>${fmt(p.oldPrice)}</s></small>` : ''}</td>
        <td class="${p.stock <= 10 ? 'low' : ''}">${p.stock}</td>
        <td>${p.sold || 0}</td>
        <td><div class="actions">
          <button class="icon-btn" data-edit="${p.id}">✏️ Tahrirlash</button>
          <button class="icon-btn del" data-delp="${p.id}">🗑</button>
        </div></td>
      </tr>`).join('') || '<tr><td colspan="7" class="empty-cell">Mahsulot topilmadi</td></tr>'}`;
}
$('#prodSearch').oninput = renderProducts;
$('#prodCat').onchange = renderProducts;
$('#prodTable').onclick = e => {
  const ed = e.target.closest('[data-edit]');
  if (ed) return openProductForm(ed.dataset.edit);
  const del = e.target.closest('[data-delp]');
  if (del) {
    const p = Store.product(del.dataset.delp);
    if (p && confirm(`"${p.name}" o'chirilsinmi?`)) {
      Store.data.products = Store.data.products.filter(x => x.id !== p.id);
      Store.save();
      renderAll();
      toast("Mahsulot o'chirildi");
    }
  }
};
$('#addProduct').onclick = () => openProductForm(null);

function setPreview(src, emoji) {
  $('#imgPreview').innerHTML = productVisual({ image: src, emoji: emoji || '📦', name: '' });
}
function openProductForm(id) {
  editingId = id;
  const form = $('#productForm');
  form.reset();
  $('#pmCat').innerHTML = catOptions(false);
  const p = id ? Store.product(id) : null;
  $('#pmTitle').textContent = p ? 'Mahsulotni tahrirlash' : "Yangi mahsulot qo'shish";
  if (p) {
    ['name', 'category', 'emoji', 'price', 'oldPrice', 'stock', 'rating', 'description', 'image'].forEach(k => {
      form.elements[k].value = p[k] ?? '';
    });
  }
  setPreview(form.elements.image.value, form.elements.emoji.value);
  $('#productModal').classList.add('open');
}
$('#imgUrl').oninput = e => setPreview(e.target.value, $('#productForm').elements.emoji.value);
$('#imgClear').onclick = () => { $('#imgUrl').value = ''; $('#imgFile').value = ''; setPreview('', $('#productForm').elements.emoji.value); };
// Yuklangan rasmni kichraytirib, data URL qilib saqlaymiz (localStorage to'lib qolmasligi uchun)
$('#imgFile').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const max = 600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = img.width * scale;
      c.height = img.height * scale;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', 0.8);
      $('#imgUrl').value = data;
      setPreview(data);
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};
$('#productForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  const values = {
    name: f.name.value.trim(),
    category: f.category.value,
    emoji: f.emoji.value.trim() || '📦',
    price: Number(f.price.value) || 0,
    oldPrice: Number(f.oldPrice.value) || 0,
    stock: Number(f.stock.value) || 0,
    rating: Math.min(5, Number(f.rating.value) || 0),
    description: f.description.value.trim(),
    image: f.image.value.trim()
  };
  if (editingId) {
    const p = Store.product(editingId);
    // Asosiy rasm almashtirilsa, galereya ham yangilanadi
    if (values.image !== p.image) values.images = values.image ? [values.image] : [];
    Object.assign(p, values);
  } else {
    Store.data.products.unshift({ id: uid('p'), reviews: 0, sold: 0, images: values.image ? [values.image] : [], ...values });
  }
  if (Store.save()) {
    $('#productModal').classList.remove('open');
    renderAll();
    toast(editingId ? 'Saqlandi ✓' : "Mahsulot qo'shildi ✓");
  }
};

// ---------- Kategoriyalar ----------
function renderCategories() {
  $('#catTable').innerHTML = `
    <tr><th>Belgi</th><th>Nomi</th><th>Mahsulotlar</th><th></th></tr>
    ${Store.data.categories.map(c => `
      <tr>
        <td style="font-size:22px">${esc(c.icon)}</td>
        <td>${esc(c.name)}</td>
        <td>${Store.data.products.filter(p => p.category === c.id).length}</td>
        <td><div class="actions">
          <button class="icon-btn" data-renc="${c.id}">✏️ Nomini o'zgartirish</button>
          <button class="icon-btn del" data-delc="${c.id}">🗑</button>
        </div></td>
      </tr>`).join('')}`;
}
$('#catForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  Store.data.categories.push({ id: uid('c'), name: f.name.value.trim(), icon: f.icon.value.trim() || '🛍️' });
  Store.save();
  e.target.reset();
  renderAll();
  toast("Kategoriya qo'shildi ✓");
};
$('#catTable').onclick = e => {
  const ren = e.target.closest('[data-renc]');
  if (ren) {
    const c = Store.category(ren.dataset.renc);
    const name = prompt('Yangi nom:', c.name);
    if (name && name.trim()) { c.name = name.trim(); Store.save(); renderAll(); }
    return;
  }
  const del = e.target.closest('[data-delc]');
  if (del) {
    const c = Store.category(del.dataset.delc);
    const count = Store.data.products.filter(p => p.category === c.id).length;
    if (count) return alert(`Bu kategoriyada ${count} ta mahsulot bor. Avval ularni boshqa kategoriyaga o'tkazing.`);
    if (confirm(`"${c.name}" o'chirilsinmi?`)) {
      Store.data.categories = Store.data.categories.filter(x => x.id !== c.id);
      Store.save();
      renderAll();
    }
  }
};

// ---------- Buyurtmalar ----------
function renderOrders() {
  const filter = $('#orderFilter').value;
  const list = Store.data.orders.filter(o => !filter || o.status === filter);
  $('#orderTable').innerHTML = `
    <tr><th>Raqam</th><th>Sana</th><th>Mijoz</th><th>Telefon</th><th>Summa</th><th>Holati</th><th></th></tr>
    ${list.map(o => `
      <tr>
        <td><b>${esc(o.id)}</b></td>
        <td>${fmtDate(o.date)}</td>
        <td>${esc(o.customer.name)}</td>
        <td>${esc(o.customer.phone)}</td>
        <td>${fmt(o.total)}</td>
        <td><select class="${statusClass(o.status)}" data-status="${o.id}">
          ${STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
        </select></td>
        <td><button class="icon-btn" data-view="${o.id}">Batafsil</button></td>
      </tr>`).join('') || '<tr><td colspan="7" class="empty-cell">Buyurtmalar yo\'q. Saytdan buyurtma berib ko\'ring!</td></tr>'}`;
}
$('#orderFilter').onchange = renderOrders;
$('#orderTable').onchange = e => {
  const id = e.target.dataset.status;
  if (!id) return;
  const o = Store.data.orders.find(x => x.id === id);
  const prev = o.status;
  o.status = e.target.value;
  // Bekor qilinsa — mahsulotlar omborga qaytadi; qayta tiklansa — yana ayriladi
  const sign = o.status === 'Bekor qilindi' && prev !== 'Bekor qilindi' ? 1 : (prev === 'Bekor qilindi' && o.status !== 'Bekor qilindi' ? -1 : 0);
  if (sign) o.items.forEach(i => {
    const p = Store.product(i.id);
    if (p) { p.stock += sign * i.qty; p.sold = Math.max(0, (p.sold || 0) - sign * i.qty); }
  });
  Store.save();
  renderAll();
  toast(`${o.id}: ${o.status}`);
};
$('#orderTable').onclick = e => {
  const v = e.target.closest('[data-view]');
  if (!v) return;
  const o = Store.data.orders.find(x => x.id === v.dataset.view);
  $('#orderBody').innerHTML = `
    <h3>Buyurtma ${esc(o.id)} <span class="${statusClass(o.status)}">${esc(o.status)}</span></h3>
    <div class="info-grid">
      <span>Sana</span><b>${fmtDate(o.date)}</b>
      <span>Mijoz</span><b>${esc(o.customer.name)}</b>
      <span>Telefon</span><b>${esc(o.customer.phone)}</b>
      <span>Manzil</span><b>${esc(o.customer.address)}</b>
      <span>To'lov</span><b>${esc(o.payment)}</b>
    </div>
    <table class="order-items">
      <tr><th>Mahsulot</th><th>Narxi</th><th>Soni</th><th>Jami</th></tr>
      ${o.items.map(i => `<tr><td>${esc(i.name)}</td><td>${fmt(i.price)}</td><td>${i.qty}</td><td>${fmt(i.price * i.qty)}</td></tr>`).join('')}
    </table>
    <div class="row"><span>Umumiy summa:</span><b>${fmt(o.total)}</b></div>
    <button class="btn danger" id="delOrder">Buyurtmani o'chirish</button>`;
  $('#delOrder').onclick = () => {
    if (!confirm("Buyurtma butunlay o'chirilsinmi?")) return;
    Store.data.orders = Store.data.orders.filter(x => x.id !== o.id);
    Store.save();
    $('#orderModal').classList.remove('open');
    renderAll();
  };
  $('#orderModal').classList.add('open');
};

// ---------- Bannerlar ----------
function renderBanners() {
  $('#bannerList').innerHTML = Store.data.banners.map(b => `
    <div class="banner-card" style="background:${esc(b.color)}">
      <h3>${esc(b.title)}</h3><p>${esc(b.subtitle)}</p>
      <button class="icon-btn" data-delb="${b.id}">🗑 O'chirish</button>
    </div>`).join('') || '<p class="muted">Bannerlar yo\'q</p>';
}
$('#bannerForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  Store.data.banners.push({ id: uid('b'), title: f.title.value.trim(), subtitle: f.subtitle.value.trim(), color: f.color.value });
  Store.save();
  e.target.reset();
  renderAll();
  toast("Banner qo'shildi ✓");
};
$('#bannerList').onclick = e => {
  const d = e.target.closest('[data-delb]');
  if (d && confirm("Banner o'chirilsinmi?")) {
    Store.data.banners = Store.data.banners.filter(b => b.id !== d.dataset.delb);
    Store.save();
    renderAll();
  }
};

// ---------- Sozlamalar ----------
$('#exportData').onclick = () => {
  const blob = new Blob([JSON.stringify(Store.data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'savat-market-data.json';
  a.click();
  URL.revokeObjectURL(a.href);
};
$('#importData').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  file.text().then(txt => {
    try {
      const data = JSON.parse(txt);
      if (!Array.isArray(data.products) || !Array.isArray(data.categories)) throw new Error();
      Store.data = { banners: [], orders: [], ...data };
      Store.save();
      renderAll();
      toast('Ma\'lumotlar yuklandi ✓');
    } catch (err) {
      alert("Fayl noto'g'ri formatda");
    }
  });
};
$('#resetData').onclick = async () => {
  if (confirm("Barcha mahsulotlar API'dan qayta yuklanadi, buyurtmalar va o'zgarishlar o'chadi. Davom etilsinmi?")) {
    toast('Yuklanmoqda...');
    await Store.reset();
    renderAll();
    toast(`Qayta tiklandi: ${Store.data.products.length} ta mahsulot`);
  }
};

// ---------- Umumiy ----------
document.addEventListener('click', e => {
  if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) {
    document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open'));
});

function renderAll() {
  const n = Store.data.orders.filter(o => o.status === 'Yangi').length;
  $('#newOrders').textContent = n || '';
  ({ dashboard: renderDashboard, products: renderProducts, categories: renderCategories,
     orders: renderOrders, banners: renderBanners, settings: () => {} })[currentTab]();
}
window.onStoreChange = () => { if (isLogged()) renderAll(); }; // saytda yangi buyurtma tushsa

if (isLogged()) showPanel();
