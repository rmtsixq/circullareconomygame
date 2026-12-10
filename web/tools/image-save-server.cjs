// Dev helper: receives images rendered in the browser and writes them to web/src/public/images.
// Usage: node web/tools/image-save-server.cjs   (listens on 127.0.0.1:3999)
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../src/public/images');
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') return res.end();
  const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
  const target = path.resolve(root, name);
  if (req.method !== 'POST' || !/^[\w\-\/]+\.(webp|png|jpg)$/.test(name) || !target.startsWith(root)) {
    res.statusCode = 400; return res.end('bad request');
  }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, Buffer.concat(chunks));
    console.log('saved', name, Buffer.concat(chunks).length);
    res.end('ok');
  });
}).listen(3999, '127.0.0.1', () => console.log('image save server on 3999'));
