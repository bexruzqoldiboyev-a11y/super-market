// Oddiy statik server: `npm run dev` -> http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp'
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  if (urlPath === '/admin') urlPath = '/admin.html';

  const filePath = path.join(ROOT, urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Taqiqlangan');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Sahifa topilmadi');
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

// Port band bo'lsa (masalan, sayt boshqa oynada allaqachon ishlayapti) — keyingi portni sinaymiz
let port = Number(PORT);
server.on('error', err => {
  if (err.code === 'EADDRINUSE' && port < Number(PORT) + 10) {
    console.log(`  ${port}-port band, ${port + 1} sinab ko'rilmoqda...`);
    port += 1;
    server.listen(port);
  } else {
    console.error('Server xatosi:', err.message);
    process.exit(1);
  }
});

server.on('listening', () => {
  console.log('');
  console.log('  Savat Market ishga tushdi!');
  console.log(`  Do'kon:       http://localhost:${port}`);
  console.log(`  Admin panel:  http://localhost:${port}/admin   (admin / admin123)`);
  console.log('');
  console.log('  To\'xtatish uchun: Ctrl + C');
});

server.listen(port);
