// ===== Umumiy ma'lumotlar bazasi (localStorage) — do'kon va admin panel birga ishlatadi =====
// Mahsulotlar birinchi marta https://dummyjson.com API'dan olinadi (haqiqiy rasmlar bilan),
// so'ng brauzer xotirasiga saqlanadi va admin panelda tahrirlanadi.
const DB_KEY = 'savat_market_db_v2';
const CART_KEY = 'savat_market_cart';
const FAV_KEY = 'savat_market_fav';

const API_URL = 'https://dummyjson.com/products?limit=0';
const FALLBACK_URL = 'data/products.json'; // internet/API ishlamasa — mahalliy nusxa
const USD_RATE = 12700; // 1$ ≈ 12 700 so'm (narxlarni so'mga o'girish uchun)

// API kategoriyalarining o'zbekcha nomlari va belgilari
const CATEGORY_NAMES = {
  'smartphones': ['Smartfonlar', '📱'],
  'laptops': ['Noutbuklar', '💻'],
  'tablets': ['Planshetlar', '📲'],
  'mobile-accessories': ['Aksessuarlar', '🎧'],
  'mens-watches': ['Erkaklar soatlari', '⌚'],
  'womens-watches': ['Ayollar soatlari', '⌚'],
  'mens-shirts': ['Erkaklar ko\'ylaklari', '👔'],
  'mens-shoes': ['Erkaklar poyabzali', '👞'],
  'tops': ['Ayollar kiyimi', '👚'],
  'womens-dresses': ['Ko\'ylaklar', '👗'],
  'womens-shoes': ['Ayollar poyabzali', '👠'],
  'womens-bags': ['Sumkalar', '👜'],
  'womens-jewellery': ['Taqinchoqlar', '💍'],
  'sunglasses': ['Quyosh ko\'zoynaklari', '🕶️'],
  'beauty': ['Go\'zallik', '💄'],
  'skin-care': ['Teri parvarishi', '🧴'],
  'fragrances': ['Atirlar', '🌸'],
  'groceries': ['Oziq-ovqat', '🍎'],
  'kitchen-accessories': ['Oshxona jihozlari', '🍳'],
  'home-decoration': ['Uy bezaklari', '🪴'],
  'furniture': ['Mebel', '🛋️'],
  'sports-accessories': ['Sport', '⚽'],
  'motorcycle': ['Mototsikllar', '🏍️'],
  'vehicle': ['Avtomobillar', '🚗']
};

const BANNERS = [
  { id: 'b1', title: 'Qishki chegirmalar', subtitle: '70% gacha arzon — faqat shu hafta', color: '#7b2ff7' },
  { id: 'b2', title: "Muddatli to'lov 0%", subtitle: '12 oygacha ustamasiz', color: '#ff5b3a' },
  { id: 'b3', title: 'Bepul yetkazib berish', subtitle: "Bir kunda — butun O'zbekiston bo'ylab", color: '#00a86b' }
];

function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    alert("Saqlab bo'lmadi: brauzer xotirasi to'lgan bo'lishi mumkin (rasmlar juda katta).");
    return false;
  }
}

// ---------- API ----------
function toSom(usd) {
  return Math.max(1000, Math.round((usd * USD_RATE) / 1000) * 1000);
}

// API mahsulotini saytdagi ko'rinishga o'tkazamiz
function mapProduct(p) {
  const price = toSom(p.price);
  const oldPrice = p.discountPercentage >= 1
    ? Math.round(price / (1 - p.discountPercentage / 100) / 1000) * 1000
    : 0;
  return {
    id: 'd' + p.id,
    name: p.title,
    category: p.category,
    brand: p.brand || '',
    price,
    oldPrice: oldPrice > price ? oldPrice : 0,
    stock: p.stock,
    rating: Math.round(p.rating * 10) / 10,
    reviews: (p.reviews || []).length,
    reviewList: (p.reviews || []).map(r => ({ rating: r.rating, comment: r.comment, name: r.reviewerName, date: r.date })),
    sold: (p.id * 137) % 3000 + 50,
    emoji: (CATEGORY_NAMES[p.category] || [])[1] || '📦',
    image: p.thumbnail || (p.images || [])[0] || '',
    images: p.images || [],
    description: p.description || '',
    warranty: p.warrantyInformation || '',
    shipping: p.shippingInformation || ''
  };
}

async function fetchProducts() {
  for (const url of [API_URL, FALLBACK_URL]) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      const json = await res.json();
      if (Array.isArray(json.products) && json.products.length) return json.products;
    } catch (e) {
      console.warn('Mahsulotlarni yuklab bo\'lmadi:', url, e);
    }
  }
  return [];
}

async function buildInitialData() {
  const products = (await fetchProducts()).map(mapProduct);
  const slugs = [...new Set(products.map(p => p.category))];
  const categories = slugs.map(slug => ({
    id: slug,
    name: (CATEGORY_NAMES[slug] || [slug])[0],
    icon: (CATEGORY_NAMES[slug] || [null, '🛍️'])[1]
  }));
  return { categories, products, banners: JSON.parse(JSON.stringify(BANNERS)), orders: [] };
}

const Store = {
  data: { categories: [], products: [], banners: [], orders: [] },
  ready: null,

  async init() {
    const saved = readJSON(DB_KEY, null);
    if (saved && Array.isArray(saved.products) && saved.products.length) {
      this.data = saved;
    } else {
      this.data = await buildInitialData();
      if (this.data.products.length) this.save();
    }
    return this.data;
  },
  reload() { this.data = readJSON(DB_KEY, this.data); },
  save() { return writeJSON(DB_KEY, this.data); },
  async reset() {
    this.data = await buildInitialData();
    this.save();
    writeJSON(CART_KEY, []);
    writeJSON(FAV_KEY, []);
  },
  product(id) { return this.data.products.find(p => p.id === id); },
  category(id) { return this.data.categories.find(c => c.id === id); },

  getCart() { return readJSON(CART_KEY, []); },
  setCart(c) { writeJSON(CART_KEY, c); },
  getFav() { return readJSON(FAV_KEY, []); },
  setFav(f) { writeJSON(FAV_KEY, f); }
};

function fmt(n) {
  return Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + " so'm";
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function productVisual(p, cls = '') {
  if (p.image) {
    const fallback = esc(p.emoji || '📦');
    return `<img class="real-img ${cls}" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"
      onerror="this.outerHTML='<div class=&quot;emoji-img&quot;>${fallback}</div>'">`;
  }
  return `<div class="emoji-img ${cls}">${esc(p.emoji || '📦')}</div>`;
}

// Har ikki sahifa bir vaqtda ochiq bo'lsa ham ma'lumot yangilanib turadi
window.addEventListener('storage', e => {
  if (e.key === DB_KEY && typeof window.onStoreChange === 'function') {
    Store.reload();
    window.onStoreChange();
  }
});

Store.ready = Store.init();
