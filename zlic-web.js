// Zahini iPhone (application web) : essai 3 jours + clé de licence Ed25519, comme la version PC/Mac.
// Même générateur de clés : le « code appareil » a le même format que le code PC (XXXX-XXXX-XXXX).
(() => {
  const TRIAL_DAYS = 3, VENDOR = '213541253206';
  const PUB_B64 = 'MCowBQYDK2VwAyEAZuLhfpb0OqVDKPrYLWnPqJQMPZ6eqDyJnoANK08GgTU='; // clé publique seulement
  const LS = localStorage, K = { dev: 'zl_dev', meta: 'zl_meta', lic: 'zl_lic', used: 'zl_used' };
  const enc = new TextEncoder();
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64u = s => b64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  const PUB = b64(PUB_B64).slice(-32);
  const day = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  const readJ = k => { try { return JSON.parse(LS.getItem(k)) || {}; } catch { return {}; } };
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}

  /* ---------- Ed25519 (WebCrypto si dispo, sinon calcul intégré) ---------- */
  const P = 2n ** 255n - 19n, N = 2n ** 252n + 27742317777372353535851937790883648493n;
  const md = a => { a %= P; return a < 0n ? a + P : a; };
  const pw = (b, e) => { let r = 1n; b = md(b); while (e > 0n) { if (e & 1n) r = r * b % P; b = b * b % P; e >>= 1n; } return r; };
  const iv = a => pw(a, P - 2n);
  const Dc = md(-121665n * iv(121666n)), D2 = md(2n * Dc), SQ = pw(2n, (P - 1n) / 4n);
  const BX = 15112221349535400772501151409588531511454012693041857206046113283949847762202n;
  const BY = 46316835694926478169428394003475163141307993866256225615783033603165251855960n;
  const B = [BX, BY, 1n, md(BX * BY)];
  const add = ([X1, Y1, Z1, T1], [X2, Y2, Z2, T2]) => {
    const a = md((Y1 - X1) * (Y2 - X2)), b = md((Y1 + X1) * (Y2 + X2)), c = md(T1 * D2 * T2), d = md(2n * Z1 * Z2);
    const e = b - a, f = d - c, g = d + c, h = b + a;
    return [md(e * f), md(g * h), md(f * g), md(e * h)];
  };
  const mul = (p, n) => { let r = [0n, 1n, 1n, 0n]; while (n > 0n) { if (n & 1n) r = add(r, p); p = add(p, p); n >>= 1n; } return r; };
  const le = b => { let r = 0n; for (let i = b.length - 1; i >= 0; i--) r = (r << 8n) | BigInt(b[i]); return r; };
  const encP = ([X, Y, Z]) => { const zi = iv(Z), x = md(X * zi); let y = md(Y * zi); const o = new Uint8Array(32);
    for (let i = 0; i < 32; i++) { o[i] = Number(y & 255n); y >>= 8n; } if (x & 1n) o[31] |= 128; return o; };
  const decP = b => {
    const s = b[31] >> 7, c = b.slice(); c[31] &= 127; const y = le(c); if (y >= P) return null;
    const u = md(y * y - 1n), v = md(Dc * y * y + 1n);
    let x = md(u * pw(v, 3n) * pw(md(u * pw(v, 7n)), (P - 5n) / 8n));
    const vx = md(v * x * x);
    if (vx !== u) { if (vx === md(-u)) x = md(x * SQ); else return null; }
    if (x === 0n && s) return null; if (Number(x & 1n) !== s) x = P - x;
    return [x, y, 1n, md(x * y)];
  };
  async function edVerify(sig, msg, pub) {
    if (!window.__zlForceJS) {
      let k = null;
      try { k = await crypto.subtle.importKey('raw', pub, { name: 'Ed25519' }, false, ['verify']); } catch {} // ancien iOS : pas d'Ed25519
      if (k) { try { return await crypto.subtle.verify({ name: 'Ed25519' }, k, sig, msg); } catch { return false; } }
    }
    if (sig.length !== 64) return false;
    const R = decP(sig.slice(0, 32)), A = decP(pub), S = le(sig.slice(32)); if (!R || !A || S >= N) return false;
    const h = new Uint8Array(await crypto.subtle.digest('SHA-512', new Uint8Array([...sig.slice(0, 32), ...pub, ...msg])));
    const k = le(h) % N;
    const l = encP(mul(B, S)), r = encP(add(R, mul(A, k)));
    return l.every((v, i) => v === r[i]);
  }
  window.__zlEdVerify = edVerify; // pour les tests

  /* ---------- Code appareil ---------- */
  let cached;
  async function machine() {
    if (cached) return cached;
    let id = LS.getItem(K.dev);
    if (!id) { id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); LS.setItem(K.dev, id); }
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('zahini-web|' + id)));
    return cached = [...h].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12).toUpperCase().match(/.{4}/g).join('-');
  }
  async function decode(key, type) {
    try {
      const [p, s] = String(key).replace(/\s+/g, '').split('.'); if (!p || !s) return null;
      const buf = b64u(p); if (!(await edVerify(b64u(s), buf, PUB))) return null;
      const d = JSON.parse(new TextDecoder().decode(buf));
      return d.t === type && d.m === await machine() ? d : null;
    } catch { return null; }
  }
  async function status() {
    const today = day(new Date()), meta = readJ(K.meta);
    const start = meta.trial || today, seen = [meta.seen, today].filter(Boolean).sort().pop();
    if (meta.trial !== start || meta.seen !== seen) LS.setItem(K.meta, JSON.stringify({ trial: start, seen }));
    const m = await machine(), k = LS.getItem(K.lic) && await decode(LS.getItem(K.lic), 'lic');
    if (k && (!k.e || k.e >= seen)) return { state: 'active', client: k.c, until: k.e || null, machine: m };
    const left = TRIAL_DAYS - daysBetween(start, seen);
    return { state: !k && left > 0 ? 'trial' : 'expired', left: Math.max(0, left), days: TRIAL_DAYS, machine: m };
  }
  const err = c => Object.assign(new Error(c), { code: c });
  const api = {
    license: status,
    machine,
    activate: async key => { if (!(await decode(key, 'lic'))) throw err('badKey'); LS.setItem(K.lic, String(key).replace(/\s+/g, '')); return status(); },
    reset: async code => {
      const k = await decode(code, 'rst'); let used = []; try { used = JSON.parse(LS.getItem(K.used)) || []; } catch {}
      if (!k || !k.n || k.e < day(new Date()) || used.includes(k.n)) throw err('badCode');
      used.push(k.n); LS.setItem(K.used, JSON.stringify(used)); return true;
    },
    copy: async t => { try { await navigator.clipboard.writeText(String(t)); } catch { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } return true; },
    contact: async lang => {
      const m = await machine();
      const txt = lang === 'ar' ? `السلام عليكم، حاب نفعّل زهيني على الآيفون. كود الجهاز : ${m}`
        : lang === 'ar-r' ? `السلام عليكم، نسيت كلمة السر تاع زهيني (آيفون). كود الجهاز : ${m}`
        : lang === 'fr-r' ? `Bonjour, j'ai oublié mon mot de passe Zahini (iPhone). Code appareil : ${m}`
        : `Bonjour, je veux activer Zahini sur iPhone. Code appareil : ${m}`;
      location.href = `https://wa.me/${VENDOR}?text=${encodeURIComponent(txt)}`; return true;
    },
    version: () => 'web-1.0.0',
  };
  window.zlic = async (name, arg) => {
    if (!Object.prototype.hasOwnProperty.call(api, name)) return { err: 'forbidden' }; // compatible anciens iOS
    try { return { ok: await api[name](arg) }; } catch (e) { return { err: e.code || 'error' }; }
  };
  // Si un bouton ne réagit pas sur un ancien iPhone, afficher l'erreur au lieu de ne rien faire.
  window.addEventListener('unhandledrejection', e => { try { const m = (e.reason && (e.reason.message || e.reason)) + ''; if (!/badKey|badCode/.test(m)) alert('Zahini - erreur : ' + m); } catch {} });
})();
