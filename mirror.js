// Mirror of https://fitbricks.framer.website/ -> ./site (host framerusercontent.com => /fu)
const fs = require('fs'), path = require('path');
const ORIGIN = 'https://framerusercontent.com';
const OUT = path.join(__dirname, 'site');
const seen = new Set(), queue = [];
const textExt = /\.(mjs|js|css|json|html|svg)$/i;

function localPath(u) {
  const x = new URL(u);
  return path.join(OUT, 'fu', decodeURIComponent(x.pathname));
}
function add(u) {
  u = u.replace(/&amp;/g, '&');
  const x = new URL(u); x.search = ''; x.hash = '';
  const k = x.href;
  if (!seen.has(k)) { seen.add(k); queue.push(k); }
}
function scan(text, baseUrl) {
  for (const m of text.matchAll(/new URL\(\s*[`"'](\.\/[^`"']+\.framercms)[`"']\s*,\s*[`"'](https:\/\/framerusercontent\.com\/[^`"']+)[`"']/g)) {
    try { add(new URL(m[1], m[2]).href.replace('/modules/', '/cms/')); } catch {}
  }  for (const m of text.matchAll(/https:\/\/framerusercontent\.com\/[A-Za-z0-9_\-./%@~+]+/g)) {
    let u = m[0].replace(/[.]+$/, ''); try { add(u); } catch {}
  }
  if (baseUrl && /\.(mjs|js)$/.test(baseUrl)) {
    for (const m of text.matchAll(/import\(\s*[`"'](\.{1,2}\/[^`"']+)[`"']/g)) {
      try { add(new URL(m[1], baseUrl).href); } catch {}
    }    for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g)) {
      try { add(new URL(m[1], baseUrl).href); } catch {}
    }
    for (const m of text.matchAll(/["'](\.{1,2}\/[A-Za-z0-9_\-.]+\.(?:mjs|js|json|css))["']/g)) {
      try { add(new URL(m[1], baseUrl).href); } catch {}
    }
  }
}
async function get(u) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!r.ok) return null;
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { await new Promise(r => setTimeout(r, 500)); }
  }
  return null;
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let html = (await get('https://fitbricks.framer.website/')).toString('utf8');
  scan(html);
  // also pick up images with query strings that are fetched at original size
  const failed = [];
  async function worker() {
    while (queue.length) {
      const u = queue.shift();
      if(!/\.[A-Za-z0-9]{2,12}$/.test(u)) continue; const buf = await get(u);
      if (!buf) { failed.push(u); continue; }
      const f = localPath(u);
      try{fs.mkdirSync(path.dirname(f), { recursive: true });}catch{continue}
      if (textExt.test(u)) {
        let t = buf.toString('utf8');
        scan(t, u);
        t = t.split(ORIGIN).join('http://localhost:4173/fu');
        fs.writeFileSync(f, t);
      } else fs.writeFileSync(f, buf);
    }
  }
  await Promise.all(Array.from({ length: 16 }, async () => { while (queue.length) await worker(); }));
  // drain remaining that were added late
  while (queue.length) await Promise.all(Array.from({ length: 16 }, worker));
  html = html.split(ORIGIN).join('http://localhost:4173/fu')
    .replace(/<script async src="https:\/\/events\.framer\.com[^>]*><\/script>/g, '');
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  console.log('files', seen.size, 'failed', failed.length);
  fs.writeFileSync(path.join(__dirname, 'failed.txt'), failed.join('\n'));
})();




