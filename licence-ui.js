// Zahini — période d'essai (3 jours) et activation par clé, comme Layali.
(() => {
  if (!window.zlic) return;
  const call = async (n, a) => { const r = await window.zlic(n, a); if (r.err) throw new Error(r.err); return r.ok; };
  const AR = () => (localStorage.getItem('zahini_lang') === 'ar');
  const T = (fr, ar) => AR() ? ar : fr;
  const css = document.createElement('style');
  css.textContent = `
  #zl-pill{position:fixed;bottom:16px;left:16px;z-index:99998;display:flex;align-items:center;gap:10px;padding:10px 16px;border-radius:14px;cursor:pointer;
    font:700 14px 'Segoe UI',Tahoma,sans-serif;color:#fff;background:linear-gradient(90deg,#8b5cf6,#6d28d9);box-shadow:0 10px 30px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.2)}
  #zl-pill.x{background:linear-gradient(90deg,#dc2626,#b91c1c)}
  #zl-pill u{text-decoration:none;background:rgba(255,255,255,.2);padding:4px 10px;border-radius:9px}
  [dir=rtl] #zl-pill{left:auto;right:16px}
  #zl-bg{position:fixed;inset:0;z-index:99999;background:rgba(5,5,12,.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;font-family:'Segoe UI',Tahoma,sans-serif}
  #zl-box{width:min(520px,92vw);background:#14141f;color:#eee;border:1px solid rgba(139,92,246,.45);border-radius:22px;padding:28px 30px;box-shadow:0 30px 90px rgba(0,0,0,.6)}
  #zl-box h2{margin:0 0 6px;font-size:22px;display:flex;align-items:center;gap:10px}
  #zl-box p{margin:8px 0;color:#b9b9cc;line-height:1.6;font-size:15px}
  #zl-box .code{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:14px 0;padding:14px 16px;border-radius:14px;background:#0b0b12;border:1px dashed #8b5cf6}
  #zl-box .code b{font:800 24px Consolas,monospace;letter-spacing:.08em;color:#c4b5fd;direction:ltr}
  #zl-box textarea{width:100%;box-sizing:border-box;height:84px;margin-top:6px;border-radius:12px;border:1px solid #333;background:#0b0b12;color:#fff;padding:10px;font:13px Consolas,monospace;direction:ltr;resize:none}
  #zl-box .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
  #zl-box button{flex:1;min-width:130px;border:0;border-radius:12px;padding:12px 14px;font:700 15px 'Segoe UI',Tahoma,sans-serif;cursor:pointer;color:#fff;background:#2a2a3a}
  #zl-box button.p{background:linear-gradient(90deg,#8b5cf6,#6d28d9)}
  #zl-box button.wa{background:#16a34a}
  #zl-box button.s{flex:0;min-width:auto;padding:8px 12px;font-size:13px}
  #zl-box .err{color:#f87171;font-weight:700;min-height:20px}
  #zl-box .ok{color:#4ade80;font-weight:700}
  #zl-toast{position:fixed;top:20px;left:50%;transform:translateX(-50%);z-index:100000;background:#16a34a;color:#fff;padding:12px 22px;border-radius:12px;font:700 15px 'Segoe UI',Tahoma,sans-serif}`;
  document.head.appendChild(css);

  let L = null, blocked = false;
  const pill = document.createElement('div'); pill.id = 'zl-pill'; pill.onclick = () => modal(); document.body.appendChild(pill);
  function drawPill() {
    if (!L || L.state === 'active') { pill.style.display = 'none'; return; }
    pill.style.display = 'flex'; pill.classList.toggle('x', L.state === 'expired');
    pill.innerHTML = L.state === 'trial'
      ? `🔑 <span>${T("Essai gratuit : jours restants", 'النسخة التجريبية : الأيام المتبقية')} <b>${L.left}</b></span><u>${T('Activer', 'تفعيل')}</u>`
      : `⛔ <span>${T('Essai terminé : consultation seulement', 'انتهت التجربة : الاطلاع فقط')}</span><u>${T('Activer', 'تفعيل')}</u>`;
  }
  function modal(reason) {
    const old = document.getElementById('zl-bg'); if (old) old.remove();
    const bg = document.createElement('div'); bg.id = 'zl-bg'; bg.dir = AR() ? 'rtl' : 'ltr';
    const head = L.state === 'active' ? T('Logiciel activé ✅', 'البرنامج مفعّل ✅')
      : L.state === 'trial' ? T(`Période d'essai : ${L.left} jour(s) restant(s)`, `الفترة التجريبية : ${L.left} يوم متبقي`)
      : T("Votre période d'essai de 3 jours est terminée", 'انتهت الفترة التجريبية (3 أيام)');
    bg.innerHTML = `<div id="zl-box"><h2>🔑 ${head}</h2>
      ${reason ? `<p class="err">${reason}</p>` : ''}
      ${L.state === 'active' ? `<p>${T('Licence au nom de', 'الترخيص باسم')} <b>${(L.client || '').replace(/[<>&]/g, '')}</b>${L.until ? ' · ' + T("jusqu'au", 'إلى غاية') + ' ' + L.until : ' · ' + T('à vie', 'مدى الحياة')}</p>`
      : `<p>${T("Pour activer Zahini, envoyez ce code à votre vendeur. Il vous enverra votre clé d'activation.", 'باش تفعّل زهيني، ابعث هذا الكود للبائع، ويبعثلك مفتاح التفعيل.')}</p>
      ${L.state === 'expired' ? `<p>${T('Vos données restent sur cet appareil : vous pouvez les consulter, mais plus les modifier.', 'بياناتك تبقى في هذا الجهاز : تقدر تشوفها بصح ما تقدرش تبدّلها.')}</p>` : ''}
      <div class="code"><b>${L.machine}</b><button class="s" data-a="copy">${T('Copier', 'نسخ')}</button></div>
      <button class="wa" data-a="wa" style="width:100%">💬 ${T('Envoyer le code sur WhatsApp', 'ابعث الكود في واتساب')} · 0541 25 32 06</button>
      <p style="margin-top:16px">${T("Clé d'activation", 'مفتاح التفعيل')} :</p>
      <textarea id="zl-key" spellcheck="false" placeholder="${T('Collez ici la clé reçue', 'الصق المفتاح هنا')}"></textarea>
      <p class="err" id="zl-err"></p>`}
      <div class="row">${L.state === 'active' ? '' : `<button class="p" data-a="act">${T('Activer', 'تفعيل')}</button>`}
      <button data-a="close">${L.state === 'expired' ? T('Consulter mes données', 'شوف بياناتي') : T('Fermer', 'غلق')}</button></div></div>`;
    bg.addEventListener('click', async e => {
      const a = e.target.dataset && e.target.dataset.a;
      if (e.target === bg || a === 'close') { bg.remove(); if (blocked) location.reload(); }
      if (a === 'copy') { await call('copy', L.machine); e.target.textContent = T('Copié ✓', 'تم ✓'); }
      if (a === 'wa') await call('contact', AR() ? 'ar' : 'fr');
      if (a === 'act') {
        const k = bg.querySelector('#zl-key').value.trim(), er = bg.querySelector('#zl-err');
        if (!k) { er.textContent = T('Collez la clé reçue.', 'الصق المفتاح.'); return; }
        try { L = await call('activate', k); } catch { er.textContent = T("Clé invalide pour cet appareil. Vérifiez qu'elle est complète.", 'المفتاح غير صالح لهذا الجهاز. تأكد أنه كامل.'); return; }
        bg.remove(); drawPill(); toast(T('Zahini est activé. Merci ! 🎉', 'تم تفعيل زهيني. شكراً ! 🎉'));
        if (blocked) setTimeout(() => location.reload(), 1200);
      }
    });
    document.body.appendChild(bg);
  }
  function toast(m) { const t = document.createElement('div'); t.id = 'zl-toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 3000); }

  // Licence expirée : consultation seulement (aucun enregistrement), comme Layali.
  const realSave = window.save;
  window.save = function () {
    if (!L || L.state !== 'expired') return realSave.apply(this, arguments);
    const app = document.getElementById('app');
    if (app && !app.classList.contains('hidden')) { blocked = true; modal(T("Essai terminé : activez Zahini pour enregistrer des modifications.", 'انتهت التجربة : فعّل زهيني باش تسجّل التعديلات.')); }
  };

  /* ===== Mot de passe oublié : code de secours envoyé par le vendeur ===== */
  const fcss = document.createElement('style');
  fcss.textContent = `#zl-forgot{display:block;margin:12px auto 0;background:none;border:0;color:#a78bfa;font:600 14px 'Segoe UI',Tahoma,sans-serif;cursor:pointer;text-decoration:underline}
  #zl-box input.pw{width:100%;box-sizing:border-box;margin-top:8px;border-radius:12px;border:1px solid #333;background:#0b0b12;color:#fff;padding:11px 12px;font:15px 'Segoe UI',Tahoma,sans-serif}`;
  document.head.appendChild(fcss);
  const form = document.getElementById('loginForm');
  const link = document.createElement('button'); link.type = 'button'; link.id = 'zl-forgot';
  if (form) form.after(link);
  const drawLink = () => { link.textContent = T('Mot de passe oublié ?', 'نسيت كلمة السر؟'); link.style.display = (typeof firstRun === 'function' && firstRun()) ? 'none' : 'block'; };
  if (typeof window.setupLogin === 'function') { const orig = window.setupLogin; window.setupLogin = function () { const r = orig.apply(this, arguments); drawLink(); return r; }; }
  drawLink();
  link.onclick = async () => {
    const m = await call('machine');
    const old = document.getElementById('zl-bg'); if (old) old.remove();
    const bg = document.createElement('div'); bg.id = 'zl-bg'; bg.dir = AR() ? 'rtl' : 'ltr';
    bg.innerHTML = `<div id="zl-box"><h2>🔐 ${T('Mot de passe oublié', 'نسيت كلمة السر')}</h2>
      <p>${T("Envoyez ce code à votre vendeur. Il vous enverra un code de secours pour choisir un nouveau mot de passe. Vos données sont conservées.", 'ابعث هذا الكود للبائع، يبعثلك كود الاسترجاع باش تختار كلمة سر جديدة. بياناتك تبقى محفوظة.')}</p>
      <div class="code"><b>${m}</b><button class="s" data-a="copy">${T('Copier', 'نسخ')}</button></div>
      <button class="wa" data-a="wa" style="width:100%">💬 ${T('Envoyer le code sur WhatsApp', 'ابعث الكود في واتساب')} · 0541 25 32 06</button>
      <p style="margin-top:16px">${T('Code de secours', 'كود الاسترجاع')} :</p>
      <textarea id="zl-rst" spellcheck="false" placeholder="${T('Collez ici le code reçu', 'الصق الكود هنا')}"></textarea>
      <input class="pw" id="zl-p1" type="password" placeholder="${T('Nouveau mot de passe', 'كلمة السر الجديدة')}">
      <input class="pw" id="zl-p2" type="password" placeholder="${T('Confirmer le mot de passe', 'تأكيد كلمة السر')}">
      <p class="err" id="zl-err"></p>
      <div class="row"><button class="p" data-a="go">${T('Changer le mot de passe', 'بدّل كلمة السر')}</button><button data-a="close">${T('Annuler', 'إلغاء')}</button></div></div>`;
    bg.addEventListener('click', async e => {
      const a = e.target.dataset && e.target.dataset.a, er = bg.querySelector('#zl-err');
      if (e.target === bg || a === 'close') bg.remove();
      if (a === 'copy') { await call('copy', m); e.target.textContent = T('Copié ✓', 'تم ✓'); }
      if (a === 'wa') await call('contact', AR() ? 'ar-r' : 'fr-r');
      if (a === 'go') {
        const c = bg.querySelector('#zl-rst').value.trim(), p1 = bg.querySelector('#zl-p1').value, p2 = bg.querySelector('#zl-p2').value;
        if (!c) { er.textContent = T('Collez le code de secours reçu.', 'الصق كود الاسترجاع.'); return; }
        if (p1.length < 4) { er.textContent = T('Minimum 4 caractères.', '4 حروف على الأقل.'); return; }
        if (p1 !== p2) { er.textContent = T('Les deux mots de passe ne correspondent pas.', 'كلمتا السر غير متطابقتين.'); return; }
        try { await call('reset', c); } catch { er.textContent = T('Code invalide, expiré ou déjà utilisé pour cet appareil.', 'الكود غير صالح أو منتهي أو مستعمل.'); return; }
        const h = await hash(p1); ensureUsers();
        const ad = DB.users.find(u => u.admin) || DB.users[0];
        if (ad) { ad.pass = h; ad.active = true; }
        DB.settings.pass = h; realSave();
        try { fails = 0; lockUntil = 0; } catch (x) {}
        bg.remove(); setupLogin(); toast(T('Mot de passe changé ✔ Connectez-vous avec le nouveau.', 'تم تبديل كلمة السر ✔'));
      }
    });
    document.body.appendChild(bg);
  };

  call('license').then(l => {
    L = l; drawPill();
    if (L.state === 'expired') modal();
    else if (L.state === 'trial' && !sessionStorage.zlSeen) { sessionStorage.zlSeen = 1; }
    new MutationObserver(drawPill).observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] });
  });
  window.zahiniLicence = () => modal();
})();
