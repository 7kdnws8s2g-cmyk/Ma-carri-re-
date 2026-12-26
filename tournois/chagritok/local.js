/* Chagritok : tout est gardé sur ce téléphone (IndexedDB). Rien n'est envoyé sur Internet. */
(() => {
  const FILES = window.FILES = new Map(), BLOBS = window.BLOBS = new Map(), docs = new Map(), subs = new Set();
  const open = new Promise((ok, no) => { const q = indexedDB.open('chagritok', 1); q.onupgradeneeded = () => { q.result.createObjectStore('docs'); q.result.createObjectStore('files'); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const run = async (s, f) => { const d = await open; return new Promise((ok, no) => { const t = d.transaction(s, 'readwrite'); f(t.objectStore(s)); t.oncomplete = ok; t.onerror = t.onabort = () => no({ code: t.error?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'unavailable' }); }); };
  const all = async s => { const d = await open; return new Promise((ok, no) => { const o = [], q = d.transaction(s).objectStore(s).openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(o); o.push([c.key, c.value]); c.continue(); }; q.onerror = () => no(q.error); }); };
  /* les fichiers sont stockés en octets : Safari garde mal les Blob */
  const add = (id, v) => { const b = new Blob([v.b], { type: v.t }); BLOBS.set(id, b); FILES.set(id, URL.createObjectURL(b)); };
  const ready = (async () => { for (const [k, v] of await all('docs')) docs.set(k, v); for (const [k, v] of await all('files')) add(k, v); navigator.storage?.persist?.().catch(() => {}); })();
  const uid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  const meta = { fromCache: false, hasPendingWrites: false }, snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: meta });
  const merge = (a, b) => { const o = { ...(a || {}) }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };
  const fire = p => subs.forEach(s => s(p)), put = async (p, d) => { await run('docs', s => s.put(d, p)); docs.set(p, d); fire(p); };
  const doc = p => ({ id: p.split('/').pop(), path: p, get: async () => snap(p.split('/').pop(), docs.get(p)), set: d => put(p, d),
    update: async d => { if (!docs.has(p)) throw { code: 'invalid_argument' }; await put(p, merge(docs.get(p), d)); },
    delete: async () => { await run('docs', s => s.delete(p)); docs.delete(p); fire(p); },
    onSnapshot: f => { const g = q => { if (!q || q === p) f(snap(p, docs.get(p))); }; subs.add(g); setTimeout(g, 0); return () => subs.delete(g); } });
  const col = c => { const q = (w, o, n) => { const read = () => { let l = [...docs].filter(([k]) => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(([k, d]) => snap(k.slice(c.length + 1), d)).filter(s => w.every(([f, v]) => s.data()[f] === v)); if (o) l.sort((a, b) => (a.data()[o[0]] > b.data()[o[0]] ? 1 : -1) * (o[1] === 'desc' ? -1 : 1)); return { docs: n ? l.slice(0, n) : l, metadata: meta }; };
      return { where: (f, x, v) => q([...w, [f, v]], o, n), orderBy: (f, d) => q(w, [f, d], n), limit: k => q(w, o, k), get: async () => read(), onSnapshot: f => { const g = p => { if (!p || p.startsWith(c + '/')) f(read()); }; subs.add(g); setTimeout(g, 0); return () => subs.delete(g); } }; };
    return { ...q([]), doc: id => doc(c + '/' + (id || uid())), add: async d => { const r = doc(c + '/' + uid()); await r.set(d); return r; } }; };
  const api = { db: { doc, collection: col }, user: { id: async () => 'moi', isOwner: async () => true, can: async () => true },
    assets: { upload: async b => { const id = uid(), v = { b: await b.arrayBuffer(), t: b.type }; await run('files', s => s.put(v, id)); add(id, v); return { id, url: FILES.get(id) }; },
      delete: async id => { await run('files', s => s.delete(id)); URL.revokeObjectURL(FILES.get(id)); FILES.delete(id); BLOBS.delete(id); return { deleted: true }; } } };
  window.claude = { use: async n => { await ready; return api[n] || null; } };
  /* sauvegarde : longueur de l'en-tête (4 octets), en-tête JSON, puis tous les fichiers à la suite */
  window.STORE = {
    dump: async me => { await ready; const F = [...BLOBS], h = new TextEncoder().encode(JSON.stringify({ chagritok: 2, me, docs: [...docs], files: F.map(([id, b]) => [id, b.type, b.size]) })); return new Blob([new Uint32Array([h.length]), h, ...F.map(f => f[1])], { type: 'application/octet-stream' }); },
    load: async f => { const n = new Uint32Array(await f.slice(0, 4).arrayBuffer())[0]; if (!n || n > f.size) throw 0; const h = JSON.parse(await f.slice(4, 4 + n).text()); if (h.chagritok !== 2 || !Array.isArray(h.docs) || !Array.isArray(h.files) || 4 + n + h.files.reduce((a, x) => a + x[2], 0) !== f.size) throw 0;
      await run('docs', s => { s.clear(); for (const [k, v] of h.docs) if (typeof k === 'string' && v && typeof v === 'object') s.put(v, k); }); await run('files', s => s.clear());
      let o = 4 + n; for (const [id, t, z] of h.files) { const b = await f.slice(o, o + z).arrayBuffer(); o += z; if (/^[\w-]{4,64}$/.test(id) && /^(image|video|audio)\/[\w.+-]+$/.test(t) && !/svg/.test(t)) await run('files', s => s.put({ b, t }, id)); } return h.me; } };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
