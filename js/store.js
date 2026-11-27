// ===== Umumiy ma'lumotlar bazasi (localStorage) — do'kon va admin panel birga ishlatadi =====
const DB_KEY = 'savat_market_db_v1';
const CART_KEY = 'savat_market_cart';
const FAV_KEY = 'savat_market_fav';

const SEED = {
  categories: [
    { id: 'c1', name: 'Elektronika', icon: '📱' },
    { id: 'c2', name: 'Maishiy texnika', icon: '🔌' },
    { id: 'c3', name: 'Kiyim', icon: '👕' },
    { id: 'c4', name: 'Poyabzal', icon: '👟' },
    { id: 'c5', name: "Go'zallik", icon: '💄' },
    { id: 'c6', name: 'Uy-ro\'zg\'or', icon: '🏠' },
    { id: 'c7', name: "O'yinchoqlar", icon: '🧸' },
    { id: 'c8', name: 'Oziq-ovqat', icon: '🍎' }
  ],
  products: [
    { id: 'p1', name: 'Smartfon Galaxy A55 8/256GB', category: 'c1', price: 4299000, oldPrice: 4990000, stock: 25, rating: 4.8, reviews: 1240, sold: 3200, emoji: '📱', image: '', description: "6.6\" Super AMOLED ekran, 50 MP kamera, 5000 mAh batareya." },
    { id: 'p2', name: 'Simsiz quloqchin Pro TWS', category: 'c1', price: 289000, oldPrice: 450000, stock: 80, rating: 4.6, reviews: 856, sold: 5100, emoji: '🎧', image: '', description: "Shovqinni kamaytirish (ANC), 30 soatgacha ishlaydi." },
    { id: 'p3', name: 'Noutbuk 15.6" Core i5 16GB/512GB', category: 'c1', price: 7490000, oldPrice: 8200000, stock: 10, rating: 4.7, reviews: 312, sold: 640, emoji: '💻', image: '', description: "O'qish va ish uchun ideal noutbuk. FullHD IPS ekran." },
    { id: 'p4', name: 'Aqlli soat Smart Watch 9', category: 'c1', price: 399000, oldPrice: 0, stock: 40, rating: 4.4, reviews: 421, sold: 1800, emoji: '⌚', image: '', description: "Puls, uyqu va qadam hisoblagichi, suvga chidamli." },
    { id: 'p5', name: 'Kir yuvish mashinasi 7 kg', category: 'c2', price: 3890000, oldPrice: 4500000, stock: 8, rating: 4.9, reviews: 210, sold: 390, emoji: '🧺', image: '', description: "Inverter motor, 1200 ayl/daq, A+++ energiya klassi." },
    { id: 'p6', name: 'Elektr choynak 1.7 L', category: 'c2', price: 159000, oldPrice: 199000, stock: 120, rating: 4.5, reviews: 980, sold: 7400, emoji: '🫖', image: '', description: "Zanglamaydigan po'lat, avtomatik o'chish." },
    { id: 'p7', name: 'Erkaklar futbolkasi, paxta', category: 'c3', price: 89000, oldPrice: 129000, stock: 200, rating: 4.3, reviews: 640, sold: 9200, emoji: '👕', image: '', description: "100% paxta, S–XXL o'lchamlar." },
    { id: 'p8', name: 'Ayollar qishki kurtkasi', category: 'c3', price: 549000, oldPrice: 790000, stock: 35, rating: 4.7, reviews: 188, sold: 720, emoji: '🧥', image: '', description: "Issiq, yengil, suv o'tkazmaydigan mato." },
    { id: 'p9', name: 'Sport krossovkalari Runner', category: 'c4', price: 379000, oldPrice: 520000, stock: 60, rating: 4.6, reviews: 530, sold: 2600, emoji: '👟', image: '', description: "Yengil taglik, nafas oluvchi to'r mato." },
    { id: 'p10', name: 'Yuz uchun namlovchi krem', category: 'c5', price: 69000, oldPrice: 0, stock: 150, rating: 4.8, reviews: 1430, sold: 11000, emoji: '🧴', image: '', description: "Gialuron kislotasi bilan, barcha teri turlari uchun." },
    { id: 'p11', name: 'Kastryulkalar to\'plami, 6 dona', category: 'c6', price: 459000, oldPrice: 610000, stock: 22, rating: 4.7, reviews: 260, sold: 900, emoji: '🍳', image: '', description: "Yopishmaydigan qoplama, barcha plitalar uchun." },
    { id: 'p12', name: 'Konstruktor "Shahar" 500 detal', category: 'c7', price: 219000, oldPrice: 290000, stock: 45, rating: 4.9, reviews: 377, sold: 1500, emoji: '🧱', image: '', description: "6+ yoshdagi bolalar uchun, xavfsiz plastik." },
    { id: 'p13', name: 'Yong\'oq aralashmasi 1 kg', category: 'c8', price: 129000, oldPrice: 149000, stock: 90, rating: 4.6, reviews: 610, sold: 4300, emoji: '🥜', image: '', description: "Bodom, yong'oq, pista, kesheu." },
    { id: 'p14', name: 'Changyutgich simsiz 2-in-1', category: 'c2', price: 1290000, oldPrice: 1650000, stock: 15, rating: 4.5, reviews: 145, sold: 480, emoji: '🧹', image: '', description: "40 daqiqagacha ishlaydi, HEPA filtr." },
    { id: 'p15', name: 'Ko\'rpa-to\'shak to\'plami 2 kishilik', category: 'c6', price: 349000, oldPrice: 0, stock: 30, rating: 4.4, reviews: 98, sold: 350, emoji: '🛏️', image: '', description: "Satin mato, 4 qism." },
    { id: 'p16', name: 'Pult boshqaruvli mashina', category: 'c7', price: 189000, oldPrice: 250000, stock: 50, rating: 4.5, reviews: 233, sold: 1200, emoji: '🏎️', image: '', description: "Akkumulyatorli, 20 km/soat tezlik." }
  ],
  banners: [
    { id: 'b1', title: 'Qishki chegirmalar', subtitle: '70% gacha arzon — faqat shu hafta', color: '#7b2ff7' },
    { id: 'b2', title: "Muddatli to'lov 0%", subtitle: '12 oygacha ustamasiz', color: '#ff5b3a' },
    { id: 'b3', title: 'Bepul yetkazib berish', subtitle: "Bir kunda — butun O'zbekiston bo'ylab", color: '#00a86b' }
  ],
  orders: []
};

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

const Store = {
  data: null,
  load() {
    this.data = readJSON(DB_KEY, null);
    if (!this.data) {
      this.data = JSON.parse(JSON.stringify(SEED));
      this.save();
    }
    return this.data;
  },
  save() { return writeJSON(DB_KEY, this.data); },
  reset() {
    this.data = JSON.parse(JSON.stringify(SEED));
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
  if (p.image) return `<img class="${cls}" src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`;
  return `<div class="emoji-img ${cls}">${esc(p.emoji || '📦')}</div>`;
}

// Har ikki sahifa bir vaqtda ochiq bo'lsa ham ma'lumot yangilanib turadi
window.addEventListener('storage', e => {
  if (e.key === DB_KEY && typeof window.onStoreChange === 'function') {
    Store.load();
    window.onStoreChange();
  }
});

Store.load();
