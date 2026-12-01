const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, 'site');
const t = {
  '.html': 'text/html;charset=utf-8',
  '.css': 'text/css;charset=utf-8',
  '.js': 'text/javascript;charset=utf-8',
  '.mjs': 'text/javascript;charset=utf-8',
  '.json': 'application/json;charset=utf-8',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.framercms': 'application/octet-stream'
};
const compressible = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.framercms']);
const compCache = new Map();

function getCompressed(f, ext, mtimeMs, enc) {
  const key = `${f}|${enc}|${mtimeMs}`;
  const hit = compCache.get(key);
  if (hit) return hit;
  const raw = fs.readFileSync(f);
  const buf = enc === 'br'
    ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } })
    : zlib.gzipSync(raw, { level: 6 });
  if (compCache.size > 400) compCache.clear();
  compCache.set(key, buf);
  return buf;
}

http.createServer((q, s) => {
  const u = new URL(q.url, 'http://localhost:4173');
  const p = decodeURIComponent(u.pathname);
  let f = path.join(root, p);
  fs.stat(f, (e, st) => {
    if (e || st.isDirectory()) {
      if (p.startsWith('/fu/')) { s.writeHead(404); return s.end(); }
      f = path.join(root, 'index.html');
      return fs.stat(f, (e2, st2) => {
        if (e2) { s.writeHead(404); return s.end(); }
        serveFile(q, s, u, f, st2, false);
      });
    }
    serveFile(q, s, u, f, st, p.startsWith('/fu/'));
  });
}).listen(4173, () => console.log('http://localhost:4173'));

function serveFile(q, s, u, f, st, isImmutable) {
  const ext = path.extname(f).toLowerCase();
  const ct = t[ext] || 'application/octet-stream';
  const cacheCtl = (isImmutable && !['.mjs', '.js', '.css', '.html'].includes(ext))
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';
  const h = {
    'content-type': ct,
    'accept-ranges': 'bytes',
    'access-control-allow-origin': '*',
    'cache-control': cacheCtl,
    'vary': 'Accept-Encoding'
  };

  const qRange = u.searchParams.get('range');
  if (qRange && /^\d+-\d+$/.test(qRange)) {
    const [a, b] = qRange.split('-');
    const s0 = +a, en = Math.min(+b, st.size - 1);
    s.writeHead(200, { ...h, 'content-length': en - s0 + 1 });
    return fs.createReadStream(f, { start: s0, end: en }).pipe(s);
  }

  const r = q.headers.range;
  if (r) {
    const [a, b] = r.replace('bytes=', '').split('-');
    const s0 = +a, en = b ? +b : st.size - 1;
    s.writeHead(206, { ...h, 'content-range': `bytes ${s0}-${en}/${st.size}`, 'content-length': en - s0 + 1 });
    return fs.createReadStream(f, { start: s0, end: en }).pipe(s);
  }

  if (compressible.has(ext) && st.size > 1024) {
    const ae = q.headers['accept-encoding'] || '';
    const enc = ae.includes('br') ? 'br' : (ae.includes('gzip') ? 'gzip' : null);
    if (enc) {
      const buf = getCompressed(f, ext, st.mtimeMs, enc);
      s.writeHead(200, { ...h, 'content-encoding': enc, 'content-length': buf.length });
      return s.end(buf);
    }
  }

  s.writeHead(200, { ...h, 'content-length': st.size });
  fs.createReadStream(f).pipe(s);
}
