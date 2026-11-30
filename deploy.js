// `npm run deploy` — o'zgarishlarni avtomatik izoh bilan GitHub'ga yuboradi, Vercel o'zi yangilanadi.
// O'z izohingizni yozmoqchi bo'lsangiz: npm run deploy -- "Savat dizayni o'zgardi"
const { execSync } = require('child_process');

const run = cmd => execSync(cmd, { cwd: __dirname, encoding: 'utf8' }).trim();

// Fayl nomlarini tushunarli so'zlarga aylantiramiz
const LABELS = {
  'index.html': "do'kon sahifasi",
  'admin.html': 'admin panel',
  'css/style.css': "do'kon dizayni",
  'css/admin.css': 'admin dizayni',
  'js/app.js': "do'kon funksiyalari",
  'js/admin.js': 'admin funksiyalari',
  'js/store.js': "ma'lumotlar bazasi",
  'data/products.json': 'mahsulotlar zaxirasi'
};

try {
  // trim() qilinmaydi: har bir qatorning boshidagi 3 belgi — holat kodi
  const changes = execSync('git status --porcelain', { cwd: __dirname, encoding: 'utf8' }).replace(/\n+$/, '');
  if (!changes.trim()) {
    console.log("\n  O'zgarish yo'q — sayt allaqachon yangi.\n");
    process.exit(0);
  }

  const files = changes.split('\n').map(line => line.slice(3).replace(/"/g, ''));
  const custom = process.argv.slice(2).join(' ').trim();
  const parts = [...new Set(files.map(f => LABELS[f] || f))];
  const message = custom || `Yangilandi: ${parts.join(', ')}`;

  console.log('\n  O\'zgargan fayllar:');
  files.forEach(f => console.log('   • ' + f));
  console.log(`\n  Izoh: ${message}\n`);

  run('git add -A');
  execSync('git commit -q -F -', { cwd: __dirname, input: message });
  console.log('  GitHub\'ga yuborilmoqda...');
  run('git push');
  console.log('\n  ✓ Tayyor! Vercel 1–2 daqiqada saytni yangilaydi.');
  console.log('    https://super-markett-zeta.vercel.app/\n');
} catch (err) {
  console.error('\n  ✗ Xato bo\'ldi:\n' + (err.stderr || err.message));
  process.exit(1);
}
