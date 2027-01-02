/* ══════════════════════════════════════════════════════════
   GONES45 SOCIAL — Partage de bilans entre amis (Supabase)
   ══════════════════════════════════════════════════════════ */

var SB_URL = 'https://vbsdewuvycaekfkixynh.supabase.co';
var SB_KEY = 'sb_publishable_InmQEx1r4GDhUzDQTUzctA_LM_5Jpzg';
var _sb = null;
var _sbUser = null;
var _sbProfil = null;

function sbClient() {
  if(_sb) return _sb;
  if(typeof supabase === 'undefined') { console.error('SDK Supabase non chargé'); return null; }
  _sb = supabase.createClient(SB_URL, SB_KEY);
  return _sb;
}

/* ── 20261014s — CONNEXION SOCIAL AUTOMATIQUE (bet45, choix A d'Antoine : « tout regrouper ») ──
   Social vit dans un AUTRE projet Supabase que les comptes BET45 → les potes devaient créer / retenir un 2e compte
   (Cédric : mot de passe oublié). Sur bet45, sans session Social : le jeton BET45 (localStorage sb-ofciz…-auth-token,
   tenu à jour par auth-guard.js) part au Worker /socsso, qui le fait vérifier par Supabase BET45 et renvoie un lien
   à usage unique pour le compte Social du MÊME mail (créé s'il n'existe pas, pseudo BET45) → verifyOtp = session Social.
   Pas sur gones45 (pas de compte BET45). Déconnexion Social volontaire = plus d'essai dans la session (g45_sso_off). */
var _g45SsoEssai = 0;
async function _g45SocSso(force) {
  try {
    if (_sbUser) return true;
    if (!(window._g45User || /(^|\.)bet45(\.fr|(-app)?\.pages\.dev)$/.test(location.hostname))) return false;
    try { if (sessionStorage.getItem('g45_sso_off')) return false; } catch (e) {}
    if (Date.now() - _g45SsoEssai < (force ? 30000 : 10 * 60000)) return false;
    _g45SsoEssai = Date.now();
    var raw = null; try { raw = localStorage.getItem('sb-ofcizjaynonjtiusdwgi-auth-token'); } catch (e) {}
    var j = raw ? JSON.parse(raw) : null;
    var tk = j && (j.access_token || (j.currentSession && j.currentSession.access_token));
    if (!tk) return false;
    var base = (typeof FD_PROXY !== 'undefined' && FD_PROXY) || 'https://fd-proxy.touraine-antoine.workers.dev';
    var r = await fetch(base + '/socsso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tk }) });
    if (!r.ok) { console.warn('Social auto :', r.status); return false; }
    var d = await r.json();
    if (!d || !d.token_hash) return false;
    var sb = sbClient(); if (!sb) return false;
    var v = await sb.auth.verifyOtp({ token_hash: d.token_hash, type: 'magiclink' });
    if (v && v.error) v = await sb.auth.verifyOtp({ token_hash: d.token_hash, type: 'email' });
    if (!v || v.error || !v.data || !v.data.session) { console.warn('Social auto : lien refusé', v && v.error && v.error.message); return false; }
    _sbUser = v.data.session.user;
    return true;
  } catch (e) { console.warn('Social auto', e && e.message); return false; }
}

/* ── Chargement de l'onglet Social ── */
async function loadSocialTab() {
  var el = document.getElementById('t-social');
  if(!el) return;
  var sb = sbClient();
  if(!sb) { el.innerHTML = '<div style="padding:20px;color:var(--r);text-align:center;">Erreur : SDK Supabase non disponible</div>'; return; }

  // Vérifier la session
  var { data } = await sb.auth.getSession();
  if(data && data.session) {
    _sbUser = data.session.user;
    await loadProfil();
    renderSocialConnected();
  } else if (await _g45SocSso(true)) {
    await loadProfil();
    renderSocialConnected();
  } else {
    renderSocialAuth();
  }
}

/* ── Écran connexion / inscription ── */
function renderSocialAuth() {
  var el = document.getElementById('t-social');
  el.innerHTML = ''
    + '<div style="max-width:420px;margin:0 auto;padding:20px;">'
    + '<div style="text-align:center;margin-bottom:24px;">'
    + '<div style="font-size:32px;">🤝</div>'
    + '<div style="font-size:18px;font-weight:800;color:var(--t1);margin-top:8px;">GONES45 Social</div>'
    + '<div style="font-size:12px;color:var(--t3);margin-top:4px;">Partage ton évolution avec tes potes</div>'
    + '</div>'
    + '<div id="social-auth-tabs" style="display:flex;gap:8px;margin-bottom:16px;">'
    + '<button id="tab-login" onclick="switchAuthMode(\'login\')" style="flex:1;padding:10px;border-radius:8px;border:1px solid var(--b2);background:rgba(77,132,255,.2);color:#4d84ff;font-size:13px;font-weight:700;cursor:pointer;">Connexion</button>'
    + '<button id="tab-signup" onclick="switchAuthMode(\'signup\')" style="flex:1;padding:10px;border-radius:8px;border:1px solid var(--b2);background:rgba(255,255,255,.05);color:var(--t3);font-size:13px;font-weight:700;cursor:pointer;">Inscription</button>'
    + '</div>'
    + '<div id="social-signup-pseudo" style="display:none;margin-bottom:10px;">'
    + '<input id="social-pseudo" type="text" placeholder="Pseudo (visible par tes potes)" style="width:100%;padding:12px;border-radius:8px;border:1px solid var(--b2);background:rgba(255,255,255,.04);color:var(--t1);font-size:13px;box-sizing:border-box;">'
    + '</div>'
    + '<div style="margin-bottom:10px;">'
    + '<input id="social-email" type="email" placeholder="Email" style="width:100%;padding:12px;border-radius:8px;border:1px solid var(--b2);background:rgba(255,255,255,.04);color:var(--t1);font-size:13px;box-sizing:border-box;">'
    + '</div>'
    + '<div style="margin-bottom:16px;position:relative;">'
    + '<input id="social-pass" type="password" placeholder="Mot de passe" style="width:100%;padding:12px;padding-right:42px;border-radius:8px;border:1px solid var(--b2);background:rgba(255,255,255,.04);color:var(--t1);font-size:13px;box-sizing:border-box;">'
    + '<button type="button" onclick="togglePassView()" id="social-eye" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--t3);font-size:16px;cursor:pointer;padding:4px;">👁️</button>'
    + '</div>'
    + '<button id="social-submit" onclick="submitAuth()" style="width:100%;padding:14px;border-radius:10px;border:none;background:#4d84ff;color:#fff;font-size:14px;font-weight:800;cursor:pointer;">Se connecter</button>'
    + '<div id="social-auth-msg" style="margin-top:12px;font-size:12px;text-align:center;min-height:18px;"></div>'
    + '</div>';
  window._authMode = 'login';
}

function togglePassView() {
  var inp = document.getElementById('social-pass');
  var eye = document.getElementById('social-eye');
  if(inp.type === 'password') { inp.type = 'text'; eye.innerText = '🙈'; }
  else { inp.type = 'password'; eye.innerText = '👁️'; }
}

function switchAuthMode(mode) {
  window._authMode = mode;
  var tl = document.getElementById('tab-login'), ts = document.getElementById('tab-signup');
  var pseudoBox = document.getElementById('social-signup-pseudo');
  var btn = document.getElementById('social-submit');
  if(mode === 'login') {
    tl.style.background='rgba(77,132,255,.2)'; tl.style.color='#4d84ff';
    ts.style.background='rgba(255,255,255,.05)'; ts.style.color='var(--t3)';
    pseudoBox.style.display='none';
    btn.innerText='Se connecter';
  } else {
    ts.style.background='rgba(77,132,255,.2)'; ts.style.color='#4d84ff';
    tl.style.background='rgba(255,255,255,.05)'; tl.style.color='var(--t3)';
    pseudoBox.style.display='block';
    btn.innerText='Créer mon compte';
  }
  document.getElementById('social-auth-msg').innerText='';
}

async function submitAuth() {
  var sb = sbClient();
  var email = document.getElementById('social-email').value.trim();
  var pass = document.getElementById('social-pass').value;
  var msg = document.getElementById('social-auth-msg');
  var btn = document.getElementById('social-submit');
  if(!email || !pass) { msg.style.color='var(--r)'; msg.innerText='Email et mot de passe requis'; return; }

  btn.disabled = true; btn.style.opacity='.6';

  if(window._authMode === 'signup') {
    var pseudo = document.getElementById('social-pseudo').value.trim();
    if(!pseudo) { msg.style.color='var(--r)'; msg.innerText='Choisis un pseudo'; btn.disabled=false; btn.style.opacity='1'; return; }
    // Vérifier que le pseudo est libre
    var { data: exist } = await sb.from('profils').select('pseudo').eq('pseudo', pseudo).maybeSingle();
    if(exist) { msg.style.color='var(--r)'; msg.innerText='Ce pseudo est déjà pris'; btn.disabled=false; btn.style.opacity='1'; return; }

    var { data, error } = await sb.auth.signUp({ email: email, password: pass, options: { data: { pseudo: pseudo } } });
    if(error) { msg.style.color='var(--r)'; msg.innerText=error.message; btn.disabled=false; btn.style.opacity='1'; return; }
    // Tenter de créer le profil (marche si pas de confirmation email ; sinon créé au 1er login via loadProfil)
    if(data.user) {
      try { await sb.from('profils').insert({ id: data.user.id, pseudo: pseudo }); } catch(e){}
    }
    msg.style.color='var(--g)';
    msg.innerText='✅ Compte créé ! Vérifie ton email pour confirmer, puis connecte-toi.';
    btn.disabled=false; btn.style.opacity='1';
    switchAuthMode('login');
  } else {
    var { data, error } = await sb.auth.signInWithPassword({ email: email, password: pass });
    if(error) { msg.style.color='var(--r)'; msg.innerText=error.message; btn.disabled=false; btn.style.opacity='1'; return; }
    _sbUser = data.user;
    await loadProfil();
    renderSocialConnected();
  }
}

async function loadProfil() {
  var sb = sbClient();
  if(!_sbUser) return;
  var { data } = await sb.from('profils').select('*').eq('id', _sbUser.id).maybeSingle();
  if(!data) {
    // Profil absent (ex: créé avant confirmation email) → le créer maintenant
    var pseudo = (_sbUser.user_metadata && _sbUser.user_metadata.pseudo)
      || (_sbUser.email ? _sbUser.email.split('@')[0] : 'joueur'+Date.now());
    var { data: created } = await sb.from('profils').insert({ id: _sbUser.id, pseudo: pseudo }).select().maybeSingle();
    _sbProfil = created;
  } else {
    _sbProfil = data;
  }
}

async function socialLogout() {
  try { sessionStorage.setItem('g45_sso_off', '1'); } catch (e) {}
  var sb = sbClient();
  await sb.auth.signOut();
  _sbUser = null; _sbProfil = null;
  renderSocialAuth();
}

/* ══════════════════════════════════════════════════════════════════════════
   SOCIAL V1 (29/09/2026, maquette validée par Antoine : « OUI »)
   ──────────────────────────────────────────────────────────────────────────
   Avant : bilan envoyé SEULEMENT au bouton « Publier » → les potes voyaient
   un bilan de juin. Maintenant :
   · PARTAGE AU CHOIX (RGPD) : 'non' (défaut) | 'bilan' | 'tout' (bilan +
     paris), clé g45_soc_partage (sur l'appareil). Un compte qui avait DÉJÀ
     publié à la main garde son partage ('tout') : il l'avait choisi. 'non'
     efface ce qui était en ligne ; 'bilan' efface les paris.
   · PUBLICATION AUTOMATIQUE (_g45SocAuto) : 20 s après l'ouverture puis
     chaque minute, SI le partage est actif, SI le bilan a changé (empreinte
     g45_soc_sig) et au plus toutes les 10 min.
   · CALCUL JUSTE : effet de chaque pari = _betSettleEffect d'app.js (freebet
     perdu = 0, gagné = m × (cote − 1)) — avant, un freebet perdu coûtait m.
   · Potes : « à jour il y a… », 5 derniers résultats (lus dans la courbe,
     donc même pour un partage « bilan seul »), classement 30 jours (paris
     partagés, 10 paris minimum), rafraîchi toutes les 2 min onglet ouvert.
   Tables Supabase INCHANGÉES (bilans, paris, profils, abonnements).
   ══════════════════════════════════════════════════════════════════════════ */
var _G45_SOC_PARTAGE = 'g45_soc_partage', _G45_SOC_SIG = 'g45_soc_sig', _G45_SOC_DER = 'g45_soc_der';
var _G45_SOC_MIN_CLS = 10;                 /* paris minimum sur 30 jours pour être classé */
function _g45SocPartage() { try { return localStorage.getItem(_G45_SOC_PARTAGE) || ''; } catch (e) { return ''; } }
function _g45SocEsc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function _g45SocEffet(h) {
  if (typeof _betSettleEffect === 'function') return _betSettleEffect(h);
  var m = parseFloat(h.m) || 0, c = parseFloat(h.cote) || 0;
  if (h.isFreebet) return h.win ? m * (c - 1) : 0;
  return h.win ? (m * c - m) : -m;
}
/* Date d'un pari (« JJ/MM/AAAA » ou ISO), heure si connue, sinon midi. */
function _parseDateFr(date, heure) {
  try {
    var hh = /^\d{1,2}:\d{2}$/.test(String(heure || '')) ? heure : '12:00';
    if (String(date).indexOf('/') >= 0) {
      var p = String(date).split('/');
      return new Date(p[2] + '-' + p[1].padStart(2, '0') + '-' + p[0].padStart(2, '0') + 'T' + hh + ':00').toISOString();
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return new Date(date + 'T' + hh + ':00').toISOString();
    var d = new Date(date);
    return isNaN(d) ? new Date().toISOString() : d.toISOString();
  } catch (e) { return new Date().toISOString(); }
}
/* Résultats (V/D) des n derniers paris, lus dans une courbe de profit cumulé. */
function _g45SocDerniers(courbe, n) {
  var c = (courbe || []).map(Number), out = [];
  for (var i = c.length - 1; i >= 0 && out.length < n; i--) {
    var d = c[i] - (i ? c[i - 1] : 0);
    out.unshift(d > 0 ? 'V' : (d < 0 ? 'D' : 'N'));
  }
  return out;
}
function computeMyBilan() {
  var bankroll = Object.values(state.b || {}).reduce(function (a, v) { return a + parseFloat(v || 0); }, 0);
  var paris = (state.a || []).filter(function (h) { return !h.isPending; });
  var benefice = paris.reduce(function (acc, h) { return acc + _g45SocEffet(h); }, 0);
  var wins = paris.filter(function (h) { return h.win; }).length;
  var nbParis = paris.length;
  var winRate = nbParis ? (wins / nbParis * 100) : 0;
  /* Mise réellement engagée : un freebet n'est pas de l'argent du joueur. */
  var totalMise = paris.reduce(function (a, h) { return a + (h.isFreebet ? 0 : (parseFloat(h.m) || 0)); }, 0);
  var roi = totalMise ? (benefice / totalMise * 100) : 0;
  var cum = 0;
  var courbe = paris.slice().reverse().map(function (h) { cum += _g45SocEffet(h); return parseFloat(cum.toFixed(2)); });
  /* 30 derniers jours (pour le classement, calculé ici pour soi). */
  var lim = Date.now() - 30 * 86400000, b30 = 0, m30 = 0, n30 = 0;
  paris.forEach(function (h) {
    var t = Date.parse(_parseDateFr(h.date || '', h.heure));
    if (!(t >= lim)) return;
    n30++; b30 += _g45SocEffet(h); m30 += h.isFreebet ? 0 : (parseFloat(h.m) || 0);
  });
  return {
    bankroll: parseFloat(bankroll.toFixed(2)),
    benefice: parseFloat(benefice.toFixed(2)),
    win_rate: parseFloat(winRate.toFixed(1)),
    nb_paris: nbParis,
    roi: parseFloat(roi.toFixed(1)),
    courbe: courbe,
    j30: { n: n30, b: parseFloat(b30.toFixed(2)), roi: m30 ? parseFloat((b30 / m30 * 100).toFixed(1)) : 0 }
  };
}
/* Titre lisible d'un pari publié : l'équipe / le match, jamais « - » ni « SIMPLE ». */
function _g45SocTitre(h) {
  var ok = function (x) { x = String(x || '').trim(); return x && x !== '-' && !/^(simple|pari|pari simple|combin[ée])$/i.test(x) ? x : ''; };
  return ok(h.eq) || ok(h.target) || ok(h.comp) || ok(h.type) || (h.isCombi ? 'Combiné' : 'Pari');
}
function _g45SocSig(b) {
  var a = (state.a || []), t = a.length ? String(a[0].id || '') + (a[0].win ? 'w' : 'l') : '';
  /* 20270101h : « tous » = marque de la publication SANS limite de 100 → la signature change une fois après la mise à jour et la
     publication automatique renvoie tout seule la liste complète (Antoine : « moi ça publie tout seul »). */
  return [b.benefice, b.nb_paris, b.win_rate, b.roi, t, _g45SocPartage(), 'tous', 'bk' + _g45SocBksTxt()].join('|');
}
async function publishBilan(silencieux) {
  var sb = sbClient();
  if (!sb || !_sbUser || !_sbProfil) return false;
  var mode = _g45SocPartage();
  if (mode !== 'bilan' && mode !== 'tout') return false;
  var btn = silencieux ? null : document.getElementById('btn-publish');
  if (btn) { btn.disabled = true; btn.style.opacity = '.6'; btn.innerText = '⏳ Publication...'; }
  var bilan = computeMyBilan();
  try {
    var _ligne = {
      user_id: _sbUser.id, pseudo: _sbProfil.pseudo, bankroll: bilan.bankroll, benefice: bilan.benefice,
      win_rate: bilan.win_rate, nb_paris: bilan.nb_paris, roi: bilan.roi, courbe: bilan.courbe,
      updated_at: new Date().toISOString()
    };
    /* 20270101j : bankrolls séparées publiées (bilans.bks, paris.bk). Colonnes ajoutées à la main par Antoine (SQL Editor) : tant qu'elles
       n'existent pas, Supabase refuse → on republie SANS (jamais de publication cassée). */
    var _bkOk = _g45SocBkCol !== false, _bks = _g45SocBks();
    var r1 = await sb.from('bilans').upsert(_bkOk ? Object.assign({ bks: _bks }, _ligne) : _ligne);
    if (r1 && r1.error && _bkOk && _g45SocErrCol(r1.error)) { _g45SocBkCol = false; _bkOk = false; r1 = await sb.from('bilans').upsert(_ligne); }
    if (r1 && r1.error) throw r1.error;
    await sb.from('paris').delete().eq('user_id', _sbUser.id);
    if (mode === 'tout') {
      /* 20270101g : TOUS les paris réglés (Antoine : « no limite »), envoyés par paquets de 500 */
      var parisToInsert = (state.a || []).filter(function (h) { return !h.isPending; }).map(function (h) {
        return {
          user_id: _sbUser.id,
          match: _g45SocTitre(h),
          pronostic: String(h.type || h.n || ''),
          cote: parseFloat(h.cote) || 0,
          mise: parseFloat(h.m) || 0,
          statut: h.win ? 'gagne' : 'perdu',
          sport: h.sport || '',
          bookmaker: h.b || '',
          competition: h.comp || '',
          type: (h.isFreebet ? 'Freebet · ' : '') + (h.isCombi ? 'Combiné' : (h.type || 'Simple')),
          ref: (h.id ? String(h.id).slice(-8).toUpperCase() : ''),
          created_at: _parseDateFr(h.date || '', h.heure),
          bk: h.bk ? String(h.bk) : null
        };
      });
      if (!_bkOk) parisToInsert.forEach(function (x) { delete x.bk; });
      for (var _pq = 0; _pq < parisToInsert.length; _pq += 500) {
        var _ri = await sb.from('paris').insert(parisToInsert.slice(_pq, _pq + 500));
        if (_ri && _ri.error && _bkOk && _g45SocErrCol(_ri.error)) { _g45SocBkCol = false; _bkOk = false; parisToInsert.forEach(function (x) { delete x.bk; }); _ri = await sb.from('paris').insert(parisToInsert.slice(_pq, _pq + 500)); }
        if (_ri && _ri.error) throw _ri.error;
      }
    }
    try { localStorage.setItem(_G45_SOC_SIG, _g45SocSig(bilan)); localStorage.setItem(_G45_SOC_DER, String(Date.now())); } catch (e) {}
  } catch (e) {
    if (btn) { btn.disabled = false; btn.style.opacity = '1'; btn.innerText = '⚠️ Échec, réessaie'; }
    return false;
  }
  if (btn) { btn.disabled = false; btn.style.opacity = '1'; btn.innerText = '✅ Publié !'; setTimeout(function () { btn.innerText = '🔄 Publier maintenant'; }, 2000); }
  return true;
}
/* Changer de partage. 'non' retire tout ce qui était en ligne. */
async function g45SocPartager(mode) {
  try { localStorage.setItem(_G45_SOC_PARTAGE, mode); localStorage.removeItem(_G45_SOC_SIG); } catch (e) {}
  var sb = sbClient();
  if (sb && _sbUser) {
    try {
      if (mode === 'non') {
        await sb.from('paris').delete().eq('user_id', _sbUser.id);
        var d = await sb.from('bilans').delete().eq('user_id', _sbUser.id);
        /* Suppression refusée par la base ? on vide le bilan (masqué chez les potes). */
        if (d && d.error) await sb.from('bilans').upsert({ user_id: _sbUser.id, pseudo: _sbProfil ? _sbProfil.pseudo : '', bankroll: 0, benefice: 0, win_rate: 0, nb_paris: 0, roi: 0, courbe: [], updated_at: new Date().toISOString() });
      } else await publishBilan(true);
    } catch (e) {}
  }
  renderSocialConnected();
}
window.g45SocPartager = g45SocPartager;
/* Premier passage : un compte qui avait déjà un bilan en ligne l'avait choisi. */
async function _g45SocInitPartage() {
  if (_g45SocPartage() || !_sbUser) return;
  var mode = 'non';
  try {
    var r = await sbClient().from('bilans').select('user_id,nb_paris').eq('user_id', _sbUser.id).maybeSingle();
    if (r && r.data && r.data.nb_paris > 0) mode = 'tout';
  } catch (e) {}
  try { localStorage.setItem(_G45_SOC_PARTAGE, mode); } catch (e) {}
}
/* Boucle automatique (publication + rafraîchissement de l'onglet ouvert). */
var _g45SocSessionVue = 0, _g45SocFeedVu = 0;
async function _g45SocAuto() {
  try {
    var sb = sbClient(); if (!sb || typeof state === 'undefined' || !state) return;
    if (!_sbUser && Date.now() - _g45SocSessionVue > 10 * 60000) {
      _g45SocSessionVue = Date.now();
      var s = await sb.auth.getSession();
      if (s && s.data && s.data.session) { _sbUser = s.data.session.user; await loadProfil(); }
      else if (await _g45SocSso(false)) await loadProfil();
    }
    if (!_sbUser || !_sbProfil) return;
    await _g45SocInitPartage();
    var mode = _g45SocPartage();
    if (mode === 'bilan' || mode === 'tout') {
      var sig = _g45SocSig(computeMyBilan()), der = 0, anc = '';
      try { der = parseInt(localStorage.getItem(_G45_SOC_DER) || '0', 10) || 0; anc = localStorage.getItem(_G45_SOC_SIG) || ''; } catch (e) {}
      if (sig !== anc && Date.now() - der >= 10 * 60000) await publishBilan(true);
    }
    var ong = document.getElementById('t-social');
    if (ong && ong.offsetParent !== null && document.getElementById('social-feed') && Date.now() - _g45SocFeedVu > 2 * 60000) {
      _g45SocFeedVu = Date.now();
      loadFriendsFeed(_g45SocSuivis);
    }
  } catch (e) {}
}
if (typeof window !== 'undefined') {
  setTimeout(function () { _g45SocAuto(); setInterval(_g45SocAuto, 60000); }, 20000);
}

/* ── Affichage (Social V1, 29/09/2026 — maquette validée) ── */
/* Nombre à la française : virgule, vrai signe moins, « + » si demandé. */
function _g45SocN(v, signe) { v = parseFloat(v) || 0; return (signe && v > 0 ? '+' : '') + String(v).replace('.', ',').replace('-', '−'); }
var _g45SocSuivis = [];
function _g45SocIlYa(iso) {
  var t = Date.parse(iso || ''); if (!t) return { txt: 'jamais', frais: false };
  var s = Math.max(0, (Date.now() - t) / 1000);
  var txt = s < 90 ? 'à l\'instant' : s < 3600 ? 'il y a ' + Math.round(s / 60) + ' min' : s < 86400 ? 'il y a ' + Math.round(s / 3600) + ' h' : 'il y a ' + Math.round(s / 86400) + ' j';
  return { txt: txt, frais: s < 86400 };
}
function _g45SocPastilles(courbe) {
  var d = _g45SocDerniers(courbe, 5);
  if (!d.length) return '';
  return '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:8px;"><span style="font-size:13px;color:#c9d3ee;margin-right:2px;">5 derniers :</span>'
    + d.map(function (r) { var c = r === 'V' ? '#3ddf78' : (r === 'D' ? '#ff6b6b' : '#c9d3ee'); return '<span style="display:inline-flex;width:26px;height:26px;border-radius:6px;align-items:center;justify-content:center;font-weight:900;font-size:13px;color:#0b101d;background:' + c + ';">' + r + '</span>'; }).join('')
    + '</div>';
}
function _statBox(label, val, color) {
  return '<div style="background:rgba(255,255,255,.05);border-radius:8px;padding:8px 4px;text-align:center;">'
    + '<div style="font-size:12px;color:#c9d3ee;font-weight:700;">' + label + '</div>'
    + '<div style="font-size:17px;font-weight:800;color:' + color + ';margin-top:2px;">' + val + '</div></div>';
}
function _g45SocCourbe(id, courbe) {
  setTimeout(function () {
    var ctx = document.getElementById(id);
    if (!ctx || typeof Chart === 'undefined' || !courbe || courbe.length < 2) return;
    var last = courbe[courbe.length - 1], col = last >= 0 ? '#1ed760' : '#ff4545';
    var grad = ctx.getContext('2d').createLinearGradient(0, 0, 0, 110);
    grad.addColorStop(0, last >= 0 ? 'rgba(30,215,96,.25)' : 'rgba(255,69,69,.25)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    new Chart(ctx, {
      type: 'line',
      data: { labels: courbe.map(function (_, i) { return i + 1; }), datasets: [{ data: courbe, borderColor: col, backgroundColor: grad, borderWidth: 2, fill: true, tension: .35, pointRadius: 0, pointHoverRadius: 4 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (i) { return (i.raw >= 0 ? '+' : '') + i.raw + '€'; } } } },
        scales: { x: { display: false }, y: { display: true, ticks: { color: '#c9d3ee', font: { size: 11 }, callback: function (v) { return v + '€'; } }, grid: { color: 'rgba(255,255,255,.05)' } } } }
    });
  }, 50);
}
var _G45_SOC_CARTE = 'background:rgba(20,27,46,.94);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:14px;margin-bottom:12px;';
async function renderSocialConnected() {
  var el = document.getElementById('t-social');
  var sb = sbClient();
  await _g45SocInitPartage();
  var bilan = computeMyBilan(), mode = _g45SocPartage() || 'non';
  var r = await sb.from('abonnements').select('suivi_id').eq('follower_id', _sbUser.id);
  _g45SocSuivis = ((r && r.data) || []).map(function (f) { return f.suivi_id; });
  var der = 0; try { der = parseInt(localStorage.getItem(_G45_SOC_DER) || '0', 10) || 0; } catch (e) {}
  var etat = mode === 'non' ? '<span style="font-size:13px;color:#c9d3ee;font-weight:700;">🔒 Non partagé</span>'
    : '<span style="font-size:13px;color:#3ddf78;font-weight:700;">🟢 Publié automatiquement' + (der ? ' · ' + _g45SocIlYa(new Date(der).toISOString()).txt : '') + '</span>';
  var h = '<div style="max-width:1180px;margin:0 auto;padding:14px;">';   /* 20270101g : toute la largeur (capture d\'Antoine : « peut prendre l\'espace vide ») */
  h += '<div style="' + _G45_SOC_CARTE + '">'
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">'
    + '<div><div style="font-size:17px;font-weight:800;color:#fff;">👤 ' + _g45SocEsc(_sbProfil ? _sbProfil.pseudo : '?') + '</div>'
    + '<div style="font-size:12px;color:#c9d3ee;">' + _g45SocSuivis.length + ' pote(s) suivi(s)</div></div>' + etat + '</div>'
    + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px;">'
    + _statBox('Bénéfice', _g45SocN(bilan.benefice, 1) + ' €', bilan.benefice >= 0 ? '#3ddf78' : '#ff6b6b')
    + _statBox('ROI', _g45SocN(bilan.roi) + ' %', bilan.roi >= 0 ? '#3ddf78' : '#ff6b6b')
    + _statBox('Réussite', Math.round(bilan.win_rate) + ' %', '#fff') + _statBox('Paris', bilan.nb_paris, '#fff') + '</div>'
    + _g45SocPastilles(bilan.courbe)
    + (bilan.courbe.length > 1 ? '<div style="height:120px;position:relative;margin-top:10px;"><canvas id="curve-me"></canvas></div>' : '');
  /* Choix du partage (RGPD : rien n'est publié sans accord). */
  var bt = function (k, lib) {
    var on = mode === k;
    return '<button onclick="g45SocPartager(\'' + k + '\')" style="flex:1;min-width:0;padding:9px 6px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:' + (on ? 900 : 700) + ';border:1px solid ' + (on ? '#4d84ff' : 'rgba(255,255,255,.18)') + ';background:' + (on ? '#1b2a52' : 'rgba(11,16,29,.85)') + ';color:' + (on ? '#fff' : '#c9d3ee') + ';">' + lib + '</button>';
  };
  h += '<div style="font-size:13px;font-weight:800;color:#c9d3ee;margin:12px 0 6px;">Ce que tes potes voient</div>'
    + '<div style="display:flex;gap:6px;">' + bt('non', '🔒 Rien') + bt('bilan', '📊 Bilan') + bt('tout', '📊 Bilan + paris') + '</div>'
    + '<div style="font-size:12px;color:#c9d3ee;margin-top:6px;line-height:1.45;">' + (mode === 'non' ? 'Rien n\'est envoyé. Tes potes ne voient pas ton bilan.' : mode === 'bilan' ? 'Tes chiffres et ta courbe sont publiés tout seuls, pas le détail de tes paris.' : 'Tes chiffres, ta courbe et tes 100 derniers paris réglés sont publiés tout seuls.') + '</div>'
    + (mode !== 'non' ? '<button id="btn-publish" onclick="publishBilan()" style="width:100%;margin-top:8px;padding:9px;border-radius:8px;border:1px solid rgba(77,132,255,.5);background:rgba(77,132,255,.12);color:#9fc3ff;font-size:13px;font-weight:800;cursor:pointer;">🔄 Publier maintenant</button>' : '')
    + '<div style="display:flex;justify-content:flex-end;margin-top:8px;"><button onclick="socialLogout()" style="padding:6px 12px;border-radius:6px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#c9d3ee;font-size:12px;cursor:pointer;">Déconnexion</button></div>'
    + '</div>';
  h += '<div style="' + _G45_SOC_CARTE + '"><div style="font-size:13px;font-weight:800;letter-spacing:.6px;color:#c9d3ee;margin-bottom:8px;">➕ AJOUTER UN POTE</div>'
    + '<div style="display:flex;gap:8px;"><input id="social-search" type="text" placeholder="Pseudo du pote" style="flex:1;min-width:0;padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);color:#fff;font-size:14px;">'
    + '<button onclick="searchAndFollow()" style="padding:10px 16px;border-radius:8px;border:none;background:#1ed760;color:#000;font-size:14px;font-weight:800;cursor:pointer;">Suivre</button></div>'
    + '<div id="social-search-msg" style="margin-top:8px;font-size:13px;min-height:14px;"></div></div>';
  h += '<div id="social-cls"></div><div id="social-feed"><div style="text-align:center;padding:20px;color:#c9d3ee;font-size:13px;">⏳ Chargement des potes…</div></div>'
    /* Formule officielle de prévention (29/09/2026, validée par Antoine), sans logo de l'État. */
    + '<div style="font-size:13px;font-weight:700;color:#fff;text-align:center;margin:12px 0 4px;padding:10px 12px;line-height:1.5;background:rgba(11,16,29,.9);border:1px solid rgba(255,255,255,.12);border-radius:10px;">🔞 Les jeux d\'argent et de hasard peuvent être dangereux : pertes d\'argent, conflits familiaux, addiction… Retrouvez nos conseils sur joueurs-info-service.fr (09 74 75 13 13 – appel non surtaxé).</div>';
  h += '</div>';
  el.innerHTML = h;
  _g45SocCourbe('curve-me', bilan.courbe);
  _g45SocFeedVu = Date.now();
  loadFriendsFeed(_g45SocSuivis);
}
async function loadFriendsFeed(suiviIds) {
  var feed = document.getElementById('social-feed'), cls = document.getElementById('social-cls');
  if (!feed) return;
  suiviIds = suiviIds || [];
  var sb = sbClient(), moi = computeMyBilan(), mode = _g45SocPartage();
  var bilans = [];
  if (suiviIds.length) { var r = await sb.from('bilans').select('*').in('user_id', suiviIds).order('updated_at', { ascending: false }); bilans = ((r && r.data) || []).filter(function (b) { return b.nb_paris > 0; }); }
  /* Classement 30 jours : paris partagés des potes + mes propres paris (calcul local). */
  var lignes = [];
  if (mode === 'bilan' || mode === 'tout') lignes.push({ nom: (_sbProfil ? _sbProfil.pseudo : 'Moi') + ' (toi)', moi: true, n: moi.j30.n, b: moi.j30.b, roi: moi.j30.roi });
  if (bilans.length) {
    try {
      var depuis = new Date(Date.now() - 30 * 86400000).toISOString();
      var rp = await sb.from('paris').select('user_id,statut,mise,cote,type,created_at').in('user_id', bilans.map(function (b) { return b.user_id; })).gte('created_at', depuis);
      var par = {};
      ((rp && rp.data) || []).forEach(function (p) {
        var A = par[p.user_id] = par[p.user_id] || { n: 0, b: 0, m: 0 }, m = parseFloat(p.mise) || 0, c = parseFloat(p.cote) || 0, fb = /freebet/i.test(p.type || '');
        A.n++; A.b += p.statut === 'gagne' ? (fb ? m * (c - 1) : m * c - m) : (fb ? 0 : -m); if (!fb) A.m += m;
      });
      bilans.forEach(function (b) { var A = par[b.user_id]; if (A) lignes.push({ nom: b.pseudo, n: A.n, b: parseFloat(A.b.toFixed(2)), roi: A.m ? parseFloat((A.b / A.m * 100).toFixed(1)) : 0 }); });
    } catch (e) {}
  }
  if (cls) {
    var classes = lignes.filter(function (l) { return l.n >= _G45_SOC_MIN_CLS; }).sort(function (a, b) { return b.b - a.b; });
    var hors = lignes.filter(function (l) { return l.n < _G45_SOC_MIN_CLS; });
    var hc = '';
    if (lignes.length) {
      hc = '<div style="' + _G45_SOC_CARTE + '"><div style="font-size:13px;font-weight:800;letter-spacing:.6px;color:#c9d3ee;margin-bottom:6px;">🏆 CLASSEMENT DES POTES · 30 DERNIERS JOURS</div>'
        + '<div style="display:grid;grid-template-columns:30px minmax(0,1fr) 72px 76px;gap:6px;padding:4px 6px;font-size:12px;color:#c9d3ee;font-weight:700;"><span>#</span><span>Pseudo</span><span style="text-align:right;">Bénéf</span><span style="text-align:right;">ROI</span></div>';
      classes.forEach(function (l, i) {
        var med = ['🥇', '🥈', '🥉'][i] || String(i + 1), cb = l.b >= 0 ? '#3ddf78' : '#ff6b6b';
        hc += '<div style="display:grid;grid-template-columns:30px minmax(0,1fr) 72px 76px;gap:6px;padding:8px 6px;border-top:1px solid rgba(255,255,255,.08);align-items:center;font-size:14px;' + (l.moi ? 'background:rgba(77,132,255,.14);border-radius:6px;' : '') + '">'
          + '<span style="font-weight:800;">' + med + '</span><b style="color:#fff;overflow-wrap:anywhere;">' + _g45SocEsc(l.nom) + ' <span style="font-size:12px;color:#c9d3ee;font-weight:600;">· ' + l.n + ' paris</span></b>'
          + '<span style="text-align:right;font-weight:800;color:' + cb + ';">' + _g45SocN(l.b, 1) + ' €</span><span style="text-align:right;font-weight:800;color:' + (l.roi >= 0 ? '#3ddf78' : '#ff6b6b') + ';">' + _g45SocN(l.roi, 1) + ' %</span></div>';
      });
      if (!classes.length) hc += '<div style="font-size:13px;color:#c9d3ee;padding:6px;">Personne n\'a encore ' + _G45_SOC_MIN_CLS + ' paris sur 30 jours.</div>';
      if (hors.length) hc += '<div style="font-size:12px;color:#c9d3ee;margin-top:6px;">Pas encore classé(s) (moins de ' + _G45_SOC_MIN_CLS + ' paris) : ' + hors.map(function (l) { return _g45SocEsc(l.nom) + ' (' + l.n + ')'; }).join(', ') + '</div>';
      hc += '</div>';
    }
    cls.innerHTML = hc;
  }
  if (!suiviIds.length) { feed.innerHTML = '<div style="text-align:center;padding:20px;color:#c9d3ee;font-size:13px;">Tu ne suis personne pour l\'instant.<br>Ajoute le pseudo d\'un pote ci-dessus 👆</div>'; return; }
  if (!bilans.length) { feed.innerHTML = '<div style="text-align:center;padding:20px;color:#c9d3ee;font-size:13px;">Tes potes n\'ont pas encore partagé de bilan.</div>'; return; }
  var html = '<div style="font-size:13px;font-weight:800;letter-spacing:.6px;color:#c9d3ee;margin:4px 0 8px;">👥 MES POTES</div>';
  bilans.forEach(function (b) {
    var q = _g45SocIlYa(b.updated_at), cb = b.benefice >= 0 ? '#3ddf78' : '#ff6b6b';
    html += '<div style="' + _G45_SOC_CARTE + '">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;"><div style="font-size:16px;font-weight:800;color:#fff;">👤 ' + _g45SocEsc(b.pseudo) + '</div>'
      + '<span style="font-size:13px;font-weight:700;color:' + (q.frais ? '#3ddf78' : '#ffd166') + ';">' + (q.frais ? '🟢' : '🟠') + ' à jour ' + q.txt + '</span></div>'
      + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:10px;">'
      + _statBox('Bénéf', _g45SocN(b.benefice, 1) + ' €', cb) + _statBox('ROI', _g45SocN(b.roi) + ' %', b.roi >= 0 ? '#3ddf78' : '#ff6b6b')
      + _statBox('Réussite', Math.round(b.win_rate) + ' %', '#fff') + _statBox('Paris', b.nb_paris, '#fff') + '</div>'
      + _g45SocPastilles(b.courbe)
      + (b.courbe && b.courbe.length > 1 ? '<div style="height:110px;position:relative;margin-top:10px;"><canvas id="curve-' + b.user_id + '"></canvas></div>' : '')
      + '<div style="display:flex;gap:6px;margin-top:10px;">'
      + '<button onclick="g45SocPote(\'' + b.user_id + '\')" style="flex:1;padding:9px;border-radius:8px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.05);color:#fff;font-size:13px;font-weight:700;cursor:pointer;">📊 Voir son bilan</button>'
      + '<button onclick="unfollow(\'' + b.user_id + '\')" style="padding:9px 12px;border-radius:8px;border:1px solid rgba(255,107,107,.35);background:rgba(255,69,69,.08);color:#ff9a9a;font-size:13px;cursor:pointer;">Ne plus suivre</button></div>'
      + '<div id="bets-' + b.user_id + '" style="margin-top:8px;"></div></div>';
  });
  feed.innerHTML = html;
  bilans.forEach(function (b) { _g45SocCourbe('curve-' + b.user_id, b.courbe); });
}
async function viewFriendBets(userId) {
  var container = document.getElementById('bets-' + userId);
  if (!container) return;
  if (container.innerHTML.trim()) { container.innerHTML = ''; return; }
  container.innerHTML = '<div style="text-align:center;padding:10px;color:#c9d3ee;font-size:13px;">⏳…</div>';
  var r = await sbClient().from('paris').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(30);
  var bets = (r && r.data) || [];
  container.innerHTML = bets.length ? bets.map(_renderBetTicket).join('') : '<div style="text-align:center;padding:10px;color:#c9d3ee;font-size:13px;">Ton pote partage son bilan, pas le détail de ses paris.</div>';
}
function _renderBetTicket(p) {
  var win = p.statut === 'gagne', mise = parseFloat(p.mise) || 0, cote = parseFloat(p.cote) || 0, fb = /freebet/i.test(p.type || '');
  var profit = win ? (fb ? mise * (cote - 1) : mise * cote - mise) : (fb ? 0 : -mise);
  var dateStr = '';
  try { var d = new Date(p.created_at), mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']; dateStr = d.getDate() + ' ' + mois[d.getMonth()] + ' ' + d.getFullYear(); } catch (e) {}
  var mauvais = function (x) { return !x || x === '-' || /^(simple|pari|pari simple|sans)$/i.test(String(x).trim()); };
  var titre = !mauvais(p.match) ? p.match : (!mauvais(p.pronostic) ? p.pronostic : (p.competition || 'Pari'));
  var marche = String(p.pronostic || '').trim();
  if (mauvais(marche) || marche === titre || /^(simple|combin[ée]|cockpit)$/i.test(marche)) marche = '';
  var book = p.bookmaker ? (p.bookmaker.charAt(0).toUpperCase() + p.bookmaker.slice(1)) : '';
  var col = win ? '#3ddf78' : '#ff6b6b';
  return '<div style="border-left:4px solid ' + col + ';background:rgba(255,255,255,.04);border-radius:8px;padding:9px 10px;margin-top:8px;">'
    + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;"><span style="font-size:15px;font-weight:800;color:#fff;overflow-wrap:anywhere;">' + _g45SocEsc(titre) + (marche ? ' — ' + _g45SocEsc(marche) : '') + '</span>'
    + '<b style="color:#9fc3ff;font-size:15px;white-space:nowrap;">@' + cote.toFixed(2).replace('.', ',') + '</b></div>'
    + '<div style="font-size:13px;color:#c9d3ee;margin-top:3px;">' + [(win ? '✅ Gagné ' : '❌ Perdu ') + (profit >= 0 ? '+' : '−') + Math.abs(profit).toFixed(2).replace('.', ',') + ' €', 'mise ' + mise.toFixed(2).replace('.', ',') + ' €' + (fb ? ' (freebet)' : ''), book, p.competition && p.competition !== titre ? _g45SocEsc(p.competition) : '', dateStr].filter(Boolean).join(' · ') + '</div></div>';
}

/* ── Recherche et suivi ── */
async function searchAndFollow() {
  var sb = sbClient();
  var pseudo = document.getElementById('social-search').value.trim();
  var msg = document.getElementById('social-search-msg');
  if(!pseudo) return;
  if(_sbProfil && pseudo === _sbProfil.pseudo) { msg.style.color='var(--r)'; msg.innerText='Tu ne peux pas te suivre toi-même 😄'; return; }

  var { data: prof } = await sb.from('profils').select('id,pseudo').eq('pseudo', pseudo).maybeSingle();
  if(!prof) { msg.style.color='var(--r)'; msg.innerText='Aucun pote avec ce pseudo'; return; }

  var { error } = await sb.from('abonnements').insert({ follower_id: _sbUser.id, suivi_id: prof.id });
  if(error) {
    if(error.code === '23505') { msg.style.color='var(--gold)'; msg.innerText='Tu suis déjà '+pseudo; }
    else { msg.style.color='var(--r)'; msg.innerText=error.message; }
    return;
  }
  msg.style.color='var(--g)'; msg.innerText='✅ Tu suis maintenant '+pseudo;
  setTimeout(function(){ renderSocialConnected(); }, 800);
}

async function unfollow(suiviId) {
  var sb = sbClient();
  await sb.from('abonnements').delete().eq('follower_id', _sbUser.id).eq('suivi_id', suiviId);
  renderSocialConnected();
}


/* ═══ 20270101g — 👤 PAGE D'UN POTE « COMME MON BILAN » (Antoine 01/01, captures Social + maquette maq_social « oui comme sur la maquette ») :
   « Voir son bilan » ouvre une page pleine largeur : en-tête (← Social, pseudo, publié il y a…, Ne plus suivre), onglets 📊 Son bilan /
   🕒 Ses paris. Son bilan = Performance (mêmes cases bilibox que le Bilan), Évolution des gains 1S / 1M / 1A / Tout (calculée sur ses paris
   datés ; sinon sa courbe publiée), Bénéfice / Réussite par sport, Séries & Streaks. Ses paris = MÊMES cartes que « Paris filtrés »
   (_g45BetRowMini d'app.js, clic retiré : ce ne sont pas mes paris), regroupées par jour. Tous ses paris sont lus (par pages de 1000), la
   publication n'a plus de limite de 100. ═══ */
var _g45SocPoteCh = [], _g45SocPoteD = null;   /* window._g45SocPoteD lu par le logo du championnat (app.js 20270101i) */
function _g45SocPoteVersPari(p, i) {
  var d = new Date(p.created_at), ok = !isNaN(d.getTime()), z = function (n) { return (n < 10 ? '0' : '') + n; };
  var t = String(p.type || ''), fb = /freebet/i.test(t);
  return { id: 'pote_' + i, n: p.match || p.pronostic || 'Pari', type: String(p.pronostic || '').trim() || t.replace(/^Freebet · /, ''), cote: parseFloat(p.cote) || 0, m: parseFloat(p.mise) || 0,
    win: p.statut === 'gagne', sport: p.sport || '', b: p.bookmaker || '', comp: p.competition || '', isFreebet: fb, isCombi: /combin/i.test(t), bk: p.bk || '', ty: t.replace(/^Freebet · /, ''),
    date: ok ? d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) : '', heure: ok ? z(d.getHours()) + ':' + z(d.getMinutes()) : '', _t: ok ? d.getTime() : 0 };
}
function _g45SocPoteGain(h) { var m = h.m, c = h.cote; return h.win ? (h.isFreebet ? m * (c - 1) : m * c - m) : (h.isFreebet ? 0 : -m); }
async function g45SocPote(userId) {
  var el = document.getElementById('t-social'); if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:40px;color:#fff;font-size:15px;">⏳ Chargement de son bilan…</div>';
  var sb = sbClient(), b = null, P = [];
  try { var r = await sb.from('bilans').select('*').eq('user_id', userId).maybeSingle(); b = r && r.data; } catch (e) {}
  try {
    for (var de = 0; de < 20000; de += 1000) {
      var q = await sb.from('paris').select('*').eq('user_id', userId).order('created_at', { ascending: false }).range(de, de + 999);
      var L = (q && q.data) || []; P = P.concat(L); if (L.length < 1000) break;
    }
  } catch (e) {}
  window._g45SocPoteD = _g45SocPoteD = { id: userId, b: b || { pseudo: '?' }, paris: P.map(_g45SocPoteVersPari), onglet: 'bilan', per: 'tout' };
  _g45SocPoteDessiner();
}
function g45SocPoteOnglet(o) { if (_g45SocPoteD) { _g45SocPoteD.onglet = o; _g45SocPoteDessiner(); } }
function g45SocPotePer(p) { if (_g45SocPoteD) { _g45SocPoteD.per = p; _g45SocPoteDessiner(); } }
function _g45SocPoteDessiner() {
  var D = _g45SocPoteD, el = document.getElementById('t-social'); if (!D || !el) return;
  _g45SocPoteCh.forEach(function (c) { try { c.destroy(); } catch (e) {} }); _g45SocPoteCh = [];
  var b = D.b, A = _g45SocPoteFiltre(D), q = b.updated_at ? _g45SocIlYa(b.updated_at) : { frais: 0, txt: '' };
  var onglet = function (k, lib) { return '<button class="gtab' + (D.onglet === k ? ' on' : '') + '" onclick="g45SocPoteOnglet(\'' + k + '\')" style="font-size:15px;padding:11px;">' + lib + '</button>'; };
  var h = '<div style="max-width:1180px;margin:0 auto;padding:14px;">'
    + '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:rgba(11,16,26,.86);border:1px solid rgba(77,132,255,.45);border-radius:14px;padding:14px 16px;margin-bottom:12px;">'
    + '<button onclick="renderSocialConnected()" style="background:#1c2540;color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:10px;padding:10px 15px;font-size:15px;font-weight:800;cursor:pointer;">← Social</button>'
    + '<div style="flex:1;min-width:160px;"><div style="font-size:24px;font-weight:900;color:#fff;">👤 ' + _g45SocEsc(b.pseudo) + '</div>'
    + '<div style="font-size:14px;color:#fff;">' + (q.txt ? (q.frais ? '🟢' : '🟠') + ' Publié ' + q.txt : '') + (b.bankroll ? ' · capital ' + _g45SocN(parseFloat(b.bankroll).toFixed(2)) + ' €' : '') + _g45SocPoteSolde(D) + '</div></div>'
    + (D.lien && _g45SocSuivis.indexOf(D.id) < 0 ? '' : '<button onclick="if(confirm(\'Ne plus suivre ce pote ?\'))unfollow(\'' + D.id + '\')" style="background:rgba(255,80,80,.18);color:#fff;border:1px solid rgba(255,107,107,.6);border-radius:10px;padding:10px 14px;font-size:14px;font-weight:700;cursor:pointer;">Ne plus suivre</button>') + '</div>'   /* 20270101s : caché pour un pote ouvert par lien et pas encore suivi */
    + '<div class="gtabs" style="margin-bottom:12px;">' + onglet('bilan', '📊 Son bilan') + onglet('paris', '🕒 Ses paris (' + A.length + ')') + '</div>' + _g45SocPoteBande(D);
  if (D.onglet === 'paris') h += '<div style="background:rgba(11,16,26,.9);border:1px solid rgba(77,132,255,.32);border-radius:12px;padding:6px 10px 10px;">' + _g45SocPoteParis(A) + '</div>';
  else h += _g45SocPoteBilan(D, b, A);
  h += '</div>';
  el.innerHTML = h;
  if (D.onglet !== 'paris') _g45SocPoteGraphes(D, b, A);
  try { window.scrollTo(0, 0); } catch (e) {}
}
function _g45SocPoteParis(A) {
  if (!A.length) return '<div style="text-align:center;padding:20px;color:#fff;font-size:14px;">Ton pote partage son bilan, pas le détail de ses paris.</div>';
  var jours = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'], par = {}, ordre = [];
  A.slice().sort(function (x, y) { return y._t - x._t; }).forEach(function (h) { var k = h.date || 'Inconnu'; if (!par[k]) { par[k] = []; ordre.push(k); } par[k].push(h); });
  var carte = function (h) { var c = ''; try { c = _g45BetRowMini(h); } catch (e) { c = ''; } return c.replace(/ onclick="[^"]*"/, ' data-pote="1"'); };   /* 20270101i : data-aid gardé (logo du championnat), clic retiré */
  return ordre.map(function (k) {
    var L = par[k], t = L.reduce(function (s, h) { return s + _g45SocPoteGain(h); }, 0), lab = k;
    var dp = k.split('-'); if (dp.length === 3) { var dt = new Date(+dp[0], +dp[1] - 1, +dp[2]); lab = jours[dt.getDay()] + ' ' + (+dp[2]) + '/' + dp[1] + '/' + dp[0]; }
    return '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(11,16,26,.8);border-radius:8px;padding:8px 12px;margin:12px 0 5px;font-size:14px;font-weight:800;">'
      + '<span style="color:#fff;">' + lab + '</span><span style="color:' + (t >= 0 ? '#1ed760' : '#ff4545') + ';">' + (t >= 0 ? '+' : '') + t.toFixed(2) + ' €</span></div>' + L.map(carte).join('');
  }).join('');
}
function _g45SocPoteBilan(D, b, A) {
  var n = A.length, ben, wr, roi;
  if (n) { var g = A.reduce(function (s, h) { return s + _g45SocPoteGain(h); }, 0), mi = A.reduce(function (s, h) { return s + (h.isFreebet ? 0 : h.m); }, 0);
    ben = g; wr = A.filter(function (h) { return h.win; }).length / n * 100; roi = mi ? g / mi * 100 : 0; }
  else { ben = parseFloat(b.benefice) || 0; wr = parseFloat(b.win_rate) || 0; roi = parseFloat(b.roi) || 0; n = b.nb_paris || 0; }
  var box = function (l, v, c) { return '<div class="bilibox"><div class="bilibox-l" style="font-size:13px;">' + l + '</div><div class="bilibox-v" style="font-size:24px;color:' + c + ';">' + v + '</div></div>'; };
  var per = function (k, l) { return '<button onclick="g45SocPotePer(\'' + k + '\')" class="gtab' + (D.per === k ? ' on' : '') + '" style="font-size:14px;">' + l + '</button>'; };
  var sec = function (t) { return '<div class="sec">' + t + '</div>'; };
  var h = sec('Performance') + '<div class="bili2">' + box('Bénéfice', (ben >= 0 ? '+' : '') + ben.toFixed(2) + ' €', ben >= 0 ? 'var(--g)' : 'var(--r)') + box('Réussite', Math.round(wr) + ' %', '#fff')
    + box('ROI', (roi >= 0 ? '+' : '') + roi.toFixed(1) + ' %', roi >= 0 ? 'var(--g)' : 'var(--r)') + box('Paris', n, '#fff') + '</div>'
    + sec('Évolution des gains') + (A.length ? '<div class="gtabs" style="margin-bottom:8px;">' + per('1s', '1S') + per('1m', '1M') + per('1a', '1A') + per('tout', 'Tout') + '</div>' : '')
    + '<div class="gchart"><div class="gchart-area" style="height:260px;position:relative;"><canvas id="pote-courbe"></canvas></div></div>';
  if (A.length) {
    h += sec('Bénéfice par sport') + '<div class="gchart"><div class="gchart-area" style="height:240px;position:relative;"><canvas id="pote-sp-ben"></canvas></div></div>'
      + sec('Réussite par sport') + '<div class="gchart"><div class="gchart-area" style="height:240px;position:relative;"><canvas id="pote-sp-wr"></canvas></div></div>';
    /* 20270101r (capture Antoine : « il manque beaucoup de graphisme » → proposition des 5 graphiques de son propre Bilan calculables avec ce
       que le pote publie → « OUI ») : 📅 par mois, 🏦 par bookmaker, 🕸️ radar / 🍩 répartition / 💶 bénéfice par type de pari. Profit par
       équipe impossible (les équipes ne sont pas publiées). Mêmes filtres (bankroll, période non) que le reste de la page. */
    var zone = function (id, t, hh) { return sec(t) + '<div class="gchart"><div class="gchart-area" style="height:' + (hh || 240) + 'px;position:relative;"><canvas id="' + id + '"></canvas></div></div>'; };
    h += zone('pote-mois', '📅 Bénéfice par mois') + zone('pote-book', '🏦 Par bookmaker') + zone('pote-radar', '🕸️ Radar types de paris', 300)
      + zone('pote-tdon', '🍩 Répartition par type de pari', 280) + zone('pote-tben', '💶 Bénéfice par type de pari', 300);
    var S = A.slice().sort(function (x, y) { return x._t - y._t; }), cur = 1, cw = S[S.length - 1].win, bw = 0, wl = 0, tw = 0, tl = 0;
    for (var i = S.length - 2; i >= 0; i--) { if (S[i].win === cw) cur++; else break; }
    S.forEach(function (x) { if (x.win) { tw++; tl = 0; } else { tl++; tw = 0; } if (tw > bw) bw = tw; if (tl > wl) wl = tl; });
    var mo = new Date().toISOString().slice(0, 7), M = S.filter(function (x) { return x.date.slice(0, 7) === mo; }), mw = M.filter(function (x) { return x.win; }).length;
    h += sec('Séries & Streaks') + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' + [
      ['🔥 Série en cours', cur + '× ' + (cw ? '✅ Victoire' : '❌ Défaite'), cw ? 'var(--g)' : 'var(--r)'], ['📈 Meilleure série W', bw + '× ✅', 'var(--g)'],
      ['📉 Pire série L', wl + '× ❌', 'var(--r)'], ['📅 Ce mois', mw + 'W / ' + (M.length - mw) + 'L', '#fff']].map(function (x) {
      return '<div style="padding:12px;background:var(--s1);border-radius:var(--r6);text-align:center;"><div style="font-size:13px;color:#fff;margin-bottom:4px;">' + x[0] + '</div><div style="font-size:18px;font-weight:800;color:' + x[2] + ';">' + x[1] + '</div></div>'; }).join('') + '</div>';
  }
  return h;
}
function _g45SocPoteGraphes(D, b, A) {
  if (typeof Chart !== 'function') return;
  var blanc = { color: '#fff', font: { size: 13, weight: '700' } }, grille = { color: 'rgba(255,255,255,.08)' };
  var ca = document.getElementById('pote-courbe');
  if (ca) {
    var lab = [], val = [];
    if (A.length) {
      var S = A.slice().sort(function (x, y) { return x._t - y._t; }), cum = 0, dep = { '1s': 7, '1m': 31, '1a': 366 }[D.per], lim = dep ? Date.now() - dep * 864e5 : 0;
      S.forEach(function (x) { cum += _g45SocPoteGain(x); if (x._t >= lim) { lab.push(x.date ? x.date.slice(8, 10) + '/' + x.date.slice(5, 7) : ''); val.push(+cum.toFixed(2)); } });
    } else (b.courbe || []).forEach(function (v, i) { lab.push(String(i + 1)); val.push(v); });
    var fin = val.length ? val[val.length - 1] - (val[0] || 0) : 0, col = (A.length ? val[val.length - 1] : fin) >= 0 ? '#1ed760' : '#ff4545';
    var g = ca.getContext('2d').createLinearGradient(0, 0, 0, 260); g.addColorStop(0, col + '55'); g.addColorStop(1, col + '05');
    _g45SocPoteCh.push(new Chart(ca, { type: 'line', data: { labels: lab, datasets: [{ data: val, borderColor: col, backgroundColor: g, fill: true, tension: .35, pointRadius: 0, borderWidth: 2.5 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: Object.assign({ maxTicksLimit: 7 }, blanc), grid: { display: false } }, y: { ticks: Object.assign({ callback: function (v) { return v + '€'; } }, blanc), grid: grille } } } }));
  }
  var sp = {}; A.forEach(function (x) { var k = x.sport || 'Autre'; var o = sp[k] = sp[k] || { b: 0, n: 0, w: 0 }; o.b += _g45SocPoteGain(x); o.n++; if (x.win) o.w++; });
  var noms = { '⚽': 'Football', '🏀': 'Basket', '🎾': 'Tennis', '🏈': 'NFL', '⚾': 'Baseball', '🏒': 'Hockey', '🏉': 'Rugby', '🏉🇦🇺': 'NRL', '🏎': 'F1', '🥊': 'MMA', '🚴': 'Cyclisme' };
  var K = Object.keys(sp).sort(function (x, y) { return sp[y].b - sp[x].b; }), L = K.map(function (k) { return noms[k] ? k + ' ' + noms[k] : k; });
  var bar = function (id, data, cols, suf) { var c = document.getElementById(id); if (!c) return;
    _g45SocPoteCh.push(new Chart(c, { type: 'bar', data: { labels: L, datasets: [{ data: data, backgroundColor: cols, borderRadius: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (i) { return i.raw + suf; } } } },
        scales: { x: { ticks: blanc, grid: { display: false } }, y: { ticks: Object.assign({ callback: function (v) { return v + suf; } }, blanc), grid: grille } } } })); };
  bar('pote-sp-ben', K.map(function (k) { return +sp[k].b.toFixed(2); }), K.map(function (k) { return sp[k].b >= 0 ? '#1ea653' : '#c8353f'; }), ' €');
  var pal = ['#1ea653', '#b8892a', '#c8353f', '#3d6bd1', '#8446c4'];
  bar('pote-sp-wr', K.map(function (k) { return +(sp[k].w / sp[k].n * 100).toFixed(1); }), K.map(function (k, i) { return pal[i % pal.length]; }), ' %');
  /* 20270101r : les 5 graphiques en plus (voir _g45SocPoteBilan) */
  var grp = function (cle) { var o = {}; A.forEach(function (x) { var k = cle(x) || 'Autre'; var r = o[k] = o[k] || { b: 0, n: 0, w: 0 }; r.b += _g45SocPoteGain(x); r.n++; if (x.win) r.w++; }); return o; };
  var barre = function (id, o, ordre, horiz) { var c = document.getElementById(id); if (!c) return; var k = Object.keys(o);
    k.sort(ordre || function (x, y) { return o[y].b - o[x].b; });
    _g45SocPoteCh.push(new Chart(c, { type: 'bar', data: { labels: k.map(function (x) { return x.length > 28 ? x.slice(0, 27) + '…' : x; }), datasets: [{ data: k.map(function (x) { return +o[x].b.toFixed(2); }),
      backgroundColor: k.map(function (x) { return o[x].b >= 0 ? '#1ea653' : '#c8353f'; }), borderRadius: 6 }] },
      options: { indexAxis: horiz ? 'y' : 'x', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false },
        tooltip: { callbacks: { label: function (i) { var r = o[k[i.dataIndex]]; return i.raw + ' € · ' + r.n + ' pari' + (r.n > 1 ? 's' : '') + ' · ' + Math.round(r.w / r.n * 100) + ' %'; } } } },
        scales: { x: { ticks: horiz ? Object.assign({ callback: function (v) { return v + ' €'; } }, blanc) : blanc, grid: horiz ? grille : { display: false } },
          y: { ticks: horiz ? blanc : Object.assign({ callback: function (v) { return v + ' €'; } }, blanc), grid: horiz ? { display: false } : grille } } } })); };
  var MO = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var om = grp(function (x) { return x.date ? x.date.slice(0, 7) : ''; }), omL = {};
  Object.keys(om).sort().forEach(function (k) { omL[/^\d{4}-\d{2}$/.test(k) ? MO[+k.slice(5) - 1] + ' ' + k.slice(2, 4) : k] = om[k]; });
  barre('pote-mois', omL, function () { return 0; });
  barre('pote-book', grp(function (x) { return x.b || 'Sans bookmaker'; }));
  /* types : même regroupement que le Bilan (_normType, cotes retirées) ; 8 types les plus joués, le reste en « Autres » */
  /* vrai type publié (colonne paris.type : Simple / Combiné / type BET45) ; pas le pronostic, qui est le libellé du pari pour un import Bet-Analytix */
  var tn = function (x) { var t = x.isCombi ? 'Combiné' : String(x.ty || x.type || ''); try { if (typeof _normType === 'function') t = _normType(t) || t; } catch (e) {} return t || 'Simple'; };
  var ot = grp(tn), tk = Object.keys(ot).sort(function (x, y) { return ot[y].n - ot[x].n; });
  if (tk.length > 8) { var au = { b: 0, n: 0, w: 0 }; tk.slice(7).forEach(function (k) { au.b += ot[k].b; au.n += ot[k].n; au.w += ot[k].w; delete ot[k]; }); ot['Autres'] = au; tk = tk.slice(0, 7).concat('Autres'); }
  if (tk.length < 2) ['pote-radar', 'pote-tdon', 'pote-tben'].forEach(function (id) { var c = document.getElementById(id); if (c) { c.parentNode.style.height = 'auto'; c.parentNode.innerHTML = '<div style="padding:18px;text-align:center;color:#fff;font-size:14px;">'
    + 'Ses paris n\'ont pas de type de pari (tous « ' + _g45SocEsc(tk[0] || 'Simple') + ' »).</div>'; } });
  var coupe = function (x) { return x.length > 22 ? x.slice(0, 21) + '…' : x; };
  var cr = document.getElementById('pote-radar');
  if (cr && tk.length >= 3) _g45SocPoteCh.push(new Chart(cr, { type: 'radar', data: { labels: tk.map(coupe), datasets: [{ label: 'Réussite', data: tk.map(function (k) { return Math.round(ot[k].w / ot[k].n * 100); }),
    borderColor: '#4f7cff', backgroundColor: 'rgba(79,124,255,.25)', pointBackgroundColor: '#fff', borderWidth: 2 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (i) { var r = ot[tk[i.dataIndex]]; return i.raw + ' % · ' + r.n + ' pari' + (r.n > 1 ? 's' : ''); } } } },
      scales: { r: { min: 0, max: 100, ticks: { display: false }, grid: { color: 'rgba(255,255,255,.15)' }, angleLines: { color: 'rgba(255,255,255,.15)' }, pointLabels: { color: '#fff', font: { size: 13, weight: '700' } } } } } }));
  else if (cr) cr.parentNode.style.height = 'auto', cr.parentNode.innerHTML = '<div style="padding:30px;text-align:center;color:#fff;font-size:14px;">Il faut au moins 3 types de paris différents.</div>';
  var cd = document.getElementById('pote-tdon'), dpal = ['#4f7cff', '#1ea653', '#f0b020', '#c8353f', '#8446c4', '#19b3c4', '#e0609a', '#8a94b0'];
  if (cd) _g45SocPoteCh.push(new Chart(cd, { type: 'doughnut', data: { labels: tk.map(coupe), datasets: [{ data: tk.map(function (k) { return ot[k].n; }), backgroundColor: tk.map(function (k, i) { return dpal[i % dpal.length]; }), borderColor: '#0d1322', borderWidth: 2 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '55%', plugins: { legend: { position: cd.parentNode.clientWidth < 520 ? 'bottom' : 'right', labels: { color: '#fff', font: { size: 13, weight: '700' }, boxWidth: 14 } },
      tooltip: { callbacks: { label: function (i) { return i.label + ' : ' + i.raw + ' pari' + (i.raw > 1 ? 's' : ''); } } } } } }));
  barre('pote-tben', ot, null, true);
}
window.g45SocPote = g45SocPote; window.g45SocPoteOnglet = g45SocPoteOnglet; window.g45SocPotePer = g45SocPotePer;

/* ═══ 20270101j — 🧩 BANKROLLS D'UN POTE (Antoine : « pour Jp et ses 2 bk, ça se passe comment pour un ami qui veut le voir par bk » ; maquette
   maq_bkpote → « oui ») : le pote publie ses bankrolls (bilans.bks [{id, n, d}]) et la bankroll de chaque pari (paris.bk). Sur sa page, bande
   « 💰 Bankroll : Toutes · 🎾 Tennis · ⚽ Multisport (· 🎯 Reste si des paris n'en ont pas) » ; bilan, courbe, stats et « Ses paris » suivent ;
   solde de la bankroll choisie à côté du capital (départ + gains de ses paris réglés publiés). Pas de bankrolls → pas de bande. ═══ */
var _g45SocBkCol = null;
function _g45SocErrCol(e) { var t = String((e && (e.message || e.details || e.hint)) || '') + ' ' + String((e && e.code) || ''); return /bks?\b|column|colonne|schema cache|PGRST204|42703/i.test(t); }
function _g45SocBks() {
  try { if (typeof state === 'undefined' || !state || !state.bkOn || !Array.isArray(state.bks) || !state.bks.length) return null;
    return state.bks.map(function (k) { return { id: String(k.id), n: String(k.n || ''), d: parseFloat(k.d) || 0 }; }); } catch (e) { return null; }
}
function _g45SocBksTxt() { var k = _g45SocBks(); return k ? k.map(function (x) { return x.id + x.n + x.d; }).join(',') : ''; }
function _g45SocPoteBksDe(D) { var k = D && D.b && D.b.bks; if (typeof k === 'string') { try { k = JSON.parse(k); } catch (e) { k = null; } } return Array.isArray(k) && k.length ? k : null; }
function _g45SocPoteFiltre(D) {
  var K = _g45SocPoteBksDe(D), v = D.bk || ''; if (!K || !v) return D.paris;
  var ids = K.map(function (x) { return String(x.id); });
  return D.paris.filter(function (h) { return v === 'reste' ? !(h.bk && ids.indexOf(String(h.bk)) >= 0) : String(h.bk || '') === v; });
}
function g45SocPoteBk(v) { if (_g45SocPoteD) { _g45SocPoteD.bk = v; _g45SocPoteDessiner(); } }
function _g45SocPoteBande(D) {
  var K = _g45SocPoteBksDe(D); if (!K) return '';
  var ids = K.map(function (x) { return String(x.id); }), v = D.bk || '';
  var nb = function (f) { return D.paris.filter(f).length; };
  var nReste = nb(function (h) { return !(h.bk && ids.indexOf(String(h.bk)) >= 0); });
  var chip = function (k, t) { var on = v === k;
    return '<button onclick="g45SocPoteBk(\'' + k + '\')" style="padding:11px 16px;border-radius:12px;font-size:15px;font-weight:800;color:#fff;cursor:pointer;border:2px solid ' + (on ? '#f5c542' : 'rgba(77,132,255,.5)') + ';background:' + (on ? 'rgba(245,197,66,.18)' : 'rgba(11,16,26,.85)') + ';">' + t + '</button>'; };
  var ic = function (n) { return /tennis/i.test(n) ? '🎾 ' : /multi|foot/i.test(n) ? '⚽ ' : '💰 '; };
  var h = '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(11,16,26,.88);border:1px solid rgba(77,132,255,.4);border-radius:12px;padding:12px 14px;margin-bottom:12px;">'
    + '<span style="font-size:16px;font-weight:800;color:#fff;margin-right:4px;">💰 Bankroll :</span>' + chip('', 'Toutes · ' + D.paris.length + ' paris');
  K.forEach(function (k) { h += chip(String(k.id).replace(/[^\w-]/g, ''), ic(k.n) + _g45SocEsc(k.n) + ' · ' + nb(function (x) { return String(x.bk || '') === String(k.id); }) + ' paris · départ ' + _g45SocN((+k.d || 0).toFixed(0)) + ' €'); });
  if (nReste) h += chip('reste', '🎯 Reste · ' + nReste + ' paris');
  return h + '</div>';
}
function _g45SocPoteSolde(D) {
  var K = _g45SocPoteBksDe(D), v = D.bk || ''; if (!K || !v || v === 'reste') return '';
  var k = K.filter(function (x) { return String(x.id) === v; })[0]; if (!k) return '';
  var s = (+k.d || 0) + _g45SocPoteFiltre(D).reduce(function (t, h) { return t + _g45SocPoteGain(h); }, 0);
  return ' · ' + (/tennis/i.test(k.n) ? '🎾 ' : '💰 ') + _g45SocEsc(k.n) + ' : <b>' + _g45SocN(s.toFixed(2)) + ' €</b>';
}
window.g45SocPoteBk = g45SocPoteBk;

/* ═══ 20270101s — 🔗 PARTAGER MA BANKROLL (Jp : « comment partager le lien de la bk ? » ; maquette maq_partage → « oui », texte « colle-le où tu
   veux » : Jp est sur Telegram) : carte de Social → « 🔗 Partager ma bankroll » (Toutes / chaque bankroll publiée) → lien
   <adresse de l'appli>?pote=<pseudo>&bk=<id>. Téléphone : menu de partage du système (navigator.share : Telegram, SMS…) ; PC : lien copié.
   Caché si le partage est « 🔒 Rien » (rien n'est publié, le lien n'ouvrirait rien). Chez l'ami : le lien est gardé (sessionStorage, la
   connexion peut passer avant), l'onglet Social s'ouvre, puis la page du pote, déjà sur la bankroll, avec un bandeau et « ➕ Suivre » (caché
   s'il le suit déjà). Le lien porte le pseudo (lisible) : si le pote change de pseudo, l'ancien lien ne trouve plus personne (message). ═══ */
(function () {
  var CLE = 'g45_pote_lien';
  try {
    var q = new URLSearchParams(location.search), p = q.get('pote');
    if (p) { sessionStorage.setItem(CLE, JSON.stringify({ p: p, bk: q.get('bk') || '' }));
      q.delete('pote'); q.delete('bk'); var rest = q.toString(); history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); }
  } catch (e) {}
  var attente = function () { try { return JSON.parse(sessionStorage.getItem(CLE) || 'null'); } catch (e) { return null; } };
  /* à l'arrivée par un lien : ouvrir Social dès que l'appli est prête */
  if (attente()) {
    var essais = 0, t = setInterval(function () {
      if (++essais > 60) { clearInterval(t); return; }
      if (document.readyState !== 'complete' || typeof showTab !== 'function' || !document.getElementById('t-social')) return;
      clearInterval(t);
      setTimeout(function () { try { showTab('t-social', document.querySelector('.ni[onclick*="t-social"]') || document.getElementById('btn-plus-menu')); loadSocialTab(); } catch (e) {} }, 1200);
    }, 500);
  }
  var choix = '';
  window.g45SocLienBk = function (v) { choix = v; var b = document.getElementById('g45-lien-bloc'); if (b) b.outerHTML = bloc(); };
  function lien() { var ps = _sbProfil ? _sbProfil.pseudo : ''; return location.origin + location.pathname + '?pote=' + encodeURIComponent(ps) + (choix ? '&bk=' + encodeURIComponent(choix) : ''); }
  function bloc(msg) {
    var K = (typeof _g45SocBks === 'function' && _g45SocBks()) || [];
    if (choix && !K.some(function (k) { return k.id === choix; })) choix = '';
    var ic = function (n) { return /tennis/i.test(n) ? '🎾 ' : '💰 '; };
    var chip = function (k, t) { var on = choix === k;
      return '<button onclick="g45SocLienBk(\'' + String(k).replace(/[^\w-]/g, '') + '\')" style="flex:1;min-width:90px;padding:10px 6px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:800;color:#fff;border:' + (on ? '2px solid #f0b020' : '1px solid rgba(255,255,255,.2)') + ';background:' + (on ? '#2a2410' : 'rgba(11,16,29,.85)') + ';">' + t + '</button>'; };
    var h = '<div id="g45-lien-bloc"><div style="font-size:14px;font-weight:800;color:#fff;margin:12px 0 6px;">🔗 ' + (K.length ? 'Partager ma bankroll' : 'Partager mon bilan') + '</div>';
    if (K.length) h += '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + chip('', 'Toutes') + K.map(function (k) { return chip(k.id, ic(k.n) + _g45SocEsc(k.n)); }).join('') + '</div>';
    h += '<button onclick="g45SocLienPartager()" style="width:100%;margin-top:10px;padding:12px;border-radius:10px;border:2px solid #4f7cff;background:#1b2a52;color:#fff;font-size:16px;font-weight:900;cursor:pointer;">🔗 Partager le lien</button>';
    if (msg) h += '<div style="margin-top:8px;padding:9px;border-radius:8px;background:rgba(30,215,96,.15);border:1px solid #1ed760;color:#fff;font-size:14px;font-weight:800;text-align:center;">' + msg + '</div>'
      + '<div style="font-size:13px;color:#fff;background:#0d1322;border-radius:6px;padding:7px;margin-top:6px;word-break:break-all;user-select:all;">' + (texteDeux() ? _g45SocEsc(texteDeux()).replace(/\n/g, '<br>') : _g45SocEsc(lien())) + '</div>';
    return h + '</div>';
  }
  /* 20270102h (Antoine : « OUI », Jp33 partage son bilan sur Telegram et SFR bloque bet45.fr) : sur BET45, le message partagé contient
     les DEUX adresses — bet45.fr et l'adresse de secours bet45.pages.dev (Cloudflare Pages, même appli, mêmes comptes). Partage en
     texte seul (sans url à part : Telegram l'ajouterait une 2e fois). Ailleurs (gones) : inchangé. */
  function texteDeux() {
    if (!/(^|\.)bet45(\.fr|(-app)?\.pages\.dev)$/i.test(location.hostname)) return '';
    var q = lien().replace(/^[^?]*/, '');
    return 'Mon bilan BET45 : https://bet45.fr/' + q + '\n📶 Chez SFR : https://bet45.pages.dev/' + q;
  }
  window.g45SocLienPartager = async function () {
    var t2 = texteDeux();
    if (t2) {
      var ok2 = '✅ Message copié (2 liens) — colle-le où tu veux', tel2 = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
      if (tel2 && navigator.share) { try { await navigator.share({ title: 'BET45', text: t2 }); ok2 = '✅ Message partagé (2 liens)'; } catch (e) { if (e && e.name === 'AbortError') return; } }
      else { try { await navigator.clipboard.writeText(t2); } catch (e) { ok2 = '👇 Copie le message ci-dessous (appui long ou Ctrl+C)'; } }
      var b2 = document.getElementById('g45-lien-bloc'); if (b2) b2.outerHTML = bloc(ok2);
      return;
    }
    var u = lien(), ok = '✅ Lien copié — colle-le où tu veux';
    var tel = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
    if (tel && navigator.share) { try { await navigator.share({ title: 'BET45', text: 'Mon bilan BET45', url: u }); ok = '✅ Lien partagé'; } catch (e) { if (e && e.name === 'AbortError') return; } }
    else { try { await navigator.clipboard.writeText(u); } catch (e) { ok = '👇 Copie le lien ci-dessous (appui long ou Ctrl+C)'; } }
    var b = document.getElementById('g45-lien-bloc'); if (b) b.outerHTML = bloc(ok);
  };
  /* bloc posé sous « Ce que tes potes voient » ; lien en attente → page du pote */
  var rc0 = renderSocialConnected;
  renderSocialConnected = window.renderSocialConnected = async function () {
    var r = await rc0.apply(this, arguments);
    try { var pub = document.getElementById('btn-publish'); if (pub && !document.getElementById('g45-lien-bloc')) pub.insertAdjacentHTML('afterend', bloc()); } catch (e) {}
    var A = attente(); if (A) { try { sessionStorage.removeItem(CLE); } catch (e) {} ouvrir(A); }
    return r;
  };
  async function ouvrir(A) {
    var sb = sbClient(), prof = null;
    try { var q = await sb.from('profils').select('id,pseudo').eq('pseudo', A.p).maybeSingle(); prof = q && q.data; } catch (e) {}
    if (!prof) { var m = document.getElementById('social-search-msg'); if (m) { m.style.color = 'var(--r)'; m.innerText = 'Lien : aucun pote « ' + A.p + ' » (pseudo changé ?)'; } return; }
    if (_sbUser && prof.id === _sbUser.id) return;
    await g45SocPote(prof.id);
    if (_g45SocPoteD && _g45SocPoteD.id === prof.id) { _g45SocPoteD.lien = 1; _g45SocPoteD.bk = String(A.bk || '').replace(/[^\w-]/g, ''); _g45SocPoteDessiner(); }
  }
  window.g45SocLienSuivre = async function () {
    var D = _g45SocPoteD; if (!D || !_sbUser) return;
    try { var r = await sbClient().from('abonnements').insert({ follower_id: _sbUser.id, suivi_id: D.id }); if (!r.error || r.error.code === '23505') _g45SocSuivis.push(D.id); } catch (e) {}
    _g45SocPoteDessiner();
  };
  /* bandeau jaune en tête de la page du pote ouverte par un lien */
  var bd0 = _g45SocPoteBande;
  _g45SocPoteBande = function (D) {
    var h = bd0.apply(this, arguments); if (!D || !D.lien) return h;
    var K = _g45SocPoteBksDe(D) || [], k = K.filter(function (x) { return String(x.id) === String(D.bk || ''); })[0];
    var tit = (k ? (/tennis/i.test(k.n) ? '🎾 ' : '💰 ') + 'Bankroll ' + _g45SocEsc(k.n) + ' de ' : '📊 Bilan de ') + _g45SocEsc(D.b.pseudo);
    var suivi = _g45SocSuivis.indexOf(D.id) >= 0;
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;background:linear-gradient(90deg,#2a2410,#1b2a52);border:2px solid #f0b020;border-radius:12px;padding:12px 14px;margin-bottom:12px;">'
      + '<span style="font-size:16px;font-weight:800;color:#fff;">' + tit + '</span>'
      + (suivi ? '<span style="font-size:14px;font-weight:800;color:#1ed760;">✅ Tu le suis</span>' : '<button onclick="g45SocLienSuivre()" style="padding:9px 14px;border-radius:10px;border:none;background:#1ea653;color:#fff;font-size:15px;font-weight:900;cursor:pointer;">➕ Suivre</button>')
      + '</div>' + h;
  };
})();
