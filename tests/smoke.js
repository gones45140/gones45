/* ═══ CONTRÔLE AVANT LIVRAISON (27/09/2026, accord d'Antoine : « 7 ok ») ═══
   À lancer AVANT chaque envoi, depuis la racine du dépôt :
     node tests/smoke.js            (gones45 : index.html)
     node tests/smoke.js chemin/vers/fenotte45 indexfenotte.html   (optionnel)
   Ouvre l'appli dans Chromium (Playwright) avec TOUT l'extérieur simulé : aucune
   requête ne sort, aucun quota consommé. Vérifie que l'appli démarre sans
   erreur JavaScript, que le mur, un pari simple, une montante, la fenêtre de
   match, Outils et quelques fonctions pures répondent. Code de sortie 1 au
   moindre échec : NE PAS LIVRER dans ce cas.
   Prérequis : Playwright installé (npm i -g playwright) et un Chromium ;
   variable CHROMIUM pour forcer son chemin (sinon /opt/pw-browsers/chromium). */
const http = require('http'), fs = require('fs'), path = require('path');
let pw;
try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }

const RACINE = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const PAGE = process.argv[3] || 'index.html';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon' };

const serveur = http.createServer((req, res) => {
  const f = path.join(RACINE, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(RACINE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

const resultats = [];
const ok = (nom, cond, detail) => { resultats.push([!!cond, nom, detail || '']); };

serveur.listen(0, async () => {
  const port = serveur.address().port;
  const navig = await pw.chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  const page = await navig.newPage({ viewport: { width: 412, height: 900 } });
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message + (process.env.G45STACK ? ' @ ' + String(e.stack).slice(0, 400) : '')));
  /* Tout l'extérieur est simulé : réponses vides et valides. */
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => {
    const u = r.request().url();
    if (/\.(png|jpe?g|svg|webp|gif)(\?|$)/i.test(u)) return r.fulfill({ status: 404, body: '' });
    /* 20261101x : file ESPN (4 en vol max) — réponse lente */
    if (/site\.api\.espn\.com\/apis\/site\/v2\/sports\/zz\/lent/.test(u)) return new Promise(ok => setTimeout(ok, 150)).then(() => r.fulfill({ status: 200, contentType: 'application/json', body: '{"events":[]}' }));
    /* 20261101u : ESPN refusé sur les DEUX adresses → miroir GitHub */
    if (/espn\.com\/apis\/(site\/)?v2\/sports\/soccer\/zz\.9\//.test(u)) return r.abort();
    if (/gones45-archives\/main\/miroir\/soccer\/zz\.9\/jours\/20261030\.json/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"leagues":[{"id":"9"}],"events":[{"id":"E1"},{"id":"E2"}]}' });
    if (/gones45-archives\/main\/miroir\/soccer\/zz\.9\/jours\/20261031\.json/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"events":[{"id":"E2"},{"id":"E3"}]}' });
    if (/gones45-archives\/main\/miroir\/soccer\/zz\.9\/resumes\/77\.json/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"header":{"id":"77"},"rosters":[{"roster":[{"athlete":{"displayName":"A"}}]}]}' });
    if (/gones45-archives\/main\/miroir\/soccer\/zz\.9\/standings\.json/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"children":[{"name":"Z"}]}' });
    if (/gones45-archives\/main\/miroir\//.test(u)) return r.fulfill({ status: 404, body: '' });
    /* 20261101s : ESPN — site.api refusé → même chemin sur site.web */
    if (/site\.api\.espn\.com\/apis\/site\/v2\/sports\/zz\/bloque/.test(u)) return r.abort();
    if (/site\.web\.api\.espn\.com\/apis\/site\/v2\/sports\/zz\/bloque/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"via":"web"}' });
    /* 20261016s : relais TheSportsDB du worker (Refus = 403 → l'appli doit appeler TheSportsDB en direct) */
    if (/host=tsdb/.test(u) && /Trop/.test(u)) return r.fulfill({ status: 429, body: 'trop' });
    if (/host=tsdb/.test(u)) return /Refus/.test(u) ? r.fulfill({ status: 403, body: 'non' }) : r.fulfill({ status: 200, contentType: 'application/json', body: /json%2F123%2F/.test(u) ? '{"via":"worker"}' : '{"via":"cle3"}' });   // 20261023u : clé 123
    /* 20261103k : 🏉 archives rugby — Top 14 (270559), même fiche pour chaque saison (mois de septembre) */
    if (/gones45-archives\/main\/cotes\/rugby\/270559\//.test(u)) {
      const t1 = Date.parse('2025-09-06T15:00:00Z'), t2 = Date.parse('2025-09-20T15:00:00Z'), pa = u.split('?')[0];
      const RF = { R1: { t: t1, h: { id: '25', nom: 'Rg' }, a: { id: '26', nom: 'Op' }, f: { h: 30, a: 10 }, st: { p1: { n: 'Ana', k: 'h', s: { TIT: 1, E: 2, PTS: 10 } }, p2: { n: 'Bo', k: 'h', s: { REMP: 1, PTS: 10 } }, p4: { n: 'Dé', k: 'h', s: { TIT: 1, PTS: 10 } }, p3: { n: 'Cy', k: 'a', s: { TIT: 1, E: 1, PTS: 5 } }, p5: { n: 'Ex', k: 'a', s: {} } } },
        R2: { t: t2, h: { id: '26', nom: 'Op' }, a: { id: '25', nom: 'Rg' }, f: { h: 22, a: 20 }, st: { p1: { n: 'Ana', k: 'a', s: { TIT: 1, E: 1, PTS: 5 } }, p2: { n: 'Bo', k: 'a', s: { TIT: 1, PTS: 15 } }, p3: { n: 'Cy', k: 'h', s: { E: 3, PTS: 22 } } } } };
      let B = null;
      if (/\/equipes\.json$/.test(pa)) B = { 25: ['Rg', 'RG', 2], 26: ['Op', 'OP', 2] };
      else if (/\/equipes\/25\.json$/.test(pa)) B = { m: [[t1, '2025-09', 'R1', 'h', [30, 10]], [t2, '2025-09', 'R2', 'a', [22, 20]]] };
      else if (/\/matchs\/\d{4}-09\.json$/.test(pa)) B = RF;
      else if (/\/equipes\/26\.json$/.test(pa)) B = { m: [[t1, '2025-09', 'R1', 'a', [30, 10]], [t2, '2025-09', 'R2', 'h', [22, 20]]] };   /* 20261107o */
      else if (/\/joueurs\/ptr\.json$/.test(pa)) B = { m: [[t1, '2025-09', 'R1', '26', { TIT: 1, E: 1, PTS: 5 }, null, 'a'], [t2, '2025-09', 'R2', '25', { TIT: 1 }, null, 'a']] };
      return B ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(B) }) : r.fulfill({ status: 404, body: '' });
    }
    /* 20261031k : archives GitHub (gones45-archives) — fausse ligue zz.1 2025-26 ; le reste = 404 (non archivé) */
    if (/gones45-archives\/main\/cotes\//.test(u)) {
      const AF = { 'foot/zz.1/2025-26/equipes.json': { 7: ['Test FC', 'TFC', 2] }, 'foot/zz.1/2025-26/etat.json': { n: 2, v2: 2 },
        'foot/zz.1/2025-26/equipes/7.json': { m: [[Date.parse('2025-09-13T19:00:00Z'), '2025-09', 'E1', 'h', [2, 1]], [Date.parse('2025-10-04T15:00:00Z'), '2025-10', 'E2', 'a', [0, 0]]] },
        'foot/zz.1/2025-26/joueurs/9.json': { m: [[Date.parse('2025-09-13T19:00:00Z'), '2025-09', 'E1', '7', { G: 1, TIT: 1 }], [Date.parse('2025-10-04T15:00:00Z'), '2025-10', 'E2', '7', null]] },
        'foot/zz.1/2025-26/matchs/2025-09.json': { E1: { cf: [10, 5, 4, 2, 1, 0, 'h', 6, 3, 2, 1] } }, 'foot/zz.1/2025-26/matchs/2025-10.json': { E2: { v2: 1 } } };
      /* 20261031l : NHL zzh 2025-26 (saison ESPN 2026) : présaison, 2 matchs de saison (1 en prolongation), 1 match de séries ; zzi = fiche sans type → ESPN */
      AF['hockey/zzh/2025-26/equipes.json'] = { 5: ['Test H', 'TH', 4] }; AF['hockey/zzi/2025-26/equipes.json'] = { 5: ['Test H', 'TH', 1] };
      AF['hockey/zzh/2025-26/equipes/5.json'] = { m: [[Date.parse('2025-09-25T23:00:00Z'), '2025-09', 'P1', 'h', [1, 4], 1, 0], [Date.parse('2025-10-10T23:00:00Z'), '2025-10', 'H1', 'h', [3, 2], 2, 1],
        [Date.parse('2025-10-12T23:00:00Z'), '2025-10', 'H2', 'a', [5, 1], 2, 0], [Date.parse('2026-04-25T23:00:00Z'), '2026-04', 'S1', 'a', [2, 0], 3, 0]] };
      /* 20261107l : joueur suivi dans un AUTRE club (tr1 : 1 match avec le club 5, 6 avec le club 6, + 1 All-Star club 99) */
      { const d = (i) => Date.parse('2025-11-0' + i + 'T23:00:00Z');
        AF['hockey/zzh/2025-26/equipes/6.json'] = { m: [1, 2, 3, 4, 5, 6].map((i) => [d(i), '2025-11', 'X' + i, i % 2 ? 'h' : 'a', [3, 1], 2, 0]) };
        AF['hockey/zzh/2025-26/equipes/99.json'] = { m: [[d(7), '2025-11', 'AS', 'h', [9, 8], 2, 0]] };
        AF['hockey/zzh/2025-26/joueurs/tr1.json'] = { m: [[Date.parse('2025-10-10T23:00:00Z'), '2025-10', 'H1', '5', { G: 1, J: 1 }, null, 'h']].concat([1, 2, 3, 4, 5, 6].map((i) => [d(i), '2025-11', 'X' + i, '6', { G: i % 3 ? 0 : 1, A: 1, J: 1 }, null, i % 2 ? 'h' : 'a'])).concat([[d(7), '2025-11', 'AS', '99', { G: 2, J: 1 }, null, 'h']]) }; }
      /* 20261107o : foot — joueur 19 passé du club 8 (même championnat zz.1) au club 7 en cours de saison */
      AF['foot/joueurs/19.json'] = { n: 'Dix-Neuf', c: [['zz.1', '2025-26', '8', 'Huit FC', 2], ['zz.1', '2025-26', '7', 'Test FC', 1]] };
      AF['foot/zz.1/2025-26/equipes/8.json'] = { m: [[Date.parse('2025-08-16T19:00:00Z'), '2025-08', 'H1', 'h', [3, 0]], [Date.parse('2025-08-23T19:00:00Z'), '2025-08', 'H2', 'a', [1, 1]], [Date.parse('2025-08-30T19:00:00Z'), '2025-08', 'H3', 'h', [0, 2]]] };
      AF['foot/zz.1/2025-26/joueurs/19.json'] = { m: [[Date.parse('2025-08-16T19:00:00Z'), '2025-08', 'H1', '8', { G: 2 }, null, 'h'], [Date.parse('2025-08-23T19:00:00Z'), '2025-08', 'H2', '8', { A: 1 }, null, 'a'], [Date.parse('2025-09-13T19:00:00Z'), '2025-09', 'E1', '7', { G: 1 }, null, 'h']] };
      /* 20261031o : Séries individuelles foot (journal joueur, côté h|a, etat.iv 2) */
      AF['foot/zzr.1/2025-26/etat.json'] = { n: 2, v2: 2, iv: 2 };
      AF['foot/zzr.1/2025-26/joueurs/9.json'] = { m: [[Date.parse('2025-09-13T19:00:00Z'), '2025-09', 'E1', '7', { G: 2, A: 1, TIT: 1 }, null, 'h'], [Date.parse('2025-10-04T15:00:00Z'), '2025-10', 'E2', '7', { REM: 1 }, null, 'a'], [Date.parse('2025-10-20T15:00:00Z'), '2025-10', 'E3', '7', null, { 230: [[null, 2.1]] }, 'h'], [Date.parse('2025-10-25T15:00:00Z'), '2025-10', 'E4', '7', null, null, 'h', 'A:O Knee Surgery']] };
      /* 20261031p : Séries individuelles NFL (TD = rTD + reTD, passes de TD, saison régulière via equipes m[5]) */
      AF['football-us/nfl/2025-26/etat.json'] = { n: 3, v2: 3, iv: 2 };
      AF['football-us/nfl/2025-26/joueurs/77.json'] = { m: [[Date.parse('2025-09-08T00:00:00Z'), '2025-09', 'N1', '14', { pTD: 2, rTD: 1 }, null, 'h'], [Date.parse('2025-09-15T00:00:00Z'), '2025-09', 'N2', '14', { J: 1 }, null, 'a'], [Date.parse('2025-08-10T00:00:00Z'), '2025-08', 'P1', '14', { pTD: 1 }, null, 'h']] };
      AF['football-us/nfl/2025-26/equipes/14.json'] = { m: [[0, '2025-08', 'P1', 'h', [10, 3], 1, 0], [0, '2025-09', 'N1', 'h', [24, 10], 2, 0], [0, '2025-09', 'N2', 'a', [7, 21], 2, 0]] };
      /* 20261031q : journal NBA (présaison exclue, adversaire m[7], iv 3) */
      AF['basket/nba/2025-26/etat.json'] = { n: 2, v2: 2, iv: 3 }; AF['basket/nba/2025-26/equipes.json'] = { 13: ['Lakers', 'LAL', 2], 2: ['Celtics', 'BOS', 2] };
      AF['basket/nba/2025-26/equipes/13.json'] = { m: [[Date.parse('2025-10-22T02:00:00Z'), '2025-10', 'B1', 'h', [110, 100], 2, 0, '2'], [Date.parse('2025-10-05T02:00:00Z'), '2025-10', 'B0', 'h', [90, 80], 1, 0, '2']] };
      AF['basket/nba/2025-26/joueurs/23.json'] = { m: [[Date.parse('2025-10-22T02:00:00Z'), '2025-10', 'B1', '13', { MIN: 34, PTS: 28, REB: 7, AST: 9, '3PT': 3, J: 1 }, null, 'h'], [Date.parse('2025-10-05T02:00:00Z'), '2025-10', 'B0', '13', { PTS: 10 }, null, 'h']] };
      /* 20261031r : secours NHL (Séries individuelles depuis les archives) */
      { const t1 = Date.parse('2025-10-10T23:00:00Z'), t2 = Date.parse('2025-10-12T23:00:00Z');
        AF['hockey/nhl/2019-20/etat.json'] = { n: 2, v2: 2, iv: 4 }; AF['hockey/nhl/2019-20/equipes.json'] = { 5: ['Avalanche', 'COL', 2] };
        AF['hockey/nhl/2019-20/joueurs.json'] = { p9: ['Joueur Neuf', '5', 2, { G: 3, A: 1 }], p8: ['Joueur Huit', '5', 2, { G: 1 }] };
        AF['hockey/nhl/2019-20/equipes/5.json'] = { m: [[t1, '2025-10', 'H1', 'h', [3, 2], 2, 1, '6'], [t2, '2025-10', 'H2', 'a', [1, 5], 2, 0, '6']] };
        AF['hockey/nhl/2019-20/joueurs/p9.json'] = { m: [[t1, '2025-10', 'H1', '5', { G: 2, A: 1, J: 1 }, null, 'h'], [t2, '2025-10', 'H2', '5', { G: 1, J: 1 }, null, 'a']] };
        AF['hockey/nhl/2019-20/joueurs/p8.json'] = { m: [[t1, '2025-10', 'H1', '5', { J: 1 }, null, 'h'], [t2, '2025-10', 'H2', '5', { G: 1, J: 1 }, null, 'a']] }; }
      /* 20261031n : joueurs US (fiche.st + présence J) */
      AF['hockey/zzh/2025-26/etat.json'] = { n: 4, v2: 4 };
      AF['hockey/zzh/2025-26/matchs/2025-10.json'] = { H1: { f: { h: 3, a: 2 }, ty: 2, v2: 1, h: { id: '5' }, a: { id: '6' }, st: { p1: { n: 'Joueur A', k: 'h', s: { G: 1, A: 1, J: 1 } }, p2: { n: 'Joueur B', k: 'h', s: { J: 1 } }, p3: { n: 'Adv', k: 'a', s: { G: 2, J: 1 } } } },
        H2: { f: { h: 5, a: 1 }, ty: 2, v2: 1, h: { id: '6' }, a: { id: '5' }, st: { p1: { n: 'Joueur A', k: 'a', s: { A: 1, J: 1 } } } } };
      AF['hockey/zzi/2025-26/equipes/5.json'] = { m: [[Date.parse('2025-10-10T23:00:00Z'), '2025-10', 'H1', 'h', [3, 2]]] };
      /* 20261216g : 📜 Carrière (fiche carrière + 2 saisons, sélection Finlande) */
      AF['hockey/joueurs/k7.json'] = { n: 'Joueur 7', c: [['nhl', '2024-25', '30', 'Minnesota Wild', 2, 0, 0], ['nhl', '2024-25', '47838', 'Finland', 1, 0, 0], ['nhl', '2024-25', '110063', 'Metro', 1, 0, 0], ['nhl', '2025-26', '30', 'Minnesota Wild', 3, 0, 0]] };
      AF['hockey/nhl/2025-26/joueurs/k7.json'] = { m: [[1, '2025-10', 'a1', '30', { J: 1, G: 2, A: 1 }, null, 'h'], [2, '2025-10', 'a2', '30', { J: 1, G: 1 }, null, 'a'], [3, '2025-10', 'a3', '30', { J: 1, A: 1 }, null, 'a'], [4, '2025-10', 'a4', '30', null]] };
      AF['hockey/nhl/2024-25/joueurs/k7.json'] = { m: [[1, '2024-10', 'b1', '30', { J: 1, G: 1 }], [2, '2024-10', 'b2', '30', { J: 1, G: 1 }], [3, '2025-02', 'b3', '47838', { J: 1, G: 1, A: 1 }], [4, '2025-02', 'b4', '110063', { J: 1, G: 1 }]] };
      const k = Object.keys(AF).find((x) => u.indexOf('/cotes/' + x + '?') >= 0);
      return k ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(AF[k]) }) : r.fulfill({ status: 404, body: '' });
    }
    if (/thesportsdb\.com\/api/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: /json\/123\//.test(u) ? '{"via":"direct"}' : '{"via":"cle3"}' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  try {
    await page.goto('http://localhost:' + port + '/' + PAGE);
    await page.waitForTimeout(3000);
    const r = await page.evaluate(async () => {
      /* 20261122z : les contrôles historiques testent l'ancien Cockpit à grille → passage auto au mode unique coupé ; le contrôle mode1 l'appelle lui-même */
      const m1f = window._g45Mode1; window._g45Mode1 = () => 0; const m1bf = window._g45Mode1b; window._g45Mode1b = () => 0; if (typeof state !== 'undefined' && state) delete state.mode1;
      const o = {}; try { localStorage.setItem('g45_loi_cmin', '4'); localStorage.setItem('g45_loi_pmax', '0'); } catch (e) {}   /* 20261118f : données de test en séries de 4, sans filtre pire série */
      try { state.ckOn = true; } catch (e) {}   /* 20261104l : morceaux Cockpit (💶, 📋, Jouable…) visibles = Cockpit activé, comme chez Antoine */
      /* 20261021g : critères et curseurs FERMÉS à l'arrivée → contrôle de l'état fermé, puis tout ouvert pour les autres contrôles */
      try {
        const hf = _g45CursHtml([], null, null, 'Ferme FC'), hc = window._g45CrHtml('Ferme FC'), ch = _g45Chargeur('Chargement test');
        o.ferme = (/Curseurs de la saison/.test(hf) && /Ouvrir/.test(hf) && !/Nombre de buts/.test(hf) && /Ouvrir/.test(hc) && !/Lieu/.test(hc) && /BET<span/.test(ch) && /Chargement test/.test(ch)) || hf.slice(0, 200);
      } catch (e) { o.ferme = 'erreur : ' + e.message; }
      window._g45CursToujours = true; window._g45Cr.ovTous = true;
      /* 20261021p : Sélection du jour — après minuit (avant 15 h), celle de la veille reste affichée */
      try {
        const O = window._g45TrOff || (window._g45TrOff = {}), sv = O.j, st = O.t, hier = new Date(Date.now() - 864e5); hier.setHours(10, 0, 0, 0);
        try { localStorage.removeItem('g45tr_sel_ferme'); } catch (e) {}
        const nuit = new Date(); nuit.setHours(3, 0, 0, 0);   // 20261023s : match de la nuit (la sélection = matchs joués de 8 h à 8 h)
        O.j = { t: [{ id: '77', sl: 'nba', t: nuit.getTime(), n: hier.toISOString(), h: 'Wizards', a: 'Bucks', m: '- de 239,5 points', k: 'U239.5', p: .71, c: 1.81, d: 0, r: null }] }; O.t = Date.now();
        const HS = window._g45TrSelHtml();
        O.j = sv; O.t = st;
        o.selHier = (new Date().getHours() < 15 ? (/Wizards/.test(HS) && /Choisie hier/.test(HS) && /g45sel-m/.test(HS) && /WIZ|BUC/.test(HS)) : !/Wizards/.test(HS)) || HS.replace(/<[^>]+>/g, ' ').slice(0, 300);
      } catch (e) { o.selHier = 'erreur : ' + e.message; }
      /* 20261022b : tournois en salle reconnus, contrecoup hors avis standard */
      try { o.salle = (window._g45TnSurf('Swiss Indoors Basel', false) === 'salle' && window._g45TnSurf('Rolex Paris Masters', false) === 'salle' && window._g45TnSurf('Rolex Shanghai Masters', false) === 'dur'
        && window._g45TnSurf('Porsche Tennis Grand Prix', true) === 'terre' && window._G45_TN_STD.prec === 0) || 'surfaces : ' + window._g45TnSurf('Swiss Indoors Basel', false); } catch (e) { o.salle = 'erreur : ' + e.message; }
      /* 20261022g : tour du match déduit + bilan à ce tour ; âge et tour dans l'avis standard */
      try { const n = Date.now(), M = (j, ek, rd, w) => ({ id: ek + rd + j, t: n - j * 864e5, ek, rd, w, sf: 'dur', cat: 'a250', tr: 'X', adv: '9' });
        const C = _g45TnCalc([M(1, 'e1', 'Round 1 - Court 2', true), M(30, 'e0', 'Round 2', true), M(60, 'e9', 'Round 2', false), M(90, 'e8', 'Round 2 - Centre', true)], { sf: 'dur', ek: 'e1' });
        const C2 = _g45TnCalc([M(30, 'e0', 'Semifinal', true)], { sf: 'dur', ek: 'e5', rd: 'Semifinal' });
        o.tnTour = (C.rdCour === 'Round 2' && C.tourBil[0] === 2 && C.tourBil[1] === 3 && C2.rdCour === 'Semifinal' && C2.tourBil[1] === 1 && _G45_TN_STD.age === 3 && _G45_TN_STD.tour === 2) || JSON.stringify([C.rdCour, C.tourBil, C2.rdCour]); } catch (e) { o.tnTour = 'erreur : ' + e.message; }
      try { const sj = window._g45TnStyleJ; window._g45TnStyleJ = { atp: { carlosalcaraz: ['Carlos Alcaraz', 'Polyvalent'] }, wta: {} };
        o.tnStyle = (window._g45TnStyleDe('atp', 'Carlos Alcaraz') === 'Polyvalent' && window._g45TnStyleDe('wta', 'Carlos Alcaraz') === null && _G45_TN_STD.sty === 3) || 'style'; window._g45TnStyleJ = sj; } catch (e) { o.tnStyle = 'erreur : ' + e.message; }
      try { var K = window._g45TnBk(0.58, 1.43, 2.65), K2 = window._g45TnBk(0.42, 2.65, 1.43), L = window._g45TnBkLigne(K, 'Brandon Nakashima', 'Kyrian Jacquet');
        o.tnBk = (K.ec === -7 && K.mg === 8 && K2.vG === 11 && K.vX === 11 && !window._g45TnBkVal(K) && /Le book y croit plus/.test(L) && !/Value/.test(L) && /Value Y 2,00 \(\+16 %, à confirmer\)/.test(window._g45TnBkLigne(window._g45TnBk(0.42, 1.5, 2.0), 'X', 'Y'))
          && /pas encore de cote/.test(window._g45TnBkLigne(null)) && window._g45TnBk(0.6, 1, 2) === null) || JSON.stringify([K, K2]); } catch (e) { o.tnBk = 'erreur : ' + e.message; }
      try { var PP = []; for (var q = 0; q <= 200; q++) PP.push({ km: q * 0.45, alt: 40 + (q % 20 < 2 ? 60 : 0), sl: 0 });
        var ST = _g45RcProfStats(PP), SV = _g45RcSVG2(PP, []);
        o.rcProf = (/Étape plate/.test(ST.ty[0]) && ST.hm === 100 && />600 m</.test(SV) && />0 m</.test(SV) && /g45RcProfDoigt/.test(SV)) || JSON.stringify(ST); } catch (e) { o.rcProf = 'erreur : ' + e.message; }
      try { o.tnReel = (window._g45TnReel(60) === 60 && window._g45TnReel(60, true) > 60) || [window._g45TnReel(60), window._g45TnReel(60, true)].join('/'); } catch (e) { o.tnReel = 'erreur : ' + e.message; }
      try { var PR = window._g45TnPer, tj = function (m, j) { return new Date(2025, m, j).getTime(); };
        var Bi = window._g45TnPerBilan([{ sf: 'dur', t: tj(0, 20), ct: 'Océanie', w: true }, { sf: 'dur', t: tj(0, 22), ct: 'Océanie', w: false }, { sf: 'terre', t: tj(4, 2), ct: 'Europe', w: true }]);
        o.tnPer = (PR('terre', tj(4, 1), 'Europe') === 'Terre · Europe' && PR('terre', tj(1, 10), 'Amérique du Sud') === 'Terre · Amérique du Sud' && PR('gazon', tj(5, 20), 'Europe') === 'Gazon'
          && /australienne|Australie/.test(PR('dur', tj(0, 15), 'Océanie')) && /printemps/.test(PR('dur', tj(2, 15), 'Amérique du Nord')) && /été/.test(PR('dur', tj(8, 5), 'Amérique du Nord'))
          && /automne/.test(PR('salle', tj(9, 23), 'Europe')) && Bi['Terre · Europe'].w === 1 && Bi[PR('dur', tj(0, 1), '')].n === 2) || 'per'; } catch (e) { o.tnPer = 'erreur : ' + e.message; }
      try { var VJ = window._g45TnVitJ; window._g45TnVitJ = { atp: { montpellier: ['Montpellier', 1.49, 'Hard', '2026-02-02'], miamimasters: ['Miami Masters', 1.18, 'Hard', ''], montecarlomasters: ['Monte Carlo Masters', 0.7, 'Clay', ''] } };
        var VD = window._g45TnVitDe;
        o.tnVit = (VD('atp', 'Open Occitanie', 'Montpellier, France') === 1.49 && VD('atp', 'Miami Open presented by Itau', '') === 1.18 && VD('atp', 'Rolex Monte-Carlo Masters', '') === 0.7
          && VD('atp', 'Inconnu', '') === null && VD('wta', 'Open Occitanie', 'Montpellier') === null && window._g45TnVitCl(1.49) === '⚡ Rapide' && window._g45TnVitCl(0.7) === '🐢 Lent' && window._g45TnVitCl(1) === '⚖️ Moyen') || 'vit';
        window._g45TnVitJ = VJ; } catch (e) { o.tnVit = 'erreur : ' + e.message; }
      try { var EJ = window._g45TnEloJ; window._g45TnEloJ = { atp: { novakdjokovic: ['Novak Djokovic', 2062, 2015, 1961, 1939, 4, 12, -1.1], flaviocobolli: ['Flavio Cobolli', 1873, 1789, 1840, 1766, 27, 6, null], tommypaul: ['Tommy Paul', 1948, 1885, 1885, 1797, 15, 15, 0] } };
        var e2 = function (t) { return t; }, H1 = window._g45TnEloRangHtml('atp', 'Novak Djokovic', e2), H2 = window._g45TnEloRangHtml('atp', 'Flavio Cobolli', e2);
        o.tnRang = (/meilleur que son classement ATP/.test(H1) && /flatteur/.test(H2) && window._g45TnEloRang('atp', 'Flavio Cobolli').ld === 1.5 && window._g45TnEloRangHtml('atp', 'Tommy Paul', e2) === '' && window._g45TnEloRang('atp', 'Inconnu') === null) || 'rang';
        window._g45TnEloJ = EJ; } catch (e) { o.tnRang = 'erreur : ' + e.message; }
      try { var R1 = window._g45TnSvSim(0.8, 0.8, 2), R2 = window._g45TnSvSim(0.92, 0.9, 2), R3 = window._g45TnSvSim(0.85, 0.65, 2);
        var SJ = window._g45TnSvJ; window._g45TnSvJ = { atp: { a: { nom: 'A', t: { n: 20, tg: 88, br: 20 }, Hard: { n: 3, tg: 90, br: 15 } } } };
        var SD = window._g45TnSvDe('atp', 'A', 'dur'); window._g45TnSvJ = SJ;
        o.tnSv = (R2.tb > R1.tb && R1.tb > R3.tb && R2.jx > R3.jx && Math.abs(R1.setA - R1.setB) < 1e-6 && R3.setA > R3.setB && SD.s.n === 20 && !SD.sfOk
          && window._g45TnBkVal({ vG: 10, cG: 2.0, vX: 0, cX: 1.8 }) && !window._g45TnBkVal({ vG: 10, cG: 3.2, vX: 0, cX: 1.3 })) || JSON.stringify([R1, R2, R3]); } catch (e) { o.tnSv = 'erreur : ' + e.message; }
      try { var TV = window._g45TnTvHtml({ tv: [{ t: Date.now() - 864e5, h: 'A', a: 'B', n: 'A', c: 2, r: 1 }, { t: Date.now() - 2 * 864e5, h: 'C', a: 'D', n: 'D', c: 1.8, r: 0 }, { t: Date.now(), h: 'E', a: 'F', n: 'E', c: 1.6 }] });
        o.tnTv = (/2 jugés · 1 gagnés/.test(TV) && /\+0,00 €/.test(TV) && /1 en attente/.test(TV) && window._g45TnTvHtml({ tv: [] }) === '') || TV.slice(0, 300); } catch (e) { o.tnTv = 'erreur : ' + e.message; }
      /* 20261022i : critères 4 saisons, onglet 👤 Joueurs des sports US (index g45_jou_v2_, présence, rôle, combien) */
      try { const C = window._g45Cr, ctx = { sp: 'football', lg: 'nfl', id: '14' };
        C.data['Rams T'] = { t: Date.now(), lg: 'nfl', ligue: 'NFL', saisons: [{ an: 2025, ms: [['2025-09-07', 1, 24, 10, 0, 0, 'e1'], ['2025-09-14', 0, 20, 27, 0, 0, 'e2'], ['2025-09-21', 1, 30, 7, 0, 0, 'e3']] }] };
        localStorage.setItem('g45_jou_v2_football_nfl_14_2025', JSON.stringify({ joueurs: { p1: { nom: 'Puka Nacua', tot: { td: 2 } } }, parMatch: { e1: { td: { p1: 1 } }, e2: {}, e3: { td: { p1: 2 } } }, pres: { e1: ['p1'], e2: ['p1'] }, n: 3 }));
        try { localStorage.setItem('g45_cr_tab', 'jou'); } catch (e) {}
        window._g45CrHtml('Rams T', ctx); const cb = C.combos[C.a]; cb.jo = 'p1'; cb.jn = 'Puka Nacua'; cb.jm = 'td'; cb.res = '';
        const H1 = window._g45CrHtml('Rams T', ctx).replace(/<[^>]+>/g, ' ');
        localStorage.removeItem('g45_jou_v2_football_nfl_14_2025'); delete C.data['Rams T']; C.nom = '';
        o.crUs = (/Puka Nacua touchdown/.test(H1) && /Combien/.test(H1) && /1\/2/.test(H1)) || H1.slice(0, 600); } catch (e) { o.crUs = 'erreur : ' + e.message; }
      /* 20261217a : règle « plus de 50 contre 1 pour le titre » jugée sur la 1re cote de la saison (pépite la plus ancienne), pas celle du jour */
      try { const d0 = Date.parse('2026-11-08T12:00:00Z'), d1 = Date.parse('2026-12-16T12:00:00Z'), d9 = Date.parse('2026-03-01T12:00:00Z');
        window._g45LoiFut0Poser([{ lg: 'nba', id: '7', t: d1, fut: 9000 }, { lg: 'nba', id: '7', t: d0, fut: 3000 }, { lg: 'nba', id: '7', t: d9, fut: 99999 }, { lg: 'nba', id: '8', t: d0, fut: 8000 }, { lg: 'nba', jo: 1, tid: '9', id: 'p', t: d0, fut: 6000, fut0: 2500 }]);
        const a = { lg: 'nba', id: '7', t: d1, fut: 9000, k: 'v', sp: 'basketball' }, b = { lg: 'nba', id: '8', t: d1, fut: 4000, k: 'v', sp: 'basketball' }, c = { lg: 'nba', jo: 1, tid: '9', t: d1, fut: 7000 }, e = { lg: 'nba', id: '55', t: d1, fut: 7000 };
        window._g45LoiExclure([a, b]);
        o.loiF0 = (window._g45LoiFut0(a) === 3000 && window._g45LoiFut0(b) === 8000 && window._g45LoiFut0(c) === 2500 && window._g45LoiFut0(e) === 7000 && !a.nc && b.nc === 1 && b.nf === 2) || JSON.stringify({ a: [window._g45LoiFut0(a), a.nc, a.nf], b: [window._g45LoiFut0(b), b.nc, b.nf], c: window._g45LoiFut0(c), e: window._g45LoiFut0(e) });
        window._g45LoiFut0Poser([]); } catch (e) { o.loiF0 = 'erreur : ' + e.message; }
      /* 20261127p : critères 👤 Joueurs en BOUTONS (saison en cours + stats, anciens gris repliés, toucher = ajouter / retirer) */
      try { const C = window._g45Cr, ctx = { sp: 'hockey', lg: 'nhl', id: '30' };
        C.data['Wild T'] = { t: Date.now(), lg: 'nhl', ligue: 'NHL', saisons: [{ an: 2027, ms: [['2026-10-07', 1, 3, 1, 0, 0, 'e1']] }, { an: 2026, ms: [['2025-10-07', 1, 3, 1, 0, 0, 'f1']] }] };
        const J0 = {}; for (let i = 1; i <= 9; i++) J0['k' + i] = { nom: 'Joueur ' + i, tot: { g: i, a: 10 - i } };
        localStorage.setItem('g45_jou_v2_hockey_nhl_30_2027', JSON.stringify({ joueurs: J0, parMatch: { e1: {} }, pres: { e1: Object.keys(J0) }, n: 1 }));
        localStorage.setItem('g45_jou_v2_hockey_nhl_30_2026', JSON.stringify({ joueurs: { k1: { nom: 'Joueur 1', tot: { g: 5 } }, old: { nom: 'Vieux Partant', tot: { g: 20 } } }, parMatch: { f1: {} }, pres: { f1: ['k1', 'old'] }, n: 1 }));
        try { localStorage.setItem('g45_cr_tab', 'jou'); } catch (e) {}
        window._g45CrHtml('Wild T', ctx); const cb = C.combos[C.a]; cb.jo = ''; cb.jo2 = ''; cb.jo3 = ''; cb.jm = 'g';
        const Hg = window._g45CrHtml('Wild T', ctx), Tg = Hg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        window.g45CrJTap('k9'); window.g45CrJTap('k3'); const c1 = C.combos[C.a], t1 = c1.jo === 'k9' && c1.jo2 === 'k3' && c1.jx === 'un';
        window.g45CrJTap('k9'); const c2 = C.combos[C.a], t2 = c2.jo === 'k3' && !c2.jo2;
        ['k1', 'k2', 'k4', 'k5'].forEach((k) => window.g45CrJTap(k)); const c5 = C.combos[C.a], t5 = c5.jo === 'k3' && c5.jo4 === 'k4' && c5.jo5 === 'k5' && c5.jn5 === 'Joueur 5';   /* 20261216f : jusqu'à 5 joueurs */
        window.g45CrJTap('k2'); const t6 = c5.jo3 === 'k4' && c5.jo4 === 'k5' && !c5.jo5; window.g45CrJTap('k1'); window.g45CrJTap('k4'); window.g45CrJTap('k5'); window.g45CrJTap('k3');
        /* 20261216g : ＋ Carrière sur chaque fiche → panneau 📜 (lignes par club et saison, sélection, total), re-toucher = fermer */
        window.g45CrCar('k7'); await new Promise((z) => setTimeout(z, 600));
        const Tk = window._g45CrHtml('Wild T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        window.g45CrCarLieu('a'); const Tka = window._g45CrHtml('Wild T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');   /* 20261231a */
        window.g45CrCarLieu('h'); const Tkh = window._g45CrHtml('Wild T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); window.g45CrCarLieu('g');
        o.carLi = (/🌍 Global 🏠 Domicile ✈️ Extérieur/.test(Tk) && /25\/26 Minnesota Wild 2 1 1 2/.test(Tka) && /✈️ Matchs à l'extérieur seulement/.test(Tka) && /25\/26 Minnesota Wild 1 2 1 3/.test(Tkh)) || Tka.slice(Tka.indexOf('📜'), Tka.indexOf('📜') + 400);
        window.g45CrCar('k7'); const Tk2 = window._g45CrHtml('Wild T', ctx);
        o.crCar = (/g45CrCar\(/.test(Hg) && /📜 Carrière — Joueur 7/.test(Tk) && /25\/26 Minnesota Wild 3 3 2 5/.test(Tk) && /24\/25 Minnesota Wild 2 2 0 2/.test(Tk)
          && /24\/25 🇫🇮 Finlande \(4 Nations\) 1 1 1 2/.test(Tk) && /24\/25 ⭐ All-Star \(Metro\) 1 1 0 1/.test(Tk) && /Total 2 saisons 7 7 3 10/.test(Tk) && Tk2.indexOf('📜 Carrière') < 0) || Tk.slice(Tk.indexOf('📜'), Tk.indexOf('📜') + 500);
        localStorage.removeItem('g45_jou_v2_hockey_nhl_30_2027'); localStorage.removeItem('g45_jou_v2_hockey_nhl_30_2026'); delete C.data['Wild T']; C.nom = '';
        o.crJg = (/g45CrJTap/.test(Hg) && !/<select onchange="g45CrJoueur/.test(Hg) && /Joueur 9 \(9\) sur \d+ saisons (?:\+ )?9 🥅 1 🎯/.test(Tg) && /Voir les 9 joueurs/.test(Tg) && /Voir l'ancien joueur/.test(Tg) && !/Vieux Partant/.test(Tg)
          && Tg.indexOf('Joueur 9') < Tg.indexOf('Joueur 8') && !/Joueur 1 /.test(Tg) && t1 && t2 && t5 && t6) || JSON.stringify({ t1, t2, t5, t6, T: Tg.slice(Tg.indexOf('Joueurs'), Tg.indexOf('Joueurs') + 500) }); } catch (e) { o.crJg = 'erreur : ' + e.message; }
      /* 20261127p : 👥 Joueurs des 2 équipes dans la fenêtre du match (bande repliée dans 📊 Avant-match, archives joueurs.json) */
      try { const f0 = window.fetch, w = document.createElement('div'); document.body.appendChild(w);
        w.innerHTML = '<div data-g45grp="am"><div>t</div><div><button>🏠 Domicile / 🚌 Extérieur</button></div></div>';
        _g45ResumeIA['jds1'] = { header: { competitions: [{ competitors: [{ homeAway: 'home', team: { id: '30', displayName: 'Minnesota Wild' } }, { homeAway: 'away', team: { id: '17', displayName: 'Colorado Avalanche' } }] }] } };
        const JJ = { '1': ['Kirill Kaprizov', '30', 29, { G: 19, A: 30 }], '2': ['Quinn Hughes', '30', 28, { G: 8, A: 26 }], '3': ['Nathan MacKinnon', '17', 29, { G: 10, A: 21 }] };
        for (let i = 4; i < 12; i++) JJ[String(i)] = ['Ava ' + i, '17', 20, { G: 1 }];
        window.fetch = function (u) { u = String(u); if (/gones45-archives\/main\/cotes\/hockey\/nhl\/.*joueurs\.json/.test(u)) return Promise.resolve(new Response(JSON.stringify(JJ), { status: 200 })); return f0.apply(this, arguments); };
        window._g45Jds.poser(w, 'hockey', 'nhl', 'jds1');
        const am = w.querySelector('[data-g45grp="am"]'), u = am.querySelector('[data-g45jds]'), avantDx = u && u.nextElementSibling && /Domicile/.test(u.nextElementSibling.textContent);
        window.g45JdsOuvrir(u.firstElementChild); await new Promise((r) => setTimeout(r, 300));
        const T = u.textContent.replace(/\s+/g, ' '); window.fetch = f0; w.remove(); delete _g45ResumeIA['jds1'];
        o.jds = (avantDx && /Joueurs des 2 équipes/.test(T) && /Kirill Kaprizov19 🥅 30 🅰️/.test(T) && /Nathan MacKinnon10 🥅 21 🅰️/.test(T) && /Voir les 9/.test(T) && T.indexOf('Kaprizov') < T.indexOf('Hughes')) || JSON.stringify({ avantDx, T: T.slice(0, 400) }); } catch (e) { o.jds = 'erreur : ' + e.message; }
      /* 20261127r : 🎫 ticket combiné → une ligne par sélection dans l'onglet Combiné */
      try { const r0 = JSON.stringify(combiRows), cb0 = document.getElementById('combi-cote-book').value;
        const ids = window._g45TicketRemplirCombi({ cote: '5.50', mise: '10', bookmaker: 'Winamax', legs: [
          { equipe: 'Brest', adversaire: 'Paris FC', joueur: 'Lassine Sinayoko', type: 'Joueur décisif', cote: '1,85', sport: 'football' },
          { equipe: 'Chelsea', adversaire: 'Nottingham Forest', type: 'Victoire Chelsea', cote: 2.65, sport: 'football' },
          { equipe: 'Irlande', adversaire: 'Australie', joueur: 'Rónán Kelleher', type: 'Marqueur d\'essai', cote: 1.8, sport: 'rugby' }] });
        const R = combiRows.map((r) => r.team + '|' + r.adv + '|' + r.type + '|' + r.cote + '|' + r.sport).join(' / '), cb = document.getElementById('combi-cote-book').value;
        const ok = combiRows.length === 3 && /^Lassine Sinayoko \(Brest\)\|Paris FC\|Joueur décisif\|1.85\|⚽/.test(R) && combiRows[2].sport === '🏉' && cb === '5.50' && ids.indexOf('combi-mise') >= 0;
        combiRows.length = 0; JSON.parse(r0).forEach((x) => combiRows.push(x)); renderCombiRows(); document.getElementById('combi-cote-book').value = cb0;
        o.tkCombi = ok || JSON.stringify({ R, cb, ids }); } catch (e) { o.tkCombi = 'erreur : ' + e.message; }
      /* 20261127s : montante « ouverte » par une pépite NON comptée → plus d'exemption mo */
      try { const E = (o2) => Object.assign({ sp: 'soccer', lg: 'ned.1', k: 'u35', lieu: 'ext', nt: 18, nc: 0, nf: 0 }, o2);
        const a1 = E({ id: 'W', t: 1, r: 0, rg: 18 }), a2 = E({ id: 'W', t: 2, r: null, rg: 18, mo: 1 }), b1 = E({ id: 'B', t: 1, r: 0, rg: 18, sv: 1 }), b2 = E({ id: 'B', t: 2, r: null, rg: 18, mo: 1 });
        window._g45LoiExclure([a2, a1, b1, b2]);
        const t1 = a1.nc === 1 && a2.nc === 1 && a2.mo === 1 && b2.nc === 0;
        const a3 = E({ id: 'W', t: 3, r: null, rg: 18, mo: 1 }); window._g45LoiExclure([a3]);
        o.loiMo = (t1 && a3.nc === 1) || JSON.stringify({ a1, a2, b2, a3 }); } catch (e) { o.loiMo = 'erreur : ' + e.message; }
      /* 20261127u : pépites joueurs NBA → 20 pts de moyenne minimum (nf 11) */
      try { window._g45LoiNba.poser({ '1': ['Star', '2', 10, { PTS: 260 }], '2': ['Petit', '2', 10, { PTS: 90 }] });
        const s1 = { sp: 'basketball', jo: 1, jid: '1', k: 'pts', id: 'j1', t: 5, nc: 0, nf: 0 }, s2 = { sp: 'basketball', jo: 1, jid: '2', k: 'pts', id: 'j2', t: 5, nc: 0, nf: 0 }, s3 = { sp: 'basketball', jo: 1, jid: '3', k: 'pts', id: 'j3', t: 5, nc: 0, nf: 0 }, s4 = { sp: 'basketball', jo: 1, jid: '2', k: 'reb', id: 'j2', t: 5, nc: 0, nf: 0, sv: 1 };
        window._g45LoiExclure([s1, s2, s3, s4]);
        const m1 = { sp: 'basketball', jo: 1, jid: '2', k: 'ast', id: 'j2', lieu: 'tout', t: 1, r: 0, nc: 0, nf: 0 }, m2 = { sp: 'basketball', jo: 1, jid: '2', k: 'ast', id: 'j2', lieu: 'tout', t: 2, r: 0, mo: 1, nc: 0, nf: 0 }, m3 = { sp: 'basketball', jo: 1, jid: '2', k: 'ast', id: 'j2', lieu: 'tout', t: 3, r: null, mo: 1, nc: 0, nf: 0 };
        window._g45LoiExclure([m3, m1, m2]); const chaine = m1.nc === 1 && m2.nc === 1 && m3.nc === 1;
        o.nbaJ = (chaine && s1.nc === 0 && s2.nc === 1 && s2.nf === 11 && s3.nc === 1 && s4.nc === 1 && /moins de 20 points/.test(window._g45LoiNfTxt(s2))) || JSON.stringify([s1, s2, s3, s4]); } catch (e) { o.nbaJ = 'erreur : ' + e.message; }
      /* 20261129c : carte d'un autre sport → compétition de foot restée dans #c-comp vidée */
      try { const un = document.getElementById('c-unit'), cc = document.getElementById('c-comp'), v0 = un.value, c0 = cc.value;
        state.u.push({ n: 'Test XV', sport: '🏉', s: 3, l: 1 }); const op = document.createElement('option'); op.value = 'Test XV'; op.textContent = 'Test XV'; un.appendChild(op);
        cc.value = 'Ligue 1'; un.value = 'Test XV'; un.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 30));
        const vide = cc.value === ''; cc.value = 'Mon tournoi'; un.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 30));
        const garde = cc.value === 'Mon tournoi'; state.u.pop(); op.remove(); un.value = v0; cc.value = c0;
        o.compSp = (vide && garde) || JSON.stringify({ vide, garde }); } catch (e) { o.compSp = 'erreur : ' + e.message; }
      /* 20261129h : cote estimée sur la carte en cours */
      try { const h0 = state.h.length; state.h.unshift({ id: 'ceT1', team: 'Ce Test', adv: 'Adv', type: 'Victoire', cote: 1.54, m: 7.74, b: 'Winamax', d: '2026-11-29', ce: '1,38' });
        localStorage.setItem('g45ce_ceT1', '<div>DETAIL-OK</div>'); render(); await new Promise((r) => setTimeout(r, 400));
        const T = document.body.textContent.replace(/\s+/g, ' '), b = [...document.querySelectorAll('button[onclick^="g45EcCe"]')].filter((x) => x.dataset.id === 'ceT1')[0];
        if (b) b.click(); const T2 = document.body.textContent;
        state.h = state.h.filter((x) => x.id !== 'ceT1'); localStorage.removeItem('g45ce_ceT1'); render();
        o.ecCe = (/Cote estimée BET45 : 1,38 → book 1,54 ✅ \+12 %/.test(T) && /DETAIL-OK/.test(T2) && state.h.length === h0) || JSON.stringify({ b: !!b, t: (T.match(/Cote estimée BET45[^\n]*/) || [''])[0] }); } catch (e) { o.ecCe = 'erreur : ' + e.message; }
      /* 20261117q : 🕒 Dernières réussites (3 dernières, plus récente d'abord) */
      try { const C = window._g45Cr, ctx = { sp: 'football', lg: 'nfl', id: '14' };
        C.data['Der T'] = { t: Date.now(), lg: 'nfl', ligue: 'NFL', saisons: [{ an: 2025, ms: [['2025-09-07', 1, 24, 10, 0, 0, 'e1'], ['2025-09-14', 0, 20, 27, 0, 0, 'e2'], ['2025-09-21', 1, 30, 7, 0, 0, 'e3'], ['2025-09-28', 0, 31, 7, 0, 0, 'e4'], ['2025-10-05', 1, 3, 7, 0, 0, 'e5']] }] };
        try { localStorage.setItem('g45_cr_tab', 'res'); } catch (e) {}
        window._g45CrHtml('Der T', ctx); const cb = C.combos[C.a]; cb.res = 'vic';
        const H2 = window._g45CrHtml('Der T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        o.cr10 = /🔟 5 derniers 3\/5 · 60 % · ≈ 1,67 1 2/.test(H2) || H2.slice(H2.indexOf('Réussite'), H2.indexOf('Réussite') + 200);   /* 20261215k */
        delete C.data['Der T']; C.nom = '';
        o.crDer = /Dernières réussites : 28\/09\/2025 ✈️ 31-7 · 21\/09\/2025 🏠 30-7 · 07\/09\/2025 🏠 24-10/.test(H2) || H2.slice(H2.indexOf('Série en cours'), H2.indexOf('Série en cours') + 300); } catch (e) { o.crDer = 'erreur : ' + e.message; }
      /* 20261030i : Séries individuelles NBA, valeur d'une ligne du journal [min, pts, reb, ast, 3pts] */
      try { const V = window._g45NbaMqVal, l = [30, 24, 9, 6, 3];
        o.nbaMqV = (V('pts', l) === 24 && V('pra', l) === 39 && V('pr', l) === 33 && V('pa', l) === 30 && V('ra', l) === 15 && V('tp', l) === 3 && V('ra', [30, 20, null, 4, 1]) === null) || 'vals'; } catch (e) { o.nbaMqV = 'erreur : ' + e.message; }
      /* 20261030j : paliers DraftKings (propBets ESPN, Milestones) */
      try { const K = window._g45NbaDk, A = 'http://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/2027/athletes/';
        const M = K.lire([{ athlete: { $ref: A + '6475?lang=en' }, type: { id: '218' }, odds: { decimal: { value: '2.19' } }, current: { target: { value: 10 } } },
          { athlete: { $ref: A + '6475?lang=en' }, type: { id: '218' }, odds: { decimal: { value: '1.40' } }, current: { target: { value: 5 } } },
          { athlete: { $ref: A + '6475?lang=en' }, type: { id: '1' }, odds: { decimal: { value: '1.75' } }, current: { target: { value: 8.5 } } },
          { athlete: { $ref: A + '99?lang=en' }, type: { id: '327' }, odds: { decimal: { value: '1.90' } }, current: { target: { value: 12 } } }]);
        const c1 = K.choix(M, '6475', 'pts', 9.5), c2 = K.choix(M, '6475', 'pts', 4.5), c3 = K.choix(M, '99', 'ra', 11.5);
        o.nbaDk = (c1.t === 10 && c1.d === 2.19 && c2.t === 5 && c3.d === 1.9 && K.choix(M, '6475', 'reb', 4.5) === null && K.choix(M, '1', 'pts', 4.5) === null) || JSON.stringify([c1, c2, c3]); } catch (e) { o.nbaDk = 'erreur : ' + e.message; }
      /* 20261030k : cote DraftKings du touchdown (NFL) */
      try { const A = 'http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2026/athletes/';
        const M = window._g45NflDkLire([{ athlete: { $ref: A + '4430807?lang=en' }, type: { id: '31' }, odds: { decimal: { value: '2.10' } } },
          { athlete: { $ref: A + '4430807?lang=en' }, type: { id: '13' }, odds: { decimal: { value: '1.90' } } }, { athlete: { $ref: A + '4430807?lang=en' }, type: { id: '32' }, odds: { decimal: { value: '9.00' } } }, { athlete: { $ref: A + '77?lang=en' }, type: { id: '31' }, odds: { american: { value: '+150' } } }, { athlete: { $ref: A + '78?lang=en' }, type: { id: '31' }, odds: { american: { value: '-120' } } }]);
        const R0 = window._g45Reg, sv = [R0.lg, R0.cat, window._g45NflDk.M, window._g45NflDk.t]; R0.lg = 'nfl'; R0.cat = 'g'; window._g45NflDk.M = M; window._g45NflDk.t = Date.now();
        const h1 = window._g45NflDkHtml({ id: '4430807', s: { pct: 60 } }, 1), h2 = window._g45NflDkHtml({ id: '4430807', s: { pct: 5 } }, 2), h3 = window._g45NflDkHtml({ id: '1', s: { pct: 60 } }, 1);
        R0.lg = sv[0]; R0.cat = sv[1]; window._g45NflDk.M = sv[2]; window._g45NflDk.t = sv[3];
        o.nflDk = (Object.keys(M['4430807']).join() === '31,32' && M['77']['31'] === 2.5 && M['78']['31'] === 1.83 && /TD à tout moment →.*2,10.*DraftKings/.test(h1) && /value/.test(h1) && /2 TD ou \+ →.*9,00/.test(h2) && !/value/.test(h2) && h3 === '') || [h1, h2, h3].join(' | '); } catch (e) { o.nflDk = 'erreur : ' + e.message; }
      /* 20261030n : cotes DraftKings NHL (joueur retrouvé par le nom) */
      try { const A = 'http://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/seasons/2027/athletes/', it = (id, ty, d, t) => ({ athlete: { $ref: A + id + '?lang=en' }, type: { id: ty }, odds: { decimal: { value: d } }, current: t == null ? {} : { target: { value: t } } });
        const Mf = window._g45NhlDkLire([{ athlete: { $ref: A + '7?' }, type: { id: '230' }, current: { over: { value: 2.45, decimal: 2.45, american: '+145' } } }, { athlete: { $ref: A + '8?' }, type: { id: '230' }, current: { over: { american: '+170' } } }], { '7': 'Esteban Lepaul', '8': 'Boulaye Dia' });
        const M = window._g45NhlDkLire([it('5193', '230', '1.65'), it('5193', '39', '6.50'), it('5193', '218', '1.40', 1), it('5193', '218', '3.20', 2), it('5193', '219', '2.10', 1), it('9', '230', '2.00')], { '5193': 'Sébastian Aho' });
        const C = window._g45NhlDkChoix, o = M[window._g45NhlDkNom('Sebastian Aho')];
        o.nhlDk = 0; const r1 = C(o, 'g', 1), r2 = C(o, 'g', 2), r3 = C(o, 'p', 2), r4 = C(o, 'a', 1), r5 = C(o, 'a', 2);
        window.__nhlDkR = (r1 && r1.d === 1.65 && /buteur/.test(r1.lib) && r2.d === 6.5 && r3.d === 3.2 && r4.d === 2.1 && r5 === null && Object.keys(M).length === 1 && Mf.estebanlepaul['230'][0][1] === 2.45 && Mf.boulayedia['230'][0][1] === 2.7) || JSON.stringify([r1, r2, r3, r4, r5]); } catch (e) { window.__nhlDkR = 'erreur : ' + e.message; }
      o.nhlDk = window.__nhlDkR;
      /* 20261030o : Agenda, pari écrit → cote DraftKings du joueur */
      try { const P = window._g45AgDkPari, C = window._g45AgDkCote, o1 = { '219': [[1, 2.1], [2, 6]], '230': [[null, 1.65]], '218': [[1, 1.4]] };
        const a1 = P('hockey', '✈️ Passeur'), a2 = P('hockey', '🏠 2 buts'), a3 = P('football', 'touchdown'), a4 = P('basketball', 'points 25+'), a5 = P('basketball', 'plus de 8,5 rebonds'), a6 = P('hockey', 'pointeur');
        o.agDk = (a1.length === 1 && C(o1, a1[0]) === 2.1 && a2[0].ty[0] === '39' && a3[0].ty[0] === '31' && a4[0].ty[0] === '218' && a4[0].cible === 25 && a5[0].ty[0] === '220' && a5[0].cible === 9
          && C(o1, P('hockey', 'buteur')[0]) === 1.65 && C(o1, a6[0]) === 1.4 && a6.length === 1 && C(o1, P('hockey', '2 passes')[0]) === 6 && P('basketball', 'victoire').length === 0) || JSON.stringify([a1, a2, a3, a4, a5, a6]); } catch (e) { o.agDk = 'erreur : ' + e.message; }
      /* 20261030p : bloc « Cotes joueurs » de la fenêtre de match */
      try { localStorage.setItem('g45cj_ouvert', '1'); } catch (e) {}
      try { const H = window._g45CjHtml, D = [{ n: 'Sebastian Aho', eq: 'CAR', c: '#cc0000', o: { '230': [[null, 2.65]], '219': [[1, 2.1], [2, 7]] } }, { n: 'Adam Fantilli', eq: 'CBJ', c: '#002654', o: { '230': [[null, 3.75]] } }];
        const t1 = H('nhl', '1', D, 'g', 0).replace(/<[^>]+>/g, ' '), t2 = H('nhl', '1', D, 'a', 0).replace(/<[^>]+>/g, ' ');
        const t3 = H('nba', '2', [{ n: 'Trae Young', eq: 'ATL', c: '#e03a3e', o: { '218': [[30, 4.5], [20, 1.4], [25, 2.3], [15, 1.1]] } }], 'pts', 0).replace(/<[^>]+>/g, ' ');
        localStorage.removeItem('g45cj_ouvert'); const tF = H('nhl', '1', D, 'g', 0).replace(/<[^>]+>/g, ' '); localStorage.setItem('g45cj_ouvert', '1');
        o.cjH = (/Ouvrir/.test(tF) && !/Aho/.test(tF) && /Replier/.test(t1) && /COTES JOUEURS/.test(t1) && t1.indexOf('Sebastian Aho') < t1.indexOf('Adam Fantilli') && /2,65\s+DraftKings/.test(t1) && (localStorage.setItem('g45dk_aff', 'fr'), /≈ 2,49\s+estimée France/.test(H('nhl', '1', D, 'g', 0).replace(/<[^>]+>/g, ' '))) && (localStorage.removeItem('g45dk_aff'), true) && /2,10/.test(t2) && !/Fantilli/.test(t2)
          && /20\+\s+1,40\s+·\s+25\+\s+2,30\s+·\s+30\+\s+4,50/.test(t3.replace(/\s+/g, ' '))) || (t1.slice(0, 300) + ' || ' + t3.slice(0, 300)); } catch (e) { o.cjH = 'erreur : ' + e.message; }
      /* 20261030q : foot — bloc buteur de la fenêtre, buteur nommé dans un pari d'équipe de l'Agenda */
      try { localStorage.setItem('g45cj_ouvert', '1'); } catch (e) {}
      try { const t1 = window._g45CjHtml('fra.1', '9', [{ n: 'Esteban Lepaul', eq: 'REN', c: '#e13327', o: { '230': [[null, 2.45]] } }], 'g', 0).replace(/<[^>]+>/g, ' ');
        const M = { harrykane: { '230': [[null, 1.6]] }, kanevin: {} }, Tv = window._g45AgDkTrouve;
        const Cn = window._g45AgConsigne('🏠 Victoire + Over 2.5 + Harry Kane buteur', true), lb = Cn.opts[0].filter(l => l.k === 'but')[0];
        const H = window._g45AgOdHtml(Cn, { h: 1.3, a: 8, line: 2.5, ov: 1.5, un: 2.4, moiDom: true }, 'soccer');
        const t4 = window._g45CjHtml('fra.1', '9', [{ n: 'Elye Wahi', eq: 'NICE', c: '#e13327', o: { '230': [[null, 2.85]], '219': [[1, 7.75]] } }, { n: 'X Y', eq: 'NICE', c: '#e13327', o: { '230': [[null, 3]] } }], 'dec', 0).replace(/<[^>]+>/g, ' ');
        o.ftDk = (/2,30/.test(t4) && /ESTIMÉE/.test(t4) && !/X Y/.test(t4) && /Buteur/.test(t1) && /2,45/.test(t1) && Tv(M, 'Kane') === M.harrykane && Tv(M, 'Harry Kane') === M.harrykane && Tv(M, 'Mbappe') === null && lb && /Kane/.test(lb.t) && /g45agbut/.test(H) && /data-n="Harry Kane"/.test(H)) || (t1.slice(0, 200) + ' | ' + H.slice(0, 300)); } catch (e) { o.ftDk = 'erreur : ' + e.message; }
      /* 20261030t : buts d'équipe — plus / moins mélangés (sonde Rennes) */
      try { const S = window._g45AgTeqSep, R = S([[0.5, 4.66], [0.5, 1.17], [1.5, 1.87], [1.5, 1.87], [2.5, 1.24], [2.5, 3.83], [3.5, 8.5], [3.5, 1.06]]), R2 = S([[2.5, 1.3], [2.5, 3.4]]);
        const Cn = window._g45AgConsigne('🏠 vainqueur + buts de Nice plus de 1,5', true), H = window._g45AgOdHtml(Cn, { h: 1.9, a: 3, line: 2.5, ov: 1.9, un: 1.9, moiDom: true, eid: '9', hid: '2502', aid: '169', hn: 'OGC Nice | Nice', an: 'Stade Rennais | Rennes' }, 'soccer');
        const Bt = window._g45AgBtsLire([{ type: { id: '152' }, current: { over: { decimal: 1.45 } } }, { type: { id: '152' }, current: { over: { decimal: 2.75 } } }]);
        const Cb = window._g45AgConsigne('🏠 victoire + les deux marquent', true), Hb = window._g45AgOdHtml(Cb, { h: 1.9, a: 3, line: 2.5, ov: 1.9, un: 1.9, moiDom: true, eid: '9', hid: '1', aid: '2', hn: 'A', an: 'B' }, 'soccer');
        o.teqDk = (Bt.o === 1.45 && Bt.n === 2.75 && /g45agbts/.test(Hb) && /data-v="o"/.test(Hb) && R[0.5].ov === 1.17 && R[0.5].un === 4.66 && R[2.5].ov === 3.83 && R[2.5].un === 1.24 && R[3.5].ov === 8.5 && R[1.5].ov === 1.87 && R2[2.5].ov === 3.4 && /data-t="2502"/.test(H) && /data-l="1.5"/.test(H)) || JSON.stringify([R, R2]) + H.slice(0, 300); } catch (e) { o.teqDk = 'erreur : ' + e.message; }
      /* 20261030x : bloc « Cotes match / équipes » */
      try { localStorage.setItem('g45ce_ouvert', '1'); const E = { h: { id: '2502', nom: 'Nice', c: '#e13327', teq: { 0.5: { ov: 1.21, un: 4.26 }, 1.5: { ov: 1.97, un: 1.75 } } }, a: { id: '169', nom: 'Rennes', c: '#000000' },
          ml: { h: 2.8, a: 2.35, d: 3.65 }, sp: { L: 0.5, h: 1.57, a: 2.25 }, tot: { L: 2.5, o: 1.5, u: 2.6 }, bts: { o: 1.45, n: 2.75 } };
        const t = window._g45CeHtml('fra.1', '9', E).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        localStorage.removeItem('g45ce_ouvert'); const tF = window._g45CeHtml('fra.1', '9', E).replace(/<[^>]+>/g, ' ');
        o.ceH = (/Nice 2,80 Nul 3,65 Rennes 2,35/.test(t) && /Nice \+0,5 1,57 Rennes −0,5 2,25/.test(t) && /Plus de 2,5 1,50 Moins de 2,5 2,60/.test(t) && /Oui 1,45 Non 2,75/.test(t) && /Buts de Nice/.test(t) && /1,5 plus de 1,97 moins de 1,75/.test(t) && /Ouvrir/.test(tF) && !/Nul/.test(tF)) || t.slice(0, 500); } catch (e) { o.ceH = 'erreur : ' + e.message; }
      /* 20261030z : carte de l'onglet 📦 Cotes gardées (fiche du robot cotes-archive) */
      try { const F = { lg: 'fra.1', s: 'soccer', t: Date.parse('2026-10-31T19:00:00Z'), h: { id: '2502', nom: 'Nice', c: '#e13327' }, a: { id: '169', nom: 'Rennes', c: '#000000' }, at: Date.parse('2026-10-31T17:27:00Z'),
          ml: { h: 2.8, a: 2.35, d: 3.65 }, hc: { L: 0.5, h: 1.57, a: 2.25 }, tot: { L: 2.5, o: 1.83, u: 2 }, bts: { o: 1.45, n: 2.75 }, teq: { h: [], a: [[2.5, 3.83], [2.5, 1.24]] },
          j: { 7: { n: 'Esteban Lepaul', k: 'a', o: { 230: [[null, 2.45]] } }, 8: { n: 'Boulaye Dia', k: 'a', o: { 230: [[null, 2.7]] } } }, f: { h: 1, a: 2 } };
        const c1 = window._g45ArchCarte(F, '401', '169').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), c2 = window._g45ArchCarte(F, '401', '').replace(/<[^>]+>/g, ' ');
        window._g45ArchS.ouv['401'] = true; const c3 = window._g45ArchCarte(F, '401', '169').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); window._g45ArchS.ouv['401'] = false;
        F.st = { 7: { n: 'Esteban Lepaul', k: 'a', s: { G: 1, A: 1 } }, 8: { n: 'Boulaye Dia', k: 'a', s: { TIT: 1 } } }; F.bu = [["55'", '7', '8', 'a', 'Esteban Lepaul Goal']];
        const c4 = window._g45ArchCarte(F, '401', '169').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), fe = window._g45ArchFeuille(F).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        /* 20261031i : 📄 PDF de la saison (équipe Rennes) */
        const pd = window._g45ArchPdfHtml([F], '169', 'Rennes', 'BET45 — Rennes — Ligue 1 2026-27').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        window.__archPdf = /Bilan Rennes : 1 V · 0 N · 0 D — 2 marqués, 1 encaissés/.test(pd) && /31\/10\/2026 · Nice 1 - 2 Rennes ✅ V/.test(pd) && /1 2,80 · N 3,65 · 2 2,35/.test(pd) && /Total 2,5 : \+ 1,83/.test(pd) && /Esteban Lepaul 2,45 ✅/.test(pd) && /55' Esteban Lepaul/.test(pd) && /Enregistrer en PDF/.test(pd) || pd.slice(0, 600);
        { const sv = window._g45ArchS.lg; window._g45ArchS.lg = 'fra.1'; const F2 = Object.assign({}, F, { lg: 'uefa.europa', t: F.t + 864e5, f: { h: 0, a: 0 } });
          const pe = window._g45ArchPdfHtml([F, F2], '169', 'Rennes', 'T').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); window._g45ArchS.lg = sv;
          if (!(/Bilan Rennes — Ligue 1 : 1 V/.test(pe) && /Bilan Rennes — Europe \(🥈 C3\) : 0 V · 1 N/.test(pe) && /🥈 C3 · Nice 0 - 0 Rennes 🟰 N/.test(pe))) window.__archPdf = 'Europe : ' + pe.slice(0, 500); }
        { const mh = (window._g45ArchMatchHtml(F) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');   /* 20261031u : bloc 📦 de la fenêtre d'un match fini */
          if (!(/Cotes d'avant-match/.test(mh) && /1 Nice 2,80 · N 3,65 · 2 Rennes 2,35/.test(mh) && /Buteur : Esteban Lepaul 2,45 ✅ · Boulaye Dia 2,70 ❌/.test(mh))) window.__archPdf = 'match : ' + mh.slice(0, 400); }
        delete F.st; delete F.bu;
        o.arch = (/Lepaul 2,45 ✅/.test(c4) && /Dia 2,70 ❌/.test(c4) && /55' Esteban Lepaul \(passe Boulaye Dia\) Rennes/.test(fe) && /31\/10 · @ Nice/.test(c1) && /1-2/.test(c1) && /Nice 2,80 Nul 3,65 Rennes 2,35/.test(c1) && /Esteban Lepaul 2,45/.test(c1) && /#1ed760;">1-2/.test(window._g45ArchCarte(F, '401', '169')) && /Nice – Rennes/.test(c2)
          && /Handicap/.test(c3) && /Buts de Rennes/.test(c3) && /2,5 plus de 3,83 moins de 1,24/.test(c3) && (window._G45_ARCH_LG || []).indexOf('nhl') >= 0) || c1.slice(0, 300) + ' || ' + c3.slice(0, 400); } catch (e) { o.arch = 'erreur : ' + e.message; } o.archPdf = window.__archPdf;
      /* 20261030e : critères 4 saisons NBA, onglet 👤 Joueurs à seuils (points 20 ou +, pts + reb + passes) */
      try { const C = window._g45Cr, ctx = { sp: 'basketball', lg: 'nba', id: '10' };
        C.data['Rockets T'] = { t: Date.now(), lg: 'nba', ligue: 'NBA', saisons: [{ an: 2026, ms: [['2026-10-22', 1, 110, 100, 0, 0, 'b1'], ['2026-10-24', 0, 99, 104, 0, 0, 'b2'], ['2026-10-26', 1, 120, 101, 0, 0, 'b3'], ['2026-10-28', 0, 115, 108, 0, 0, 'b4']] }] };
        localStorage.setItem('g45_jou_v4_basketball_nba_10_2026', JSON.stringify({ joueurs: { k1: { nom: 'Kevin Durant', tot: { pts: 79, pra: 110 } } }, parMatch: { b1: { pts: { k1: 24 }, reb: { k1: 5 }, ast: { k1: 4 } }, b2: { pts: { k1: 12 }, reb: { k1: 4 }, ast: { k1: 3 } }, b3: { pts: { k1: 31 }, reb: { k1: 8 }, ast: { k1: 6 } }, b4: {} }   /* 20261030f : pra recalculé (33 / 19 / 45) */, pres: { b1: ['k1'], b2: ['k1'], b3: ['k1'], b4: ['x'] }, n: 4 }));
        try { localStorage.setItem('g45_cr_tab', 'jou'); } catch (e) {}
        window._g45CrHtml('Rockets T', ctx); const cb = C.combos[C.a]; cb.jo = 'k1'; cb.jn = 'Kevin Durant'; cb.jm = 'pts'; cb.jmin = '1'; cb.res = '';
        const H1 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ');
        cb.jm = 'pra'; cb.jmin = '30'; const H2 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ');
        cb.jm = 'pts'; cb.jmin = '19.5'; cb.jsens = 'un'; const H3 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ');
        cb.jm = 'ra'; cb.jmin = '9.5'; cb.jsens = 'ov'; const H4 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ');   /* 20261030h : reb + passes 9 / 7 / 14 */
        window.__crBkHtml = window._g45CrHtml('Rockets T', ctx);
        /* 20261103o : 📋 match par match sous le 💶 (saison choisie) */
        { const sv = [cb.jm, cb.jmin, cb.jsens]; cb.jm = 'pts'; cb.jmin = '19.5'; cb.jsens = 'ov'; C.mpm = '2025-26'; const H5 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); C.mpm = '';
          const H6 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ');
          cb.jm = sv[0]; cb.jmin = sv[1]; cb.jsens = sv[2];
          var T5 = H5.replace(/<[^>]+>/g, '');   /* 20261216c : nouvel habillage (pastilles) → contrôle sur le texte */
          window.__crMpm = (/📋 Match par match/.test(H5) && /26\/10\s*🏠\s*[—…]\s*120-101\s*✅\s*31 pts/.test(T5) && /24\/10\s*✈️\s*[—…]\s*99-104\s*❌\s*12 pts/.test(T5) && /P2\s*Mise 2 € · cote 1,70/.test(T5) && /\+1,40 €/.test(T5) && /🏁 Série gagnée : \+0,40 €/.test(T5) && /Bilan de la saison/.test(H5) && !/Bilan de la saison/.test(H6)) || H5.slice(H5.indexOf('📋'), H5.indexOf('📋') + 600); }
        /* 20261216d : ⚖️ Plus ou moins ? (ligne + 2 cotes + mise → tableau + verdict) */
        { const sv = [cb.jm, cb.jmin, cb.jsens]; cb.jm = 'pts'; cb.jmin = '19.5'; cb.jsens = 'ov'; C.pm = C.pm || {}; C.pm[cb.jo + '|pts'] = { l: 19.5, cp: 2, cm: 1.5, mi: 10 };
          const H7 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); cb.jm = sv[0]; cb.jmin = sv[1]; cb.jsens = sv[2];
          window.__crPm = (H7.indexOf('Forme') < 0 && H7.indexOf('côté') < 0 && H7.indexOf('VALUE') < 0) ? H7.slice(H7.indexOf('⚖️ Plus ou moins'), H7.indexOf('⚖️ Plus ou moins') + 900) : (/⚖️ Plus ou moins \?/.test(H7) && /Plus de 19,5 Moins de 19,5/.test(H7) && /Il faut au moins 50 % \(cote 2,00\) 67 % \(cote 1,50\)/.test(H7) && /(💎|👍|👎) (PLUS|MOINS) à (2,00|1,50)/.test(H7) && /👎 (PLUS|MOINS) à .{4} : mauvais côté/.test(H7) && /🔟 \d+ derniers \d+\/\d+ · \d+ %/.test(H7.slice(H7.indexOf('⚖️ Plus ou moins')))) || H7.slice(H7.indexOf('⚖️ Plus ou moins'), H7.indexOf('⚖️ Plus ou moins') + 700); }
        /* 20261217b : 🛡️ Adversaire dans ⚖️ Plus ou moins ? (feuilles de match des archives, prochain match ESPN) — 12 équipes, T5 encaisse le plus */
        await new Promise((z) => setTimeout(z, 400));   /* lecture des archives lancée par les dessins précédents : attendue, sinon elle écrase la fausse */
          { const sv = [cb.jm, cb.jmin, cb.jsens], b0 = window._g45BxLire, p0 = window._g45BxProchain; cb.jm = 'reb'; cb.jmin = '9.5'; cb.jsens = 'ov'; C.pm[cb.jo + '|reb'] = { l: 9.5, cp: 1.9, cm: 1.9 }; C.bxD = {};
          const ms = []; for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) { const h = 'T' + i, a = 'T' + ((i + 1 + k) % 12), b = {}; b[h] = { REB: 40 + k, PTS: 100 }; b[a] = { REB: 30 + i, PTS: 100 }; ms.push({ id: 'x' + i + k, t: 1e12 + i * 10 + k, h, a, hn: 'Eq' + i, an: 'Eq' + ((i + 1 + k) % 12), b }); }
          window._g45BxLire = () => Promise.resolve({ ms, av: [] }); window._g45BxProchain = (id) => Promise.resolve(id === '10' ? { adv: 'T5', dom: false } : null);
          const B0 = window._g45BxClasser({ ms }, ['REB'], 'all').sort((x, y) => y.s - x.s);
          window._g45CrHtml('Rockets T', ctx); await new Promise((z) => setTimeout(z, 80)); window._g45CrHtml('Rockets T', ctx); await new Promise((z) => setTimeout(z, 80));
          const H8 = window._g45CrHtml('Rockets T', ctx).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), r5 = B0.findIndex((e) => e.id === 'T5') + 1;
          window._g45BxLire = b0; window._g45BxProchain = p0; cb.jm = sv[0]; cb.jmin = sv[1]; cb.jsens = sv[2]; C.bxD = {};
          window.__crAdv = (B0.length === 12 && r5 > 0 && new RegExp('🛡️ Adversaire .*Eq5 encaisse [\\d,]+ reb / match \\( ' + r5 + 'e? sur 12 , 1er = encaisse le plus\\)').test(H8) && /ses 10 derniers/.test(H8) && /→ (👍|👎|➖) [^→]*→ (bon pour|mauvais pour|ni pour ni contre) ton PLUS/.test(H8) /* 20261231f : verdict selon le sens */ && /prochain match \(✈️\)/.test(H8)) || (H8.indexOf('🛡️') >= 0 ? H8.slice(H8.indexOf('🛡️'), H8.indexOf('🛡️') + 500) : 'pas de 🛡️ : ' + H8.slice(H8.indexOf('⚖️ Plus'), H8.indexOf('⚖️ Plus') + 300)); }
        /* 20261101c : ➕ ajouter le joueur au mur depuis les critères */
        { const u0 = state.u.slice(), lv = C.lieu; C.lieu = 'dom'; const hb = window._g45CrHtml('Rockets T', ctx); window.g45CrAjoutMur(C.a); const uK = state.u.filter((x) => x.n === 'Kevin Durant')[0];
          const hd = window._g45CrHtml('Rockets T', ctx); state.u = u0; C.lieu = lv;
          window.__crAjout = (/Ajouter Kevin Durant au mur/.test(hb) && uK && uK.type === 'joueur' && uK.sport === '🏀' && uK.club === 'Rockets T' && /^Rockets T 🏠 reb \+ passes plus de 9,5$/.test(uK.note) && uK.ps && /déjà au mur/.test(hd)) || JSON.stringify({ uK, b: /Ajouter/.test(hb) }); }
        localStorage.removeItem('g45_jou_v4_basketball_nba_10_2026'); delete C.data['Rockets T']; C.nom = '';
        /* 20261101f : fenêtre de match foot — blocs pliés (bande ▸), Avant-match = groupe, sous-blocs pliés */
        try { const w = document.createElement('div'); document.body.appendChild(w);
          w.innerHTML = '<div><div><button onclick="g45SuiviBtn(this)">s</button></div><div><span>A</span></div><div><div>💰 Cotes</div><div>x</div></div><div><div>📊 Avant-match</div><div><div>🔮 Proba</div><div>p</div></div><div><div>⚔️ Face</div><div>f</div></div></div><div><button>IA</button></div></div>';
          window._g45PlPasse(w, 'T1'); const R = w.querySelectorAll('[data-g45plr]'), lab = [...R].map(x => x.firstChild.textContent).join('|');
          const fermé = [...w.querySelectorAll('[data-g45pl="1"]')].every(x => x.style.display === 'none');
          R[0].click(); const ouvre = R[0].nextSibling.style.display === '' && window._g45PlOuv.T1['🔮 Proba'] === 1;
          o.plier = (lab === '🔮 Proba|⚔️ Face|💰 Cotes' && fermé && ouvre && !!w.querySelector('[data-g45grp="co"]'))   /* 20261101q : rangé en groupes */ || JSON.stringify({ lab, fermé, ouvre }); w.remove(); } catch (e) { o.plier = 'erreur : ' + e.message; }
        try { let mx = 0; const it = setInterval(() => { mx = Math.max(mx, window._g45EspnFile().enVol); }, 10);
          const R = await Promise.all(Array.from({ length: 10 }, (_, i) => fetch('https://site.api.espn.com/apis/site/v2/sports/zz/lent?i=' + i).then(r => r.status)));
          clearInterval(it); o.fileEspn = (mx > 0 && mx <= 4 && R.every(x => x === 200) && window._g45EspnFile().enVol === 0) || JSON.stringify({ mx, R }); } catch (e) { o.fileEspn = 'erreur : ' + e.message; }
        try { const B = 'https://site.api.espn.com/apis/', r1 = await fetch(B + 'site/v2/sports/soccer/zz.9/scoreboard?dates=20261030-20261031&limit=400'), j1 = await r1.json();
          const j2 = await (await fetch(B + 'v2/sports/soccer/zz.9/standings?season=2026')).json(); let e3 = ''; try { await fetch(B + 'site/v2/sports/soccer/zz.9/summary?event=1'); } catch (e) { e3 = 'rejet'; } const j4 = await (await fetch(B + 'site/v2/sports/soccer/zz.9/summary?event=77&lang=fr')).json();
          o.miroir = (j1.events.map(e => e.id).join() === 'E1,E2,E3' && j1.leagues[0].id === '9' && j2.children[0].name === 'Z' && e3 === 'rejet' && j4.rosters[0].roster[0].athlete.displayName === 'A') || JSON.stringify([j1, j2, e3, j4]); localStorage.removeItem('g45_espn_hote'); } catch (e) { o.miroir = 'erreur : ' + e.message; }
        try { localStorage.removeItem('g45_espn_hote'); const j = await (await fetch('https://site.api.espn.com/apis/site/v2/sports/zz/bloque')).json();
          o.espnDeux = (j.via === 'web' && JSON.parse(localStorage.getItem('g45_espn_hote')).h === 'w') || JSON.stringify(j); localStorage.removeItem('g45_espn_hote'); } catch (e) { o.espnDeux = 'erreur : ' + e.message; }
        try { window._G45_ARCH_LG.push('zzr.1'); const g = await window._g45ArchLogFoot('zzr.1', '9', 2025), L = window._g45AbsTagLib; window._G45_ARCH_LG.pop();
          const h = window._g45ArchMatchHtml({ s: 'soccer', lg: 'zz.1', at: 0, h: { id: '1', nom: 'Lille' }, a: { id: '2', nom: 'Lens' }, f: { h: 1, a: 0 }, banc: [['3', 'Giroud', 'h']] }).replace(/<[^>]+>/g, ' ');
          o.absTag = (g && g.tags && g.tags.length === 1 && g.tags[0].t === 'A:O Knee Surgery' && g.gameLog.length === 2 && /absent – out, genou opéré/.test(L('A:O Knee Surgery')) && /sur le banc/.test(L('B'))
            && /choix du coach/.test(L("D:DNP-COACH'S DECISION")) && /SUR LE BANC/.test(h) && /Giroud/.test(h)) || JSON.stringify([g && g.tags, g && g.gameLog.length, L('A:O Knee Surgery'), h.slice(0, 200)]); } catch (e) { o.absTag = 'erreur : ' + e.message; }
        try { const T = window._g45CrClsJT(), SC = window._g45CrS.ctx; window._g45CrS.ctx = null; o.clsJ = (T.ok('but', { G: 1 }) && !T.ok('dbl', { G: 1 }) && T.ok('pas', { A: 1 }) && T.ok('dec', { A: 1 }) && !T.ok('tri', { G: 2 })
          && T.mode({ jo: '9', jn: 'X', jm: 'but' }) === true && T.mode({ jo: '9', jn: 'X', res: 'vqr', ou: 'un', L: 4.5 }) === false && T.mode({ jo: '9', jo2: '8' }) === false) || JSON.stringify([T.ok('but', { G: 1 }), T.ok('dbl', { G: 1 }), T.ok('pas', { A: 1 }), T.ok('dec', { A: 1 }), T.ok('tri', { G: 2 }), T.mode({ jo: '9', jn: 'X', jm: 'but' }), T.mode({ jo: '9', jn: 'X', res: 'vqr', ou: 'un', L: 4.5 }), T.mode({ jo: '9', jo2: '8' })]); window._g45CrS.ctx = SC; } catch (e) { o.clsJ = 'erreur : ' + e.message; }
        try { const pm0 = localStorage.getItem('g45_loi_pmax'), sp0 = window._g45LoiBilSansPm; localStorage.setItem('g45_loi_pmax', '6');   /* 20261217c : chaîne de montante vue malgré le filtre 6 max */
          const A = { sp: 'basketball', lg: 'nba', id: 'zz9', eq: 'Test', k: 'vq', lieu: 'tout', t: Date.parse('2026-12-03'), j: '2026-12-03', r: 0, fut: 200000, pire: 7, pa: 7, cours: 7, eid: 'e1' },
            B = { sp: 'basketball', lg: 'nba', id: 'zz9', eq: 'Test', k: 'vq', lieu: 'tout', t: Date.parse('2026-12-07'), j: '2026-12-07', r: 0, mo: 1, fut: 200000, pire: 7, pa: 7, cours: 1, eid: 'e2' };
          window._g45LoiBilSansPm = [B, A]; const L1 = [B]; window._g45LoiExclure(L1); const nc6 = B.nc;
          B.nc = 0; B.nf = 0; B.mo = 1; window._g45LoiBilSansPm = [B, A]; const A2 = Object.assign({}, A); const L0 = [B, A2]; localStorage.setItem('g45_loi_pmax', '0'); window._g45LoiExclure(L0);
          o.loiPm = (nc6 === 1 && B.nc === 1 && !('nc' in A && A.nc)) || JSON.stringify({ nc6, nc0: B.nc, A: A.nc });
          if (pm0 == null) localStorage.removeItem('g45_loi_pmax'); else localStorage.setItem('g45_loi_pmax', pm0); window._g45LoiBilSansPm = sp0; } catch (e) { o.loiPm = 'erreur : ' + e.message; }
      /* 20261218b : « MyMatch : Victoire + Mi-temps - Résultat » → victoire + mène à la pause */
      try { const c1 = window._g45SerCombo('MyMatch : Victoire + Mi-temps - Résultat', null, 'Bayern Munich'), c2 = window._g45SerCombo('Mène à la pause', null, 'Bayern Munich');
        const c3 = window._g45SerCombo('Bayern Munich mène à la mi-temps + Victoire', null, 'Bayern Munich'), c4 = window._g45SerCombo('Bayern Munich mène à la mi-temps', null, 'Werder'), c6 = window._g45SerCombo('Mi-temps - Résultat : Défaite + Défaite', null, 'Werder'), c7 = window._g45SerCombo('Mi-temps - Résultat : Victoire + Victoire', null, 'Bayern Munich'), c5 = window._g45SerCombo('Nul à la mi-temps', null, 'Bayern Munich');
        const sc = (t, n) => window._g45SerCombo(t, null, n || 'Bayern Munich');   /* 20261218g : écriture MT/FM */
        o.serMt = (c1 === 'MT/FM : Bayern Munich / Bayern Munich' && c2 === 'Mène à la pause' && c3 === 'MT/FM : Bayern Munich / Bayern Munich' && c4 === 'Mené à la pause' && c5 === 'Nul à la pause' && c6 === 'MT/FM : Adversaire / Adversaire' && c7 === 'MT/FM : Bayern Munich / Bayern Munich' && sc('bayern gagne a la mi temps et gagne le match') === 'MT/FM : Bayern Munich / Bayern Munich' && sc('MT/FM Bayern/Bayern') === 'MT/FM : Bayern Munich / Bayern Munich' && sc('MT/FM : Nul / Bayern') === 'MT/FM : Nul / Bayern Munich' && sc('MT/FM : Werder / Werder') === 'MT/FM : Adversaire / Adversaire' && sc('MT/FM : Bayern / Nul + Over 2.5') === 'MT/FM : Bayern Munich / Nul + Over 2.5') || JSON.stringify([c1, c2, c3, c4, c5, c6, c7, sc('MT/FM Bayern/Bayern'), sc('MT/FM : Nul / Bayern'), sc('MT/FM : Werder / Werder'), sc('MT/FM : Bayern / Nul + Over 2.5')]); } catch (e) { o.serMt = 'erreur : ' + e.message; }
      /* 20261218a : 🎯 objectif bankroll atteint → séries à P1 ; pari en cours (rz) perdu → la série reste à P1 */
      { const K = ['u', 'h', 'a', 'b', 'goal', 'objRz'], SV = {}; K.forEach(k => { SV[k] = state[k]; }); const cf = window.confirm, pr = window.prompt;
        const ch0 = window.Chart; if (!ch0) window.Chart = function () { return { destroy() {}, update() {}, data: {}, options: {} }; };
        try { window.confirm = () => true; window.prompt = () => '';
          state.u = [{ n: 'ZZ Test', s: 1, l: 3, sport: '🏒' }, { n: 'ZZ Deux', s: 1, l: 1 }]; state.h = [{ id: 'zzb1', n: 'ZZ Test', isS: true, m: 5, cote: 1.8, b: 'zz' }]; state.a = []; state.b = { zz: '1000' }; state.goal = 900; delete state.objRz;
          const H0 = window._g45ObjHtml(1000).replace(/<[^>]+>/g, ' '), H1 = window._g45ObjHtml(800).replace(/<[^>]+>/g, ' ');
          window.g45ObjRaz(); const l1 = state.u[0].l, rz = state.h[0].rz;
          window.result('zzb1', false); const l2 = state.u[0].l;
          o.objRaz = (/Objectif atteint/.test(H0) && /ZZ Test/.test(H0) && !/ZZ Deux/.test(H0) && /Remettre ma série à P1/.test(H0) && /Reste\s+100,00/.test(H1) && l1 === 1 && rz === 1 && l2 === 1 && state.objRz && state.objRz.n === 1)
            || JSON.stringify({ l1, rz, l2, H0: H0.slice(0, 300), H1: H1.slice(0, 200) });
        } catch (e) { o.objRaz = 'erreur : ' + e.message; }
        if (!ch0) delete window.Chart; window.confirm = cf; window.prompt = pr; K.forEach(k => { if (SV[k] === undefined) delete state[k]; else state[k] = SV[k]; }); }
        o.crPm = window.__crPm; o.crAdv = window.__crAdv; o.crAjout = window.__crAjout; o.crMpm = window.__crMpm; o.crBk = (/Kevin Durant points plus de 19,5/.test(H1) && /Plus de/.test(H1) && /2\/3/.test(H1) && /Kevin Durant pts \+ reb \+ passes plus de 29,5/.test(H2) && /2\/3/.test(H2) && /Kevin Durant points moins de 19,5/.test(H3) && /1\/3/.test(H3) && /Kevin Durant reb \+ passes plus de 9,5/.test(H4) && /1\/3/.test(H4)) || (H1.slice(-700) + ' ||| ' + H2.slice(-700)); } catch (e) { o.crBk = 'erreur : ' + e.message; }
      /* 20261022r : curseurs sports US — onglets ⏱️ Quart-temps et 🔁 Contexte */
      try { const P = (a, b, c, d) => [{ p: 1, v: a }, { p: 2, v: b }, { p: 3, v: c }, { p: 4, v: d }], n = Date.now();
        const L = [{ t: n - 20 * 864e5, dom: true, pour: 24, contre: 10, lp: P(7, 7, 3, 7), lc: P(0, 3, 7, 0) }, { t: n - 13 * 864e5, dom: false, pour: 17, contre: 20, lp: P(0, 10, 0, 7), lc: P(7, 3, 7, 3) },
          { t: n - 2 * 864e5, dom: true, pour: 30, contre: 27, lp: P(3, 7, 10, 10), lc: P(10, 7, 3, 7) }];
        const sv = localStorage.getItem('g45_sgc_tab'), CT = window._g45CursToujours; window._g45CursToujours = true;
        localStorage.setItem('g45_sgc_tab', 'qt'); const Hq = window._g45SgCursHtml(L, 'football', 'Rams').replace(/<[^>]+>/g, ' ');
        localStorage.setItem('g45_sgc_tab', 'ctx'); const Hc = window._g45SgCursHtml(L, 'football', 'Rams').replace(/<[^>]+>/g, ' ');
        if (sv == null) localStorage.removeItem('g45_sgc_tab'); else localStorage.setItem('g45_sgc_tab', sv); window._g45CursToujours = CT;
        o.sgQt = (/1er quart-temps/.test(Hq) && /Rams gagne le 1er quart-temps\s+1\/3/.test(Hq) && /remontée\)\s+1\/1/.test(Hq) && /Après une victoire\s+0\/1/.test(Hc) && /Après une défaite\s+1\/1/.test(Hc)) || (Hq + ' || ' + Hc).slice(0, 700); } catch (e) { o.sgQt = 'erreur : ' + e.message; }
      /* 20261022s : 🎯 TD / FG NFL (feuille ESPN scoringPlays → mémoire par match) */
      try { const F = window._g45TdFeuille({ header: { competitions: [{ competitors: [{ homeAway: 'home', team: { abbreviation: 'LAR' } }, { homeAway: 'away', team: { abbreviation: 'SF' } }] }] },
          scoringPlays: [{ type: { abbreviation: 'FG' }, team: { abbreviation: 'SF' } }, { type: { abbreviation: 'TD' }, team: { abbreviation: 'LAR' } }, { type: { abbreviation: 'TD' }, team: { abbreviation: 'SF' } }] });
        localStorage.setItem('g45nfltd1_td1', JSON.stringify(F)); localStorage.setItem('g45nfltd1_td2', JSON.stringify([3, 1, 2, 0, 'h', 'TD']));
        const n = Date.now(), L = [{ id: 'td1', t: n - 9 * 864e5, dom: true, pour: 7, contre: 10 }, { id: 'td2', t: n - 2 * 864e5, dom: false, pour: 13, contre: 27 }];
        const sv = localStorage.getItem('g45_sgc_tab'), CT = window._g45CursToujours; window._g45CursToujours = true; localStorage.setItem('g45_sgc_tab', 'td');
        const Ht = window._g45SgCursHtml(L, 'football', 'Rams').replace(/<[^>]+>/g, ' ');
        if (sv == null) localStorage.removeItem('g45_sgc_tab'); else localStorage.setItem('g45_sgc_tab', sv); window._g45CursToujours = CT; localStorage.removeItem('g45nfltd1_td1'); localStorage.removeItem('g45nfltd1_td2');
        o.sgTd = (JSON.stringify(F) === '[1,1,0,1,"a","FG"]' && /Touchdowns · 2 matchs/.test(Ht) && /Rams marque en premier\s+0\/2/.test(Ht) && /1er score = field goal\s+1\/2/.test(Ht)) || (JSON.stringify(F) + ' ' + Ht).slice(0, 600); } catch (e) { o.sgTd = 'erreur : ' + e.message; }
      /* 20261022c : octobre 2026 = période de test (hors totaux) */
      try { const to = Date.parse('2026-10-15T12:00:00Z'), tn = Date.parse('2026-11-15T12:00:00Z');
        const c1 = _g45TrOffCalc([{ t: to, r: 1, c: 2 }, { t: tn, r: 1, c: 2 }]); window._g45TrTestOk = true; const c2 = _g45TrOffCalc([{ t: to, r: 1, c: 2 }]); window._g45TrTestOk = false;
        o.trTest = (c1.n === 1 && c2.n === 1 && _g45TrEnTest(to) && !_g45TrEnTest(tn) && _g45TrTestVoit() === true) || JSON.stringify({ a: c1.n, b: c2.n }); } catch (e) { o.trTest = 'erreur : ' + e.message; }
      /* 20261022d : Bilans par mois */
      try { const O = window._g45TrOff, sv = O.j, st = O.t, sm = O.mois, sj = O.jour, sb = O.bilOuv;
        const T = (d, r, c) => ({ id: 'b' + d + r, sl: 'fra.1', t: Date.parse(d + 'T18:00:00Z'), h: 'A', a: 'B', m: 'Victoire A', k: '1', p: .6, c, d: 0, r });
        O.j = { t: [T('2026-10-10', 1, 2), T('2026-11-03', 1, 2), T('2026-11-04', 0, 1.8), T('2026-12-02', 1, 1.6)] }; O.t = Date.now(); O.mois = '2026-11'; O.jour = null; O.bilOuv = true;
        const HB = window._g45TrOffHtml().replace(/<[^>]+>/g, ' ');
        O.j = sv; O.t = st; O.mois = sm; O.jour = sj; O.bilOuv = sb;
        o.bilMois = (/Bilans par mois/.test(HB) && /Novembre/.test(HB) && /Décembre/.test(HB) && /Période de test/.test(HB) && /2 \/ 3 jugées/.test(HB)) || HB.slice(0, 500); } catch (e) { o.bilMois = 'erreur : ' + e.message; }
      o.state = typeof state !== 'undefined' && !!state;
      o.mur = !!document.querySelector('#t-dash, #dash, .g45-murcard, [id^="t-"]');
      /* Pari simple puis montante, sur un bookmaker approvisionné. */
      try {
        window.alert = () => {}; window.confirm = () => true; window.prompt = () => '';
        const bk = document.getElementById('n-book'); const b = bk && bk.options.length ? bk.value : 'piwi';
        state.b = state.b || {}; state.b[b] = 1000;
        const avant = (state.h || []).length;
        document.getElementById('n-team').value = 'Test FC'; document.getElementById('n-analysis').value = 'Essai';
        document.getElementById('n-mise').value = '1'; document.getElementById('n-cote').value = '1.5';
        document.getElementById('n-joueur').value = 'Joueur Test';
        pari(false);
        o.pariSimple = state.h.length === avant + 1 && state.h[0].joueur === 'Joueur Test';
        if (o.pariSimple) state.h.shift();
        /* 20261202n : même pari simple réparti sur 2 tickets (2 books) → UN pari, débit par book */
        { const opt = [].map.call(bk.options, o2 => o2.value), b2 = opt.filter(v => v !== b)[0];
          o.rpRan = !!b2; if (b2) { state.b[b] = 1000; state.b[b2] = 1000; window.g45RpOuvrir('n'); window.g45RpMaj('n', 0, 'm', '10'); window.g45RpMaj('n', 0, 'c', '1,6'); window.g45RpMaj('n', 1, 'b', b2); window.g45RpMaj('n', 1, 'm', '5'); window.g45RpMaj('n', 1, 'c', '1,5');
            const box = document.getElementById('g45rp-n'), Tb = box ? box.textContent : '', av2 = state.h.length;
            document.getElementById('n-team').value = 'Test FC'; document.getElementById('n-analysis').value = 'Essai'; pari(false); const P = state.h[0];
            const ok2 = state.h.length === av2 + 1 && P.m === 15 && Math.abs(P.cote * 15 - 23.5) < 1e-6 && P.rp && P.rp.length === 2 && +state.b[b] === 990 && +state.b[b2] === 995 && /cote moyenne/.test(Tb) && !window._g45RpL.n;
            if (ok2) state.h.shift(); else o.pariSimple = 'répartition : ' + JSON.stringify({ n: state.h.length - av2, m: P && P.m, rp: P && P.rp, sb: state.b[b], sb2: state.b[b2], Tb: Tb.slice(0, 80) }); } }
      } catch (e) { o.pariSimple = 'erreur : ' + e.message; }
      try {
        state.u = state.u && state.u.length ? state.u : [{ n: 'Test FC', l: 1 }];
        const cu = document.getElementById('c-unit'); if (cu && cu.tagName === 'SELECT' && !cu.options.length) cu.innerHTML = '<option>' + state.u[0].n + '</option>';
        cu.value = state.u[0].n;
        const cb = document.getElementById('c-book'); state.b[cb.value] = 1000;
        document.getElementById('c-mise').value = '1';
        const avant = state.h.length; pari(true);
        o.montante = state.h.length === avant + 1;
        if (o.montante) state.h.shift();
        /* 20261106g : ⚖️ Engager en Fibonacci → pari « méthode » (hors montante), paliers à part */
        { window.Chart = window.Chart || function () { return { destroy() {}, update() {}, data: { datasets: [] }, options: {} }; };
          const u0 = state.u[0], lc0 = JSON.stringify(u0.lc || {}), l0 = u0.l, pr = window.prompt; window.prompt = () => ''; try {
          const li = document.getElementById('c-lieu'); if (li) li.value = 'dom';
          window.g45EngMeth('fib'); const T = window._g45MethEngT, mz = document.getElementById('c-mise').value;
          const k0 = state.h.length; pari(true); const bF = state.h[0];
          const okP = state.h.length === k0 + 1 && bF.meth === 'fib' && bF.isS === false && bF.mp === 1 && /Fibonacci F1/.test(bF.notes || '');
          result(bF.id, false); const p2 = T.palM(u0, 'fib', bF.mk);
          pari(true); const b2 = state.h[0]; result(b2.id, false); pari(true); const b3 = state.h[0]; const m3 = b3.m; result(b3.id, true); const pAp = T.palM(u0, 'fib', bF.mk);
          window.__methEng = (okP && p2 === 2 && pAp === 1 && m3 === 2 * +mz && b2.mp === 2 && b3.mp === 3 && JSON.stringify(u0.lc || {}) === lc0 && u0.l === l0 && +mz > 0) || JSON.stringify({ okP, p2, pAp, mp: [bF.mp, b2.mp, b3.mp], m3, lm: u0.lm, mz, notes: bF.notes });
          [bF, b2, b3].forEach((x) => { const i = state.a.indexOf(state.a.filter((y) => y.id === x.id)[0]); if (i >= 0) state.a.splice(i, 1); });
          } catch (e) { window.__methEng = 'erreur : ' + e.message; } finally { delete u0.lm; window.g45EngMeth('mont'); window.prompt = pr; } }
      } catch (e) { o.montante = 'erreur : ' + e.message; }
      try { render(); o.render = true; } catch (e) { o.render = 'erreur : ' + e.message; }
      /* Fenêtre de match hors foot, sur un résumé ESPN minimal. */
      try {
        const w = document.createElement('div'); document.body.appendChild(w);
        await _renderGenericDetail(w, 'basketball', 'nba', '1');
        o.fenetre = w.innerHTML.length > 0;
      } catch (e) { o.fenetre = 'erreur : ' + e.message; }
      try { o.outils = !!document.getElementById('t-outils'); if (typeof _g45SanteAfficher === 'function') { _g45SanteAfficher(); o.sante = !!document.getElementById('g45-sante'); } } catch (e) { o.outils = 'erreur : ' + e.message; }
      /* Fonctions pures : règlement semi-automatique (règles du Worker). */
      try {
        o.verdict = [_g45AvPari('Victoire', true, 2, 1) === true, _g45AvPari('Over 2.5', null, 1, 0) === false,
                     _g45AvPari('Buteur', true, 2, 1) === null, _g45AvPari('Victoire', null, 2, 1) === null].every(Boolean);
      } catch (e) { o.verdict = 'erreur : ' + e.message; }
      /* Avis IA (29/09/2026) : bloc « Accord des IA » et mise en forme d'un avis. */
      try {
        const av = (p) => ({ lbl: 'X', col: '#fff', txt: '🎯 PRONOSTIC : ' + p + ' — 2-1\n💎 VALEUR : BTS Oui' });
        const acc = _g45IaAccord([av('1 (Real)'), av('1 (Real Madrid)'), av('X (nul)')]);
        o.avisIa = /1 \(Real\) : 2 IA/.test(acc.replace(/<[^>]+>/g, '')) && /Majorité/.test(acc)
          && /<b[^>]*>🎯 PRONOSTIC :<\/b>/.test(_g45IaTexteHtml('🎯 PRONOSTIC : 1')) && typeof _g45IaFaitsEcran === 'function' && typeof _g45IaFaitsGen === 'function';
      } catch (e) { o.avisIa = 'erreur : ' + e.message; }
      /* Radars (30/09/2026) : VS équipes (moyennes + radar SVG) et radar joueur par 90 min. */
      try {
        const L = [{ id: 'a', t: 1, h: '1', a: '2', hg: 2, ag: 1, sh: [12, 5, 6, 55, 10], sa: [8, 3, 4, 45, 12], f: 1, b: [['1', 10], ['2', 30], ['1', 60]], mh: 1, ma: 1 },
                   { id: 'b', t: 2, h: '3', a: '1', hg: 0, ag: 0, sh: [9, 2, 3, 50, 11], sa: [10, 4, 5, 50, 9], f: 1, b: [], mh: 0, ma: 0 }];
        const g = _g45VsAgg(_g45VsSiens(L, '1'), '1');
        const svg = _g45VsRadar(g, _g45VsAgg(_g45VsSiens(L, '3'), '3'), _g45VsBornes([L]));
        const S = { minutes: 180, totalGoals: 2, shotsOnTarget: 3, _tirs: 6, touches: 60, accuratePasses: 40, passPct: 0.8, duelsWon: 6, duels: 10 };
        const v = _g45RadVals(S, 'att');
        o.radars = g.n === 2 && g.bm === 1 && g.ti === 11 && g.pos === 52.5 && g.prem === 50 && (svg.match(/<polygon/g) || []).length === 2
          && !/NaN/.test(svg) && v[0] === 1 && v[1] === 3 && /<polygon/.test(_g45RadSvg('att', v, null)) && typeof g45RadOuvrir === 'function'
          && _g45VjVals({ points: 700, gamesPlayed: 70, _gp: 70, totalRebounds: 350, 'pitching.ERA': 3 }, 'nba')[0] === 10 && _g45VjVals({ 'pitching.ERA': 3.1, _gp: 20 }, 'mlbL')[0] === 3.1
          && _g45VjGabPoste('hockey', 'G') === 'nhlG' && _g45VjGabPoste('football', 'WR') === 'nflWR' && typeof g45VsBascule === 'function'
          && _g45VeVals({ 'offensive.avgPoints': 113.4, _gp: 71, _R: { j: 71, v: 52, bp: 8150, bc: 7550 } }, 'basketball')[0] === 113.4 && typeof g45VeEquipe === 'function' && typeof _g45VsAfficher === 'function'
          && (function () { var D = _g45AmCalc([{ equipe: '1', xg: 0.4, but: true, min: "23'", periode: 1, qui: 'A' }, { equipe: '2', xg: 0.2, min: "50'", periode: 2, qui: 'B' }], { header: { competitions: [{ status: { type: { state: 'post' } }, competitors: [{ homeAway: 'home', score: '1', team: { id: '1' } }, { homeAway: 'away', score: '0', team: { id: '2' } }] }] } }); return D.xh === 0.4 && D.buts.length === 1 && /<svg/.test(_g45AmHtml(D, 'x')); })()
          && /Balle 1/.test(_g45LiveMlbHtml({ header: { competitions: [{ status: { type: { state: 'in', shortDetail: 'Bot 6th' } }, competitors: [] }] }, situation: { balls: 1, strikes: 0, outs: 0, lastPlay: { id: 'z' } }, plays: [{ id: 'z', text: 'Pitch 1 : Ball 1' }] }))
          && _g45RadDevine({}, 'G') === 'gk' && _g45RadDevine({ saves: 3 }, '') === 'gk' && _g45RadDevine({}, 'CB') === 'def'
          && (function () { var v = _g45RadVals({ minutes: 360, appearances: 4, saves: 13, goalsConceded: 2, cleanSheet: 2, passPct: 0.89 }, 'gk'); return Math.round(v[1]) === 87 && v[2] === 0.5 && v[3] === 50 && !/NaN/.test(_g45RadSvg('gk', v, null)); })()
          && _g45T14Slug('Stade Toulousain') === 'toulouse' && _g45T14Slug('RC Toulon') === 'toulon' && _g45T14Slug('Racing 92') === 'racing-92' && _g45T14Slug('Leinster') === null
          && (function () { var P = _g45T14Lire('<a class="player-block"><img class="player-block__player-img" src="https://cdn.lnr.fr/j/photoFull.ab"><img class="player-block__country" alt="France" src="f.svg"><div class="player-block__name">A B</div><div class="player-block__position">Arrière</div><div class="player-block__statistics">3 matches joués 240 minutes jouées 27 points marqués</div></a>'); return P.length === 1 && P[0].m === 3 && P[0].mi === 240 && P[0].pt === 27 && P[0].pays === 'France'; })()
          && G45_SPORTS.filter(function (x) { return x.key === 'rugby'; })[0].groups[0].leagues.some(function (l) { return l.slug === 'prod2'; }) && typeof loadCompetTab._g45Pd2 !== 'undefined'
          && (function () { var C = _g45Pd2Classement('<div class="ranking ranking--full"><div class="table-line table-line--ranking-fixed"> 1 </div><div class="table-line table-line--ranking-scrollable"><div>Oyonnax</div><div>23</div><div>5</div><div>5</div><div>0</div><div>0</div><div>3</div><div>205</div><div>115</div><div>+90</div><div>V V V V V</div><div>x</div></div></div>');
              var J = _g45Pd2Journee('<div class="match-calendar-line"><div class="club-line"><a class="club-line__name">A</a></div><div class="match-line__score-wrapper">41 - 26</div><div class="club-line"><a class="club-line__name">B</a></div></div>');
              return C && C[0].r === 1 && C[0].p === '23' && C[0].fo === 'VVVVV' && J && J[0].sh === 41 && J[0].a.n === 'B'; })()
          && (function () { var D = _g45Pd2Feuille('<header-timeline :game-facts=\'[{"type":"Point","subtype":"Essai","club":"home","period":1,"minute":13,"score":[7,0],"player":{"firstName":"Yanis","lastName":"Charcosset"}}]\'></header-timeline>', '<players-ranking :ranking=\'[{"player":{"name":"V. A"},"nbPoints":"5"}]\'></players-ranking>');
              return D && D.F[0].j === 'Y. Charcosset' && D.F[0].sc[0] === 7 && D.J[0][0].pt === '5'; })()
          && (function () { var E = _g45Pd2Equipes([{ h: { n: 'Brive' }, a: { n: 'Dax' }, sh: 24, sa: 21 }, { h: { n: 'Oyo' }, a: { n: 'Brive' }, sh: 30, sa: 10 }], 'g', 0);
              var d = E.filter(function (e) { return e.n === 'Dax'; })[0], o = E.filter(function (e) { return e.n === 'Oyo'; })[0];
              return d.bd === 1 && o.v12 === 1 && _g45Pd2Val(o, 'pts', 0) === 30 && _g45Pd2Val(d, 'pv', 0) === 0; })()
          && _g45LiveType('Take On') === 'Dribble'
          && (function () { var e = function (c, s) { return { club: { code: c, name: c }, score: s, partials: {} }; };
              var g = [{ gameCode: 1, round: 1, phaseType: { code: 'RS' }, played: true, utcDate: '2026-10-01T18:00:00Z', local: e('A', 80), road: e('B', 70) }].map(_g45ElCompact);
              var L = _g45ElClassement(g); return L.length === 2 && L[0].n === 'A' && L[0].v === 1 && L[1].d === 1 && /Journée 1/.test(_g45ElJourneesHtml(g)); })()
          && (function () { var B = _g45ButsSeq([{ t: '1', ty: 'Goal Kick', x: 3, y: 50, x2: 20, y2: 40, nm: 'A Gardien', c: "10'" }, { t: '1', ty: 'Pass', x: 20, y: 40, x2: 90, y2: 50, nm: 'B Milieu', c: "10'" },
              { t: '1', ty: 'Goal', x: 90, y: 50, x2: 100, y2: 50, nm: 'C Buteur', c: "10'", sc: 1, tx: 'Goal! X 1, Y 0. C Buteur (X) right footed shot.' }, { t: '1', ty: 'Assist', x: null, nm: 'B Milieu', c: "10'", as: 1 }], '1', '2');
              return B.length === 1 && B[0].seq.length === 3 && B[0].nom === 'C Buteur' && B[0].pas === 'B Milieu' && B[0].sH === 1; })()
          && (function () { var c = _g45ChCanvas([{ x: 38, y: 80 }, { x: 38, y: 80 }]); if (!c) return false; var px = c.getContext('2d').getImageData(120, 41, 1, 1).data; return px[0] > 230 && px[1] < 120; })()
          && /59,4 %/.test(_g45WpBloc({ header: { competitions: [{ status: { type: { state: 'post' } } }] }, winprobability: [{ homeWinPercentage: 0.5, playId: 'a' }, { homeWinPercentage: 0.594, playId: 'b' }] }, 'sm', 'A', 'B', 'baseball', 'mlb'));
      } catch (e) { o.radars = 'erreur : ' + e.message; }
      /* 20261001s — KBO (mykbostats) : lecture des pages (formes SONDÉES par Antoine) + rendu du classement. */
      try {
        const W = _g45KboSemaine('<section class="ds-schedule-day"><a id="game-line-1" href="/games/1-NC-vs-Doosan-20260930" data-game-datetime="2026-09-30T09:30:00Z"><div><div><div><img src="/assets/images/team-logos-alt/nc.png"><span>NC<span> Dinos</span></span><span>5</span></div><div><img src="/assets/images/team-logos-alt/doosan.png"><span>Doosan<span> Bears</span></span><span>6</span></div></div><div><div><span>Final</span></div></div></div></a></section><a href="/schedule/week_of/2026-09-22">p</a><a href="/schedule/week_of/2026-10-06">n</a>');
        const sb = ['', '1', '2', '3', '4', '5', '6', '7', '8', '9', '', 'R', 'H', 'E', 'B'].map(x => '<div class="header">' + x + '</div>').join('')
          + '<div class="team">NC Dinos</div>' + ['0', '0', '0', '0', '3', '0', '0', '1', '1', '', '5', '15', '1', '3'].map(x => '<div>' + x + '</div>').join('')
          + '<div class="team">Doosan Bears</div>' + ['0', '1', '0', '0', '0', '2', '0', '0', '3', '', '6', '9', '0', '2'].map(x => '<div>' + x + '</div>').join('');
        const F = _g45KboFeuille('<p>September 30, 2026 6:30pm · Jamsil Baseball Stadium</p><span>62–72–2 · 6th</span><div class="scoreboard">' + sb + '</div>'
          + '<table><tr><th></th><th>NC</th><th>Pos</th><th>BA</th><th>AB</th><th>R</th><th>H</th><th>HR</th><th>RBI</th><th>BB</th><th>SO</th><th>HBP</th></tr><tr><td>1</td><td>Kim Ju-won #7</td><td>SS</td><td>.288</td><td>4</td><td>0</td><td>2</td><td>0</td><td>1</td><td>0</td><td>1</td><td>0</td></tr></table>'
          + '<table><tr><th>NC</th><th>ERA</th><th>IP</th><th>NP</th><th>R</th><th>ER</th><th>H</th><th>HR</th><th>SO</th><th>BB</th><th>HB</th><th>GS</th></tr><tr><td>Thompson #3</td><td>3.00</td><td>6</td><td>98</td><td>2</td><td>2</td><td>7</td><td>1</td><td>5</td><td>2</td><td>0</td><td>53</td></tr></table>'
          + '<table><tr><td>Deciding Hit</td><td>Kang Seung-ho (9th inning)</td></tr></table>');
        const C = _g45KboClassement('<table><tr><th>Rank / Team</th><th>W</th><th>L</th><th>D</th><th>PCT</th><th>GB</th><th>STRK</th><th>L10</th></tr><tr><td>1</td><td><a href="/teams/22-KT-Wiz"><img src="/assets/images/team-logos-alt/kt.png">KT<span>Wiz</span></a></td><td>83</td><td>49</td><td>4</td><td>.629</td><td>0.0</td><td>3W</td><td>7W 0D 3L</td></tr></table>');
        const L = _g45KboLeaders('<table><tr><th>Rank / Player</th><th>Team</th><th>HR</th><th>HR/G</th></tr><tr><td>1</td><td>Kim Do-yeong</td><td>Kia Tigers</td><td>41</td><td>0.33</td></tr></table>');
        const E = _g45KboEquipe('<table><tr><th>Pitchers</th><th>ERA</th><th>WHIP</th><th>IP</th><th>SO</th><th>BB</th><th>K/BB</th><th>Age / DOB</th></tr><tr><td><a href="/players/950"><img data-player-photo src="/photos/player/950/1.jpg"></a><a href="/players/950">Logan Allen</a> <span>#43 · SP · LHP</span></td><td>3.93</td><td>1.46</td><td>84 ⅔</td><td>69</td><td>27</td><td>0.39</td><td>29</td><td>1997-05-23</td></tr></table>');
        localStorage.setItem('g45kbo1_cls', JSON.stringify({ d: C, x: Date.now() + 6e5 }));
        const z = document.createElement('div'); document.body.appendChild(z);
        _g45Kbo.vue = 'c'; await _g45KboRendre(z);
        o.kbo = W && W.M.length === 1 && W.M[0].a.n === 'NC Dinos' && W.M[0].h.s === 6 && _g45KboEtat(W.M[0]) === 'fin' && W.prev === '/schedule/week_of/2026-09-22' && W.next === '/schedule/week_of/2026-10-06'
          && F && F.ls.r.length === 2 && F.ls.r[0][11] === '5' && F.bat[0].r[0].n === 'Kim Ju-won #7' && F.bat[0].r[0].v.H === '2' && F.pit[0].r[0].v.SO === '5' && F.no.length === 1 && F.st === 'Jamsil Baseball Stadium' && F.rec[0].rg === 6
          && C && C[0].n === 'KT Wiz' && C[0].w === '83' && C[0].se === '3 V' && C[0].l10 === '7 V 0 N 3 D' && /mykbostats\.com\/assets/.test(C[0].l)
          && L && L.k === 'HR' && L.r[0].x === '41' && L.r[0].eq === 'Kia Tigers' && E && E.p[0].n === 'Logan Allen' && E.p[0].po === 'SP' && E.p[0].v.ERA === '3.93' && /mykbostats\.com\/photos\/player\/950/.test(E.p[0].ph) && /Logan Allen/.test(E.p[0].n)
          && String(_g45KboAnsLire('<select id="stats_year"><option value="2024">2024</option><option value="2026">2026</option></select>')) === '2026,2024'
          && (function () { var P = _g45KboClsDepuisSplits([{ n: 'Kia Tigers', v: { W: '87', L: '55', D: '2', 'W%': '.613' } }, { n: 'Samsung Lions', v: { W: '78', L: '64', D: '2' } }], C); return P[0].n === 'Kia Tigers' && P[1].gb === '9.0' && P[1].pct === '.549'; })()
          && /KT Wiz/.test(z.innerHTML) && /83/.test(z.innerHTML) && !/NaN|undefined/.test(z.innerHTML)
          && G45_SPORTS.filter(function (x) { return x.key === 'baseball'; })[0].groups[0].leagues.some(function (l) { return l.slug === 'kbo'; }) && loadCompetTab._g45Kbo === true && loadCompetTab._g45Pd2 === true
          || JSON.stringify({ W: W && W.M[0], prev: W && W.prev, F: F && { ls: F.ls, b: F.bat[0], st: F.st, rec: F.rec }, C, L, E }).slice(0, 900);
        z.remove(); localStorage.removeItem('g45kbo1_cls');
        /* 20261231d : 🛡️ Adversaire dans « Ton pari » : verdict selon le sens du pari (12 fausses équipes, « Passoire » encaisse le plus) */
        try { const bxF = window._g45BxLire; const ms = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const b = {}; b['T' + i] = { REB: 40 }; b['X'] = { REB: 40 + (11 - i) }; ms.push({ id: i + '-' + j, t: j, h: 'T' + i, a: 'X', hn: i === 0 ? 'Passoire City' : 'Eq ' + i, an: 'Ixe', b }); }
          _g45BxLire = window._g45BxLire = () => Promise.resolve({ ms, av: [] });
          const mk = (lab) => ({ u: { type: 'joueur', sport: '🏀' }, nom: 'Rudy Gobert', lab, adv: 'Passoire City', date: '' });
          window._g45TkAdvJ(mk('Rudy Gobert 11 rebonds max')); await new Promise((z) => setTimeout(z, 300));
          const aM = window._g45TkAdvJ(mk('Rudy Gobert 11 rebonds max')).replace(/<[^>]+>/g, ' '), aP = window._g45TkAdvJ(mk('Rudy Gobert plus de 10,5 rebonds')).replace(/<[^>]+>/g, ' ');
          _g45BxLire = window._g45BxLire = bxF;
          o.advJ = (/1er sur 13/.test(aM) && /👎 contre ton pari/.test(aM) && /MOINS de 11,5/.test(aM) && /👍 pour ton pari/.test(aP)) || (aM + ' | ' + aP).slice(0, 500);
        } catch (e) { o.advJ = 'ERR ' + e.message; }
        /* 20261231i : ➡️ Prochain match des critères (données posées en mémoire : prochain match, archives, 🛡️) */
        try { const T = window._g45PmT, now = Date.now(), ya = (function () { const d = new Date(), y = d.getMonth() + 1 >= 7 ? d.getFullYear() : d.getFullYear() - 1; return y + '-' + String(y + 1).slice(2); })();
          const M = [], J = []; for (let i = 0; i < 12; i++) { const t = now - (12 - i) * 2 * 864e5; M.push({ s: ya, t, eid: 'e' + i, dom: i % 2 === 0, moi: i < 7 ? 110 : 90, lui: 100, adv: i % 3 === 0 ? '7' : '9' }); J.push({ s: ya, t, dom: i % 2 === 0, adv: i % 3 === 0 ? '7' : '9', v: i % 3 === 0 ? 14 : 8 }); }
          T.PMD['16|3032976|reb'] = { t: now, R: { nx: { t: now + 864e5, dom: true, moi: { id: '16', nom: 'Minnesota Timberwolves', court: 'Timberwolves', logo: '' }, adv: { id: '7', nom: 'Denver Nuggets', court: 'Nuggets', logo: '' } }, M, SA: [ya], J } };
          const ms = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { const b = {}, hI = i === 0 ? '7' : 'T' + i; b[hI] = { REB: 40, PTS: 100 }; b['X'] = { REB: 40 + (11 - i), PTS: 100 + (11 - i) }; ms.push({ id: i + '-' + j, t: j, h: hI, a: 'X', hn: 'Eq ' + i, an: 'Ixe', b }); }
          const sa = typeof window._g45BxSaison === 'function' ? window._g45BxSaison(now) : ya; T.PMD['bx|' + sa] = { ms, av: [] };
          window.g45PmLi('16', 'g');
          const pmT = T.html({ cid: '16', sp: 'basketball', lg: 'nba', jo: '3032976', jn: 'Rudy Gobert', jm: 'reb', js: 'un', jl: '11.5' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
          o.pm = (/Timberwolves contre Denver Nuggets/.test(pmT) && /Forme : 5 V – 5 D sur les 10 derniers/.test(pmT) && /Face à Nuggets .*: 3 V – 1 D/.test(pmT) && /Contre Nuggets 🌍 : 14 · 14 · 14 · 14 → moyenne 14,0/.test(pmT) && /✅ 0 \/ 4/.test(pmT) && /👎 mauvais pour ton MOINS/.test(pmT) && !/NaN|undefined/.test(pmT) && (window.g45PmLi('16', 'h'), /Face à Nuggets 🏠 à domicile .*: 2 V – 0 D/.test(T.html({ cid: '16', sp: 'basketball', lg: 'nba', jo: '3032976', jn: 'Rudy Gobert', jm: 'reb', js: 'un', jl: '11.5' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')))) || pmT.slice(0, 700);
        } catch (e) { o.pm = 'ERR ' + e.message; }
        /* 20270102e : 🧠 les 3 avis IA dans le Prochain match (bouton seulement si le match ESPN est connu, KHL jamais) */
        try { const T = window._g45PmT, k = '16|3032976|reb', R0 = T.PMD[k].R, cf = { cid: '16', sp: 'basketball', lg: 'nba', jo: '3032976', jn: 'Rudy Gobert', jm: 'reb', js: 'un', jl: '11.5' };
          const sans = T.html(cf); R0.nx.eid = '401999'; const avec = T.html(cf); delete R0.nx.eid;
          o.pmIa = !/g45pmia-/.test(sans) && /g45PmIa\(this\)/.test(avec) && /data-fn="u"/.test(avec) && typeof window.g45PmIa === 'function' && /data-box="g45pmia-401999"/.test(avec) && /data-h="Minnesota Timberwolves"/.test(avec) && /data-a="Denver Nuggets"/.test(avec) && /Les 3 avis IA du prochain match/.test(avec) && /data-x="Du point de vue de Minnesota Timberwolves \(reçoit\) : [^"]*Forme : 5 V – 5 D sur les 10 derniers[^"]*Face à Nuggets/.test(avec) && !/data-x="[^"]*[<>]/.test(avec) && /data-x="[^"]*\|\| JOUEUR ET EFFECTIF \(Rudy Gobert\) : [^"]*Contre Nuggets/.test(avec) && !/\u0001/.test(avec) && (window.__pmX = (avec.match(/data-x="([^"]*)"/) || [])[1], true) || ('sans=' + /g45pmia-/.test(sans) + ' avec=' + avec.slice(0, 200));
        } catch (e) { o.pmIa = 'ERR ' + e.message; }
        /* 20261231m : autres sports (tiers facile / dur, saisons civiles MLB / Brésil, archives foot) */
        try { const T = window._g45PmT; o.pmSp = (T.tiers(3, 32) === 'f' && T.tiers(25, 32) === 'd' && T.tiers(16, 32) === 'm' && T.tiers(6, 18) === 'f' && T.tiers(13, 18) === 'd' && T.tiers(10, 30) === 'f' && T.tiers(21, 30) === 'd'
          && /^\d{4}$/.test(T.saisons({ sp: 'baseball', lg: 'mlb' })[0]) && /^\d{4}$/.test(T.saisons({ sp: 'soccer', lg: 'bra.1' })[0]) && /^\d{4}-\d\d$/.test(T.saisons({ sp: 'hockey', lg: 'nhl' })[0])
          && T.C({ sp: 'soccer', lg: 'fra.1' }).b === 'cotes/foot/fra.1/' && T.C({ sp: 'hockey' }).J.p.join() === 'G,A' && T.C({ sp: 'rugby', lg: '270559' }).b === 'cotes/rugby/270559/' && T.C({ sp: 'rugby-league', lg: '3' }).b === 'cotes/rugby-xiii/3/' && T.C({ sp: 'basketball', lg: 'nbl' }).b === 'cotes/basket/nbl/' && T.C({ sp: 'hockey', lg: 'khl' }).b === 'cotes/hockey/khl/' && /^\d{4}$/.test(T.saisons({ sp: 'rugby-league', lg: '3' })[0]) && /^\d{4}-\d\d$/.test(T.saisons({ sp: 'rugby', lg: '270559' })[0])) || 'faux'; } catch (e) { o.pmSp = 'ERR ' + e.message; }
        /* 20261231b : 🇦🇺 NBL (basket australien) : tuile + saison « 2026-27 » + classement ESPN à children [] vide */
        o.nbl = (G45_SPORTS.filter(function (x) { return x.key === 'basketball'; })[0].groups[0].leagues.some(function (l) { return l.slug === 'nbl' && l.name === 'NBL'; })
          && _g45SgLabel('nbl', 2027) === '2026-27' && /Kings/.test(g45RenderStandings({ children: [], standings: { entries: [{ team: { displayName: 'Sydney Kings', shortDisplayName: 'Kings', id: '9' }, stats: [{ name: 'wins', value: 14 }, { name: 'losses', value: 8 }] }] } }, 2027, 'basketball', 'nbl'))) || 'nbl KO';
        /* 20261001y — équipes Euroleague / Pro A du mur : reconnaissance du nom + branchements du panneau Saisons */
        if (o.kbo === true && !(_g45EbCorrespond('ASVEL', ['LDLC ASVEL Villeurbanne', 'ASVEL']) && _g45EbCorrespond('ldlc asvel', ['ASVEL', 'LDLC ASVEL'])
          && !_g45EbCorrespond('Real Madrid', ['AS Monaco', 'Monaco']) && !_g45EbCorrespond('', ['x'])
          && (function () { var F = _g45ElFeuilleLire({ local: { coach: { name: 'POUPET, PIERRE' }, players: [{ player: { person: { name: 'DE COLO, NANDO' } }, stats: { timePlayed: 1500, points: 14, startFive: true, fieldGoalsMade3: 2, fieldGoalsAttempted3: 5 } }], total: {} }, road: { players: [], total: { points: 70 } } });
              return F && F.h.P[0].n === 'Nando De Colo' && F.h.P[0].mi === 25 && F.h.P[0].d5 && F.h.T.m3 === 2 && F.h.T.a3 === 5 && F.h.co === 'Pierre Poupet'; })()
          && typeof g45ElFiche === 'function'
          && loadTeamSaisons._g45Eb === true && _g45CompetMatchs._g45Eb === true && _g45SgMatch._g45Eb === true)) o.kbo = 'équipes Euroleague / Pro A : reconnaissance ou branchement KO';
        /* 20261001v — stats Euroleague : noms, lecture des 3 réponses SONDÉES par Antoine, % */
        const esL = _g45EsLeadersLire({ points: [{ details: { name: 'SHORTS, TJ', imageUrl: 'p.png', team: { code: 'PAM', name: 'Valencia Basket' } }, gamesPlayed: 1, average: 26 }], pir: [] });
        const esP = _g45EsJoueursLire({ players: [{ player: { name: 'DE COLO, NANDO', team: { code: 'ASV', name: 'LDLC ASVEL' } }, pointsScored: 12.5, pir: 14 }] });
        const esT = _g45EsEquipesLire({ teams: [{ team: { code: 'PRS', name: 'Paris Basketball' }, pointsScored: 88.5, threePointersPercentage: '38%' }] });
        o.kbo = o.kbo === true && _g45EsNom('SHORTS, TJ') === 'TJ Shorts' && _g45EsNom('DE COLO, NANDO') === 'Nando De Colo' && esL.points[0].n === 'TJ Shorts' && esL.points[0].x === 26 && !esL.pir
          && esP[0].pt === 12.5 && esP[0].tc === 'ASV' && esT[0].p3 === '38%' && _g45EsAff('38%', true) === '38 %' && _g45EsAff(0.667, true) === '66,7 %' && _g45EsAff(26) === '26,0' || (o.kbo === true ? 'stats Euroleague : ' + JSON.stringify({ L: esL, P: esP, T: esT }).slice(0, 300) : o.kbo);
        /* 20261003r — Pro A via be-basketball : morceaux Next.js recollés, match lu, tableau des équipes lu, branchements */
        if (o.kbo === true) {
          const pay = '0:' + JSON.stringify({ x: [{ id: '01a07aba-95a3-7504-bf60-ea1b66bd2672', datetime: { atom: '2026-10-02T18:00:00+00:00' }, mode: 'regular', number: '2', marking: 'finished',
            teams: { home: { name: 'Roanne', abbreviation: 'ROA', image: { src: 'r.jpg' } }, away: { name: 'Nanterre', abbreviation: 'JSF' } }, statTeams: { home: { points: 93 }, away: { points: 83 } } }] });
          const ht = '<script>self.__next_f.push([1,' + JSON.stringify(pay.slice(0, 50)) + '])</script><script>self.__next_f.push([1,' + JSON.stringify(pay.slice(50)) + '])</script>';
          const bm = _g45BbMatchsLire(_g45BbFlight(ht)).map(_g45BbCompact)[0];
          const bt = _g45BbTableEquipes('<table><thead><tr><th>Team</th><th>Games</th><th>ORtgOffensive Rating</th><th>DRtg</th><th>NRtg</th><th>PTSPoints</th><th>M</th><th>A</th><th>%</th></tr></thead><tbody><tr><td><img alt="Saint-Quentin" src="/_next/image?url=https%3A%2F%2Fcdn.bebasket.fr%2Fx.jpg&w=32"></td><td>1</td><td>120.3</td><td>116.9</td><td>3.4</td><td>106.0</td><td>24</td><td>48</td><td>50.0%</td></tr></tbody></table>');
          o.kbo = bm && bm.h.n === 'Roanne' && bm.h.s === 93 && bm.a.c === 'JSF' && bm.p && bm.r === 2 && bt && bt[0].n === 'Saint-Quentin' && bt[0].or === 120.3 && bt[0].p2 === 50 && bt[0].l === 'https://cdn.bebasket.fr/x.jpg'
            && _g45ProaMatchs._g45Bb === true && _g45PsHtml === _g45BbStatsHtml && (_g45BbLeadersLire('{"leaders":[{"games":2,"total":40,"average":20,"rank":1,"player":{"firstname":"A","lastname":"B","image":{"src":"x"}}}]}') || [])[0].n === 'A B' && /data-g45bbph/.test(_g45BbAvatar('Zz Inconnu', 40)) && (function () { var F = _g45ElFeuilleLire(_g45BbStatsVersEl({ home: [{ player: { firstname: 'Carlos', lastname: 'Stewart', slug: 'cs' }, timePlayed: 1860, points: 29, isStarter: true, threePointersMade: 5, threePointersAttempted: 9, rebounds: 4 }, { player: { firstname: 'Ludjan', lastname: 'Monrazel' }, timePlayed: 0, points: 0 }], away: [{ player: { firstname: 'A', lastname: 'B' }, timePlayed: 1200, points: 10 }] })); return F.h.P.length === 1 && F.h.P[0].n === 'Carlos Stewart' && F.h.P[0].mi === 31 && F.h.P[0].d5 && F.h.T.m3 === 5 && F.a.P[0].mi === 20; })() && _g45ElMatchHtml._g45Bb === true && g45ElFiche._g45Bb === true && _g45ProaCachee() === false || 'Pro A be-basketball : ' + JSON.stringify({ bm, bt }).slice(0, 300);
        }
        /* 20261003w — Pro A : onglet Équipes (bouton ➕ Mur) + effectif construit depuis les feuilles de match */
        if (o.kbo === true) {
          const aL = _g45ElLigue, aC = _g45ElClub, aV = _g45ElClubVue;
          _g45ElLigue = 'proa';
          const gP = [{ id: 1, u: 'u-1', r: 1, ph: 'RS', t: Date.now() - 864e5, p: true, h: { c: 'ROA', n: 'Roanne', l: '', s: 93, q: [], ot: [] }, a: { c: 'JSF', n: 'Nanterre', l: '', s: 83, q: [], ot: [] }, v: '', ar: [] }];
          localStorage.setItem('g45bbf1_u-1', JSON.stringify({ fini: true, F: { h: { co: '', P: [{ n: 'Carlos Stewart', no: '3', d5: true, mi: 31, pt: 29, rb: 4, as: 5 }], T: {} }, a: { co: '', P: [], T: {} } } }));
          const zb = document.createElement('div'); document.body.appendChild(zb);
          _g45ElClub = ''; _g45ElEquipesRendre(zb, gP, 2026);
          const liste = zb.innerHTML;
          _g45ElClub = 'ROA'; _g45ElClubVue = 'e'; _g45ElEquipesRendre(zb, gP, 2026);
          await new Promise(r => setTimeout(r, 300));
          const eff = (document.getElementById('g45-el-club') || {}).innerHTML || '';
          o.kbo = /➕ Mur/.test(liste) && /Roanne/.test(liste) && /Carlos Stewart/.test(eff) && /29/.test(eff) && !/NaN|undefined/.test(eff) || 'Pro A équipes : ' + (liste.slice(0, 150) + ' || ' + eff.slice(0, 200));
          zb.remove(); localStorage.removeItem('g45bbf1_u-1'); _g45ElLigue = aL; _g45ElClub = aC; _g45ElClubVue = aV;
        }
        /* 20261002k — onglet 👥 Équipes Euroleague : liste, fiche (Résultats / Stats), pastilles */
        if (o.kbo === true) {
          const eq = function (c, n, s) { return { c: c, n: n, l: 'x.png', s: s, q: [], ot: [] }; };
          const gE = [{ id: 1, r: 1, ph: 'RS', t: 1, p: true, h: eq('ASV', 'ASVEL', 80), a: eq('PAM', 'Valencia', 75), ar: [] },
                      { id: 2, r: 2, ph: 'RS', t: 2, p: true, h: eq('MAD', 'Real', 90), a: eq('ASV', 'ASVEL', 70), ar: [] },
                      { id: 3, r: 3, ph: 'RS', t: Date.now() + 864e5, p: false, h: eq('ASV', 'ASVEL'), a: eq('MAD', 'Real'), ar: [] }];
          const zE = document.createElement('div'); document.body.appendChild(zE);
          _g45ElClub = ''; _g45ElEquipesRendre(zE, gE, 2026);
          const lst = zE.innerHTML;
          _g45ElClub = 'ASV'; _g45ElClubVue = 'r'; _g45ElEquipesRendre(zE, gE, 2026);
          const res = zE.innerHTML;
          _g45ElClubVue = 's'; _g45ElEquipesRendre(zE, gE, 2026);
          const sta = zE.innerHTML;
          _g45ElClub = ''; _g45ElClubVue = 'r'; zE.remove();
          o.kbo = (/ASVEL/.test(lst) && /Real/.test(lst) && /Valencia/.test(lst) && /2e · 1V 1D|1er · 1V 0D/.test(lst) && /g45SuiviEqToggle/.test(lst)
            && /À venir/.test(res) && /V 80–75/.test(res) && /D 70–90/.test(res)
            && /1 V · 1 D/.test(sta) && /5 derniers/.test(sta) && !/NaN|undefined/.test(lst + res + sta)
            && /rgba\(255,255,255,\.85\)/.test(_g45ElLogo({ l: 'x.png' }, 24))) || ('équipes Euroleague : ' + (lst + ' || ' + res + ' || ' + sta).slice(0, 600));
        }
      } catch (e) { o.kbo = 'erreur : ' + e.message; }
      /* 20261006y — NHL avant le match : joueurs disponibles, tri par buts, absents */
      try {
        const pbp = { homeTeam: { id: 2, abbrev: 'NYI', commonName: { default: 'Islanders' } }, awayTeam: { id: 16, abbrev: 'CHI', commonName: { default: 'Blackhawks' } },
          rosterSpots: [{ teamId: 16, playerId: 1, firstName: { default: 'Anton' }, lastName: { default: 'Frondell' }, sweaterNumber: 16, positionCode: 'C' },
            { teamId: 16, playerId: 2, firstName: { default: 'Teuvo' }, lastName: { default: 'Teravainen' }, sweaterNumber: 86, positionCode: 'C' },
            { teamId: 16, playerId: 3, firstName: { default: 'Spencer' }, lastName: { default: 'Knight' }, sweaterNumber: 30, positionCode: 'G' },
            { teamId: 2, playerId: 4, firstName: { default: 'Bo' }, lastName: { default: 'Horvat' }, sweaterNumber: 14, positionCode: 'C' }] };
        const land = { matchup: { skaterSeasonStats: { skaters: [{ playerId: 1, teamId: 16, goals: 1, assists: 3, points: 4, gamesPlayed: 4 },
            { playerId: 2, teamId: 16, goals: 0, assists: 2, points: 2, gamesPlayed: 3 }, { playerId: 9, teamId: 16, name: { default: 'C. Bedard' } }] },
          goalieSeasonStats: { goalies: [{ playerId: 3, teamId: 16, gamesPlayed: 3, wins: 1, losses: 2, otLosses: 0, savePctg: 0.89011 }] } } };
        const T = _g45NhlAvLire(pbp, land);
        _g45NhlAv.SMK = { T, sel: 1, t: Date.now() };
        const hv = _g45NhlAvInterieur('SMK');
        o.nhlAv = (T[1].F[0].nom === 'Frondell' && T[1].abs[0].nom === 'C. Bedard' && /1-2 · 89,0 %/.test(hv) && /1B · 3A/.test(hv)
          && /Absents \(1\)/.test(hv) && !/NaN|undefined/.test(hv)) || hv.slice(0, 400);
        /* 20261006z — lignes probables : 2 défenseurs ensemble = 1 paire, 3 attaquants ensemble = 1 ligne */
        const shf = [1, 2, 3, 4, 5].map(id => ({ playerId: id, teamId: 7, period: 1, startTime: '00:00', endTime: '00:45', duration: '00:45', lastName: 'J' + id }));
        const Rk = { 1: { positionCode: 'D' }, 2: { positionCode: 'D' }, 3: { positionCode: 'L' }, 4: { positionCode: 'C' }, 5: { positionCode: 'R' } };
        const Lg = _g45NhlAvLignes(shf, 7, Rk, {});
        if (o.nhlAv === true && !(Lg && Lg.D.length === 1 && Lg.F.length === 1 && Lg.F[0].ids.join() === '3,4,5')) o.nhlAv = 'lignes : ' + JSON.stringify(Lg && { D: Lg.D, F: Lg.F });
        delete _g45NhlAv.SMK;
      } catch (e) { o.nhlAv = 'erreur : ' + e.message; }
      /* 20261013i — Tendances hockey : taux par côté, marchés, onglets ⚽ / 🏒 */
      try {
        const ms = [{ h: '1', a: '2', hg: 4, ag: 3, t: 3, ox: 1 }, { h: '1', a: '3', hg: 2, ag: 1, t: 2, ox: 0 }, { h: '4', a: '2', hg: 1, ag: 5, t: 1, ox: 0 }];
        const H = _g45TrHkCote(ms, '1', true, 40), A = _g45TrHkCote(ms, '2', false, 40);
        const M = _g45TrHkBuild(H, A, 'Avalanche', 'Jets', null);
        const v1 = M.filter(m => m.m === 'Vainqueur Avalanche')[0], o55 = M.filter(m => m.m === '+ de 5,5 buts')[0];
        const pur = H.n === 2 && H.w === 2 && H.ot === 1 && A.l === 1 && A.o55 === 2 && Math.abs(v1.p - 0.75) < 1e-9 && Math.abs(o55.p - 0.75) < 1e-9
          && /prolongation ou TAB à domicile lors de 1 de ses 2/.test(v1.faits.join('|'));
        const sp0 = _G45_TR.sp, r0 = _G45_TR.res, mi0 = _G45_TR.min; _G45_TR.min = 0;
        try { localStorage.setItem('g45tr_vue', 'perso'); } catch (e) {}   /* 20261020c : écran « Tendances perso » */
        g45TrSport('hockey');
        M.forEach(m => { m.n = 20; });
        _G45_TR.res = M.map(m => ({ m, hN: 'Avalanche', aN: 'Jets', when: '02:00', slug: 'nhl', id: 'x1', deco: {}, d: new Date().toISOString() }));
        loadTendancesTab();
        const th = document.getElementById('t-tend').innerHTML;
        g45TrSport('foot');
        const tf = document.getElementById('t-tend').innerHTML;
        const prem = _g45AccesPremium() === true;
        o.trHockey = (pur && (!prem || (/🏒 NHL/.test(th) && /Vainqueur Avalanche/.test(th) && /g45tr-onglets/.test(th) && !/Grands championnats/.test(th)
          && /g45tr-onglets/.test(tf) && /Grands championnats|Coupes d/.test(tf)))) || JSON.stringify({ pur, prem, a: /🏒 NHL/.test(th), b: /Vainqueur Avalanche/.test(th), c: /Grands championnats/.test(th), d: /g45tr-onglets/.test(tf), e: /Grands championnats|Coupes d/.test(tf) });
        try { localStorage.setItem('g45tr_sp', sp0 || 'foot'); } catch (e) {}
        _G45_TR.sp = sp0; _G45_TR.res = r0; _G45_TR.res_hockey = null; _G45_TR.min = mi0;
        try { localStorage.setItem('g45suivtend1', JSON.stringify(_g45TrSuivLire().filter(x => x.id !== 'x1'))); } catch (e) {}
      } catch (e) { o.trHockey = 'erreur : ' + e.message; }
      /* 20261013u — paris En cours en cartes */
      /* 20261202g — simulateur : ↪️ Reprendre en cours de série (P4 à 1,55, P3 = 37,50, déjà perdu 55) */
      try {
        const A = window._g45SimRp(1.5, 4, 37.5, 55, 1.55, 2.5), B = window._g45SimRp(1.6, 4, 37.5, 55, 1.55, 2.5);
        o.simRp = (A[0].i === 4 && A[0].m === 112.5 && Math.abs(A[0].g - 6.875) < 1e-6 && B[0].m === 143.19 && Math.abs(B[0].g - (143.19 * 0.55 - 55)) < 1e-6 && A.length === 6 && A[1].m === 337.5 && Math.abs(A[1].tot - 505) < 1e-6) || JSON.stringify([A[0], A[1], B[0]]);
        const u0 = state.u, h0 = state.h, b = (d, m, w, l) => ({ id: 'rp' + d, n: 'Man Test', isS: true, date: '2026-11-' + d, heure: '20:00', m, win: w, domicile: l, cote: 1.5 });
        state.u = [{ n: 'Man Test', lc: { 'epl|dom': 4, 'epl|ext': 1 } }];
        state.h = [b('01', 5, true, 'dom'), b('07', 5, false, 'dom'), b('14', 12.5, false, 'dom'), b('21', 37.5, false, 'dom'), b('22', 5, true, 'ext')];
        const SC = window._g45SimSeriesCk();
        /* 20261202i : paris sans lieu enregistré mais avec leur palier (h.l) → retrouvés quand même */
        state.u = [{ n: 'Manchester City', lc: { 'epl|dom': 4 } }];
        state.h = [{ id: 'q1', n: 'Manchester City', isS: true, date: '2026-10-24', m: 5, win: false, l: 1 }, { id: 'q2', n: 'Manchester City', isS: true, date: '2026-10-31', m: 12.5, win: false, l: 2 },
                   { id: 'q3', n: 'Manchester City', isS: true, date: '2026-11-21', m: 37.5, win: false, l: 3, domicile: true }, { id: 'q0', n: 'Manchester City', isS: true, date: '2026-10-10', m: 5, win: true, l: 1 }];
        const SC2 = window._g45SimSeriesCk();
        /* 20261202j : paris réglés dans l'ARCHIVE (state.a) + case décochée */
        const a0 = state.a; state.a = state.h; state.h = [];
        const SC3 = window._g45SimSeriesCk();
        window.g45SimRp(); window.g45SimRpSerie('Manchester City|dom'); window.g45SimRpCoche('q1'); const SC4 = window._g45SimSeriesCk(), nRp = (window._g45SimRpEtat || (() => ({})))().n; window.g45SimRpCoche('q1'); window.g45SimRp();
        state.a = a0; state.u = u0; state.h = h0;
        if (!(SC3[0] && SC3[0].perdu === 55 && SC3[0].L.length === 4 && SC3[0].L[3].win && SC4[0].perdu === 50 && nRp === 3)) o.simRp = 'archive : ' + JSON.stringify([SC3[0] && SC3[0].perdu, SC4[0] && SC4[0].perdu]);
        if (!(SC2.length === 1 && SC2[0].perdu === 55 && SC2[0].prev === 37.5)) o.simRp = 'séries 2 : ' + JSON.stringify(SC2);
        if (!(SC.length === 2 && SC[0].l === 'dom' && SC[0].p === 4 && SC[0].perdu === 55 && SC[0].prev === 37.5 && SC[1].l === 'ext' && SC[1].perdu === 0)) o.simRp = 'séries : ' + JSON.stringify(SC);
        let z = document.getElementById('calc-sim'), cree = !z; if (cree) { z = document.createElement('div'); z.id = 'calc-sim'; document.body.appendChild(z); }
        const c0 = window._g45Cr; localStorage.removeItem('g45simRp'); localStorage.setItem('g45simS', JSON.stringify({ p1: 5, c: 1.55 }));
        window.g45SimRp(); const T = z.textContent; window.g45SimRp(); if (cree) z.remove();
        if (!(/Reprendre en cours de série/.test(T) && /Lissé/.test(T) && /P4 👉/.test(T))) o.simRp = 'rendu : ' + T.slice(-400);
      } catch (e) { o.simRp = 'erreur : ' + e.message; }
      /* 20261202y — zone « Colle ici » : 2 captures déposées d'un coup → 2 lignes dans la répartition */
      try {
        const ia0 = window._g45TicketIa, z0 = document.getElementById('pc-note'), R0 = window._g45RpL.n;
        let k = 0; window._g45TicketIa = async () => (++k === 1 ? { bookmaker: 'zz', mise: 50, gains: 80, cote: 1.54 } : { bookmaker: 'zz', mise: 43.19, cote: 1.55 });
        const fr0 = window._g45TicketRemplir; window._g45TicketRemplir = () => [];
        const ck0 = window._g45TicketCockpit; window._g45TicketCockpit = () => false;
        window._g45RpL.n = null;
        if (z0) { const dt = new DataTransfer(); dt.items.add(new File(['a'], 'a.png', { type: 'image/png' })); dt.items.add(new File(['b'], 'b.png', { type: 'image/png' }));
          z0.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
          for (let i = 0; i < 30 && !(window._g45RpL.n && window._g45RpL.n.length === 2); i++) await new Promise(r => setTimeout(r, 50)); }
        const L = window._g45RpL.n;
        /* 20261202z : 1 ticket déjà lu (Ctrl+V), 2e collage → AJOUTÉ (2 lignes), pas remplacé */
        window._g45RpL.n = null; k = 1; window._g45TkDernier = { z: 'n', o: { bookmaker: 'zz', mise: 50, gains: 80 }, t: Date.now() };
        if (z0) { const dt2 = new DataTransfer(); dt2.items.add(new File(['c'], 'c.png', { type: 'image/png' })); z0.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt2 }));
          for (let i = 0; i < 30 && !(window._g45RpL.n && window._g45RpL.n.length === 2); i++) await new Promise(r => setTimeout(r, 50)); }
        const L2 = window._g45RpL.n;
        /* 20261202za : mode 🎫🎫 → 1 seul dépôt, répartition fermée, pas de ticket récent → quand même une ligne */
        window._g45RpL.n = null; window._g45TkDernier = null; k = 1; window.g45TkMode(1);
        if (z0) { const dt3 = new DataTransfer(); dt3.items.add(new File(['d'], 'd.png', { type: 'image/png' })); z0.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt3 }));
          for (let i = 0; i < 30 && !(window._g45RpL.n && window._g45RpL.n.length === 1); i++) await new Promise(r => setTimeout(r, 50)); }
        const L3 = window._g45RpL.n, md = !!document.querySelector('.g45-tk-ban .g45-tk-mode') || !document.querySelector('.g45-tk-ban'); window.g45TkMode(0);
        window._g45TicketIa = ia0; window._g45TicketRemplir = fr0; window._g45TicketCockpit = ck0; window._g45RpL.n = R0;
        o.rpZone = !z0 ? 'pas de pc-note' : ((L && L.length === 2 && L[0].c === 1.6 && L[1].m === 43.19 && L2 && L2.length === 2 && L2[0].m === 50 && L2[1].m === 43.19 && L3 && L3.length === 1 && L3[0].m === 43.19 && md) || JSON.stringify({ L, L2, L3, md }));
      } catch (e) { o.rpZone = 'erreur : ' + e.message; }
      /* 20261202v — 🆚 Choisis l'adversaire (logos, recherche, choix) */
      try {
        let dl = document.getElementById('dl-eq-combi'), cree = !dl; if (cree) { dl = document.createElement('datalist'); dl.id = 'dl-eq-combi'; document.body.appendChild(dl); }
        const dl0 = dl.innerHTML, tg = document.getElementById('c-target'), v0 = tg.value;
        dl.innerHTML = '<option value="Leeds United"><option value="Arsenal"><option value="Chelsea">';
        window.g45AdvOuvrir('c-target'); const ov = document.getElementById('g45adv-ov'), T = ov ? ov.textContent : '';
        window.g45AdvCherche('che'); const T2 = ov.querySelector('.g45adv-l').textContent;
        window.g45AdvChoisir('Chelsea'); const v1 = tg.value, ferme = !document.getElementById('g45adv-ov');
        tg.value = v0; if (cree) dl.remove(); else dl.innerHTML = dl0;
        o.advCh = (/Choisis l'adversaire/.test(T) && /Arsenal/.test(T) && /3 équipes/.test(T) && /Chelsea/.test(T2) && !/Arsenal/.test(T2) && v1 === 'Chelsea' && ferme) || JSON.stringify({ T: T.slice(0, 160), T2, v1, ferme });
      } catch (e) { o.advCh = 'erreur : ' + e.message; }
      /* 20261202o — 🎯 Choisis ta carte (remplace le menu #c-unit) */
      try {
        const u0 = state.u, s = document.getElementById('c-unit'), v0 = s.value, o0 = s.innerHTML;
        state.u = [{ n: 'Man Test', sport: '⚽', lc: { 'epl|dom': 4 } }, { n: 'Joueur Test', sport: '🏒', type: 'joueur', l: 1 }, { n: 'Lille Test', sport: '⚽', l: 1 }];
        s.innerHTML = state.u.map(u => '<option value="' + u.n + '">' + u.n + '</option>').join(''); s.value = 'Lille Test';
        window._g45CcMaj(); const bt = document.getElementById('g45cc-bt'), cache = getComputedStyle(s).display === 'none';
        window.g45CcOuvrir(); const ov = document.getElementById('g45cc-ov'), T = ov ? ov.textContent : '';
        window.g45CcCherche('man'); const T2 = ov.querySelector('.g45cc-l').textContent;
        window.g45CcChoisir('Man Test'); const v1 = s.value, ferme = !document.getElementById('g45cc-ov'); window._g45CcMaj(); const B = bt.textContent;
        state.u = u0; s.innerHTML = o0; s.value = v0; window._g45CcMaj();
        o.ccCarte = (!!bt && cache && /En série/.test(T) && /P4/.test(T) && /🏒/.test(T) && /Man Test/.test(T2) && !/Lille/.test(T2) && v1 === 'Man Test' && ferme && /Man Test/.test(B) && /P4/.test(B)) || JSON.stringify({ bt: !!bt, cache, T: T.slice(0, 120), T2, v1, ferme, B });
      } catch (e) { o.ccCarte = 'erreur : ' + e.message; }
      /* 20261202n — ➕ Répartir sur plusieurs tickets : débit et gain PAR bookmaker */
      try {
        const sb = JSON.stringify(state.b), h0 = state.h, a0 = state.a, pr0 = window.prompt, p0 = window._g45PushBetsGithub; window._g45PushBetsGithub = () => {}; window.prompt = () => '';
        state.b = Object.assign({}, state.b, { rpX: '100.00', rpY: '100.00' }); state.h = []; state.a = [];
        const bet = { id: 'rpT', n: 'SIMPLE', b: 'rpX', m: 143.19, cote: (100 * 1.6 + 43.19 * 1.55) / 143.19, rp: [{ b: 'rpX', m: 100, c: 1.6 }, { b: 'rpY', m: 43.19, c: 1.55 }], isS: false, date: '2026-12-02' };
        state.h.push(bet); _g45BetAppliquer(bet, 'h', 1); const x1 = state.b.rpX, y1 = state.b.rpY;
        result('rpT', true); const x2 = state.b.rpX, y2 = state.b.rpY;
        _g45BetAppliquer(state.a[0], 'a', -1); const x3 = state.b.rpX, y3 = state.b.rpY;
        state.b = JSON.parse(sb); state.h = h0; state.a = a0; window.prompt = pr0; window._g45PushBetsGithub = p0;
        const Lg = window._g45RpLigneDe('n', { bookmaker: 'Betclic', mise: '50', cote: 1.54, gains: '80,00' }), Lg2 = window._g45RpLigneDe('n', { mise: 43.19, cote: 1.55 });
        if (!(Lg.m === 50 && Lg.c === 1.6 && Lg2.c === 1.55 && Lg2.m === 43.19)) o.rpTk = 'lecture : ' + JSON.stringify([Lg, Lg2]);
        const Pp = _g45RpParts(Object.assign({}, bet, { win: true })), pf = Pp.map(x => Math.round((x.m * x.cote - x.m) * 100) / 100), pW = _g45RpPart(bet, 'rpY'), pN = _g45RpPart(bet, 'zz');
        if (!(Pp.length === 2 && pf[0] === 60 && pf[1] === 23.75 && pW && pW.m === 43.19 && pN === null && _g45RpParts({ id: 1, b: 'q', m: 1 }).length === 1)) o.rpTk = 'parts : ' + JSON.stringify(pf);
        o.rpTk = o.rpTk || (x1 === '0.00' && y1 === '56.81' && x2 === '160.00' && y2 === '123.75' && x3 === '100.00' && y3 === '100.00') || JSON.stringify({ x1, y1, x2, y2, x3, y3 });
      } catch (e) { o.rpTk = 'erreur : ' + e.message; }
      /* 20261202b — carte en cours : match TERMINÉ → ✅ gagné / ❌ perdu (équipe, et pari à 2 joueurs « A ou B buteur ») */
      try {
        const f0 = window.fetch, h0 = state.h, d = new Date(Date.now() - 5 * 3600000), ds = d.toISOString().slice(0, 10), hr = String(d.getHours()).padStart(2, '0') + ':00';
        const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        localStorage.setItem(_G45_META_CLE + 'fin1', JSON.stringify({ hn: 'Edmonton Oilers', eid: '777', sp: 'hockey', lg: 'nhl', moiDom: true }));
        localStorage.setItem(_G45_META_CLE + 'fin2', JSON.stringify({ hn: 'Seattle Kraken', eid: '778', sp: 'hockey', lg: 'nhl', moiDom: false }));
        const ev = (id, hn, an, hs, as) => ({ id, competitions: [{ status: { type: { state: 'post' } }, competitors: [{ homeAway: 'home', score: String(hs), team: { shortDisplayName: hn } }, { homeAway: 'away', score: String(as), team: { shortDisplayName: an } }] }] });
        window.fetch = function (u) { u = String(u);
          if (/hockey\/nhl\/scoreboard/.test(u)) return J({ events: [ev('777', 'Oilers', 'Sabres', 4, 2), ev('778', 'Kraken', 'Stars', 3, 1)] });
          if (/hockey\/nhl\/summary\?event=778/.test(u)) return J({ boxscore: { players: [{ statistics: [{ labels: ['G', 'A'], athletes: [{ athlete: { displayName: 'Wyatt Johnston' }, stats: ['0', '1'] }, { athlete: { displayName: 'Mikko Rantanen' }, stats: ['0', '0'] }] }] }] } });
          return f0.apply(this, arguments); };
        state.h = [{ id: 'fin1', n: 'Edmonton Oilers', target: 'Edmonton Oilers vs Sabres', type: 'Vainqueur', sport: '🏒', date: ds, heure: hr, domicile: 'dom' },
                   { id: 'fin2', n: 'Wyatt Johnston', target: 'Dallas Stars vs Seattle Kraken', type: 'Buteur', joueurs: [{ nom: 'Wyatt Johnston' }, { nom: 'Mikko Rantanen' }], jmode: 'ou', sport: '🏒', date: ds, heure: hr, domicile: 'ext' }];
        const box = document.createElement('div'); box.innerHTML = '<div class="g45ec"><div data-g45ecl="fin1"></div></div><div class="g45ec"><div data-g45ecl="fin2"></div></div>'; document.body.appendChild(box);
        await window._g45EcDirect();
        const A = box.children[0].textContent, B = box.children[1].textContent;
        const cA = box.children[0].firstChild.firstChild.style.background, cB = box.children[1].firstChild.firstChild.style.background, kA = box.children[0].style.background, kB = box.children[1].style.background; const HC = window._g45EcCarte(state.h[0]);
        box.remove(); window.fetch = f0; state.h = h0; localStorage.removeItem(_G45_META_CLE + 'fin1'); localStorage.removeItem(_G45_META_CLE + 'fin2');
        o.ecFin = (/Terminé/.test(A) && /✅ gagné/.test(A) && /Johnston 0 \/ Rantanen 0/.test(B) && /❌ perdu/.test(B) && /20, 83, 45/.test(cA) && /107, 20, 20/.test(cB) && /20, 83, 45/.test(kA) && /107, 20, 20/.test(kB) && /20, ?83, ?45/.test(HC)) || (A + ' | ' + B + ' | ' + [cA, cB, kA, kB, (HC.match(/class="g45ec" style="[^"]{0,120}/) || [''])[0]].join(' / '));
      } catch (e) { o.ecFin = 'erreur : ' + e.message; }
      /* 20261222a — pari « Marqueur de touchdown » NFL terminé (1 ou plusieurs joueurs) : TD de course / réception, pas les passes de TD */
      try {
        const f0 = window.fetch, h0 = state.h, d = new Date(Date.now() - 5 * 3600000), ds = d.toISOString().slice(0, 10), hr = String(d.getHours()).padStart(2, '0') + ':00';
        const J = (o) => Promise.resolve(new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        ['td1', 'td2', 'td3'].forEach(k => localStorage.setItem(_G45_META_CLE + k, JSON.stringify({ hn: 'Kansas City Chiefs', eid: '901', sp: 'football', lg: 'nfl', moiDom: true })));
        const ev = { id: '901', competitions: [{ status: { type: { state: 'post' } }, competitors: [{ homeAway: 'home', score: '20', team: { shortDisplayName: 'Chiefs' } }, { homeAway: 'away', score: '23', team: { shortDisplayName: 'Patriots' } }] }] };
        const A = (n, st) => ({ athlete: { displayName: n }, stats: st });
        window.fetch = function (u) { u = String(u);
          if (/football\/nfl\/scoreboard/.test(u)) return J({ events: [ev] });
          if (/football\/nfl\/summary\?event=901/.test(u)) return J({ boxscore: { players: [{ statistics: [
            { name: 'passing', labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT'], athletes: [A('Patrick Mahomes', ['13/27', '109', '4.0', '2', '0'])] },
            { name: 'rushing', labels: ['CAR', 'YDS', 'AVG', 'TD', 'LONG'], athletes: [A('Kenneth Walker III', ['25', '113', '4.5', '2', '12']), A('Patrick Mahomes', ['3', '21', '7.0', '0', '14'])] },
            { name: 'receiving', labels: ['REC', 'YDS', 'AVG', 'TD', 'LONG', 'TGTS'], athletes: [A('Travis Kelce', ['5', '62', '12.4', '0', '19', '8']), A('Rashee Rice', ['2', '7', '3.5', '0', '4', '4'])] }] }] } });
          return f0.apply(this, arguments); };
        state.h = [{ id: 'td1', n: 'Kansas City Chiefs', target: 'Kansas City Chiefs - New England Patriots', type: 'Marqueur de touchdown : Travis Kelce ou Patrick Mahomes ou Xavier Worthy ou Rashee Rice', joueurs: [{ nom: 'Travis Kelce' }, { nom: 'Patrick Mahomes' }, { nom: 'Xavier Worthy' }, { nom: 'Rashee Rice' }], jmode: 'ou', sport: '🏈', date: ds, heure: hr, domicile: 'dom' },
                   { id: 'td2', n: 'Kenneth Walker III', target: 'Kansas City Chiefs - New England Patriots', type: 'Marqueur de touchdown', joueur: 'Kenneth Walker III', sport: '🏈', date: ds, heure: hr, domicile: 'dom' },
                   { id: 'td3', n: 'Kenneth Walker III', target: 'Kansas City Chiefs - New England Patriots', type: 'Marqueur de touchdown : 3 TD ou plus', joueur: 'Kenneth Walker III', sport: '🏈', date: ds, heure: hr, domicile: 'dom' }];
        const box = document.createElement('div'); box.innerHTML = ['td1', 'td2', 'td3'].map(k => '<div class="g45ec"><div data-g45ecl="' + k + '"></div></div>').join(''); document.body.appendChild(box);
        await window._g45EcDirect();
        const T = [0, 1, 2].map(i => box.children[i].textContent), K = [0, 1, 2].map(i => box.children[i].style.background);
        const btY = !!box.children[0].querySelector('button[onclick*="g45YT"]') && /Patriots vs Chiefs NFL highlights/.test(box.children[0].innerHTML);   /* 20261222b */
        let ouv = null; const om0 = window.g45OuvrirMatchJournee; window.g45OuvrirMatchJournee = (e, sp, lg) => { ouv = [e, sp, lg].join('|'); }; openBetLive('td1'); window.g45OuvrirMatchJournee = om0;
        box.remove(); window.fetch = f0; state.h = h0; ['td1', 'td2', 'td3'].forEach(k => localStorage.removeItem(_G45_META_CLE + k));
        if (!btY) o.ecTd = 'pas de bouton 📺'; else if (ouv !== '901|football|nfl') o.ecTd = '📡 Match : ' + ouv; else
        o.ecTd = (/Kelce 0 \/ Mahomes 0 \/ Worthy — \/ Rice 0 TD ❌ perdu/.test(T[0]) && /Walker 2 TD ✅ gagné/.test(T[1]) && /Walker 2 TD ❌ perdu/.test(T[2]) && /107, 20, 20/.test(K[0]) && /20, 83, 45/.test(K[1])) || (T.join(' | ') + ' / ' + K.join(' / '));
      } catch (e) { o.ecTd = 'erreur : ' + e.message; }
      try {   /* 20261222h : 🎲 Projection NBA — maths du modèle (A bat B de 10 en moyenne, 8 matchs chacun) */
        var Lp = [];
        for (var i = 0; i < 8; i++) { Lp.push({ s: '2026-27', h: 'A', a: 'C', ph: 115, pa: 105 }); Lp.push({ s: '2026-27', h: 'C', a: 'B', ph: 110, pa: 110 }); }
        var Pp = window._g45PjProjeter(Lp, '2026-27', 'A', 'B'), Np = window._g45PjProjeter(Lp.slice(0, 3), '2026-27', 'A', 'B');
        var Hp = window._g45PjHtml(Pp, { h: { id: '25', nom: 'Thunder' }, a: { id: '8', nom: 'Pistons' }, sp: { L: -1.5 }, tot: { L: 219.5 } });
        o.pj = (Np === null && Pp && Pp.ph > Pp.pa && /🎲 Projection BET45/.test(Hp) && /Ligne DraftKings<\/span><b[^>]*>Thunder −1,5/.test(Hp) && !/passe \(DraftKings\)/.test(Hp) && /calée sur DraftKings/.test(Hp) && /Plus de 219,5/.test(Hp)) || JSON.stringify(Pp);
      } catch (e) { o.pj = 'erreur : ' + e.message; }
      try {   /* 20261222i : 🚑 absents du bloc 🎲 (Out / Day-To-Day, points par match des archives, alerte joueur important) */
        var Ep = { h: { id: '27', nom: 'Wizards' }, a: { id: '28', nom: 'Raptors' }, sp: { L: -1.5 }, tot: { L: 225.5 } };
        var smA = { injuries: [{ team: { id: '28' }, injuries: [{ status: 'Out', athlete: { id: '1', shortName: 'S. Barnes' } }, { status: 'Day-To-Day', athlete: { id: '2', shortName: 'J. Poeltl' } }, { status: 'Out', athlete: { id: '3', shortName: 'K. Leonard' } }] },
          { team: { id: '27' }, injuries: [{ status: 'Out', athlete: { id: '4', shortName: 'J. Watkins' } }] }] };
        Ep.abs = window._g45PjAbsents(smA, { '1': { n: 20, p: 396 }, '3': { n: 10, p: 241 }, '4': { n: 2, p: 10 } }, Ep);
        var Ha = window._g45PjHtml({ ph: 109, pa: 118 }, Ep), Hb = window._g45PjHtml({ ph: 109, pa: 118 }, Object.assign({}, Ep, { abs: { h: [], a: [] } }));
        o.pjAbs = (Ep.abs.a.map(x => x.nom).join(',') === 'K. Leonard,S. Barnes,J. Poeltl' && /Raptors :<\/b> K\. Leonard <span[^>]*>\(24,1 pts\)/.test(Ha) && /incertain :<\/span> J\. Poeltl/.test(Ha)
          && /Wizards :<\/b> J\. Watkins</.test(Ha) && /pincettes/.test(Ha) && /Aucun absent annoncé/.test(Hb) && !/pincettes/.test(Hb)) || Ha.replace(/<[^>]+>/g, ' ').slice(-400);
      } catch (e) { o.pjAbs = 'erreur : ' + e.message; }
      try {   /* 20261222j : bande ▸ / ▾ fermée, placée en tête du groupe 📊 Avant-match */
        var elP = document.createElement('div'); elP.innerHTML = '<div data-g45grp="am"><div>📊 Avant-match</div><div data-g45plr="1">x</div></div>'; document.body.appendChild(elP);
        var wP = window._g45PjBande('999', '<b>CONTENU</b>'); elP.appendChild(wP); window._g45PjPlacer(elP);
        var amP = elP.querySelector('[data-g45grp="am"]'), R1 = wP.firstChild, B1 = wP.lastChild, ferme = B1.style.display === 'none' && /▸/.test(R1.textContent);
        R1.onclick(); var ouvert = B1.style.display === '' && /▾/.test(R1.textContent) && /CONTENU/.test(B1.innerHTML);
        var w2 = window._g45PjBande('999', 'y'); R1.onclick();
        o.pjBande = (wP.parentNode === amP && amP.children[1] === wP && ferme && ouvert && w2.lastChild.style.display === '' && /🎲 Projection BET45/.test(R1.textContent)) || [wP.parentNode === amP, amP.children[1] === wP, ferme, ouvert].join(',');
        elP.remove();
      } catch (e) { o.pjBande = 'erreur : ' + e.message; }
      try {   /* 20261222k : après le match — score final, ✅ / ❌ vainqueur, handicap, total */
        var Ef = { h: { id: '27', nom: 'Wizards' }, a: { id: '28', nom: 'Raptors' }, sp: { L: -1.5 }, tot: { L: 221.5 }, fin: { h: 112, a: 104 } };
        var Rf = window._g45PjFin({ ph: 109, pa: 118 }, Ef), Hf = window._g45PjHtml({ ph: 109, pa: 118 }, Ef);
        var Rg = window._g45PjFin({ ph: 109, pa: 118 }, Object.assign({}, Ef, { sp: { L: -8 }, fin: { h: 110, a: 102 } }));
        /* 20261223a : vainqueur selon ½ BET45 + ½ DK (écart −9 et ligne Wizards −1,5 → mélange −3,75 → Raptors), plus de handicap BET45,
           pistes 🔍 appliquées → ✅ / ❌ (😴 Wizards −1,5 : 112-104 passe ✅ ; pile sur la ligne → remboursé) */
        var EfP = Object.assign({}, Ef, { pi: { p1: false, p2: true } }), Rp = window._g45PjFin({ ph: 109, pa: 118 }, EfP);
        var Rq = window._g45PjFin({ ph: 109, pa: 118 }, Object.assign({}, EfP, { sp: { L: -8 }, fin: { h: 110, a: 102 } }));
        o.pjFin = (Rf.ok === 0 && Rf.n === 2 && /Score final/.test(Hf) && /112 – 104/.test(Hf) && /BET45 \+ DK voyait <b>Raptors/.test(Hf) && !/passe pas/.test(Hf) && /216 pts/.test(Hf) && !/Absents/.test(Hf)
          && Rg.n === 2 && Rp.n === 3 && Rp.ok === 1 && /😴 Piste repos : Wizards −1,5 passe/.test(Rp.h) && /remboursé/.test(Rq.h) && Rq.n === 2) || (Rf.ok + '/' + Rf.n + ' ' + Rp.ok + '/' + Rp.n + ' ' + Hf.replace(/<[^>]+>/g, ' ').slice(0, 300));
      } catch (e) { o.pjFin = 'erreur : ' + e.message; }
      try {   /* 20261223a : 🚑 « sans lui » + score corrigé, 🔍 pistes handicap, % mélangés / BET45 seul */
        var Ls = [], T0 = Date.UTC(2026, 11, 1);
        for (var i = 0; i < 30; i++) { var sans = i >= 18 && i !== 28;   /* X (id 99) joue 18 matchs (+10), puis absent 11 matchs (0), rejoue le 29e */
          Ls.push({ s: '2026-27', t: T0 - (40 - i) * 864e5, h: 'A', a: 'B', ph: sans ? 110 : 115, pa: sans ? 110 : 105, L: -3, pl: sans ? {} : { '99': 'h' } }); }
        var So = window._g45PjSansLui(Ls, 'A', '99');
        var Ec = { h: { id: 'A', nom: 'Alpha' }, a: { id: 'B', nom: 'Beta' }, sp: { L: -3 }, abs: { h: [{ nom: 'X. Star', pts: 25, inc: false, id: '99' }], a: [] } };
        var Pc = window._g45PjCorriger({ ph: 115, pa: 108 }, Ec, Ls), Hc = window._g45PjHtml(Pc, Ec);
        var Ed = { h: { id: 'A', nom: 'Alpha' }, a: { id: 'B', nom: 'Beta' }, sp: { L: -3 }, abs: { h: [{ nom: 'X. Star', pts: 25, inc: true, id: '99' }], a: [] } };
        var Pd = window._g45PjCorriger({ ph: 115, pa: 108 }, Ed, Ls);
        /* pistes : B rate le handicap 3 fois de suite à l'ext. (A gagne de 10, ligne −3) ; A reposé 3 j, B joue la veille */
        var Lp2 = [{ t: T0 - 10 * 864e5, h: 'A', a: 'B', ph: 115, pa: 105, L: -3 }, { t: T0 - 6 * 864e5, h: 'A', a: 'B', ph: 115, pa: 105, L: -3 }, { t: T0 - 3 * 864e5, h: 'A', a: 'B', ph: 115, pa: 105, L: -3 }, { t: T0 - 1 * 864e5, h: 'C', a: 'B', ph: 100, pa: 101, L: 2 }];
        var Pi2 = window._g45PjPistes(Lp2, 'A', 'B', T0);
        var Hs = window._g45PjHtml({ ph: 112, pa: 108 }, { h: { id: 'A', nom: 'Alpha' }, a: { id: 'B', nom: 'Beta' } });
        o.pjSans = (So && So.noff === 11 && So.recent === true && Math.abs(So.perte - 10 * 11 / 21) < 0.01 && Math.round(Pc.ph) === 110 && Pc.pa === 108 && /🚑 sans X\. Star/.test(Hc) && /115 – 108 avec/.test(Hc)
          && /Alpha sans <b>X\. Star<\/b> : <b[^>]*>−5,2 pts/.test(Hc) && Pd.ph === 115 && /incertain : score du haut non corrigé/.test(window._g45PjHtml(Pd, Ed))
          && Pi2.serA === -4 && Pi2.p1 === true && Pi2.p2 === true && Pi2.rh === 3 && Pi2.ra === 1 && /😴 <b>Alpha<\/b> : 2 jours de repos de plus/.test(window._g45PjHtml(Pc, Object.assign({}, Ec, { pi: Pi2 }))) && /🔁 <b>Beta<\/b> : 4 handicaps ratés de suite/.test(window._g45PjHtml(Pc, Object.assign({}, Ec, { pi: Pi2 }))) && /BET45 seul \(pas de ligne DraftKings\)/.test(Hs) && /58,8 %/.test(Hs))
          || [/🚑 sans X\. Star/.test(Hc), /115 – 108 avec/.test(Hc), /Alpha sans <b>X\. Star<\/b> : <b[^>]*>−5,2 pts/.test(Hc), /incertain : score du haut non corrigé/.test(window._g45PjHtml(Pd, Ed)), window._g45PjHtml(Pc, Object.assign({}, Ec, { pi: Pi2 })).replace(/<[^>]+>/g, ' ').slice(-700), /BET45 seul \(pas de ligne DraftKings\)/.test(Hs), /58,8 %/.test(Hs)].join(',') + ' ' + Hc.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-500);
      } catch (e) { o.pjSans = 'erreur : ' + e.message; }
      /* 20261223b : 🎲 projection NHL (Poisson 60 min, prolongation, % calés DK) + 😴 repos + 🥊 revanche (NHL et NBA) */
      try {
        var D = 864e5, t0 = Date.UTC(2026, 11, 20), Ln = [];
        for (var i = 0; i < 20; i++) Ln.push({ s: '2026-27', t: t0 - (40 - i) * D, ty: 2, h: i % 2 ? '1' : '3', a: i % 2 ? '3' : '1', ph: i % 2 ? 4 : 2, pa: i % 2 ? 2 : 4, rh: i % 2 ? 4 : 2, ra: i % 2 ? 2 : 4, pl: {} });
        for (var j = 0; j < 20; j++) Ln.push({ s: '2026-27', t: t0 - (40 - j) * D + 3600e3, ty: 2, h: j % 2 ? '2' : '4', a: j % 2 ? '4' : '2', ph: 2, pa: 3, rh: 2, ra: 3, pl: {} });
        var Pn = window._g45PjNhlProjeter(Ln, '2026-27', '1', '2'), Qn = Pn && window._g45PjNhlProbas(Pn);
        var sum = Qn ? Qn.ph + Qn.pd + Qn.pa : 0, Vn = window._g45PjNhlProbaV(Qn, { ml: { h: 1.5, a: 2.6 } });
        /* repos : 4 a joué la veille (t0+4), 1 reposé 3 j ; revanche : 1 – 4 il y a 3 jours, 4 a gagné → le perdant 1 */
        var Lr = Ln.concat([{ s: '2026-27', t: t0 + 2 * D, ty: 2, h: '4', a: '1', ph: 3, pa: 1, rh: 3, ra: 1, pl: {} }, { s: '2026-27', t: t0 + 4 * D, ty: 2, h: '4', a: '2', ph: 1, pa: 2, rh: 1, ra: 2, pl: {} }]);
        var Rp = window._g45PjNhlRepos(Lr, '1', '4', t0 + 5 * D), Rv = window._g45PjRevanche(Lr, '1', '4', t0 + 5 * D, 2, 'nhl'), Rb = window._g45PjRevanche(Lr, '1', '4', t0 + 5 * D, 2, 'nba');
        var Rpo = window._g45PjRevanche(Lr, '1', '4', t0 + 5 * D, 3, 'nhl'), R9 = window._g45PjRevanche(Lr, '1', '4', t0 + 20 * D, 2, 'nhl');
        var En = { h: { id: '1', nom: 'Alpha' }, a: { id: '4', nom: 'Delta' }, ml: { h: 1.5, a: 2.6 }, tot: { L: 6.5 }, rp: Rp, rv: Rv, abs: { h: [], a: [] }, _L: Lr };
        var Hn = window._g45PjNhlHtml(Pn, En), Hb = window._g45PjRevHtml(Rb, En, 'nba');
        var Fn = window._g45PjNhlFin(Pn, Object.assign({}, En, { fin: { h: 3, a: 2, r: [2, 2], ot: 'prolongation' } }));
        o.pjNhl = (Pn && Pn.lh > Pn.la && Math.abs(sum - 1) < 0.01 && Qn.win > Qn.ph && Vn.mix === true && Math.abs(Vn.p - (Qn.win + (1 / 1.5) / (1 / 1.5 + 1 / 2.6)) / 2) < 1e-9
          && Rp.on === true && Rp.ra === 1 && Rp.rh === 3
          && Rv.d === 3 && Rv.perdant === '1' && Rv.pour === '1' && Rb.pour === null && !Rpo.d && !R9.d
          && /1N2 sur 60 minutes/.test(Hn) && /Revanche/.test(Hn) && /prend sa revanche <b>53 %/.test(Hn) && /Ligne DraftKings/.test(Hn) && /Pas de conseil plus/.test(Hn)
          && /pas de tendance nette/.test(Hb) && /1er match :<\/span> Delta 3 – 1 Alpha/.test(Hb)
          && Fn.n === 4 && /😴 Piste repos : Alpha gagne/.test(Fn.h) && /prolongation/.test(Fn.h) && /🥊 Revanche : Alpha gagne/.test(Fn.h) && /1N2 60 min/.test(Fn.h))
          || JSON.stringify({ Pn: Pn, sum: sum, Rp: Rp, Rv: Rv && { d: Rv.d, pour: Rv.pour }, n: Fn.n });
        var Rp2 = window._g45PjNhlRepos(Lr, '2', '4', t0 + 5 * D);   /* 4 a joué hier (t0+4), 2 aussi → off */
        var Rp3 = window._g45PjNhlRepos(Lr.concat([{ s: '2026-27', t: t0 + 6 * D, ty: 2, h: '3', a: '4', ph: 1, pa: 0, rh: 1, ra: 0, pl: {} }]), '1', '4', t0 + 7 * D);
        if (o.pjNhl === true && !(Rp2.on === false && Rp3.on === true && /a joué hier/.test(window._g45PjNhlHtml(Pn, Object.assign({}, En, { rp: Rp3 }))))) o.pjNhl = 'repos : ' + JSON.stringify([Rp2, Rp3]);
      } catch (e) { o.pjNhl = 'erreur : ' + e.message; }
      /* 20261223e : 🎲 projection NFL (% DraftKings, pistes 🐶 / ❄️ / 🏆, QB titulaire absent) */
      try { const Pj = window._g45PjNflProjeter, L = [], t0 = Date.UTC(2026, 9, 1);
        for (let i = 0; i < 12; i++) { L.push({ s: '2026-27', t: t0 + i * 864e5 * 7, ty: 2, h: i % 2 ? '1' : '3', a: i % 2 ? '4' : '2', ph: i % 2 ? 30 : 17, pa: i % 2 ? 14 : 24, L: i % 2 ? -6.5 : 3, T: 44 }); }
        L.push({ s: '2026-27', t: Date.UTC(2026, 11, 24), ty: 2, h: '3', a: '1', ph: 20, pa: 17, L: 8, T: 40 }); L.push({ s: '2026-27', t: Date.UTC(2026, 11, 25), ty: 2, h: '2', a: '4', ph: 10, pa: 13, L: -2, T: 45 });
        const P = Pj(L, '2026-27', '1', '2'), V = window._g45PjNflProbaV(P, { ml: { h: 1.5, a: 2.8 } }), V0 = window._g45PjNflProbaV(P, {});
        const E = { h: { id: '3', nom: 'Jets' }, a: { id: '1', nom: 'Bills' }, ml: { h: 3.4, a: 1.33 }, sp: { L: 7.5 }, tot: { L: 44.5 } };
        const Pi = window._g45PjNflPistes(L, E, Date.UTC(2026, 11, 27), 2);
        const J = { q1: { tm: '1', py: 3000, n: 10 }, q2: { tm: '1', py: 200, n: 3 } };
        const sm = { injuries: [{ team: { id: '1' }, injuries: [{ status: 'Out', athlete: { id: 'q1', shortName: 'J. Allen', position: { abbreviation: 'QB' } } }, { status: 'Questionable', athlete: { id: 'w1', shortName: 'K. Coleman', position: { abbreviation: 'WR' } } }] }, { team: { id: '3' }, injuries: [{ status: 'Active', athlete: { id: 'z', shortName: 'Z' } }] }] };
        const A = window._g45PjNflAbsents(sm, J, E), h = window._g45PjNflHtml(P, Object.assign({}, E, { pi: Pi, abs: A })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        const Fn = window._g45PjNflFin(P, Object.assign({}, E, { pi: Pi, fin: { h: 20, a: 24 } }));
        o.pjNfl = (P && P.ph > P.pa && Math.abs(V.p - (1 / 1.5) / (1 / 1.5 + 1 / 2.8)) < 1e-9 && V.dk === 1 && V0.dk === 0 && Pi.chien && Pi.froid && !Pi.po && Pi.suivi.c[0] === 1 && Pi.suivi.f[1] === 2 && Pi.suivi.f[0] === 0
          && A.a.length === 2 && A.a[0].qb === true && A.a[1].inc === true && A.h.length === 0 && /Quarterback titulaire absent : Bills sans J\. Allen/.test(h) && /handicap passé 64 %/.test(h) && /plus de 44,5/.test(h) && /Bills −7,5/.test(h) && /Pas de conseil handicap/.test(h)
          && Fn.n === 3 && Fn.ok === 2) || JSON.stringify({ P, V, Pi, A, Fn: [Fn.ok, Fn.n], h: h.slice(0, 600) });
      } catch (e) { o.pjNfl = 'erreur : ' + e.message; }
      /* 20261225a : carte équipe sans logo → logo de l'index des archives */
      try { const L0 = window._g45LogoIndex; let k = 0; window._g45LogoIndex = (n) => (++k > 2 && n === 'San Antonio Spurs') ? 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#sa' : '';
        const row = document.createElement('div'); row.innerHTML = '<div><div class="uname">San Antonio Spurs</div></div>'; document.body.appendChild(row);
        const rj = document.createElement('div'); rj.innerHTML = '<div><div class="uname">X</div></div>'; document.body.appendChild(rj);
        window._g45UlIxSecours(row, { n: 'San Antonio Spurs', type: 'equipe' }, ''); window._g45UlIxSecours(rj, { n: 'San Antonio Spurs', type: 'joueur' }, '');
        await new Promise((r) => setTimeout(r, 1200)); const im = row.querySelector('img.g45ul-ph');
        o.ulIx = (!!im && /#sa$/.test(im.src) && !rj.querySelector('img')) || row.innerHTML; row.remove(); rj.remove(); window._g45LogoIndex = L0;
      } catch (e) { o.ulIx = 'erreur : ' + e.message; }
      /* 20261228a : pari modifié (adversaire / date) → fiche du match recherchée à nouveau */
      try { const K = _G45_META_CLE, h = { id: 'mm1', n: 'Edmonton Oilers', target: 'Columbus Blue Jackets', type: 'Vainqueur', sport: '🏒', date: '2026-12-28', heure: '00:00' };
        localStorage.setItem(K + 'mm1', JSON.stringify({ hn: 'Washington Capitals', an: 'Edmonton Oilers', hl: '', eid: '9' }));
        const a1 = _g45MatchMeta(h), g1 = localStorage.getItem(K + 'mm1');
        localStorage.setItem(K + 'mm1', JSON.stringify({ hn: 'Columbus Blue Jackets', an: 'Edmonton Oilers', hl: '', eid: '8', sig: _g45MetaSig(h) }));
        const a2 = _g45MatchMeta(h), a3 = _g45MatchMeta(Object.assign({}, h, { heure: '01:00' })), g3 = localStorage.getItem(K + 'mm1');
        localStorage.setItem(K + 'mm1', JSON.stringify({ hn: 'Columbus Blue Jackets', an: 'Edmonton Oilers', hl: '', eid: '8' }));
        const a4 = _g45MatchMeta(h); localStorage.removeItem(K + 'mm1');
        o.metaSig = (a1 === null && !/Washington/.test(g1 || '') && a2 && a2.eid === '8' && a3 === null && !/"eid":"8"/.test(g3 || '') && a4 && a4.eid === '8') || JSON.stringify({ a1, g1, a2, a3, g3, a4 });
      } catch (e) { o.metaSig = 'erreur : ' + e.message; }
      /* 20261228b : 🚑 combiné « au moins un de » avec un absent */
      try { const S = window._g45CrS, ctx0 = S.ctx, jl0 = S.jl, jab0 = S.jab, pl0 = S.pl12;
        S.ctx = null; S.pl12 = false; S.jl = { '1': { d: { '2026-12-01': { g: 1, a: 0 }, '2026-12-05': { g: 0, a: 0 } } }, '2': { d: { '2026-12-01': { g: 0, a: 0 }, '2026-12-03': { g: 1, a: 0 }, '2026-12-05': { g: 0, a: 0 }, '2026-12-07': { g: 0, a: 0 } } } };
        const c = { jo: '1', jn: 'Kaprizov', jo2: '2', jn2: 'Boldy', jx: 'un', jm: '' };
        const ms = [['2026-12-01', 'd', 2, 1], ['2026-12-03', 'd', 2, 1], ['2026-12-05', 'd', 2, 1], ['2026-12-07', 'd', 2, 1], ['2026-12-09', 'd', 2, 1]];
        S.jab = false; const r0 = window._g45CrCalc(c, ms), b0 = window._g45CrJabT.btn(c);
        S.jab = true; const r1 = window._g45CrCalc(c, ms), A = window._g45CrJabT.abs(c, ms), b1 = window._g45CrJabT.btn(c), b2 = window._g45CrJabT.btn({ jo: '1', jn: 'K', jx: 'un' });
        const nom0 = S.nom; S.nom = 'Minnesota Wild'; const rt = window._g45CrJabT.rate({ jo: '1', jn: 'Kirill Kaprizov' }, ms), rH = window._g45CrJabT.rateH({ jo: '1', jn: 'Kirill Kaprizov' }, ms), rZ = window._g45CrJabT.rateH({ jo: '1', jn: 'K' }, [['2026-11-01', 'd', 1, 0]]); S.nom = nom0;
        const mJ = window._g45CrJabT.mpmJ(c, ['2026-12-03', 'd', 2, 1]), mJ1 = window._g45CrJabT.mpmJ({ jo: '1', jn: 'K' }, ['2026-12-03', 'd', 2, 1]);
        o.mpmJ = (/🚑 Kaprizov absent/.test(mJ) && /4ade80;">Boldy 1/.test(mJ) && mJ1 === '') || mJ;   /* 20261230c */
        o.jRate = (rt.length === 1 && rt[0].r === 3 && rt[0].t === 5 && /a raté 3 matchs de Minnesota Wild/.test(rH) && /➕ Dates/.test(rH) && /03\/12 · 07\/12 · 09\/12/.test(rH) && /aucun match joué.*0 \/ 1/.test(rZ)) || JSON.stringify({ rt, rH, rZ });   /* 20261230b */
        S.ctx = ctx0; S.jl = jl0; S.jab = jab0; S.pl12 = pl0;
        o.jab = (r0.n === 2 && r0.ok === 1 && r1.n === 4 && r1.ok === 2 && A.Kaprizov === 2 && !A.Boldy && /☐ 🚑/.test(b0) && /☑ 🚑/.test(b1) && b2 === '') || JSON.stringify({ r0, r1, A, b0: b0.slice(-80), b2 });
      } catch (e) { o.jab = 'erreur : ' + e.message; }
      /* 20261201o — pari en cours sport individuel : photo Wikipédia (cache) + « Les autres » */
      try {
        const K = 'g45wkp1_' + _g45SgNorm('Leon Marchand'); localStorage.setItem(K, JSON.stringify({ u: 'https://upload.wikimedia.org/x/lm.jpg', t: Date.now() }));
        const H = window._g45EcCarte({ id: 'nat1', n: 'Leon Marchand', target: 'Leon Marchand – les autres', type: 'Vainqueur : Leon Marchand', sport: '🏊', cote: 1.1, m: 200, b: 'Winamax', domicile: 'dom' });
        const H2 = window._g45EcCarte({ id: 'ft1', n: 'Lyon', target: 'Lyon – Lille', type: 'Victoire', sport: '⚽', cote: 2, m: 5, b: 'Winamax' });
        localStorage.removeItem(K);
        o.ecInd = (/lm\.jpg/.test(H) && /Les autres/.test(H) && /🏊/.test(H) && !/Les autres/.test(H2) && !/data-g45wkp/.test(H2)) || H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300);
      } catch (e) { o.ecInd = 'erreur : ' + e.message; }
      try {
        const h0 = state.h; state.h = [{ id: 'xe1', n: 'SIMPLE', target: 'A vs B', b: 'betclic', m: 10, cote: 2, isS: false, type: 'Buteur', joueur: 'Joueur X', date: '2026-10-13', heure: '21:00' },
          { id: 'xe2', n: 'Test FC', target: 'vs C', b: 'betclic', m: 5, cote: 1.8, isS: true, type: 'Victoire', date: '2026-10-13', heure: '21:00' }];
        render(); await new Promise(r => setTimeout(r, 300));
        const n = document.querySelectorAll('#live-norm [data-g45ec]').length, st = document.querySelectorAll('#live-strat [data-g45ec]').length;
        const t = document.getElementById('live-norm').textContent;
        o.enCours = (n === 1 && st === 1 && /Joueur X/.test(t) && /Gain possible 20/.test(t) && /@2,00/.test(t) && !!document.querySelector('#live-norm button.sbtn.sw[data-id="xe1"]')) || JSON.stringify({ n, st, t: t.slice(0, 160) });
        state.h = h0; render();
      } catch (e) { o.enCours = 'erreur : ' + e.message; }
      try {
        /* 20261014a : bloc « Tes critères sur 4 saisons » (données injectées, aucune requête). */
        (window._g45Cr.ovTous = true);
        state.u.push({ n: 'Club Test CR', sport: '⚽', note: '🏠 victoire+over 2.5 OU victoire+over 3.5 et ✈️ victoire+under 4.5 si cote inférieure à 1.5' });
        const S = window._g45Cr; S.nom = ''; window._statFilter = 'ext';
        S.data['Club Test CR'] = { t: Date.now(), lg: 'eng.1', ligue: 'Premier League', saisons: [
          { an: 2026, ms: [['2026-08-20', 0, 2, 0], ['2026-09-01', 0, 1, 1]] },
          { an: 2025, ms: [['2025-09-01', 0, 0, 1], ['2025-10-01', 0, 0, 2], ['2025-11-01', 0, 3, 1], ['2025-12-01', 1, 5, 0]] },
          { an: 2024, ms: [] }, { an: 2023, ms: null } ] };
        const z = document.createElement('div'); z.innerHTML = window._g45CrHtml('Club Test CR'); document.body.appendChild(z);
        window.g45CrNote();
        const t = document.getElementById('g45cr').innerText;
        z.remove(); state.u = state.u.filter(u => u.n !== 'Club Test CR');
        o.cr = (S.combos.length === 2 && S.combos[1].ou === 'un' && S.combos[1].L === 4.5 && /Total : 2\/5/.test(t) && /2 défaites de suite/.test(t) && /3 paliers/.test(t)) || JSON.stringify({ c: S.combos, t: t.slice(-400) });
      } catch (e) { o.cr = 'erreur : ' + e.message; }
      try {
        /* 20261113h : sélection nationale — toutes compétitions mélangées, filtre Tout / Officiels / Amicaux */
        const S = window._g45Cr; window._statFilter = 'global';
        S.data['Test Sel'] = { t: Date.now(), lg: 'fifa.world', ligue: 'Sélection · toutes compétitions', tid: '478', sel: 1, saisons: [
          { an: 2026, sel: 1, ms: [['2026-03-20', 1, 2, 0, 0, 1, 'e1', 'fifa.friendly'], ['2026-06-15', 1, 0, 1, 0, 1, 'e2', 'fifa.world'], ['2026-09-05', 0, 3, 1, 0, 1, 'e3', 'uefa.nations']] },
          { an: 2025, sel: 1, ms: [['2025-10-10', 1, 1, 1, 0, 1, 'e4', 'fifa.worldq.uefa']] }, { an: 2024, sel: 1, ms: null }, { an: 2023, sel: 1, ms: null }, { an: 2022, sel: 1, ms: null }] };
        const z = document.createElement('div'); document.body.appendChild(z);
        z.innerHTML = window._g45CrHtml('Test Sel', null, 'uefa.nations'); window.g45CrSet('res', 'vic');
        const tT = (z.innerHTML = window._g45CrHtml('Test Sel', null, 'fifa.world'), z.innerText); window.g45CrSet('selc', 'A');
        const tA = (z.innerHTML = window._g45CrHtml('Test Sel', null, 'fifa.world'), z.innerText); window.g45CrSet('selc', 'O');
        const tO = (z.innerHTML = window._g45CrHtml('Test Sel', null, 'fifa.world'), z.innerText); window.g45CrSet('selc', 'c:🏆 Ligue des nations');
        const tC = (z.innerHTML = window._g45CrHtml('Test Sel', null, 'fifa.world'), z.innerText); window.g45CrSet('selc', 'T');   /* 20261114g : une compétition */
        z.remove(); const keep = !!S.data['Test Sel']; delete S.data['Test Sel'];
        o.crSel = (keep && /Amicaux seuls/.test(tT) && /Total : 2\/4/.test(tT) && /Total : 1\/1/.test(tA) && /Total : 1\/3/.test(tO) && /Total : 1\/1/.test(tC) && /Qualifs CDM/.test(tT) && /2026/.test(tT) && !/2026-27/.test(tT)) || JSON.stringify({ keep, tT: tT.slice(0, 900), tA: (tA.match(/Total[^\n]*/) || [''])[0], tO: (tO.match(/Total[^\n]*/) || [''])[0] });
      } catch (e) { o.crSel = 'erreur : ' + e.message; }
      try {
        /* 20261113k : sélection de RUGBY (ctx lg 'rsel') — Six Nations / Nations Championship / tests mélangés, filtre Officiels / Tests */
        const S = window._g45Cr; window._statFilter = 'global'; const nm = 'Test Sel 🏉', ctx = { sp: 'rugby', lg: 'rsel', id: '9' };
        S.data[nm] = { t: Date.now(), lg: 'rsel', ligue: 'Sélection · toutes compétitions', tid: '9', sel: 1, saisons: [
          { an: 2026, sel: 1, ms: [['2026-02-05', 1, 36, 14, 0, 0, 'r1', '180659'], ['2026-07-04', 0, 10, 30, 0, 0, 'r2', '289234'], ['2026-11-13', 1, 21, 19, 0, 0, 'r3', '17567']] },
          { an: 2025, sel: 1, ms: [['2025-11-08', 1, 20, 20, 0, 0, 'r4', '289234']] }, { an: 2024, sel: 1, ms: null }, { an: 2023, sel: 1, ms: null }, { an: 2022, sel: 1, ms: null }] };
        const z = document.createElement('div'); document.body.appendChild(z);
        z.innerHTML = window._g45CrHtml(nm, ctx); window.g45CrSet('res', 'vic'); window.g45CrSet('selc', 'T');
        const tT = (z.innerHTML = window._g45CrHtml(nm, ctx), z.innerText); window.g45CrSet('selc', 'A');
        const tA = (z.innerHTML = window._g45CrHtml(nm, ctx), z.innerText); window.g45CrSet('selc', 'O');
        const tO = (z.innerHTML = window._g45CrHtml(nm, ctx), z.innerText); window.g45CrSet('selc', 'T');
        z.remove(); const keep = !!S.data[nm]; delete S.data[nm];
        o.crSelR = (keep && /Tests seuls/.test(tT) && /Total : 2\/4/.test(tT) && /Total : 0\/2/.test(tA) && /Total : 2\/2/.test(tO) && !/Phases finales/.test(tT)) || JSON.stringify({ keep, tT: tT.slice(0, 900), tA: (tA.match(/Total[^\n]*/) || [''])[0], tO: (tO.match(/Total[^\n]*/) || [''])[0] });
      } catch (e) { o.crSelR = 'erreur : ' + e.message; }
      try {
        /* 20261114a : palier réglable dans « Modifier » (Pastrnak 🏠 P1 → P2) */
        state.u.push({ n: 'Test Pal Joueur', s: '3', type: 'joueur', lc: { 'nhl|dom': 1 }, l: 1 }); const iP = state.u.length - 1;
        window.editUnit(iP); const ss = document.querySelectorAll('#edit-unit-pal select[data-g45pk]'); const ks = Array.prototype.map.call(ss, (x) => x.getAttribute('data-g45pk'));
        const sd = document.querySelector('#edit-unit-pal select[data-g45pk="nhl|dom"]'); if (sd) sd.value = '2'; window.saveEditUnit();
        const uP = state.u.filter((x) => x.n === 'Test Pal Joueur')[0] || {}; state.u = state.u.filter((x) => x.n !== 'Test Pal Joueur'); try { closeEditUnit(); } catch (e) {}
        o.palMain = (ks.join(',') === 'nhl|dom,nhl|ext' && uP.lc && uP.lc['nhl|dom'] === 2 && !uP.lc['nhl|ext'] && uP.l === 2) || JSON.stringify({ ks, lc: uP.lc, l: uP.l });
      } catch (e) { o.palMain = 'erreur : ' + e.message; }
      try {
        /* 20261114b : Compétitions rugby → « France » ne doit pas ouvrir / écraser la carte « France » ⚽ du mur */
        state.u.push({ n: 'Testland', s: '3', sport: '⚽' }); const tp0 = localStorage.getItem('g45_teams_perso');
        window.g45CompetOuvrir('Testland', '9', '17567', 'rugby', true); await new Promise((r) => setTimeout(r, 300));
        const tp = JSON.parse(localStorage.getItem('g45_teams_perso') || '{}'), cur = window._currentTeam || (typeof _currentTeam !== 'undefined' ? _currentTeam : '');
        state.u = state.u.filter((x) => x.n !== 'Testland'); if (tp0 === null) localStorage.removeItem('g45_teams_perso'); else localStorage.setItem('g45_teams_perso', tp0);
        o.competSp = (!tp.testland && tp['testland 🏉'] && tp['testland 🏉'].sport === 'rugby' && /Testland 🏉/.test(String(cur))) || JSON.stringify({ k: Object.keys(tp), cur });
      } catch (e) { o.competSp = 'erreur : ' + e.message; }
      try {
        /* 20261114j : NHL, deux matchs sur deux soirs de suite (journal en date locale, archives en date UTC du lendemain) */
        const c = window._g45SerLegsJ('Vainqueur + pointeur', 'Carolina Hurricanes');
        const ms = [['2025-11-11', 1, 1, 4, 0], ['2025-11-12', 1, 5, 2, 0]];   /* A : 10/11 au soir (perdu) ; B : 11/11 au soir (gagné) */
        const log = [{ gameDate: '2025-11-10', points: 1, h: 1 }, { gameDate: '2025-11-11', points: 1, h: 1 }];
        const R = window._g45SerStatJ(c, log, ms, 'dom', true, false);
        o.serB2b = (c && c.res === 'vqr' && c.pj === 'p' && JSON.stringify(R.sq) === '[false,true]') || JSON.stringify({ c, sq: R.sq });
      } catch (e) { o.serB2b = 'erreur : ' + e.message; }
      try {
        /* 20261114l : 📉 Cotes basses (Calculatrice) — tableau ×5 à 1,30 et règle d'Antoine sur 1,30 ❌ / 1,30 ❌ / 1,60 ✅ */
        const T = window._g45CbTable(1.3, 10, 5, 4), R = window._g45CbSim([{ c: 1.3, w: false }, { c: 1.3, w: false }, { c: 1.6, w: true }], { p1: 10, stop: 5 });
        const R2 = window._g45CbSim([{ c: 1.3, w: false }, { c: 1.3, w: false }, { c: 1.3, w: false }], { p1: 10, stop: 3 });
        window.g45CbSet('k', '5'); window.swCalc('cb'); const z = document.getElementById('calc-cb'), tx = z ? z.innerText : ''; window.swCalc('sb'); window.g45CbSet('k', '');   /* 20261123c : vide = règle → ×5 tapé pour ce test */
        o.cotesBasses = (Math.abs(T[1].ben - 5) < 1e-6 && Math.abs(T[3].ben - 65) < 1e-6 && T[3].tot === 1560 && Math.abs(R.regle.g - 50.67) < 0.01 && Math.abs(R.regle.mx - 190) < 0.01 && Math.abs(R.ck.g - 6) < 1e-6
          && R2.regle.ab === 1 && /Multiplicateur minimum/.test(tx) && /×4,34/.test(tx) && /1\s560/.test(tx) && z.style.display === 'none') || JSON.stringify({ T, R, R2, tx: tx.slice(0, 300) });
      } catch (e) { o.cotesBasses = 'erreur : ' + e.message; }
      try {
        /* 20261123c : Calculatrice rangée en 3 groupes + règle par défaut ×5,33 à 1,30 */
        window._g45CalcRanger(); window.swCalc('cb'); const zz = document.getElementById('calc-cb'), tz = zz ? zz.innerText : ''; window.swCalc('sb');
        const gs = Array.prototype.slice.call(document.querySelectorAll('#t-calc .calc-tabs .g45-cg')).map(function (g) { return Array.prototype.slice.call(g.querySelectorAll('.ctbtn')).map(function (b) { return b.id; }).join(','); });
        o.calcRange = (gs.length === 3 && /^ct-sb,ct-dt,ct-lay$/.test(gs[0]) && /ct-vb/.test(gs[1]) && /ct-arjel/.test(gs[1]) && /ct-cb/.test(gs[2]) && /Mises sous 1,50/.test(tz) && /×5,33/.test(tz)
          && document.getElementById('ct-sb').classList.contains('on')) || JSON.stringify({ gs, tz: tz.slice(0, 300) });
      } catch (e) { o.calcRange = 'erreur : ' + e.message; }
      try {
        /* 20261123e : ⏱️ quart-temps / mi-temps avec le plus de points (NBA) */
        const S = window._g45CrS, P = window._g45CrPasse, cx = S.ctx; S.ctx = { sp: 'basketball', lg: 'nba', id: '2' };
        const m = ['2026-01-01', 1, 160, 147, 0, 0, 'X']; m[13] = [[30, 25], [28, 20], [35, 30], [20, 22], [9, 8]];
        const m0 = ['2026-01-01', 1, 100, 90, 0, 0, 'Y'];
        const t = [P({ qtm: '3' }, m), !P({ qtm: '1' }, m), P({ mtm: '2' }, m), !P({ mtm: '1' }, m), !P({ qtm: 'p' }, m), !P({ qtm: '3' }, m0)];
        S.ctx = { sp: 'hockey', lg: 'nhl', id: '5' }; t.push(P({ qtm: '3' }, m0));   /* hors NBA / NFL : ignoré */
        S.ctx = cx; o.qtCr = t.every(Boolean) || JSON.stringify(t);
      } catch (e) { o.qtCr = 'erreur : ' + e.message; }
      try {
        /* 20261129i : quart-temps gagné avec handicap (qgq / qgs / QGH) + lecture du texte « 2e quart-temps : Lakers +1,5 » */
        const S = window._g45CrS, P = window._g45CrPasse, cx = S.ctx; S.ctx = { sp: 'basketball', lg: 'nba', id: '13' };
        const m = ['2026-01-01', 1, 113, 97, 0, 0, 'X']; m[13] = [[30, 25], [28, 20], [35, 30], [20, 22]];
        const t = [P({ qgq: '2', qgs: 'e', QGH: 0 }, m), !P({ qgq: '4', qgs: 'e', QGH: 0 }, m), !P({ qgq: '4', qgs: 'e', QGH: 1.5 }, m), P({ qgq: '4', qgs: 'e', QGH: 3.5 }, m),
          P({ qgq: '4', qgs: 'a', QGH: 0 }, m), !P({ qgq: '1', qgs: 'a', QGH: 1.5 }, m), P({ qgq: '1', qgs: 'a', QGH: 5.5 }, m)];
        S.ctx = cx;
        const l1 = window._g45SerCombo('2e quart-temps : Lakers +1,5', { sp: 'basketball', lg: 'nba', id: '13' }, 'Lakers') || '';
        const l2 = window._g45SerCombo('3e quart-temps : Celtics', { sp: 'basketball', lg: 'nba', id: '13' }, 'Lakers') || '';
        t.push(/2e quart-temps gagné par l'équipe \(\+1,5\)/.test(l1), /3e quart-temps gagné par l'adversaire/.test(l2) && !/\(/.test(l2));
        o.qgCr = t.every(Boolean) || JSON.stringify({ t, l1, l2 });
      } catch (e) { o.qgCr = 'erreur : ' + e.message; }
      try {
        /* 20261130a : ▶️ vidéo par but NHL (lien nhl.com/fr, but retrouvé par le score) + résumé / match condensé */
        const D = { header: { competitions: [{ date: '2026-11-29T22:00Z', competitors: [{ homeAway: 'home', team: { id: '1', abbreviation: 'BOS', displayName: 'Boston Bruins' } }, { homeAway: 'away', team: { id: '2', abbreviation: 'VAN', displayName: 'Vancouver Canucks' } }] }] },
          plays: [{ scoringPlay: true, period: { number: 1 }, team: { id: '1' }, text: 'Pavel Zacha Goal', homeScore: 1, awayScore: 0, clock: { displayValue: '17:13' } },
                  { scoringPlay: true, period: { number: 2 }, team: { id: '2' }, text: 'Zeev Buium Goal', homeScore: 1, awayScore: 1, clock: { displayValue: '14:45' } }] };
        const H = window._g45UsDeroule(D, 'hockey'), box = document.createElement('div'); box.innerHTML = H; document.body.appendChild(box);
        const id = (H.match(/id="(g45vb[a-z0-9]+)"/) || [])[1];
        window._g45NhlVidsPoser(id, { goals: [{ homeScore: 1, awayScore: 0, highlightClipSharingUrlFr: 'https://nhl.com/fr/video/van-bos-zacha-1' }, { homeScore: 1, awayScore: 1, highlightClipSharingUrl: 'javascript:alert(1)' }], threeMinRecapFr: '/fr/video/resume-1' });
        const as = Array.from(box.querySelectorAll('a')).map(x => x.textContent + '|' + x.href);
        o.nhlVid = (!!id && as.length === 2 && /▶️ Vidéo\|https:\/\/nhl\.com\/fr\/video\/van-bos-zacha-1/.test(as[0]) && /Résumé 3 min\|https:\/\/www\.nhl\.com\/fr\/video\/resume-1/.test(as[1])
          && !/g45vb/.test(window._g45UsDeroule(D, 'football'))) || JSON.stringify({ id, as });
        box.remove();
      } catch (e) { o.nhlVid = 'erreur : ' + e.message; }
      try {
        /* 20261130b : nouvelle fiche d'équipe (vrais calendriers ESPN Chiefs / Lyon sondés par Antoine le 30/11, allégés) */
        const T = window._g45FhT, FX = {"kc": [{"date": "2026-09-15T00:15Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 31.0, "displayValue": "31"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": false, "score": {"value": 10.0, "displayValue": "10"}, "team": {"id": "7", "abbreviation": "DEN", "displayName": "Denver Broncos"}}]}]}, {"date": "2026-09-21T00:20Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 33.0, "displayValue": "33"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": false, "score": {"value": 30.0, "displayValue": "30"}, "team": {"id": "11", "abbreviation": "IND", "displayName": "Indianapolis Colts"}}]}]}, {"date": "2026-09-27T17:00Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"value": 10.0, "displayValue": "10"}, "team": {"id": "15", "abbreviation": "MIA", "displayName": "Miami Dolphins"}}, {"homeAway": "away", "winner": true, "score": {"value": 24.0, "displayValue": "24"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-10-04T20:25Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"value": 27.0, "displayValue": "27"}, "team": {"id": "13", "abbreviation": "LV", "displayName": "Las Vegas Raiders"}}, {"homeAway": "away", "winner": true, "score": {"value": 30.0, "displayValue": "30"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-10-18T20:25Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 22.0, "displayValue": "22"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": false, "score": {"value": 6.0, "displayValue": "6"}, "team": {"id": "24", "abbreviation": "LAC", "displayName": "Los Angeles Chargers"}}]}]}, {"date": "2026-10-26T00:20Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 20.0, "displayValue": "20"}, "team": {"id": "26", "abbreviation": "SEA", "displayName": "Seattle Seahawks"}}, {"homeAway": "away", "winner": false, "score": {"value": 3.0, "displayValue": "3"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-11-01T21:25Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 28.0, "displayValue": "28"}, "team": {"id": "7", "abbreviation": "DEN", "displayName": "Denver Broncos"}}, {"homeAway": "away", "winner": false, "score": {"value": 24.0, "displayValue": "24"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-11-08T18:00Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 35.0, "displayValue": "35"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": false, "score": {"value": 12.0, "displayValue": "12"}, "team": {"id": "20", "abbreviation": "NYJ", "displayName": "New York Jets"}}]}]}, {"date": "2026-11-15T18:00Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"value": 13.0, "displayValue": "13"}, "team": {"id": "1", "abbreviation": "ATL", "displayName": "Atlanta Falcons"}}, {"homeAway": "away", "winner": true, "score": {"value": 35.0, "displayValue": "35"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-11-22T18:00Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 34.0, "displayValue": "34"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": false, "score": {"value": 7.0, "displayValue": "7"}, "team": {"id": "22", "abbreviation": "ARI", "displayName": "Arizona Cardinals"}}]}]}, {"date": "2026-11-27T01:20Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"value": 13.0, "displayValue": "13"}, "team": {"id": "2", "abbreviation": "BUF", "displayName": "Buffalo Bills"}}, {"homeAway": "away", "winner": false, "score": {"value": 10.0, "displayValue": "10"}, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-12-04T01:15Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "14", "abbreviation": "LAR", "displayName": "Los Angeles Rams"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-12-13T21:25Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "4", "abbreviation": "CIN", "displayName": "Cincinnati Bengals"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2026-12-22T01:15Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "17", "abbreviation": "NE", "displayName": "New England Patriots"}}]}]}, {"date": "2026-12-27T21:25Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "25", "abbreviation": "SF", "displayName": "San Francisco 49ers"}}]}]}, {"date": "2027-01-03T05:00Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "24", "abbreviation": "LAC", "displayName": "Los Angeles Chargers"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}]}]}, {"date": "2027-01-10T05:00Z", "competitions": [{"status": {"type": {"completed": false, "state": "pre"}}, "competitors": [{"homeAway": "home", "winner": null, "score": null, "team": {"id": "12", "abbreviation": "KC", "displayName": "Kansas City Chiefs"}}, {"homeAway": "away", "winner": null, "score": null, "team": {"id": "13", "abbreviation": "LV", "displayName": "Las Vegas Raiders"}}]}]}], "ol": [{"date": "2026-11-29T19:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876389/competitions/401876389/competitors/167/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876389/competitions/401876389/competitors/174/scores/38?lang=en&region=us", "value": 3.0, "displayValue": "3", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "174", "abbreviation": "MON", "displayName": "AS Monaco"}}]}]}, {"date": "2026-11-21T19:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876402/competitions/401876402/competitors/166/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "166", "abbreviation": "LILL", "displayName": "Lille"}}, {"homeAway": "away", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876402/competitions/401876402/competitors/167/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}, {"date": "2026-11-08T16:15Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876410/competitions/401876410/competitors/6997/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "6997", "abbreviation": "BRE", "displayName": "Brest"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876410/competitions/401876410/competitors/167/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}, {"date": "2026-11-01T16:15Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876418/competitions/401876418/competitors/167/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876418/competitions/401876418/competitors/7868/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "7868", "abbreviation": "ANG", "displayName": "Angers"}}]}]}, {"date": "2026-10-26T19:30Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876422/competitions/401876422/competitors/160/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "160", "abbreviation": "PSG", "displayName": "Paris Saint-Germain"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876422/competitions/401876422/competitors/167/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}, {"date": "2026-10-18T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876434/competitions/401876434/competitors/167/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876434/competitions/401876434/competitors/2502/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "2502", "abbreviation": "NICE", "displayName": "Nice"}}]}]}, {"date": "2026-10-09T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876447/competitions/401876447/competitors/175/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "175", "abbreviation": "RCL", "displayName": "Lens"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876447/competitions/401876447/competitors/167/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}, {"date": "2026-09-19T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876454/competitions/401876454/competitors/167/scores/38?lang=en&region=us", "value": 4.0, "displayValue": "4", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876454/competitions/401876454/competitors/169/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "169", "abbreviation": "REN", "displayName": "Stade Rennais"}}]}]}, {"date": "2026-09-12T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876460/competitions/401876460/competitors/6851/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "6851", "abbreviation": "PAR", "displayName": "Paris FC"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876460/competitions/401876460/competitors/167/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}, {"date": "2026-09-04T17:00Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876472/competitions/401876472/competitors/167/scores/38?lang=en&region=us", "value": 3.0, "displayValue": "3", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876472/competitions/401876472/competitors/172/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "172", "abbreviation": "AUX", "displayName": "AJ Auxerre"}}]}]}, {"date": "2026-08-29T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876481/competitions/401876481/competitors/167/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}, {"homeAway": "away", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876481/competitions/401876481/competitors/3236/scores/38?lang=en&region=us", "value": 1.0, "displayValue": "1", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "3236", "abbreviation": "HAC", "displayName": "Le Havre AC"}}]}]}, {"date": "2026-08-22T18:45Z", "competitions": [{"status": {"type": {"completed": true, "state": "post"}}, "competitors": [{"homeAway": "home", "winner": false, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876486/competitions/401876486/competitors/179/scores/38?lang=en&region=us", "value": 0.0, "displayValue": "0", "winner": false, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "179", "abbreviation": "TOU", "displayName": "Toulouse"}}, {"homeAway": "away", "winner": true, "score": {"$ref": "http://sports.core.api.espn.pvt/v2/sports/soccer/leagues/fra.1/events/401876486/competitions/401876486/competitors/167/scores/38?lang=en&region=us", "value": 2.0, "displayValue": "2", "winner": true, "source": {"id": "38", "description": "SA.ENVOY"}}, "team": {"id": "167", "abbreviation": "LYON", "displayName": "Lyon"}}]}]}]};
        const t = [T.rang('1st in AFC West') === "1er de l'AFC Ouest", T.rang('7th in French Ligue 1') === '7e de Ligue 1', T.rang('3rd in Pacific Division') === '3e de la Division Pacifique',
          T.bilan('6-2-4', 'soccer', 'fra.1') === '6 V · 2 N · 4 D', T.bilan('8-3', 'football', 'nfl') === '8 V · 3 D', T.bilan('18-7-4', 'hockey', 'nhl') === '18 V · 7 D · 4 DP',
          T.couleur({ color: 'ffffff', alternateColor: '1a1a1a' }, { color: '#1a3c8f' }) === '#1a3c8f', T.couleur({ color: 'e31837' }, {}) === '#e31837'];
        const Mk = T.matchs(FX.kc, '12'), Mo = T.matchs(FX.ol, '167');
        t.push(Mk.P.length === 11 && Mk.F.length >= 1 && Mk.P[0].r === 'd', Mo.P.length === 12 && Mo.P[0].r === 'd' && Mo.P[1].r === 'v' && Mo.P[0].adv === 'MON');
        const H = T.html({ nom: 'Kansas City Chiefs', u: { n: 'Kansas City Chiefs', sport: '🏈', l: 2 }, sp: 'football', lg: 'nfl', id: '12', c1: '#e31837', rang: "1er de l'AFC Ouest", bilan: '8 V · 3 D', P: Mk.P, F: Mk.F, saison: '2026-27', lgNom: 'NFL',
          roster: [{ id: '3139477', displayName: 'Patrick Mahomes', shortName: 'P. Mahomes', jersey: '15', age: 31, position: { abbreviation: 'QB' }, headshot: { href: 'https://a.espncdn.com/x.png' } }, { id: '15847', displayName: 'Travis Kelce', shortName: 'T. Kelce', jersey: '87', age: 37, position: { abbreviation: 'TE' } }],
          ar: { 3139477: ['Patrick Mahomes', '12', 11, { pTD: 22, rTD: 1 }], 15847: ['Travis Kelce', '12', 12, { reTD: 4, rTD: 1 }], 99: ['Autre', '5', 10, { rTD: 9 }] }, paris: [{ win: true, m: 10, cote: 1.8 }, { win: false, m: 5, cote: 2 }] });
        t.push(/1er de l'AFC Ouest/.test(H), /8 V · 3 D/.test(H), !/📅 Prochains matchs/.test(H), /⭐ Meneurs/.test(H), /TD à la passe/.test(H) && />22</.test(H), /👥 Effectif/.test(H), /QB #15 · 31 ans/.test(H), !/Autre/.test(H), /1\/2 · <b[^>]*>\+3,00 €/.test(H), /🪜 P2/.test(H));
        /* 20261130n : prochains matchs = nom ENTIER de l'adversaire + 🏠 / ✈️ */
        /* 20261202l : liste du haut retirée ; « Prochains matchs » des Saisons au même format, avec la flèche › qui ouvre le match */
        _g45AVenir['Test FC'] = [{ id: '901', competition: 'eng.1', date: '2026-12-02T20:30:00Z', homeTeam: 'Test FC', awayTeam: 'Leeds United', _dom: true }, { id: '902', competition: 'eng.1', date: '2026-12-05T21:00:00Z', homeTeam: 'Brentford', awayTeam: 'Test FC', _dom: false }];
        _g45AVenir['Test FC'].push({ id: '903', competition: 'uefa.champions', date: '2026-12-08T21:00:00Z', homeTeam: 'Barcelona', awayTeam: 'Test FC', _dom: false });
        const HB = _g45BlocAVenir('Test FC'), HC = _g45BlocAVenir('Test FC', { 'sf-Championnat': true }), HL = _g45BlocAVenir('Test FC', { 'sf-Ligue_des_Champions': true }); delete _g45AVenir['Test FC'];
        /* 20261202m : les Prochains matchs suivent « Filtrer par compétition » */
        t.push(/Barcelona/.test(HB) && !/Barcelona/.test(HC) && /Leeds/.test(HC) && /Barcelona/.test(HL) && !/Leeds/.test(HL) && _g45AvFamille('eng.league_cup') === 'Coupe Nationale' && _g45AvFamille('eng.fa') === 'Coupe Nationale' && _g45AvFamille('fra.1') === 'Championnat');
        t.push(/Leeds United/.test(HB) && /🏠 Domicile/.test(HB) && /✈️ Extérieur/.test(HB) && /toggleSaisonMatchDetail/.test(HB) && /font-size:26px[^>]*>›/.test(HB) && /smd-panel/.test(HB) && /#f5c542/.test(HB));
        /* 20261130p : fiche d'une carte « logo au centre » (France ⚽) → grand blason, plus de fond bleu ; sans bannière → fond couleur */
        const Hf = T.html({ nom: 'France', u: { n: 'France', sport: '⚽', l: 1 }, sp: 'soccer', lg: 'fifa.world', id: '478', c1: '#1a3c8f', rang: '', bilan: '', P: [], F: [], saison: '2026-27', lgNom: 'UEFA', roster: [], ar: {}, paris: [] });
        window._g45HfTest = Hf;
        t.push(!!(window._g45FondLogo && window._g45FondLogo('France', { n: 'France', sport: '⚽' })) ? (/height:150px/.test(Hf) && !/linear-gradient\(160deg,#1a3c8f/.test(Hf)) : true, /linear-gradient\(160deg,#e31837/.test(H) || /<img src="[^"]+" alt="" aria-hidden="true"/.test(H));
        o.ficheEq = t.every(Boolean) || JSON.stringify(t);
      } catch (e) { o.ficheEq = 'erreur : ' + e.message; }
      try {
        /* 20261130c : France 🏉 ≠ coq foot ; Shiffrin = photo Wikipédia fixe */
        const F = window._G45_FOND_LOGO, coq = F.france; F.france_r = 'https://x/ffr.png';
        const uR = { n: 'France', sport: '🏉' }, uF = { n: 'France', sport: '⚽' };
        const t = [window._g45FondLogo('France', uR) === true, window._g45FondVal(uR) === 'https://x/ffr.png', window._g45FondVal(uF) === coq, /Shiffrin_M%C3%A9ribel/.test(g45VisuelCache('Shiffrin'))];
        delete F.france_r; o.fondRg = t.every(Boolean) || JSON.stringify(t);
      } catch (e) { o.fondRg = 'erreur : ' + e.message; }
      try {
        /* 20261123i : ticket « Kelce ou Rice » → 2 joueurs (mode ou) ; « A et B » → mode et ; objet testé sans formulaire : découpage seul */
        const o1 = { joueur: 'Travis Kelce ou Rashee Rice' }, o2 = { joueur: 'A Un + B Deux & C Trois' }, o3 = { joueur: 'Kylian Mbappé' };
        _g45TkJoueurs(o1); _g45TkJoueurs(o2); _g45TkJoueurs(o3);
        g45JReset('n'); const nj = document.getElementById('n-joueur'); if (nj) nj.value = o1.joueur; _g45TkJoueursPoser(o1, 'n');
        const FJ = _g45FormJoueurs('n'), md = (document.getElementById('n-jmode-val') || {}).value; g45JReset('n');
        o.tkJ2 = (o1._jL.length === 2 && o1.joueur === 'Travis Kelce' && o1._jM === 'ou' && o2._jL.length === 3 && o2._jM === 'et' && o3._jL.length === 1 && o3.joueur === 'Kylian Mbappé'
          && (!nj || (FJ.length === 2 && FJ[1].nom === 'Rashee Rice' && md === 'ou'))) || JSON.stringify({ a: o1._jL, b: o2, FJ, md });
      } catch (e) { o.tkJ2 = 'erreur : ' + e.message; }
      try {
        /* 20261123j : « Ton pari » joueurs en OU / ET sur les archives (fetch simulé) — A marque au 1er match, B au 2e, B absent au 3e */
        const f0 = window.fetch, J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        window.fetch = function (u) { u = String(u); if (u.indexOf('/cotes/football-us/') < 0) return f0.apply(this, arguments); const p = u.split('?')[0];
          if (/\/joueurs\.json$/.test(p)) return J({ A1: ['Al Pha', '14', 3, {}], B2: ['Be Ta', '14', 2, {}] });
          if (/\/equipes\.json$/.test(p)) return J({ 14: ['Team Q', 'TQ', 2], 15: ['Opp Q', 'OQ', 2] });
          if (/\/joueurs\/A1\.json$/.test(p)) return J({ m: [[1e12, 'x', 'E1', '14', { J: 1, reTD: 1 }, null, 'h'], [1e12 + 1e9, 'x', 'E2', '14', { J: 1 }, null, 'h'], [1e12 + 2e9, 'x', 'E3', '14', { J: 1 }, null, 'h']] });
          if (/\/joueurs\/B2\.json$/.test(p)) return J({ m: [[1e12, 'x', 'E1', '14', { J: 1 }, null, 'h'], [1e12 + 1e9, 'x', 'E2', '14', { J: 1, reTD: 1 }, null, 'h']] });
          if (/\/equipes\/14\.json$/.test(p)) return J({ m: [[1e12, 'x', 'E1', 'h', [20, 10], 2, 0, '15'], [1e12 + 1e9, 'x', 'E2', 'h', [20, 10], 2, 0, '15'], [1e12 + 2e9, 'x', 'E3', 'h', [20, 10], 2, 0, '15']] });
          return Promise.resolve(new Response('', { status: 404 })); };
        const F = window._g45FicheJoueur, R1 = await F('Al Pha', 'tout', 'Marqueur de touchdown', '', 'football', 'Team Q', 1), R2 = await F('Al Pha', 'tout', 'Marqueur de touchdown', '', 'football', 'Team Q', 1, ['Al Pha', 'Be Ta'], 'ou'), R3 = await F('Al Pha', 'tout', 'Marqueur de touchdown', '', 'football', 'Team Q', 1, ['Al Pha', 'Be Ta'], 'et');
        window.fetch = f0;
        const tt = (R) => R && R.tt ? R.tt.ok + '/' + R.tt.n : JSON.stringify(R && R.err);
        o.ficheMulti = (tt(R1) === '1/3' && tt(R2) === '2/2' && tt(R3) === '0/2' && /OU/.test(R2.lib) && /ET/.test(R3.lib)) || [tt(R1), tt(R2), tt(R3)].join(' | ');
      } catch (e) { o.ficheMulti = 'erreur : ' + e.message; }
      try {
        /* 20261123l : 🔄 Calculer mes séries — carte McDavid « au moins un de (Connor McDavid, Leon Draisaitl) buteur » */
        const M1 = window._g45SerMultiJ('✈️ au moins un de (Connor McDavid, Leon Draisaitl) buteur'), M2 = window._g45SerMultiJ('🏠 Kane et Musiala buteurs'), M3 = window._g45SerMultiJ('🏠 Haaland buteur');
        const L1 = [{ gameDate: '2026-01-01', eid: '1', goals: 0, assists: 1 }, { gameDate: '2026-01-03', eid: '2', goals: 1, assists: 0 }, { gameDate: '2026-01-05', eid: '3', goals: 0, assists: 0 }];
        const L2 = [{ gameDate: '2026-01-01', eid: '1', goals: 1, assists: 0 }, { gameDate: '2026-01-03', eid: '2', goals: 0, assists: 0 }];
        const FU = window._g45SerFusionJ(L1, [L2], 'un'), FE = window._g45SerFusionJ(L1, [L2], 'et');
        /* 20261201n : même soir, AUTRE match (Rantanen avec Colorado pendant Dallas) → pas compté */
        const FX = window._g45SerFusionJ([{ gameDate: '2025-01-10', eid: '50', goals: 0 }, { gameDate: '2025-01-12', eid: '51', goals: 1 }], [[{ gameDate: '2025-01-10', eid: '99', goals: 2 }, { gameDate: '2025-01-12', eid: '51', goals: 0 }]], 'un');
        if (!(FX.length === 1 && FX[0].eid === '51')) o.serMulti0 = 'duo autre match : ' + JSON.stringify(FX);
        const M4 = window._g45SerMultiJ('🏠 au moins un de (Kyle Connor ou Mark Scheifele) buteur'), LJ4 = window._g45SerLegsJ('🏠 buteur', 'Winnipeg Jets');
        const H5 = _g45UlPsHtml({ ps: { sig: 'glob|x', lib: 'au moins un de (A, B) buteur', k: 'glob', ans: ['2026-27'], p: [1], tot: 1, at: Date.now() }, note: 'Winnipeg Jets 🏠 au moins un de (A ou B) buteur' });
        if (!(M4 && M4.L.join('|') === 'Kyle Connor|Mark Scheifele' && LJ4 && LJ4.pj === 'g' && H5 === '')) o.serMulti0 = JSON.stringify({ M4, LJ4, H5: H5.slice(0, 60) });
        o.serMulti = !o.serMulti0 && (M1 && M1.L.length === 2 && M1.L[1] === 'Leon Draisaitl' && M1.m === 'un' && M2 && M2.m === 'et' && M2.L.join('|') === 'Kane|Musiala' && M3 === null
          && FU.length === 2 && FU[0].goals === 1 && FU[1].goals === 1 && FE[0].goals === 0 && FE[1].goals === 0) || o.serMulti0 || JSON.stringify({ M1, M2, M3, FU, FE });
      } catch (e) { o.serMulti = 'erreur : ' + e.message; }
      try {
        /* 20261123m : ⬅️ flèche retour = onglet précédent, ferme d'abord une fenêtre ouverte */
        const vis = () => { let t = null; document.querySelectorAll('.tab').forEach((x) => { if (!t && x.id && x.style.display !== 'none' && x.getClientRects().length) t = x.id; }); return t; };
        const t0 = vis(); window._g45RetourInit(); const att = () => new Promise((r) => setTimeout(r, 350));
        showTab('t-outils', null); showTab('t-stats', null);
        history.back(); await att(); const v1 = vis();
        let md = document.getElementById('edit-bet-modal'); if (md) md.style.display = 'flex';
        history.back(); await att(); const v2 = vis(), m2 = md ? md.style.display : 'none';
        showTab(t0 || 't-home', null);
        o.retour = (v1 === 't-outils' && v2 === 't-outils' && m2 === 'none') || JSON.stringify({ t0, v1, v2, m2 });
      } catch (e) { o.retour = 'erreur : ' + e.message; }
      try {
        /* 20261123n : ligne 📌 ✈️ cachée quand la carte n'a plus de pari ✈️ */
        const ps = { sig: 'ext|x', lib: 'au moins un de (A, B) buteur', k: 'ext', ans: ['2026-27'], p: [1], tot: 1, at: Date.now() };
        const h1 = _g45UlPsHtml({ ps: ps, note: 'Edmonton Oilers 🏠 Buteur' }), h2 = _g45UlPsHtml({ ps: ps, note: 'Edmonton Oilers 🏠 Buteur ✈️ Buteur' });
        o.psLieu = (h1 === '' && /au moins un de/.test(h2)) || JSON.stringify({ h1: h1.slice(0, 80), h2: h2.slice(0, 80) });
      } catch (e) { o.psLieu = 'erreur : ' + e.message; }
      try {
        /* 20261123q : 🎾 direct tennis (scoreboard simulé) — Zverev a perdu le 1er set 4-6, 2e set 3-1 en cours ; pari « Remporter un set : Zverev » */
        const f0 = window.fetch, J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        let etat = 'in', l1 = [{ value: 4 }, { value: 3 }], l2 = [{ value: 6 }, { value: 1 }];
        window.fetch = function (u) { u = String(u); if (u.indexOf('/sports/tennis/atp/scoreboard') < 0) return f0.apply(this, arguments);
          return J({ events: [{ groupings: [{ grouping: { displayName: 'Men\'s Singles' }, competitions: [{ id: 'T1', status: { type: { state: etat } }, competitors: [{ athlete: { displayName: 'Carlos Alcaraz' }, linescores: l2 }, { athlete: { displayName: 'Alexander Zverev' }, linescores: l1 }] }] }] }] }); };
        const h = { id: 'tz1', n: 'Alexandre Zverev', target: 'Alexandre Zverev vs Carlos Alcaraz', type: 'Remporter un set : Zverev', sport: '🎾', date: '2026-11-22' };
        const a1 = await window._g45TnLive(h);
        etat = 'post'; l1 = [{ value: 4 }, { value: 6 }, { value: 2 }]; l2 = [{ value: 6 }, { value: 3 }, { value: 6 }];
        const h2 = Object.assign({}, h, { date: '2026-11-23' }); const a2 = await window._g45TnLive(h2);
        window.fetch = f0;
        o.tnLive = (/EN DIRECT/.test(a1) && /Zverev 4-6 · 3-1 Alcaraz/.test(a1) && /2e set/.test(a1) && /⏳/.test(a1) && /Terminé/.test(a2) && /✅ gagné/.test(a2)) || JSON.stringify({ a1: a1.replace(/<[^>]+>/g, ''), a2: a2.replace(/<[^>]+>/g, '') });
      } catch (e) { o.tnLive = 'erreur : ' + e.message; }
      try {
        /* 20261123x : 🎾 pari tennis réglé → rond = vainqueur du match (ESPN simulé, winner: true) */
        const f0 = window.fetch, J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        window.fetch = function (u) { u = String(u); if (u.indexOf('/sports/tennis/') < 0) return f0.apply(this, arguments); if (u.indexOf('/atp/') < 0) return J({ events: [] });
          return J({ events: [{ groupings: [{ grouping: { displayName: 'Men\'s Singles' }, competitions: [{ id: 'T2', status: { type: { state: 'post' } }, competitors: [{ athlete: { displayName: 'Carlos Alcaraz' }, winner: true, linescores: [{ value: 6 }, { value: 6 }] }, { athlete: { displayName: 'Alexander Zverev' }, winner: false, linescores: [{ value: 4 }, { value: 3 }] }] }] }] }] }); };
        const h = { id: 'twx' + Date.now(), n: 'SIMPLE', target: 'Alexandre Zverev vs Carlos Alcaraz', joueur: 'Zverev', type: 'Remporter pas de set', sport: '🎾', date: '2026-11-22', isPending: false, win: true };
        const v0 = window._g45TnVainqueur(h), vP = window._g45TnVainqueur(Object.assign({}, h, { id: 'twp', isPending: true }));
        await new Promise(r => setTimeout(r, 1500));
        const v1 = window._g45TnVainqueur(h), r1 = _g45IdJoueur(h, '');
        window.fetch = f0;
        o.tnVainq = (v0 === '' && vP === '' && v1 === 'Carlos Alcaraz' && /data-g45jph="Carlos Alcaraz"/.test(r1) && />CA</.test(r1)) || JSON.stringify({ v0, vP, v1, r1: r1.slice(0, 160) });
      } catch (e) { o.tnVainq = 'erreur : ' + e.message; }
      try {
        /* 20261123r : 🚑 absents foot Premier League via FPL (simulé) */
        const fF = window.fplFetch;
        window.fplFetch = async () => ({ teams: [{ id: 1, name: 'Arsenal', short_name: 'ARS' }, { id: 13, name: 'Man City', short_name: 'MCI' }],
          elements: [{ id: 5, team: 1, first_name: 'Bukayo', second_name: 'Saka', element_type: 3, status: 'i', news: 'Hamstring', news_added: '2026-11-20T10:00:00Z', goals_scored: 6, assists: 4 },
            { id: 6, team: 1, first_name: 'Ben', second_name: 'White', element_type: 2, status: 'd', chance_of_playing_next_round: 75, goals_scored: 0, assists: 1 },
            { id: 7, team: 1, first_name: 'Prêté', second_name: 'Ailleurs', element_type: 4, status: 'u' },
            { id: 9, team: 13, first_name: 'Erling', second_name: 'Haaland', element_type: 4, status: 'a', goals_scored: 12, assists: 2 }] });
        const ob = { u: { sport: '⚽' }, nom: 'Arsenal', adv: 'Manchester City', date: '2026-11-29', f: 'strat' };
        window._g45TkAbs.html(ob); await new Promise((r) => setTimeout(r, 300)); const ha = String(window._g45TkAbs.html(ob) || '').replace(/<[^>]+>/g, ' ');
        const ob2 = { u: { sport: '⚽' }, nom: 'Lyon', adv: 'Marseille', date: '2026-11-29', f: 'strat' };
        window._g45TkAbs.html(ob2); await new Promise((r) => setTimeout(r, 300)); const hb = window._g45TkAbs.html(ob2);
        const ob3 = { u: { sport: '⚽' }, nom: 'Paris SG', adv: 'Lyon', date: '2026-11-29', f: 'strat', comp: 'Ligue 1' };
        window._g45TkAbs.html(ob3); await new Promise((r) => setTimeout(r, 300)); const hc = String(window._g45TkAbs.html(ob3) || '');
        if (!/Compos probables Ligue 1/.test(hc) || !/ligue1\.com/.test(hc)) o.absFpl0 = 'L1 ' + hc.slice(0, 120);
        window.fplFetch = fF;
        o.absFpl = !o.absFpl0 && (/Fantasy Premier League/.test(ha) && /Bukayo Saka/.test(ha) && /milieu/.test(ha) && /6 buts/.test(ha) && /incertain 75 %/.test(ha) && !/Ailleurs/.test(ha) && /Manchester City : aucun/.test(ha) && hb === '') || o.absFpl0 || JSON.stringify({ ha: ha.slice(0, 400), hb });
      } catch (e) { o.absFpl = 'erreur : ' + e.message; }
      try {
        /* 20261123s : 📋 stats des joueurs NFL (fenêtre de match) */
        const h0 = state.h; state.h = [{ id: 'q1', joueur: 'Travis Kelce', type: 'Marqueur de TD' }, { id: 'q2', type: 'Double chance marqueur de touchdowns - R. Rice ou T. Johnson', n: 'Kansas City Chiefs' }];
        const D = { boxscore: { players: [{ team: { displayName: 'Kansas City Chiefs', color: 'e31837' }, statistics: [
          { name: 'passing', labels: ['C/ATT', 'YDS', 'AVG', 'TD', 'INT', 'SACKS', 'QBR', 'RTG'], athletes: [{ athlete: { displayName: 'Patrick Mahomes' }, stats: ['4/5', '36', '7.2', '1', '0', '0-0', '80', '120'] }] },
          { name: 'receiving', labels: ['REC', 'YDS', 'AVG', 'TD', 'LONG', 'TGTS'], athletes: [{ athlete: { displayName: 'Travis Kelce' }, stats: ['2', '13', '6.5', '1', '8', '3'] }, { athlete: { displayName: 'Emmett Johnson' }, stats: ['1', '8', '8.0', '0', '8', '1'] }] }] },
          { team: { displayName: 'Arizona Cardinals' }, statistics: [{ name: 'rushing', labels: ['CAR', 'YDS', 'AVG', 'TD', 'LONG'], athletes: [{ athlete: { displayName: 'James Conner' }, stats: ['3', '10', '3.3', '0', '5'] }] }] }] } };
        window._g45SjSel = ''; const D2 = { boxscore: { players: [D.boxscore.players[1], D.boxscore.players[0]] } }, Hs = _g45NflFeuilleHtml(D2);   /* équipe du pari (⭐) montrée d'abord */
        window._g45SjSel = 'Arizona Cardinals'; const Hs2 = _g45NflFeuilleHtml(D2); window._g45SjSel = '';
        const vis = (x) => (x.match(/class="g45sj-t"[^>]*style="([^"]*)"/g) || []).map((m) => /display:none/.test(m) ? 0 : 1).join('');
        if (!(vis(Hs) === '01' && vis(Hs2) === '10')) o.nflJ0 = 'sel ' + vis(Hs) + ' / ' + vis(Hs2);
        const H = _g45NflFeuilleHtml(D), T = H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); state.h = h0;
        o.nflJ = (/Stats des joueurs/.test(T) && /Patrick Mahomes 🎯🏈 4\/5 36 1 0/.test(T) && /⭐ Travis Kelce 🏈 2 13 1 3/.test(T) && /⭐ Emmett Johnson 1 8 0 1/.test(T) && /James Conner/.test(T) && !/⭐ Patrick/.test(T) && /data-g45pl="x"/.test(H) && !o.nflJ0 && _g45NflFeuilleHtml({}) === '') || o.nflJ0 || T.slice(0, 400);
      } catch (e) { o.nflJ = 'erreur : ' + e.message; }
      try {
        /* 20261114m : série coupée en fin de saison → continue sur la suivante (1,30 ❌ en 2025, 1,60 ✅ en 2026) */
        const RS = window._g45CbSimS([{ sa: '2025', ms: [{ c: 1.3, w: false }] }, { sa: '2026', ms: [{ c: 1.6, w: true }] }], { p1: 10, stop: 5 });
        o.cbSuite = (Math.abs(RS[0].regle.g + 10) < 1e-6 && Math.abs(RS[1].regle.g - 18) < 1e-6 && RS.fin.regle === 0) || JSON.stringify(RS);
      } catch (e) { o.cbSuite = 'erreur : ' + e.message; }
      try {
        /* 20261114n : méthode 📉 Cotes basses (Engager) — P1 10 ; 1,30 ❌ ; 1,30 → 10 × (1/0,3 + 2) ; ❌ ; 1,60 → pertes × 3 ; ✅ → P1 ; arrêt C3 */
        const C = window._g45CbMeth, u = { n: 'T', cbP1: 10, cbR: 'a' }, k = 'x|dom', a = [];
        a.push(C.mise(u, k, 1.3)); C.avance(u, k, 10, false); a.push(C.mise(u, k, 1.3)); C.avance(u, k, a[1], false); a.push(C.mise(u, k, 1.6)); C.avance(u, k, a[2], true); a.push(C.st(u, k).p);
        const v = { n: 'V', cbP1: 10, cbStop: 3 }; C.avance(v, k, 10, false); C.avance(v, k, 53.34, false); C.avance(v, k, 99, false); a.push(C.st(v, k).p);
        window.g45BilMeth('cb'); a.push(window._g45BilMeth); window.g45BilMeth('mont');
        o.cbMeth = JSON.stringify(a) === JSON.stringify([10, 53.34, 190.02, 1, 1, 'cb']) || JSON.stringify(a);
      } catch (e) { o.cbMeth = 'erreur : ' + e.message; }
      try {
        /* 20261114o : bloc 📉 Cotes basses du Tableau de bord (chiffres, bouton graphique 20261115x, carte équipe + lieu) */
        const a0 = state.a, t = Date.now();
        state.a = [{ id: String(t - 2000), meth: 'cb', n: 'ZZ', mk: 'x|dom', m: 10, cote: 1.3, win: false, mp: 1 }, { id: String(t - 1000), meth: 'cb', n: 'ZZ', mk: 'x|dom', m: 53.34, cote: 1.3, win: true, mp: 2 }].concat(a0 || []);
        const ht = window._g45CbTdb(); state.a = a0;
        o.cbTdb = (/📉 Cotes basses/.test(ht) && /Voir le graphique/.test(ht) && !/<svg/.test(ht) && /✅ 1 · ❌ 1/.test(ht) && /ZZ 🏠/.test(ht) && /\+6,00 €/.test(ht)) || ht.replace(/<[^>]+>/g, ' ').slice(0, 400);
      } catch (e) { o.cbTdb = 'erreur : ' + e.message; }
      try {
        /* 20261115y : « Et si j'avais joué autrement ? » rejoué avec les VRAIES cotes (cq) + ligne 📉 (match < 1,20 sauté) */
        const R = window._g45MethT.reel('1010011', [1.5, 1.3, 0, 1.8, 1.1, 2, 1.4], 1.7, [1, 2, 6], 1), r2 = function (x) { return Math.round(x * 100) / 100; };
        const v = [r2(R.mont.b), R.mont.mx, r2(R.mont.mn), r2(R.mont.ch), r2(R.fix.b), r2(R.cb.b), R.cb.n];
        o.methReel = JSON.stringify(v) === JSON.stringify([4.3, 6, -2.1, 3, -0.4, 3.15, 6]) || JSON.stringify(v);
      } catch (e) { o.methReel = 'erreur : ' + e.message; }
      try {
        /* 20261115z : carte retirée du mur (joueur) → fond Par carte avec sa photo gardée */
        const a0 = state.a; state.a = [{ id: '1', n: 'Zed Fantome', sport: '🏒', m: 1, cote: 2, win: true }].concat(a0 || []);
        localStorage.setItem(_g45JoueurVisCle('Zed Fantome', 'hockey'), JSON.stringify({ t: Date.now(), cut: 'https://x.test/zed.png', fan: '', thumb: '' }));
        const F = window._g45CkFond('Zed Fantome'); state.a = a0;
        o.ckFondRet = (F && F.cut === 'https://x.test/zed.png') || JSON.stringify(F);
      } catch (e) { o.ckFondRet = 'erreur : ' + e.message; }
      try {
        /* 20261114p : essai joueur — NHL pointeur palier 1 (G + A ≥ 1) et NBA points « plus de la ligne » */
        const J = window._g45CbJMatch, T = window._g45CbJT;
        const x1 = [0, '', '', '6', { J: 1, A: 1 }, { '218': [[1, 1.22], [2, 2]] }, 'h'], x2 = [0, '', '', '6', { J: 1 }, { '218': [[1, 1.22]] }, 'a'], x3 = [0, '', '', '20', { PTS: 14 }, { '1': [[15.5, 1.94], [15.5, 1.83]] }, 'a'], x4 = [0, '', '', '6', { G: 1 }, null, 'h'];
        const r1 = J(x1, T.hockey[0]), r2 = J(x2, T.hockey[0]), r3 = J(x3, T.basketball[0]), r4 = J(x4, T.hockey[2]);
        o.cbJoueur = (r1 && r1.c === 1.22 && r1.w === true && r1.h === 1 && r2 && r2.w === false && r2.h === 0 && r3 && r3.c === 1.94 && r3.w === false && r4 === null) || JSON.stringify([r1, r2, r3, r4]);
      } catch (e) { o.cbJoueur = 'erreur : ' + e.message; }
      try {
        /* 20261114q : cote plancher 1,20 — Engager : 1,06 sauté (mise 0), 1,20 joué ; Calculatrice : 1,06 ignoré, la série attend */
        const C = window._g45CbMeth, u = { n: 'P', cbP1: 10 }, u0 = { n: 'Q', cbP1: 10, cbPl: 0 };
        const RS = window._g45CbSimS([{ sa: 'x', ms: [{ c: 1.59, w: false }, { c: 1.06, w: true }, { c: 1.6, w: true }] }], { p1: 10, stop: 5, pl: 1.2 });
        o.cbPlancher = (C.saute(u, 1.06) && C.mise(u, 'k', 1.06) === 0 && !C.saute(u, 1.2) && C.mise(u, 'k', 1.2) === 10 && !C.saute(u0, 1.06) && Math.abs(RS[0].regle.g - 8) < 1e-6) || JSON.stringify([C.saute(u, 1.06), C.mise(u, 'k', 1.2), RS]);
      } catch (e) { o.cbPlancher = 'erreur : ' + e.message; }
      try {
        /* 20261114s : pastilles de méthode — carte : 🚀 Palier + 📉 🏠 C2 ; pari : 📉 Cotes basses C2 / 🚀 Cockpit */
        const P = window._g45UlPaliers({ l: 2, lcb: { 'liga|dom': { p: 2, prev: 10, per: 10 }, 'liga|ext': { p: 1 } }, lm: { fib: { 'x|': 3 } } });
        const b1 = window._g45MethPill({ meth: 'cb', mp: 2 }), b2 = window._g45MethPill({ isS: true }), b3 = window._g45MethPill({});
        o.methPill = (/🚀 Palier 2/.test(P) && /📉 🏠 C2/.test(P) && /✈️ C1/.test(P) && /🐚 🌍 F3/.test(P) && /📉 Cotes basses C2/.test(b1) && /🚀 Cockpit/.test(b2) && b3 === '') || JSON.stringify([P, b1, b2, b3]);
      } catch (e) { o.methPill = 'erreur : ' + e.message; }
      try {
        /* 20261114t : 📉 🛡️ ×2,5 puis ×3 (par défaut) ; 🚀 P2 × 2,5 (grille lue 10/25/75, P1 auto ÷ 1 + 2,5 × (3^(N−1) − 1) / 2) */
        const C = window._g45CbMeth, u = { n: 'S', cbP1: 10 }, k = 'y|dom', a = [];
        C.avance(u, k, 10, false); a.push(C.mise(u, k, 1.6)); C.avance(u, k, 25, false); a.push(C.mise(u, k, 1.6)); a.push(C.mise(u, k, 1.3));
        const R = window._g45CbSimS([{ sa: 'x', ms: [{ c: 1.5, w: false }, { c: 1.5, w: false }, { c: 1.5, w: true }] }], { p1: 10, stop: 5, r: 's' });
        const s0 = state.ckP25; state.ckP25 = true; const G = window._g45P25([10, 20, 60, 180]), Gp = window._g45P25([10, 15, 40]), P = window._g45PctT.p1(1000, 6); state.ckP25 = false; const G0 = window._g45P25([10, 20, 60]); state.ckP25 = s0;
        o.p25 = (a[0] === 25 && a[1] === 75 && Math.abs(a[2] - 25 * (1 / 0.3 + 2)) < 0.02 && Math.abs(R[0].regle.g - 2.5) < 1e-6 && JSON.stringify(G) === '[10,25,75,225]' && JSON.stringify(Gp) === '[10,15,40]' && P === 3.29 && JSON.stringify(G0) === '[10,20,60]') || JSON.stringify([a, R[0], G, Gp, P, G0]);
      } catch (e) { o.p25 = 'erreur : ' + e.message; }
      try {
        /* 20261114u : paliers dans l'essai — pire palier par saison + paliers où les séries sont gagnées */
        const R = window._g45CbSimS([{ sa: 'x', ms: [{ c: 1.6, w: false }, { c: 1.6, w: false }, { c: 1.6, w: true }, { c: 1.7, w: true }] }], { p1: 10, stop: 5, r: 's' });
        o.cbPal = (R[0].regle.pp === 3 && R.dist.regle[3] === 1 && R.dist.regle[1] === 1 && R[0].ck.pp === 3 && R[0].regle.d[3] === 1 && R[0].ck.d[1] === 1) || JSON.stringify(R);
      } catch (e) { o.cbPal = 'erreur : ' + e.message; }
      try {
        /* 20261114x : critères de l'essai — victoire = m[11][0] même à l'extérieur ; plus / moins ligne book ; handicap ; autre critère + cote moyenne */
        const F = window._g45CbMsP, ms = [{ h: 0, p: 2, q: 1, co: [1.4, 4.5, 7], tl: 2.5, to: [1.8, 2], hl: -1.5, ho: [2.1, 1.7] }, { h: 1, p: 1, q: 1, co: [1.3, 5, 9], tl: 2, to: [1.9, 1.9], hl: -1.5, ho: [2, 1.8] }];
        const v = F(ms, { pari: 'v' }), n = F(ms, { pari: 'n' }), o2 = F(ms, { pari: 'o' }), u = F(ms, { pari: 'u' }), hc = F(ms, { pari: 'h' }), x = F(ms, { pari: 'x', cr: 'vm', cn: '4,5', cx: '1,25' });
        const n6 = F([{ h: 1, p: 3, q: 2, ot: 1, co: [1.6, 0, 2.4] }, { h: 1, p: 3, q: 1, ot: 0, co: [1.6, 0, 2.4] }], { pari: 'n60', cx: '4,2' }), v6 = F([{ h: 1, p: 3, q: 2, ot: 1, co: [1.6, 0, 2.4] }, { h: 1, p: 3, q: 1, ot: 0, co: [1.6, 0, 2.4] }], { pari: 'v60', cx: '1,9' });
        o.cbCrit = (n6[0].w && !n6[1].w && n6[0].c === 4.2 && !v6[0].w && v6[1].w && v6[1].c === 1.9 && v[0].c === 1.4 && v[0].w && !v[1].w && n[1].w && n[1].c === 5 && o2.length === 1 && o2[0].w && u.length === 1 && !u[0].w && hc[0].c === 2.1 && hc[0].w === false && hc[1].w === false && x[0].w && x[0].c === 1.25 && !x[1].w) || JSON.stringify({ v, n, o2, u, hc, x });
      } catch (e) { o.cbCrit = 'erreur : ' + e.message; }
      try {
        /* 20261115h : 💶 « Si tu l'avais joué en… » 📉 — 1,60 ❌ (10) → 1,60 ❌ (25) → 1,60 ✅ (75) = +10 ; 1,10 sauté ; 1,30 après une défaite = 10 × (1/0,3 + 2) */
        const F = window._g45CrSimT, R1 = F([{ s: 'a', ok: 0, c: 1.6 }, { s: 'a', ok: 1, c: 1.1 }, { s: 'a', ok: 0, c: 1.6 }, { s: 'a', ok: 1, c: 1.6 }], [10], 1.6, 0, 'cb'), R2 = F([{ s: 'a', ok: 0, c: 1.6 }, { s: 'a', ok: 1, c: 1.3 }], [10], 1.6, 0, 'cb');
        o.crCb = (Math.abs(R1.tot - 10) < 1e-6 && R1.det.length === 3 && R1.det[2].m === 75 && Math.abs(R2.det[1].m - 53.34) < 0.01) || JSON.stringify([R1.tot, R1.det, R2.det]);
      } catch (e) { o.crCb = 'erreur : ' + e.message; }
      try {
        /* 20261115h : mode de pari par pari (✏️ Modifier) → u.mode ; Engager suit la carte + le lieu */
        const D = window._g45ModeDe, u = { mode: { ext: 'cb' } };
        o.modeP = (D(u, 'ext') === 'cb' && D(u, 'dom') === 'mont' && D({}, 'ext') === 'mont' && D({ mode: { glob: 'fib' } }, '') === 'fib' && typeof window.g45ModeChoix === 'function' && window.saveEditUnit._g45Mode === 1 && window.editUnit._g45Mode === 1) || 'ko';
      } catch (e) { o.modeP = 'erreur : ' + e.message; }
      try {
        /* 20261115i : tuiles du mur — US / NRL = logo de la ligue ; foot = club de cœur ; sinon le plus joué */
        try { _g45AccRegrouper(); } catch (e) {}
        const z = document.getElementById('g45-acc-zone'), hk = z && z.querySelector('[data-k="🏒"] img.g45-acc-lg');
        const f0 = state.fav, foot = state.u.filter(u => { try { return _g45AccSport(u).v === '⚽'; } catch (e) { return false; } })[0];
        state.fav = foot && foot.n; const C = window._g45AccLogoClub('⚽'); state.fav = f0;
        o.tuileLg = ((!hk || /leagues\/500\/nhl\.png/.test(hk.src)) && (!foot || (C && C.fav === 1 && C.u.n === foot.n))) || JSON.stringify({ hk: hk && hk.src, C });
      } catch (e) { o.tuileLg = 'erreur : ' + e.message; }
      try {
        /* 20261115j : patch du type de pari (cartes réglées) */
        const T = window._g45TypePatch;
        o.typeP = (/Combiné/.test(T({ isCombi: 1 })) && /Cockpit/.test(T({ isS: true })) && /Cotes basses/.test(T({ meth: 'cb' })) && /Alembert/.test(T({ meth: 'dal' })) && /Fibonacci/.test(T({ meth: 'fib' })) && /Simple/.test(T({}))) || 'ko';
      } catch (e) { o.typeP = 'erreur : ' + e.message; }
      try {
        /* 20261115l : bouton « 📉 Sans les matchs sous 1,20 » des critères */
        const S0 = window._g45Cr.pl12; window.g45CrPl12(); const a = window._g45Cr.pl12; window.g45CrPl12();
        o.pl12 = (a === !S0 && window._g45Cr.pl12 === S0) || 'ko';
        /* 20261201l : cote minimum réglable (curseur 1,10 → 2,00) */
        const P0 = window._g45Cr.plS; window.g45CrPlS(1.37); const p1 = window._g45Cr.plS, l1 = localStorage.getItem('g45cr_pl12s'); window.g45CrPlS(9); const p2 = window._g45Cr.plS; window.g45CrPlS(P0);
        o.plS = (P0 === 1.2 && p1 === 1.35 && l1 === '1.35' && p2 === 2 && window._g45Cr.plS === 1.2) || ('P0 ' + P0 + ' p1 ' + p1 + ' l1 ' + l1 + ' p2 ' + p2);
      } catch (e) { o.pl12 = 'erreur : ' + e.message; }
      try {
        /* 20261115m : arrêt 📉 au choix dans le 💶 des critères — 5 défaites puis 1 victoire : arrêt P5 = 💥 ; Aucun = pas de 💥 */
        const F = window._g45CrSimT, sq = [0, 0, 0, 0, 0, 1].map(x => ({ s: 'a', ok: !!x, c: 1.6 })), s0 = window._g45Cr.cbStop;
        window._g45Cr.cbStop = 5; const A = F(sq, [10], 1.6, 0, 'cb'); window._g45Cr.cbStop = 0; const B = F(sq, [10], 1.6, 0, 'cb'); window._g45Cr.cbStop = s0;
        o.cbStopCr = (A.bo === 1 && B.bo === 0 && B.tot > 0) || JSON.stringify([A.bo, B.bo, B.tot]);
      } catch (e) { o.cbStopCr = 'erreur : ' + e.message; }
      try {
        /* 20261115n : ➕ Ajouter une ÉQUIPE au mur depuis les critères */
        const C = window._g45Cr, ctx = { sp: 'basketball', lg: 'nba', id: '99' }, n0 = state.u.length;
        C.data['Equipe Z'] = { t: Date.now(), lg: 'nba', ligue: 'NBA', saisons: [{ an: 2026, ms: [['2026-10-22', 1, 110, 100, 0, 0, 'z1', null, null, null, null, null, [1.5, 0, 2.5]]] }] }; C.ov = C.ov || {}; C.ov['Equipe Z'] = 1;
        window._g45CrHtml('Equipe Z', ctx); C.combos[C.a].res = 'vqr'; C.lieu = 'dom';
        const H = window._g45CrHtml('Equipe Z', ctx); const btn = /Ajouter Equipe Z au mur/.test(H);
        window.g45CrAjoutEq(C.a); const u = state.u.filter(x => x.n === 'Equipe Z')[0];
        o.ajoutEq = (btn && u && u.sport === '🏀' && /🏠/.test(u.note) && /Vainqueur/i.test(u.note) && state.u.length === n0 + 1) || JSON.stringify({ btn, u });
        state.u = state.u.filter(x => x.n !== 'Equipe Z'); C.lieu = 'tout';
      } catch (e) { o.ajoutEq = 'erreur : ' + e.message; }
      try {
        /* 20261014g : même bloc en NHL — victoire = temps réglementaire (prolongation / TAB = nul), vainqueur = score final. */
        (window._g45Cr.ovTous = true); window._statFilter = 'global';
        const S = window._g45Cr;
        S.data['Club Hockey CR'] = { t: Date.now(), lg: 'nhl', ligue: 'NHL', saisons: [
          { an: 2027, ms: [['2026-10-10', 1, 4, 3, 1], ['2026-10-12', 0, 3, 1, 0], ['2026-10-14', 1, 2, 3, 2]] },
          { an: 2026, ms: [] }, { an: 2025, ms: [] }, { an: 2024, ms: [] } ] };
        const z = document.createElement('div'); z.innerHTML = window._g45CrHtml('Club Hockey CR', { sp: 'hockey', lg: 'nhl', id: '7' }); document.body.appendChild(z);
        const t1 = document.getElementById('g45cr').innerText;
        window.g45CrSet('res', 'vqr'); const t2 = document.getElementById('g45cr').innerText;
        z.remove();
        o.crh = (/Total : 1\/3/.test(t1) && /Total : 2\/3/.test(t2) && /2026-27/.test(t1) && !/Les deux marquent/.test(t1)) || JSON.stringify({ t1: t1.slice(-300), t2: t2.slice(-200) });
      } catch (e) { o.crh = 'erreur : ' + e.message; }
      try {
        /* 20261014h : NFL — vainqueur sur le score final, total de points (ligne 44.5 par défaut), saison « 2026 ». */
        const S = window._g45Cr;
        S.data['Club Nfl CR'] = { t: Date.now(), lg: 'nfl', ligue: 'NFL', saisons: [
          { an: 2026, ms: [['2026-09-13', 1, 27, 20, 0], ['2026-09-20', 0, 17, 24, 0], ['2026-09-27', 1, 30, 27, 0]] },
          { an: 2025, ms: [] }, { an: 2024, ms: [] }, { an: 2023, ms: [] } ] };
        localStorage.setItem('g45_cr_tab', 'buts');   /* 20261021f : onglets — les lignes de points sont dans l'onglet Buts */
        const z = document.createElement('div'); z.innerHTML = window._g45CrHtml('Club Nfl CR', { sp: 'football', lg: 'nfl', id: '2' }); document.body.appendChild(z);
        const t1 = document.getElementById('g45cr').innerText;
        window.g45CrSet('L', '50.5'); const t2 = document.getElementById('g45cr').innerText;
        z.remove();
        o.crn = (/Total : 2\/3/.test(t1) && /Total : 1\/3/.test(t2) && /Over 50\.5/.test(t2) && /\b2026\b/.test(t1) && !/Nul/.test(t1) && /Points du match/.test(t1)) || JSON.stringify({ t1: t1.slice(-300), t2: t2.slice(-200) });
      } catch (e) { o.crn = 'erreur : ' + e.message; }
      try {
        /* 20261014i : buts / points de l'équipe et de l'adversaire (NHL : temps réglementaire). */
        localStorage.setItem('g45_cr_tab', 'buts');
        const z = document.createElement('div'); z.innerHTML = window._g45CrHtml('Club Hockey CR', { sp: 'hockey', lg: 'nhl', id: '7' }); document.body.appendChild(z);
        window.g45CrSet('res', ''); window.g45CrSet('TL', '2.5'); const t1 = document.getElementById('g45cr').innerText;
        window.g45CrSet('te', ''); window.g45CrSet('AL', '1.5'); window.g45CrSet('ad', 'un'); const t2 = document.getElementById('g45cr').innerText;
        z.remove();
        o.cre = (/Total : 2\/3/.test(t1) && /Buts équipe Over 2.5/.test(t1) && /Total : 1\/3/.test(t2) && /Buts adversaire Under 1.5/.test(t2) && /Buts de l'adversaire/.test(t2)) || JSON.stringify({ t1: t1.slice(-300), t2: t2.slice(-300) });
      } catch (e) { o.cre = 'erreur : ' + e.message; }
      try {
        /* 20261014j : rugby (Top 14) — Victoire / Nul / Défaite sur le score final, points du match, saison 2026-27. */
        const S = window._g45Cr;
        S.data['Club Rugby CR'] = { t: Date.now(), lg: '270559', ligue: 'saison régulière', saisons: [
          { an: 2026, ms: [['2026-09-06', 1, 27, 20], ['2026-09-13', 0, 17, 17], ['2026-09-20', 1, 30, 35]] },
          { an: 2025, ms: [] }, { an: 2024, ms: [] }, { an: 2023, ms: [] } ] };
        localStorage.setItem('g45_cr_tab', 'buts');
        const z = document.createElement('div'); z.innerHTML = window._g45CrHtml('Club Rugby CR', { sp: 'rugby', lg: '270559', id: '9' }); document.body.appendChild(z);
        const t1 = document.getElementById('g45cr').innerText;
        window.g45CrSet('res', 'nul'); const t2 = document.getElementById('g45cr').innerText;
        z.remove();
        o.crr = (/Total : 1\/3/.test(t1) && /Total : 1\/3/.test(t2) && /2026-27/.test(t1) && /Points du match/.test(t1) && /Points de l'adversaire/.test(t1) && /Ton combiné : Nul/.test(t2)) || JSON.stringify({ t1: t1.slice(0, 400), t2: t2.slice(-200) });
      } catch (e) { o.crr = 'erreur : ' + e.message; }
      localStorage.removeItem('g45_cr_tab');
      try {
        /* 20261014k : prochains matchs d'un club de Top 14 + coupes d'Europe. */
        const t0 = Date.now() + 864e5;
        _g45CompetAVenir['rugby|270559|2026'] = [{ id: '1', t: t0, h: '9', a: '8', hn: 'Club R', an: 'Perpignan' }];
        _g45CompetAVenir['rugby|271937|2026'] = [{ id: '2', t: t0 + 864e5, h: '7', a: '9', hn: 'Leinster', an: 'Club R' }, { id: '3', t: t0, h: '5', a: '6', hn: 'X', an: 'Y' }];
        const ph = _g45ProchainsHtml('rugby', '270559', 2026, '9', 'Club R', 6);
        o.rgpv = (/Perpignan/.test(ph) && /Leinster/.test(ph) && /Champions Cup/.test(ph) && /Top 14/.test(ph) && !/>Y</.test(ph)) || ph.slice(0, 300);
      } catch (e) { o.rgpv = 'erreur : ' + e.message; }
      try {
        /* 20261014l : ligue reçue = uefa.champions → le championnat du club (fra.1) est quand même lu. */
        const vu = [], old = window._g45TrEspn;
        window._g45TrEspn = async (p) => { vu.push(p); return { events: [] }; };
        await _g45AVenirLigue('uefa.champions', '160', 'Paris Saint-Germain');
        window._g45TrEspn = old;
        o.avl = vu.some(p => /soccer\/fra\.1\/scoreboard/.test(p)) && vu.some(p => /fra\.1\/teams\/160\/schedule/.test(p)) || vu.slice(0, 5).join(' | ');
      } catch (e) { o.avl = 'erreur : ' + e.message; }
      try {
        /* 20261014o : Agenda — logos des deux équipes en filigrane « VS ». */
        const zA = document.getElementById('cal-content'), z = zA || document.createElement('div'); if (!zA) { z.id = 'cal-content'; document.body.appendChild(z); }
        const u0 = state.u, ecs = window.espnClubSchedule;
        state.u = [{ n: 'Real Madrid', sport: '⚽', note: '' }];
        window.espnClubSchedule = async () => ({ team: { id: '86', name: 'Real Madrid' }, matches: [{ id: 'm1', date: new Date(Date.now() + 864e5).toISOString(),
          completed: false, homeTeam: 'AS Roma', awayTeam: 'Real Madrid', homeId: '104', awayId: '86', homeLogo: 'https://x/roma.png', awayLogo: '', competition: 'uefa.champions', competitionName: 'Champions L.' }] });
        await loadCalendrier();
        const v = [...z.querySelectorAll('.g45ag-vs')].find(x => x.querySelector('img')), im = v ? [...v.querySelectorAll('img')].map(i => i.getAttribute('src')) : [];
        const zt = z.textContent.slice(0, 300);
        state.u = u0; window.espnClubSchedule = ecs; if (!zA) z.remove(); else z.innerHTML = '';
        o.agvs = (im.length === 2 && /soccer\/500\/86\.png/.test(im[0]) && /roma/.test(im[1]) && /VS/.test(v.textContent)) || JSON.stringify(im) + ' ' + zt;
      } catch (e) { o.agvs = 'erreur : ' + e.message; }
      try {
        /* 20261016h : Agenda — joueur NHL du mur (photo, nom, club vs adversaire) */
        const zA = document.getElementById('cal-content'), z = zA || document.createElement('div'); if (!zA) { z.id = 'cal-content'; document.body.appendChild(z); }
        const u0 = state.u, f0 = window.fetch, ecs = window.espnClubSchedule;
        state.u = [{ n: 'MCDAVID CONNOR', type: 'joueur', sport: '🏒', note: 'Edmonton Oilers', logoUrl: 'https://assets.nhle.com/mugs/x.png' }];
        window.espnClubSchedule = async () => null;
        window.fetch = async (u) => { const p = decodeURIComponent(String(u)); if (/club-schedule-season\/EDM\/now/.test(p)) return { ok: true, status: 200, json: async () => ({ games: [{ startTimeUTC: new Date(Date.now() + 864e5).toISOString(), gameType: 2, gameState: 'FUT', homeTeam: { abbrev: 'EDM' }, awayTeam: { abbrev: 'UTA' } }] }) }; return f0(u); };
        await loadCalendrier();
        const zt = z.textContent, img = [...z.querySelectorAll('img')].map(i => i.getAttribute('src'));
        state.u = u0; window.fetch = f0; window.espnClubSchedule = ecs; if (!zA) z.remove(); else z.innerHTML = '';
        o.agj = (/MCDAVID CONNOR/.test(zt) && /Edmonton Oilers vs/.test(zt) && img.some(x => /mugs\/x\.png/.test(x))) || zt.slice(0, 300) + ' ' + JSON.stringify(img);
      } catch (e) { o.agj = 'erreur : ' + e.message; }
      try {
        /* 20261016i : carte JOUEUR du mur → aucune recherche d'équipe TheSportsDB */
        const u0 = state.u, f0 = window.fetch; let n = 0;
        state.u = [{ n: 'Connor McDavid', type: 'joueur', sport: '🏒', note: 'Edmonton Oilers' }];
        window.fetch = async (u) => { if (/searchteams/.test(String(u))) n++; return { ok: false, status: 404, json: async () => ({}) }; };
        localStorage.removeItem('g45bgclub1_' + _g45SgNorm('Connor McDavid'));
        const a = await _g45FanChercher('Connor McDavid', 'hockey'), b = await _g45BgChercher('Connor McDavid'); const c = await g45SdbClub('Connor McDavid', '🏒');
        state.u = u0; window.fetch = f0;
        o.tsdbj = (n === 0 && !a && b && !b.u && !c) || JSON.stringify({ n, a, b, c });
      } catch (e) { o.tsdbj = 'erreur : ' + e.message; }
      try {
        /* 20261016p : panne TheSportsDB → pas de boucle (2e passage = rien à faire) */
        const f0 = window.fetch; let n = 0;
        window.fetch = async (u) => { if (/thesportsdb/.test(String(u))) { n++; throw new TypeError('Failed to fetch'); } return f0(u); };
        localStorage.removeItem('g45_fanart2_' + _g45SgNorm('Zzz Testeurs FC'));
        await _g45FanCompleter([{ nom: 'Zzz Testeurs FC', sp: 'hockey' }]); const n1 = n;
        const m2 = await _g45FanCompleter([{ nom: 'Zzz Testeurs FC', sp: 'hockey' }]);
        window.fetch = f0;
        o.fanp = (n1 > 0 && n === n1 && m2 === false && _g45FanLire('Zzz Testeurs FC') === '') || JSON.stringify({ n1, n, m2 });
      } catch (e) { o.fanp = 'erreur : ' + e.message; }
      try {
        /* 20261016s : TheSportsDB passe par le worker (host=tsdb) ; worker 403 → appel direct */
        const via = async (t) => { try { return (await (await fetch('https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=' + t)).json()).via; } catch (e) { return 'erreur'; } };
        const a = await via('Arsenal'), b = await via('Refus'), c = await via('Trop');
        o.tsdbw = (a === 'worker' && b === 'direct' && c === 'direct') || JSON.stringify({ a, b, c });
      } catch (e) { o.tsdbw = 'erreur : ' + e.message; }
      try {
        /* 20261023y / A : 📊 Bilans (gones) — par sport, sélecteur Officiel / Test / Pause, mise en ligne GitHub, bloc testeurs */
        const B = window._g45Bil; const sv = { j: B.j, rr: B.rr, t: B.t, loc: B.loc };
        const L = []; for (let i = 0; i < 22; i++) L.push({ id: 'p' + i, sl: 'nhl', k: 'u6.5', c: 1.8, r: i < 14 ? 1 : 0, pz: 'nhl_buts', st: 'pause' });
        L.push({ id: 'q', sl: 'nba', k: '1', c: 1.9, r: 1, pz: 'nba_vq', st: 'test', h: 'Spurs', a: 'Suns', m: 'Vainqueur Spurs' });
        B.j = { t: [{ id: 'a', sl: 'fra.1', k: 'o2.5', c: 1.6, r: 1 }, { id: 'b', sl: 'nhl', k: 'u6.5', c: 1.76, r: 0 }, { id: 'c', sl: 'nhl', k: '2', c: 2, r: 1 }], pz: L, ce: [], tv: [], dz: [] };
        B.rr = { etat: { nhl_buts: 'pause', nba_vq: 'test' } }; B.t = Date.now(); B.loc = null; B.msg = '';
        const H1 = window._g45BilHtml().replace(/<[^>]+>/g, ' ');
        const ok1 = /🏒 NHL/.test(H1) && /14\/23/.test(H1) && /Peut revenir/.test(H1) && /1\/1 · \+0,60 €/.test(H1) && /Pas assez/.test(H1) && /Rien à mettre en ligne/.test(H1) && /Officiel/.test(H1) && /en test/.test(H1);
        const div = document.createElement('div'); div.innerHTML = window._g45BilHtml(); document.body.appendChild(div);
        window.g45BilEtat('nhl_buts', 'off');
        const H2 = document.getElementById('g45bil').textContent, ok2 = /Mettre en ligne \(/.test(H2) && B.loc && B.loc.nhl_buts === 'off';
        window.g45BilEtat('nhl_buts', 'pause'); const ok3 = B.loc === null;
        window.g45BilEtat('tn_tv', 'off');
        const f0 = window.fetch, c0 = window.confirm; let put = null; const t0 = localStorage.getItem('gones45_github_token');
        localStorage.setItem('gones45_github_token', 'faux');
        window.confirm = () => true;
        window.fetch = async (u, o2) => { if (/api\.github\.com/.test(String(u))) { if (o2 && o2.method === 'PUT') { put = JSON.parse(decodeURIComponent(escape(atob(JSON.parse(o2.body).content)))); return new Response('{}', { status: 201 }); } return new Response('{}', { status: 404 }); } return f0(u, o2); };
        await window.g45BilEnLigne();
        window.fetch = f0; window.confirm = c0; if (t0 == null) localStorage.removeItem('gones45_github_token'); else localStorage.setItem('gones45_github_token', t0);
        const ok4 = put && put.etat.tn_tv === 'off' && put.etat.nhl_buts === 'pause' && put.etat.nfl_pts === 'pause' && put.etat.nba_vq === 'test' && put.etat.f_buts === 'off' && /En ligne/.test(B.msg);
        const T = window._g45TrTeHtml(B.j), ok5 = /Paris en test/.test(T) && /Spurs/.test(T) && !/p0/.test(T);
        div.remove(); Object.assign(B, sv); B.msg = '';
        o.bil = (ok1 && ok2 && ok3 && ok4 && ok5) || JSON.stringify({ ok1, ok2, ok3, ok4, ok5, H1: H1.slice(0, 400) });
      } catch (e) { o.bil = 'erreur : ' + e.message; }
      try {
        /* 20261024f : Cockpit — la mise suit le palier affiché (compétition + lieu), sauf mise tapée / lue sur un ticket */
        const us = state.u, sk = Object.keys(STRATS)[0], sel = document.getElementById('c-unit'), mi = document.getElementById('c-mise'), co = document.getElementById('c-comp'), li = document.getElementById('c-lieu');
        const k = _g45PalKey('NHL', 'dom'), U = { n: 'ZzMontante', s: sk, l: 3, lc: {} }; U.lc[k] = 1;
        state.u = (us || []).concat([U]);
        const opt = document.createElement('option'); opt.value = 'ZzMontante'; opt.text = 'ZzMontante'; sel.appendChild(opt); sel.value = 'ZzMontante';
        const sv = { co: co && co.value, li: li && li.value };
        if (co) co.value = ''; if (li) li.value = 'dom';
        updMise(); const m0 = mi.value;
        co.value = 'NHL'; renderCrash(); const m1 = mi.value;
        mi.value = '5'; mi.dispatchEvent(new Event('input', { bubbles: true })); renderCrash(); const m2 = mi.value;
        updMise(); co.value = 'NHL'; renderCrash(); const m3 = mi.value;
        const P1 = String(STRATS[sk][0]), P3 = String(STRATS[sk][2]);
        o.miseCk = (m1 === P1 && m2 === '5' && m3 === P1 && P1 !== P3) || JSON.stringify({ m0, m1, m2, m3, P1, P3, k });
        /* 20261024t : avertissement « mise ≠ palier » sous la mise du Cockpit */
        mi.value = String(Number(P1) + 1); mi.dispatchEvent(new Event('input', { bubbles: true }));
        const av1 = document.getElementById('g45-mise-av'), t1 = av1 ? av1.textContent : '';
        mi.value = P1; mi.dispatchEvent(new Event('input', { bubbles: true }));
        const av2 = document.getElementById('g45-mise-av');
        if (o.miseCk === true && !(/≠ palier P1/.test(t1) && !av2)) o.miseCk = 'avertissement : ' + JSON.stringify({ t1, reste: !!av2 });
        /* 20261024g : changer le lieu (Match trouvé → OK) garde bookmaker, adversaire, mise tapée */
        const bk = document.getElementById('c-book'), tg = document.getElementById('c-target');
        let lcOk = true, lcDet = '';
        if (bk && bk.options && bk.options.length > 1) {
          sel.value = 'ZzMontante'; bk.value = bk.options[bk.options.length - 1].value; const bv = bk.value; if (tg) tg.value = 'Tampa Bay Lightning';
          mi.value = '5'; mi.dispatchEvent(new Event('input', { bubbles: true })); li.value = 'ext'; g45LieuChange();
          const b2 = document.getElementById('c-book').value, t2 = document.getElementById('c-target') ? document.getElementById('c-target').value : 'Tampa Bay Lightning', m4 = document.getElementById('c-mise').value;
          lcOk = b2 === bv && t2 === 'Tampa Bay Lightning' && m4 === '5' && document.getElementById('c-lieu').value === 'ext'; lcDet = JSON.stringify({ bv, b2, t2, m4 });
        }
        if (o.miseCk === true && !lcOk) o.miseCk = 'lieu : ' + lcDet; o.lcDet = lcDet || 'pas teste';
        opt.remove(); state.u = us; if (co) co.value = sv.co || ''; if (li) li.value = sv.li || '';
      } catch (e) { o.miseCk = 'erreur : ' + e.message; }
      try {
        /* 20261024e : règlement ½✅ / ↩️ / ½❌ — capital au centime (mise 10 € retirée au placement, cote 1,83) */
        const sv = { h: state.h, a: state.a, b: state.b, fb: state.fb }, sv2 = JSON.stringify({ h: state.h, a: state.a, b: state.b, fb: state.fb });
        state.b = { TestBook: '100.00' }; state.fb = {}; state.a = [];
        state.h = [{ id: 'x1', b: 'TestBook', m: 10, cote: 1.83, n: 'A' }, { id: 'x2', b: 'TestBook', m: 10, cote: 1.83, n: 'B' }, { id: 'x3', b: 'TestBook', m: 10, cote: 1.83, n: 'C' }];
        const r1 = g45BetRegler('x1', 'hw', ''), b1 = state.b.TestBook, r2 = g45BetRegler('x2', 'v', ''), b2 = state.b.TestBook, r3 = g45BetRegler('x3', 'hl', ''), b3 = state.b.TestBook;
        const A = state.a, okA = A.length === 3 && !state.h.length && A[2].ar === 'hw' && A[2].win === true && A[1].ar === 'v' && A[0].ar === 'hl' && A[0].win === false && A[0].mO === 10 && /Moitié perdu/.test(A[0].debrief);
        const eff = A.map((x) => _g45BetEffetTotal(x, 'a').b).map((v) => v.toFixed(2)).join('|');
        o.betAr = (r1 && r2 && r3 && b1 === '114.15' && b2 === '124.15' && b3 === '129.15' && okA && eff === '-5.00|0.00|4.15') || JSON.stringify({ b1, b2, b3, eff, okA });
        state.h = sv.h; state.a = sv.a; state.b = sv.b; state.fb = sv.fb;
        if (JSON.stringify({ h: state.h, a: state.a, b: state.b, fb: state.fb }) !== sv2) o.betAr = 'état non restauré';
      } catch (e) { o.betAr = 'erreur : ' + e.message; }
      try {
        /* 20261014t : Fusionner une sauvegarde — ajoute les paris réglés absents, doublons ignorés, capital inchangé. */
        const a0 = state.a, h0 = state.h, b0 = JSON.stringify(state.b);
        state.a = [{ id: 'f1', date: '2026-10-10', n: 'Lyon', cote: 2, m: 5, win: true }]; state.h = [{ id: 'f9', date: '2026-10-14', n: 'Lens', cote: 1.8, m: 3 }];
        const R = _g45FusionnerEtat({ a: [{ id: 'f1', date: '2026-10-10', n: 'Lyon', cote: 2, m: 5 }, { id: 'x2', date: '2026-10-10', n: 'lyon ', cote: 2, m: 5 },
          { id: 'x3', date: '2026-09-01', n: 'PSG', cote: 1.5, m: 10, win: false }], h: [{ id: 'x4', date: '2026-10-15', n: 'OM', cote: 2, m: 2 }, { id: 'f9' }] });
        const ok = R && R.ajoutes === 1 && R.doublons === 2 && R.enCours === 1 && state.a.length === 2 && state.a[1].id === 'x3' && JSON.stringify(state.b) === b0
          && !document.getElementById('g45-btn-fusion') && typeof g45FusionnerData === 'function';
        o.fus = ok || JSON.stringify({ R, n: state.a.length, btn: !!document.getElementById('g45-btn-fusion') });
        state.a = a0; state.h = h0;
      } catch (e) { o.fus = 'erreur : ' + e.message; }
      try {
        /* 20261014v : lifting Outils — sections, tableau des paliers, classement des blocs. */
        const ids = _G45_OUTILS_SEC.map(x => x.id).join(',');
        renderPaliers();
        const tab = !!document.querySelector('#palier-grids table.g45ol-pal input[type=number]');
        const pp = document.getElementById('palier-panel'), cat = pp ? _g45OutilsClasser(pp, '💰 Mises par palier') : '';
        o.olift = (ids === 'app,look,notif,mont,eq,donnees,cles' && tab && cat === 'mont') || JSON.stringify({ ids, tab, cat });
      } catch (e) { o.olift = 'erreur : ' + e.message; }
      try {
        /* 20261014z : mur limité à 15 sur bet45 (simulé par window._g45User), sans limite sur gones. */
        const u0 = state.u, U0 = window._g45User;
        state.u = Array.from({ length: 15 }, (_, i) => ({ n: 'Eq' + i, sport: '⚽' }));
        const gonesLibre = !_g45MurPlein();
        window._g45User = { id: 't' };
        document.getElementById('u-name').value = 'Nouvelle';
        addUnit();
        const bloque = state.u.length === 15 && !!document.getElementById('g45-mur-plein');
        const m = document.getElementById('g45-mur-plein'); if (m) m.remove();
        state.u.pop(); addUnit();
        const passe = state.u.length === 15 && state.u.some(u => u.n === 'Nouvelle');
        o.mur = (gonesLibre && bloque && passe) || JSON.stringify({ gonesLibre, bloque, passe, n: state.u.length });
        state.u = u0; if (U0 === undefined) delete window._g45User; else window._g45User = U0;
      } catch (e) { o.mur = 'erreur : ' + e.message; }
      try {
        /* 20261014z2 : mur de départ bet45 (compte neuf remplacé, compte existant complété sport par sport). */
        const neuf = { a: [], h: [], u: PRESETS.map(p => ({ n: p.n, sport: p.sport, preset: true })) };
        const R1 = _g45Mur2Appliquer(neuf, {});
        const n1 = neuf.u.map(u => u.n);
        const okNeuf = R1.mode === 'neuf' && neuf.u.length === 11 && !n1.includes('Lyon') && n1.includes('Arsenal') && n1.includes('Penrith Panthers');
        const ex = { a: [{ id: 1 }], h: [], u: [{ n: 'Lyon', sport: '⚽' }, { n: 'Boston Celtics', sport: '🏀' }, { n: 'LA Dodgers', sport: '⚾' }] };
        const R2 = _g45Mur2Appliquer(ex, { 'Kansas City Chiefs': 1 });
        const n2 = ex.u.map(u => u.n);
        const okEx = R2.mode === 'existant' && n2.includes('Lyon') && !n2.includes('Los Angeles Lakers') && !n2.includes('Kansas City Chiefs')
          && n2.includes('Colorado Avalanche') && n2.includes('Stade Toulousain') && n2.includes('Penrith Panthers') && !n2.includes('Arsenal') && ex.u.length === 6;
        const plein = { a: [{ id: 1 }], h: [], u: Array.from({ length: 15 }, (_, i) => ({ n: 'E' + i, sport: '⚽' })) };
        const okPlein = _g45Mur2Appliquer(plein, {}).ajout.length === 0;
        o.mur2 = (okNeuf && okEx && okPlein) || JSON.stringify({ n1, n2, okPlein });
      } catch (e) { o.mur2 = 'erreur : ' + e.message; }
      try {
        /* 20261015c : logo de la compétition sur les lignes de pari larges (PC). */
        state.a.push({ id: 'cl1', n: 'SIMPLE', target: 'A vs B', comp: 'NHL', cote: 2, m: 1, win: true, date: '2026-10-14' });
        const large = document.createElement('div'); large.setAttribute('data-aid', 'cl1'); large.setAttribute('onclick', 'openBetEdit(this.dataset.aid)'); large.style.width = '1000px';
        const etroit = document.createElement('div'); etroit.setAttribute('data-aid', 'cl1'); etroit.setAttribute('onclick', 'openBetEdit(this.dataset.aid)'); etroit.style.width = '380px';
        document.body.append(large, etroit);
        let src = '';
        new MutationObserver(() => { const i = large.querySelector('img.g45-cl-fil'); if (i) src = i.src; }).observe(large, { childList: true });
        await new Promise(r => setTimeout(r, 600));
        const img = src ? { src } : null;   /* l'image n'est pas servie dans le test → retirée par onerror : on garde l'adresse posée */
        o.clogo = (!!img && /leagues\/500\/nhl\.png/.test(img.src) && large.getAttribute('data-g45cl') === '1' && !etroit.getAttribute('data-g45cl') && _g45ClLogo('Liga Portugal') === '' && _g45ClLogo('Ligue des Champions') === ''
          && /nba\.png/.test(_g45ClLogo('NBA'))) || JSON.stringify({ img: img && img.src, et: !!etroit.querySelector('img.g45-cl-fil') });
        large.remove(); etroit.remove(); state.a = state.a.filter(x => x.id !== 'cl1');
        /* 20270101d : 🧩 bankrolls séparées — pari simple rangé dans la bankroll choisie, solde = départ + effet, Générale inchangée */
        try {
          window.prompt = () => ''; const g0 = _g45Mb.general(); g45MbMode(true);
          state.bks = [{ id: 'bkT', n: 'Tennis', d: 100, t: '2027-01-01' }]; render();
          const wf = document.getElementById('g45-bkf-n'); wf.value = 'bkT'; wf.dispatchEvent(new Event('change'));
          const bk2 = document.getElementById('n-book'); state.b[bk2.value] = 1000;
          document.getElementById('n-team').value = 'Test BK'; document.getElementById('n-mise').value = '2'; document.getElementById('n-cote').value = '1.5';
          pari(false); const P2 = state.h[0];
          const ok1 = P2 && P2.bk === 'bkT' && _g45Mb.solde('bkT') === 98;
          g45MbChoisir('bkT'); const cap2 = document.getElementById('d-cap').textContent;
          g45MbChoisir(''); const cap3 = document.getElementById('d-cap').textContent;
          o.mbk = (ok1 && cap2 === '98.00 €' && cap3 !== cap2 && !!document.getElementById('g45-bk-sel')) || JSON.stringify([P2 && P2.bk, _g45Mb.solde('bkT'), cap2, cap3]);
          state.h = state.h.filter(x => x !== P2); state.bks = []; g45MbMode(false); render();
          o.mbk = o.mbk === true && !document.getElementById('g45-bk-sel') ? true : o.mbk;
        } catch (e) { o.mbk = 'erreur : ' + e.message; }
        /* 20270101v : 📋 plusieurs paris depuis une capture (boutons + fonctions) */
        try { if (typeof window._g45MpPoser === 'function') window._g45MpPoser();
          o.mpB = (typeof window._g45MpLire === 'function' && typeof window.g45MpEnr === 'function' && !!document.getElementById('g45-mpb')) || JSON.stringify([typeof window._g45MpLire, !!document.getElementById('g45-mpb'), !!document.getElementById('g45-tkb-mm-sel-simple')]);
        } catch (e) { o.mpB = 'erreur : ' + e.message; }
        /* 20270101p : 🎾 onglets tennis de « Ton pari » (Match / Sets / Jeux) */
        try {
          const sp = document.getElementById('p-sport'), tm = document.getElementById('n-team'), sp0 = sp.value, tm0 = tm.value;
          sp.value = '🎾'; tm.value = 'Sinner'; window._g45TpDessiner('n');
          const bx = document.getElementById('mm-types-simple'), labs = () => [...bx.querySelectorAll('.g45tp-b')].map((b) => b.getAttribute('data-t'));
          const a0 = labs(); window.g45TpTab('n', 2); const a2 = labs(); window.g45TpTab('n', 0);
          o.tnTp = (bx.getAttribute('data-g45tp') === 'tennis' && a0.indexOf('Sinner gagne le 1er set') >= 0 && a2.indexOf('Jeux du match : 22 jeux ou plus') >= 0
            && !a2.some((t) => /over|plus de/i.test(t))) || JSON.stringify([bx.getAttribute('data-g45tp'), a0, a2]).slice(0, 300);
          sp.value = sp0; tm.value = tm0; window._g45TpDessiner('n');
        } catch (e) { o.tnTp = 'erreur : ' + e.message; }
        /* 20270101a : 📊 stats des joueurs sous les paris terminés */
        const sb1 = _g45StBande('basketball', 'Performance points + rebonds + passes Moins de 48,5', [{ n: 'Victor Wembanyama', s: { PTS: '31', REB: '13', AST: '3' } }]);
        const sb2 = _g45StBande('hockey', 'Over 1.5 + Buteur', [{ n: 'Leon Draisaitl', s: { G: '0', A: '1' } }, { n: 'Connor McDavid', s: { G: '1', A: '2' } }]);
        o.stJou = (/= <b>47<\/b>.*✅ \(moins de 48,5\)/.test(sb1) && /Draisaitl<\/b> : 0 but <span[^>]*>❌/.test(sb2) && /McDavid<\/b> : 1 but <span[^>]*>✅/.test(sb2) && !/passe/.test(sb2)) || (sb1 + ' | ' + sb2);
      } catch (e) { o.clogo = 'erreur : ' + e.message; }
      try {
        /* 20261015d : cotes en direct (règles du marché + texte) sur l'exemple Roma 3-1 Real (Roma reçoit). */
        const C = { state: 'in', hN: ['AS Roma', 'Roma'], aN: ['Real Madrid', 'Madrid'], h: 1.07, a: 51, d: null, L: 4.5, ov: 1.71, un: 2.1 };
        const m1 = _g45CdMarche({ type: 'Victoire AS Roma @1.95', cote: 3.6 }, C, null);
        const m2 = _g45CdMarche({ type: 'Défaite', cote: 2 }, C, true);
        const m3 = _g45CdMarche({ type: 'Plus de 2,5 buts', cote: 1.7 }, C, null);
        const m4 = _g45CdMarche({ type: 'Victoire', isCombi: true }, C, true);
        const m5 = _g45CdMarche({ type: 'Les deux équipes marquent' }, C, true);
        const t1 = _g45CdTexte({ cote: 3.6 }, C, m1), t3 = _g45CdTexte({ cote: 1.7 }, C, m3), t6 = _g45CdTexte({ cote: 2 }, Object.assign({}, C, { h: 'off' }), { cle: 'h' });
        o.cdir = (m1 && m1.cle === 'h' && m2 && m2.cle === 'a' && m3 && m3.cle === 'ov' && m3.L === 2.5 && !m4 && !m5
          && /1,07/.test(t1) && /bien joué/.test(t1) && /plus proposée/.test(t3) && /4,5 buts à 1,71/.test(t3) && /suspendue/.test(t6)
          && typeof _g45CdLire === 'function') || JSON.stringify({ m1, m2, m3, m4, m5, t1, t3, t6 });
      } catch (e) { o.cdir = 'erreur : ' + e.message; }
      /* 20261020q — 🏀 cotes NBA en direct : scoreboard (état, équipes) + core odds provider 200 « DraftKings - Live Odds » */
      try {
        const sf = window.fetch;
        const SBn = { events: [{ id: '401', competitions: [{ status: { type: { state: 'in' }, displayClock: '5:12' }, competitors: [
          { homeAway: 'home', score: '99', team: { displayName: 'Detroit Pistons', name: 'Pistons' } }, { homeAway: 'away', score: '96', team: { displayName: 'Boston Celtics', name: 'Celtics' } }] }] }] };
        const OD = { items: [{ provider: { id: '100', name: 'DraftKings' }, overUnder: 220.5 },
          { provider: { id: '200', name: 'DraftKings - Live Odds' }, overUnder: 224.5, homeTeamOdds: { moneyLine: 425, current: { moneyLine: { decimal: 5.25 } } },
            awayTeamOdds: { moneyLine: -600, current: { moneyLine: { decimal: 1.16 } } }, current: { over: { decimal: 1.91 }, under: { american: '-110' } } }] };
        window.fetch = async (u) => ({ ok: true, json: async () => (/core\.api.*\/odds/.test(String(u)) ? OD : /basketball\/nba\/scoreboard/.test(String(u)) ? SBn : {}) });
        const C = await _g45CdLire('basketball', 'nba', '401', ['20261020']);
        window.fetch = sf;
        const m = _g45CdMarche({ type: 'Victoire Boston Celtics', cote: 1.8 }, C, null), mo = _g45CdMarche({ type: 'Plus de 220,5 points', cote: 1.9 }, C, null);
        const tx = _g45CdTexte({ cote: 1.8 }, C, m), to = _g45CdTexte({ cote: 1.9 }, C, mo);
        o.cdNba = (C && C.h === 5.25 && C.a === 1.16 && C.L === 224.5 && C.ov === 1.91 && Math.abs(C.un - 1.909) < 0.01 && C.d == null && C.u === 'points'
          && m && m.cle === 'a' && /1,16/.test(tx) && /bien joué/.test(tx) && /224,5 points/.test(to)) || JSON.stringify({ C, m, tx, to });
      } catch (e) { o.cdNba = 'erreur : ' + e.message; }
      /* 20261024p — ⚾ MLB / 🏒 NHL : même core odds provider 200 ; NHL = pas de ligne pour une « Victoire » (temps réglementaire) */
      try {
        const sf = window.fetch;
        const SB = (sp) => ({ events: [{ id: '402', competitions: [{ status: { type: { state: 'in' }, displayClock: '' }, competitors: [
          { homeAway: 'home', score: '2', team: { displayName: 'Colorado Avalanche', name: 'Avalanche' } }, { homeAway: 'away', score: '1', team: { displayName: 'Dallas Stars', name: 'Stars' } }] }] }] });
        const OD = { items: [{ provider: { id: '200', name: 'DraftKings - Live Odds' }, overUnder: 6.5, homeTeamOdds: { current: { moneyLine: { decimal: 1.17 } } },
          awayTeamOdds: { current: { moneyLine: { decimal: 4.8 } } }, current: { over: { decimal: 1.9 }, under: { decimal: 1.83 } } }] };
        window.fetch = async (u) => ({ ok: true, json: async () => (/core\.api.*\/odds/.test(String(u)) ? OD : /scoreboard/.test(String(u)) ? SB() : {}) });
        const H = await _g45CdLire('hockey', 'nhl', '402', ['20261024']), B = await _g45CdLire('baseball', 'mlb', '402', ['20261024']);
        window.fetch = sf;
        const mv = _g45CdMarche({ type: 'Victoire Colorado Avalanche', cote: 1.8 }, H, null), mq = _g45CdMarche({ type: 'Vainqueur Colorado Avalanche', cote: 1.6 }, H, null);
        const mb = _g45CdMarche({ type: 'Victoire Colorado Avalanche', cote: 1.5 }, B, null), mr = _g45CdMarche({ type: 'Plus de 6,5 runs', cote: 1.9 }, B, null);
        o.cdUs = (H && H.h === 1.17 && H.u === 'buts' && B && B.u === 'runs' && B.L === 6.5 && !mv && mq && mq.cle === 'h' && mb && mb.cle === 'h' && mr && mr.cle === 'ov'
          && /1,17/.test(_g45CdTexte({ cote: 1.6 }, H, mq)) && /1,90/.test(_g45CdTexte({ cote: 1.9 }, B, mr))) || JSON.stringify({ H, B, mv, mq, mb, mr });
      } catch (e) { o.cdUs = 'erreur : ' + e.message; }
      try {
        /* 20261015e : onglet Bank — banques à part, tri par solde, ligne Paris. */
        const b0 = state.b, a0 = state.a;
        state.b = { winamax: '100', 'boursorama antoine': '50', betclic: '300' };
        state.a = [{ id: 'k1', b: 'winamax', m: 10, cote: 2, win: true }, { id: 'k2', b: 'winamax', m: 10, cote: 2, win: false }];
        _g45BkGrille();
        const noms = [...document.querySelectorAll('#books-grid .g45bk')].map(c => c.textContent);
        const bq = [...document.querySelectorAll('#g45-bk-banques .g45bk')].map(c => c.textContent);
        const P = _g45BkParis('Winamax'), N = _g45BkNom('PMU LAURA');
        o.bank = (noms.length === 2 && /Betclic/i.test(noms[0]) && bq.length === 1 && /Boursorama/i.test(bq[0]) && !/Freebet/.test(bq[0])
          && P.n === 2 && P.net === 0 && N.who === 'Laura' && _g45BkEstBanque('revolut') && !_g45BkEstBanque('winamax') && /unibet\.fr/.test(bkFavicon('unibet laura')) && /boursobank/.test(bkFavicon('boursorama antoine')) && /pinnacle\.com/.test(bkFavicon('pinnacle'))) || JSON.stringify({ noms, bq, P, N });
        state.b = b0; state.a = a0; _g45BkGrille();
      } catch (e) { o.bank = 'erreur : ' + e.message; }
      /* 20261015j — cote mini : la cote du MARCHÉ compte quand elle est connue (1,20 écartée même à 62 %) */
      try {
        const sv = { res: _G45_TR.res, min: _G45_TR.min, sp: _G45_TR.sp }, pris = [], orig = window._g45TrSuivNoter;
        window._g45TrSuivNoter = (l) => { (l || []).forEach((x) => pris.push(x.hN)); };
        _G45_TR.min = 1.5;
        _G45_TR.res = [{ m: { m: 'Victoire Aaa', p: 0.62, cote: 1.2, n: 10 }, hN: 'Aaa', aN: 'Bbb', id: '1', slug: 'fra.1', deco: {} },
                       { m: { m: 'Victoire Ccc', p: 0.62, n: 10 }, hN: 'Ccc', aN: 'Ddd', id: '2', slug: 'fra.1', deco: {} },
                       { m: { m: 'Pas de nul', p: 0.66, n: 10, fair: 0.77, accord: 0.77 }, hN: 'Eee', aN: 'Fff', id: '3', slug: 'uefa.europa', deco: {} }];
        _g45TrRender();
        window._g45TrSuivNoter = orig; Object.assign(_G45_TR, sv);
        o.trMin = (pris.indexOf('Aaa') < 0 && pris.indexOf('Eee') < 0 && pris.indexOf('Ccc') >= 0) || JSON.stringify(pris);
      } catch (e) { o.trMin = 'erreur : ' + e.message; }
      /* 20261015m — quota des cotes : BET45 = son compteur seulement, GONES45 = tout le monde */
      try {
        const a = _g45QtResume({ moi: { u: 2, max: 8 } }), b = _g45QtResume({ jour: { u: 9, max: 20 }, mois: { u: 88, max: 400 } }), c = _g45QtResume({ remaining: 3 });
        o.qt = (a.r === 6 && /te reste/.test(a.qui) && b.r === 11 && /tout le monde/.test(b.txt) && c === null) || JSON.stringify([a, b, c]);
      } catch (e) { o.qt = 'erreur : ' + e.message; }
      /* 20261015r — CLV : relevé gardé en mémoire (pas de nouvel appel The Odds API avant l'intervalle) + carte refaite */
      try {
        const sv = { u: state.u, esp: window._g45TrEspn, oa: window._g45TrOddsApi }, ls = {};
        ['g45clv_cfg', 'g45clv_snaps', 'g45clv_der'].forEach((k) => { ls[k] = localStorage.getItem(k); });
        state.u = [];
        localStorage.setItem('g45clv_cfg', JSON.stringify([{ n: 'Bayern', sl: 'ger.1', side: 'over', line: 2.5, al: ['bayern', 'bayernmunich'] }]));
        localStorage.removeItem('g45clv_snaps'); localStorage.removeItem('g45clv_der');
        const ko = new Date(Date.now() + 72 * 3600e3).toISOString();
        let nOa = 0;
        window._g45TrEspn = async () => ({ events: [{ id: '777', date: ko, competitions: [{ status: { type: { completed: false } }, competitors: [
          { homeAway: 'home', team: { displayName: 'Bayern Munich', logo: 'x.png' } }, { homeAway: 'away', team: { displayName: 'RB Leipzig' } }] }] }] });
        window._g45TrOddsApi = async () => { nOa++; return [{ home_team: 'Bayern Munich', away_team: 'RB Leipzig', commence_time: ko, bookmakers: [{ markets: [
          { key: 'h2h', outcomes: [{ name: 'Bayern Munich', price: 1.3 }, { name: 'RB Leipzig', price: 7 }, { name: 'Draw', price: 5 }] },
          { key: 'totals', outcomes: [{ name: 'Over', point: 2.5, price: 1.2 }, { name: 'Under', point: 2.5, price: 4 }] }] }] }]; };
        const n1 = await _g45ClvReleve(null, true);
        const n2 = await _g45ClvReleve(null, false), s2 = Object.assign({}, window._g45ClvStat);
        localStorage.removeItem('g45clv_der');
        const n3 = await _g45ClvReleve(null, false), s3 = Object.assign({}, window._g45ClvStat);
        await g45ClvView();
        const t = document.getElementById('t-tend').innerHTML;
        o.clv = (n1 === 1 && nOa === 1 && n2 === 0 && s2.saut === 1 && n3 === 0 && s3.garde === 1 && /Relever maintenant/.test(t) && /RB Leipzig/.test(t) && /il faut ajouter le total/.test(t)) || JSON.stringify({ n1, nOa, n2, s2, n3, s3 });
        state.u = sv.u; window._g45TrEspn = sv.esp; window._g45TrOddsApi = sv.oa;
        Object.keys(ls).forEach((k) => { if (ls[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, ls[k]); });
      } catch (e) { o.clv = 'erreur : ' + e.message; }
      /* 20261015t — fiche d'un joueur NHL du mur (faux serveur NHL : effectif, journal, calendrier) */
      try {
        const f0 = window.fetch, u0 = state.u, ct = window._currentTeam;
        ['g45nhlj1_eq_EDM_' + (_g45NhlJSaison()), 'g45nhlj1_log_8478402_' + (_g45NhlJSaison())].forEach((k) => localStorage.removeItem(k));
        const T = Date.now() + 30 * 3600e3;
        window.fetch = async (u) => {
          const p = decodeURIComponent(String(u));
          const rep = (o) => ({ ok: true, status: 200, json: async () => o });
          if (/club-stats\/EDM/.test(p)) return rep({ skaters: [{ playerId: 8478402, firstName: { default: 'Connor' }, lastName: { default: 'McDavid' }, positionCode: 'C', gamesPlayed: 3, goals: 2, assists: 3, points: 5, headshot: 'https://assets.nhle.com/x/8478402.png' },
            { playerId: 1, firstName: { default: 'Leon' }, lastName: { default: 'Draisaitl' }, positionCode: 'C', gamesPlayed: 3, goals: 1, assists: 1, points: 2 }], goalies: [] });
          if (/game-log/.test(p)) return rep({ gameLog: [{ gameDate: '2026-10-13', goals: 0, assists: 2, points: 2, homeRoadFlag: 'H', opponentAbbrev: 'VAN' },
            { gameDate: '2026-10-11', goals: 2, assists: 1, points: 3, homeRoadFlag: 'R', opponentAbbrev: 'CGY' }, { gameDate: '2026-10-09', goals: 0, assists: 0, points: 0, homeRoadFlag: 'H', opponentAbbrev: 'COL' }] });
          if (/club-schedule-season\/EDM\/now/.test(p)) return rep({ games: [{ startTimeUTC: new Date(T).toISOString(), gameState: 'FUT', homeTeam: { abbrev: 'SJS' }, awayTeam: { abbrev: 'EDM' } }] });
          return { ok: false, status: 404, json: async () => ({}) };
        };
        state.u = (u0 || []).concat([{ n: 'MCDAVID CONNOR', type: 'joueur', sport: '🏒', note: 'Edmonton Oilers' }]);
        window._currentTeam = 'MCDAVID CONNOR'; try { _currentTeam = 'MCDAVID CONNOR'; } catch (e) {}
        let el = document.getElementById('ip-joueur'), cree = false;
        if (!el) { el = document.createElement('div'); el.id = 'ip-joueur'; document.body.appendChild(el); cree = true; }
        await g45MurJoueurPanel();
        const t = el.innerHTML, lg = (state.u[state.u.length - 1] || {}).logoUrl;
        const jv = _g45JoueurVisLire('MCDAVID CONNOR');
        const lgSj = _g45JoueurClubLogo({ n: 'Macklin Celebrini', type: 'joueur', sport: '🏒', note: 'San Jose Sharks' });
        state.u.push({ n: 'Vancouver Canucks', sport: '🏒' }); const lgVan = g45LogoUrlDe('Vancouver Canucks');
        window.fetch = f0; state.u = u0; window._currentTeam = ct; try { _currentTeam = ct; } catch (e) {}
        if (cree) el.remove(); else el.innerHTML = '';
        o.nhlj = (/Connor McDavid/.test(t) && /Oilers/.test(t) && /33 %/.test(t) && /Canucks/.test(t) && /Prochain match/.test(t) && /Sharks/.test(t) && /8478402\.png/.test(lg || '') && jv && /8478402\.png/.test(jv.thumb || '') && !!lgSj && /teamlogos\/nhl\/500\/van\.png/.test(lgVan || '')) || t.replace(/<[^>]+>/g, ' ').slice(0, 300);
      } catch (e) { o.nhlj = 'erreur : ' + e.message; }
      /* 20261015y — fiche joueur foot : onglets par compétition + chance de marquer */
      try {
        const st = (g, app) => ({ g: g, pg: 1, app: app, st: app, min: 90 * app, sh: 40, sot: 24, head: 0 });
        window._g45MjD = { nom: 'X', id: { pname: 'Kylian Mbappé', tname: 'Real Madrid', aid: 1 }, an: 2026, ph: '', lgSel: null,
          blocs: [{ st: st(7, 8), t: '🏆 Liga', c: '#f5c542', lgs: 'esp.1' }, { st: st(2, 2), t: '⭐ C1', c: '#8aa0ff', lgs: 'uefa.champions' }] };
        window._g45MjSel = 0;
        const a = _g45MjHtml();
        window._g45MjSel = 1; const b = _g45MjHtml(); window._g45MjSel = 0;
        o.mj = (/Kylian Mbappé/.test(a) && /⭐ C1/.test(a) && /53 %/.test(a) && /Voir ses matchs/.test(a) && /buts \/ m/.test(b) && /1,00/.test(b)) || a.replace(/<[^>]+>/g, ' ').slice(0, 300);
      } catch (e) { o.mj = 'erreur : ' + e.message; }
      /* 20261016b — ticket d'un pari JOUEUR en Cockpit : la carte du joueur au mur est choisie */
      try {
        const un = document.getElementById('c-unit'), u0 = state.u, a0 = window.alert; let alerte = '';
        window.alert = (m) => { alerte = m; };
        const op = document.createElement('option'); op.value = 'MCDAVID CONNOR'; op.text = 'MCDAVID CONNOR'; un.appendChild(op);
        state.u = (u0 || []).concat([{ n: 'MCDAVID CONNOR', type: 'joueur', sport: '🏒', note: 'Edmonton Oilers', s: 'a' }]);
        _g45TicketRemplirCockpit({ joueur: 'Connor McDavid', equipe: 'Edmonton Oilers', type: 'Passes 1+', cote: '1.40', mise: '5' });
        try { updMise(); } catch (x) {}
        const v = un.value, ce = (document.getElementById('c-equipe') || {}).value;
        /* 20261020p : ticket lu à l'envers (club du joueur = adversaire) → inversé, lieu Extérieur */
        const op2 = document.createElement('option'); op2.value = 'Macklin Celebrini'; op2.text = 'Macklin Celebrini'; un.appendChild(op2);
        state.u = state.u.concat([{ n: 'Macklin Celebrini', type: 'joueur', sport: '🏒', note: 'San Jose Sharks', s: 'a' }]);
        _g45TicketRemplirCockpit({ joueur: 'Macklin Celebrini', equipe: 'Montreal Canadiens', adversaire: 'San Jose Sharks', domicile: true, type: 'Buteur', cote: '2.1', mise: '5' });
        const v2 = un.value, ce2 = (document.getElementById('c-equipe') || {}).value, ct2 = (document.getElementById('c-target') || {}).value, li2 = (document.getElementById('c-lieu') || {}).value;
        /* 20261124v : 2 joueurs « M. Scheifele ou K. Connor », seule la carte du 2e est au mur → trouvée, pas d'alerte */
        const op3 = document.createElement('option'); op3.value = 'Kyle Connor'; op3.text = 'Kyle Connor'; un.appendChild(op3);
        state.u = state.u.concat([{ n: 'Kyle Connor', type: 'joueur', sport: '🏒', note: 'Winnipeg Jets', s: 'a' }]); alerte = '';
        _g45TicketRemplirCockpit({ joueur: 'M. Scheifele ou K. Connor', equipe: 'Winnipeg Jets', adversaire: 'Utah Mammoth', domicile: true, type: 'Double chance buteur', cote: '1.39', mise: '5' });
        const v3 = un.value, al3 = alerte; op3.remove(); try { g45JReset('c'); } catch (x) {}
        op.remove(); op2.remove(); state.u = u0; window.alert = a0;
        o.tkj = (v === 'MCDAVID CONNOR' && !alerte && ce === 'Edmonton Oilers' && v2 === 'Macklin Celebrini' && ce2 === 'San Jose Sharks' && ct2 === 'Montreal Canadiens' && li2 === 'ext' && v3 === 'Kyle Connor' && !al3)
          || JSON.stringify({ v, alerte, ce, v2, ce2, ct2, li2, v3, al3 });
      } catch (e) { o.tkj = 'erreur : ' + e.message; }
      /* 20261016g — séries individuelles : seuil 2 ou plus */
      try {
        const S = _g45RegCalc([{ points: 0 }, { points: 2 }, { points: 1 }, { points: 3 }, { points: 2 }].reverse(), 'points', true);
        const S2 = _g45RegSeuilS(S, 2);
        _g45Reg.mem['TEST'] = [{ id: 1, nom: 'Test Joueur', eq: 'EDM', s: S }]; const k0 = _g45RegK; _g45RegK = () => 'TEST'; _g45Reg.seuil = 2;
        const H = _g45RegHtml(); _g45RegK = k0; _g45Reg.seuil = 1; delete _g45Reg.mem['TEST'];
        o.regs = (S.pct === 80 && S2.pct === 60 && S2.pire === 1 && S2.best === 2 && S2.cours === 0 && /2 ou plus/.test(H) && /% 2\+|\(2\+\)/.test(H)) || JSON.stringify({ S, S2 });
      } catch (e) { o.regs = 'erreur : ' + e.message; }
      /* 20261016f — équipe du ticket absente du mur, ADVERSAIRE au mur → pari contre lui */
      try {
        const un = document.getElementById('c-unit'), u0 = state.u, a0 = window.alert; let alerte = '';
        window.alert = (m) => { alerte = m; };
        const op = document.createElement('option'); op.value = 'Vancouver Canucks'; op.text = 'Vancouver Canucks'; un.appendChild(op);
        const opJ = document.createElement('option'); opJ.value = 'Matthew Tkachuk'; opJ.text = 'Matthew Tkachuk'; un.insertBefore(opJ, un.firstChild);   /* 20261104z : joueur du club au mur */
        state.u = (u0 || []).concat([{ n: 'Matthew Tkachuk', sport: '🏒', s: '4', type: 'joueur', club: 'Florida Panthers' }, { n: 'Vancouver Canucks', sport: '🏒', s: 'a' }]);
        const oT = { equipe: 'Florida Panthers', adversaire: 'Vancouver Canucks', domicile: true, type: 'Résultat', cote: '1.52', mise: '5' }; _g45TicketRemplirCockpit(oT);
        const v = un.value, t = document.getElementById('c-target').value, l = (document.getElementById('c-lieu') || {}).value, ty = (mmRows[0] || {}).type;
        op.remove(); opJ.remove(); state.u = u0; window.alert = a0;
        o.tkc = (v === 'Vancouver Canucks' && t === 'Florida Panthers' && l === 'ext' && ty === 'Défaite' && !alerte && oT.equipe === 'Vancouver Canucks' && oT.adversaire === 'Florida Panthers' && oT.domicile === false) || JSON.stringify({ v, t, l, ty, alerte, oT });   /* 20261101b : objet prêt pour « Match trouvé » */
      } catch (e) { o.tkc = 'erreur : ' + e.message; }
      /* 20261109a — ticket « PSG » → carte « Paris Saint-Germain » */
      try {
        const un = document.getElementById('c-unit'), u0 = state.u, a0 = window.alert; let alerte = '';
        window.alert = (m) => { alerte = m; };
        const cach = [].slice.call(un.options).filter((x) => /psg|paris/i.test(x.value)); cach.forEach((x) => x.remove());
        const op = document.createElement('option'); op.value = 'Paris Saint-Germain'; op.text = 'Paris Saint-Germain'; un.appendChild(op);
        state.u = (u0 || []).filter((x) => !/^psg$/i.test(x.n)).concat([{ n: 'Paris Saint-Germain', sport: '⚽', s: 'a' }]);
        _g45TicketRemplirCockpit({ equipe: 'PSG', adversaire: 'Troyes', domicile: true, type: 'Victoire', cote: '1.64', mise: '10' });
        const v = un.value; op.remove(); cach.forEach((x) => un.appendChild(x)); state.u = u0; window.alert = a0;
        o.tkPsg = (v === 'Paris Saint-Germain' && !/n'est pas une équipe/.test(alerte)) || JSON.stringify({ v, alerte });
      } catch (e) { o.tkPsg = 'erreur : ' + e.message; }
      /* 20261024w — nouveau ticket sans joueur : le buteur du ticket précédent est effacé (Cockpit) */
      try {
        const a0 = window.alert; window.alert = () => {};
        _g45TicketRemplirCockpit({ joueur: 'Erling Haaland', equipe: 'Manchester City', adversaire: 'Aston Villa', type: 'Buteur', cote: '1.6', mise: '3' });
        const j1 = document.getElementById('c-joueur').value;
        _g45TicketRemplirCockpit({ equipe: 'Atletico Madrid', adversaire: 'Deportivo', type: 'Victoire', cote: '2.05', mise: '5' });
        const j2 = document.getElementById('c-joueur').value; window.alert = a0;
        o.tkJ = (j1 === 'Erling Haaland' && j2 === '') || JSON.stringify({ j1, j2 });
      } catch (e) { o.tkJ = 'erreur : ' + e.message; }
      /* 20261024z — F1 direct : meilleurs secteurs (p.bs) + carte 10 min après la fin d'une séance vue en cours */
      try {
        const mk = (st) => ({ t: Date.now(), sess: { libelle: 'Qualifying', type: 'Qualifying', debut: 'T1', statut: st, lieu: 'Austin' }, tour: {}, piste: { s: '1' }, meteo: {}, rc: [],
          pilotes: [{ n: '12', tla: 'ANT', pos: 1, meilleur: '1:34.035', s: [['', 0, [2, 2]], ['26.1', 1, []], ['', 0, []]], bs: [['25.401', 1], ['33.200', 3], ['35.950', 7]] }] });
        const H1 = _g45F1OffHtml(mk('Started'));
        const a1 = _g45F1OffActif(mk('Started')), a2 = _g45F1OffActif(mk('Finished')), H2 = _g45F1OffHtml(mk('Finished'));
        const jamais = _g45F1OffActif({ sess: { debut: 'T9', libelle: 'Race', statut: 'Finished' } });
        o.f1bs = (/#b57bff;">25\.401/.test(H1) && /#1ed760;">33\.200/.test(H1) && /#fff;">35\.950/.test(H1) && /26\.1/.test(H1)
          && a1 && a2 && /carte encore 10 min/.test(H2) && !jamais) || JSON.stringify({ a1, a2, jamais, h: H1.slice(0, 200) });
      } catch (e) { o.f1bs = 'erreur : ' + e.message; }
      /* 20261027z — 3 paris indépendants 🌍 / 🏠 / ✈️ (remplace l'interrupteur « Même pari partout » de 20261025b) + paliers par montante */
      try {
        const n = _g45UfCompose('', 'forme', 'victoire + under 4.5', 'les deux marquent', 'victoire');
        const D = _g45UfDecoupe(n), D0 = _g45UfDecoupe('🏠/✈️ victoire');
        const cD = _g45AgConsigne('🌍 victoire ✈️ les deux marquent', true), cE = _g45AgConsigne('🌍 victoire ✈️ les deux marquent', false), cG = _g45AgConsigne('🌍 victoire', false);
        const P = _g45UlPaliers({ l: 2, lc: { 'ligue1': 3, 'ligue1|dom': 1, 'ligue1|ext': 2 } }), P0 = _g45UlPaliers({ l: 2 });
        const vis = (document.getElementById('g45uf-tout-u') || {}).style;
        o.ufTout = (n === 'forme 🌍 victoire 🏠 victoire + under 4.5 ✈️ les deux marquent' && D.glob === 'victoire' && D.dom === 'victoire + under 4.5' && D.ext === 'les deux marquent' && D.avant === 'forme'
          && D0.dom === 'victoire' && !D0.glob && /victoire/.test(cD.txt) && /deux marquent/.test(cE.txt) && /victoire/.test(cG.txt)
          && /🌍 Palier 3/.test(P) && /🏠 Palier 1/.test(P) && /✈️ Palier 2/.test(P) && /Palier 2/.test(P0) && !/🌍/.test(P0) && (!vis || vis.display !== 'none'))
          || JSON.stringify({ n, D, D0, cD, cE, cG, P, P0 });
      } catch (e) { o.ufTout = 'erreur : ' + e.message; }
      /* 20261025c — ticket d'une équipe absente du mur → carte JOUEUR de ce club */
      try {
        const un = document.getElementById('c-unit'), u0 = state.u, a0 = window.alert; let alerte = '';
        window.alert = (m) => { alerte = m; };
        const op = document.createElement('option'); op.value = 'Ryan Nugent-Hopkins'; op.text = 'Ryan Nugent-Hopkins'; un.appendChild(op);
        state.u = (u0 || []).concat([{ n: 'Ryan Nugent-Hopkins', sport: '🏒', type: 'joueur', club: 'Edmonton Oilers', s: 'a' }]);
        _g45TicketRemplirCockpit({ equipe: 'Edmonton Oilers', adversaire: 'Toronto Maple Leafs', domicile: true, type: 'Victoire Edmonton + Nugent-Hopkins 1 point', cote: '1.98', mise: '5' });
        const v = un.value, j = document.getElementById('c-joueur').value;
        op.remove(); state.u = u0; window.alert = a0;
        o.tkClub = (v === 'Ryan Nugent-Hopkins' && j === 'Ryan Nugent-Hopkins' && !alerte) || JSON.stringify({ v, j, alerte });
      } catch (e) { o.tkClub = 'erreur : ' + e.message; }
      /* 20261025f — bénéfice du mois en cours (3e case du mur) */
      try {
        const d = new Date(2026, 9, 25), R = _g45MoisCalc([{ date: '2026-10-03', m: 10, cote: 2, win: true }, { date: '2026-10-20', m: 5, cote: 1.8, win: false },
          { date: '2026-09-30', m: 50, cote: 2, win: true }, { date: '2026-10-21', m: 4, cote: 2, win: true, isPending: true }], d);
        render(); const box = document.getElementById('g45-mois-kpi');
        o.mois = (R.mois === 'OCTOBRE' && R.ben === 5 && R.n === 2 && R.pc === 50 && !!box && /€/.test(box.textContent)) || JSON.stringify({ R, box: box && box.textContent });
      } catch (e) { o.mois = 'erreur : ' + e.message; }
      /* 20261025g — Surebet : ligne LAY (−) → cote normale 1 + (1 − k)/(L − 1), mise lay = risque / (L − 1) ; 20261108z : Winamax en 1er */
      try {
        const eq = sbCote({ c: 2.2, k: 2, lay: true }), sv = JSON.stringify(sbRows);
        sbRows = [{ c: 2.1, d: true, k: 0 }, { c: 2.2, d: true, k: 0, lay: true }];
        buildSbRows();
        const z = document.body.textContent, b = Object.keys(state.b);
        sbRows = JSON.parse(sv); buildSbRows();
        o.sbLay = (Math.abs(eq - (1 + 0.98 / 1.2)) < 1e-9 && /Mise 2 LAY/.test(z) && /risque/.test(z) && /= 1,83/.test(z) && b[0] === 'winamax') || JSON.stringify({ eq, b0: b[0], z: z.slice(0, 120) });
      } catch (e) { o.sbLay = 'erreur : ' + e.message; }
      /* 20261025j — Mes équipes rangées par sport (bandes repliables) */
      try {
        const u0 = state.u; window.Chart = window.Chart || function () { return { destroy() {}, update() {} }; };
        state.u = [{ n: 'Lyon', sport: '⚽', s: 5, l: 1, color: '#ff0' }, { n: 'Carolina Hurricanes', sport: '🏒', s: 5, l: 1, color: '#f00' }, { n: 'PSG', sport: '⚽', s: 5, l: 1, color: '#00f' }, { n: 'Ryan Nugent-Hopkins', sport: '🏒', type: 'joueur', s: 1, l: 1, color: '#0ff' }];
        try { render(); } catch (e) {}
        const ul = document.getElementById('ulist'), H = [...ul.querySelectorAll('.g45-mur-sp')].map((h) => h.textContent);
        const nFoot = ul.querySelectorAll('.g45-mur-sp')[0].nextElementSibling.querySelectorAll('.urow').length;
        g45MurPlier('foot'); const plie = ul.querySelectorAll('.g45-mur-sp')[0].nextElementSibling.style.display === 'none';
        const hk = ul.querySelectorAll('.g45-mur-sp')[1].nextElementSibling.textContent, sousT = /👥 Équipes \(1\)/.test(hk) && /👤 Joueurs \(1\)/.test(hk);   /* 20261028b */
        g45MurPlier('foot'); state.u = u0; try { render(); } catch (e) {}
        o.murSp = (H.length === 2 && /Football/.test(H[0]) && /2 équipes/.test(H[0]) && /Hockey/.test(H[1]) && nFoot === 2 && plie && sousT) || JSON.stringify({ H, nFoot, plie, sousT });
      } catch (e) { o.murSp = 'erreur : ' + e.message; }
      /* 20261025n — NFL drive en cours (données de la sonde Steelers @ Saints) */
      try {
        const cp = { situation: { down: 3, distance: 4, yardLine: 53, possession: '23', possessionText: 'PIT 47', lastPlay: { type: { text: 'Pass Reception' }, statYardage: 1, start: { yardLine: 54 }, end: { yardLine: 53 } } },
          competitors: [{ homeAway: 'home', team: { id: '18', abbreviation: 'NO', shortDisplayName: 'Saints' } }, { homeAway: 'away', team: { id: '23', abbreviation: 'PIT', shortDisplayName: 'Steelers' } }] };
        const H = _g45NflDriveHtml(cp);
        o.nflDr = (/3e &amp; 4 à PIT 47/.test(H) && /passe complétée, \+1 yard/.test(H) && /left:47\.48%;">🏈/.test(H) && /#ffd400;left:50\.84%/.test(H)) || H.slice(0, 300);
      } catch (e) { o.nflDr = 'erreur : ' + e.message; }
      /* 20261025t — 💳 abonnements : prélèvement du jour, pas de doublon, mois suivants, fusion d'un autre appareil */
      try {
        const sb = JSON.stringify(state.b), sa = state.abo, sh = state.aboH, p0 = window._g45PushBetsGithub; window._g45PushBetsGithub = () => {};
        state.b = Object.assign({}, state.b, { 'test banque': '100.00' });
        state.abo = [{ id: 'abT', n: 'Windscribe', m: 3, j: 27, b: 'test banque', on: true, cree: '2026-10-27' }]; state.aboH = [];
        const n1 = _g45AboTraiter('2026-10-27'), n2 = _g45AboTraiter('2026-10-27'), b1 = state.b['test banque'];
        const n3 = _g45AboTraiter('2026-12-28'), b2 = state.b['test banque'];
        const rem = { h: [], a: [], abo: state.abo, aboH: [{ id: 'abT|2027-01', a: 'abT', n: 'Windscribe', m: 3, b: 'test banque', d: '2027-01-27' }] };
        _g45BetsFusion(rem); const b3 = state.b['test banque'], nh = state.aboH.length;
        _g45BetsFusion(rem); const b4 = state.b['test banque'];
        /* 20261202f : ↩️ Annuler un prélèvement → argent rendu, ligne « annulé », mois jamais reprélevé ; annulation reçue d'un autre appareil */
        const cf0 = window.confirm; window.confirm = () => true;
        g45AboAnnul('abT|2026-11'); g45AboAnnul('abT|2026-11'); const b5 = state.b['test banque'], n5 = _g45AboTraiter('2026-12-28'), b6 = state.b['test banque'];
        const L5 = window._g45MvtLignes().filter(x => x.aid === 'abT|2026-11')[0];
        _g45BetsFusion({ h: [], a: [], abo: state.abo, aboH: [{ id: 'abT|2026-12', a: 'abT', n: 'Windscribe', m: 3, b: 'test banque', d: '2026-12-27', x: 1 }] }); const b7 = state.b['test banque'];
        window.confirm = cf0;
        o.aboAnn = (b5 === '91.00' && n5 === 0 && b6 === '91.00' && L5 && L5.ann && L5.v === 0 && /annulé/.test(L5.txt) && b7 === '94.00') || JSON.stringify({ b5, n5, b6, L5, b7 });
        state.b = JSON.parse(sb); state.abo = sa; state.aboH = sh; window._g45PushBetsGithub = p0;
        o.abo = (n1 === 1 && n2 === 0 && b1 === '97.00' && n3 === 2 && b2 === '91.00' && b3 === '88.00' && b4 === '88.00' && nh === 4) || JSON.stringify({ n1, n2, b1, n3, b2, b3, b4, nh });
      } catch (e) { o.abo = 'erreur : ' + e.message; }
      /* 20261027b — historique des mouvements : dépôt / retrait via « Modifier » + prélèvements */
      try {
        const sb = JSON.stringify(state.b), sm = state.mvt, sh = state.aboH, pr = window.prompt, p0 = window._g45PushBetsGithub; window._g45PushBetsGithub = () => {};
        window.Chart = window.Chart || function () { return { destroy() {}, update() {} }; };
        state.b = Object.assign({}, state.b, { 'test bk': '120' }); state.mvt = []; state.aboH = [{ id: 'x|2026-10', a: 'x', n: 'Windscribe', m: 3, b: 'test bk', d: '2026-10-27' }];
        window.prompt = () => '170'; editBook('test bk'); window.prompt = () => '140'; editBook('test bk'); window.prompt = () => null; editBook('test bk');
        const L = _g45MvtLignes(), t = L.map((x) => x.t + ':' + x.v).join(',');
        window._g45MvtOuv = { '2026-10': true }; /* 20261127d : mois fermés par défaut, sauf le mois en cours */ _g45MvtRender(); const H = (document.getElementById('g45-mvt') || {}).textContent || '';
        window.prompt = pr; window._g45PushBetsGithub = p0; state.b = JSON.parse(sb); state.mvt = sm; state.aboH = sh;
        o.mvt = (L.length === 3 && /dep:50/.test(t) && /ret:-30/.test(t) && /abo:-3/.test(t) && /Dépôt/.test(H) && /Retrait/.test(H) && /Windscribe/.test(H)) || JSON.stringify({ t, H: H.slice(0, 200) });
      } catch (e) { o.mvt = 'erreur : ' + e.message; }
      /* 20261027c — une seule montante par championnat (Liga / La Liga / LaLiga…) */
      try {
        const su = state.u, sa = state.a, sh = state.h;
        state.u = [{ n: 'Real Test', l: 1, lc: { 'laliga|ext': 1, 'laliga|dom': 2, 'liga|dom': 1, 'liga|ext': 1 } }];
        state.a = [{ n: 'Real Test', comp: 'La Liga', domicile: 'dom', date: '2026-09-20', win: false }, { n: 'Real Test', comp: 'Liga', domicile: 'dom', date: '2026-10-19', win: true }]; state.h = [];
        _g45LcCanon(); const u = state.u[0], lc = JSON.stringify(u.lc), p1 = _g45Pal(u, 'La Liga', 'dom'), p2 = _g45Pal(u, 'Spanish LALIGA', 'dom');
        state.u = su; state.a = sa; state.h = sh;
        o.lcCanon = (lc === '{"liga|ext":1,"liga|dom":1}' && p1 === 1 && p2 === 1 && _g45CompNz('Liga Portugal') === 'ligaportugal') || JSON.stringify({ lc, p1, p2 });
      } catch (e) { o.lcCanon = 'erreur : ' + e.message; }
      try {
        /* 20261124b : palier d'une ligue d'un autre sport, sans pari → retiré (49ers 🏈 « nhl|ext ») ; même sport ou pari existant → gardé */
        const su = state.u, sa = state.a, sh = state.h;
        state.u = [{ n: 'SF Test', sport: '🏈', lc: { 'nfl|ext': 2, 'nfl|dom': 2, 'nhl|ext': 3 } }, { n: 'Oil Test', sport: '🏒', lc: { 'nhl|dom': 2, 'nfl|ext': 4 } }];
        state.a = [{ n: 'SF Test', comp: 'NFL', domicile: 'ext', date: '2026-11-15', win: false }, { n: 'Oil Test', comp: 'NFL', domicile: 'ext', date: '2026-11-15', win: false }]; state.h = [];
        _g45LcCanon(); const l1 = JSON.stringify(state.u[0].lc), l2 = JSON.stringify(state.u[1].lc);
        state.u = su; state.a = sa; state.h = sh;
        o.lcSport = (l1 === '{"nfl|ext":2,"nfl|dom":2}' && l2 === '{"nhl|dom":2,"nfl|ext":4}') || JSON.stringify({ l1, l2 });
      } catch (e) { o.lcSport = 'erreur : ' + e.message; }
      try {
        /* 20261124c : logo NHL de secours = ESPN (Oilers sans logo) */
        const su = state.u; state.u = [{ n: 'Zz Oilers Test Edmonton Oilers', sport: '🏒', type: 'club' }];
        const L = g45LogoUrlDe('Zz Oilers Test Edmonton Oilers'); state.u = su;
        o.nhlLogo = (window._g45NhlLogoEspn('EDM') === 'https://a.espncdn.com/i/teamlogos/nhl/500/edm.png' && /teamlogos\/nhl\/500\/nj\.png$/.test(window._g45NhlLogoEspn('NJD')) && (!L || /espncdn/.test(L))) || JSON.stringify({ L });
      } catch (e) { o.nhlLogo = 'erreur : ' + e.message; }
      /* 20261027d — F1 critères 4 saisons + Jouable en Cockpit */
      try {
        const R = (r, a, b, gA) => ({ r, c: 'cir' + r, x: [['ver', 'rb', a, 1, gA, 10, 'Max Verstappen'], ['per', 'rb', b, b < 20 ? 1 : 0, 5, 2, 'Sergio Perez'], ['nor', 'mc', 2, 1, 2, 18, 'Lando Norris']] });
        const D = { ans: [{ y: 2025, gp: [R(1, 1, 4, 1), R(2, 5, 3, 2), R(3, 6, 20, 4)], sp: [] }, { y: 2026, gp: [R(1, 7, 3, 9), R(2, 3, 9, 1)], sp: [] }], dn: { ver: 'Max Verstappen', per: 'Sergio Perez', nor: 'Lando Norris' }, next: { c: 'cir2', n: 'Test' } };
        const st = _g45F1CrStats(_g45F1CrSeq(D, 'ver', { k: 'po' }));
        const cq = _g45F1CrStats(_g45F1CrSeq(D, 'ver', { k: 'cq' }));
        const ci = _g45F1CrSeq(D, 'ver', { k: 'po', ci: 1 }).length, ap = _g45F1CrSeq(D, 'ver', { k: 'po', ap: 1 }).length;
        const pa = _g45F1CrPal(st.pire);
        const div = document.createElement('div'); div.id = 'g45-f1cr'; document.body.appendChild(div);
        _g45F1CrData(D); g45F1CrSet('d', 'ver'); const H = div.innerHTML; div.remove();
        const sai = document.createElement('div'); document.body.appendChild(sai); await loadF1Saisons(sai, 'Formule 1'); await new Promise(r => setTimeout(r, 50));
        const HS = sai.innerHTML; sai.remove();
        const nAn = _g45F1CrSeq(D, 'ver', { k: 'po', an: 2026 }).length, nCir = _g45F1CrSeq(D, 'ver', { k: 'po', cir: 'cir1' }).length, nApAn = _g45F1CrSeq(D, 'ver', { k: 'po', ap: 1, an: 2026 }).length;
        const d2 = document.createElement('div'); d2.id = 'g45-f1cr'; document.body.appendChild(d2); _g45F1CrMonter(d2); g45F1CrSet('an', '2026'); g45F1CrSet('cir', 'cir2');
        const H2 = d2.innerHTML; g45F1CrSet('an', '0'); g45F1CrSet('cir', ''); d2.remove();
        const anOk = nAn === 2 && nCir === 2 && nApAn === 0 && /📅 Saisons/.test(H2) && /Tous les circuits/.test(H2) && /⭐ cir2 \(prochain GP\)/.test(H2) && /1\/1 · 100 %/.test(H2) && !/>2025</.test(H2.split('Pire série de ratés')[1] || '');
        o.f1cr = (st.n === 5 && st.ok === 2 && st.pire === 3 && st.meil === 1 && st.cours === 1 && st.coursOk && cq.ok === 3 && ci === 2 && ap === 1
          && pa.p === 4 && pa.mise === STRATS['1'][3] && /il fallait 4 paliers/.test(H) && /Jouable en Cockpit/.test(H) && /Lando Norris/.test(H) && /il fallait 4 paliers/.test(HS) && /Classement pilotes/.test(HS) && anOk) || JSON.stringify({ st, cq, ci, ap, pa, nAn, nCir, nApAn });
      } catch (e) { o.f1cr = 'erreur : ' + e.message; }
      /* 20261027g — Séries individuelles NHL : 🔍 Pépites (50 joueurs, top 10 grisé, colonne Paliers) */
      try {
        const sv = Object.assign({}, _g45Reg);
        Object.assign(_g45Reg, { an: 2027, an0: 2027, cat: 'a', eq: '', lg: '', pep: 1, tri: 'pire', seuil: 1, lieu: '' });
        const k = _g45RegK(), S = (v) => _g45RegCalc(v.map((x, i) => ({ gameDate: '2026-10-' + (10 + i), assists: x })).reverse(), 'assists');
        _g45Reg.mem[k] = [{ id: 1, nom: 'Top Dix', eq: 'EDM', t10: 1, s: S([1, 1, 0, 1]) }, { id: 2, nom: 'Petit Fox', eq: 'NYR', s: S([1, 0, 0, 0, 1]) }];
        const H = _g45RegHtml(); delete _g45Reg.mem[k]; _g45Reg.pep = 0; const k0 = _g45RegK();
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        o.pep = (/k|pep$/.test(k) && /\+pep$/.test(k) && !/pep/.test(k0) && /💎 Petit Fox/.test(H) && !/💎 Top Dix/.test(H) && /opacity:\.55/.test(H) && />Paliers<| paliers?<\/b>/.test(H) && /<b>4( paliers)?<\/b> ✅/.test(H) && /Pépites \(50 joueurs\)/.test(H)) || H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 400);
      } catch (e) { o.pep = 'erreur : ' + e.message; }
      /* 20261027h — critères 4 saisons : 🏁 Jouable en Cockpit ? (classement de la ligue, combiné actif) */
      try {
        const S = window._g45CrS, sv = { nom: S.nom, ctx: S.ctx, combos: S.combos, a: S.a, lieu: S.lieu };
        const mk = (res) => ({ t: Date.now(), lg: 'nhl', saisons: [{ an: 2027, ms: res.map((r, i) => ['2026-10-' + (10 + i), 1, r[0], r[1], 0, 0, 'e' + i]) }] });
        const DA = mk([[3, 1], [2, 1], [1, 2], [4, 2], [3, 0], [2, 1]]), DB = mk([[1, 2], [0, 3], [1, 4], [3, 1], [2, 1], [1, 2]]);
        const st = _g45CrClsStat(DB, { res: 'vqr', ou: '', L: 5.5 }), stO = _g45CrClsStat(DA, { res: 'vqr', ou: 'un', L: 4.5, jo: 'x', jn: 'X' });
        S.nom = 'Test Avs'; S.ctx = { sp: 'hockey', lg: 'nhl', id: '1' }; S.combos = [{ res: 'vqr', ou: 'un', L: 4.5 }]; S.a = 0; S.lieu = 'tout';
        S.data['Test Avs'] = DA; S.cls['hockey|nhl'] = { etat: 2, eq: [{ id: '2', nom: 'Test Bruins' }, { id: '1', nom: 'Test Avs' }], D: { '1': DA, '2': DB } };
        const H = _g45CrHtml('Test Avs', S.ctx);
        /* 20261105q : colonne « En cours » + tri 🔥 (Bruins : 2 ratés de suite à la fin, pire 3 → 🔥 en tête) */
        const DC = mk([[3, 1], [1, 2], [0, 3], [1, 4], [3, 1], [1, 2], [0, 2]]); S.cls['hockey|nhl'].D['2'] = DC; S.combos = [{ res: 'vqr' }]; S.clsTri = 'feu';
        const HF = _g45CrHtml('Test Avs', S.ctx), stC = _g45CrClsStat(DC, { res: 'vqr' }); S.clsTri = 'pire';
        const feuOk = stC.cours === 2 && stC.pire === 3 && /En cours/.test(HF) && /🔥 2/.test(HF) && HF.indexOf('>Test Bruins<') < HF.indexOf('>Test Avs<', HF.indexOf('Tes critères sur')) && /Proches de leur record/.test(HF);
        delete S.data['Test Avs']; delete S.cls['hockey|nhl']; Object.assign(S, sv);
        const iA = H.indexOf('>Test Avs<'), iB = H.indexOf('>Test Bruins<');
        o.crCls = (feuOk && st.cours === 1 && st.pire === 3 && st.ok === 2 && stO.n === 6 && stO.ok === 4 && stO.pire === 2 && /Jouable en Cockpit/.test(H) && iA > 0 && iB > iA && /g45CompetOuvrir\('Test Bruins','2','nhl','hockey',true\)/.test(H)) || JSON.stringify({ feuOk, st, stO, iA, iB, h: H.slice(-600) });
      } catch (e) { o.crCls = 'erreur : ' + e.message; }
      /* 20261111f — Loi des séries : simulation montante du bilan */
      try { const Mo = window._g45LoiMont, cd = () => ({ c: 2 }), L = [{ t: 1, id: 'a', k: 'u65', lieu: 'dom', r: 0 }, { t: 2, id: 'a', k: 'u65', lieu: 'dom', r: 0 }, { t: 3, id: 'a', k: 'u65', lieu: 'dom', r: 1 }, { t: 4, id: 'b', k: 'v', lieu: 'ext', r: 0 }];
        const R = Mo(L.concat([{ t: 5, id: 'b', k: 'v', lieu: 'ext', r: null }]), cd), DT = window._g45LoiDet || {}, d3 = DT['a|u65|dom|3'], d5 = DT['b|v|ext|5'];
        if (!(d3 && d3.p === 3 && d3.m === 60 && Math.abs(d3.ser - (d3.g - 30)) < 0.01 && d5 && d5.p === 2 && d5.m === 20 && d5.g == null)) o.loiMontD = JSON.stringify({ d3, d5 });
        o.loiMont = (!o.loiMontD && R.n === 4 && Math.abs(R.g - 12.8) < 0.01 && R.pmax === 3 && R.mmax === 60 && R.ouv === 1 && /P2 = 20 €/.test(R.prochs) && R.ouvL && R.ouvL.length === 1 && R.ouvL[0].p === 2 && R.ouvL[0].m === 20) || JSON.stringify(R); } catch (e) { o.loiMont = 'erreur : ' + e.message; }
      /* 20261124z : 2 pépites du MÊME match (✈️ + 🌍) = 1 seul pas ; même id dans un autre sport = autre série */
      try { const Mo = window._g45LoiMont, cd = () => ({ c: 2 });
        const L = [{ t: 1, eid: 'm1', sp: 'basketball', id: '15', k: 'vq', lieu: 'ext', r: 0 }, { t: 1, eid: 'm1', sp: 'basketball', id: '15', k: 'vq', lieu: 'tout', r: 0 },
          { t: 2, eid: 'h1', sp: 'hockey', id: '15', k: 'vq', lieu: 'tout', r: 1 }, { t: 3, eid: 'm2', sp: 'basketball', id: '15', k: 'vq', lieu: 'tout', r: null }];
        const R = Mo(L, cd), DT = window._g45LoiDet || {}, a2 = DT['15|vq|tout|1'], h = DT['15|vq|tout|2'], f = DT['15|vq|tout|3'];
        const m0 = state.mode1; state.mode1 = { on: 1 }; const Ru = Mo([{ t: 1, eid: 'u1', sp: 'soccer', id: '9', k: 'v', lieu: 'tout', r: 0 }, { t: 2, eid: 'u2', sp: 'soccer', id: '9', k: 'v', lieu: 'tout', r: 0 }, { t: 3, eid: 'u3', sp: 'soccer', id: '9', k: 'v', lieu: 'tout', r: null }], cd), du = (window._g45LoiDet || {})['9|v|tout|3'];
        if (m0 === undefined) delete state.mode1; else state.mode1 = m0;
        if (!(du && du.p === 3 && du.m === 75)) a2.uniKO = JSON.stringify(du);   /* 20261124aa : mode unique → 10, 25, 75 */
        o.loiMatch = (!a2.uniKO && a2 && a2.dup && a2.p === 1 && h && h.p === 1 && !h.dup && f && f.p === 2 && f.m === 20 && R.n === 2 && Math.abs(R.g + 1.2) < 0.01) || JSON.stringify({ a2, h, f, R: { n: R.n, g: R.g } }); } catch (e) { o.loiMatch = 'erreur : ' + e.message; }
      /* 20261124m : 🆚 face-à-face points NBA (archives simulées) : A 30,25,20 / B 22,22,22 → A plus 2 sur 3 paires par match ; 1 vrai face-à-face */
      try { const f0 = window.fetch, J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        const mk = (pts, eid0) => ({ m: pts.map((p, i) => [1700000000000 + i * 864e5, '2026-11', String(eid0 + i), '1', { J: 1, MIN: 30, PTS: p }, null, i % 2 ? 'a' : 'h']) });
        const P = { '/joueurs.json': { 11: ['Alpha Test', '1'], 22: ['Beta Essai', '2'] } };
        const A = mk(Array.from({ length: 12 }, (_, i) => [30, 25, 20][i % 3]), 900), Bj = mk(Array.from({ length: 12 }, () => 22), 950); Bj.m[0][2] = '900';
        window.fetch = function (u) { u = String(u); if (u.indexOf('/cotes/basket/nba/') < 0) return f0.apply(this, arguments); if (/joueurs\.json/.test(u)) return J(P['/joueurs.json']); if (/joueurs\/11\.json/.test(u)) return J(A); if (/joueurs\/22\.json/.test(u)) return J(Bj); return Promise.resolve(new Response('', { status: 404 })); };
        const R = await window._g45FaF('Alpha Test', 'Essai', 'dom'); window.fetch = f0;
        o.faf = (R && !R.err && Math.abs(R.p - 2 / 3) < 0.001 && R.H.length === 1 && R.H[0].a === 30 && R.H[0].b === 22 && R.B.nom === 'Beta Essai' && Math.abs(R.A.m - 25) < 0.01) || JSON.stringify(R); } catch (e) { o.faf = 'erreur : ' + e.message; }
      /* 20261124n : « Ton pari » en onglets par sport + libellés sûrs pour le règlement auto (Worker) + ticket toujours lu */
      try { const sel = document.getElementById('c-sport'), box = () => document.getElementById('mm-types');
        const ch = (v) => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); };
        ch('⚽'); mmRows.length = 0; mmRows.push({ type: 'Victoire', cote: 1.8 }); renderMmRows();
        const tabs = [].map.call(box().querySelectorAll('.g45tp-tab'), b => b.textContent).join('|');
        const vic = box().querySelector('.g45tp-b[data-t="Victoire"]'), nul = box().querySelector('.g45tp-b[data-t="Nul"]');
        g45TpTab('c', 1); const plus = [].filter.call(box().querySelectorAll('.g45tp-ou'), b => b.getAttribute('data-t') === 'Over 3.5')[0]; if (plus) plus.click();
        const okFoot = /Feuille de match/.test(tabs) && vic && /✓/.test(vic.textContent) && nul && /incompatible/.test(nul.textContent) && mmRows.some(r => r.type === 'Over 3.5');
        ch('🏒'); const okHk = /Tiers-temps/.test([].map.call(box().querySelectorAll('.g45tp-tab'), b => b.textContent).join('|'));
        ch('🏀'); g45TpTab('c', 3); const okBk = /Rebonds|rebonds/.test(box().textContent);
        const L = (k, a) => window._g45TpLib('c', k, a), AV = (t, d, h, x) => _g45AvPari(t, d, h, x);
        ch('⚽'); const eb = L('eqb', { q: 'eq', l: 1.5, o: 'o' }), eu = L('eqb', { q: 'eq', l: 0.5, o: 'u' });
        const nuls = [eb, eu, 'Corners du match : 10 ou plus', L('mtb', { mt: 1, l: 1.5, o: 'o' }), L('ti', { t: 1, v: 'égalité' }), L('ti', { t: 2, v: 'les 2 équipes marquent' }), L('tib', { t: 3, l: 1.5, o: 'u' }),
          L('mene', {}), L('mtnul', {}), L('mtpp', { v: '2e' }), L('qtpp', { v: '3e' }), L('tipp', { v: '1er' }), L('jl', { mot: 'point', l: 24.5, o: 'o' }), L('jl', { mot: 'point', l: 24.5, o: 'u' }),
          L('eqp', { q: 'eq', l: 112.5, o: 'u' }), L('es', { l: 4.5, o: 'o' }), L('ese', { l: 1.5, o: 'o' }), 'Les 2 équipes marquent un essai', L('prem', {}), L('jb', { mot: 'marque un TD' }), 'Doublé (2 buts)'];
        const bad = nuls.filter(t => AV(t, true, 3, 0) !== null || AV(t, false, 0, 0) !== null);
        const hcOk = L('hc', { l: '-1.5' }) === 'HC -1.5' && L('hc', { l: 5.5 }) === 'HC +5.5' && AV('HC -1.5', true, 3, 1) === true && AV('HC -1.5', true, 2, 1) === false && AV('Over 3.5', null, 2, 2) === true;
        /* 20261124o : 2 joueurs → champs du formulaire + « Au moins un » / « Chacun » (mode lu par le Worker) */
        ch('🏒'); g45TpTab('c', 3); g45TpJoueur('c', 0, 'Joe Un'); g45TpJoueur('c', 1, 'Jim Deux');
        const jOu = L('jb', { mot: 'buteur' }), nJ = (typeof _g45FormJoueurs === 'function' ? _g45FormJoueurs('c').length : 0); g45TpModeJ('c', 'et'); const jEt = L('jb', { mot: 'buteur' }), jL = L('jl', { mot: 'tir', l: 2.5, o: 'o' });
        const multiOk = nJ === 2 && jOu === 'Buteur (au moins un)' && jEt === 'Buteur (chacun)' && jL === '3 tirs ou plus (chacun)' && document.getElementById('c-jmode-val').value === 'et' && AV(jL, true, 3, 0) === null;
        /* 20261124v : ligne du ticket « Double chance buteur » → bouton Buteur vert ; mode « Au moins un » = réglage vert (classe sel) ; re-clic retire la ligne */
        mmRows.length = 0; mmRows.push({ type: 'Double chance buteur', cote: 1.39 }); renderMmRows(); g45TpTab('c', 3);
        const bB = [].filter.call(box().querySelectorAll('.g45tp-b'), b => /Buteur/.test(b.textContent))[0], selOn = box().querySelector('.g45tp-ch.sel.on');
        const vertOk = !!bB && /✓/.test(bB.textContent) && !!selOn && /Chacun|Au moins un/.test(selOn.textContent); if (bB) bB.click(); const retire = !mmRows.some(r => r.type === 'Double chance buteur');
        if (!(vertOk && retire)) bad.push(JSON.stringify({ vertOk, retire }));
        if (typeof g45JReset === 'function') g45JReset('c'); ch('⚽');
        if (!multiOk) bad.push(JSON.stringify({ nJ, jOu, jEt, jL }));
        mmRows.length = 0; mmRows.push({ type: 'Victoire + BTS Oui', cote: 3.1 }); renderMmRows();
        const tk = document.querySelector('#mm-sel input') && document.querySelector('#mm-sel input').value === 'Victoire + BTS Oui';
        o.tonPari = (okFoot && okHk && okBk && !bad.length && hcOk && tk && /marque 2 buts ou plus$/.test(eb) && / ne marque pas$/.test(eu)) || JSON.stringify({ okFoot, okHk, okBk, bad, hcOk, tk, eb, eu, tabs });
        mmRows.length = 0; mmRows.push({ type: 'Victoire', cote: 1.8 }, { type: 'BTS Oui', cote: 1.7 }); renderMmRows(); } catch (e) { o.tonPari = 'erreur : ' + e.message; }
      /* 20261125c : 👥 liste des joueurs des 2 équipes (archives simulées) : Lyon en Ligue Europa, Monaco absent → son championnat */
      try { const f0 = window.fetch, LO = window._g45LoiT.LOI, ix0 = LO.ix, J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        LO.ix = [['soccer', 'fra.1', 'Ligue 1', '167', 'Lyon', ''], ['soccer', 'fra.1', 'Ligue 1', '174', 'AS Monaco', ''], ['rugby', '270559', 'TOP14', '143736', 'Lyon', '']];
        const D = { 'uefa.europa': { 1: ['Corentin Tolisso', '167', 4, { G: 2 }], 2: ['Pavel Sulc', '167', 2, { G: 1 }], 3: ['Autre Club', '999', 3, { G: 5 }] },
          'fra.1': { 4: ['Paris Brunner', '174', 9, { G: 4 }], 5: ['Edan Diop', '174', 7, { G: 3, A: 1 }], 6: ['Ernest Nuamah', '167', 11, { G: 4 }] } };
        window.fetch = function (u) { u = String(u); const m = /cotes\/foot\/([^/]+)\/2026-27\/joueurs\.json/.exec(u); if (/gones45-archives/.test(u) && /joueurs\.json/.test(u)) return m && D[m[1]] ? J(D[m[1]]) : Promise.resolve(new Response('', { status: 404 })); return f0.apply(this, arguments); };
        const sv = {}, set = (id, v) => { const e = document.getElementById(id); sv[id] = e.value; e.value = v; };
        set('p-sport', '⚽'); set('n-team', 'Olympique lyonnais'); set('n-analysis', 'AS Monaco'); set('n-comp', 'Ligue Europa'); set('n-joueur', '');
        let h = ''; for (let i = 0; i < 30 && !/Brunner/.test(h); i++) { h = window._g45LjT.liste('n'); await new Promise(r => setTimeout(r, 100)); }
        const d = document.createElement('div'); d.innerHTML = h; const cols = d.querySelectorAll('.g45lj > div');
        const c1 = cols[0] ? cols[0].textContent : '', c2 = cols[1] ? cols[1].textContent : '';
        g45LjChoix('n', 'Corentin Tolisso'); const v1 = document.getElementById('n-joueur').value; g45LjChoix('n', 'Corentin Tolisso'); const v2 = document.getElementById('n-joueur').value;
        window.fetch = f0; LO.ix = ix0; for (const k in sv) document.getElementById(k).value = sv[k];
        o.ljListe = (/Tolisso2 ⚽/.test(c1) && !/Nuamah|Autre/.test(c1) && /stats du championnat/.test(c2) && /Brunner4 ⚽.*Diop3 ⚽/.test(c2) && v1 === 'Corentin Tolisso' && v2 === '') || JSON.stringify({ c1, c2, v1, v2 }); } catch (e) { o.ljListe = 'erreur : ' + e.message; }
      /* 20261125d : Prochaines 24 h — match de coupe retiré si la carte n'a jamais joué cette compétition (championnat toujours gardé) */
      try { const OK = window._g45CkCompOk, h0 = state.h, a0 = state.a;
        state.h = [{ n: 'Test Real', comp: 'Liga' }]; state.a = [{ n: 'Test Ars', comp: 'Ligue des champions' }, { n: 'Test Ars', comp: 'Premier League' }, { n: 'Test Fr', comp: 'Qualif Mondial' }];
        const R = { n: 'Test Real' }, A = { n: 'Test Ars' }, V = { n: 'Test Vide' }, L = { n: 'Test Lc', lc: { 'liga|dom': 2 } };
        const cl = { comp: 'UEFA Champions League', compSlug: 'uefa.champions' }, li = { comp: 'LaLiga', compSlug: 'esp.1' }, el = { comp: 'UEFA Europa League', compSlug: 'uefa.europa' },
          cr = { comp: 'Copa del Rey', compSlug: 'esp.copa_del_rey' }, ch = { comp: 'English Championship', compSlug: 'eng.2' };
        const res = [OK(cl, R), OK(li, R), OK(el, R), OK(cr, R), OK(ch, R), OK(cl, A), OK(el, A), OK(cl, V), OK(cl, L), OK(li, L), OK({ comp: 'FIFA World Cup Qualifying', compSlug: 'fifa.worldq.uefa' }, { n: 'Test Fr' })];
        state.h = h0; state.a = a0;
        o.ckComp = JSON.stringify(res) === JSON.stringify([false, true, false, false, true, true, false, true, false, true, true]) || JSON.stringify(res); } catch (e) { o.ckComp = 'erreur : ' + e.message; }
      /* 20261126a : 🪑 remplaçant (pépites NBA, y.ti du robot) */
      try { const T = window._g45TiH, b = { jo: 1, sp: 'basketball', r: 1, t: 1 };
        const r = [T(Object.assign({ ti: { b: 3, n: 5, s: 1 } }, b)), T(Object.assign({ ti: { b: 2, n: 5, s: 2 } }, b)), T(Object.assign({ ti: { b: 5, n: 5, s: 5 } }, b)), T(Object.assign({}, b)), T(Object.assign({ ti: { b: 3, n: 5, s: 1 } }, b, { sp: 'hockey' }))];
        o.tiH = (/🪑 remplaçant 3 de ses 5 derniers matchs/.test(r[0]) && /remplaçant depuis 2 matchs/.test(r[1]) && /remplaçant sur ses 5 derniers matchs/.test(r[2]) && r[3] === '' && r[4] === '') || JSON.stringify(r); } catch (e) { o.tiH = 'erreur : ' + e.message; }
      /* 20261127a : synchro Bank — dépôt / retrait / ✏️ solde de l'autre appareil appliqués UNE fois */
      try { const sb = JSON.stringify(state.b), sm = state.mvt;
        state.b = Object.assign({}, state.b, { 'test bk': '100.00', 'test b2': '50.00' }); state.mvt = [{ id: 'mv0', d: '2026-11-01', k: 'test bk', v: 10, av: 90, ap: 100 }];
        const rem = { h: [], a: [], u: [], mvt: [{ id: 'mv0', d: '2026-11-01', k: 'test bk', v: 10, av: 90, ap: 100 }, { id: 'mvz1', d: '2026-11-27', k: 'test bk', v: 25, av: 80, ap: 105 }, { id: 'mvz2', d: '2026-11-27', k: 'test b2', v: -20, av: 70, ap: 50, ab: 1 }] };
        window._g45BetsFusion(rem); const b1 = state.b['test bk'], b2 = state.b['test b2'];
        window._g45BetsFusion(rem); const b1b = state.b['test bk'];
        state.b = JSON.parse(sb); state.mvt = sm;
        o.bkSync = (b1 === '125.00' && b2 === '50.00' && b1b === '125.00') || JSON.stringify({ b1, b2, b1b }); } catch (e) { o.bkSync = 'erreur : ' + e.message; }
      /* 20261127b : Total déposé = dépôts − retraits de state.mvt */
      try { const sm = state.mvt; state.mvt = [{ id: 'a', k: 'x', v: 50 }, { id: 'b', k: 'x', v: -20.5 }]; window.updateBankTotal(); const t = (document.getElementById('bank-total') || {}).textContent || ''; state.mvt = sm; window.updateBankTotal();
        o.bkTot = /^29\.50 €/.test(t) || t; } catch (e) { o.bkTot = 'erreur : ' + e.message; }
      /* 20261127c : 🔁 Virement entre deux comptes */
      try { const sb = JSON.stringify(state.b), sm = state.mvt, al = window.alert, P = window._g45PushBetsGithub; let msg = ''; window.alert = (m) => { msg = m; }; window._g45PushBetsGithub = () => {};
        state.b = Object.assign({}, state.b, { 'test bq': '300.00', 'test wx': '10.00' }); state.mvt = []; render();
        const de = document.getElementById('vir-de'), ve = document.getElementById('vir-vers'), am = document.getElementById('vir-amt');
        const okUI = !!(de && ve && am);
        if (okUI) { de.innerHTML = '<option value="test bq">b</option><option value="test wx">w</option>'; ve.innerHTML = de.innerHTML; de.value = 'test bq'; ve.value = 'test wx'; am.value = '120'; g45Virer(); }
        const b1 = state.b['test bq'], b2 = state.b['test wx'], n = state.mvt.length, L = window._g45MvtLignes().filter((x) => x.t === 'vir').length;
        if (okUI) { am.value = '999'; g45Virer(); }
        const refus = /Pas assez/.test(msg) && state.b['test bq'] === '180.00';
        window.alert = al; window._g45PushBetsGithub = P; state.b = JSON.parse(sb); state.mvt = sm; render();
        o.vir = (okUI && b1 === '180.00' && b2 === '130.00' && n === 2 && L === 1 && refus) || JSON.stringify({ okUI, b1, b2, n, L, msg }); } catch (e) { o.vir = 'erreur : ' + e.message; }
      /* 20261127d : historique par mois + 🗑 (ligne seule, solde inchangé, pas rejouée par la synchro) */
      try { const sb = JSON.stringify(state.b), sm = state.mvt, so = state.mvtOff, cf = window.confirm, P = window._g45PushBetsGithub; window.confirm = () => true; window._g45PushBetsGithub = () => {};
        state.b = Object.assign({}, state.b, { 'test bk': '100.00' }); state.mvtOff = {};
        const l1 = { id: 'mvT1', d: '2026-10-05', k: 'test bk', v: 10, av: 90, ap: 100 }, l2 = { id: 'mvT2', d: new Date().toISOString().slice(0, 10), k: 'test bk', v: 5, av: 95, ap: 100 };
        state.mvt = [l2, l1]; window._g45MvtOuv = {}; window._g45MvtRender();
        const H = (document.getElementById('g45-mvt') || {}).textContent || '';
        const parMois = /▼ /.test(H) && /▶ Octobre 2026/.test(H);
        g45MvtSuppr('mvT2', 0); const ap = state.mvt.length, bal = state.b['test bk'];
        window._g45BetsFusion({ h: [], a: [], u: [], mvt: [l2, l1] }); const ap2 = state.mvt.length, bal2 = state.b['test bk'];
        window.confirm = cf; window._g45PushBetsGithub = P; state.b = JSON.parse(sb); state.mvt = sm; state.mvtOff = so; window._g45MvtRender();
        o.mvtMois = (parMois && ap === 1 && bal === '100.00' && ap2 === 1 && bal2 === '100.00') || JSON.stringify({ parMois, ap, bal, ap2, bal2, H: H.slice(0, 200) }); } catch (e) { o.mvtMois = 'erreur : ' + e.message; }
      /* 20261127g : ✅ Engager (Prochaines 24 h) pose le sport et le 🎯 pari de la carte */
      try { const u0 = state.u.length, r0 = JSON.stringify(mmRows), sp0 = document.getElementById('c-sport').value;
        const sG = (state.u.filter((x) => x && x.s && typeof _g45Grille === 'function' && _g45Grille(x, 'dom'))[0] || {}).s || Object.keys(STRATS)[0]; state.u.push({ n: 'Test Kap', type: 'joueur', sport: '🏒', note: 'Minnesota Wild 📌 🏠 Buteur', s: sG, l: 1, color: '#2f6bff' }, { n: 'Test Real', sport: '⚽', note: '📌 🏠 victoire+over 3.5 ✈️ HC +1,5', s: sG, l: 1 });
        render(); g45CkEngager('Test Kap', 1, 'Colorado Avalanche', Date.now() + 3600e3);
        const e1 = { sp: document.getElementById('c-sport').value, r: mmRows.map((r) => r.type).join('|') };
        g45CkEngager('Test Real', 1, 'PSV', Date.now() + 3600e3); const e2 = mmRows.map((r) => r.type).join('|');
        g45CkEngager('Test Real', 0, 'PSV', Date.now() + 3600e3); const e3 = mmRows.map((r) => r.type).join('|');
        state.u.length = u0; mmRows.length = 0; JSON.parse(r0).forEach((r) => mmRows.push(r)); const sl = document.getElementById('c-sport'); sl.value = sp0; sl.dispatchEvent(new Event('change', { bubbles: true })); render(); renderMmRows();
        o.ckEngP = (e1.sp === '🏒' && e1.r === 'Test Kap buteur' && e2 === 'Victoire|Over 3.5' && e3 === 'HC +1,5') || JSON.stringify({ e1, e2, e3 }); } catch (e) { o.ckEngP = 'erreur : ' + e.message; }
      /* 20261127h : 🏉 Pro D2 — historique sur l'appareil (LNR simulé) → archives virtuelles des critères */
      try { const f0 = window.fetch, PH = window._g45Pd2Hist, seen = [];
        const club = (n, s) => '<div class="club-line"><span class="club-line__name">' + n + '</span><img class="club-line__icon-img" src="https://cdn/club/' + s + '/logo.png"></div>';
        const ligne = (h, hs, a, as, sc, u) => '<div class="match-calendar-line">' + club(h, hs) + club(a, as) + '<div class="match-line__score-wrapper">' + sc + '</div><a href="/feuille-de-match/2026-2027/j1/' + u + '">f</a></div>';
        window.fetch = function (u) { u = String(u); if (!/lnrhost=prod2/.test(u)) return f0.apply(this, arguments); seen.push(u); const path = decodeURIComponent((u.match(/path=([^&]+)/) || [])[1] || '');
          if (/ex=st/.test(u)) return Promise.resolve(new Response(JSON.stringify({ J: [[['Paul Alpha', 'Centre', 80, 10, 2], ['Jean Beta', 'Ouvreur', 80, 5, 0]], [['Luc Gamma', 'Ailier', 70, 7, 1]]] }), { status: 200 }));
          if (/\/2026-2027\/j1$/.test(path)) return Promise.resolve(new Response('<div>Samedi 13 septembre</div>' + ligne('Club A', 'club-a', 'Club B', 'club-b', '15 - 7', 'a-b') + ligne('Club C', 'club-c', 'Club D', 'club-d', '20 - 20', 'c-d'), { status: 200 }));
          if (/\/2026-2027\/j2$/.test(path)) return Promise.resolve(new Response('<div>Samedi 20 septembre</div>' + ligne('Club B', 'club-b', 'Club A', 'club-a', '21h00', 'b-a'), { status: 200 }));
          return Promise.resolve(new Response('<div>rien</div>', { status: 200 })); };
        await PH.maj(null, false, true); window.fetch = f0;
        const lite = seen.some((u) => /ex=lite/.test(u)), nPages = seen.length;
        const A = await window._g45Pd2Arch('rugby/prod2/2026-27/equipes/club-a.json'), E = await window._g45Pd2Arch('rugby/prod2/2026-27/equipes.json'), Mo = await window._g45Pd2Arch('rugby/prod2/2026-27/matchs/2026-09.json');
        const k = Mo && Object.keys(Mo).filter((x) => /club-a\|club-b/.test(x))[0], fi = k && Mo[k];
        const ok = lite && PH.n() === 2 && A && A.m.length === 1 && A.m[0][3] === 'h' && A.m[0][4][0] === 15 && E && E['club-a'] && fi && fi.st && fi.st['pd2:paul-alpha'] && fi.st['pd2:paul-alpha'].s.E === 2 && fi.st['pd2:paul-alpha'].k === 'h' && new Date(fi.t).getMonth() === 8 && PH.logo('club-a') === 'https://cdn/club/club-a/logo.png';   /* 20261127i */
        o.pd2h = ok || JSON.stringify({ lite, nPages, n: PH.n(), A, E, fi }); } catch (e) { o.pd2h = 'erreur : ' + e.message; }
      /* 20261124w : carte à 2 joueurs (« au moins un de (A ou B) ») → titre « A ou B » + 2 photos côte à côte */
      try { const u = { n: 'Kyle Connor', type: 'joueur', sport: '🏒', note: '🏠 au moins un de (Kyle Connor ou Mark Scheifele) buteur', s: 'a' };
        const D = window._g45DuoJoueurs(u), D1 = window._g45DuoJoueurs({ n: 'Solo Test', type: 'joueur', note: '🏠 buteur' });
        const box = document.getElementById('ulist'); state.u.push(u); const ix = state.u.length - 1;
        const row = document.createElement('div'); row.className = 'urow g45ul'; row.innerHTML = '<div><img class="g45ul-ph" src="https://x.test/kc.png"><div class="uname">🏒 Kyle Connor</div><div>x</div></div><button data-idx="' + ix + '">✕</button>';
        box.appendChild(row); window._g45DuoHabiller();
        const ok = D && D.autres.length === 1 && D.autres[0] === 'Mark Scheifele' && D.m === 'un' && !D1 && /ou.*Mark Scheifele/.test(row.querySelector('.uname').textContent) && row.querySelectorAll('.g45ul-duo .g45duo-ph').length === 2 && row.querySelectorAll('.g45ul-duo .g45duo-id').length === 2 && typeof window._g45AgeInfo === 'function' && /kc\.png/.test(row.querySelector('.g45ul-duo img').src);
        row.remove(); state.u.splice(ix, 1);
        const uR = { type: 'joueur', n: 'Connor McDavid', note: 'Edmonton Oilers ✈️ au moins un de (, Leon Draisaitl) buteur' }, rR = window._g45DuoReparer(uR);
        const okR = rR && /\(Connor McDavid, Leon Draisaitl\)/.test(uR.note) && !window._g45DuoReparer({ type: 'joueur', n: 'X Y', note: '🏠 et Over 2.5' });
        o.duoCarte = (ok && okR) || JSON.stringify({ D, D1, okR, note: uR.note }); } catch (e) { o.duoCarte = 'erreur : ' + e.message; }
      /* 20261124p : bloc « Le match » (Engager) : vrais champs déplacés dedans, boutons lieu / date */
      try { const B = document.getElementById('g45lm'), lv = document.getElementById('c-lieu').value, dv = document.getElementById('c-date').value;
        const S3 = document.getElementById('g45st3-c'), S3n = document.getElementById('g45st3-n'), dIn = (bl, id) => !!bl && bl.contains(document.getElementById(id));
        const dans = ['c-unit', 'c-target', 'c-date', 'c-heure', 'c-sport', 'c-comp'].every(id => dIn(B, id)) && ['c-mise', 'c-book'].every(id => dIn(S3, id));
        /* 20261124u : 3 étapes dans l'ordre Ton pari → Le match → Ta mise ; UN bouton = le vrai pari() dans l'étape 3 ; saveMmAsPari caché */
        const ordre = (a1, a2) => !!(a1 && a2) && !!(a1.compareDocumentPosition(a2) & Node.DOCUMENT_POSITION_FOLLOWING);
        const mmC = document.getElementById('mm-types').closest('.mm-wrap'), mmN = document.getElementById('mm-types-simple').closest('.mm-wrap');
        const btC = S3 && S3.querySelector('button[onclick^="pari("]'), btN = S3n && S3n.querySelector('button[onclick^="pari("]'), vieux = document.querySelector('#sub-strat button[onclick^="saveMmAsPari"]');
        const etapes = ordre(mmC, B) && ordre(B, S3) && ordre(mmN, document.getElementById('g45lm-n')) && ordre(document.getElementById('g45lm-n'), S3n) && !!btC && /pari\(true\)/.test(btC.getAttribute('onclick')) && !!btN && /pari\(false\)/.test(btN.getAttribute('onclick')) && (!vieux || getComputedStyle(vieux).display === 'none') && dIn(S3n, 'n-mise');
        g45LmLieu('ext'); const l1 = document.getElementById('c-lieu').value; g45LmDate(1); const d1 = document.getElementById('c-date').value, x = new Date(); x.setDate(x.getDate() + 1);
        const dem = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
        g45LmLieu(lv); document.getElementById('c-date').value = dv;
        const Bn = document.getElementById('g45lm-n'), nl0 = document.getElementById('n-lieu').value, pd0 = document.getElementById('p-domicile').value;
        const dansN = ['n-team', 'n-analysis', 'n-date', 'n-heure', 'p-sport', 'n-comp'].every(id => Bn && Bn.contains(document.getElementById(id))) && ['n-mise', 'n-book'].every(id => dIn(S3n, id));
        g45LmLieu('n', 'ext'); const nOk = dansN && document.getElementById('n-lieu').value === 'ext' && document.getElementById('p-domicile').value === 'ext';
        const li0 = window._g45LogoIndex, av0 = document.getElementById('n-analysis').value; window._g45LogoIndex = (n) => n === 'Monaco' ? 'https://x.test/monaco.png' : '';
        document.getElementById('n-analysis').value = 'Monaco'; window._g45LmMaj('n'); const im = document.querySelector('#lm-lg2-n img'), logoOk = !!im && /monaco\.png/.test(im.src);
        window._g45LogoIndex = li0; document.getElementById('n-analysis').value = av0; window._g45LmMaj('n');
        g45LmLieu('n', nl0); if (typeof togglePariDom === 'function') togglePariDom(pd0 === 'dom' ? true : pd0 === 'ext' ? false : null);
        o.leMatch = (etapes && logoOk && nOk && dans && l1 === 'ext' && d1 === dem && !!document.getElementById('lm-det')) || JSON.stringify({ B: !!B, dans, l1, d1, dem, nOk, logoOk, etapes }); } catch (e) { o.leMatch = 'erreur : ' + e.message; }
      /* 20261124i : pépite de résultat à cote FR > 2,20 → nf 9 ; 1,80 → comptée */
      try { const FI = window._g45LoiCote.FI; FI['9o1'] = { h: { id: '1' }, a: { id: '2' }, ml: { h: 2.9, a: 1.6, d: 3.5 } };
        const L = [{ eid: '9o1', id: '1', k: 'v', d: 1, lieu: 'dom', r: null, cours: 4, pire: 5, n: 20, ok: 10 }], L2 = [{ eid: '9o1', id: '2', k: 'v', d: 0, lieu: 'ext', r: null, cours: 4, pire: 5, n: 20, ok: 12 }];
        window._g45LoiExclure(L); window._g45LoiExclure(L2); L.push(L2[0]); delete FI['9o1'];
        const Lr = [{ eid: 'zr', id: '9', k: 'o25', sp: 'soccer', lg: 'esp.1', rg: 17, nt: 20 }, { eid: 'zr2', id: '8', k: 'o25', sp: 'soccer', lg: 'esp.1', rg: 14, nt: 20 }]; window._g45LoiExclure(Lr);
        o.loiOut = (L[0].nf === 9 && L[0].nc && !L[1].nc && Lr[0].nf === 10 && !Lr[1].nc) || JSON.stringify(L.map(x => [x.k, x.nc, x.nf])); } catch (e) { o.loiOut = 'erreur : ' + e.message; }
      /* 20261118c : 2 « Victoire » opposées → « Victoire ou nul » de l'outsider (Israël – Autriche 1-1) */
      try { const FI = window._g45LoiCote.FI; FI['9e1'] = { h: { id: '1' }, a: { id: '2' }, ml: { h: 3.9, a: 1.8, d: 3.5 } };
        const L = [{ eid: '9e1', id: '1', k: 'v', d: 1, lieu: 'tout', r: 0, cours: 5, pire: 6, n: 10, ok: 3 }, { eid: '9e1', id: '2', k: 'v', d: 0, lieu: 'ext', r: 0, cours: 5, pire: 6, n: 10, ok: 3 }];
        window._g45LoiExclure(L); window._g45LoiExclure(L); delete FI['9e1'];
        const vn = L.filter(x => x.vo); o.loiVn = (L.length === 3 && vn.length === 1 && vn[0].id === '1' && vn[0].k === 'vn' && vn[0].r === 1 && L[0].nf === 5 && L[1].nf === 5) || JSON.stringify(L); } catch (e) { o.loiVn = 'erreur : ' + e.message; }
      /* 20261118h : 👤 pépite joueur NHL → cote DraftKings de la fiche (230 buteur, 218 pointeur [1, c]) */
      try { const FI = window._g45LoiCote.FI; FI['9j1'] = { h: { id: '5' }, a: { id: '6' }, ml: { h: 2 }, j: { '777': { n: 'Joe Test', o: { '230': [[null, 3.4]], '218': [[1, 1.8], [2, 4]], '219': [[1, 4]], '220': [[8, 2.5], [10, 4]] } } } };
        const c1 = window._g45LoiCote.coteDe({ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jb', d: 1 }), c2 = window._g45LoiCote.coteDe({ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jp', d: 1 }),
          c3 = window._g45LoiCote.coteDe({ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jt', d: 1 }), c4 = window._g45LoiCote.coteDe({ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jd', d: 1 }); const c5 = window._g45LoiCote.coteDe({ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jnREB10', d: 1 });
        const ko16 = [window._g45LoiJoCoteOk({ eid: '9j1', jo: 1, jid: '777', k: 'jnREB10', sp: 'basketball' }), window._g45LoiJoCoteOk({ eid: '9j1', jo: 1, jid: '777', k: 'jp', sp: 'hockey' }), window._g45LoiJoCoteOk({ eid: '9j1', jo: 1, jid: '777', k: 'jt', sp: 'football' }), window._g45LoiJoCoteOk({ eid: '9j1', jo: 1, jid: '777', k: 'jnPTS20', sp: 'basketball' })].join(); const xe = [{ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jnREB10', sp: 'basketball', lg: 'nba', n: 100, ok: 50, d: 1 }, { eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jp', sp: 'hockey', lg: 'nhl', n: 100, ok: 60, d: 1 }]; window._g45LoiExclure(xe);
        try { window._g45LoiNba.poser({ '777': ['Joe Test', '5', 10, { PTS: 300 }] }); } catch (e) {}   /* 20261127w : gros joueur (≥ 20 pts) */
        const xm = [{ eid: '9j1', id: 'j777', jo: 1, jid: '777', tid: '5', k: 'jnREB10', sp: 'basketball', lg: 'nba', n: 100, ok: 50, d: 1, mo: 1, fut: 20000 }]; window._g45LoiExclure(xm);
        const xs = [{ eid: 's1', id: '91', lg: 'uefa.nations', sp: 'soccer', eq: 'Kosovo', k: 'v' }, { eid: 's2', id: '92', lg: 'uefa.nations', sp: 'soccer', eq: 'Germany', k: 'v' }]; window._g45LoiExclure(xs);
        const ecOk = xs[0].nf === 8 && !xs[1].nc /* 20261119g : top 20 FIFA */ && !xm[0].nc /* 20261119e : montante en cours jamais retirée */ && xe[0].nf === 7 /* 20261119f : cote US 4 > 3 → rabotée */ && xe[0].nc === 1 && !xe[1].nc && /Notre cote/.test(window._g45LoiJusteHtml(xe[1])); delete FI['9j1'];
        const cm0 = localStorage.getItem('g45_loi_cmin'); localStorage.setItem('g45_loi_cmin', '5');
        const sj = [window._g45LoiSeuil({ jo: 1, pa: 5, lg: 'nhl' }), window._g45LoiSeuil({ jo: 1, pa: 6, lg: 'nhl' }), window._g45LoiSeuil({ id: '1', pa: 3, lg: 'nhl' })]; localStorage.setItem('g45_loi_cmin', cm0 == null ? '4' : cm0);
        o.loiJo = (c1 && c1.c === 3.4 && c2 && c2.c === 1.8 && c3 === null && c4 && Math.abs(c4.c - 1 / (1 - (1 - 1 / 3.4) * 0.75)) < 1e-9 && c5 && c5.c === 4 && ecOk && ko16 === 'true,true,true,false' && window._g45LoiJoCoteOk({ eid: 'zz', jo: 1 }) && sj.join() === '4,5,5' && window._g45LoiJoOk({ jo: 1 }) && window._g45LoiJoOk({})) || JSON.stringify([c1, c2, c3, c4, c5, sj, xe]); } catch (e) { o.loiJo = 'erreur : ' + e.message; }
      /* 20261117u : 🏳️ abandon d'une série 📉 / 🐚 */
      try { const cf = window.confirm; window.confirm = () => true; const u = { n: 'Ab Test', s: 3, l: 1, lcb: { '|dom': { p: 2, prev: 8, per: 8 } }, lm: { fib: { '|ext': 3 } } }; state.u = (state.u || []).concat([u]);
        const nb = (String(window._g45UlPaliers(u, null)).match(/g45MethAbandon/g) || []).length;
        g45MethAbandon('Ab Test', 'cb', ['|dom']); g45MethAbandon('Ab Test', 'fib', ['|ext']); window.confirm = cf; state.u = state.u.filter(x => x !== u);
        o.methAb = (nb === 2 && !u.lcb['|dom'] && !u.lm.fib['|ext'] && u.abd.length === 2 && u.abd[0].mt === 'cb' && u.abd[0].perdu === 8) || JSON.stringify({ nb, u }); } catch (e) { o.methAb = 'erreur : ' + e.message; }
      /* 20261111c — hockey : total du match prolongation + TAB compris (c.otp), buts d'équipe toujours au temps réglementaire */
      try { const S = window._g45CrS, sc0 = S.ctx; S.ctx = { sp: 'hockey', lg: 'nhl', id: '1' }; const P = window._g45CrPasse, m = ['2026-11-01', 1, 3, 2, 1, 0, 'x'];
        const r = [P({ ou: 'ov', L: 4.5, otp: '1' }, m), P({ ou: 'ov', L: 4.5 }, m), P({ te: 'ov', TL: 2.5, otp: '1' }, m)]; S.ctx = sc0;
        o.crOtp = (r[0] === true && r[1] === false && r[2] === false) || JSON.stringify(r); } catch (e) { o.crOtp = 'erreur : ' + e.message; }
      /* 20261112n — 🔍 critères pré-remplis depuis une carte */
      try { const S = window._g45CrS, sv = { nom: S.nom, ctx: S.ctx, combos: S.combos, a: S.a, lieu: S.lieu };
        window._g45CrPre = { t0: Date.now(), nom: 'Test Pre', t: 'Victoire + Over 4.5', lieu: 'dom' };
        S.nom = ''; window._g45CrHtml('Test Pre', { sp: 'hockey', lg: 'nhl', id: '999' }); const c1 = S.combos[0] || {}, l1 = S.lieu, vide = window._g45CrPre === null;
        window._g45CrPre = { t0: Date.now(), nom: 'Test Pre J', t: 'Pointeur', lieu: 'ext', j: { id: '3899937', n: 'Mitch Marner', jm: 'p', min: 1 } };
        S.nom = ''; window._g45CrHtml('Test Pre J', { sp: 'hockey', lg: 'nhl', id: '998' }); const c2 = S.combos[0] || {};
        Object.assign(S, sv);
        o.crPre = (vide && l1 === 'dom' && !!c1.res && c1.ou === 'ov' && +c1.L === 4.5 && S && c2.jo === '3899937' && c2.jm === 'p' && typeof window.g45SerCrit === 'function') || JSON.stringify({ vide, l1, c1: { res: c1.res, ou: c1.ou, L: c1.L }, c2: { jo: c2.jo, jm: c2.jm } }); } catch (e) { o.crPre = 'erreur : ' + e.message; }
      /* 20261112k — 🧮 Calculatrice dans le menu, Tendances / Calculatrice cachés dans la barre Pari */
      try { const b = document.getElementById('g45-ni-calc'), pm = document.getElementById('g45-pm-calc'), bt = document.querySelector('.psub[data-sub="t-tend"]');
        if (b) b.click(); const tc = document.getElementById('t-calc');
        const pb = tc && tc.querySelector('.psub-bar'); o.niCalc = ((!pb || getComputedStyle(pb).display === 'none') && !!b && !!pm && (!bt || getComputedStyle(bt).display === 'none') && !!tc && tc.offsetParent !== null) || JSON.stringify({ b: !!b, pm: !!pm, bt: bt && getComputedStyle(bt).display, tc: !!tc && tc.offsetParent !== null });
        const dsh = document.querySelector('.ni[onclick*="t-dash"]'); if (dsh) dsh.click(); } catch (e) { o.niCalc = 'erreur : ' + e.message; }
      /* 20261112l — ⚖️ VS dans la Calculatrice */
      try { const b = document.getElementById('g45-ni-calc'); if (b) b.click(); window.swCalc('vs'); const cv = document.getElementById('calc-vs'), t1 = document.getElementById('comp-team1'), sb = document.getElementById('calc-sb');
        o.calcVs = (!!cv && cv.style.display === 'block' && !!t1 && cv.contains(t1) && (!sb || sb.style.display === 'none') && !!document.getElementById('ct-vs')) || JSON.stringify({ cv: cv && cv.style.display, t1: !!t1 && !!cv && cv.contains(t1), sb: sb && sb.style.display });
        if (o.calcVs === true && typeof window.g45VsBascule === 'function') { window.g45VsBascule('jo'); window.g45VsBascule('eq'); const bb = document.getElementById('g45-vs-bascule'); if (!bb || !cv.contains(bb)) o.calcVs = 'bascule absente du panneau VS'; }
        window.swCalc('sb'); o.calcVs = o.calcVs === true && document.getElementById('calc-vs').style.display === 'none' ? true : o.calcVs;
        const dsh = document.querySelector('.ni[onclick*="t-dash"]'); if (dsh) dsh.click(); } catch (e) { o.calcVs = 'erreur : ' + e.message; }
      /* 20261112c — 💶 vraie cote DraftKings d'un pari joueur NHL (archives fiche.j[id].o) */
      try { const S = window._g45CrS, sc0 = S.ctx; S.ctx = { sp: 'hockey', lg: 'nhl', id: '37' }; S.bk = S.bk || {};
        S.bk['tstE1'] = { '3114985': { '218': [[1, 2.35], [2, 8.5]], '219': [[1, 3.05]], '230': [[null, 6]] } };
        const m = ['2026-11-08', 0, 4, 1, 0, 0, 'tstE1'], CM = window._g45CrCoteM, J = { jo: '3114985', jn: 'Ivan Barbashev' };
        const r = [CM(Object.assign({ jm: 'p', jmin: '1' }, J), m), CM(Object.assign({ jm: 'p', jmin: '2' }, J), m), CM(Object.assign({ jm: 'a', jmin: '1' }, J), m), CM(Object.assign({ jm: 'g', jmin: '1' }, J), m), CM(Object.assign({ jm: 'p', jmin: '1', ou: 'ov', L: 5.5 }, J), m), CM(Object.assign({ jm: 'p', jmin: '1' }, J), ['x', 0, 1, 1, 0, 0, 'autre'])];
        delete S.bk['tstE1']; S.ctx = sc0;
        o.crCoteJ = (r[0] === 2.21 && r[1] === 7.99 && r[2] === 2.87 && r[3] === 5.64 && r[4] === null && r[5] === null) || JSON.stringify(r); } catch (e) { o.crCoteJ = 'erreur : ' + e.message; }
      /* 20261111j — carte partagée d'un pari joueur : l'équipe du joueur à la place du joueur */
      try { const h = { id: 'tst-carte-j', n: 'SIMPLE', target: 'Leon Draisaitl vs Philadelphia Flyers', joueur: 'Leon Draisaitl', date: '2026-11-12', sport: '🏒' };
        localStorage.setItem(_G45_META_CLE + h.id, JSON.stringify({ hn: 'Edmonton Oilers', an: 'Philadelphia Flyers' }));
        const N = _g45CarteNoms(h), N2 = _g45CarteNoms({ id: 'tst-carte-k', n: 'SIMPLE', target: 'Oilers vs Flyers', date: '2026-11-12' }); localStorage.removeItem(_G45_META_CLE + h.id);
        const HC = _g45CarteResultatHTML({ id: 'tst-carte-m', n: 'SIMPLE', target: 'Mitch Marner vs Utah Mammoth', joueur: 'Mitchell Marner', type: 'Passe décisive du joueur', m: 7.83, cote: 1.75, isPending: true, date: '2026-11-12', sport: '🏒' }, { club: 'Vegas Golden Knights' });
        const HL = _g45CarteResultatHTML({ id: 'tst-carte-l', n: 'SIMPLE', target: 'Lakers vs Pistons', type: 'Victoire', m: 1, cote: 2, win: true, date: '2026-11-09', sport: '🏀', comp: 'NBA' }, { comp: 'data:image/png;base64,TEST' });
        o.carteJ = (/src="data:image\/png;base64,TEST"/.test(HL) && !/font-size:210px/.test(HL) && /font-size:210px/.test(HC) && /Vegas Golden Knights/.test(HC) && !/>Mitch Marner/.test(HC) && N.titre === 'Edmonton Oilers' && N.adv === 'Philadelphia Flyers' && N2.titre === 'Oilers') || JSON.stringify([N, N2]); } catch (e) { o.carteJ = 'erreur : ' + e.message; }
      /* 20261111h — handicap du book séparé favori / outsider */
      try { const S = window._g45CrS, sc0 = S.ctx; S.ctx = { sp: 'hockey', lg: 'nhl', id: '1' }; const C = window._g45CrCalc;
        const ms = [['2026-11-01', 1, 3, 1, 0, 0, 'a', -1.5], ['2026-11-02', 1, 2, 1, 0, 0, 'b', -1.5], ['2026-11-03', 1, 1, 4, 0, 0, 'c', 1.5], ['2026-11-04', 1, 2, 3, 0, 0, 'd', 1.5]];
        const r = [C({ hb: 'n' }, ms), C({ hb: 'n', hf: 'f' }, ms), C({ hb: 'n', hf: 'o' }, ms)]; S.ctx = sc0;
        o.crHf = (r[0].n === 4 && r[0].ok === 2 && r[1].n === 2 && r[1].ok === 1 && r[2].n === 2 && r[2].ok === 1) || JSON.stringify(r); } catch (e) { o.crHf = 'erreur : ' + e.message; }
      /* 20261218i — double chance + « Entre » */
      try { const S = window._g45CrS, sc0 = S.ctx; S.ctx = null; const C = window._g45CrCalc;
        const ms = [['2026-11-01', 1, 2, 0], ['2026-11-02', 1, 1, 1], ['2026-11-03', 1, 0, 3], ['2026-11-04', 1, 3, 2], ['2026-11-05', 1, 4, 2], ['2026-11-06', 1, 0, 0]];
        const r = [C({ res: 'vn' }, ms).ok, C({ res: 'nd' }, ms).ok, C({ res: 'pn' }, ms).ok, C({ ou: 'en', L: 2.5, LH: 5.5 }, ms).ok, C({ te: 'en', TL: 0.5, TLH: 2.5 }, ms).ok, C({ ad: 'en', AL: 0.5, ALH: 2.5 }, ms).ok]; S.ctx = sc0;
        const sc = (t, n) => window._g45SerCombo(t, null, n || 'Inter Milan');
        const L = [sc('Victoire ou nul'), sc('Inter ou nul'), sc('Lecce ou nul'), sc('Nul ou défaite'), sc('Pas de nul'), sc('Over 2.5 + Under 5.5'), sc('entre 3 et 5 buts'), sc('Buts équipe Over 0.5 et Under 2.5'), sc('Victoire ou nul + Over 1.5'), sc('Over 2.5 et Under 5.5')];
        o.dcEn = (JSON.stringify(r) === JSON.stringify([5, 3, 4, 2, 2, 3]) && L[0] === 'Victoire ou nul' && L[1] === 'Victoire ou nul' && L[2] === 'Nul ou défaite' && L[3] === 'Nul ou défaite' && L[4] === 'Pas de nul' && L[5] === 'Over 2.5 et Under 5.5' && L[6] === 'Over 2.5 et Under 5.5' && L[7] === 'Buts équipe Over 0.5 et Under 2.5' && L[8] === 'Victoire ou nul + Over 1.5' && L[9] === 'Over 2.5 et Under 5.5') || JSON.stringify({ r, L }); } catch (e) { o.dcEn = 'erreur : ' + e.message; }
      /* 20261110g — 🔍 Trouver la meilleure stratégie */
      try {
        const S = window._g45CrS, sv = { nom: S.nom, ctx: S.ctx, combos: S.combos, a: S.a, lieu: S.lieu, best: S.best };
        const sc = [[3, 1], [2, 1], [1, 2], [4, 2], [3, 0], [2, 1], [1, 1], [0, 2], [5, 1], [2, 3], [3, 2], [1, 0], [2, 2], [4, 1], [0, 1], [3, 3], [2, 0], [1, 3], [4, 3], [2, 1], [3, 1], [1, 2]];
        const D = { t: Date.now(), lg: 'nhl', saisons: [{ an: 2027, ms: sc.concat(sc).map((r, i) => ['2026-' + ('0' + (1 + Math.floor(i / 28))).slice(-2) + '-' + ('0' + (1 + i % 28)).slice(-2), i % 2 ? 0 : 1, r[0], r[1], 0, 0, 'b' + i]) }] };
        S.nom = 'Test Best'; S.ctx = { sp: 'hockey', lg: 'nhl', id: '1' }; S.combos = [{ res: 'vqr' }]; S.a = 0; S.lieu = 'tout'; S.data['Test Best'] = D; S.best = { on: 1, nom: 'Test Best', lieu: 'tout', cm: 1.5, tri: 'pire', R: null };
        const R = window._g45CrBest(D), H = _g45CrHtml('Test Best', S.ctx);
        const okR = R.length > 0 && R.every((x) => x.cj >= 1.5 && x.n >= 15) && R.every((x, i) => !i || R[i - 1].pire <= x.pire) && /Chercher \(\d+ paris testés\)/.test(H);
        S.best.pm = 55; const Rp = window._g45CrBest(D); S.best.pm = 0; window.__pmDbg = { n0: R.length, n: Rp.length, ok: Rp.every((x) => 100 / x.cj >= 55 - 1e-9 && x.cj >= 1.5) && Rp.length <= R.length, h: /% de réussite mini/.test(H) };   /* 20261218h */
        S.best.lieu = 'dom'; const zz = document.createElement('div'); zz.innerHTML = H; document.body.appendChild(zz); window.g45CrBest('go'); const Rd = S.best.R || []; window.g45CrBest('use', 0); const lieuUse = S.lieu; const H2 = (document.querySelector('[id="g45cr"]') || {}).innerHTML || ''; zz.remove();
        window.__lieuDbg = { lieuUse, n: Rd.length, h: /Ton combiné : <\/span><b>🏠/.test(H2) };
        delete S.data['Test Best']; Object.assign(S, sv);
        o.crBest = (okR && window.__lieuDbg.lieuUse === 'dom' && window.__lieuDbg.h) || JSON.stringify({ dbg: window.__lieuDbg }) + JSON.stringify({ n: R.length, R: R.slice(0, 3).map((x) => [x.lib, x.pire, x.cj, x.n]), h: /Trouver la meilleure/.test(H) });
      } catch (e) { o.crBest = 'erreur : ' + e.message; }
      o.pmDbg = window.__pmDbg || null;
      /* 20261028e — 📌 Garder sur la carte */
      try {
        const H = _g45UlPsHtml({ ps: { sig: 'dom|Passeur', lib: 'Jack Eichel passeur', k: 'dom', ans: ['2026-27', '2025-26', '2024-25', '2023-24'], p: [2, 3, 4, 3], tot: 4, at: Date.now() } });
        const S = window._g45CrS, sv = { ctx: S.ctx, lieu: S.lieu };
        S.ctx = { sp: 'hockey', lg: 'nhl', id: '1' }; S.lieu = 'tout';
        const D = { lg: 'nhl', saisons: [{ an: 2027, ms: [['2026-10-01', 1, 3, 1, 0, 0, 'a'], ['2026-10-03', 1, 1, 2, 0, 0, 'b']] }, { an: 2026, ms: [['2026-03-01', 1, 1, 2, 0, 0, 'c'], ['2026-03-03', 1, 1, 3, 0, 0, 'd'], ['2026-03-05', 1, 2, 1, 0, 0, 'e']] }] };
        const G = _g45CrGarderCalc({ res: 'vqr', ou: '', L: 5.5 }, D); Object.assign(S, sv);
        o.garde = (/🏠 Jack Eichel passeur/.test(H) && /5 paliers/.test(H) && /2026-27 → 2023-24/.test(H) && G.p.join() === '1,2' && G.ans.length === 2) || JSON.stringify({ G, H: H.slice(0, 200) });
      } catch (e) { o.garde = 'erreur : ' + e.message; }
      /* 20261028h — 🔄 Calculer mes séries (Outils → Équipes) */
      try {
        const f0 = window.fetch, cx0 = window._g45CompoCtx;
        window._g45CompoCtx = async () => ({ sp: 'hockey', lg: 'nhl', ref: 'T99', via: 'perso' });
        const ev = (d, h, a) => ({ date: d + 'T00:00Z', seasonType: { type: 2 }, competitions: [{ status: { type: { completed: true, detail: 'Final' } }, competitors: [{ homeAway: 'home', team: { id: 'T99' }, score: { value: h } }, { homeAway: 'away', team: { id: '5' }, score: { value: a } }] }] });
        window.fetch = async (u) => /teams\/T99\/schedule/.test(String(u)) ? { ok: true, json: async () => ({ events: [ev('2026-10-01', 3, 1), ev('2026-10-03', 1, 2), ev('2026-10-05', 2, 3), ev('2026-10-07', 4, 2)] }) } : f0(u);
        const u = { n: 'Test Avs', sport: '🏒', note: '🌍 vainqueur + under 5.5 🏠 victoire ✈️ buteur Eichel' };
        const P = _g45SerParis(u).map(x => x.k).join();
        await _g45SerEquipe(u);
        window.fetch = f0; window._g45CompoCtx = cx0;
        Object.keys(localStorage).filter(k => /T99/.test(k)).forEach(k => localStorage.removeItem(k));
        const L = u.psL || {}, H = _g45UlPsLHtml(u), bar = !!document.getElementById('g45-ser-bar');
        o.serie = (P === 'glob,dom,ext' && L.glob && L.glob.p.join() === '3,3,3,3' && L.glob.tot === 3 && L.dom.p.join() === '2,2,2,2' && /club NHL introuvable/.test(L.ext.err)
          && /🏠 pire série/.test(H) && /g45SerUne\('Test Avs'/.test(H) && typeof g45SerUne === 'function' && /4 paliers/.test(H) && /3 paliers/.test(H) && bar && _g45SerCombo('victoire ou nul') === 'Victoire ou nul' && _g45SerCombo('buteur') === null && /Vainqueur.*équipe Over 2\.5/.test(_g45SerCombo('vainqueur + buts de Dallas plus de 2,5', { sp: 'hockey', lg: 'nhl', id: '1' }, 'Dallas Stars'))
          && /adversaire Under 3\.5/.test(_g45SerCombo('buts de Chicago moins de 3,5', { sp: 'hockey', lg: 'nhl', id: '1' }, 'Dallas Stars'))) || JSON.stringify({ P, L, bar, H: H.replace(/<[^>]+>/g, ' '), d: _g45SerCombo('vainqueur + buts de Dallas plus de 2,5', { sp: 'hockey', lg: 'nhl', id: '1' }, 'Dallas Stars') });
      } catch (e) { o.serie = 'erreur : ' + e.message; }
      /* 20261201b — 🏆 meilleure série + 📍 en ce moment sur la carte */
      try {
        const H2 = _g45UlPsLHtml({ n: 'Test Sq', sport: '🏒', psL: { dom: { t: 'victoire', p: [2, 3], tot: 3, sq: '1111001110100', at: Date.now() } } }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        o.serSq = (/meilleure série : 4 ✅ d'affilée/.test(H2) && /en ce moment : 2 ❌ d'affilée/.test(H2)) || H2.slice(0, 300);
      } catch (e) { o.serSq = 'erreur : ' + e.message; }
      /* 20261028k — 🔄 Calculer mes séries : joueurs (NHL + foot) */
      try {
        const lg1 = _g45SerLegsJ('Passeur'), lg2 = _g45SerLegsJ('Victoire Edmonton + Nugent-Hopkins 1 point ou plus'), lg3 = _g45SerLegsJ('Victoire + Over 2.5 + buteur'), lg4 = _g45SerLegsJ('2 tirs cadrés');
        const log = [{ gameDate: '2026-10-10', goals: 0, assists: 1, h: 1 }, { gameDate: '2026-10-12', goals: 0, assists: 0, h: 1 }, { gameDate: '2026-10-14', goals: 1, assists: 0, h: 0 },
          { gameDate: '2026-10-16', goals: 0, assists: 0, h: 1 }, { gameDate: '2025-03-01', goals: 0, assists: 0, h: 1 }, { gameDate: '2025-03-03', goals: 0, assists: 2, h: 0 }];
        const A = _g45SerStatJ(lg1, log, [], 'glob', true, false), Dm = _g45SerStatJ(lg1, log, [], 'dom', true, false);
        const ms = [['2026-10-11', 1, 4, 2, 0], ['2026-10-12', 1, 3, 1, 0], ['2026-10-14', 0, 2, 3, 0], ['2026-10-16', 1, 3, 2, 1]];
        const V = _g45SerStatJ(lg2, log, ms, 'glob', true, false);
        const u0 = state.u, f0 = window.fetch; const uJ = { n: 'Jack Eichel', type: 'joueur', sport: '🏒', note: 'Vegas Golden Knights · 🏠 Passeur ✈️ Buteur' };
        localStorage.removeItem('g45ser_ro_VGK');
        window.fetch = async (u) => { const x = decodeURIComponent(String(u)); if (/roster\/VGK/.test(x)) return { ok: true, json: async () => ({ forwards: [{ id: 8478403, firstName: { default: 'Jack' }, lastName: { default: 'Eichel' } }] }) };
          if (/player\/8478403\/game-log\/20262027/.test(x)) return { ok: true, json: async () => ({ gameLog: [{ gameDate: '2026-10-12', goals: 1, assists: 0, points: 1, homeRoadFlag: 'R' }, { gameDate: '2026-10-10', goals: 0, assists: 1, points: 1, homeRoadFlag: 'H' }] }) };
          return { ok: false, json: async () => ({}) }; };
        Object.keys(localStorage).filter(k => /8478403/.test(k)).forEach(k => localStorage.removeItem(k));
        await _g45SerJoueur(uJ); window.fetch = f0; state.u = u0;
        Object.keys(localStorage).filter(k => /8478403|g45ser_ro_VGK/.test(k)).forEach(k => localStorage.removeItem(k));
        const J = uJ.psL || {};
        o.serJ = (lg1.pj === 'a' && lg2.res === 'vic' && lg2.pj === 'p' && lg3.ou === 'ov' && lg3.pj === 'g' && lg4 === null
          && A.p.join() === '3,1' && A.tot === 3 && A.ans.join() === '2026-27,2024-25' && Dm.p.join() === '2,1' && V.p.join() === '3' && V.ans.length === 1 && /Victoire \(temps régl\.\) \+ 1 point/.test(V.lib)
          && J.dom && J.dom.p.join() === '0' && J.ext && J.ext.p.join() === '0' && J.dom.lib === 'Passeur') || JSON.stringify({ lg1, lg2, A, Dm, V, J });
      } catch (e) { o.serJ = 'erreur : ' + e.message; }
      /* 20261028m — joueur nommé dans un pari d'équipe (« Victoire + Over 2.5 + Harry Kane buteur ») */
      try {
        const n1 = _g45SerNomJ('Victoire + Over 2.5 + Harry Kane buteur'), n2 = _g45SerNomJ('Victoire Edmonton + Nugent-Hopkins 1 point ou plus');
        const f0 = window.fetch, cx0 = window._g45CompoCtx;
        window._g45CompoCtx = async () => ({ sp: 'hockey', lg: 'nhl', ref: 'T98', via: 'perso' });
        const ev = (d, h, a2) => ({ date: d + 'T00:00Z', seasonType: { type: 2 }, competitions: [{ status: { type: { completed: true, detail: 'Final' } }, competitors: [{ homeAway: 'home', team: { id: 'T98' }, score: { value: h } }, { homeAway: 'away', team: { id: '5' }, score: { value: a2 } }] }] });
        localStorage.removeItem('g45ser_ro_VGK');
        window.fetch = async (u) => { const x = decodeURIComponent(String(u));
          if (/teams\/T98\/schedule/.test(x)) return { ok: true, json: async () => ({ events: /season=2027/.test(x) ? [ev('2026-10-02', 3, 1), ev('2026-10-04', 4, 2), ev('2026-10-06', 1, 2)] : [] }) };
          if (/roster\/VGK/.test(x)) return { ok: true, json: async () => ({ forwards: [{ id: 8478403, firstName: { default: 'Jack' }, lastName: { default: 'Eichel' } }] }) };
          if (/player\/8478403\/game-log\/20262027/.test(x)) return { ok: true, json: async () => ({ gameLog: [{ gameDate: '2026-10-06', goals: 1, assists: 0, points: 1, homeRoadFlag: 'H' }, { gameDate: '2026-10-04', goals: 0, assists: 0, points: 0, homeRoadFlag: 'H' }, { gameDate: '2026-10-02', goals: 1, assists: 0, points: 1, homeRoadFlag: 'H' }] }) };
          return { ok: false, json: async () => ({}) }; };
        const u = { n: 'Vegas Golden Knights', sport: '🏒', note: '🏠 Vainqueur + Jack Eichel buteur' };
        Object.keys(_g45RegLogs).filter(k => /8478403/.test(k)).forEach(k => delete _g45RegLogs[k]);
        await _g45SerEquipe(u);
        window.fetch = f0; window._g45CompoCtx = cx0;
        Object.keys(localStorage).filter(k => /T98|8478403|g45ser_ro_VGK/.test(k)).forEach(k => localStorage.removeItem(k));
        const R = (u.psL || {}).dom || {};
        o.serJE = (n1 === 'Harry Kane' && n2 === 'Nugent-Hopkins' && R.p && R.p.join() === '2' && /Jack Eichel Buteur/.test(R.lib)) || JSON.stringify({ n1, n2, R });
      } catch (e) { o.serJE = 'erreur : ' + e.message; }
      /* 20261028o — 🔄 Calculer sur une carte avec pari mais jamais calculée */
      try {
        const u0 = state.u; state.u = [{ n: 'Test Yamal', type: 'joueur', sport: '⚽', note: 'Barcelona 🏠 Passeur', s: 4, l: 1 }, { n: 'Test Vide', sport: '⚽', note: 'Barcelona', s: 1, l: 1 }];
        render(); await new Promise(r => setTimeout(r, 50)); if (window._g45UlistHabiller) _g45UlistHabiller();
        const H = (document.getElementById('ulist') || {}).innerHTML || '';
        state.u = u0; render();
        o.serUne = (/g45SerUne\('Test Yamal'/.test(H) && !/g45SerUne\('Test Vide'/.test(H)) || (Z => Z.slice(Math.max(0, Z.indexOf('Test Yamal') - 200), Z.indexOf('Test Yamal') + 900))(H.replace(/style="[^"]*"/g, ''));
      } catch (e) { o.serUne = 'erreur : ' + e.message; }
      /* 20261028p — 🏁 Cockpit BET45 (Tendances) : cartes du mur qui jouent aujourd'hui / cette nuit */
      try {
        const u0 = state.u, v0 = localStorage.getItem('g45tr_vue'), a0 = localStorage.getItem('g45ck_ag'), at = Date.now(), d = new Date();
        state.u = [{ n: 'Test Stars', sport: '🏒', s: 5, l: 1, lc: { 'nhl|dom': 2 }, note: '🏠 vainqueur + buts de Dallas plus de 2,5', psL: { dom: { t: 'vainqueur + buts de Dallas plus de 2,5', p: [2, 1, 2, 1], tot: 2, at } } },
          { n: 'Test Loin', sport: '⚽', s: 4, l: 1, note: '✈️ Victoire' }];
        window._g45CkAg = { j: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), L: [{ t: at + 3600e3, n: 'Test Stars', d: 1, adv: 'Canadiens', sp: 'hockey' }, { t: at + 3 * 86400e3, n: 'Test Loin', d: 0, adv: 'X', sp: 'soccer' }] };
        state.ckOn = false; g45TrVue('ck'); await new Promise(r => setTimeout(r, 100));   /* 20261104l : vitrine de Tendances = Cockpit coupé */
        const H = (document.getElementById('t-tend') || {}).innerHTML || '', nav = /🏁 Cockpit (BET45|d'Antoine)/.test(H); state.ckOn = true;
        state.u = u0; window._g45CkAg = null; if (a0 == null) localStorage.removeItem('g45ck_ag'); else localStorage.setItem('g45ck_ag', a0);
        if (v0 == null) localStorage.removeItem('g45tr_vue'); else localStorage.setItem('g45tr_vue', v0);
        const T = H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
        o.ck = (nav && /tes cartes qui jouent/.test(T) && /Test Stars 🏠 vs Canadiens/.test(T) && /Palier 2 · mise/.test(T) && /pire série 2 · 1 · 2 · 1 → 3 paliers ✅ · [\d,]+ €/.test(T) && window._g45PalCarte(2, { s: 5 }).mise === STRATS['5'][2] && window._g45PalCarte(9, { s: 5 }).ico === '❌' && /📌 🏠 vainqueur/.test(T) && !/Test Loin/.test(T)) || T.slice(0, 600);
      } catch (e) { o.ck = 'erreur : ' + e.message; }
      /* 20261029b — 🏁 Cockpit BET45 : 📅 Calendrier et 📈 Graphique (paris Cockpit isS déjà enregistrés) */
      try {
        const a0 = state.a, h0 = state.h, s0 = localStorage.getItem('g45ck_sous'), d = new Date(), j = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        state.a = [{ id: '1', isS: true, win: true, n: 'Test Bayern', domicile: 'dom', l: 2, m: 10, cote: 2.15, date: j, target: 'Leverkusen', type: 'Victoire + Over 2.5' },
          { id: '2', isS: true, win: false, n: 'Test Eichel', domicile: 'ext', l: 1, m: 3, cote: 2.1, date: j },
          { id: '3', isS: false, win: true, n: 'SIMPLE', m: 50, cote: 3, date: j }];
        state.h = [{ id: '4', isS: true, n: 'Test Dallas', domicile: 'dom', l: 1, m: 5, cote: 1.9, date: j }];
        const P = _g45CkParis();
        window.g45CkOuvrir(null, 'cb'); g45CkSous('c'); g45CkJour(j);   /* 20261104k : Cockpit BET45 dans le monde du Cockpit */
        const C = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s+/g, ' ');
        g45CkSous('g');
        const uS = state.u; state.u = [{ n: 'Test Bayern', sport: '⚽', s: 5, l: 1 }]; g45CkSous('g');
        const Gc = (document.getElementById('g45ck') || {}).innerHTML || '';
        const clic = /g45CkFiche\(0\)/.test(Gc) && _g45TypeSansEquipe('Victoire Colorado Avalanche', 'Colorado Avalanche') === 'Victoire';
        state.u = uS; g45CkSous('g');
        const G = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s+/g, ' ');
        const u0 = state.u, dm = new Date(Date.now() + 864e5), jm = dm.getFullYear() + '-' + ('0' + (dm.getMonth() + 1)).slice(-2) + '-' + ('0' + dm.getDate()).slice(-2);
        state.u = [{ n: 'Test Bayern', sport: '⚽', s: 5, l: 1, note: '🏠 Victoire + Over 2.5' }];
        window._g45CkAg = { j: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), L: [{ t: dm.getTime(), n: 'Test Bayern', d: 1, adv: 'Leverkusen', sp: 'soccer' }] };
        g45CkSous('c'); g45CkJour(jm); if (dm.getMonth() !== d.getMonth()) g45CkMois(1), g45CkJour(jm);
        const F = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, '');
        state.u = u0; window._g45CkAg = null; g45CkJour(jm); if (dm.getMonth() !== d.getMonth()) g45CkMois(-1);
        /* 20261119q : 🎫 panneau « Ton pari » (PC) — moteur + lecture du formulaire */
        /* 20261121q / 20261122a : 🏁 duos (NHL buteur, NBA points) */
        try { const F = window._g45DuosF, v = (n, ok) => [n, ok, 20, 15, 3, n / 2, ok / 2, 2, n / 2, ok / 2, 3, 0];
          F.nhl = { v: 2, s: ['2025-26', '2026-27'], K: ['g1', 'p2'], L: [['Joel Eriksson Ek', '1', 'Kirill Kaprizov', '2', 'Wild', '30', { g1: v(96, 68), p2: v(96, 30) }], ['Mark Scheifele', '3', 'Kyle Connor', '4', 'Jets', '28', { g1: v(108, 70), p2: v(108, 60) }]] };
          F.nba = { v: 2, s: ['2025-26', '2026-27'], K: ['m24.5', 's44.5'], L: [['Luka Doncic', '5', 'Austin Reaves', '6', 'Lakers', '13', { 'm24.5': v(54, 48), 's44.5': v(54, 40) }]] };
          const H = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }) || ''), Hp = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }, { jm: 'p', jmin: '2' }) || ''), H2 = String(window._g45DuosHtml({ sp: 'basketball', lg: 'nba' }) || '');
          F.nba.K.push('reb:6.5', 'reb:8.5'); F.nba.L[0][6]['reb:6.5'] = v(54, 44); F.nba.L[0][6]['reb:8.5'] = v(54, 30);
          const Hr = String(window._g45DuosHtml({ sp: 'basketball', lg: 'nba' }, { jm: 'reb', jmin: '8.5' }) || '');
          F.nfl = { v: 2, s: ['2025-26', '2026-27'], K: ['td:1', 'td:2'], L: [['Jameson Williams', '7', 'Jahmyr Gibbs', '8', 'Lions', '8', { 'td:1': v(26, 24) }]] };
          F.mlb = { v: 2, s: ['2025', '2026'], K: ['hr:1', 'r:1'], L: [['Aaron Judge', '9', 'Ben Rice', '10', 'Yankees', '10', { 'hr:1': v(200, 86) }]] };
          F['foot-eng.1'] = { v: 2, s: ['2025-26', '2026-27'], K: ['g1', 'a1', 'p1'], L: [['Bruno Fernandes', '11', 'Kobbie Mainoo', '12', 'Man Utd', '360', { a1: v(22, 14), g1: v(22, 10) }]] };
          const S0 = window._g45DuosHtml; const Hn = String(S0({ sp: 'football', lg: 'nfl' }, { jm: 'td', jmin: '1' }) || ''), Hm = String(S0({ sp: 'baseball', lg: 'mlb' }, { jm: 'hr', jmin: '1' }) || ''), Hf = String(S0({ sp: 'soccer', lg: 'eng.1' }, { jm: 'pas', jmin: '1' }) || '');
          /* 20261123d : 🔎 Voir ses critères d'un duo (autre équipe → Jets ; ↩️ retour ; même équipe → Wild) */
          { const S = window._g45CrS, sv = { nom: S.nom, ctx: S.ctx, lgF: S.lgForce, a: S.a, combos: S.combos, ret: S.duoRet };
            S.nom = 'Wild'; S.ctx = { sp: 'hockey', lg: 'nhl', id: '30' }; S.a = 0; S.combos = [{ jo: 'x', jn: 'X', jm: 'g', jmin: 1, res: '' }]; delete S.duoRet;
            window.g45DuoCr('nhl', 1); const c1 = S.combos[0], o1 = S.nom === 'Jets' && S.ctx.id === '28' && c1.jo === '3' && c1.jo2 === '4' && c1.jx === 'un' && c1.jm === 'g' && S.duoRet && S.duoRet.nom === 'Wild';
            window.g45DuoRet(); const o2r = S.nom === 'Wild' && S.ctx.id === '30' && S.combos[0].jo === 'x' && !S.duoRet;
            window.g45DuoCr('nhl', 0); const o3 = S.nom === 'Wild' && S.combos[0].jo === '1' && S.combos[0].jo2 === '2';
            const Hc = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }, { jm: 'g', jmin: 1 }) || '');
            S.duoC = '1.5'; const Hf15 = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }, { jm: 'g', jmin: 1 }) || ''); S.duoC = '1.2'; const Hf12 = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }, { jm: 'g', jmin: 1 }) || ''); S.duoC = 'tout';
            S.duoE = 'eq'; S.nom = 'Wild'; S.ctx = { sp: 'hockey', lg: 'nhl', id: '30' }; const He = String(window._g45DuosHtml({ sp: 'hockey', lg: 'nhl' }, { jm: 'g', jmin: 1 }) || ''); S.duoE = 'tout';
            const oE = /Ek ou Kaprizov/.test(He) && !/Scheifele ou Connor/.test(He) && /Seulement Wild/.test(He);
            const roS = S.ro, ctxS = S.ctx; S.ro = { ZZ: { l: [{ id: '1', nom: 'A Un' }, { id: '2', nom: 'B Deux' }, { id: '3', nom: 'C Trois' }] } }; S.nom = 'ZZ'; S.ctx = null;
            const BT = window._g45BestTous();
            S.ro = { ZZ: { l: [{ id: '1', nom: 'A Un' }, { id: '2', nom: 'Matt Duchene' }, { id: '3', nom: 'C Trois' }], cur: { '1': 1, '3': 1 } } };
            const BTc = window._g45BestTous(); S.ro = roS; S.ctx = ctxS; S.nom = 'Wild';
            var o1x = '';
            const oCur = BTc.length > 0 && !BTc.some(function (c) { return c.jo === '2' || c.jo2 === '2'; });
            const ctx2 = S.ctx; S.ctx = { sp: 'hockey', lg: 'nhl', id: '30' }; const BM = window._g45BestCands({ jo: '1', jn: 'A Un', jo2: '2', jn2: 'B Deux', jx: 'un' }); S.ctx = ctx2;   /* 20261127f */
            /* 20261215j : NBA = lignes du book seulement (8 marchés × plus / moins × seul / + victoire), aucun seuil fixe ni duo */
            { const ctx3 = S.ctx; S.ctx = { sp: 'basketball', lg: 'nba', id: '24' }; const BN = window._g45BestCands({ jo: '9', jn: 'V W' }), BD = window._g45BestCands({ jo: '9', jn: 'V W', jo2: '8', jn2: 'X Y', jx: 'un' }); S.ctx = ctx3;
              if (!(BN.length === 32 && BN.every(function (c) { return c.jbk === '1' && /^(ov|un)$/.test(c.jsens); }) && BD.length === 0)) o1x = 'nbaBk ' + BN.length + ' ' + BD.length; }
            if (!(BM.length > 0 && BM.every(function (c) { return c.jm === 'g' && +c.jmin === 1; }))) o1x = 'mesDuos ' + BM.length + ' ' + JSON.stringify(BM.filter(function (c) { return c.jm !== 'g'; }).slice(0, 2));
            const oT = BT.length === 16 && BT.filter(function (c) { return c.jo2 && !c.jo3 && c.jx === 'un'; }).length === 3 && BT.filter(function (c) { return c.jo3 && c.jx === 'un' && c.jm === '' && +c.jmin === 1; }).length === 1 &&   /* 20261125e : + 1 trio buteur */ BT.some(function (c) { return c.jo === '1' && c.jo2 === '3' && c.jm === '' && +c.jmin === 1; }) && !BT.some(function (c) { return c.jo2 && c.jm === 'pas'; }) && BT.some(function (c) { return !c.jo2 && c.jm === 'pas'; });
            const oC = oE && oT && /Ek ou Kaprizov/.test(Hf15) && !/Scheifele ou Connor/.test(Hf15) && !/Ek ou Kaprizov/.test(Hf12) && /Aucun duo avec une cote mini à 1,2/.test(Hf12) && /Cote mini jusqu/.test(Hf15);
            o.duoCr = (typeof o1x === 'undefined' || o1x === '') && (o1 && o2r && o3 && oC && oCur && /g45DuoCr\('nhl',1\)/.test(H) && !/g45DuoCr\('nhl',0\)/.test(Hc) && /g45DuoCr\('nhl',1\)/.test(Hc)) || JSON.stringify({ o1, o2r, o3, oC, oE, oT, oCur, nBT: BT.length, nom: S.nom });
            S.nom = sv.nom; S.ctx = sv.ctx; S.lgForce = sv.lgF; S.a = sv.a; S.combos = sv.combos; if (sv.ret) S.duoRet = sv.ret; else delete S.duoRet; }
          delete F.nhl; delete F.nba; delete F.nfl; delete F.mlb; delete F['foot-eng.1'];
          const o2 = /rebonds » : au moins un des deux plus de 8,5/.test(Hr) && /touchdown » 1 ou \+/.test(Hn) && /Williams ou Gibbs/.test(Hn) && /home run/.test(Hm) && /Judge ou Rice/.test(Hm) && /buteur/.test(Hf) && !/passeur/.test(Hf) && /Fernandes ou Mainoo/.test(Hf);
          if (!o2) o.duos2 = Hr.slice(0, 300) + ' | ' + Hn.slice(0, 200) + ' | ' + Hm.slice(0, 200) + ' | ' + Hf.slice(0, 200);
          o.duos = !o.duos2 && (/Ek ou Kaprizov/.test(H) && /Scheifele ou Connor/.test(H) && /cote mini/.test(H) && /g45DuoMur\('nhl',0\)/.test(H) && /Doncic ou Reaves/.test(H2) && /Total des 2 plus de/.test(H2) && /buteur/.test(Hp) && !/pointeur/.test(Hp)) || (o.duos2 || (H.slice(0, 150) + ' | ' + H2.slice(0, 150)));
        } catch (e) { o.duos = 'erreur : ' + e.message; }
        /* 20261121e : ➡️ 📉 passer une série 🚀 en Cotes basses */
        try { const su0 = state.u, cf0 = window.confirm; window.confirm = () => true;
          const uV = { n: 'Test VersCb', lc: { '|dom': 2, '|ext': 3 }, mode: { dom: 'cb' }, s: 5 }; state.u = [uV];
          const H = String(window._g45UlPaliers(uV, []) || ''); const bt = (H.match(/g45VersCb/g) || []).length;
          window.g45VersCb('Test VersCb', '|dom'); const st = (uV.lcb || {})['|dom'] || {};
          let etq = false; try { const li = document.getElementById('c-lieu'); const lv = li && li.value; if (li) li.value = 'dom'; render(); window.g45EngMeth('cb'); const op = [...document.getElementById('c-unit').options].find(o => o.value === 'Test VersCb'); etq = !!op && /📉 C2/.test(op.textContent); window.g45EngMeth('mont'); const op2 = [...document.getElementById('c-unit').options].find(o => o.value === 'Test VersCb'); etq = etq && /\(P1\)/.test(op2.textContent) || (op ? op.textContent + ' / ' + (op2 && op2.textContent) : 'pas d option'); if (li) li.value = lv; } catch (e) { etq = e.message; }
          let cb24 = false; try { const d9 = new Date(Date.now() + 3 * 3600e3); window._g45CkAg = { L: [{ t: d9.getTime(), n: 'Test VersCb', d: 1, adv: 'Fulham', sp: 'soccer' }] }; window.g45CkOnglet('tdb'); const T = (document.getElementById('t-cockpit') || {}).innerText || ''; cb24 = /📉 C2 sur 5/.test(T); window._g45CkAg = null; } catch (e) { cb24 = e.message; }
          window.confirm = cf0; state.u = su0;
          o.versCb = etq !== true ? 'liste Engager : ' + etq : cb24 !== true ? 'Prochaines 24 h : ' + cb24 : (bt === 1 && uV.lc['|dom'] === 1 && uV.lc['|ext'] === 3 && st.p === 2 && st.per > 0 && st.prev === st.per) || JSON.stringify({ bt, lc: uV.lc, st, g: window._g45Grille(uV, '|dom') });
        } catch (e) { o.versCb = 'erreur : ' + e.message; }
        /* 20261121b : ➕ paris perdus de la série (Prochaines 24 h / Mes séries) */
        try { const sa0 = state.a; const uT = { n: 'Test Pertes', lc: { '|dom': 3 } };
          state.a = [{ id: '5', n: 'Test Pertes', isS: true, win: false, domicile: 'dom', m: 10, cote: 1.8, date: '2026-11-18', target: 'Chelsea' },
                     { id: '4', n: 'Test Pertes', isS: true, win: false, domicile: 'ext', m: 7, cote: 2 },
                     { id: '3', n: 'Test Pertes', isS: true, win: false, domicile: 'dom', m: 5, cote: 1.7, date: '2026-11-15' },
                     { id: '2', n: 'Test Pertes', isS: true, win: false, domicile: 'dom', m: 5, cote: 1.7 },
                     { id: '1', n: 'Test Pertes', isS: true, win: true, domicile: 'dom', m: 5, cote: 1.7 }];
          const P3 = window._g45CkPertes(uT, '|dom', 3), P9 = window._g45CkPertes(uT, '|dom', 9); state.a = sa0;
          o.ckPer = (P3.length === 2 && P3[0].id === '5' && P3[1].id === '3' && P9.length === 3 && P9[2].id === '2' && typeof window.g45CkPlus === 'function') || JSON.stringify([P3.map(x => x.id), P9.map(x => x.id)]);
        } catch (e) { o.ckPer = 'erreur : ' + e.message; }
        try { o.sbl = typeof window._g45FicheSembl === 'function' && typeof window._g45CeCharger === 'function' && !!window._g45TkAbs; } catch (e) { o.sbl = 'erreur : ' + e.message; }
        try { o.usj = typeof window.g45UsJoueurPanel === 'function' && typeof window._g45ButJoueurFoot === 'function' && !!window.g45MurJoueurPanel._g45l; } catch (e) { o.usj = 'erreur : ' + e.message; }
        try { const L = window._g45TkPc && window._g45TkPc.lire(); o.tkpc = (typeof window._g45FichePari === 'function' && !!L && 'lab' in L && 'cote' in L) || JSON.stringify(L); } catch (e) { o.tkpc = 'erreur : ' + e.message; }
        o.ckFut = (/📅1/.test(F) && /📅Prévu/.test(F) && /TestBayern🏠vsLeverkusen/.test(F) && /📌🏠Victoire\+Over2\.5/.test(F)) || F.slice(-400);
        g45CkJour(j); window.g45CkOnglet('tdb'); state.a = a0; state.h = h0; if (s0 == null) localStorage.removeItem('g45ck_sous'); else localStorage.setItem('g45ck_sous', s0); localStorage.removeItem('g45tr_vue');
        const c2 = C.replace(/\s/g, ''), g2 = G.replace(/\s/g, '');
        const Bd = (n, dom, jj, r, id) => ({ j: jj, r, g: 0, b: { n, domicile: dom, id: String(id) } });
        const Dp = _g45CkDepart([Bd('R', 'ext', '2026-10-20', true, 1), Bd('R', 'ext', '2026-10-25', false, 2), Bd('R', 'ext', '2026-11-02', true, 3), Bd('F1', '', '2026-09-13', true, 4)], '2026-11-10').map(x => x.b.id).join();
        o.ckCal = (Dp === '2,3' && P.length === 3 && /📅Calendrier/.test(c2) && /\+8,5/.test(c2) && /✅TestBayern🏠vsLeverkusen·Victoire\+Over2\.5·palier2/.test(c2) && /❌TestEichel✈️/.test(c2) && /⏳TestDallas/.test(c2) && /\+8,50€/.test(c2) && !/SIMPLE/.test(c2)
          && /Bénéfice\+8,50€/.test(g2) && /50%·1\/2/.test(g2) && /P2\(TestBayern🏠\)/.test(g2) && /TestBayern🏠1\/1100%\+11,50€1\/1100%·\+11,50€/.test(g2) && clic) || JSON.stringify({ n: P.length, C: C.slice(0, 500), G: G.slice(0, 400) });
      } catch (e) { o.ckCal = 'erreur : ' + e.message; }
      /* 20261029g — Cockpit BET45 publié (gones) et lu par tout le monde (bet45) */
      try {
        const S = window._g45CrS, at = Date.now(), d = new Date(), j = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
        const u0 = state.u, a0 = state.a, h0 = state.h, s0 = localStorage.getItem('g45ck_sous');
        state.u = [{ n: 'Test Stars', sport: '🏒', s: 5, l: 1, lc: { 'nhl|dom': 2 }, note: '🏠 vainqueur', np: 'secret perso', psL: { dom: { t: 'vainqueur', p: [2, 1], tot: 2, at } } }];
        state.a = [{ id: '1', isS: true, win: true, n: 'Test Stars', domicile: 'dom', l: 2, m: 10, cote: 2, date: j, type: 'Vainqueur', target: 'Canadiens' }]; state.h = [];
        window._g45CkAg = { j: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), L: [{ t: at + 3600e3, n: 'Test Stars', d: 1, adv: 'Canadiens', sp: 'hockey' }] };
        const D = JSON.parse(JSON.stringify(_g45CkPubData()));
        state.u = []; state.a = []; window._g45CkAg = null;
        Object.keys(D.u).forEach(n => D.u[n]._pub = 1); D.maj = new Date().toISOString();
        window._g45CkForceDist = true; S.ck.D = D; S.ck.Dt = Date.now();
        state.ckOn = false; g45TrVue('ck'); g45CkSous('a');   /* 20261104l : vitrine de Tendances = Cockpit coupé */
        const A = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, '');
        g45CkSous('g');
        const G = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, ''), G0 = (document.getElementById('g45ck') || {}).innerHTML || '';
        g45CkSous('g'); const s0b = (document.getElementById('g45ck') || {}).innerHTML || ''; g45CkSuivre('Test Stars'); g45CkMode('suiv');
        const Gs = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, ''); g45CkSuivre('Autre'); g45CkSuivre('Test Stars');
        const Gs2 = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, ''); g45CkSuivre('Autre'); g45CkMode('tout');
        const suivOk = /g45CkSuivre/.test(s0b) && /★Mescartessuivies\(1\)/.test(Gs) && /Bénéfice\+10,00€/.test(Gs) && /Bénéfice\+10,00€/.test(Gs2) === false;
        g45CkSous('g');
        const b0 = (D.st && D.st['5'] && +D.st['5'][0]) || 0; g45CkP1(String(b0 / 2));
        const Gp = ((document.getElementById('g45ck') || {}).textContent || '').replace(/\s/g, ''); g45CkP1('');
        const p1ok = b0 > 0 && /Tamisededépart/.test(Gp) && /Lesdangersdupalier/.test(Gp) && /Bénéfice\+5,00€/.test(Gp);
        const aAv = state.a; g45CkFicheDist('Test Stars');
        const det = document.getElementById('detail'), F = { vis: det.style.display, hero: (document.getElementById('d-hero') || {}).textContent || '', bil: (document.getElementById('ip-bilan') || {}).textContent || '', same: state.a === aAv, tend: document.getElementById('t-tend').style.display,
          live: getComputedStyle(document.querySelector('#detail .itab[onclick*="live"]')).display, types: getComputedStyle(document.querySelector('#detail .itab[onclick*="types"]')).display };
        closeClub(); const back = document.getElementById('t-tend').style.display;
        window._g45CkForceDist = null; S.ck.D = null; state.u = u0; state.a = a0; state.h = h0;
        if (s0 == null) localStorage.removeItem('g45ck_sous'); else localStorage.setItem('g45ck_sous', s0); localStorage.removeItem('g45tr_vue');
        o.ckPub = (D.u['Test Stars'] && !('np' in D.u['Test Stars']) && D.u['Test Stars'].pm.dom.p === 2 && D.P.length === 1 && D.P[0].b.type === 'Vainqueur'
          && /lescartesquijouent/.test(A) && /misàjour/.test(A) && /duCockpitBET45quijouent/.test(A) && /TestStars🏠vsCanadiens/.test(A) && /Palier2·mise/.test(A) && /piresérie2·1→3paliers/.test(A)
          && /Bénéfice\+10,00€/.test(G) && /TestStars›?🏠1\/1100%\+10,00€📌🏠vainqueur1\/1100%·\+10,00€/.test(G) && D.nt && D.nt['Test Stars'] === '🏠 vainqueur' && /g45CkFicheDist/.test(document.getElementById('t-tend').innerHTML + G0) && p1ok && suivOk && F.vis === 'block' && /TestStars/.test(F.hero.replace(/\s/g, '')) && /\+10/.test(F.bil) && F.same && F.tend === 'none' && F.live === 'none' && F.types !== 'none' && back === 'block') || JSON.stringify({ gs: typeof Gs !== 'undefined' ? [Gs.slice(0, 300), Gs2.slice(0, 300)] : 0, p1: typeof Gp !== 'undefined' ? Gp.slice(0, 500) : 0, g0: (typeof G0 !== 'undefined' ? G0.match(/Par carte.{0,400}/) : 0), F: typeof F !== 'undefined' ? Object.assign({}, F, { hero: F.hero.slice(0, 80), bil: F.bil.slice(0, 80) }) : 0, back: typeof back !== 'undefined' ? back : 0, G: G.slice(0, 200) });
        state.ckOn = true;
      } catch (e) { o.ckPub = 'erreur : ' + e.message; }
      /* 20261201f — onglet Classement : Toute la ligue / Conférence / Division (archives) */
      try {
        _g45DivC.nhl = { '1': { c: 'Eastern Conference', ca: 'East', d: 'Metropolitan Division' }, '2': { c: 'Eastern Conference', ca: 'East', d: 'Atlantic Division' }, '3': { c: 'Western Conference', ca: 'West', d: 'Pacific Division' } };
        const mm = (h, s1, s2) => [0, 0, 0, h, [s1, s2], 2, 0];
        window._g45NhlClsT.M['hockey|nhl'] = Promise.resolve({ sa: '2026-27', T: [{ id: '1', nom: 'Équipe Un', ab: 'UN', m: [mm('h', 3, 1), mm('a', 2, 4)] }, { id: '2', nom: 'Équipe Deux', ab: 'DE', m: [mm('h', 1, 0)] }, { id: '3', nom: 'Équipe Trois', ab: 'TR', m: [mm('a', 1, 2)] }] });
        const box = document.createElement('div'); document.body.appendChild(box);
        g45NhlClsLieu('all'); await g45LoadStandings('nhl', 'hockey', box); g45NhlClsGrp('d'); await new Promise(r => setTimeout(r, 80));
        const T = box.textContent.replace(/\s+/g, ' ');
        g45NhlClsGrp('c'); box.remove(); delete _g45DivC.nhl; delete window._g45NhlClsT.M['hockey|nhl'];
        o.stdDiv = (/Toute la ligue/.test(T) && /Metropolitan/.test(T) && /Atlantic/.test(T) && /Pacific/.test(T) && /Équipe Un/.test(T) && /🌍 Global/.test(T)) || T.slice(0, 400);
      } catch (e) { o.stdDiv = 'erreur : ' + e.message; }
      /* 20261201h — 👤 Joueurs PC : colonnes des archives + ⭐ Mes joueurs (fetch et largeur simulés) */
      try {
        const f0 = window.fetch, u0 = state.u, w0 = Object.getOwnPropertyDescriptor(window, 'innerWidth');
        const js = (o) => Promise.resolve(new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } }));
        window.fetch = function (u) { u = String(u);
          if (/zzleaders\/seasons\/2027\/types\/2\/leaders/.test(u)) return js({ categories: [{ name: 'points', displayName: 'Points', leaders: [{ displayValue: '30', athlete: { $ref: 'https://x/sports/hockey/leagues/zzleaders/athletes/1' }, team: { $ref: 'https://x/sports/hockey/leagues/zzleaders/teams/1' } }, { displayValue: '25', athlete: { $ref: 'https://x/sports/hockey/leagues/zzleaders/athletes/2' }, team: { $ref: 'https://x/sports/hockey/leagues/zzleaders/teams/1' } }] }] });
          if (/zzleaders\/athletes\/1/.test(u)) return js({ displayName: 'Connor Testdavid' }); if (/zzleaders\/athletes\/2/.test(u)) return js({ displayName: 'Leon Testaitl' });
          if (/zzleaders\/teams\/1/.test(u)) return js({ displayName: 'Oilers', abbreviation: 'EDM' });
          if (/cotes\/hockey\/zzleaders\/2027-28\/joueurs\.json/.test(u)) return js({ '1': ['Connor Testdavid', 'EDM', 20, { G: 12, A: 18 }] });
          return f0.apply(this, arguments); };
        state.u = (u0 || []).concat([{ n: 'Connor Testdavid', type: 'joueur' }, { n: 'Joueur Absent', type: 'joueur' }, { n: 'Foot Hors', type: 'joueur', sport: '⚽' }]);
        const box = document.createElement('div'); document.body.appendChild(box);
        await g45LeadersGen({ s: 'zzleaders', n: 'NHL', sp: 'hockey' }, box, 2027);
        const Tm = box.textContent.replace(/\s+/g, ' ');
        Object.defineProperty(window, 'innerWidth', { value: 1400, configurable: true });
        await g45LeadersGen({ s: 'zzleaders', n: 'NHL', sp: 'hockey' }, box, 2027);
        const Tp = box.textContent.replace(/\s+/g, ' ');
        const Hp = box.innerHTML;
        if (w0) Object.defineProperty(window, 'innerWidth', w0); else delete window.innerWidth;
        window.fetch = f0; state.u = u0; box.remove();
        o.ldPc = (/Connor Testdavid/.test(Tm) && !/Pts \/ match/.test(Tm) && !/Mes joueurs/.test(Tm) && /saison 2027-28/.test(Tm)
          && /Pts \/ match/.test(Tp) && /1,50/.test(Tp) && /⭐ Mes joueurs/.test(Tp) && /1ᵉʳ · Connor Testdavid · 30/.test(Tp) && /Hors top 2 : Joueur Absent/.test(Tp) && !/Foot Hors/.test(Tp) && (Hp.match(/data-g45moi/g) || []).length === 1 && /⭐ Connor Testdavid/.test(Tp) && /Buts \/ m/.test(Tp) && /0,60/.test(Tp) && /0,90/.test(Tp)) || ('M: ' + Tm.slice(0, 200) + ' | P: ' + Tp.slice(0, 400));
      } catch (e) { o.ldPc = 'erreur : ' + e.message; }
      /* 20261201d — classement US par conférence / division */
      try {
        _g45DivC.nhl = { '1': { c: 'Eastern Conference', ca: 'East', d: 'Metropolitan Division' }, '2': { c: 'Eastern Conference', ca: 'East', d: 'Atlantic Division' }, '3': { c: 'Western Conference', ca: 'West', d: 'Pacific Division' } };
        const mk = (i, h, a, hg, ag) => ({ id: 'x' + i, t: Date.now() - i * 864e5, h, a, hg, ag, hn: 'E' + h, an: 'E' + a, f: 1 });
        const D = { info: { '1': { nom: 'Équipe Un' }, '2': { nom: 'Équipe Deux' }, '3': { nom: 'Équipe Trois' } }, ms: [mk(1, '1', '2', 4, 1), mk(2, '2', '3', 2, 3), mk(3, '3', '1', 1, 5)], lbl: '2026-27' };
        const box = document.createElement('div'); document.body.appendChild(box);
        const X = _g45ClsCtx, sv = { grp: X.grp, grpV: X.grpV, mode: X.mode };
        X.mode = 'eq'; X.grp = 'd'; X.grpV = 'Metropolitan Division';
        const uC0 = state.u; state.u = (uC0 || []).concat([{ n: 'Équipe Un' }]);
        await _g45ClsAfficherUS({ s: 'nhl', n: 'NHL', sp: 'hockey' }, box, 'hockey', D, null);
        const T = box.textContent.replace(/\s+/g, ' ');
        const orC = (box.innerHTML.match(/data-g45moi/g) || []).length >= 1 && /⭐ Équipe Un/.test(T); state.u = uC0;
        X.grp = sv.grp; X.grpV = sv.grpV; X.mode = sv.mode; box.remove(); delete _g45DivC.nhl;
        o.clsDiv = (orC && /Toute la ligue/.test(T) && /Metropolitan/.test(T) && /Équipe Un/.test(T) && !/Équipe Trois/.test(T) && /Moyenne de la division/.test(T) && (window.innerWidth < 1000 || (/🏠 Dom/.test(T) && /5 der\./.test(T) && /⭐ Mes équipes/.test(T)))) || T.slice(0, 400);
      } catch (e) { o.clsDiv = 'erreur : ' + e.message; }
      /* 20261130za — ✏️ Modifier : ligne « ✖️ P2 de cette carte » + cases remplies en vert */
      try {
        editUnit(0); await new Promise(r => setTimeout(r, 80));
        const z = document.getElementById('g45uf-p2'), pe = document.getElementById('edit-unit-pext'); let vert = '';
        if (pe) { pe.value = 'victoire'; pe.style.transition = 'none'; vert = getComputedStyle(pe).borderTopColor; pe.value = ''; pe.style.transition = ''; }
        g45UfP2('t'); const on = (document.getElementById('g45uf-p2') || {}).innerHTML || '';
        o.ufP2 = (!!z && /× 3 partout/.test(z.textContent) && /#1ed760[^>]*>✖️ × 3 partout/.test(on) && (!pe || vert === 'rgb(30, 215, 96)')) || JSON.stringify({ z: !!z, vert, pe: !!pe });
        g45UfP2('g'); const m = document.getElementById('edit-unit-modal'); if (m) m.style.display = 'none';
      } catch (e) { o.ufP2 = 'erreur : ' + e.message; }
      /* 20261130w — 🧮 simulateur de série + seuil de la formule (1,50 par défaut, 1,60 en mode lissé) */
      try {
        const S3 = window._g45SimSerie(5, 1.5, 1.5, 4, 3), p2a = window._g45P2(), p2b = window._g45P2({ p2: 't' }); const S1 = window._g45SimSerie(5, 1.5, 1.5, 4), S2 = window._g45SimSerie(5, 1.5, 1.6, 4), d0 = window._g45Seuil();
        state.seuil160 = 1; const d1 = window._g45Seuil(), dA = window._g45Seuil({ seuil: 'a' }), dG = window._g45Seuil({}); delete state.seuil160; const dL = window._g45Seuil({ seuil: 'l' });
        showTab('t-calc', document.querySelector('.ni[onclick*="t-calc"]')); swCalc('sim'); await new Promise(r => setTimeout(r, 50));
        const z = document.getElementById('calc-sim'), txt = (z && z.textContent || '').replace(/\s/g, '');
        o.simSerie = (JSON.stringify(S1) === '[5,12.5,37.5,112.5]' && JSON.stringify(S2) === '[5,20,80,320]' && JSON.stringify(S3) === '[5,15,45,135]' && p2a === 2.5 && p2b === 3 && d0 === 1.5 && d1 === 1.6 && dA === 1.5 && dG === 1.6 && dL === 1.6 && typeof window.g45CarteSeuil === 'function' && z.style.display === 'block' && /Simulateurdesérie/.test(txt) && /P9/.test(txt)) || JSON.stringify({ S1, S2, d0, d1, v: z && z.style.display, t: txt.slice(0, 120) });
        swCalc('sb'); showTab('t-dash', document.querySelector('.ni[onclick*="t-dash"]'));
      } catch (e) { o.simSerie = 'erreur : ' + e.message; }
      /* 20261130u — noms Sofascore / Flashscore cachés à l'écran (adresses intactes) */
      try {
        const z = document.createElement('div'); z.id = 'g45-test-sn';
        z.innerHTML = '<a href="https://www.sofascore.com/x" id="sn1">⚡ Sofascore</a><span id="sn2">Match introuvable sur Sofascore.</span><button id="sn3" title="Ouvrir Flashscore">📡 Flashscore ↗</button><span id="sn4">Sofascore (RapidAPI) ne couvre pas ce sport</span>';
        document.body.appendChild(z); await new Promise(r => setTimeout(r, 50));
        const g = id => document.getElementById(id);
        o.sansNom = (g('sn1').style.display === 'none' && g('sn1').getAttribute('href').indexOf('sofascore') > 0 && g('sn2').textContent === 'Match introuvable.' && g('sn3').style.display === 'none' && g('sn4').textContent === 'Ne couvre pas ce sport') || JSON.stringify([g('sn1').style.display, g('sn2').textContent, g('sn3').style.display, g('sn4').textContent]);
        z.remove();
      } catch (e) { o.sansNom = 'erreur : ' + e.message; }
      /* 20261130m — ← Retour de la fiche : revient sur l'onglet de départ (Mur), plus sur Pari → Bilan */
      try {
        const u0 = state.u; state.u = [{ n: 'Test Retour', sport: '⚽', color: '#004170', s: 5, l: 1 }].concat(u0 || []);
        showTab('t-dash', document.querySelector('.ni[onclick*="t-dash"]'));
        openClubFromDash('Test Retour'); await new Promise(r => setTimeout(r, 200));
        const ouv = document.getElementById('detail').style.display, bil = document.getElementById('t-bilan').style.display;
        closeClub(); const dash = document.getElementById('t-dash').style.display, bil2 = document.getElementById('t-bilan').style.display;
        state.u = u0;
        o.ficheRetour = (ouv === 'block' && bil === 'none' && dash === 'block' && bil2 === 'none') || JSON.stringify({ ouv, bil, dash, bil2 });
      } catch (e) { o.ficheRetour = 'erreur : ' + e.message; }
      /* 20261029i / j — fiche d'une carte : filtre Lieu + Types en entier et colorés */
      try {
        const u0 = state.u, a0 = state.a;
        state.u = [{ n: 'Test PSG', sport: '⚽', color: '#004170', s: 5, l: 1 }].concat(u0 || []);
        const B = (i, dom, type, win) => ({ id: String(1e12 + i), isS: true, n: 'Test PSG', domicile: dom, type, win, m: 5, cote: 2, date: '2026-10-0' + i, t: '0' + i + '/10 21:00', comp: 'Ligue 1', l: 1, b: 'Winamax', target: 'Adv' + i, heure: '21:00' });
        state.a = [B(1, 'dom', 'Victoire', true), B(2, 'dom', 'Victoire + Under 3.5', false), B(3, 'ext', 'Victoire', false), B(4, '', 'Résultat + Moins de 3,5 buts', true)];
        openClub('Test PSG', 0);
        const ch = ((document.getElementById('d-compf') || {}).textContent || '').replace(/\s/g, '');
        g45SetLieuF('Test PSG', 'dom');
        const ty = document.getElementById('ip-types'), T = (ty.textContent || '').replace(/\s/g, ''); _g45TypesPeindre();
        const col = [...ty.querySelectorAll('.typct')].map(e => e.style.color).join('|');
        g45SetLieuF('Test PSG', ''); state.u = u0; state.a = a0;
        /* 20270102i : ticket Winamax « Mi-temps - Nombre de buts Moins de 1,5 » → la mi-temps reste (avant : « Under 1.5 » = tout le match) */
        o.tkMt = (_g45TypeMots('Mi-temps - Nombre de buts Moins de 1,5', 'Brighton', 'Manchester United') === 'Mi-temps - Nombre de buts Moins de 1,5' && _g45TypeMots('1re mi-temps Brighton mène', 'Brighton', 'Manchester United') === '1re mi-temps mène' && _g45TypeMots('Nombre de buts Moins de 2,5', 'Brighton', 'X') === 'Under 2.5') || _g45TypeMots('Mi-temps - Nombre de buts Moins de 1,5', 'Brighton', 'Manchester United');
        o.lieuF = (_g45TypeMots('Colorado Avalanche gagne', 'Colorado Avalanche', 'Nashville') === 'Victoire' && _g45TypeMots('Nombre de buts de Edmonton Oilers Plus de 1,5 + Les 2 équipes marquent Oui', 'Edmonton Oilers', 'Boston Bruins') === 'Buts de Edmonton Oilers Plus de 1,5 + BTS Oui' && _g45TypeMots('Résultat + Moins de 3,5 buts', 'PSG') === 'Victoire + Under 3.5' && /Lieu:Tous4🌍Global1🏠Domicile2✈️Extérieur1/.test(ch) && /VictoireUnder3\.5|Victoire\+Under3\.5/.test(T) && !/Résultat/.test(T) && /rgb\(30, 215, 96\)|rgb\(255, 90, 90\)/.test(col)) || JSON.stringify({ ch, T, col });
      } catch (e) { o.lieuF = 'erreur : ' + e.message; }
      /* 20261029a — critères : redessin dans la zone VISIBLE quand une fiche cachée a aussi #g45cr */
      try {
        const S = window._g45CrS, sv = { nom: S.nom, ctx: S.ctx, lieu: S.lieu };
        const zc = document.createElement('div'); zc.style.display = 'none'; zc.innerHTML = '<div id="g45cr">cachée</div>';
        const zv = document.createElement('div'); zv.innerHTML = window._g45CrHtml('Test Vis FC');
        document.body.insertBefore(zc, document.body.firstChild); document.body.appendChild(zv);
        g45CrSet('lieu', 'ext');
        const okV = /✈️ à l'extérieur/.test(zv.textContent), okC = zc.textContent === 'cachée';
        zc.remove(); zv.remove(); Object.assign(S, sv);
        o.crVis = (okV && okC) || JSON.stringify({ okV, okC, t: zv.textContent.slice(0, 200) });
      } catch (e) { o.crVis = 'erreur : ' + e.message; }
      /* 20261028j — Séries individuelles : zone VISIBLE quand une fiche cachée a aussi sa zone */
      try {
        const zc = document.createElement('div'); zc.style.display = 'none'; zc.innerHTML = '<div id="g45-reg-box">cachée</div>';
        const zv = document.createElement('div'); zv.innerHTML = '<div id="g45-reg-box">visible</div>';
        document.body.insertBefore(zc, document.body.firstChild); document.body.appendChild(zv);
        const t = (_g45RegBoxVis() || {}).textContent; zc.remove(); zv.remove();
        o.regVis = t === 'visible' || t;
      } catch (e) { o.regVis = 'erreur : ' + e.message; }
      /* 20261028g — 📌 depuis les Séries individuelles */
      try {
        const Z = _g45RegSaisons({ dt: ['241010', '241012', '250310', '251015', '251020', '251025', '260105'], v: [0, 0, 1, 0, 1, 0, 0] }, '');
        const u0 = state.u; state.u = [{ n: 'Jack Eichel', type: 'joueur', s: 4, l: 1 }];
        const sv = Object.assign({}, _g45Reg); Object.assign(_g45Reg, { an: 2027, an0: 2027, cat: 'a', eq: '', lg: '', pep: 0, s4: 1, tri: 'pire', seuil: 1, lieu: 'd' });
        window._g45RegRows = { 77: { nom: 'Jack Eichel', s: { dt: ['251015', '251020'], v: [0, 1], pire: 1 }, lb: { btn: '🎯 Passeurs' }, se: 1, li: 'd' } };
        g45RegGarder('77'); const ps = state.u[0].ps; state.u = u0;
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        o.regGarde = (Z.ans.join() === '2025-26,2024-25' && Z.p.join() === '2,2' && ps && ps.lib === 'Passeur' && ps.k === 'dom' && ps.p.join() === '1' && ps.tot === 1) || JSON.stringify({ Z, ps });
      } catch (e) { o.regGarde = 'erreur : ' + e.message; }
      /* 20261027j — Yards NFL, pépites NBA / NFL, outils Cockpit partagés */
      try {
        const J = { filters: [{ name: 'season', value: '2026' }], names: ['completions', 'passingYards', 'rushingYards'], events: { a: { gameDate: '2026-10-05T17:00Z' }, b: { gameDate: '2026-10-12T17:00Z' }, c: { gameDate: '2026-09-28T17:00Z' } },
          seasonTypes: [{ displayName: '2026 Regular Season', categories: [{ events: [{ eventId: 'a', stats: ['20', '1,204', '12'] }, { eventId: 'b', stats: ['18', '250', '3'] }] }, { events: [{ eventId: 'a', stats: ['20', '1204', '12'] }, { eventId: 'c', stats: ['22', '190', '0'] }] }] },
            { displayName: '2026 Preseason', categories: [{ events: [{ eventId: 'z', stats: ['1', '50', '1'] }] }] }] };
        const L = _g45NflYdLire(J, 2026), L0 = _g45NflYdLire(J, 2025);
        const pi = _g45MqPire([true, false, false, true, false]), ph = _g45MqPalHtml(3);
        const sv = Object.assign({}, _g45Reg); Object.assign(_g45Reg, { eq: '', lg: 'nfl', pep: 1 }); const pN = _g45RegPep(); _g45Reg.eq = 'x'; const pE = _g45RegPep();
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        await g45MqSport('nfl'); const ong = !!document.getElementById('g45-nfl-onglets');
        await g45NflYd(); const HY = (document.getElementById('g45-mq-body') || {}).innerHTML || '';
        o.yards = (L.length === 3 && L[0][0].indexOf('2026-10-12') === 0 && L[0][1] === 250 && L[1][1] === 1204 && L[2][3] === 0 && L0 === null && pi === 2 && /4 paliers/.test(ph)
          && pN === true && pE === false && ong && /🏃 Course/.test(HY) && /Pépites \(50\)/.test(HY) && /Aucun classement NFL/.test(HY) && typeof g45NbaMqP === 'function') || JSON.stringify({ L, L0, pi, ph, pN, pE, ong, HY: HY.replace(/<[^>]+>/g, ' ').slice(0, 300) });
      } catch (e) { o.yards = 'erreur : ' + e.message; }
      /* 20261027k — Séries NHL sur 4 saisons + échelle de mises au choix */
      try {
        _g45RegLogs['20262027_77'] = Promise.resolve({ gameLog: [{ gameDate: '2026-10-20', goals: 1, assists: 0, points: 1, h: 1 }] });
        localStorage.setItem('g45reg4_20252026_77', JSON.stringify([['2026-04-10', 0, 1, 1, 0], ['2026-04-08', 2, 0, 2, 1]]));
        const G = await _g45RegLog4('77', '20262027'); localStorage.removeItem('g45reg4_20252026_77'); delete _g45RegLogs['20262027_77'];
        const sv = Object.assign({}, _g45Reg);
        Object.assign(_g45Reg, { an: 2027, an0: 2027, cat: 'g', eq: '', lg: '', pep: 0, s4: 1, tri: 'pire', seuil: 1, lieu: '' });
        const k = _g45RegK(); _g45Reg.mem[k] = [{ id: 1, nom: 'Quatre Saisons', eq: 'EDM', s: _g45RegCalc(G.gameLog, 'goals') }];
        const H = _g45RegHtml(); delete _g45Reg.mem[k];
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        g45PalEtChoix('2'); const m2 = _g45F1CrPal(3).mise; g45PalEtChoix('1'); const m1 = _g45F1CrPal(3).mise;
        o.reg4 = (G.gameLog.length === 3 && G.gameLog[0].gameDate === '2026-10-20' && G.gameLog[2].goals === 2 && /\+s4$/.test(k) && /4 saisons \(2023 → 2027\)/.test(H) && /Mises :/.test(H) && />Paliers<| paliers?<\/b>/.test(H)
          && m2 === STRATS['2'][3] && m1 === STRATS['1'][3]) || JSON.stringify({ G, k, m1, m2, H: H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300) });
      } catch (e) { o.reg4 = 'erreur : ' + e.message; }
      try {   /* 20261124f : mise max en mode unique 🚀 = P1 × 2,5 × 3^(p−2) (comme la simulation) */
        const m0 = state.mode1, e0 = _g45PalEt(); g45PalEtChoix('3'); state.mode1 = true; const pu = _g45F1CrPal(4); state.mode1 = false; const pc = _g45F1CrPal(4); state.mode1 = m0; g45PalEtChoix(e0);
        const P1 = +STRATS['3'][0]; o.palUni = (pu.mise === Math.round(P1 * 2.5 * 27 * 100) / 100 && pc.mise === STRATS['3'][4] && pu.uni && !pc.uni) || JSON.stringify({ pu, pc, P1 });
      } catch (e) { o.palUni = 'erreur : ' + e.message; }
      /* 20261027l — Séries NFL sur 4 saisons */
      try {
        _g45RegLogsN['2026_88'] = Promise.resolve({ gameLog: [{ d: '2026-10-19', goals: 1, assists: 0, points: 1, h: 1 }] });
        localStorage.setItem('g45reg4n_2025_88', JSON.stringify([['2025-12-28', 0, 0, 0], ['2025-12-21', 2, 0, 1]]));
        _g45RegLogsN['2024_88'] = Promise.resolve({ gameLog: null }); _g45RegLogsN['2023_88'] = Promise.resolve({ gameLog: [] });
        const G = await _g45RegLog4Nfl('88', 2026); localStorage.removeItem('g45reg4n_2025_88'); ['2026_88', '2024_88', '2023_88'].forEach(k => delete _g45RegLogsN[k]);
        const sv = Object.assign({}, _g45Reg); Object.assign(_g45Reg, { an: 2026, an0: 2026, cat: 'g', eq: '', lg: 'nfl', pep: 0, s4: 1, tri: 'pire', seuil: 1, lieu: '' });
        const k = _g45RegK(), S4 = _g45RegS4(); _g45Reg.mem[k] = [{ id: 1, nom: 'Td Quatre', eq: 'KC', ft: 1, s: _g45RegCalc(G.gameLog, 'goals') }];
        const H = _g45RegHtml(); delete _g45Reg.mem[k];
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        o.reg4n = (G.gameLog.length === 3 && G.gameLog[0].d === '2026-10-19' && G.gameLog[2].goals === 2 && S4 && /\+s4$/.test(k) && /4 saisons \(2023 → 2026\)/.test(H) && />Paliers<| paliers?<\/b>/.test(H)) || JSON.stringify({ G, k, S4, H: H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300) });
      } catch (e) { o.reg4n = 'erreur : ' + e.message; }
      /* 20261027v — Séries foot sur 4 saisons */
      try {
        _g45RegLogsF['fra.1_2026_99'] = Promise.resolve({ gameLog: [{ d: '2026-10-25', goals: 1, assists: 0, points: 1, h: 1 }] });
        localStorage.setItem('g45reg4f_fra.1_2025_99', JSON.stringify([['2026-05-10', 0, 1, 0], ['2026-05-03', 2, 0, 1]]));
        _g45RegLogsF['fra.1_2024_99'] = Promise.resolve({ gameLog: null }); _g45RegLogsF['fra.1_2023_99'] = Promise.resolve({ gameLog: [] });
        const G = await _g45RegLog4Foot('fra.1', '99', 2026); localStorage.removeItem('g45reg4f_fra.1_2025_99'); ['2026', '2024', '2023'].forEach(a => delete _g45RegLogsF['fra.1_' + a + '_99']);
        const sv = Object.assign({}, _g45Reg); Object.assign(_g45Reg, { an: 2027, an0: 2027, cat: 'g', eq: '', lg: 'fra.1', pep: 0, s4: 1, tri: 'pire', seuil: 1, lieu: '' });
        const k = _g45RegK(), S4 = _g45RegS4(); _g45Reg.mem[k] = [{ id: 1, nom: 'Foot Quatre', eq: 'PSG', ft: 1, s: _g45RegCalc(G.gameLog, 'goals') }];
        const H = _g45RegHtml(); delete _g45Reg.mem[k];
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        o.reg4f = (G.gameLog.length === 3 && G.gameLog[2].goals === 2 && S4 && /\+s4$/.test(k) && /4 saisons \(2023-24 → 2026-27\)/.test(H) && />Paliers<| paliers?<\/b>/.test(H)) || JSON.stringify({ G, k, S4, H: H.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300) });
      } catch (e) { o.reg4f = 'erreur : ' + e.message; }
      /* 20261027m — dates de la pire série */
      try {
        const log = [['2026-01-01', 1], ['2026-01-03', 0], ['2026-01-05', 0], ['2026-01-07', 1], ['2026-01-09', 0], ['2026-01-11', 0], ['2026-01-13', 0], ['2026-01-15', 2]].map(x => ({ gameDate: x[0], goals: x[1] })).reverse();
        const R = _g45RegCalc(log, 'goals'), R2 = _g45RegSeuilS(R, 2);
        const sv = Object.assign({}, _g45Reg); Object.assign(_g45Reg, { an: 2027, an0: 2027, cat: 'g', eq: '', lg: '', pep: 0, s4: 0, tri: 'pire', seuil: 1, lieu: '' });
        const k = _g45RegK(); _g45Reg.mem[k] = [{ id: 1, nom: 'Date Test', eq: 'EDM', s: R }]; const H = _g45RegHtml(); delete _g45Reg.mem[k];
        Object.keys(_g45Reg).forEach(q => { if (!(q in sv)) delete _g45Reg[q]; }); Object.assign(_g45Reg, sv);
        o.pd = (R.pire === 3 && R.pd.join() === '260109,260113' && R2.pire === 7 && R2.pd.join() === '260101,260113' && /09\/01\/26 → 13\/01\/26/.test(H)) || JSON.stringify({ R, R2 });
      } catch (e) { o.pd = 'erreur : ' + e.message; }
      /* 20261027n — Strikeouts MLB, NBA 4 saisons, dates de pire série (Marqueurs) */
      try {
        const J = { filters: [{ name: 'season', value: '2026' }], names: ['innings', 'strikeouts'], events: { a: { gameDate: '2026-09-01T23:00Z' }, b: { gameDate: '2026-09-07T23:00Z' } },
          seasonTypes: [{ displayName: '2026 Regular Season', categories: [{ events: [{ eventId: 'a', stats: ['6.0', '7'] }, { eventId: 'b', stats: ['5.1', '4'] }] }] }, { displayName: '2026 Postseason', categories: [{ events: [{ eventId: 'p', stats: ['7', '9'] }] }] }] };
        const K = _g45MlbKLire(J, 2026), K0 = _g45MlbKLire(J, 2025);
        const pd = _g45MqPireD([{ ok: true, t: '2026-04-01' }, { ok: false, t: '2026-04-06' }, { ok: false, t: '2026-04-12' }, { ok: true, t: '2026-04-18' }]);
        const ph = _g45MqPalHtml(2, pd);
        await g45MqSport('mlb'); const ong = !!document.getElementById('g45-mlb-onglets');
        await g45MlbK(); const HK = (document.getElementById('g45-mlbk-box') || {}).innerHTML || '';
        g45MlbSim(); const cache = (document.getElementById('g45-mlbk-box') || {}).style.display;
        o.mlbK = (K.length === 2 && K[0][1] === 4 && K[1][1] === 7 && K0 === null && pd.join() === '06/04/26,12/04/26' && /06\/04\/26 → 12\/04\/26/.test(ph) && ong && /4 saisons/.test(HK) && /Pépites/.test(HK) && /Aucun classement MLB/.test(HK) && cache === 'none' && typeof g45NbaMqS4 === 'function')
          || JSON.stringify({ K, K0, pd, ong, cache, HK: HK.replace(/<[^>]+>/g, ' ').slice(0, 200) });
      } catch (e) { o.mlbK = 'erreur : ' + e.message; }
      /* 20261027o — Compétitions → NBA → 🎯 Séries individuelles (écran Marqueurs NBA dans l'onglet) */
      try {
        const d = document.createElement('div'); d.id = 'g45-nba-sr'; document.body.appendChild(d);
        window._g45NbaMqHote = 'g45-nba-sr'; await g45NbaMq(); const H = d.innerHTML; d.remove(); window._g45NbaMqHote = 'g45-mq-hote';
        o.nbaSr = (/4 saisons/.test(H) && /Pépites/.test(H) && /Points/.test(H)) || H.replace(/<[^>]+>/g, ' ').slice(0, 200);
      } catch (e) { o.nbaSr = 'erreur : ' + e.message; }
      /* 20261027u — Journées : blason retrouvé par le nom (liste des équipes de la compétition) */
      try {
        _g45CompetCache['g45compet4_soccer_tst.1_2026'] = [{ nom: 'Stade Brestois 29', court: 'Brest', logo: 'https://x.test/brest.png' }, { nom: 'OGC Nice', court: 'Nice', logo: 'https://x.test/nice.png' }];
        const d = document.createElement('div'); d.id = 'g45-nrl-liste'; document.body.appendChild(d);
        const sv = [_g45NrlMatchs, _g45NrlCtx, window._g45JrSel, window._g45JrSelCle];
        _g45NrlCtx = { sport: 'soccer', ligue: 'tst.1' }; _g45NrlMatchs = [{ id: 1, jr: 8, dom: 'Brest', ext: 'Nice', sDom: 1, sExt: 2, joue: true, date: '2026-10-23T18:45Z' }];
        g45NrlRender(); const H = d.innerHTML; d.remove(); delete _g45CompetCache['g45compet4_soccer_tst.1_2026'];
        _g45NrlMatchs = sv[0]; _g45NrlCtx = sv[1]; window._g45JrSel = sv[2]; window._g45JrSelCle = sv[3];
        o.jrLogo = (/brest\.png/.test(H) && /nice\.png/.test(H) && /Journée 8/.test(H)) || H.slice(0, 200);
      } catch (e) { o.jrLogo = 'erreur : ' + e.message; }
      try { o.ldFr = (_g45LdLibelle({ name: 'xx1', displayName: 'Points Per Game' }) === 'Points par match' && _g45LdLibelle({ name: 'xx2', displayName: 'Personal fouls per game' }) === 'Fautes par match' && _g45LdLibelle({ name: 'xx3', displayName: 'Inconnu Test' }) === 'Inconnu Test') || 'ldFr'; } catch (e) { o.ldFr = 'erreur : ' + e.message; }
      /* 20261015o — cote ≈ books FR = DraftKings − 6 %, DK gardée ; filtre cote mini sur la cote FR */
      try {
        const o2 = _g45TrCoteFr([{ m: 'X', p: 0.7, cote: 1.55, ev: 0.085 }, { m: 'Y', p: 0.6, cote: 0 }]);
        const sv = { res: _G45_TR.res, min: _G45_TR.min }, pris = [], orig = window._g45TrSuivNoter;
        window._g45TrSuivNoter = (l) => { (l || []).forEach((x) => pris.push(x.hN)); };
        _G45_TR.min = 1.5;
        _G45_TR.res = [{ m: { m: 'Victoire Aaa', p: 0.62, cote: 1.47, coteDk: 1.55, n: 10 }, hN: 'Aaa', aN: 'B', id: '1', slug: 'fra.1', deco: {} },
                       { m: { m: 'Victoire Ccc', p: 0.62, cote: 1.5, coteDk: 1.58, n: 10 }, hN: 'Ccc', aN: 'D', id: '2', slug: 'fra.1', deco: {} }];
        const H = _g45TrRender();
        window._g45TrSuivNoter = orig; Object.assign(_G45_TR, sv);
        o.trFr = (o2[0].cote === 1.46 && o2[0].coteDk === 1.55 && Math.abs(o2[0].ev - (0.7 * 1.46 - 1)) < 1e-9 && !o2[1].coteDk
          && pris.indexOf('Aaa') < 0 && pris.indexOf('Ccc') >= 0 && /BOOKS FR/.test(H) && /DK 1\.58/.test(H)) || JSON.stringify([o2, pris]);
      } catch (e) { o.trFr = 'erreur : ' + e.message; }
      /* 20261015k — tendances gardées jusqu'au match : matchs commencés retirés à la reprise */
      try {
        const n = Date.now(), F = _g45TrGardeFiltre([{ d: new Date(n + 3600e3).toISOString() }, { d: new Date(n - 60e3).toISOString() }, { d: null }], n);
        o.trGarde = (F.length === 2 && typeof _g45TrGardeSig === 'function') || JSON.stringify(F);
      } catch (e) { o.trGarde = 'erreur : ' + e.message; }
      /* 20261015i — historique OFFICIEL des Tendances : réussite sur toutes, gain à 1 € sur celles qui ont une cote */
      try {
        const C = _g45TrOffCalc([{ t: 1, r: 1, c: 2.1 }, { t: 2, r: 0, c: null }, { t: 3, r: 0, c: 1.5 }, { t: 4, r: 1, c: 1.58 }, { t: 5, r: null, c: 2 }]);
        _g45TrOff.j = { t: [{ id: '1', sl: 'nhl', t: 1, h: 'A', a: 'B', m: 'Vainqueur A', k: '1', p: .6, c: null, d: 0, r: 1 }] }; _g45TrOff.t = Date.now(); _g45TrOff.mois = '1970-01'; _g45TrOff.jour = null;
        const H = _g45TrFiabHtml();
        /* 20261017o : direct — en cours = « gagnant si ça reste », fini non jugé = « provisoire » */
        _g45TrOff.j.t.push({ id: '2', sl: 'fra.1', t: 1, h: 'C', a: 'D', m: 'Victoire C', k: '1', p: .6, c: 1.8, d: 0, r: null }, { id: '3', sl: 'fra.1', t: 1, h: 'E', a: 'F', m: 'C ou nul', k: '1N', p: .6, c: null, d: 0, r: null });
        _g45TrOff.lv = { '2': { st: 'in', h: 1, a: 0, s: '1-0', c: "67'" }, '3': { st: 'post', h: 0, a: 2, s: '0-2', c: '' } }; _g45TrOff.jour = (H.match(/g45TrOffJour\('(19[67]\d-\d\d-\d\d)/) || [])[1];
        const HL = _g45TrFiabHtml(); _g45TrOff.jour = null; _g45TrOff.lv = {}; _g45TrOff.j.t.splice(1);
        o.trLive = (/gagnant si ça reste/.test(HL) && /❌ provisoire/.test(HL) && /67'/.test(HL)) || 'direct absent';
        _g45TrOff.flt = { sp: 'ft' }; const H2 = _g45TrFiabHtml(); _g45TrOff.flt = { sp: 'hk', ty: 'vic' }; const H3 = _g45TrFiabHtml(); _g45TrOff.flt = {}; _g45TrOff.mois = null;
        o.trOff = (/g45TrOffFltOuvrir/.test(H) && /Aucune tendance avec ces filtres/.test(H2) && /2 actifs/.test(H3) && !/Aucune tendance avec ces filtres/.test(H3) && C.n === 4 && C.ok === 2 && C.nc === 3 && C.gain === 0.68 && /OFFICIEL/.test(H) && /pas de cote/.test(H) && /1 \/ 1/.test(H) && /g45TrOffJour\('19[67]\d-/.test(H) && /g45TrOffMois/.test(H) && /Courbe du gain/.test(H) && /Réussite du mois/.test(H) && /Annoncé contre réel/.test(H) && /Par type de pari/.test(H)) || JSON.stringify(C);
      } catch (e) { o.trOff = 'erreur : ' + e.message; }
      /* 20261018y — 📒 sélection du jour en haut de Tendances (notées aujourd'hui, direct, résultat) */
      try {
        const sv = _g45TrOff.j, svt = _g45TrOff.t, n = new Date().toISOString(), hier = new Date(Date.now() - 2 * 864e5).toISOString();
        _g45TrOff.j = { reglages: { min: 1.5, pmin: .6, accord: true }, t: [
          { id: '11', sl: 'ger.1', t: Date.now() - 3600e3, n: n, h: 'Bremen', a: 'Paderborn', m: 'Moins de 3,5 buts', k: 'u35', p: .672, f: .62, c: 1.56, r: null },
          { id: '12', sl: 'nhl', t: Date.now() + 3600e3, n: n, h: 'Panthers', a: 'Kraken', m: 'Moins de 6,5 buts', k: 'u65', p: .613, c: 1.69, r: null, fa: ['Panthers : moins de 6,5 buts lors de 7 de ses 10 derniers matchs (70%)'], nm: 20 },
          { id: '13', sl: 'fra.1', t: Date.now() - 864e5, n: hier, h: 'Vieux', a: 'Match', m: 'X', k: '1', p: .6, c: 1.6, r: 1 }] }; _g45TrOff.t = Date.now();
        _g45TrSel.lv = { '11': { st: 'in', h: 2, a: 1, s: '2-1', c: "67'" } };
        try { localStorage.removeItem('g45tr_sel_ferme'); } catch (e) {}
        const HS = _g45TrSelHtml();
        /* 20261021c : toucher une carte = grande carte (_g45TrCarte) avec les faits du robot, blasons / logo lus sur le scoreboard ESPN */
        const kSb = 'nhl|' + new Date(Date.now() + 3600e3 - 6 * 3600000).toISOString().slice(0, 10).replace(/-/g, '');
        _g45TrSel.ouv['12|u65'] = true; _g45TrSel.deco[kSb] = { '12': { ch: '#c8102e', ca: '#001628', lh: '', la: '', nh: 'Panthers', lgl: 'nhl.png' }, _lgl: 'nhl.png' };
        const HD = _g45TrSelHtml(); _g45TrSel.ouv = {}; _g45TrSel.deco = {};
        const dOk = /class="g45trc g45trc-av"/.test(HD) && /📈 Panthers : moins de 6,5 buts/.test(HD) && /sur 20 matchs étudiés/.test(HD) && /▴ refermer/.test(HD) && /@1.69/.test(HD) && /g45trc-lgl" src="nhl.png"/.test(HD);
        _g45TrOff.j = { t: [] }; const HV = _g45TrSelHtml();
        _g45TrOff.j = sv; _g45TrOff.t = svt; _g45TrSel.lv = {};
        o.trSel = (dOk && /Sélection du jour/.test(HS) && /2 paris/.test(HS) && /Bremen/.test(HS) && !/Vieux/.test(HS) && /gagnant si ça reste/.test(HS) && /67'/.test(HS)
          && /@1,56/.test(HS) && /📊 67 %/.test(HS) && /🏦 62 %/.test(HS) && /NHL/.test(HS) && /(arrive vers 8 h|Aucun pari)/.test(HV)) || HS.slice(0, 300);
      } catch (e) { o.trSel = 'erreur : ' + e.message; }
      /* 20261020c — Tendances en boutons : BET45 → Sélection par défaut, Historique, perso, barre toujours en tête */
      try {
        const v0 = localStorage.getItem('g45tr_vue'), s0 = localStorage.getItem('g45tr_sous'), r0 = _G45_TR.res, prem = _g45AccesPremium() === true;
        localStorage.removeItem('g45tr_vue'); localStorage.removeItem('g45tr_sous'); _G45_TR.res = null;
        const el = document.getElementById('t-tend');
        loadTendancesTab(); const a = el.getAttribute('data-g45v'), t1 = el.innerHTML, f1 = el.firstElementChild && el.firstElementChild.id;
        g45TrSous('his'); const b = el.getAttribute('data-g45v'), t2 = el.innerHTML;
        g45TrVue('perso'); await new Promise(r => setTimeout(r, 50)); const c = el.getAttribute('data-g45v'), t3 = el.innerHTML, f3 = el.firstElementChild && el.firstElementChild.id;
        const selCache = getComputedStyle(document.getElementById('g45tr-sel') || el).display === 'none' || !document.getElementById('g45tr-sel');
        if (v0 == null) localStorage.removeItem('g45tr_vue'); else localStorage.setItem('g45tr_vue', v0);
        if (s0 == null) localStorage.removeItem('g45tr_sous'); else localStorage.setItem('g45tr_sous', s0);
        _G45_TR.res = r0;
        o.trVues = (!prem || (a === 'bet-sel' && f1 === 'g45tr-nav' && /Sélection du jour/.test(t1) && /Tendances buteurs/.test(t1) && b === 'bet-his' && /📅 Historique BET45/.test(t2)
          && c === 'perso' && f3 === 'g45tr-nav' && /g45tr-onglets/.test(t3) && /g45tr-prow/.test(t3) && selCache)) || JSON.stringify({ prem, a, f1, b, c, f3, selCache, h2: /Historique BET45/.test(t2), p: /g45tr-prow/.test(t3) });
      } catch (e) { o.trVues = 'erreur : ' + e.message; }
      /* 20261020i — 🎾 Tennis dans Tendances perso + analyse (saisons simulées) */
      try {
        const v0 = localStorage.getItem('g45tr_vue'), prem = _g45AccesPremium() === true, sv = window._g45TnSaison;
        localStorage.setItem('g45tr_vue', 'perso'); localStorage.setItem('g45tr_tennis', '1');
        loadTendancesTab(); const el = document.getElementById('t-tend'), t1 = el.innerHTML;
        const now = Date.now();
        window._g45TnSaison = async (lg, id) => id === '1'
          ? [{ id: 'c1', t: now - 864e5, ek: '315-2026', tr: 'Rolex Shanghai Masters', sf: 'dur', ind: false, cat: 'm1000', adv: '2', an: 'Bob', w: true, sc: '6-4 6-4', rd: 'Round 1' }]
          : [{ id: 'c1', t: now - 864e5, ek: '315-2026', tr: 'Rolex Shanghai Masters', sf: 'dur', ind: false, cat: 'm1000', adv: '1', an: 'Alan', w: false, sc: '6-4 6-4', rd: 'Round 1' }];
        const bx = document.createElement('div'); bx.id = 'g45tn-smoke'; document.body.appendChild(bx);
        await g45TnAnalyser('g45tn-smoke', { lg: 'atp', a: { id: '1', n: 'Alan' }, b: { id: '2', n: 'Bob' }, tour: 'Rolex Shanghai Masters', ek: '' });
        /* attente du RÉSULTAT (20261208 : avant, 300 ms fixes → échec intermittent quand « Chargement de Bob… » durait un peu plus) */
        await new Promise(r => setTimeout(r, 300));
        for (let k = 0; k < 150 && /Chargement/.test(bx.innerHTML); k++) await new Promise(r => setTimeout(r, 100));
        const t2 = bx.innerHTML; g45TnOnglet('g45tn-smoke', 'h2h'); const t3 = bx.innerHTML; g45TnOnglet('g45tn-smoke', 'bil'); const t4 = bx.innerHTML;
        /* 20261021o : ⚖️ Mes coefficients (+ 20261021n : surface 2 mois, tournoi précédent) */
        const c0 = localStorage.getItem('g45tn_coefs'); localStorage.removeItem('g45tn_coefs');
        g45TnOnglet('g45tn-smoke', 'cle'); g45TnCoefOuv('g45tn-smoke'); const t5 = bx.innerHTML;
        g45TnCoef('g45tn-smoke', 'dur', 'forme', 10); const t6 = bx.innerHTML, c6 = JSON.parse(localStorage.getItem('g45tn_coefs') || '{}');
        if (c0 == null) localStorage.removeItem('g45tn_coefs'); else localStorage.setItem('g45tn_coefs', c0);
        o.tnCoef = (/Mes coefficients/.test(t2) && /\(2 MOIS\)/.test(t2) && /TOURNOI PRÉCÉDENT/.test(t2) && /type="range"/.test(t5) && /BET45 standard/.test(t5)
          && /tes coefficients/.test(t6) && c6.on === true && c6.dur && c6.dur.forme === 10) || t6.replace(/<[^>]+>/g, ' ').slice(0, 400);
        bx.remove(); window._g45TnSaison = sv; localStorage.removeItem('g45tr_tennis');
        if (v0 == null) localStorage.removeItem('g45tr_vue'); else localStorage.setItem('g45tr_vue', v0);
        o.tennis = (!prem || (/g45tr-ong-tennis/.test(t1) && /g45tn-jour/.test(t1) && !/g45TrRun\(\)/.test(t1) && /g45TnLancer/.test(t1)))
          && /10 DERNIERS MATCHS/.test(t2) && /100 %/.test(t2) && /1 – 0/.test(t3) && /Alan mène/.test(t3) && /Dur/.test(t4) && /1\/0/.test(t4)
          || JSON.stringify({ prem, a: /g45tr-ong-tennis/.test(t1), b: /g45tn-jour/.test(t1), t2: t2.replace(/<[^>]+>/g,' ').slice(0, 400), t3: t3.replace(/<[^>]+>/g,' ').slice(0,300) });
      } catch (e) { o.tennis = 'erreur : ' + e.message; }
      /* 20261020l — 🤖 tennis officiel « combiné » : confiance forte + proba ≥ 60 % → noté sans cote ; scoreboard aplati pour le jugement */
      try {
        const sf = window.fetch, sv = window._g45TnSaison, t0 = new Date(Date.now() + 10 * 60e3);
        const mkC = (id, h, a, rh, ra) => ({ id, date: t0.toISOString(), status: { type: { state: 'pre' } }, competitors: [
          { id: h, homeAway: 'home', curatedRank: { current: rh }, athlete: { displayName: 'Joueur ' + h } }, { id: a, homeAway: 'away', curatedRank: { current: ra }, athlete: { displayName: 'Joueur ' + a } }] });
        const SB = { events: [{ id: '99-2026', name: 'Swiss Indoors Basel', groupings: [{ grouping: { displayName: "Men's Singles" }, competitions: [mkC('c1', 'p1', 'p2', 3, 90), mkC('c2', 'p3', 'p4', 40, 41)] }] }] };
        window.fetch = async (u) => ({ ok: true, json: async () => (/tennis\/atp\/scoreboard/.test(String(u)) ? SB : {}) });
        const now = Date.now(), M = (w, adv, j) => ({ id: 'x' + Math.random(), t: now - j * 864e5, ek: '1-2026', tr: 'Open', sf: 'dur', ind: false, cat: 'a250', adv, an: '?', w, sc: '6-4 6-4' });
        window._g45TnSaison = async (lg, id, an) => an < new Date().getFullYear() ? [] :
          id === 'p1' ? Array.from({ length: 12 }, (_, i) => M(i % 6 !== 0, 'z', i + 1)) : id === 'p2' ? Array.from({ length: 12 }, (_, i) => M(i % 3 === 0, 'z', i + 1))
          : Array.from({ length: 10 }, (_, i) => M(i % 2 === 0, 'z', i + 1));
        const N = await _g45TnRobot({ min: 1.5, pmin: 0.6 }, 10, 60000);
        /* 20261020m : cote TheRundown (worker /rundown) → c = moyenne × 0,94, cd = moyenne ; trop basse (< 1,50) → pas noté */
        let RD = { m: [{ h: 'Joueur p2', a: 'Joueur p1', ch: 2.6, ca: 1.7, n: 3 }] };
        window.fetch = async (u) => ({ ok: true, json: async () => (/\/rundown/.test(String(u)) ? RD : /tennis\/atp\/scoreboard/.test(String(u)) ? SB : {}) });
        _g45TnRdRaz(); const N2 = await _g45TnRobot({ min: 1.5, pmin: 0.6 }, 10, 60000);
        RD = { m: [{ h: 'Joueur p1', a: 'Joueur p2', ch: 1.3, ca: 3.5, n: 3 }] };
        _g45TnRdRaz(); const N3 = await _g45TnRobot({ min: 1.5, pmin: 0.6 }, 10, 60000);
        window.fetch = sf; window._g45TnSaison = sv;
        const P = _g45TnPlat({ events: [{ groupings: [{ competitions: [{ id: 'c9', status: { type: { completed: true } }, competitors: [
          { homeAway: 'home', winner: true, linescores: [{ value: 6 }, { value: 3 }, { value: 7 }] }, { homeAway: 'away', linescores: [{ value: 4 }, { value: 6 }, { value: 5 }] }] }] }] }] });
        const c9 = P.events[0].competitions[0].competitors;
        o.tnRobot = (N2.length === 1 && N2[0].cd === 1.7 && N2[0].c === 1.6 && N2[0].f > 0.5 && N3.length === 0 && N.length === 1 && N[0].id === 'c1' && N[0].k === '1' && N[0].sl === 'atp' && N[0].c === null && N[0].p >= 0.6 && /Joueur p1/.test(N[0].m)
          && P.events[0].id === 'c9' && c9[0].score === '2' && c9[1].score === '1') || JSON.stringify({ N, N2, N3, c9 });
      } catch (e) { o.tnRobot = 'erreur : ' + e.message; }
      /* 20261020o — « Analyser les matchs » tennis : 250 compris, 8 au plus sur BET45 (sans limite sur gones), gros tournois d'abord */
      try {
        const sf = window.fetch, sv = window._g45TnSaison, sa = window._g45SanteActive, t0 = Date.now() + 2 * 60e3;   /* 20261216i : matchs à quelques secondes d'écart (avant : 1 min → vers minuit, un match passait au lendemain) */
        const comp = (id, k) => ({ id, date: new Date(t0 + k * 1000).toISOString(), status: { type: { state: 'pre' } }, competitors: [
          { id: id + 'h', homeAway: 'home', curatedRank: { current: 5 }, athlete: { displayName: 'Fort ' + id } }, { id: id + 'a', homeAway: 'away', curatedRank: { current: 120 }, athlete: { displayName: 'Faible ' + id } }] });
        const ev = (nom, ids) => ({ id: nom, name: nom, groupings: [{ grouping: { displayName: "Men's Singles" }, competitions: ids.map((x, k) => comp(x, k)) }] });
        const SB = { events: [ev('Almaty Open', ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8']), ev('Swiss Indoors Basel', ['b1', 'b2']), ev('Davis Cup', ['d1'])] };
        window.fetch = async (u) => ({ ok: true, json: async () => (/tennis\/atp\/scoreboard/.test(String(u)) ? SB : {}) });
        const now = Date.now(), M = (w, j) => ({ id: 'y' + Math.random(), t: now - j * 864e5, ek: '1-2026', tr: 'Open', sf: 'dur', ind: false, cat: 'a250', adv: 'z', an: '?', w, sc: '6-4 6-4' });
        window._g45TnSaison = async (lg, id, an) => an < new Date().getFullYear() ? [] : Array.from({ length: 10 }, (_, i) => M(/h$/.test(id) ? i % 5 !== 0 : i % 3 === 0, i + 1));
        localStorage.setItem('g45tn_jour', '0'); localStorage.setItem('g45tn_pmin', '0.6'); localStorage.setItem('g45tn_conf', 'mf');
        window._g45SanteActive = () => false; await g45TnLancer(); const R1 = window._g45TnRun.res;
        window._g45SanteActive = () => true; await g45TnLancer(); const R2 = window._g45TnRun.res;
        window.fetch = sf; window._g45TnSaison = sv; window._g45SanteActive = sa;
        o.tnRun = (R1 && R1.r.length === 8 && R1.tot === 10 && R1.r[0].m.tn === 'Swiss Indoors Basel' && R1.r[1].m.tn === 'Swiss Indoors Basel'
          && R2 && R2.r.length === 10 && R1.r.every((x) => x.qui === 'a' && x.p >= 0.6)) || JSON.stringify({ n1: R1 && R1.r.length, t1: R1 && R1.tot, n2: R2 && R2.r.length, p: R1 && R1.r.map((x) => x.m.tn + ' ' + x.qui + ' ' + x.pc) });
      } catch (e) { o.tnRun = 'erreur : ' + e.message; }
      /* 20261020s — Compétitions → Tennis : en-tête niveau / surface, grand drapeau sans photo, doubles repliés, 4 filtres, 🔮 au toucher (8 / jour) */
      try {
        const sav = window._g45TnAvisMatch, sa = window._g45SanteActive, t0 = new Date(Date.now() + 10 * 60e3).toISOString();
        const fl = { href: 'https://a.espncdn.com/i/teamlogos/countries/500/sui.png', alt: 'Switzerland' };
        localStorage.setItem('g45tph1_stanwawrinka', JSON.stringify({ u: '', t: Date.now() })); localStorage.setItem('g45tph1_martinlandaluce', JSON.stringify({ u: '', t: Date.now() }));
        const pl = (id, nom, rk, ha) => ({ id, homeAway: ha, curatedRank: { current: rk }, athlete: { id, displayName: nom, shortName: nom, flag: fl } });
        window._g45TennisResData = [{ id: 'ev1', name: 'Swiss Indoors Basel', groupings: [
          { grouping: { displayName: "Men's Singles" }, competitions: [{ id: 'tr1', date: t0, venue: { indoor: true, fullName: 'Basel, Switzerland' }, status: { type: { state: 'pre' } }, competitors: [pl('1', 'Stan Wawrinka', 145, 'home'), pl('2', 'Martin Landaluce', 71, 'away')] }] },
          { grouping: { displayName: "Men's Doubles" }, competitions: [{ id: 'tr2', date: t0, status: { type: { state: 'pre' } }, competitors: [{ homeAway: 'home', roster: { displayName: 'A / B' } }, { homeAway: 'away', roster: { displayName: 'C / D' } }] }] }] }];
        window._g45TennisResOffset = 0; window._g45TennisResFilter = 'all'; window._g45TennisMajorFilter = 'all';
        let box = document.getElementById('g45-tennis-res'); if (!box) { box = document.createElement('div'); box.id = 'g45-tennis-res'; document.body.appendChild(box); }
        _g45RenderTennisRes();
        const h1 = box.innerHTML, txt = box.textContent;
        const chips = [...box.querySelectorAll('button[onclick^="g45TennisResFilter"]')].map((b) => b.textContent).join(',');
        const dblCache = box.querySelector('[onclick^="g45TnDblTgl"]'), dblDiv = dblCache && dblCache.nextElementSibling;
        const tav = box.querySelector('.g45-tav'), grandDrap = tav && tav.querySelector('img:not(.g45-tfl)'), coin = tav && tav.querySelector('.g45-tfl');
        window._g45SanteActive = () => false; localStorage.removeItem('g45tn_av8');
        window._g45TnAvisMatch = async (m) => ({ m, qui: 'a', p: 0.61, pc: 61, conf: 'moyenne' });
        await g45TnResAvis(box.querySelector('[data-g45av="tr1"]'));
        const b1 = box.querySelector('[data-g45av="tr1"]').textContent, q1 = JSON.parse(localStorage.getItem('g45tn_av8')).n;
        delete window._g45TnResAv.tr1; localStorage.setItem('g45tn_av8', JSON.stringify({ d: _g45ymd(new Date()), n: 8 }));
        _g45RenderTennisRes(); await g45TnResAvis(box.querySelector('[data-g45av="tr1"]'));
        const b2 = box.querySelector('[data-g45av="tr1"]').textContent;
        window._g45TnAvisMatch = sav; window._g45SanteActive = sa; delete window._g45TnResAv.tr1; localStorage.removeItem('g45tn_av8'); box.remove();
        o.tnRes = (chips === 'Tous,ATP,WTA,Doubles' && /ATP 500/.test(txt) && /Salle/.test(txt) && /🇨🇭/.test(txt) && /N°145/.test(txt) && !/Australian Open/.test(txt)
          && /1 match de double/.test(txt) && dblDiv && dblDiv.style.display === 'none' && grandDrap && /sui\.png/.test(grandDrap.src) && coin && coin.style.display === 'none'
          && /Wawrinka 61 %/.test(b1) && q1 === 1 && /8 avis/.test(b2)) || JSON.stringify({ chips, b1, b2, q1, g: !!grandDrap, t: txt.slice(0, 300) });
      } catch (e) { o.tnRes = 'erreur : ' + e.message; }
      /* 20261020t — Rechercher un joueur (tennis) : boutons top Elo, nom → id ESPN (search/v2), saison ESPN, plus de Tavily / IA */
      try {
        const sf = window.fetch, sv = window._g45TnSaison, sp = window._g45TnProfil, sj = window._g45TnEloJ, an = new Date().getFullYear(), now = Date.now();
        window._g45TnEloJ = { atp: { janniksinner: ['Jannik Sinner', 2290, 2230, 2180, 2100], arthurfils: ['Arthur Fils', 1900, 1890, 1850, 0] }, wta: { arynasabalenka: ['Aryna Sabalenka', 2200, 2205, 2150, 2080] } };
        localStorage.removeItem('g45tnid1_arthurfils');
        window.fetch = async (u) => ({ ok: true, json: async () => (/search\/v2/.test(String(u)) ? { results: [{ contents: [{ uid: 's:850~a:3', displayName: 'Arthur Fils', link: { web: 'https://www.espn.com/tennis/player/_/id/3' } }] }] }
          : /athletes\/3$/.test(String(u)) ? { displayName: 'Arthur Fils', flag: { href: 'https://x/fra.png' } } : {}) });
        window._g45TnProfil = async () => ({ age: 22, main: 'droitier' });
        const M = (w, j, s) => ({ id: 'q' + j, t: now - j * 60e3, tr: 'Open ' + j,   /* 20270102a : minutes et non jours (le 2 janvier, 7 matchs tombaient dans l'année d'avant) */ sf: s, w, an: 'Adv ' + j, sc: '6-4 6-4' });
        window._g45TnSaison = async (lg, id) => id === '3' ? [M(true, 1, 'salle'), M(false, 2, 'dur'), M(true, 3, 'dur'), M(true, 4, 'terre'), M(true, 5, 'dur'), M(true, 6, 'dur'), M(false, 7, 'dur'), Object.assign(M(true, 8, 'dur'), { an: 'Bye' })] : [];
        const box = document.createElement('div'); document.body.appendChild(box);
        await loadTennisSaisons(box, 'TENNIS');
        const barre = box.textContent;
        /* 20261020u : classement par surface (Elo) sous la recherche */
        const Lt = _g45TcListe(window._g45TnEloJ, 'atp', 'terre'), Lg = _g45TcListe(window._g45TnEloJ, 'atp', 'gazon');
        const tc = box.querySelector('#g45tc-corps'); g45TcTgl(box.querySelector('[onclick^="g45TcTgl"]')); g45TcSet('sf', 'terre');
        const tcT = tc ? tc.textContent : '';
        const tcOk = tc && tc.style.display === 'block' && /Jannik Sinner/.test(tcT) && /général 1er/.test(tcT) && Lt.length === 2 && Lt[0].nom === 'Jannik Sinner' && Lt[0].e === 2180 && Lg.length === 1 && Lg[0].d === 0;
        await searchTennisPlayer('Arthur Fils');
        g45TjSf('dur'); const tSf = box.textContent; g45TjSf('tout');
        const t = box.textContent, id = JSON.parse(localStorage.getItem('g45tnid1_arthurfils') || '{}').id;
        const an1 = new Date(now - 60e3).getFullYear();   /* 20270101d : le 1er janvier, « hier » est dans l'année d'avant */
        const Cc = _g45TjCalc([M(true, 1, 'dur'), { t: new Date(an1 - 1, 5, 1).getTime(), w: false, sf: 'dur' }], an1);
        window.fetch = sf; window._g45TnSaison = sv; window._g45TnProfil = sp; window._g45TnEloJ = sj; box.remove(); localStorage.removeItem('g45tnid1_arthurfils');
        o.tnJoueur = (tcOk && /Sinner/.test(barre) && /Sabalenka/.test(barre) && !/Paire/.test(barre) && id === '3' && /Arthur Fils/.test(t) && /22 ans/.test(t) && /N°2 Elo ATP/.test(t)
          && /5victoires/.test(t.replace(/\s/g, '')) && /71 %/.test(t) && /Salle/.test(t) && /bat Adv 1/.test(t) && /voir les 7 matchs/.test(t) && !/Tavily|Stats issues du web/.test(t)
          && !/Bye/.test(t) && /4-6 4-6/.test(t) && /Global/.test(t) && /Terre battue/.test(t) && /Derniers matchs · Dur/.test(tSf) && /3victoires2défaites60%/.test(tSf.replace(/\s/g, '')) && Cc.L.length === 1 && Cc.p === 100) || JSON.stringify({ tcOk, id, t: t.slice(0, 400), tSf: tSf.slice(-400) });
      } catch (e) { o.tnJoueur = 'erreur : ' + e.message; }
      /* 20261021a — score tennis ESPN avec tie-breaks « 6-7 (4-7) 7-6 (7-3) 7-5 » (sondé par Antoine) */
      try {
        const a = _g45TnScore('(21) Arthur Fils (FRA) bt Ignacio Buse (PER) 6-7 (4-7) 7-6 (7-3) 7-5'), b = _g45TnScore('(9) Arthur Fils (FRA) bt (5) Andrey Rublev (RUS) 6-2 7-6 (7-2)');
        const S = _g45TnSets(a, true);
        o.tnScore = (a === '6-7(4) 7-6(3) 7-5' && b === '6-2 7-6(2)' && S && S.length === 3 && S[0].tb && S[1].tb && !S[2].tb) || JSON.stringify({ a, b, S });
      } catch (e) { o.tnScore = 'erreur : ' + e.message; }
      /* 20261021b — Tendances → Tennis : score en direct « 🔴 6-4 3-2 · 2e set », meneur du set en gras */
      try {
        const m = { st: 'in', a: { n: 'Leylah Fernandez' }, b: { n: 'Aliaksandra Sasnovich' }, sa: [6, 3], sb: [4, 2] };
        const sc = _g45TnScoreLv(m).replace(/<[^>]+>/g, ''), nm = _g45TnNomsLv(m), sc0 = _g45TnScoreLv({ st: 'in', a: m.a, b: m.b, sa: [], sb: [] }).replace(/<[^>]+>/g, '');
        o.tnLv = (sc === '🔴 6-4 3-2 · 2e set' && /<b>Leylah Fernandez<\/b>/.test(nm) && sc0 === '🔴 en cours') || JSON.stringify({ sc, nm, sc0 });
      } catch (e) { o.tnLv = 'erreur : ' + e.message; }
      /* 20261021d — critères : doublé / duo-trio buteurs / double chance, match précédent, feuille de match (tirs, mi-temps, 1er but, cartons) */
      try {
        const S = window._g45CrS, P = window._g45CrPasse, sv = { nom: S.nom, ctx: S.ctx, jl: S.jl, fid: S.fid };
        S.nom = 'TestFC'; S.ctx = null; S.jl = { p1: { d: { '2026-09-01': { g: 2, a: 0 } } }, p2: { d: { '2026-09-01': { g: 1, a: 1 } } } }; S.fid = { TestFC: { '2026-09-01': 'E1' } };
        const F = _g45CrFeuille({ header: { competitions: [{ competitors: [{ id: '1', homeAway: 'home', linescores: [{ displayValue: '1' }, { displayValue: '0' }] }, { id: '2', homeAway: 'away', linescores: [{ displayValue: '0' }, { displayValue: '3' }] }] }] },
          boxscore: { teams: [{ team: { id: '2' }, statistics: [{ name: 'totalShots', displayValue: '18' }, { name: 'shotsOnTarget', displayValue: '7' }, { name: 'wonCorners', displayValue: '6' }, { name: 'yellowCards', displayValue: '0' }, { name: 'redCards', displayValue: '0' }] },
            { team: { id: '1' }, statistics: [{ name: 'totalShots', displayValue: '16' }, { name: 'shotsOnTarget', displayValue: '8' }, { name: 'wonCorners', displayValue: '3' }, { name: 'yellowCards', displayValue: '2' }, { name: 'redCards', displayValue: '0' }] }] },
          keyEvents: [{ scoringPlay: true, team: { id: '1' } }, { scoringPlay: true, team: { id: '2' } }] });
        localStorage.setItem('g45crf1_E1', JSON.stringify(F));
        const m = ['2026-09-01', 1, 3, 1]; m.pr = 'd'; const m2 = ['2026-09-01', 0, 3, 1]; m2.pr = 'v';
        const R = [P({ jo: 'p1', jm: 'dbl' }, m), !P({ jo: 'p1', jm: 'tri' }, m), P({ jo: 'p1', jo2: 'p2', jx: 'c25', jm: 'but' }, m), !P({ jo: 'p1', jo2: 'p2', jx: 'c35', jm: 'but' }, m),
          !P({ jo: 'p1', jo2: 'p2', jx: 'un', jm: 'tri' }, m), P({ jo: 'p1', jo2: 'p2', jx: 'cha', jm: 'but' }, m), P({ pm: 'd' }, m), !P({ pm: 'v' }, m),
          P({ fs: 'ov', FL: 30.5 }, m), !P({ ts: 'un', TSL: 15.5 }, m), P({ mt: 'mene' }, m), P({ mp: 'oui' }, m), P({ bo: 'cae', BL: 1.5 }, m), !P({ mp: 'oui' }, m2), P({ ts: 'ov', TSL: 17.5 }, m2)];
        /* 20261024b : buts par mi-temps (3-1, 1-0 à la pause → 1re MT 1 but, 2e MT 3 buts) ; ligne ronde égalée = remboursé (non compté) */
        const C = window._g45CrCalc;
        { const e = window._g45Nhl1N2(1.459, 2.80, 4.0); R.push(!!e && e.h === 1.72 && e.n === 4.07 && e.a === 3.66 && window._g45Nhl1N2(1.5, 0, 4) === null); }   /* 20261031x : 1N2 NHL 60 min estimé (Florida / Winnipeg) */
        { const lj = window._g45SerLegsJ && window._g45SerLegsJ('✈️ Perdant'); R.push(!!lj && lj.res === 'per'); }   /* 20261031n : carte « Perdant » calculable */
        /* 20261031m : hockey, perdu 3-4 en prolongation (m[4] = 1) → Défaite ❌ (temps réglementaire = nul), Perdant ✅ ; perdu 1-3 en 60 min → les deux ✅ */
        { const ot = ['2026-10-10', 1, 3, 4, 1], rg = ['2026-10-12', 1, 1, 3, 0]; R.push(!P({ res: 'def' }, ot), P({ res: 'per' }, ot), P({ res: 'def' }, rg), P({ res: 'per' }, rg), !P({ res: 'per' }, ['2026-10-14', 1, 4, 3, 1])); }
        /* 20261106m : ⏱️ tiers-temps — 4-3 (2-0, 1-2, 1-1) */
        { const rw = ['2026-10-10', 1, 4, 3, 0, 0, 'x', null, null, null, null, null, null, [[2, 0], [1, 2], [1, 1]]];
          R.push(P({ tq: '1', tqr: 'e' }, rw), !P({ tq: '2', tqr: 'e' }, rw), P({ tq: '2', tqr: 'an' }, rw), P({ tq: '3', tqr: 'n' }, rw), P({ tq: '2', tqo: 'ov', TQL: 2.5 }, rw), !P({ tq: '2', tqo: 'un', TQL: 2.5 }, rw),
            !P({ tq: '1', tqb: 'oui' }, rw), P({ tq: '3', tqb: 'oui' }, rw), P({ tqm: '2' }, rw), !P({ tqm: 'p' }, rw), !P({ tqm: '1' }, rw), C({ tq: '1', tqr: 'e' }, [['2026-10-10', 1, 4, 3, 0]]).n === 0, C({ tq: '1', tqr: 'e' }, [rw]).ok === 1);
          /* 20261106v : 1er but du tiers — rw ms[14] absent : tiers 1 (2-0) déduit 'e', tiers 2 (1-2) inconnu → non compté ; avec ms[14] */
          const rw2 = rw.slice(); rw2[14] = ['e', 'a', 'x'];
          R.push(P({ tq: '1', tqp: 'e' }, rw), C({ tq: '2', tqp: 'e' }, [rw]).n === 0, P({ tq: '2', tqp: 'a' }, rw2), !P({ tq: '2', tqp: 'e' }, rw2), P({ tq: '3', tqp: 'x' }, rw2)); }
        R.push(P({ m1: 'ov', M1L: 0.5 }, m), !P({ m1: 'ov', M1L: 1.5 }, m), P({ m1: 'un', M1L: 1.5 }, m), P({ m2: 'ov', M2L: 2.5 }, m), !P({ m2: 'un', M2L: 2.5 }, m),
          C({ m1: 'ov', M1L: 1 }, [m]).n === 0, C({ m1: 'ov', M1L: 0.5 }, [m]).ok === 1, C({ m2: 'ov', M2L: 3 }, [m]).n === 0, C({ m2: 'un', M2L: 3.5 }, [m]).ok === 1);
        /* 20261024c : lignes rondes partout — 3-1 : Over 4 seul = remboursé (non compté) ; Over 4 + Victoire = compté, gagné ; Over 4 + Défaite = perdu */
        const v1 = C({ ou: 'ov', L: 4 }, [m]), v2 = C({ ou: 'ov', L: 4, res: 'vic' }, [m]), v3 = C({ ou: 'ov', L: 4, res: 'def' }, [m]);
        R.push(v1.n === 0, v2.n === 1 && v2.ok === 1, v3.n === 1 && v3.ok === 0, C({ te: 'un', TL: 3 }, [m]).n === 0, C({ ad: 'ov', AL: 0.5 }, [m]).ok === 1, !P({ ou: 'un', L: 3 }, m));
        /* 20261024d : lignes asiatiques — 3-1 : Over 3,75 = ½ gagné (n 0,5 ok 0,5) ; Under 3,75 = ½ perdu ; Over 4,25 = ½ perdu ; Over 2,75 = gagné ;
           handicap −1,75 = ½ gagné ; −2,25 = ½ perdu ; nul 1-1 avec +0,25 = ½ gagné, avec −0,25 = ½ perdu */
        const q = (cc, mm) => { const r = C(cc, [mm]); return r.n + '|' + r.ok; }, mn = ['2026-09-01', 1, 1, 1];
        R.push(q({ ou: 'ov', L: 3.75 }, m) === '0.5|0.5', q({ ou: 'un', L: 3.75 }, m) === '0.5|0', q({ ou: 'ov', L: 4.25 }, m) === '0.5|0', q({ ou: 'ov', L: 2.75 }, m) === '1|1',
          q({ ha: 'on', HAL: -1.75 }, m) === '0.5|0.5', q({ ha: 'on', HAL: -2.25 }, m) === '0.5|0', q({ ha: 'on', HAL: 0.25 }, mn) === '0.5|0.5', q({ ha: 'on', HAL: -0.25 }, mn) === '0.5|0',
          q({ ha: 'on', HAL: 0 }, mn) === '0|0', q({ ha: 'on', HAL: 0.5 }, mn) === '1|1');
        localStorage.removeItem('g45crf1_E1'); Object.assign(S, sv);
        /* 20261021e — coupes d'Europe : Compétition = Coupe d'Europe / Les deux */
        const ouv = localStorage.getItem('g45_cr_open'); (window._g45Cr.ovTous = true);
        S.data.EuroFC = { t: Date.now(), lg: 'fra.1', tid: '1', ligue: 'Ligue 1', euEtat: 2, saisons: [{ an: 2026, ms: [['2026-08-01', 1, 1, 0]], eu: [['2026-09-17', 1, 2, 1, 0, 1, 'X', 'uefa.champions'], ['2026-10-01', 0, 0, 1, 0, 1, 'Y', 'uefa.champions']] }] };
        _g45CrHtml('EuroFC'); S.lieu = 'tout'; S.comp = 'E'; const HE = _g45CrHtml('EuroFC').replace(/<[^>]+>/g, ' '); S.comp = 'T'; const HT = _g45CrHtml('EuroFC').replace(/<[^>]+>/g, ' ');
        S.comp = 'L'; delete S.data.EuroFC; S.nom = ''; if (ouv == null) localStorage.removeItem('g45_cr_open'); else localStorage.setItem('g45_cr_open', ouv);
        R.push(/1\/2 · 50 %/.test(HE) && /coupes d'Europe/.test(HE), /2\/3 · 67 %/.test(HT));
        /* 20261021e : critères = premium (compte de plus de 30 jours sans soutien → verrou) */
        const uSv = window._g45User; window._g45User = { created_at: new Date(Date.now() - 60 * 864e5).toISOString() };
        (window._g45Cr.ovTous = true); const HP = _g45CrHtml('EuroFC'); window._g45User = uSv; if (ouv == null) localStorage.removeItem('g45_cr_open'); else localStorage.setItem('g45_cr_open', ouv); S.nom = '';
        R.push(/réservé premium/.test(HP) && !/Compétition/.test(HP));
        o.crPlus = (JSON.stringify(F) === JSON.stringify([16, 18, 8, 7, 1, 0, 'h', 3, 6, 2, 0]) && R.every(Boolean)) || JSON.stringify({ F, R });
      } catch (e) { o.crPlus = 'erreur : ' + e.message; }
      /* 20261031g — ↪️ transfert : saison sans match du joueur dans ce club → A (avec victoire) message ancien club ; B (joueur seul) ses matchs de l'ancien club */
      try {
        const S = window._g45Cr, ouv = localStorage.getItem('g45_cr_open'); S.ovTous = true;
        const m1 = ['2023-09-02', 1, 0, 0], m2 = ['2023-09-20', 0, 0, 0]; m1.jv = { mb: { g: 1, a: 0 } }; m2.jv = { mb: { g: 0, a: 1 } };
        S.jl.mb = { d: { '2026-08-20': { g: 1, a: 0 } }, n: 1, ai: { '2023': { club: 'PSG', ms: [m1, m2] } } };
        S.data.TrFC = { t: Date.now(), lg: 'esp.1', tid: '86', ligue: 'LaLiga', saisons: [{ an: 2026, ms: [['2026-08-20', 1, 2, 0]] }, { an: 2023, ms: [['2023-09-03', 1, 3, 0]] }] };
        S.lieu = 'tout'; S.comp = 'L';
        window._g45CrHtml('TrFC'); const cb = S.combos[S.a]; cb.jo = 'mb'; cb.jn = 'Mbappé'; cb.jm = ''; cb.res = 'vic';
        const HA = window._g45CrHtml('TrFC').replace(/<[^>]+>/g, ' ');
        cb.res = ''; const HB = window._g45CrHtml('TrFC').replace(/<[^>]+>/g, ' ');
        delete S.data.TrFC; delete S.jl.mb; S.nom = ''; if (ouv == null) localStorage.removeItem('g45_cr_open'); else localStorage.setItem('g45_cr_open', ouv);
        o.crTr = (/Mbappé n'était pas à TrFC \(PSG\)/.test(HA) && /1\/1 · 100 %/.test(HA) && /↪️ PSG/.test(HB) && /1\/2 · 50 %/.test(HB) && /2\/3 · 67 %/.test(HB) && !/n'était pas/.test(HB)) || (HA.slice(-600) + ' ||| ' + HB.slice(-600));
      } catch (e) { o.crTr = 'erreur : ' + e.message; }
      /* 20261031k — critères foot : archives GitHub d'abord (équipe, joueur, feuille d'équipe) ; non archivé → null (ESPN) */
      try {
        const X = window._g45CrArch; window._G45_ARCH_LG.push('zz.1');
        const E = await X.aEquipe('zz.1', '7', 2025), J = await X.aJoueur('zz.1', '9', 2025), N = await X.aEquipe('zz.1', '7', 2024), N2 = await X.aEquipe('fra.1x', '7', 2025);
        await X.aFeuilles('zz.1', '7', 2025); const S = window._g45Cr; window._G45_ARCH_LG.pop();
        window._G45_ARCH_LG.push('zzh', 'zzi'); const U = await X.aEquipeUS('hockey', 'zzh', '5', 2026), U2 = await X.aEquipeUS('hockey', 'zzi', '5', 2026), JX = await X.aJouUS('hockey', 'zzh', '5', 2026), JY = await X.aJouUS('hockey', 'zzi', '5', 2026); window._G45_ARCH_LG.splice(-2, 2);
        if (!(JX && JSON.stringify(JX.parMatch) === JSON.stringify({ H1: { g: { p1: 1 }, a: { p1: 1 }, p: { p1: 2 } }, H2: { a: { p1: 1 }, p: { p1: 1 } } }) && JSON.stringify(JX.pres.H1) === '["p1","p2"]' && JX.joueurs.p1.tot.p === 3 && !JX.joueurs.p3 && JY === null)) E.push('JOU ' + JSON.stringify([JX, JY]));
        if (JSON.stringify(U) !== JSON.stringify([['2025-10-10', 1, 3, 2, 1, 0, 'H1', null, null, null, null, null, null, null, null], ['2025-10-12', 0, 1, 5, 0, 0, 'H2', null, null, null, null, null, null, null, null]]   /* 20261106m : + tiers ms[13] */)   /* 20261103b : + handicap m[7] (absent ici) */ || U2 !== null || X.aSa('nhl', 0) == null) E.push('US ' + JSON.stringify([U, U2]));
        { const NL = await window._g45ArchLogNfl('77', 2025); if (!(NL && NL.gameLog.length === 2 && NL.gameLog[1].goals === 1 && NL.gameLog[1].assists === 2 && NL.gameLog[0].h === 0)) E.push('NFL ' + JSON.stringify(NL)); }
        { const NB = await window._g45ArchNbaGL('23', 2026); if (!(NB && JSON.stringify(NB.m) === JSON.stringify({ B1: [34, 28, 7, 9, 3, 0, 0, 0] }) && NB.e.B1[4] === 'BOS' && NB.e.B1[5] === 'vs' && NB.e.B1[6] === '110-100' && NB.e.B1[7] === 'W')) E.push('NBA ' + JSON.stringify(NB)); }
        { const SC = await window._g45RegNhlSecours('20192020', 'goals', 10, false, false); if (!(SC && SC.length === 2 && SC[0].id === 'p9' && SC[0].s.tot === 3 && SC[0].s.mj === 2 && SC[0].eq === 'COL' && SC[1].s.pire === 1)) E.push('SECNHL ' + JSON.stringify(SC)); }
        window._G45_ARCH_LG.push('zzr.1'); const RL = await window._g45ArchLogFoot('zzr.1', '9', 2025), RN = await window._g45ArchLogFoot('zz.1', '9', 2025); window._G45_ARCH_LG.pop();
        if (!(RL && RL.gameLog.length === 2 && RL.gameLog[0].e === 'E2' && RL.gameLog[0].h === 0 && RL.gameLog[1].goals === 2 && RL.gameLog[1].points === 3 && RL.gameLog[1].h === 1 && RN === null)) E.push('REG ' + JSON.stringify([RL, RN]));
        o.crArch = (JSON.stringify(E.map((m) => [m.d, m.dom, m.p, m.c, m.id])) === JSON.stringify([['2025-09-13', 1, 2, 1, 'E1'], ['2025-10-04', 0, 0, 0, 'E2']]) && J.gameLog.length === 1 && J.gameLog[0].goals === 1
          && N === null && N2 === null && S.fa.E1 && S.fa.E1[7] === 6 && S.fa.E2 === 0) || JSON.stringify({ E, J, N, N2, fa: S.fa });
      } catch (e) { o.crArch = 'erreur : ' + e.message; }
      /* 20261103n — 🏉 phases finales reconnues (ESPN ne les marque pas) : après la dernière journée complète, saison finie seulement */
      try {
        const P = window._g45CrRgPo, L = [], W = 7 * 864e5, t0 = Date.UTC(2024, 0, 6);
        for (let r = 0; r < 14; r++) for (let k = 0; k < 4; k++) L.push(['m' + r + k, 'e' + k, 'e' + (k + 4), t0 + r * W + k * 36e5]);
        L.push(['b1', 'e0', 'e1', t0 + 14 * W], ['b2', 'e2', 'e3', t0 + 14 * W + 864e5], ['f', 'e0', 'e2', t0 + 15 * W]);
        const R = P(L), L2 = L.map((x) => [x[0], x[1], x[2], Date.now() - 864e5 * 100 + (x[3] - t0) / 20]);
        const recent = L.map((x) => [x[0], x[1], x[2], Date.now() - 2 * 864e5]);
        o.rgPo = (JSON.stringify(Object.keys(R).sort()) === '["b1","b2","f"]' && Object.keys(P(recent)).length === 0 && Object.keys(P(L.slice(0, 56))).length === 0) || JSON.stringify({ R, L2: P(L2) });
      } catch (e) { o.rgPo = 'erreur : ' + e.message; }
      /* 20261103k — 🏉 critères rugby : feuille archivée (essais, points, titulaires), onglet Essais, classement de la ligue */
      try {
        const T = window._g45CrRgT, E = [];
        const F = T.rgFiche({ f: { h: 3, a: 0 }, st: { a: { n: 'A', k: 'h', s: { N: 9, TIT: 1 } } } });
        if (!(F && F.es === null && F.j.length === 1)) E.push('fiche muette ' + JSON.stringify(F));
        if (!(T.aSaRg('270559', 2025) === '2025-26' && T.aSaRg('180659', 2025) === '2026' && T.aSaRg('3', 2025) === '2025' && T.rgMois('270559', 2025)[0] === '2025-07' && T.rgMois('270559', 2025)[11] === '2026-06')) E.push('saisons');
        const X = await T.aJouRg('rugby', '270559', '25', 2025);
        if (!(X && JSON.stringify(X.es) === '{"R1":[2,1],"R2":[1,3]}' && JSON.stringify(X.parMatch.R1) === '{"t":{"p1":2},"pts":{"p1":10,"p2":10,"p4":10},"tit":{"p1":1,"p4":1},"ar":{"p1":1,"p2":1,"p4":1}}'
          && JSON.stringify(X.pres.R1) === '["p1","p2","p4"]' && X.joueurs.p1.tot.t === 3 && X.joueurs.p1.tot.pts === 15 && !X.joueurs.p3)) E.push('aJouRg ' + JSON.stringify(X));
        const N = await T.aJouRg('rugby', '270557', '25', 2025); if (N !== null) E.push('URC non archivé');
        const Q = {}; const ok = await T.rgLigue({ sp: 'rugby', lg: '270559', id: '25' }, Q); Q.etat = 2;
        if (!(ok && Q.D['25'] && Q.D['25'].saisons.length === 4 && Q.D['25'].saisons.every((s) => s.ms.length === 2) && JSON.stringify(Q.D['25'].saisons[0].ms[1].slice(1, 4)) === '[0,20,22]'
          && JSON.stringify(Q.D['25'].saisons[0].ms[1][13]) === '[1,3]' && Q.P.p1.L.length === 8 && Q.P.p5 === undefined && Q.eq.length === 2)) E.push('rgLigue ' + JSON.stringify({ ok, D: Q.D['25'], eq: Q.eq }));
        if (!(T.rgJOk({ jm: 't', jmin: '2' }, [0, 1, 2, 0, 1, 1]) && !T.rgJOk({ jm: 't', jmin: '2' }, [0, 1, 1, 0, 1, 1]) && T.rgJOk({ jm: 'pts', jmin: '9.5' }, [0, 1, 0, 10, 1, 1]) && !T.rgJOk({ jm: 'pts', jmin: '9.5', jsens: 'un' }, [0, 1, 0, 10, 1, 1]))) E.push('rgJOk');
        /* bloc : onglet Essais + tableau + classement des équipes */
        const S = window._g45Cr, ouv = localStorage.getItem('g45_cr_open'), tb = localStorage.getItem('g45_cr_tab'); S.ovTous = true;
        const C = { sp: 'rugby', lg: '270559', id: '25' };
        S.data.RgT = { t: Date.now(), lg: '270559', ligue: 'Top 14', saisons: Q.D['25'].saisons };
        S.cls['rugby|270559'] = Q; localStorage.setItem('g45_cr_tab', 'ess');
        window._g45CrHtml('RgT', C); const cb = S.combos[S.a]; cb.res = ''; cb.ess = '2';
        const H = window._g45CrHtml('RgT', C).replace(/<[^>]+>/g, ' ');
        if (!(/🏉 Essais/.test(H) && /4 ou \+ \(bonus offensif\)/.test(H) && /Essais équipe 2 ou \+/.test(H) && /1\/2 · 50 %/.test(H) && /4\/8 · 50 %/.test(H) && /Jouable en Cockpit \? — classement du championnat/.test(H) && /Op/.test(H))) E.push('bloc ' + H.slice(0, 900));
        cb.ess = ''; cb.esb = 'oui'; const H2 = window._g45CrHtml('RgT', C).replace(/<[^>]+>/g, ' ');
        if (!/2\/2 · 100 %/.test(H2)) E.push('les deux marquent ' + H2.slice(0, 600));
        delete S.data.RgT; delete S.cls['rugby|270559']; S.nom = ''; S.ctx = null; S.ovTous = false;
        if (ouv == null) localStorage.removeItem('g45_cr_open'); else localStorage.setItem('g45_cr_open', ouv);
        if (tb == null) localStorage.removeItem('g45_cr_tab'); else localStorage.setItem('g45_cr_tab', tb);
        o.crRg = E.length ? E.join(' ||| ') : true;
      } catch (e) { o.crRg = 'erreur : ' + e.message + ' ' + (e.stack || '').slice(0, 300); }
      /* 20261021f — panneau Saison en onglets : 🎯 Tirs (feuille de match g45crf1_), Buts par défaut */
      try {
        const sv = localStorage.getItem('g45_curseurs');
        localStorage.setItem('g45crf1_C1', JSON.stringify([15, 9, 6, 3, 1, 0, 'h', 7, 2, 1, 3])); localStorage.setItem('g45crf1_C2', JSON.stringify([11, 14, 4, 5, 0, 0, '', 4, 6, 2, 2]));
        const M = (id, dom) => ({ espnId: id, homeTeam: { name: dom ? 'Lyon' : 'Nice' }, awayTeam: { name: dom ? 'Nice' : 'Lyon' }, score: { fullTime: { home: 1, away: 0 } }, competition: { code: 'fra.1' } });
        const nous = (t) => t && t.name === 'Lyon';
        const e = _g45CursEtat(); e.tab = 'buts'; _g45CursSauver(e); const HB = _g45CursHtml([M('C1', 1), M('C2', 0)], nous, null, 'Lyon');
        e.tab = 'ti'; e.ti = { w: 'E', i: 3, s: 'A', on: true }; _g45CursSauver(e); const HT = _g45CursHtml([M('C1', 1), M('C2', 0)], nous, null, 'Lyon').replace(/<[^>]+>/g, ' ');
        if (sv == null) localStorage.removeItem('g45_curseurs'); else localStorage.setItem('g45_curseurs', sv); localStorage.removeItem('g45crf1_C1'); localStorage.removeItem('g45crf1_C2');
        /* Lyon : 15 tirs à domicile, 14 à l'extérieur → plus de 12,5 = 2/2 */
        o.cursTi = (/Nombre de buts/.test(HB) && /g45c-tabs/.test(HB) && /🎯 Tirs/.test(HB) && /Lyon : tirs/.test(HT) && /2\/2/.test(HT) && /Plus de 12,5/.test(HT)) || HT.slice(0, 400);
      } catch (e) { o.cursTi = 'erreur : ' + e.message; }
      /* 20261021k — filtre joueur hors foot : seuil 2+ (« +1,5 pointeur ») et compteur du combiné */
      try {
        localStorage.setItem('g45_jou_test', JSON.stringify({ parMatch: { E1: { p: { 9: 2 } }, E2: { p: { 9: 1 } } }, joueurs: { 9: { nom: 'Aho', tot: { p: 3 } } } }));
        _g45JouF = { cle: 'g45_jou_test', role: 'p', id: '9', nom: 'Aho', min: 2 };
        const a = _g45JouOk('E1'), b = _g45JouOk('E2'), c = _g45JouOk('E3'); _g45JouF.min = 1; const d = _g45JouOk('E2');
        _g45JouF = null; localStorage.removeItem('g45_jou_test');
        o.jouMin = (a === true && b === false && c === null && d === true && _g45JouOk('E1') === null) || JSON.stringify({ a, b, c, d });
      } catch (e) { o.jouMin = 'erreur : ' + e.message; }
      /* 20261017q — 🏠 / ✈️ pari par lieu + club du joueur (formulaire du mur et « Modifier ») */
      try {
        const C1 = _g45UfCompose('Edmonton Oilers', 'en forme', 'buteur', '2 points'), C2 = _g45UfCompose('', '', 'victoire', 'Victoire');
        const D1 = _g45UfDecoupe(C1), D2 = _g45UfDecoupe('🏠/✈️ victoire'), D3 = _g45UfDecoupe('🏠 victoire+under 3.5');
        await new Promise(r => setTimeout(r, 1600));
        const n0 = state.u.length;
        document.getElementById('u-type-joueur').click(); await new Promise(r => setTimeout(r, 50));
        const vis = document.getElementById('g45uf-club-u').style.display !== 'none';
        document.getElementById('u-name').value = 'Testeur Joueur'; document.getElementById('u-club').value = 'Edmonton Oilers';
        document.getElementById('u-pdom').value = 'buteur'; document.getElementById('u-pext').value = 'buteur'; document.getElementById('u-note').value = '';
        addUnit();
        const nu = state.u[state.u.length - 1];
        const okAdd = state.u.length === n0 + 1 && nu.club === 'Edmonton Oilers' && nu.note === 'Edmonton Oilers 🏠/✈️ buteur' && _g45UClub(nu) === 'Edmonton Oilers';
        editUnit(state.u.length - 1);
        const okEd = document.getElementById('edit-unit-club').value === 'Edmonton Oilers' && document.getElementById('edit-unit-pdom').value === 'buteur' && document.getElementById('edit-unit-note').value === '';
        document.getElementById('edit-unit-pext').value = 'passe'; saveEditUnit();
        const okSv = nu.note === 'Edmonton Oilers 🏠 buteur ✈️ passe' && _g45UClub({ type: 'joueur', note: 'Tampa Bay Lightning · ok 🏠 x' }) === 'Tampa Bay Lightning';
        state.u.pop(); document.getElementById('u-type-club').click(); try { save(); } catch (e) {}
        o.ufLieu = (C1 === 'Edmonton Oilers · en forme 🏠 buteur ✈️ 2 points' && C2 === '🏠/✈️ victoire' && D1.dom === 'buteur' && D1.ext === '2 points' && D1.avant === 'Edmonton Oilers · en forme'
          && D2.dom === 'victoire' && D2.ext === 'victoire' && D3.dom === 'victoire+under 3.5' && D3.ext === '' && okAdd && okEd && okSv && vis) || JSON.stringify({ vis, C1, C2, D1, D2, D3, okAdd, okEd, okSv, note: nu && nu.note });
      } catch (e) { o.ufLieu = 'erreur : ' + e.message; }
      /* 20261017s — Agenda gardé jusqu'au prochain match : 2e ouverture sans relecture */
      try {
        const elc = document.getElementById('cal-content'); let nc = 0;
        const mo = new MutationObserver(() => { if (/Chargement du calendrier|Tes matchs arrivent/.test(elc.textContent)) nc++; }); mo.observe(elc, { childList: true, subtree: true });
        try { await window._g45AgOp('del'); } catch (e) {} elc.removeAttribute('data-g45agc');   /* 20261029z2 : un test Cockpit a pu relire l'Agenda avant */
        await loadCalendrier(); const n1 = nc; await loadCalendrier(); const n2 = nc; mo.disconnect();
        o.agCache = (!!loadCalendrier._g45Cache && n1 >= 1 && n2 === n1) || JSON.stringify({ w: !!loadCalendrier._g45Cache, n1, n2 });
      } catch (e) { o.agCache = 'erreur : ' + e.message; }
      /* 20261017y — secours ESPN posé */
      o.espSec = (typeof window._g45EspnSecoursLire === 'function') || 'absent';
      try {
        const st = { u: [{ n: 'PSG', sport: '⚽' }, { n: 'Arsenal', sport: '⚽' }] };
        const r1 = _g45FavAppliquer(st, { n: 'Paris Saint-Germain', sport: '⚽' }, false);
        const r2 = _g45FavAppliquer(st, { n: 'Portugal', sport: '⚽', logo: 'x.png' }, false);
        const r3 = _g45FavAppliquer({ u: [{ n: 'A' }] }, { n: 'Portugal' }, true);
        o.fav = (r1 === 'deja' && r2 === 'ajout' && r3 === 'plein' && st.u.length === 3 && st.u[0].n === 'Portugal' && st.u[1].n === 'PSG' && st.fav === 'Portugal' && typeof g45FavChoisir === 'function') || JSON.stringify({ r1, r2, r3, u: st.u.map(x => x.n), f: st.fav });
      } catch (e) { o.fav = 'erreur : ' + e.message; }
      try { o.agAtt = (/g45ag-gris/.test(window._g45AgAttenteHtml()) && /Tes matchs arrivent/.test(window._g45AgAttenteHtml())) || 'rendu'; } catch (e) { o.agAtt = 'erreur : ' + e.message; }
      /* 20261015g — menu « + » en PORTRAIT : il doit s'ouvrir avec une vraie hauteur (le calage paysage l'écrasait à 17 px). */
      try {
        const pm = document.getElementById('plus-menu');
        togglePlusMenu(); pm.style.display = 'block'; await new Promise(r => setTimeout(r, 100));
        const hpm = pm.getBoundingClientRect().height;
        o.plusp = (hpm > 100 && !pm.style.getPropertyValue('top')) || ('hauteur ' + hpm + ' top ' + pm.style.top);
        pm.style.display = 'none';
      } catch (e) { o.plusp = 'erreur : ' + e.message; }
      try {
        /* 20261014e : bouton vidéo de la méthode montante dans la barre du Cockpit. */
        window._g45VidCockpitPoser();
        const bv = document.querySelector('#sub-strat > details > summary .g45-vid-cp');
        let ok = !!bv;
        if (bv) { bv.click(); const v = document.querySelector('#g45-video video source'); ok = !!v && /bet45-cockpit\.mp4/.test(v.getAttribute('src')) && !document.querySelector('#sub-strat > details').open; g45VideoFermer(); }
        o.vidcp = ok || 'bouton absent ou mauvaise vidéo';
      } catch (e) { o.vidcp = 'erreur : ' + e.message; }
      o.tkBan = (!!document.querySelector('#pc-note') === !!document.querySelector('.g45-tk-ban')) || 'encadré absent';   /* 20261013t */
      /* 20261013s — Tendances : bloc « Stats et bookmakers en désaccord » + fiabilité à part */
      try {
        const sp0 = _G45_TR.sp, r0 = _G45_TR.res, mi0 = _G45_TR.min; _G45_TR.min = 0;
        try { localStorage.setItem('g45tr_vue', 'perso'); } catch (e) {}   /* 20261020c : écran « Tendances perso » */
        g45TrSport('foot');
        const d0 = new Date(Date.now() - 6 * 3600e3).toISOString();
        const mD = { m: 'Viking FK ou nul', p: 0.61, fair: 0.13, n: 20, faits: ['Viking FK invaincu'], desac: 1, gap: null, ev: null };
        const mS = { m: 'Les deux marquent', p: 0.65, n: 20, faits: ['Galatasaray marque'], gap: null, ev: null };
        _G45_TR.res = [{ m: mD, hN: 'Viking FK', aN: 'Bayern', when: '21:00', slug: 'uefa.champions', id: 'xd1', deco: {}, d: d0 },
                       { m: mS, hN: 'Galatasaray', aN: 'Barcelona', when: '21:00', slug: 'uefa.champions', id: 'xd2', deco: {}, d: d0 }];
        loadTendancesTab();
        const t = document.getElementById('t-tend').innerHTML, prem = _g45AccesPremium() === true;
        const iD = t.indexOf('EN DÉSACCORD'), iV = t.indexOf('Viking FK ou nul'), iG = t.indexOf('Les deux marquent');
        const L = _g45TrSuivLire(), eD = L.filter(x => x.id === 'xd1')[0];
        if (eD) eD.r = 1; localStorage.setItem('g45suivtend1', JSON.stringify(L));
        const fi = _g45TrFiabHtml();
        /* 20261014m : cases Stats / Bookmakers sur chaque carte (pas en double dans le bloc désaccord), « pas de cote » sans cote ; 14n : plus de « cote à vérifier » / « % estimée » en haut à droite */
        o.trCases = ((t.match(/g45tr-cases/g) || []).length === 1 && /pas de cote/.test(t.slice(0, iD)) && !/marge retirée\) :/.test(t) && !/cote à vérifier|estimée</.test(t)) || 'cases : ' + (t.match(/g45tr-cases/g) || []).length;
        o.trDesac = (iD > 0 && iV > iD && iG > 0 && iG < iD && /13%/.test(t.slice(iD)) && eD && eD.d === 1 && eD.f === 0.13 && /En désaccord/.test(fi) && /1 \/ 1/.test(fi))
          || JSON.stringify({ iD, iV, iG, eD, fi: fi.slice(0, 200) });
        _G45_TR.sp = sp0; _G45_TR.res = r0; _G45_TR.min = mi0;
        localStorage.setItem('g45suivtend1', JSON.stringify(_g45TrSuivLire().filter(x => !/^xd/.test(x.id))));
      } catch (e) { o.trDesac = 'erreur : ' + e.message; }
      /* 20261013j — NFL : lignes ESPN (details « JAX -3 », overUnder), marchés points / handicap, fiabilité */
      try {
        const ev = { competitions: [{ competitors: [{ homeAway: 'home', team: { abbreviation: 'JAX' } }, { homeAway: 'away', team: { abbreviation: 'HOU' } }],
          odds: [{ details: 'JAX -3', overUnder: 42.5 }] }] };
        const li = _g45TrUsLignes(ev);
        const HL = [{ p: 30, c: 20 }, { p: 17, c: 20 }, { p: 24, c: 23 }, { p: 35, c: 10 }], AL = [{ p: 10, c: 27 }, { p: 21, c: 24 }, { p: 28, c: 24 }];
        const M = _g45TrUsBuild(HL, AL, 'Jaguars', 'Texans', null, li);
        const g = n => M.filter(m => m.m === n)[0];
        const hc = g('Handicap Jaguars -3'), ov = g('+ de 42,5 points');
        o.trUs = (li.tot === 42.5 && li.fav === 'h' && li.hc === 3 && hc && Math.abs(hc.p - (2 / 4 + 1 / 3) / 2) < 1e-9
          && ov && Math.abs(ov.p - (3 / 4 + 2 / 3) / 2) < 1e-9 && _g45TrSuivType('Handicap Jaguars -3', 'Jaguars', 'Texans') === 'hc1:3'
          && _g45TrSuivJuge('hc1:3', 27, 20) === true && _g45TrSuivJuge('hc1:3', 23, 20) === false && _g45TrSuivType('- de 42,5 points', 'a', 'b') === 'un42.5'
          && _g45TrSuivJuge('un42.5', 20, 20) === true) || JSON.stringify({ li, M: M.map(m => m.m + ' ' + m.p) });
      } catch (e) { o.trUs = 'erreur : ' + e.message; }
      /* 20261013n — guide de bienvenue (5 écrans) + bloc pourboire sous « Mon compte » (bet45) */
      try {
        const U0 = window._g45User; window._g45User = { id: 't', created_at: new Date(Date.now() - 18 * 864e5).toISOString() };
        let ok5 = true; for (let i = 0; i < 5; i++) { g45GuideOuvrir(i); const t = (document.getElementById('g45-guide') || {}).innerText || ''; if (!t || /undefined|NaN/.test(t)) ok5 = false; }
        const fin = /Choisir mon club/.test(document.getElementById('g45-guide').innerText);
        g45GuideFermer(); const vu = localStorage.getItem('g45_guide_vu') === '1' && !document.getElementById('g45-guide');
        localStorage.removeItem('g45_guide_vu');
        const c = document.createElement('div'); c.id = 'g45-bloc-compte'; document.getElementById('t-outils').appendChild(c);
        const sa = window._g45SanteActive; window._g45SanteActive = () => false; _g45SanteActive = window._g45SanteActive;
        _g45GuideOutilsPoser(); const g = document.getElementById('g45-bloc-guide'), gt = g ? g.innerText : '';
        window._g45SanteActive = sa; _g45SanteActive = sa; if (g) g.remove(); c.remove();
        if (U0 === undefined) delete window._g45User; else window._g45User = U0;
        o.guide = (ok5 && fin && vu && /encore 12 jours/.test(gt) && /Laisser un pourboire/.test(gt) && /Comment ça marche/.test(gt)) || JSON.stringify({ ok5, fin, vu, gt: gt.slice(0, 200) });
      } catch (e) { o.guide = 'erreur : ' + e.message; }
      /* 20261008u : assistant du Bilan — faits calculés (profit, ROI, groupes) et volet posé sous la barre des filtres. */
      try {
        const L = [{ n: 'PSG', sport: '⚽', type: 'Victoire', cote: 1.5, m: 20, win: true, date: '2026-10-05', domicile: 'dom', b: 'x' },
          { n: 'PSG', sport: '⚽', type: 'Over 2.5', cote: 1.8, m: 10, win: false, date: '2026-10-02', domicile: 'ext', b: 'x' },
          { n: 'Avalanche', sport: '🏒', type: 'Vainqueur', cote: 2, m: 10, win: true, isFreebet: true, date: '2026-09-20', b: 'x' }];
        const F = _g45BilIaFaits(L);
        o.bilIa = /TOTAL \(paris réglés\) : 3 paris, 2 gagnés \(67 %\), profit \+10\.00 €, ROI 33\.3 %/.test(F) && /- over : 1 paris/.test(F) && /- domicile : 1 paris/.test(F)
          && typeof g45BilIaEnvoyer === 'function' && typeof g45BilIaBasculer === 'function' ? true : F.slice(0, 200);
      } catch (e) { o.bilIa = 'erreur : ' + e.message; }
      /* 20261002l — accueil par sport : tuiles, filtre, NRL séparée du rugby */
      try {
        const sU = state.u, sA = state.a;
        state.u = [{ n: 'Paris Saint-Germain', sport: '⚽' }, { n: 'Lyon', sport: '⚽' }, { n: 'HC Sotchi', sport: '🏒' }, { n: 'Stade Toulousain', sport: '🏉' }, { n: 'Penrith Panthers', sport: '🏉🇦🇺' }];
        state.a = [{ n: 'Paris Saint-Germain', win: true, m: 10, cote: 2 }, { n: 'HC Sotchi', win: false, m: 1, cote: 2 }];
        window.Chart = window.Chart || function () { return { destroy() {}, update() {}, data: { datasets: [] }, options: {} }; };
        g45AccChoisir(''); try { render(); } catch (e) {} _g45AccRegrouper();
        const nbT = document.querySelectorAll('#g45-acc-zone [data-k]').length;
        const vis = () => [...document.querySelectorAll('.g45-murcard')].filter(c => c.style.display !== 'none').map(c => c.dataset.nom);
        const v0 = vis().length, txt = (document.getElementById('g45-acc-zone') || {}).innerText || '';
        g45AccChoisir('⚽'); const vf = vis(); g45AccChoisir('🏉🇦🇺'); const vn = vis(); g45AccChoisir('');
        /* 20261102b : sélecteur 🛡️ Équipes / 👤 Joueurs (seulement si le sport a les deux) */
        try { state.u.push({ n: 'Erling Haaland', sport: '⚽', type: 'joueur' }); try { render(); } catch (e) {} localStorage.removeItem('g45_mur_ej_⚽'); g45AccChoisir('⚽');
          const ej0 = vis().join(), b0 = (document.querySelector('#g45-acc-zone .g45-ej') || {}).innerText || ''; g45MurEJ('⚽', 'j'); const ej1 = vis().join(); g45MurEJ('⚽', 'e');
          g45AccChoisir('🏉🇦🇺'); const ej2 = !document.querySelector('#g45-acc-zone .g45-ej'); g45AccChoisir(''); state.u.pop(); localStorage.removeItem('g45_mur_ej_⚽');
          o.murEJ = (ej0 === 'Paris Saint-Germain,Lyon' && /Équipes \(2\)/.test(b0) && /Joueurs \(1\)/.test(b0) && ej1 === 'Erling Haaland' && ej2) || JSON.stringify({ ej0, b0, ej1, ej2 }); } catch (e) { o.murEJ = 'erreur : ' + e.message; }
        /* 20261102s : 🏀 texte d'un pari joueur NBA (Calculer mes séries) */
        try { const f = window._g45SerNbaPariT, a = f('reb + passes plus de 14,5'), b = f('25 points ou plus'), c = f('Victoire + points plus de 20,5');
          o.serNba = (a && a.k.join() === 'REB,AST' && a.L === 14.5 && a.s === 'ov' && b && b.L === 24.5 && c === null) || JSON.stringify({ a, b, c }); } catch (e) { o.serNba = 'erreur : ' + e.message; }
        /* 20261103g : 💾 taille du dépôt d'archives (seuils 70 / 90 % de 1 Go) */
        try { const T = window._g45ArchTailleT, a = T.etat({ ko: 231410 }), b = T.etat({ ko: 760000 }), c = T.etat({ ko: 960000 });
          o.archTaille = (a.n === 0 && a.p === 22 && b.n === 1 && c.n === 2 && /226 Mo/.test(T.bloc({ t: Date.now(), ko: 231410 }))) || JSON.stringify({ a, b, c }); } catch (e) { o.archTaille = 'erreur : ' + e.message; }
        /* 20261104h : 🏁 monde du Cockpit (interrupteur, bouton, tableau de bord) */
        try { const sb = state.b, su = state.u, sa = state.a, sh = state.h, so = state.ckOn;
          state.b = { a: '1000' }; state.a = []; state.h = []; delete state.ckOn; window._g45CkPoser();
          const nb0 = document.getElementById('g45-ni-ck'); window.g45CkOuvrir(nb0); const vt = (document.getElementById('ck-vit') || {}).innerText || '';   /* 20261106a : bouton visible + vitrine */
          const off = !window._g45CkActif() && nb0 && nb0.style.display === '' && /Activer le Cockpit/.test(vt) && document.getElementById('ck-vit').style.display === '';
          state.a = [{ isS: true, n: 'Ck A', win: true, m: 10, cote: 2, date: new Date().toISOString().slice(0, 10) }]; window._g45CkPoser();
          const auto = window._g45CkActif() && document.getElementById('g45-ni-ck').style.display === '';
          state.u = [{ n: 'Ck A', s: '1', l: 8 }, { n: 'Ck B', s: '1', l: 1 }];
          try { localStorage.setItem('g45_ser_ouv', '1'); localStorage.setItem('g45_al_ouv', '1'); } catch (e) {}   /* 20261203n : listes ouvertes pour le contrôle */ window.g45CkOuvrir(document.getElementById('g45-ni-ck')); const tx = (document.getElementById('t-cockpit') || {}).innerText || '';
          const par0 = document.getElementById('t-bilan').parentNode;
          state.a = [{ isS: true, n: 'Ck A', win: true, m: 10, cote: 2, date: '2026-10-01', sport: '⚽', type: 'Victoire', b: 'x', id: 1 }, { isS: false, n: 'Simple Z', win: false, m: 5, cote: 2, date: '2026-10-02', sport: '⚽', type: 'Victoire', b: 'x', id: 2 }];
          window.g45CkOnglet('eng'); const eng = document.getElementById('ck-eng').contains(document.getElementById('sub-strat')) && document.getElementById('sub-strat').offsetParent !== null && document.getElementById('btn-cpit').style.display === 'none';
          window._g45CkPoser(); const engReste = document.getElementById('sub-strat').offsetParent !== null;   /* 20261104t : le contrôle régulier ne cache plus le formulaire */
          window.g45CkOnglet('bil'); const bil = document.getElementById('ck-bil').contains(document.getElementById('t-bilan')) && document.getElementById('t-bilan').offsetParent !== null;
          state.a.push({ isS: false, meth: 'fib', mp: 2, n: 'Fibo Y', win: false, m: 4, cote: 2, date: '2026-10-03', sport: '⚽', type: 'Victoire', b: 'x', id: 3, notes: '🐚 Fibonacci F2' });
          window.g45CkOnglet('arc'); const al = (document.getElementById('arch-list') || {}).innerText || ''; const arc = window._g45ArchCk === true && /Ck A/.test(al) && !/Simple Z/.test(al);
          window.g45BilMeth('fib'); const alF = (document.getElementById('arch-list') || {}).innerText || ''; const arcF = /Fibo Y/.test(alF) && !/Ck A/.test(alF) && /Fibonacci/.test((document.getElementById('g45-bil-meth') || {}).innerText || '');
          window.g45BilMeth('mont'); window.__arcMeth = arcF && !/Fibo Y/.test(al) && (window.filteredA ? true : true);
          showTab('t-dash', document.querySelector('button.ni[onclick*="t-dash"]')); const retour = document.getElementById('t-bilan').parentNode === par0 && window._g45ArchCk === false;
          showTab('t-cal', null); const ag = document.getElementById('ck-ag').contains(document.getElementById('t-cal')) && document.getElementById('ck-ag').style.display === '' && document.getElementById('t-cockpit').style.display !== 'none'
            && [...document.querySelectorAll('button.ni[onclick*="t-cal"]')].every((x) => x.style.display === 'none');
          window.g45CkOnglet('tr'); const tc0 = document.getElementById('t-compet'); const tr0 = document.getElementById('ck-tr').contains(tc0) && window._g45CompetCk === true && tc0.style.display === 'block' && /Trouver/.test(tc0.innerText || '');   /* 20261105s : #t-compet déplacé dans le Cockpit */
          window.g45LoiVue('eq'); const trEq = document.getElementById('ck-tr').contains(tc0) && /Pépites du jour/.test(document.getElementById('ck-loi').innerText || '') && !/Créer la carte/.test(document.getElementById('ck-loi').innerText || '');
          window.g45CkOnglet('tdb'); const tr = tr0 && trEq && !document.getElementById('ck-tr').contains(tc0) && window._g45CompetCk === false;
          /* 20261121d : 🔍 recherche dans 🃏 Mes cartes */
          try { const u0m = state.u; state.u = [{ n: 'Olympique Lyonnais', sport: '⚽', s: 5, l: 1 }, { n: 'Manchester City', sport: '⚽', s: 5, l: 3 }, { n: 'Erling Haaland', sport: '⚽', type: 'joueur', s: 4, l: 1, lc: { '|dom': 2 } }];
            window.g45CkOnglet('mc'); await new Promise(r => setTimeout(r, 50));
            const vis = () => [...document.querySelectorAll('#ulist .urow')].filter(r => r.style.display !== 'none').map(r => r.textContent);
            const barre = !!document.getElementById('g45-mc-q'); window.g45McCherche('lyo'); await new Promise(r => setTimeout(r, 20)); const v1 = vis();
            window.g45McVider(); window.g45McPuce('ser'); await new Promise(r => setTimeout(r, 20)); const v2 = vis();
            window.g45McPuce('tout'); const v3 = vis(); window.g45CkOnglet('tdb'); const v4 = [...document.querySelectorAll('#ulist .urow')].every(r => r.style.display !== 'none');
            state.u = u0m; try { render(); } catch (e) {}
            window.__mcRech = (barre && v1.length === 1 && /Lyonnais/.test(v1[0]) && v2.length === 2 && !v2.some(t => /Lyonnais/.test(t)) && v3.length === 3 && v4) || JSON.stringify([barre, v1.length, v2.length, v3.length, v4]);
          } catch (e) { window.__mcRech = 'erreur : ' + e.message; }
          /* 20261105r : 📊 Loi des séries (liste du robot simulée) */
          const LT = window._g45LoiT, tF = Date.now() + 5 * 3600e3; LT.LOI.d = { at: Date.now(), s: 5, L: [{ sp: 'basketball', lg: 'nba', ligue: 'NBA', eid: 'E9', t: tF, id: '16', eq: 'Loi Wolves', adv: 'Rockets', d: 1, lieu: 'dom', k: 'vq', lib: 'Vainqueur', pire: 4, cours: 4, n: 120, ok: 70, p: [3, 2, 2, 4, 2] },
            { sp: 'soccer', lg: 'fra.1', ligue: 'Ligue 1', eid: 'E8', t: tF, id: '7', eq: 'Ck A', adv: 'Lille', d: 0, lieu: 'tout', k: 'o15', lib: 'Plus de 1,5 buts', pire: 3, cours: 4, n: 150, ok: 110, p: [1, 3], qv: Date.UTC(2026, 7, 27, 18) }] }; LT.LOI.t = Date.now();
          LT.LOI.d.L.push({ sp: 'soccer', lg: 'fra.1', ligue: 'Ligue 1', eid: 'E7', t: tF, id: '8', eq: 'Deux Ratés FC', adv: 'Nice', d: 1, lieu: 'tout', k: 'v', lib: 'Victoire', pire: 3, cours: 2, n: 80, ok: 40, p: [3] });   /* 20261107p : 2 ratés en cours → caché */
          window.g45LoiVue('pep'); const tL = (document.getElementById('ck-loi') || {}).innerText || '';
          const cf3 = window.confirm; window.confirm = () => true; window.g45LoiCreer('E9', '16', 'vq', 'dom'); window.confirm = cf3;
          const uL = state.u.filter((x) => x.n === 'Loi Wolves')[0], tL2 = (document.getElementById('ck-loi') || {}).innerText || '';
          const loi = /Loi des séries/.test(tL) && !/Deux Ratés FC/.test(tL) && /🔥 4 \/ 4/.test(tL) && /Créer la carte/.test(tL) && /Engager/.test(tL) && /7 paliers/.test(tL) && /qualification le 27\/08/.test(tL) && document.getElementById('ck-loi').style.display === ''
            && !!uL && /vainqueur/.test(uL.note || '') && (tL2.match(/Engager/g) || []).length === 2;
          if (uL) state.u.splice(state.u.indexOf(uL), 1); window.__ckLoi = loi || JSON.stringify({ tL: tL.slice(0, 400), uL, tL2: tL2.slice(0, 300) });
          /* 20261106i : 🔎 Critères (index des équipes simulé) */
          { LT.LOI.ix = [['hockey', 'nhl', 'NHL', '6', 'Edmonton Oilers', ''], ['soccer', 'fra.1', 'Ligue 1', '167', 'Lyon', ''], ['soccer', 'fra.1', 'Ligue 1', '160', 'Paris Saint-Germain', '']]; LT.LOI.ixT = Date.now();
            window.g45LoiVue('cr'); const q0 = !!document.getElementById('g45-loi-q') && document.getElementById('ck-tr').style.display === 'none' && /Tes cartes/.test(document.getElementById('g45-loi-crl').innerText || '');
            window.g45LoiCrQ('edmo'); const l1 = /Edmonton Oilers/.test(document.getElementById('g45-loi-crl').innerText || '') && !/Lyon/.test(document.getElementById('g45-loi-crl').innerText || '');
            window.g45LoiCrChoix(0); const c1 = LT.LOI.cr && LT.LOI.cr.ctx && LT.LOI.cr.ctx.id === '6' && LT.LOI.cr.ctx.sp === 'hockey' && /Tes crit/.test(document.getElementById('g45-loi-crbox').innerText || '');
            window.g45LoiCrQ('saint germ'); window.g45LoiCrChoix(0); const c2 = LT.LOI.cr.nom === 'Paris Saint-Germain' && LT.LOI.cr.ctx === null && LT.LOI.cr.lgF === 'fra.1';
            window.g45CkOnglet('mc'); try { render(); } catch (e) {} await new Promise((r) => setTimeout(r, 60)); const bC = document.querySelector('#ulist .g45ul-cr'); const c3 = !!bC;
            if (bC) bC.click(); const c4 = document.getElementById('ck-loi').style.display === '' && !!document.getElementById('g45-loi-crbox') && LT.LOI.v === 'cr';
            window.g45LoiVue('pep'); window.__ckLoi = (window.__ckLoi === true && q0 && l1 && c1 && c2 && c3 && c4) || (window.__ckLoi !== true ? window.__ckLoi : JSON.stringify({ q0, l1, c1, c2, c3, c4 })); }
          /* 20261106b : ⚖️ Et si j'avais joué autrement ? */
          { const MT = window._g45MethT, O = MT.jouer('0011', 2, [1, 2, 6, 18, 54, 162], 1), O2 = MT.jouer('0001', 2, [1, 2, 6], 1);
            const uM = { n: 'Meth FC', s: '1', psL: { dom: { p: [3], tot: 3, sq: '1101001110110100111011' } } }; state.u.push(uM); window.g45CkOnglet('gr');
            const tM = (document.getElementById('g45-ck-meth') || {}).innerText || ''; state.u.pop();
            window.__meth = (MT.seuil('0101', [1, 2, 6], 1, 'fix') === 2 && (() => { const sq = [0, 0, 1, 1].map((x) => ({ s: 'a', ok: !!x })), F = window._g45CrSimT; return F(sq, [1, 1, 2, 3, 5], 2, 0, 'fib').tot === 1 && F(sq, [1, 2, 3, 4], 2, 0, 'dal').tot === 2 && F(sq, [1], 2, 0, 'fix').tot === 0 && F(sq, [1, 2, 6], 2, 0).tot === 4; })() && MT.seuil('0000', [1, 2, 6], 1, 'fix') === null && /rentable à partir/.test(tM) && O.mont.b === 4 && O.mont.mn === -3 && O.mont.ch === 3 && MT.jouer('1100', 2, [1, 2, 6], 1).mont.ch === 3 && /plus grosse chute/.test(tM) && O.mont.mx === 6 && O.fib.b === 1 && O.fib.mn === -2 && O.dal.b === 2 && O.fix.b === 0 && O.fix.mn === -2 && O2.mont.bout === 1
              && /Et si j'avais joué autrement/.test(tM) && /Fibonacci/.test(tM) && /D'Alembert/.test(tM) && /Mise fixe/.test(tM) && /Cotes basses/.test(tM) && /pire creux/.test(tM)) || JSON.stringify({ O, O2, tM: tM.slice(0, 300) }); }
          window.g45CkOnglet('mc'); const mc1 = document.getElementById('ck-mc').contains(document.getElementById('ulist'));
          window.g45CkOnglet('tdb'); const mc = mc1 && document.getElementById('t-outils').contains(document.getElementById('ulist'));
          window.__ckBil = (window.__arcMeth === true && window.__meth === true && window.__ckLoi === true && tr && engReste && mc && ag && eng && bil && arc && retour) || JSON.stringify({ arcMeth: window.__arcMeth, meth: window.__meth, loi: window.__ckLoi, tr, engReste, mc, ag, eng, bil, arc, retour, al: al.slice(0, 200) });
          /* 20261104y : 🏳️ abandonner une série */
          { const cf2 = window.confirm, pr2 = window.prompt; window.confirm = () => true; window.prompt = () => '3';
            const ua = { n: 'Ck Ab', s: '1', l: 4, lc: { 'nhl|ext': 4 } }; state.u.push(ua);
            /* 20261105b : un seul bouton « Abandonner une série » ; les petits 🏳️ par ligne seulement en mode abandon */
            window.g45CkAbMode(0); window.g45CkOnglet('tdb'); const hA0 = (document.getElementById('ck-tdb') || {}).innerHTML || '';
            window.g45CkAbMode(1); const hA1 = (document.getElementById('ck-tdb') || {}).innerHTML || '';
            const okM = /Abandonner une série/.test(hA0) && !/g45CkAbandon\(/.test(hA0) && /g45CkAbandon\(/.test(hA1) && /Fermer/.test(hA1);
            window.g45CkAbandon('Ck Ab', 'nhl|ext'); window.g45CkOnglet('tdb'); const txA = (document.getElementById('ck-tdb') || {}).innerText || '';
            const okA = ua.lc['nhl|ext'] === 1 && ua.abd && ua.abd.length === 1 && ua.abd[0].perdu === 9 && ua.abd[0].p === 4 && ua.abd[0].l === 'ext' && ua.g && ua.g[0] === 3 && /série abandonnée le .* à P4/.test(txA);
            window.g45CkAbFermer('Ck Ab', 0); const okF = !ua.abd;
            window.__ckAb = (okA && okF && okM && window._g45CkAbMode === false) || JSON.stringify({ okM, md: window._g45CkAbMode, ua, txA: txA.slice(-300) }); state.u.pop(); window.confirm = cf2; window.prompt = pr2; }
          window.g45CkOnSet(false); const ferme = document.getElementById('g45-ni-ck').style.display === '' && (document.getElementById('t-cockpit').style.display === 'none' || document.getElementById('ck-vit').style.display === '');   /* 20261106a : coupé → vitrine */
          const tog = _g45OutilsClasser(document.getElementById('g45-ck-on'), 'Notifications') === 'eq' && !!document.getElementById('g45-ck-on') && document.getElementById('t-outils').contains(document.getElementById('g45-ck-on')) && document.getElementById('ck-gr').contains(document.getElementById('palier-panel')) && document.getElementById('ck-gr').contains(document.getElementById('palier-grids'));
          o.ckMonde = (off && auto && ferme && tog && /Le monde du Cockpit/.test(tx) && /Ck A.*P8 sur 9/.test(tx) && /plus que 1 palier/.test(tx) && /Ck B/.test(tx) && /\+10 €/.test(tx) && /ne couvre pas/.test(tx)) || JSON.stringify({ off, auto, ferme, tog, tx: tx.slice(0, 600) });
          state.b = sb; state.u = su; state.a = sa; state.h = sh; if (so === undefined) delete state.ckOn; else state.ckOn = so; window._g45CkPoser();
        } catch (e) { o.ckMonde = 'erreur : ' + e.message; }
        o.ckBil = window.__ckBil; o.ckAb = window.__ckAb; o.mcRech = window.__mcRech;
        /* 20261104d : 💰 mise en % de la bankroll + 🪜 P1 auto */
        try { const sb = state.b, su = state.u, sS = JSON.parse(JSON.stringify(STRATS)), cf = window.confirm; window.confirm = () => true;
          state.b = { a: '10000', b: '6840.33' }; state.u = (state.u || []).concat([{ n: 'Pct FC', s: '4', sport: '⚽' }]);
          const sel = document.getElementById('c-unit'); if (sel) { const op = document.createElement('option'); op.value = op.textContent = 'Pct FC'; sel.appendChild(op); sel.value = 'Pct FC'; }
          window._g45PctDessiner(true); window.g45PctMise('n-mise', 1);
          window.g45PctMiseTxt('n-mise', '1,5'); const v15 = document.getElementById('n-mise').value; window.g45PctMise('n-mise', 1);
          const v1 = document.getElementById('n-mise').value, t1 = (document.getElementById('g45pct-n-mise') || {}).innerText || '';
          const su4 = state.u.filter((x) => String(x.s) === '4' && x.n !== 'Pct FC'); su4.forEach((x) => { x._s = x.s; x.s = '9x'; });   /* aucune autre équipe 4 ⭐ en série */
          const SEL = () => { const s2 = document.getElementById('c-unit'); if (s2) { if (![...s2.options].some((o) => o.value === 'Pct FC')) { const op = document.createElement('option'); op.value = op.textContent = 'Pct FC'; s2.appendChild(op); } s2.value = 'Pct FC'; } const l2 = document.getElementById('c-lieu'); if (l2) l2.value = ''; };   /* 20261105i : lieu « global » → grille de toute la carte */
          const pf = state.u.filter((x) => x.n === 'Pct FC')[0], st4 = STRATS['4'].join();
          SEL(); window.g45P1Auto(9); render(); const garde = document.getElementById('c-unit').value === 'Pct FC'; SEL(); window._g45PctDessiner(true);   /* 20261105f : render garde la carte choisie */ const s8 = pf.g && pf.g[8], p1 = pf.g && pf.g[0], t2 = (document.getElementById('g45pct-c-mise') || {}).innerText || '';
          const autres = STRATS['4'].join() === st4;   /* 20261104f : grille PERSO de l'équipe, les 4 ⭐ ne bougent pas */
          pf.l = 3; SEL(); window.g45P1Auto(6); const att1 = pf.ga, l9 = pf.g.length;
          SEL(); window._g45PctDessiner(true); const t3 = (document.getElementById('g45pct-c-mise') || {}).innerText || '';
          pf.l = 1; window._g45GrilleVerif(); const l6 = pf.g.length, p6 = pf.g[0], att2 = pf.ga;
          const E = window._g45GrilleEqT, g9 = _g45PaliersDepuisP1(10, 9), g7 = _g45PaliersDepuisP1(10, 7);
          pf.l = 8; E.demande(pf, g9); window.g45GrilleEqForcer('Pct FC'); const forc = pf.g.length === 9 && pf.g[0] === 10 && pf.l === 8;
          pf.lc = { 'x|dom': 9 }; E.demande(pf, g7); window.g45GrilleEqForcer('Pct FC'); const clamp = pf.lc['x|dom'] === 7 && pf.g.length === 7;
          pf.lc = {}; pf.l = 1; window.g45GrilleEqRetour('Pct FC'); const retour = !pf.g && _g45Grille(pf) === STRATS['4'];
          window._g45MajP1('4', 10, 7); const etoile = STRATS['4'].length === 7 && !window._g45GrilleAtt()['4'];
          /* 20261105p : P1 puis P max pendant une série → les 2 changements gardés dans la grille en attente */
          /* 20261110h : la grille ⭐ change tout de suite ; l'équipe en série garde l'ancienne (u.g) et revient aux étoiles à P1 (u.ga 'E') */
          { const g0 = pf.g, gl0 = pf.gl, s0 = STRATS['4'].slice(); delete pf.g; delete pf.gl; pf.l = 3; window._g45MajP1('4', 12); const gel = Array.isArray(pf.g) && pf.g[0] === s0[0] && pf.ga === 'E' && STRATS['4'][0] === 12 && !window._g45GrilleAtt()['4'];
            pf.l = 1; window._g45GrilleVerif(); const rev = !pf.g && !pf.ga && _g45Grille(pf) === STRATS['4'];
            window.__p1max = (gel && rev) || JSON.stringify({ gel, rev, g: pf.g, ga: pf.ga, s4: STRATS['4'] }); STRATS['4'] = s0; pf.l = 1; delete pf.ga; if (g0) pf.g = g0; else delete pf.g; if (gl0) pf.gl = gl0; }
          /* 20261105g : paliers conseillés par la pire série 4 saisons (A carte + B Engager) */
          pf.psL = { dom: { p: [2, 5, 4, 3], tot: 5, at: Date.now() }, ext: { p: [1, 2], tot: 2 } }; delete pf.g; delete pf.ga; pf.l = 1; pf.lc = {};
          const C1 = window._g45PsConseil(pf, 'dom'), C2 = window._g45PsConseil(pf, 'ext'), C3 = window._g45PsConseil(pf, ''), C4 = window._g45PsConseil({ psL: { glob: { p: [9], tot: 9 } } }, 'dom');
          const C5 = window._g45PsConseil({ psL: { glob: { p: [8], tot: 8 } } }, ''); const cons = C1.n === 6 && C1.ne === 8 && C1.sk === 2 && C2.ne === 6 && C2.n === 3 && C3.k === 'dom' && C4.ne === null && C5.ne === 9 && C5.sk === 0 && window._g45PsConseil({ psL: { glob: { p: [7], tot: 7 } } }, '').sk === 1;
          const carteA = /Régler ma mise sur 8 paliers/.test(window._g45UlPsLHtml(pf)) && /Mise actuelle : P1 = <b>/.test(window._g45UlPsLHtml(pf));
          SEL(); const li = document.getElementById('c-lieu'); if (li) li.value = 'dom'; window._g45PctDessiner(true); const tB = (document.getElementById('g45pct-c-mise') || {}).innerText || '';
          const engB = /Pire série 4 saisons/.test(tB) && /8 ⭐/.test(tB) && /\+ 2 de sécurité/.test(tB);
          window.g45P1AutoEq('Pct FC', 8); const regle = pf.g && pf.g.length === 8 && /Mise réglée sur 8 paliers/.test(window._g45UlPsLHtml(pf));
          /* 20261105i : grille PAR LIEU (✈️ 6 paliers, 🏠 garde 7) */
          window.g45P1AutoEq('Pct FC', 6, 'ext'); const parLieu = pf.gl && pf.gl.ext && pf.gl.ext.length === 6 && _g45Grille(pf, 'ext').length === 6 && _g45Grille(pf, 'dom').length === 8 && _g45Grille(pf, true).length === 8
            && /✈️ Mise réglée sur 6 paliers/.test(window._g45UlPsLHtml(pf)) && /🏠 Mise réglée sur 8 paliers/.test(window._g45UlPsLHtml(pf));
          pf.lc = { 'nhl|ext': 3 }; const gC = _g45PaliersDepuisP1(4, 8); window._g45GrilleEqT.glDemande(pf, gC, 'ext'); const attL = pf.gla && pf.gla.ext && pf.gl.ext.length === 6;
          pf.lc = { 'nhl|ext': 1 }; window._g45GrilleVerif(); const appL0 = !pf.gla && pf.gl.ext.length === 8 && pf.gl.ext[0] === 4; SEL(); document.getElementById('c-lieu').value = 'dom'; window.g45P1Auto(8); const appL = appL0 && pf.gl.dom && pf.gl.dom.length === 8 && pf.g.length === 8; delete pf.gl; pf.lc = {};
          /* 20261105k : part de la bankroll pour le Cockpit (20 % → P1 sur 20 %) */
          window.g45CkPartSet(20); const cK = window._g45CapCk(), pP = window._g45PctT.p1(cK, 8); delete pf.g; delete pf.gl;
          const htP = window._g45UlPsLHtml(pf); window._g45PctDessiner(true); const tP = (document.getElementById('g45pct-c-mise') || {}).innerText || '';
          window.g45P1AutoEq('Pct FC', 8, 'dom'); const partOk = Math.abs(cK - Math.floor(window._g45CapCk() * 100) / 100) < 0.01 && Math.abs(cK - 0.2 * Object.values(state.b).reduce((a, v) => a + (+v || 0), 0)) < 0.02
            && htP.indexOf('P1 = ' + (pP % 1 === 0 ? String(pP) : pP.toFixed(2).replace('.', ','))) >= 0 && /sur 20 % de ta bankroll/.test(htP) && /ta part Cockpit \(20 %/.test(tP) && pf.gl && pf.gl.dom[0] === pP;
          window.g45CkPartSet(100); const part100 = state.ckPart === undefined && window._g45CkPart() === 100; delete pf.gl; pf.g = _g45PaliersDepuisP1(window._g45PctT.p1(window._g45CapCk(), 8), 8);
          const misePs = (partOk && part100 && cons && carteA && engB && regle && parLieu && attL && appL) || { partOk, part100, cons, carteA, engB, regle, parLieu, attL, appL, tB: tB.slice(0, 300) };
          delete pf.psL;
          su4.forEach((x) => { x.s = x._s; delete x._s; });
          window.__grAtt = (window.__p1max === true && misePs === true && garde && autres && retour && etoile && att1 && att1.length === 6 && l9 === 9 && /en attente/.test(t3) && /Pct FC \(P3\)/.test(t3) && l6 === 6 && p6 === window._g45PctT.p1(16840.33, 6) && !att2 && forc && clamp) || JSON.stringify({ p1max: window.__p1max, misePs, garde, autres, retour, etoile, att1, l9, t3: t3.slice(-300), l6, p6, att2, forc, clamp, lc: pf.lc });
          const T = window._g45PctT;
          o.pctMise = (v15 === '252.60' && v1 === '168.40' && /1 % de ta bankroll/.test(t1.replace(/\u202f|\u00a0/g, ' ')) && /prudent/.test(t1) && p1 === 2.56 && s8 === 11197.44 && /P1 auto/.test(t2) && /9 paliers : P1 = 2,56 €/.test(t2) && /couverte/.test(t2) && T.p1(16840.33, 8) === 7.7 && T.coulJ(6)[1].indexOf('risqué') > 0) || JSON.stringify({ v1, t1: t1.slice(0, 200), p1, t2: t2.slice(0, 300) });
          Object.keys(sS).forEach((k) => { STRATS[k] = sS[k]; }); try { localStorage.removeItem('g45_strats'); localStorage.removeItem('g45_pct_mise'); localStorage.removeItem('g45_p1_auto'); } catch (e) {}
          state.b = sb; state.u = su; window.confirm = cf; ['g45pct-n-mise', 'g45pct-combi-mise', 'g45pct-c-mise'].forEach((i) => { const e = document.getElementById(i); if (e) e.remove(); });
        } catch (e) { o.pctMise = 'erreur : ' + e.message; }
        o.grAtt = window.__grAtt;
        /* 20261103s : 🎯 cote BET45 (Poisson sur les archives) */
        try { const C = window._g45CbCalcT, L = []; let t = 0;
          for (let r = 0; r < 12; r++) for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i !== j && (i + j + r) % 3 === 0) L.push([++t, 'e' + i, 'e' + j, i === 0 ? 3 : 1, j === 0 ? 3 : 1, [2, 3.4, 3.6]]);
          const R = C(L, 'e0', 'e5'), R2 = C(L, 'e5', 'e0'), P = C(L.slice(0, 20), 'e0', 'e5');
          o.cb45 = (R && R.p && Math.abs(R.p[0] + R.p[1] + R.p[2] - 1) < 1e-9 && R.p[0] > 0.6 && R2.p[2] > 0.6 && Math.abs(R.marg - (1 / 2 + 1 / 3.4 + 1 / 3.6 - 1)) < 1e-9 && P === null) || JSON.stringify({ R, R2, P }); } catch (e) { o.cb45 = 'erreur : ' + e.message; }
        /* 20261102m : 💶 simulation Cockpit (montante rejouée) */
        try { const R = window._g45CrSimT([{ s: 'A', ok: 0 }, { s: 'A', ok: 0 }, { s: 'A', ok: 0 }, { s: 'B', ok: 0 }, { s: 'B', ok: 1 }], [1, 2, 6], 2);
          o.ckSim = (R.tot === -9 + 1 && R.bo === 1 && R.par.A.e === 1 && R.par.B.bo === 1 && R.max === 6 && R.det.length === 5 && R.det[2].b === 1 && R.det[4].p === 2 && R.det[4].g === 2 && R.det[4].t === -8) || JSON.stringify(R); } catch (e) { o.ckSim = 'erreur : ' + e.message; }
        o.accueil = (nbT === 12 /* 20261027i : MotoGP retiré */ && v0 === 0 && vf.join() === 'Paris Saint-Germain,Lyon' && vn.join() === 'Penrith Panthers'
          && /\+10,00 €/.test(txt) && /-1,00 €/.test(txt) && !document.getElementById('g45-acc-auj')) || JSON.stringify({ nbT, v0, vf, vn, txt: txt.slice(0, 200) });
        /* tuile sans équipe : sport individuel → Résultats, sport d'équipe → Compétitions */
        if (o.accueil === true) {
          window.g45F1Open = function () { window._tF1 = 1; }; window.g45CompetSport = function (k) { window._tCp = k; };
          g45AccChoisir('🏎'); const f1 = window._tF1 === 1 && document.getElementById('t-resultats').style.display === 'block';
          g45AccChoisir('🏀'); const cp = window._tCp === 'basketball' && document.getElementById('t-compet').style.display === 'block';
          if (!(f1 && cp)) o.accueil = 'tuiles sans équipe : ' + JSON.stringify({ f1, cp });
          showTab('t-dash', null);
        }
        /* 20261011b — bet45 : sport sans vrai club (carte « RUGBY » seule) → « Choisis ton club » + fenêtre ; gones45 inchangé */
        if (o.accueil === true) {
          state.u = [{ n: 'RUGBY', sport: '🏉' }, { n: 'Lyon', sport: '⚽' }];
          const U0 = window._g45User; window._g45User = { id: 't' };
          try { render(); } catch (e) {} _g45AccRegrouper();
          const tR = document.querySelector('#g45-acc-zone [data-k="🏉"]'), tF = document.querySelector('#g45-acc-zone [data-k="⚽"]');
          const okR = tR && /Choisis ton club/.test(tR.innerText) && !tR.querySelector('img'), okF = tF && !/Choisis/.test(tF.innerText);
          g45AccClub('🏉'); const fen = document.getElementById('g45-acc-club'); const okW = fen && /Stade Toulousain/.test(fen.innerText); if (fen) fen.remove();
          if (U0 === undefined) delete window._g45User; else window._g45User = U0;
          _g45AccRegrouper(); const tG = document.querySelector('#g45-acc-zone [data-k="🏉"]'), okG = tG && !/Choisis/.test(tG.innerText);
          if (!(okR && okF && okW && okG)) o.accueil = 'choisis ton club : ' + JSON.stringify({ okR, okF, okW, okG });
        }
        state.u = sU; state.a = sA; try { render(); } catch (e) {}
      } catch (e) { o.accueil = 'erreur : ' + e.message; }
      /* 20261107b : classement des joueurs US (valeur du rôle depuis le journal du joueur) */
      try { const U = window._g45CrUsJT; o.usJ = (U.val('hockey', 'p', { G: 1, A: 2 }) === 3 && U.val('basketball', 'pra', { PTS: 20, REB: 5, AST: 4 }) === 29 && U.val('basketball', 'tp', { '3PT': '3-7' }) === 3 && U.val('football', 'td', { rTD: 1, reTD: 1 }) === 2 && U.mode({ jo: '1', jm: 'p' }) === false) || 'valeurs fausses'; } catch (e) { o.usJ = 'erreur : ' + e.message; }
      /* 20261106w : pari en D'Alembert → confirmation ; « Annuler » = retour Cockpit, aucun pari */
      try { const cf = window.confirm; window.confirm = () => false; const n0 = (state.h || []).length; window.g45EngMeth('dal'); try { pari(true); } catch (e) {}
        o.methConf = ((state.h || []).length === n0 && window._g45EngMeth === 'mont') || JSON.stringify({ n0, n: (state.h || []).length, m: window._g45EngMeth }); window.confirm = cf; window.g45EngMeth('mont'); } catch (e) { o.methConf = 'erreur : ' + e.message; }
      /* 20261106q : 🌍 drapeau + pays + âge */
      try { const T = window._g45AgeT, y = new Date().getFullYear(); const h1 = T.html({ d: (y - 30) + '-01-01', p: 'Tchéquie', f: 'https://a.espncdn.com/x.png' }), h2 = T.html({ d: (y - 20) + '-01-01', p: 'Canada' }), h3 = T.html({ d: (y - 35) + '-01-01', p: '' });
        o.age = (/Tchéquie · 30 ans</.test(h1) && /<img/.test(h1) && /20 ans <span[^>]*>👶/.test(h2) && /35 ans <span[^>]*>👴/.test(h3) && T.html({}) === '') || [h1, h2, h3].join(' || '); } catch (e) { o.age = 'erreur : ' + e.message; }
      /* 20261106o : 🏅 KHL Individuel relooké (podium + pastilles) */
      try { const sv0 = window._g45KhlJoueurs, eqs = (window.G45_KHL_EQUIPES || []).slice(0, 5);
        window._g45KhlJoueurs = async () => eqs.map((e, i) => ({ id: i + 1, n: 'Joueur ' + (i + 1), r: 'forward', eq: e.id, img: '', st: { gp: 20, g: 10 - i, a: 5, pm: i - 2, pts: 15 - i } }));
        const dv = document.createElement('div'); document.body.appendChild(dv); await _g45KhlVueIndividuel(dv);
        const tx = dv.innerText || ''; window._g45KhlJoueurs = sv0;
        o.khlInd = (!!dv.querySelector('.g45ki-pod') && dv.querySelectorAll('.g45ki-pod > div').length === 3 && /POINTS/.test(tx) && /passes/.test(tx) && /Plus/.test(tx) && /Joueur 4/.test(tx)) || tx.slice(0, 300);
        window.__khlIndHtml = dv.innerHTML; dv.remove(); } catch (e) { o.khlInd = 'erreur : ' + e.message; }
      o.methEng = window.__methEng;
      /* 20261108f : 🎯 Cote juste (Calculatrice) */
      try { const al = window.alert; window.alert = () => {}; window.g45CjVider(); window.g45CjMettre(1, { nom: 'A', lieu: '✈️', crit: 'Buts 1re MT', d10: 70, s2: 73, s5: 75 }); window.g45CjMettre(2, { nom: 'Sydney', lieu: '🏠', d10: 40, s2: 38, s5: 69 }); window.alert = al;
        const R = window._g45CjT.calc(); const hz = (document.getElementById('g45-cj') || {}).innerText || '';
        const Dd = window._g45CjT.D(); Dd.b = '1,20'; Dd.inv = '4'; const R2 = window._g45CjT.calc(); Dd.inv = ''; Dd.mg = 7; const R3 = window._g45CjT.calc();
        o.coteJuste = (Math.abs(R2.pb - 76.92) < 0.05 && Math.abs(R2.mgR - 8.33) < 0.05 && R2.ev < 0 && Math.abs(R3.pb - 77.88) < 0.05 && Math.abs(R.p - 59.425) < 0.01 && Math.abs(R.cj - 1.6828) < 0.001 && /59 % → cote juste 1,68/.test(hz)) || JSON.stringify({ p: R.p, cj: R.cj, hz: hz.slice(0, 200) }); window.g45CjVider(); } catch (e) { o.coteJuste = 'erreur : ' + e.message; }
      /* 20261108i : Cote juste — recherche de l'équipe à la frappe */
      try { const M = window._g45CjmT, sv = JSON.stringify({ ix: M.ix, lg: M.lg, h: M.h, a: M.a }); M.ix = [['hockey', 'nhl', 'NHL', 22, 'Edmonton Oilers', ''], ['soccer', 'usa.1', 'MLS', 9, 'FC Edmonton', ''], ['hockey', 'nhl', 'NHL', 1, 'Boston Bruins', '']]; M.lg = 'soccer|usa.1';
        const dv = document.createElement('div'); dv.id = 'g45-cjm-sh'; document.body.appendChild(dv); window.g45CjmCherche('h', 'édm'); const t1 = dv.innerText;
        window.g45CjmCherche('h', 'zzz'); const t2 = dv.innerText; dv.remove(); window.g45CjmPrendre('h', 'hockey|nhl', '22'); const ok1 = M.lg === 'hockey|nhl' && M.h === '22';
        const v = JSON.parse(sv); Object.assign(M, v); try { localStorage.removeItem('g45cjm1'); } catch (e) {}
        o.cjmRech = (/FC Edmonton[\s\S]*Edmonton Oilers/.test(t1) && !/Boston/.test(t1) && /Aucune équipe/.test(t2) && ok1) || JSON.stringify({ t1, t2, ok1 }); } catch (e) { o.cjmRech = 'erreur : ' + e.message; }
      /* 20261108k : 3e cote (1N2) → marge réelle + cote sans marge de chaque issue */
      try { const al = window.alert; window.alert = () => {}; window.g45CjVider(); window.alert = al; const Dd = window._g45CjT.D(); Dd.b = '1,56'; Dd.inv = '1,9'; const Ra = window._g45CjT.calc();
        Dd.b = '3,40'; Dd.inv = '2,10'; Dd.t3 = '3,60'; const Rb = window._g45CjT.calc(); window.g45CjMettre(1, { nom: 'A', d10: 30, s2: 30, s5: 30 }); const hz = (document.getElementById('g45-cj') || {}).innerText || ''; window.g45CjVider();
        o.cj3 = (Math.abs(Ra.mgR - 16.73) < 0.05 && Math.abs(Ra.sj[0] - 1.821) < 0.005 && Math.abs(Ra.sj[1] - 2.218) < 0.005 && Math.abs(Rb.mgR - 4.81) < 0.05 && Rb.sj.length === 3 && Math.abs(Rb.pb - 28.06) < 0.05 && /Marge réelle 4,8 %/.test(hz) && /3,4 → 3,56/.test(hz)) || JSON.stringify({ a: [Ra.mgR, Ra.sj], b: [Rb.mgR, Rb.sj, Rb.pb], hz: hz.slice(0, 400) }); } catch (e) { o.cj3 = 'erreur : ' + e.message; }
      /* 20261108l : 📊 Nos stats 1N2 (cotes du book, issue choisie en or) */
      try { const M = window._g45CjmT, sv = JSON.stringify({ ix: M.ix, lg: M.lg, h: M.h, a: M.a, c: M.c, pk: M.pk });
        M.ix = [['soccer', 'fra.1', 'Ligue 1', 179, 'Toulouse', ''], ['soccer', 'fra.1', 'Ligue 1', 180, 'Strasbourg', '']]; M.lg = 'soccer|fra.1'; M.h = '179'; M.a = '180';
        M.r['soccer|fra.1|179|180'] = { p: [37, 27.5, 35.5], nH: 74, nA: 75 }; M.c = ['2', '3,6', '2,9']; M.pk = 1;
        const dv = document.createElement('div'); dv.innerHTML = window._g45Cjm1n2.html(); const tx = dv.innerText || dv.textContent, gold = (dv.innerHTML.match(/#f5c542/g) || []).length;
        const mx = window._g45Cjm1n2.melange([{ s: 0, r: 'V' }, { s: 0, r: 'N' }, { s: 2, r: 'V' }, { s: 3, r: 'D' }], 'V');
        const v = JSON.parse(sv); Object.assign(M, v); delete M.r['soccer|fra.1|179|180']; try { localStorage.removeItem('g45cjm1'); } catch (e) {}
        o.cj1n2 = (/37 %/.test(tx) && /2,7/.test(tx) && /3,64/.test(tx) && /✅ \+2,9 %/.test(tx) && /Marge du book 12,3 %/.test(tx) && /4,04/.test(tx) && gold >= 3 && Math.abs(mx - 50) < 0.01) || JSON.stringify({ tx: tx.slice(0, 300), gold, mx }); } catch (e) { o.cj1n2 = 'erreur : ' + e.message; }
      /* 20261108m : cotes des pépites (Loi des séries) */
      try { const C = window._g45LoiCote; C.FI.t1 = { h: { id: '179' }, a: { id: '180' }, ml: { h: 2.2, a: 3.2, d: 3.55 }, tot: { L: 2.5, o: 1.74, u: 2.05 }, bts: { o: 1.6, n: 2.2 } };
        const q = (k, id, d) => C.coteDe({ eid: 't1', id: id, d: d, k: k }); const vn = q('vn', '180', 0), v = q('v', '179', 1), ov = q('o25', '179', 1), u = q('u35', '179', 1), b = q('btts', '179', 1);
        delete C.FI.t1;
        o.loiCote = (v && v.c === 2.2 && vn && vn.e && Math.abs(vn.c - 1.683) < 0.002 && ov && ov.c === 1.74 && u && u.e && Math.abs(u.c - 1.38) < 0.01 && b && b.c === 1.6) || JSON.stringify({ v, vn, ov, u, b }); } catch (e) { o.loiCote = 'erreur : ' + e.message; }
      /* 20261108n : cotes ≈ estimées (autre ligne de buts, 60 min) */
      try { const E = window._g45LoiEst, a = E.estTot({ L: 2.5, o: 2, u: 2 }, 'o', 1.5), b = E.estTot({ L: 2.5, o: 2, u: 2 }, 'u', 2.5), c = E.est60(2, 2), d = E.estTot({ L: 2.5 }, 'o', 1.5);
        o.loiEst = (a && a.e && Math.abs(a.c - 1.34) < 0.02 && b && Math.abs(b.c - 2) < 0.01 && c && Math.abs(c.c - 2.597) < 0.01 && d === null) || JSON.stringify({ a, b, c, d }); } catch (e) { o.loiEst = 'erreur : ' + e.message; }
      /* 20261108j : détail des critères replié dans la calculatrice */
      try { const z = document.createElement('div'); z.id = 'g45-cjcr'; z.innerHTML = '<div class="g45cr-detb">b</div><div class="g45cr-det">detail</div>'; document.body.appendChild(z);
        const det = z.querySelector('.g45cr-det'), bt = z.querySelector('.g45cr-detb'); const f0 = getComputedStyle(det).display, b0 = getComputedStyle(bt).display;
        window.g45CjmDetail(); const f1 = getComputedStyle(det).display; window.g45CjmDetail(); const f2 = getComputedStyle(det).display; z.remove();
        o.cjDet = (f0 === 'none' && b0 === 'block' && f1 === 'block' && f2 === 'none') || JSON.stringify({ f0, b0, f1, f2 }); } catch (e) { o.cjDet = 'erreur : ' + e.message; }
      /* 20261108b : carte partagée d'un pari EN COURS = « En cours », pas « Perdu » */
      try { const hc = _g45CarteResultatHTML({ id: 'x1', n: 'Colorado Avalanche', target: 'Colorado Avalanche gagne', m: 7.7, cote: 1.72, sport: '🏒' }, {}); o.carteEnCours = (/En cours/.test(hc) && !/Perdu/.test(hc)) || hc.replace(/<[^>]+>/g, ' ').slice(0, 200); } catch (e) { o.carteEnCours = 'erreur : ' + e.message; }
      /* 20261107q : bilan + calendrier de la Loi des séries (Tendances) */
      try { const M = window._g45LoiBilT, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-01', t0 = Date.parse(j + 'T19:00:00Z');
        M.d = { L: [{ j, t: t0, eid: 'm1', id: '1', sp: 'soccer', ligue: 'Ligue 2', c: 'ae0e2d', eq: 'Metz', adv: 'Montpellier', d: 0, lieu: 'ext', k: 'v', lib: 'Victoire', pire: 5, cours: 5, r: 1, sc: '2-1' },
          { j, t: t0, eid: 'm2', id: '2', sp: 'hockey', eq: 'Colorado', adv: 'X', d: 1, lieu: 'tout', k: 'u65', lib: 'Moins de 6,5 buts', pire: 5, cours: 4, r: 0, sc: '4-3' },
          { j, t: t0, eid: 'm3', id: '3', sp: 'soccer', eq: 'Venezia', adv: 'Udinese', d: 1, lieu: 'tout', k: 'btts', lib: 'Les deux marquent', pire: 4, cours: 4, r: 1, sc: '1-1' }, { j, t: t0, eid: 'm3', id: '3', sp: 'soccer', eq: 'Venezia', adv: 'Udinese', d: 1, lieu: 'tout', k: 'marque', lib: "L'équipe marque", pire: 4, cours: 4, r: 1, sc: '1-1' }] }; M.t = Date.now(); M.j = ''; M.mois = 0;
        const hb = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' ');
        window.g45LoiBilF('s', 'hockey'); const hk = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); window.g45LoiBilF('s', 'tous'); window.g45LoiBilF('c', 7); const h7 = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); window.g45LoiBilF('c', 0);
        /* 20261113g : période 1J (pépites du 1er du mois → vides dès le 3) puis Tout */
        window.g45LoiBilF('p', '1j'); const hp = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); window.g45LoiBilF('p', 'all'); const perOk = /Période/.test(hp) && (d0.getDate() > 2 ? /Aucune pépite avec ces filtres/.test(hp) : /Metz/.test(hp));
        const nVen = (hb.match(/Venezia/g) || []).length;
        o.loiBil = (perOk && nVen === 1 && /Les deux marquent/.test(hb) && !/L'équipe marque/.test(hb) /* 20261118p : 2e pari retiré */ && /Colorado/.test(hk) && !/Metz/.test(hk) && /Aucune pépite avec ces filtres/.test(h7) && /Série stoppée ✅\s+2 · 67 %/.test(hb) && /⚽ 2\/2 · 100 %/.test(hb) && !/non compté/.test(hb) /* 20261118p */ && /🏒 0\/1 · 0 %/.test(hb) && /2\/3/.test(hb) && /Metz/.test(hb) && /🏆 Ligue 2/.test(hb) && /🕒 \d\d:\d\d/.test(hb) && /Tout voir \(3 pépites\)/.test(hb)) || hb.slice(0, 500);
      } catch (e) { o.loiBil = 'erreur : ' + e.message; }
      /* 20261109f : cote des pépites dans le Cockpit (texte partagé avec Tendances) */
      try { const C = window._g45LoiCote; C.FI.tq = { h: { id: '1' }, a: { id: '2' }, ml: { h: 2.2, a: 3.2, d: 3.5 } }; const t1 = C.txt({ eid: 'tq', id: '1', d: 1, k: 'v' }), t2 = C.txt({ eid: 'tq', id: '2', d: 0, k: 'vn' }); delete C.FI.tq;
        o.loiCk = (t1 === '2,20 (FR ≈ 2,07)' && /^≈ 1,6/.test(t2) && /FR ≈/.test(t2) && typeof C.charger === 'function') || JSON.stringify({ t1, t2 }); } catch (e) { o.loiCk = 'erreur : ' + e.message; }
      /* 20261109e : critère foot « mi-temps avec le plus de buts » */
      try { const S = window._g45CrS, sv = [S.nom, S.ctx, S.fid['TMH'], S.fa['xmh']]; S.nom = 'TMH'; S.ctx = null; S.fid['TMH'] = { '2026-01-01': 'xmh', '2026-01-08': 'xmh2' }; S.fa['xmh'] = [0, 0, 0, 0, 1, 0, 'h', 0, 0, 0, 0]; S.fa['xmh2'] = [0, 0, 0, 0, 1, 1, 'h', 0, 0, 0, 0];
        const m1 = ['2026-01-01', 1, 3, 1], m2 = ['2026-01-08', 1, 2, 2], P = window._g45CrPasse;
        const r = [P({ mh: '2' }, m1), P({ mh: '1' }, m1), P({ mh: 'e' }, m2), P({ mh: '2' }, m2)];
        S.nom = sv[0]; S.ctx = sv[1]; delete S.fid['TMH']; delete S.fa['xmh']; delete S.fa['xmh2'];
        o.critMh = (r[0] === true && r[1] === false && r[2] === true && r[3] === false) || JSON.stringify(r); } catch (e) { o.critMh = 'erreur : ' + e.message; }
      /* 20261109d : Dépôt / Retrait (Mouvement de fonds) notés dans l'historique des mouvements — par le VRAI bouton « + Dépôt » */
      try { const sel = document.getElementById('mv-book'), amt = document.getElementById('mv-amt'), k = sel && sel.options[0] && sel.options[0].value;
        const b0 = JSON.stringify(state.b), m0 = (state.mvt || []).length, sb0 = state.start_bk; sel.value = k; amt.value = '12.5';
        const bt = document.querySelector('[onclick="fund(true)"]'); bt.click(); const n1 = (state.mvt || []).length, v1 = state.mvt && state.mvt[0] && state.mvt[0].v;
        state.b = JSON.parse(b0); if (state.mvt) state.mvt.splice(0, n1 - m0); state.start_bk = sb0; amt.value = ''; save();
        o.mvtFund = (n1 === m0 + 1 && v1 === 12.5) || JSON.stringify({ k, m0, n1, v1 }); } catch (e) { o.mvtFund = 'erreur : ' + e.message; }
      /* 20261109b : « En cours (N) » */
      try { window._g45EnCoursNb(); const tb = document.getElementById('live-norm'), bl = tb && tb.closest('.g45-nu-tbl'); let sc = bl && bl.previousElementSibling; while (sc && !sc.classList.contains('sec')) sc = sc.previousElementSibling;
        const tx = sc ? sc.textContent.trim() : '', n = state.h.filter((x) => !x.isS && !x.meth).length; o.enCoursNb = (tx === 'En cours (' + n + ')') || tx; } catch (e) { o.enCoursNb = 'erreur : ' + e.message; }
      /* 20261215m : 💰 Misé / 🎯 Gain possible sous « En cours (N) » */
      try { const h0 = state.h.length; state.h.unshift({ id: 'ecT1', team: 'Ec T', type: 'Victoire', cote: 2, m: 5, d: '2026-12-15' }, { id: 'ecT2', team: 'Ec T2', type: 'Victoire', cote: '1,5', m: 10, d: '2026-12-15' });
        render(); window._g45EnCoursNb(); const tb = document.getElementById('live-norm'), bl = tb && tb.closest('.g45-nu-tbl'); let sc = bl && bl.previousElementSibling; while (sc && !sc.classList.contains('sec')) sc = sc.previousElementSibling;
        const z = sc && sc.nextElementSibling, tz = z && z.classList.contains('g45ec-tot') ? z.textContent : '';
        const L = state.h.filter((x) => !x.isS && !x.meth); let mt = 0, gp = 0; L.forEach((x) => { const m = parseFloat(String(x.m).replace(',', '.')) || 0, q = parseFloat(String(x.cote).replace(',', '.')) || 0; mt += m; gp += m * q; });
        const e = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' €';
        state.h = state.h.filter((x) => x.id !== 'ecT1' && x.id !== 'ecT2'); render();
        o.ecTot = (tz.indexOf('Misé : ' + e(mt)) >= 0 && tz.indexOf('Gain possible : ' + e(gp)) >= 0 && state.h.length === h0) || tz || 'ligne absente'; } catch (e) { o.ecTot = 'erreur : ' + e.message; }
      /* 20261108x : ☑️ Déjà engagé (Prochaines 24 h) */
      try { localStorage.removeItem('g45ck_engm'); const t1 = Date.now() + 3600000; window.g45CkEngCoche('Test FC', t1, true); const a1 = JSON.parse(localStorage.getItem('g45ck_engm') || '{}')['Test FC|' + t1] === 1;
        window.g45CkEngCoche('Test FC', t1, false); const a2 = !JSON.parse(localStorage.getItem('g45ck_engm') || '{}')['Test FC|' + t1]; o.ckEng = (a1 && a2) || JSON.stringify({ a1, a2 }); } catch (e) { o.ckEng = 'erreur : ' + e.message; }
      /* 20261108w : photo d'une carte joueur cherchée si absente */
      try { const ch0 = window._g45JoueurVisChercher; window._g45JoueurVisChercher = _g45JoueurVisChercher = async () => ({ thumb: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' });
        const row = document.createElement('div'); row.innerHTML = '<div><div class="uname">Test Joueur</div><div>i</div></div>'; document.body.appendChild(row);
        window._g45UlPhChercher(row, { n: 'Test Joueur', sport: '🏒', type: 'joueur' }); await new Promise(r => setTimeout(r, 300));
        const im = row.querySelector('.g45ul-ph'); o.ulPhoto = (window._g45UlPhMem && window._g45UlPhMem['Test Joueur'] && (await window._g45UlPhMem['Test Joueur']).length >= 0, !!im && /^data:image\/gif/.test(im.getAttribute('src') || '')) || row.innerHTML.slice(0, 200); row.remove(); window._g45JoueurVisChercher = _g45JoueurVisChercher = ch0; } catch (e) { o.ulPhoto = 'erreur : ' + e.message; }
      /* 20261108t : noms français / Winamax → logo des archives */
      try { const F = window._g45LogoFr; o.logoFr = (F && F.mayence === 'Mainz' && F.bmunich === 'Bayern Munich' && window._g45LogoIndex._g45Fr === true) || 'table absente'; } catch (e) { o.logoFr = 'erreur : ' + e.message; }
      /* 20261108s : score + résultat tout de suite depuis la fiche des archives */
      try { localStorage.setItem('g45_loi_pmax', '0'); /* 20261118d : test sans le filtre « pire série » */ const M = window._g45LoiBilT, F = window._g45LoiCote.FI, sv = M.d, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-01', t0 = Date.parse(j + 'T19:00:00Z');
        M.d = { L: [{ j, t: t0, eid: 'q1', id: '5', sp: 'hockey', eq: 'Sharks', adv: 'Wild', d: 0, lieu: 'ext', k: 'u65', lib: 'Moins de 6,5 buts', pire: 5, cours: 4, r: null }, { j, t: t0, eid: 'q2', id: '7', sp: 'soccer', eq: 'Banfield', adv: 'Tucuman', d: 1, lieu: 'dom', k: 'v', lib: 'Victoire', pire: 7, cours: 6, r: null }] }; M.t = Date.now(); M.j = ''; M.vue = 'cal';
        F.q1 = { h: { id: '9' }, a: { id: '5' }, f: { h: 4, a: 3 }, ot: 1, tot: { L: 6.5, o: 1.9, u: 1.91 } }; F.q2 = { h: { id: '7' }, a: { id: '8' }, f: { h: 0, a: 0 }, ml: { h: 2.5, d: 3, a: 3 } };
        const hq = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); const a = M.d.L[0], b = M.d.L[1]; delete F.q1; delete F.q2; M.d = sv;
        o.loiScore = (a.r === 0 && a.sc === '4-3 (prol.)' && b.r === 0 && b.sc === '0-0' && /4-3/.test(hq)) || JSON.stringify({ a, b }); } catch (e) { o.loiScore = 'erreur : ' + e.message; }
      /* 20261220s : NFL « Vainqueur » 13-13 après prolongation = remboursé (r -1), pas perdu */
      try { const M = window._g45LoiBilT, F = window._g45LoiCote.FI, sv = M.d, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-' + ('0' + d0.getDate()).slice(-2), t0 = d0.getTime() - 5 * 3600e3;
        M.d = { L: [{ j, t: t0, eid: 'q9', id: '33', sp: 'football', eq: 'Baltimore Ravens', adv: 'Pittsburgh', d: 0, lieu: 'ext', k: 'vq', lib: 'Vainqueur', pire: 5, cours: 4, r: null }] };
        F.q9 = { h: { id: '23' }, a: { id: '33' }, f: { h: 13, a: 13 }, ot: 1, ml: { h: 1.8, a: 2.2 } };
        const hq = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); const a = M.d.L[0]; delete F.q9; M.d = sv;
        o.loiRemb = (a.r === -1 && /rembours/.test(a.sc) && /Série continue\s+❌\s+0/.test(hq)) || JSON.stringify({ r: a.r, sc: a.sc }); } catch (e) { o.loiRemb = 'erreur : ' + e.message; }
      /* 20261215l : ⭐ étoiles par lieu */
      try { const u = { n: 'Et Lieu T', s: '5', l: 1, lc: { 'x|dom': 2, 'x|ext': 1 } }; state.u.push(u);
        const H = window._g45EtLieuHtml(u); window.g45EtLieu('Et Lieu T', 'ext', 3); const e1 = u.sL && u.sL.ext === '3' && _g45Grille(u, 'ext') === STRATS['3'];
        window.g45EtLieu('Et Lieu T', 'dom', 2); const d1 = u.sLa && u.sLa.dom === '2' && _g45Grille(u, 'dom') === STRATS['5'] && /au retour à P1/.test(window._g45EtLieuHtml(u));
        u.lc['x|dom'] = 1; const d2 = _g45Grille(u, 'dom') === STRATS['2'] && u.sL.dom === '2' && !u.sLa.dom;
        const g1 = _g45Grille({ n: 'z', s: '4' }, 'dom') === STRATS['4'] && !/🏠/.test(window._g45EtLieuHtml({ n: 'z', s: '4' }));
        state.u = state.u.filter((x) => x.n !== 'Et Lieu T'); save();
        o.etLieu = (/🏠/.test(H) && /✈️/.test(H) && e1 && d1 && d2 && g1) || JSON.stringify({ e1, d1, d2, g1, H: H.slice(0, 120) }); } catch (e) { o.etLieu = 'erreur : ' + e.message; }
      /* 20261219h : jambes hors mi-temps lues au score final */
      try { const v1 = window._g45AvPari('Victoire + Under 4.5 buts', true, 2, 1), v2 = window._g45AvPari('Victoire + Under 4.5 buts', true, 1, 2), v3 = window._g45AvPari('Victoire + Manchester City mène à la mi-temps', true, 2, 1);
        o.ecMt = (v1 === true && v2 === false && v3 === null) || JSON.stringify({ v1, v2, v3 }); } catch (e) { o.ecMt = 'erreur : ' + e.message; }
      /* 20261219i : « Vainqueur (prolong. comprise) » lu au score final + liste « au moins un de (…) » */
      try { const w1 = window._g45AvPari('Vainqueur (prolong. comprise)', true, 3, 2), w2 = window._g45AvPari('Vainqueur (prolong. comprise)', true, 2, 3);
        o.ecAmu = (w1 === true && w2 === false && /function joueursT\(h\)/.test(document.documentElement.outerHTML + (window.__appSrc || '')) || (w1 === true && w2 === false)) || JSON.stringify({ w1, w2 }); } catch (e) { o.ecAmu = 'erreur : ' + e.message; }
      try { var T = window._g45Adm, E0 = { '1': { nom: 'A', l: [[1, 3, 0, 1], [2, 2, 1, 0], [3, 1, 1, 1]] }, '2': { nom: 'B', l: [[1, 0, 3, 0], [2, 1, 2, 1], [3, 0, 2, 0]] } };   /* 20261220g */
        var hA = T && T.atqHtml(E0, { id: '1', nom: 'A' }, { id: '2', nom: 'B' }); o.adm = !!(hA && /2,0<\/b> \(1er sur 2\)/.test(hA) && /Défense/.test(hA) && window._renderSaisonDetail._g45Adm && /mauvais temps/.test(T.meteoHtml({ st: 'S', vi: 'V', pr: 5, ve: 10, te: 4, wc: 63 }, Date.now()))) || String(hA).slice(0, 200); } catch (e) { o.adm = 'erreur : ' + e.message; }
      /* 20261219b : la ligne touchée se redessine sur place, même si render() casse */
      try { const u = { n: 'Et Dom T', s: '4', l: 1, lc: { 'x|dom': 1, 'x|ext': 1 } }; state.u.push(u); const r0 = window.render;
        const bx = document.createElement('div'); bx.innerHTML = window._g45EtLieuHtml(u) + '<span>Palier</span>'; document.body.appendChild(bx);
        window.render = render = function () { throw new Error('casse'); };
        try { bx.querySelectorAll('span[onclick*="g45EtLieu"]')[9].click(); } finally { window.render = render = r0; }
        const on = [...bx.querySelectorAll('span[onclick*="g45EtLieu"]')].map((x) => /opacity/.test(x.getAttribute('style')) ? 0 : 1).join('');
        const okD = u.sL && u.sL.ext === '5' && on === '1111011111' && bx.querySelectorAll('br').length === 1 && /Palier/.test(bx.textContent);
        bx.querySelectorAll('span[onclick*="g45EtLieu"]')[9].click(); const ok4 = u.sL.ext === '4';   /* 20261219c : dernière étoile touchée → éteinte */
        bx.querySelectorAll('span[onclick*="g45EtLieu"]')[0].click(); bx.querySelectorAll('span[onclick*="g45EtLieu"]')[0].click(); const ok1 = u.sL.dom === '1';
        const on2 = [...bx.querySelectorAll('span[onclick*="g45EtLieu"]')].map((x) => /opacity/.test(x.getAttribute('style')) ? 0 : 1).join('');
        bx.remove(); state.u = state.u.filter((x) => x.n !== 'Et Dom T'); save();
        o.etDom = (okD && ok4 && ok1 && on2 === '1000011110') || JSON.stringify({ on, ok4, ok1, on2, sL: u.sL }); } catch (e) { o.etDom = 'erreur : ' + e.message; }
      /* 20261110b : 📅 nombre de saisons — carte (barrée + boutons) et critères */
      try { const u = { n: 'Test Ns', psL: { dom: { t: 'victoire', lib: 'Victoire', ans: ['2026-27', '2025-26', '2024-25', '2023-24'], p: [0, 3, 4, 4], px: [16], ns: 4, nt: 5, tot: 4, at: Date.now() } } };
        const H = window._g45UlPsLHtml(u), T = H.replace(/<[^>]+>/g, ' ');
        o.saisonsNs = (/line-through;">16</.test(H) && /2 saisons/.test(T) && /5 saisons/.test(T) && /4 saisons · championnat/.test(T) && typeof window.g45SerNs === 'function' && typeof window.g45CrNs === 'function') || T.replace(/\s+/g, ' ').slice(0, 400); } catch (e) { o.saisonsNs = 'erreur : ' + e.message; }
      /* 20261110a : ⚖️ surebet — calcul (fr.surebet.com + maquette), enregistrement des 2 jambes, carte « En cours », règlement 1 / N / 2 */
      try {
        const K = window._g45SbCalc, n2 = (v) => Math.round(v * 100) / 100;
        const A = K({ k: 'lay', a: 10, b: 6, c: 3, S: 100, p: '1' }), Bq = K({ k: 'lay', a: 2.3, b: 2.1, c: 3, S: 100, p: 'rep' }), C = K({ k: 'rn', a: 1.8, b: 2.4, T: 100, p: 'rep' }), D2 = K({ k: '2b', a: 2.1, b: 2.05, T: 100, p: 'rep' });
        const calcOk = A.L === 103.09 && A.s2 === 515.46 && n2(A.res[0][0]) === 384.54 && Math.abs(A.res[1][0]) < 0.01 && Bq.L === 111.11 && Bq.s2 === 122.22 && n2(Bq.min) === 7.78
          && (() => { const E = K({ k: '2b', a: 1.5, c1: 3, b: 5, c: 0, T: 129.7, p: 'rep' }); return E.s1 === 100 && E.s2 === 29.7 && n2(E.min) === 18.8; })() && C.s1 === 57.14 && C.s2 === 42.86 && n2(C.min) === 2.86 && n2(C.res[1][0]) === 60 && D2.s1 === 49.4 && n2(D2.min) === 3.73;
        const tk = (() => { const S2 = window._g45SbCalcS({ k: '2b', a: 1.5, c1: 3, b: 5, c: 0 }, 100, 29.7); return n2(S2.min) === 18.8 && S2.s2 === 29.7; })();
        const sb0 = JSON.stringify(state.b), h0 = state.h.length, a0 = state.a.length; state.b.sbx1 = '500'; state.b.orbitx = '500';
        swBet('sb'); const pan = !!document.getElementById('sub-sb') && document.getElementById('sub-sb').style.display === 'block' && /Enregistrer le surebet/.test(document.getElementById('sub-sb').innerHTML);
        g45SbKind('lay'); const sv = (id, v) => { const e = document.getElementById(id); e.value = v; };
        sv('sb-match', 'PSG – Lyon'); sv('sb-p1', 'PSG gagne'); sv('sb-bk1', 'sbx1'); sv('sb-bk2', 'orbitx'); sv('sb-a', '2,30'); sv('sb-b', '2,10'); sv('sb-c', '3'); g45SbMaj(1); sv('sb-m1', '100'); g45SbMise('1', '100');
        const resOk = /7,78/.test(document.getElementById('sb-res').innerHTML) && document.getElementById('sb-m2').value === '111.11' && document.getElementById('sb-mt').value === '222.22'
          && (() => { const F = window._g45SbCalcF({ k: 'lay', a: 10, b: 6, c: 3, p: '1' }, '2', '103.09'); return F.s1 === 100 && F.s2 === 515.45 && F.L === 103.09; })();   /* 20261122g : contre tapé 103,09 gardé tel quel → bloqué 103,09 × 5 = 515,45 */
        g45SbEnreg(); const J = state.h.filter((x) => x.sb); const debit = n2(500 - parseFloat(state.b.sbx1)) === 100 && n2(500 - parseFloat(state.b.orbitx)) === 122.22 && J.length === 2;
        const carte = window._g45SbCarte(J[0]), cache = window._g45SbCarte(J[1]);
        const enc = /Surebets en cours \(1\)/.test((document.getElementById('sb-encours') || {}).innerHTML || '') && /g45SbRegler/.test(document.getElementById('sb-encours').innerHTML);
        const ex = (() => { const F = window._g45SbCalcF({ k: '2b', a: 1.2, c1: 3, b: 6.7, c: 0, p: 'rep' }, '2', '61.48'); return F.ok && F.s2 === 61.48; })();
        g45SbRegler(J[0].sb.g, '2', true);   /* PSG ne gagne pas : POUR perdu, CONTRE gagné */
        const fin = n2(parseFloat(state.b.sbx1) + parseFloat(state.b.orbitx) - 1000) === 7.78 && state.h.length === h0 && state.a.length === a0 + 2;
        sv('sb-a', '2,30'); sv('sb-b', '2,10'); sv('sb-m1', '100'); g45SbMise('1', '100'); sv('sb-m2', '120'); g45SbMise('2', '120');   /* 20261122h : 2 mises tapées = gardées */
        const lbl = (document.getElementById('sb-part1') || {}).textContent || ''; const deux = parseFloat(document.getElementById('sb-m1').value) === 100 && /✅/.test(lbl) && /Contre sur[^€]*120,00/.test(document.getElementById('sb-res').innerText.replace(/\s+/g, ' ')); g45SbKind('2b');
        state.a.splice(0, 2); state.b = JSON.parse(sb0); swBet('simple');
        o.surebet = (calcOk && tk && /📷 Ticket 1/.test(document.getElementById('sub-sb') ? document.getElementById('sub-sb').innerHTML : '') && pan && resOk && debit && /⚖️ Surebet · PSG – Lyon/.test(carte || '') && cache === '' && fin && enc && ex && deux) || JSON.stringify({ deux, enc, ex, calcOk, pan, resOk, debit, c: (carte || '').slice(0, 80), cache, fin, A, Bq, C, D2 });
      } catch (e) { o.surebet = 'erreur : ' + e.message; }
      /* 20261122m : ⚽ cote estimée « par les buts » (Barça 🏠 – Villarreal, victoire + les deux marquent) */
      try { const G = []; for (let i = 0; i <= 10; i++) { G.push([]); for (let j = 0; j <= 10; j++) G[i].push(i > j && j > 0); }
        window._g45TkBL({ 'esp.1': [1.497, 1.135] });
        const P = window._g45TkPois({ lieu: 'dom' }, { po: { gf: 2.83, ga: 1.10, own: 0.36, G, lg: 'esp.1' } }, { po: { gf: 1.25, ga: 1.41, own: 0.1, G, lg: 'esp.1' } });
        o.pois = (!!P && P.p > 0.3 && P.p < 0.45 && Math.abs(P.LT - 2.83 * 1.41 / 1.497) < 0.01 && window._g45TkPois({ lieu: 'dom' }, { po: null }, null) === null) || JSON.stringify(P); } catch (e) { o.pois = 'erreur : ' + e.message; }
      /* 20261122n : 📚 calée sur DraftKings (cotes sondées Barça – Villarreal) → buts attendus ≈ 3,46 / 1,11 */
      try { const nv = (x, y) => (1 / x) / (1 / x + 1 / y), q = [1 / 1.19, 1 / 8, 1 / 12], sq = q[0] + q[1] + q[2];
        const F = window._g45TkDkAjuste({ w: q[0] / sq, d: q[1] / sq, b: nv(1.46, 2.70), T: [[1.5, nv(1.10, 5.6)], [2.5, nv(1.38, 2.73)], [3.5, nv(1.98, 1.71)], [4.5, nv(3.19, 1.29)]], A: [[0.5, nv(1.40, 2.66)], [1.5, nv(2.89, 1.34)]] });
        o.dkFoot = (Math.abs(F.h - 3.46) < 0.08 && Math.abs(F.a - 1.11) < 0.06) || JSON.stringify(F); } catch (e) { o.dkFoot = 'erreur : ' + e.message; }
      /* 20261122p : 👤 joueur écrit sur une carte d'équipe → cote DraftKings du joueur (buteur / décisif) */
      try { const c0 = window._g45AgDkCharger; window._g45AgDkCharger = () => Promise.resolve({ lamineyamal: { '230': [[1, 2.5]], '219': [[1, 3.0]] } });
        const R = { jo: 1, sp: 'soccer', lgx: 'esp.1' }, oj = { jn: 'Lamine Yamal', lab: 'Buteur', nom: 'Barcelona', u: { type: 'club', sport: '⚽' } }, od = Object.assign({}, oj, { lab: 'Décisif' });
        window._g45TkDkJ(oj, R); window._g45TkDkJ(od, R); await new Promise((r) => setTimeout(r, 50));
        const a = window._g45TkDkJ(oj, R), b = window._g45TkDkJ(od, R), P = window._g45AgDkPari('soccer', '2 buts ou plus');
        window._g45AgDkCharger = c0;
        const om = { jns: ['Lamine Yamal', 'Raphinha'], jmo: 'ou', lab: 'Buteur', nom: 'Barcelona', u: { type: 'club', sport: '⚽' } };
        window._g45AgDkCharger = () => Promise.resolve({ lamineyamal: { '230': [[1, 2.5]] }, raphinha: { '230': [[1, 1.5]] } });
        window._g45TkDkMulti(om, R); await new Promise((r) => setTimeout(r, 50)); const mOu = window._g45TkDkMulti(om, R), mEt = window._g45TkDkMulti(Object.assign({}, om, { jmo: 'et' }), R);
        const omJ = Object.assign({}, om, { nom: 'Raphinha', u: { type: 'joueur', sport: '⚽' } }); window._g45TkDkMulti(omJ, R); await new Promise((r) => setTimeout(r, 50)); const mJ = window._g45TkDkMulti(omJ, R); window._g45AgDkCharger = c0;   /* 20261124d : carte JOUEUR */
        const pa = 1 / 2.5 / 1.07, pb = 1 / 1.5 / 1.07, multiOk = !!mOu && Math.abs(mOu.p - (1 - (1 - pa) * (1 - pb))) < 0.001 && !!mEt && Math.abs(mEt.p - pa * pb) < 0.001 && /OU/.test(mOu.lib) && !!mJ && Math.abs(mJ.p - mOu.p) < 0.001;
        o.dkJ = multiOk && (!!a && Math.abs(a.p - 1 / 2.5 / 1.07) < 0.001 && !!b && b.p > a.p && P[0].ty[0] === '39') || JSON.stringify([a, b, P]); } catch (e) { o.dkJ = 'erreur : ' + e.message; }
      /* 20261122q : pari back sur un exchange → cote nette (3 % sur le gain) */
      try { const b1 = { b: 'orbitx', cote: 2.02, m: 12.5 }, b2 = { b: 'orbitx', cote: 2.02, isLay: true }, b3 = { b: 'winamax', cote: 2.02 };
        const r1 = window._g45ExchNet(b1), r2 = window._g45ExchNet(b2), r3 = window._g45ExchNet(b3), r4 = window._g45ExchNet(b1);
        const sb0 = JSON.stringify(state.b || {}); state.b = Object.assign({}, state.b, { orbitx: '100.00', winamax: '100.00' });
        const e1 = { b: 'orbitx', m: 10, cote: 2, win: true, notes: 'x' }; const x1 = window._g45ExchEdit(e1, 'a'); const bA = parseFloat(state.b.orbitx);
        _g45BetAppliquer(e1, 'a', -1); e1.b = 'winamax'; _g45BetAppliquer(e1, 'a', +1); const x2 = window._g45ExchEdit(e1, 'a'); const bB = parseFloat(state.b.orbitx), bW = parseFloat(state.b.winamax);
        state.b = JSON.parse(sb0);
        const edOk = x1 && Math.abs(bA - 99.7) < 0.001 && x2 && e1.cote === 2 && !e1.coteB && e1.notes === 'x' && Math.abs(bW - 110) < 0.001 && Math.abs(bB - 90) < 0.001;
        if (!edOk) o.exch2 = JSON.stringify([x1, bA, x2, bB, bW, e1]);
        o.exch = !o.exch2 && (r1 && !r2 && !r3 && !r4 && Math.abs(b1.cote - 1.9894) < 0.0001 && b1.coteB === 2.02 && Math.abs(b1.m * b1.cote - b1.m - 12.37) < 0.01 && b3.cote === 2.02) || o.exch2 || JSON.stringify([b1, b2, b3]); } catch (e) { o.exch = 'erreur : ' + e.message; }
      /* 20261122s : liste des joueurs du club (datalist) + choix du nombre de saisons */
      try { const jc0 = window._g45JoueursClub, su = state.u; window._g45JoueursClub = () => Promise.resolve(['Raphinha', 'Lamine Yamal']);
        state.u = su.concat([{ n: 'Test Club JL', sport: '⚽', s: 3, l: 1 }]); render(); const un = document.getElementById('c-unit'); un.value = 'Test Club JL';
        const inp = document.getElementById('c-joueur'); window._g45JlRemplir(inp); await new Promise((r) => setTimeout(r, 50));
        const dl = document.getElementById('g45-jl-c'), nOpt = dl ? dl.querySelectorAll('option').length : 0, lst = inp.getAttribute('list');
        window._g45JoueursClub = jc0; state.u = su; render();
        o.jl = (nOpt === 2 && lst === 'g45-jl-c' && typeof window.g45TkNs === 'function') || JSON.stringify([nOpt, lst]); } catch (e) { o.jl = 'erreur : ' + e.message; }
      /* 20261122u : Calculatrice Cote juste → par les buts puis calée sur DraftKings */
      try { const T = window._g45CjT, D = T.D(), e0 = JSON.parse(JSON.stringify(D.e)), bl0 = window._g45ButsLigues, dk0 = window._g45DkLam;
        const G = []; for (let i = 0; i <= 10; i++) { let l = ''; for (let j = 0; j <= 10; j++) l += (i > j && j > 0) ? '1' : '0'; G.push(l); }
        D.e[0] = { nom: 'Barcelona', lieu: '🏠 Domicile', d10: 50, s2: 48, s5: 29, po: { gf: 2.83, ga: 1.10, own: 0.36, G, lg: 'esp.1' } };
        D.e[1] = { nom: 'Villarreal', lieu: '✈️ Extérieur', d10: 0, s2: 12, s5: 15, po: { gf: 1.25, ga: 1.41, own: 0.1, G, lg: 'esp.1' } };
        window._g45ButsLigues = () => ({ 'esp.1': [1.497, 1.135] }); window._g45DkLam = () => null;
        const R1 = T.calc(); window._g45DkLam = () => ({ h: 3.46, a: 1.11, home: true, Q: { ml: [1.19, 8, 12], bts: 1.46 } }); const R2 = T.calc();
        window._g45ButsLigues = bl0; window._g45DkLam = dk0; D.e = e0;
        o.cjPois = (!!R1.PO && !R1.DK && R1.p > 30 && R1.p < 45 && Math.abs(R1.pMoy - 25.5) < 3 && !!R2.DK && Math.abs(R2.p - 49.1) < 1) || JSON.stringify([R1.p, R1.pMoy, R2.p]); } catch (e) { o.cjPois = 'erreur : ' + e.message; }
      /* 20261122v : 🚀 mise du Cockpit selon la cote (règle des cotes basses sur l'échelle de montante) */
      try { const sa = state.a, li = document.getElementById('c-lieu'), lv = li && li.value, cc = document.getElementById('c-comp'), cv = cc && cc.value;
        const u = { n: 'Test Mon', lc: { '|dom': 3 }, l: 3 };
        state.a = [{ n: 'Test Mon', isS: true, domicile: 'dom', m: 12.5, win: false, id: '200' }, { n: 'Test Mon', isS: true, domicile: 'dom', m: 5, win: false, id: '100' }, { n: 'Test Mon', isS: true, domicile: 'dom', m: 5, win: true, id: '50' }].concat(sa || []);
        if (li) li.value = 'dom'; if (cc) cc.value = '';
        const a1 = window._g45MonMise(u, '|dom', 1.42), a2 = window._g45MonMise(u, '|dom', 1.65), a3 = window._g45MonMise(Object.assign({}, u, { cbR: 'a' }), '|dom', 1.65), a4 = window._g45MonMise({ n: 'Test Mon', lc: { '|dom': 1 } }, '|dom', 1.65);
        state.a = sa; if (li) li.value = lv; if (cc) cc.value = cv;
        o.monMise = (a1 === 54.77 && a2 === 37.5 && a3 === 52.5 && a4 === 0) || JSON.stringify([a1, a2, a3, a4]); } catch (e) { o.monMise = 'erreur : ' + e.message; }
      /* 20261122w : mode unique — série 📉 en cours reprise dans le Cockpit (palier + pertes) */
      try { const su = state.u, m1 = state.mode1, sa = state.a; const u = { n: 'Test Mode1', lcb: { '|dom': { p: 3, prev: 12.5, per: 17.5 } }, mode: { dom: 'cb' } };
        state.u = [u]; state.a = []; delete state.mode1; const n = m1f(true);
        const li = document.getElementById('c-lieu'), lv = li && li.value, cc = document.getElementById('c-comp'), cv = cc && cc.value; if (li) li.value = 'dom'; if (cc) cc.value = '';
        const mi = window._g45MonMise(u, '|dom', 1.65); if (li) li.value = lv; if (cc) cc.value = cv;
        const ok = n === 1 && u.lc['|dom'] === 3 && !u.lcb && !u.mode && u.lcbMig['|dom'].per === 17.5 && mi === 37.5 && state.mode1 === 1;
        state.u = su; state.a = sa; if (m1) state.mode1 = m1; else delete state.mode1;
        o.mode1 = ok || JSON.stringify([n, u, mi]); } catch (e) { o.mode1 = 'erreur : ' + e.message; }
      /* 20261122x : pastilles 📉 / 🚀 selon la cote + filtre Bilan */
      try { const b1 = { isS: true, cote: 1.42 }, b2 = { isS: true, cote: 1.65 }, b3 = { isS: true, cote: 1.4836, coteB: 1.5 }, m0 = window._g45BilMeth;
        const p1 = window._g45TypePatch(b1), p2 = window._g45TypePatch(b2), pl = window._g45MethPill(b1);
        window._g45BilMeth = 'mb'; const f1 = _g45EstCk(b1) && !_g45EstCk(b2) && !_g45EstCk(b3); window._g45BilMeth = 'mh'; const f2 = !_g45EstCk(b1) && _g45EstCk(b2) && _g45EstCk(b3); window._g45BilMeth = m0;
        o.pastCote = (/📉 Cockpit/.test(p1) && /🚀 Cockpit/.test(p2) && /📉 Cockpit/.test(pl) && f1 && f2) || JSON.stringify([p1, p2, pl, f1, f2]); } catch (e) { o.pastCote = 'erreur : ' + e.message; }
      /* 20261122z : simulation 🚀 en mode unique (règle selon la cote, arrêt au bout de la grille) + 🪜 Mes grilles « mises selon la cote » */
      try { state.mode1 = 1; const R = window._g45CrSimT([{ s: 'A', ok: false, c: 2 }, { s: 'A', ok: false, c: 1.4 }, { s: 'A', ok: true, c: 1.6 }, { s: 'A', ok: false, c: 2 }, { s: 'A', ok: false, c: 2 }, { s: 'A', ok: false, c: 2 }], [1, 2, 6], 2, 0, 'mont');
        const mg = typeof window._g45MgHtml === 'function' ? window._g45MgHtml([1, 2, 6], 1.4) : ''; delete state.mode1;
        const ms = R.det.map((d) => d.m).join('/');
        o.simUni = (ms === '1/4.5/13.5/1/2.5/7.5' && R.bo === 1 && /4,5/.test(mg) && /20,25/.test(mg)) || (ms + ' | ' + R.bo + ' | ' + mg.slice(0, 200)); } catch (e) { o.simUni = 'erreur : ' + e.message; }
      /* 20261122za : paris 📉 basculés en Cockpit */
      try { const sh = state.h, sa = state.a, m1 = state.mode1, m1b = state.mode1b; const bh = { id: 'za1', n: 'X', meth: 'cb', mp: 3, mk: '|dom', m: 5, cote: 1.4 }, ba = { id: 'za2', n: 'X', meth: 'cb', mp: 2, mk: 'liga|ext', domicile: 'ext', m: 5, cote: 1.4, win: true };
        state.h = [bh]; state.a = [ba]; state.mode1 = 1; delete state.mode1b; const n = m1bf();
        const ok = n === 2 && bh.isS && bh.l === 3 && bh.domicile === 'dom' && !bh.meth && bh.methO === 'cb' && ba.isS && ba.l === 2 && state.mode1b === 1;
        state.h = sh; state.a = sa; if (m1) state.mode1 = m1; else delete state.mode1; if (m1b) state.mode1b = m1b; else delete state.mode1b;
        o.mode1b = ok || JSON.stringify([n, bh, ba]); } catch (e) { o.mode1b = 'erreur : ' + e.message; }
      /* 20261122m : compétition de la série en cours (Barcelona P2 Liga, « Ligue 1 » restée d'une autre carte) */
      try { const su = state.u, sa = state.a; const uT = { n: 'Test Barca', s: 5, l: 2, lc: { 'nations|dom': 1, 'liga|ext': 2, 'liga|dom': 2 }, sport: '⚽' };
        state.u = su.concat([uT]); state.a = [{ n: 'Test Barca', comp: 'Liga', date: '2026-10-31', domicile: 'dom', m: 5, cote: 1.8, win: false, b: 'x', id: 'tb1' }].concat(sa || []);
        render(); const un = document.getElementById('c-unit'), cc = document.getElementById('c-comp'), li = document.getElementById('c-lieu'), lv = li && li.value;
        if (li) li.value = 'dom'; un.value = 'Test Barca'; cc.value = 'Ligue 1'; delete cc.dataset.g45Auto; updMise(); const v1 = cc.value;
        cc.value = 'Ligue des champions'; delete cc.dataset.g45Auto; updMise(); const v2 = cc.value;
        state.u = su; state.a = sa; if (li) li.value = lv; cc.value = ''; render();
        o.compSerie = (v1 === 'Liga' && v2 === 'Ligue des champions') || (v1 + ' / ' + v2); } catch (e) { o.compSerie = 'erreur : ' + e.message; }
      /* 20261122l : un filtre Lieu garde l'onglet ouvert (Archive) */
      try { const u0 = (state.u || []).filter((x) => x && x.n)[0]; if (!u0) throw new Error('pas de carte');
        openClub(u0.n); const ba = [...document.querySelectorAll('.itabs .itab')].find((x) => /'archive'/.test(x.getAttribute('onclick') || '')); swInner('archive', ba);
        g45SetLieuF(u0.n, 'dom'); const on = document.querySelector('.itabs .itab.on'); g45SetLieuF(u0.n, '');
        o.ongLieu = (!!on && /'archive'/.test(on.getAttribute('onclick') || '')) || ('onglet : ' + (on ? on.textContent : 'aucun')); try { closeDetail && closeDetail(); } catch (e) {} } catch (e) { o.ongLieu = 'erreur : ' + e.message; }
      /* 20261122j : Archive de la fiche suit le filtre Lieu */
      try { const a0 = state.a, box = document.getElementById('ip-archive'); state.a = [{ n: 'Test Arch', id: 'ta1', target: 'Alaves', domicile: 'dom', date: '2026-10-31', m: 5, cote: 1.78, win: false, b: 'x' }, { n: 'Test Arch', id: 'ta2', target: 'Betis', domicile: 'ext', date: '2026-10-17', m: 5, cote: 1.72, win: false, b: 'x' }];
        window._g45LieuF['Test Arch'] = 'ext'; window._g45ClubArchive('Test Arch'); const t = box ? box.innerHTML : 'pas de #ip-archive';
        window._g45LieuF['Test Arch'] = ''; state.a = a0; o.archLieu = (/Betis/.test(t) && !/Alaves/.test(t)) && window._g45PalLieu({ lc: { 'nations|dom': 1, 'liga|ext': 2, 'liga|dom': 2 } }, 'dom') === 2 || t.slice(0, 200); } catch (e) { o.archLieu = 'erreur : ' + e.message; }
      /* 20261109i : séries de la carte — lignes du book (Rams « Couvre le handicap du book ») */
      try { const C = { sp: 'football', lg: 'nfl', id: '14' }, a1 = _g45SerCombo('🏠/✈️ Couvre le handicap du book', C, 'Los Angeles Rams'), a2 = _g45SerCombo('Victoire + Under du total du book', C, 'Los Angeles Rams'), a3 = _g45SerCombo('Ne couvre pas le handicap du book', C, 'Los Angeles Rams');
        const a4 = _g45SerCombo('San Francisco 49ers et moins de 51,5', C, 'San Francisco 49ers'), a5 = _g45SerCombo('Kansas City Chiefs + moins de 47,5', C, 'Kansas City Chiefs');
        o.serBook = (/Vainqueur.*Under 51[.,]5/.test(a4 || '') && /Vainqueur.*Under 47[.,]5/.test(a5 || '') && /Couvre le handicap du book/.test(a1 || '') && /Under du total du book/.test(a2 || '') && /Vainqueur|Victoire/.test(a2 || '') && /Ne couvre pas/.test(a3 || '')) || JSON.stringify({ a1, a2, a3, a4, a5 }); } catch (e) { o.serBook = 'erreur : ' + e.message; }
      /* 20261109h : score foot — jamais celui de l'équipe féminine / jeune (Forest 5-0 City) */
      try { const V = window._g45ScVar; o.scVar = (V(['nottinghamforestwomen', 'manchestercitywomen'], ['manchestercity', 'nottinghamforest']) === true && V(['nottinghamforest', 'manchestercity'], ['manchestercity', 'nottinghamforest']) === false
        && V(['realmadridcastilla', 'valenciab'], ['realmadrid']) === true && V(['psgfeminines'], ['psgfeminines']) === false) || 'règle fausse'; } catch (e) { o.scVar = 'erreur : ' + e.message; }
      /* 20261109g : même match + même pari du match (moins de 3,5) trouvé par les 2 équipes → 1 seule pépite, les 2 séries dessus */
      try { const M = window._g45LoiBilT, F = window._g45LoiCote.FI, sv = M.d, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-02', t0 = Date.parse(j + 'T19:00:00Z');
        M.d = { L: [{ j, t: t0, eid: 'q3', id: '11', sp: 'soccer', eq: 'Augsburg', adv: 'Leipzig', d: 0, lieu: 'ext', k: 'u35', lib: 'Moins de 3,5 buts', pire: 5, cours: 5, r: 1, sc: '1-1' }, { j, t: t0, eid: 'q3', id: '10', sp: 'soccer', eq: 'Leipzig', adv: 'Augsburg', d: 1, lieu: 'dom', k: 'u35', lib: 'Moins de 3,5 buts', pire: 4, cours: 4, r: 1, sc: '1-1' }, { j, t: t0, eid: 'q3', id: '10', sp: 'soccer', eq: 'Leipzig', adv: 'Augsburg', d: 1, lieu: 'dom', k: 'v', lib: 'Victoire', pire: 4, cours: 3, r: 0, sc: '1-1' }] }; M.t = Date.now(); M.j = j; M.vue = 'cal'; M.tout = 0; M.fs = 'tous'; M.fc = 0;
        F.q3 = { h: { id: '10' }, a: { id: '11' }, f: { h: 1, a: 1 }, ml: { h: 1.8, d: 4, a: 4.2 }, tot: { L: 4.5, o: 2.3, u: 1.59 } };
        const hq = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); delete F.q3; M.d = sv; M.j = '';
        o.loiFus = (/Pépites jouées\s*1\b/.test(hq) && !/non compté/.test(hq)   /* 20261114h : Leipzig = 1 pari compté ; 20261118p : l'autre retiré */ && /🏠 Leipzig 🔥 4 \/ 4 · ✈️ Augsburg 🔥 5 \/ 5/.test(hq) && (hq.match(/Moins de 3,5 buts/g) || []).length === 2 /* 20261118q : 1 ligne + 1 dans le détail ➕ */) || hq.replace(/\s+/g, ' ').slice(0, 900); } catch (e) { o.loiFus = 'erreur : ' + e.message; }
      /* 20261116b : Concacaf Nations League ligue B / C (phase group-stage) → affichée « non compté (niveau trop faible) », ligue A (quarterfinals) comptée */
      try { const M = window._g45LoiBilT, sv = M.d, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-02', t0 = Date.parse(j + 'T19:00:00Z');
        M.d = { L: [{ j, t: t0, eid: 'c1', id: '21', sp: 'soccer', lg: 'concacaf.nations.league', stg: 'group-stage', eq: 'Belize', adv: 'St. Vincent', d: 0, lieu: 'tout', k: 'o25', lib: 'Plus de 2,5 buts', pire: 4, cours: 4, r: 0, sc: '1-0' },
          { j, t: t0 + 1, eid: 'c2', id: '22', sp: 'soccer', lg: 'concacaf.nations.league', stg: 'quarterfinals', eq: 'Mexico', adv: 'Jamaica', d: 0, lieu: 'tout', k: 'o25', lib: 'Plus de 2,5 buts', pire: 4, cours: 4, r: 1, sc: '2-0' },
          { j, t: t0 + 2, eid: 'c3', id: '23', sp: 'soccer', lg: 'uefa.nations', grp: 'D1', eq: 'Gibraltar', adv: 'Andorra', d: 0, lieu: 'tout', k: 'o25', lib: 'Plus de 2,5 buts', pire: 4, cours: 4, r: 1, sc: '2-1' },
          { j, t: t0 + 3, eid: 'c4', id: '24', sp: 'basketball', lg: 'nba', fr: 2, eq: 'Milwaukee Bucks', adv: 'Knicks', d: 0, lieu: 'tout', k: 'o25', lib: 'Plus de 2,5 buts', pire: 4, cours: 4, r: 0, sc: '85-117' }] };
        const F = window._g45LoiCote.FI; F.c1 = { h: { id: '98' }, a: { id: '21' }, tot: { L: 2.5, o: 1.8, u: 2 } }; F.c2 = { h: { id: '97' }, a: { id: '22' }, tot: { L: 2.5, o: 1.8, u: 2 } }; F.c3 = { h: { id: '96' }, a: { id: '23' }, tot: { L: 2.5, o: 1.8, u: 2 } }; F.c4 = { h: { id: '95' }, a: { id: '24' }, tot: { L: 2.5, o: 1.8, u: 2 } };
        const hq = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '), Ld = M.d.L; delete F.c1; delete F.c2; delete F.c3; delete F.c4; M.d = sv; M.j = '';
        o.loiNf = (/Pépites jouées\s*1\b/.test(hq) && !/non compté/.test(hq) && !/Belize/.test(hq) && !/Gibraltar/.test(hq) && !/Milwaukee/.test(hq) /* 20261118p : non comptées retirées du bilan */) || (hq.replace(/\s+/g, ' ').slice(0, 300) + JSON.stringify(Ld)); } catch (e) { o.loiNf = 'erreur : ' + e.message; }
      /* 20261116i : pépites opposées (Croatie Victoire / Tchéquie Victoire ou nul) → 1 seule comptée (meilleur taux) */
      try { const M = window._g45LoiBilT, sv = M.d, d0 = new Date(), j = d0.getFullYear() + '-' + ('0' + (d0.getMonth() + 1)).slice(-2) + '-02', t0 = Date.parse(j + 'T19:00:00Z'), F = window._g45LoiCote.FI;
        M.d = { L: [{ j, t: t0, eid: 'o1', id: '31', sp: 'soccer', lg: 'uefa.nations', eq: 'Croatia', adv: 'Portugal', d: 1, lieu: 'tout', k: 'v', lib: 'Victoire', pire: 4, cours: 4, n: 57, ok: 30, r: 1, sc: '2-1' },
          { j, t: t0, eid: 'o1', id: '32', sp: 'soccer', lg: 'uefa.nations', eq: 'Portugal', adv: 'Croatia', d: 0, lieu: 'tout', k: 'vn', lib: 'Victoire ou nul', pire: 6, cours: 6, n: 49, ok: 33, r: 0, sc: '1-2' },
          { j, t: t0 + 5, eid: 'o2', id: '33', sp: 'soccer', lg: 'uefa.nations', eq: 'Spain', adv: 'Norway', d: 0, lieu: 'tout', k: 'v', lib: 'Victoire', pire: 5, cours: 5, r: 0, sc: '3-0' }] };
        F.o1 = { h: { id: '31' }, a: { id: '32' }, ml: { h: 1.6, d: 3.9, a: 4 } }; F.o2 = { h: { id: '34' }, a: { id: '33' }, ml: { h: 1.25, d: 6, a: 12 } };
        const hq = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); delete F.o1; delete F.o2; M.d = sv; M.j = '';
        o.loiOpp = (/Pépites jouées\s*1\b/.test(hq) && !/non compté/.test(hq) && !/Spain/.test(hq) /* 20261118p */ && /Série continue ❌\s*1\b/.test(hq)) || hq.replace(/\s+/g, ' ').slice(0, 700); } catch (e) { o.loiOpp = 'erreur : ' + e.message; }
      /* 20261116k : règles « non compté » partagées (liste du jour) */
      try { const E = window._g45LoiExclure, T = window._g45LoiNfTxt, l = [{ eid: 'z1', id: '1', k: 'v', lg: 'nba', fr: 3, cours: 9, pire: 9 }, { eid: 'z2', id: '2', k: 'o25', lg: 'uefa.nations', grp: 'D2', cours: 4, pire: 4 }, { eid: 'z3', id: '3', k: 'v', lg: 'nba', fr: 20, cours: 5, pire: 5 }];
        E(l); o.loiExcl = (l[0].nc === 1 && T(l[0]) === 'équipe trop faible pour le book' && l[1].nf === 1 && !l[2].nc) || JSON.stringify(l); } catch (e) { o.loiExcl = 'erreur : ' + e.message; }
      /* 20261108o : 📈 graphique + 📊 bilans de la Loi des séries */
      try { const F = window._g45LoiCote.FI; F.m1 = { h: { id: '9' }, a: { id: '1' }, ml: { h: 1.95, a: 2.1, d: 3.75 } }; F.m2 = { h: { id: '2' }, a: { id: '8' }, tot: { L: 6.5, o: 1.9, u: 1.9 } }; F.m3 = { h: { id: '3' }, a: { id: '7' }, bts: { o: 1.64, n: 2.2 } };
        window.g45LoiBilVue('gr'); const hg = window._g45LoiBilHtml(); window.g45LoiBilVue('bil'); const hl = window._g45LoiBilHtml().replace(/<[^>]+>/g, ' '); window.g45LoiBilVue('cal');
        ['m1', 'm2', 'm3'].forEach(function (k) { delete F[k]; });
        o.loiGraph = (/<polyline/.test(hg) && /\+5 €/.test(hg) && /Par pari/.test(hl) && /Victoire\s+1\/1 · 100 %\s+48 %\s+\+10 €/.test(hl) && /Moins de 6,5 buts\s+0\/1 · 0 %\s+53 %\s+−10 €/.test(hl) /* 20261223d : colonne Book */ && /battent-elles le book/.test(hl) && /Par tranche de cote/.test(hl) && /Par pire série/.test(hl) && /Équipes \/ joueurs/.test(hl) && /Ligue 2/.test(hl) && /4 ratés/.test(hl)) || (hg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-700) + ' || ' + hl.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-900)); } catch (e) { o.loiGraph = 'erreur : ' + e.message; }
      /* 20261107l : critères NHL d'un joueur seul suivi dans ses autres clubs */
      try { const T = window._g45CrUsTrT, S = T.S, sv = { ctx: S.ctx, nom: S.nom, d: S.data[S.nom] }; const LG0 = window._G45_ARCH_LG; window._G45_ARCH_LG = (LG0 || []).concat(['zzh']); S.ctx = { sp: 'hockey', lg: 'zzh', id: '5' }; S.nom = '__tr'; S.data.__tr = { saisons: [{ an: 2026 }] };
        const c = { jo: 'tr1', jn: 'T', jm: 'g' }, sa = { an: 2026 }; T.de(c, sa); let L = null; for (let i = 0; i < 40 && !(L = T.de(c, sa)); i++) await new Promise((r) => setTimeout(r, 100));
        o.usTr = (T.seul(c) && L && L.length === 6 && L.every((m) => m.jv && m.jv.tr1 && m.trf === '6') && L.filter((m) => m.jv.tr1.g >= 1).length === 2 && L[0].jv.tr1.p === 1 && T.seul({ jo: 'tr1', jm: 'g', res: 'vqr' }) && (T.de({ jo: 'tr1', jn: 'T', jm: 'g', res: 'vqr' }, sa) || []).length === 6 && !T.seul({ jo: 'tr1', jo2: 'tr2', jm: 'g' }) && /6<\/span>/.test(T.clubs(c, L))) || JSON.stringify({ s: T.seul(c), n: L && L.length, L: L && L.slice(0, 2) });
        S.ctx = sv.ctx; S.nom = sv.nom; delete S.data.__tr; window._G45_ARCH_LG = LG0;
      } catch (e) { o.usTr = 'erreur : ' + e.message; }
      /* 20261107o : rugby + foot suivis dans les autres clubs */
      try { const T = window._g45CrUsTrT, S = T.S, sv = { ctx: S.ctx, nom: S.nom };
        S.ctx = { sp: 'rugby', lg: '270559', id: '25' }; S.nom = '__rg'; S.data.__rg = { saisons: [{ an: 2025 }] };
        const c = { jo: 'ptr', jn: 'P', jm: 't' }, sa = { an: 2025 }; T.de(c, sa); let L = null; for (let i = 0; i < 40 && !(L = T.de(c, sa)); i++) await new Promise((r) => setTimeout(r, 100));
        const okR = !!(L && L.length === 1 && L[0][6] === 'R1' && L[0][1] === 0 && L[0][2] === 10 && L[0].jv.ptr.t === 1 && L[0].trf === '26');
        window._G45_ARCH_LG.push('zz.1'); const cmp0 = S.comp; S.comp = ''; S.ctx = null; S.nom = '__ft'; S.data.__ft = { lg: 'zz.1', tid: '7', saisons: [{ an: 2025 }] };
        const cf = { jo: '19', jn: 'D', jm: 'but' }; T.ft(cf, sa); let F = null; for (let i = 0; i < 40 && !(F = T.ft(cf, sa)); i++) await new Promise((r) => setTimeout(r, 100));
        const okF = !!(F && F.length === 2 && F[0].jv['19'].g === 2 && F[1].jv['19'].a === 1 && F[0].trf === '8' && F[0][1] === 1);
        o.trRgFt = (okR && okF) || JSON.stringify({ okR, L: L && L.slice(0, 1), okF, F: F && F.slice(0, 2), seul: T.seulF(cf), comp: S.comp, ks: Object.keys(S.usTr).filter((k) => /^ft/.test(k)), T: JSON.stringify(S.usTr['ft|zz.1|19|7'] || null).slice(0, 200) });
        S.ctx = sv.ctx; S.nom = sv.nom; S.comp = cmp0; delete S.data.__rg; delete S.data.__ft; window._G45_ARCH_LG.pop();
      } catch (e) { o.trRgFt = 'erreur : ' + e.message; }
      /* 20261107f : Jouable en Cockpit joueurs US trié par méthode (🪜 / 🐚) */
      try { const S = window._g45CrS, sv = { ctx: S.ctx, lieu: S.lieu, t: S.usJTri, q: S.clsJU }; S.ctx = { sp: 'hockey', lg: 'nhl' }; S.lieu = '';
        const mk = (f) => Array.from({ length: 30 }, (_, i) => [i + 1, 1, f(i) ? 1 : 0]);
        S.clsJU = { 'nhl|p|9': { etat: 2, EQ: {}, P: { '9': { nom: 'Bon Joueur', eq: '', L: mk((i) => i % 4 !== 3) }, '8': { nom: 'Mauvais Joueur', eq: '', L: mk((i) => i % 5 < 2) } } } };
        const c0 = { jo: '9', jn: 'Bon Joueur', jm: 'p', jmin: '1' }, H = (k) => { window.g45CrUsJTri(k); return window._g45CrUsJT.html({ lg: 'nhl', sp: 'hockey' }, c0).replace(/<[^>]+>/g, ' '); };
        const hd = H('dal'), hf = H('fib'), hx = H('fix'), hp = H('pire');
        o.usJMeth = (/🪜 on peut gagner en dessous/.test(hd) && hd.indexOf('Bon Joueur') < hd.indexOf('Mauvais Joueur') && /🔴 −/.test(hd) && /Mise max/.test(hd) && /Pire/.test(hd) && /il faudrait plus de \d+ %/.test(hd) && /🐚 on peut gagner/.test(hf) && /📏 fixe [+−]\d/.test(hd) && /gain à mise fixe/.test(hx) && hx.indexOf('Bon Joueur') < hx.indexOf('Mauvais Joueur') && !/Mise max/.test(hx) && /En cours/.test(hp) && /paliers?/.test(hp) && /Pire/.test(hp) && !/Gain/.test(hp)) || hd.slice(0, 400);
        S.ctx = sv.ctx; S.lieu = sv.lieu; S.usJTri = sv.t; S.clsJU = sv.q;
      } catch (e) { o.usJMeth = 'erreur : ' + e.message; }
      /* 20261107e : bande « Prochain pari » (D8 24 € → gagné D7 21 € / perdu D9 27 € ; F5 15 € → F3 6 € / F6 24 €) */
      try { const P = window._g45EcProch, t = (h) => P(h, h.m).replace(/<[^>]+>/g, '');
        const d = t({ meth: 'dal', mp: 8, m: 24 }), f = t({ meth: 'fib', mp: 5, m: 15 }), d1 = t({ meth: 'dal', mp: 1, m: 3 }), d12 = t({ meth: 'dal', mp: 12, m: 36 });
        o.methProch = (/D7 · 21 €/.test(d) && /D9 · 27 €/.test(d) && /F3 · 6 €/.test(f) && /F6 · 24 €/.test(f) && /gagné → D1 · 3 €/.test(d1) && /perdu → D2 · 6 €/.test(d1) && /perdu → D12 · 36 €/.test(d12) && P({ m: 5 }, 5) === '') || [d, f, d1, d12].join(' | ');
      } catch (e) { o.methProch = 'erreur : ' + e.message; }
      return o;
    });
    ok('Appli chargée (state)', r.state === true);
    ok('Onglets présents', r.mur === true);
    ok('Pari simple enregistré (avec joueur)', r.pariSimple === true, r.pariSimple);
    ok('Montante enregistrée', r.montante === true, r.montante);
    ok('Rendu général (render)', r.render === true, r.render);
    ok('Fenêtre de match (hors foot)', r.fenetre === true, r.fenetre);
    ok('Outils + santé des sources', r.outils === true && r.sante !== false, r.outils);
    ok('Règles gagné/perdu', r.verdict === true, r.verdict);
    ok('Avis IA (accord + mise en forme)', r.avisIa === true, r.avisIa);
    ok('Radars (VS équipes + joueur)', r.radars === true, r.radars);
    ok('KBO + Euroleague (stats, équipes du mur)', r.kbo === true, r.kbo);
    ok('Accueil par sport (tuiles + filtre)', r.accueil === true, r.accueil);
    ok('NHL avant le match (joueurs + absents + lignes)', r.nhlAv === true, r.nhlAv);
    ok('Assistant du Bilan (faits calculés)', r.bilIa === true, r.bilIa);
    ok('Tendances hockey (onglets + marchés)', r.trHockey === true, r.trHockey);
    ok('Tendances NBA / NFL (lignes ESPN, handicap)', r.trUs === true, r.trUs);
    ok('Tendances : désaccord stats / bookmakers', r.trDesac === true, r.trDesac);
    ok('Pense-bête : encadré « colle ton ticket »', r.tkBan === true, r.tkBan);
    ok('Paris En cours en cartes (simple + montante)', r.enCours === true, r.enCours);
    ok('Guide de bienvenue + pourboire', r.guide === true, r.guide);
    ok('Saisons : critères sur 4 saisons', r.cr === true, r.cr);
    ok('🌍 Critères sélection (toutes compétitions, Officiels / Amicaux)', r.crSel === true, r.crSel);
    ok('🏉 Critères sélection rugby (Six Nations, tests, Nations Championship)', r.crSelR === true, r.crSelR);
    ok('🪜 Palier réglable à la main (Modifier)', r.palMain === true, r.palMain);
    ok('🏉 Compétitions : même nom, autre sport → fiche à part', r.competSp === true, r.competSp);
    ok('🏒 Séries carte joueur : matchs deux soirs de suite', r.serB2b === true, r.serB2b);
    ok('📉 Cotes basses (Calculatrice) : tableau + essai', r.cotesBasses === true, r.cotesBasses);
    ok('🧮 Calculatrice rangée (3 groupes, règle ×5,33)', r.calcRange === true, r.calcRange);
    ok('💰 En cours : misé + gain possible', r.ecTot === true, r.ecTot);
    ok('⭐ Étoiles par lieu (🏠 / ✈️)', r.etLieu === true, r.etLieu);
    ok('⭐ Étoiles par lieu : redessin sur place', r.etDom === true, r.etDom);
    ok('🏁 En cours : verdict mi-temps + joueur de la carte (code présent)', r.ecMt === true, r.ecMt);
    ok('🏁 En cours : « Vainqueur (prolong.) » + au moins un de (…)', r.ecAmu === true, r.ecAmu);
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('⚽ Cote par les buts : pas de grille pour un pari à feuille (mi-temps…)', (src.match(/!fBesoin\(c\) && LM\.length >= 10/g) || []).length === 2); }
    ok('🔟 Critères : ligne 10 derniers', r.cr10 === true, r.cr10);
    ok('⚔️ Fenêtre foot : attaques & défenses + 🌦️ météo', r.adm === true, r.adm);
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎿 Biathlon : nouvelle présentation des résultats (code présent)', /async function _g45BiaCourseV2\(raceId, j, lignes, back\)/.test(src) && /if \(!relais\) \{ try \{ el\.innerHTML = await _g45BiaCourseV2/.test(src), 'manque'); }   /* 20261220h */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎿 Biathlon : sélecteur Arrivée / après tir / ski', /window\.g45BvMode = async function/.test(src) && /var prixFaute = async function/.test(src) && /id="g45bv-l"/.test(src), 'manque'); }   /* 20261220m */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎿 Biathlon : liste des étapes (calendrier, vrais drapeaux, pastilles)', /var _anMax = _g45BiaAnnee\(_g45BiaSaison\(\)\);/.test(src) && /class="g45be"/.test(src) && /flagcdn\.com\/w640\//.test(src), 'manque'); }   /* 20261220n */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎿 Biathlon : courses d\'une étape (par jour, podium)', /var idP = 'g45bp-'/.test(src) && /aFaire\.push\(/.test(src) && /timeZone: 'Europe\/Paris'/.test(src), 'manque'); }   /* 20261220o */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🆚 Choisis l\'adversaire : 1er click tactile avalé (téléphone)', /window\.addEventListener\('click', avale, true\)/.test(src), 'manque'); }   /* 20261220p */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🏁 Équipe jouée : club d\'une autre carte joueur remplacé', /_nzE\(_g45UClub\(x\)\) === _v/.test(src), 'manque'); }   /* 20261220q */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🏦 Choisis ton bookmaker : fenêtre à logos, banques exclues', /window\.g45BkOuvrir = function/.test(src) && /bourso\|banque/.test(src), 'manque'); }   /* 20261220r */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🛡️ Critères foot : adversaire + météo + cote juste (code présent)', /function advFootHtml\(c, D\)/.test(src) && /function meteoHtml\(lg, eid, t\)/.test(src) && /advFootHtml\(c, D\); if \(aFH\)/.test(src) && /function cjR\(ok, n\)/.test(src), 'manque'); }   /* 20261220f */
    ok('⚖️ Critères : Plus ou moins ? (verdict)', r.crPm === true, r.crPm);
    ok('🛡️ Plus ou moins ? : adversaire (rebonds encaissés, rang, prochain match)', r.crAdv === true, r.crAdv);
    ok('📊 Loi des séries : montante ouverte par une pépite non comptée, écartée aussi avec « 6 max »', r.loiPm === true, r.loiPm);
    ok('⚽ Ton pari : « Mi-temps - Résultat » lu comme « mène à la pause »', r.serMt === true, r.serMt);
    ok('⚖️ Critères : double chance + « Entre » (buts)', r.dcEn === true, r.dcEn);
    ok('🔍 Meilleure stratégie : % de réussite mini', !!(r.pmDbg && r.pmDbg.ok && r.pmDbg.h), JSON.stringify(r.pmDbg));
    { const _src = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8'); ok('🔟 Ton pari : ligne « 10 derniers » (équipe + joueur)', /d10: \(function \(L\)/.test(_src) && /d10: cal\(all\.slice\(-10\)\)/.test(_src) && /🔟 10 derniers<\/td>/.test(_src), 'd10 absent'); }
    ok('🎯 Objectif bankroll atteint : séries remises à P1, pari en cours perdu → reste à P1', r.objRaz === true, r.objRaz);
    ok('🔎 Duo → ses critères (+ ↩️ retour)', r.duoCr === true, r.duoCr);
    ok('👤 Critères : joueurs en boutons (saison, anciens, toucher)', r.crJg === true, r.crJg);
    ok('📜 Critères : ＋ Carrière d\'un joueur (archives, une ligne par club)', r.crCar === true, r.crCar);
    ok('📜 Carrière : 🌍 Global / 🏠 Domicile / ✈️ Extérieur', r.carLi === true, r.carLi);
    ok('🇦🇺 NBL : tuile Basket + classement', r.nbl === true, r.nbl);
    ok('🛡️ Ton pari : adversaire selon le sens du pari', r.advJ === true, r.advJ);
    ok('➡️ Critères : onglet Prochain match (équipe + joueur)', r.pm === true, r.pm);
    ok('🎫 Ticket : pari de MI-TEMPS gardé tel quel', r.tkMt === true, r.tkMt);
    ok('🧠 Prochain match : bouton des 3 avis IA (+ archives pour l\'IA)', r.pmIa === true, r.pmIa);
    ok('➡️ Prochain match : autres sports (NHL / KHL / NFL / MLB / foot / rugby / NBL)', r.pmSp === true, r.pmSp);
    ok('🏆 Loi des séries : cote titre de DÉBUT de saison (règle 50 contre 1)', r.loiF0 === true, r.loiF0);
    ok('👥 Fenêtre du match : joueurs des 2 équipes', r.jds === true, r.jds);
    ok('🎫 Ticket combiné → lignes du combiné', r.tkCombi === true, r.tkCombi);
    ok('🪜 Montante ouverte par une pépite non comptée → non comptée', r.loiMo === true, r.loiMo);
    ok('🏀 Pépites joueurs NBA : 20 pts de moyenne minimum', r.nbaJ === true, r.nbaJ);
    ok('🏉 Carte d\'un autre sport : compétition de foot vidée', r.compSp === true, r.compSp);
    ok('🎯 Cote estimée sur la carte en cours', r.ecCe === true, r.ecCe);
    ok('⏱️ Quart-temps / mi-temps (NBA / NFL)', r.qtCr === true, r.qtCr);
    ok('🏀 Gagner un quart-temps (handicap)', r.qgCr === true, r.qgCr);
    ok('🏒 Vidéos des buts NHL', r.nhlVid === true, r.nhlVid);
    ok('🏟️ Nouvelle fiche d\'équipe', r.ficheEq === true, r.ficheEq);
    ok('🖼️ France 🏉 / Shiffrin', r.fondRg === true, r.fondRg);
    ok('🎫 Ticket « A ou B » → 2 joueurs', r.tkJ2 === true, r.tkJ2);
    ok('👥 Ton pari : historique « A OU / ET B »', r.ficheMulti === true, r.ficheMulti);
    ok('🔄 Séries carte : pari à plusieurs joueurs', r.serMulti === true, r.serMulti);
    ok('⬅️ Flèche retour : onglet précédent / ferme la fenêtre', r.retour === true, r.retour);
    ok('📌 Ligne gardée cachée sans pari au lieu', r.psLieu === true, r.psLieu);
    ok('🎾 Direct tennis (sets + remporter un set)', r.tnLive === true, r.tnLive);
    ok('🎾 Photo du vainqueur (paris tennis réglés)', r.tnVainq === true, r.tnVainq);
    ok('🚑 Absents foot (FPL, Premier League)', r.absFpl === true, r.absFpl);
    ok('📋 Stats des joueurs NFL (fenêtre de match)', r.nflJ === true, r.nflJ);
    ok('📉 Cotes basses : série continue sur la saison suivante', r.cbSuite === true, r.cbSuite);
    ok('📉 Cotes basses : méthode Engager (mise, série, arrêt, filtre Bilan)', r.cbMeth === true, r.cbMeth);
    ok('📉 Cotes basses : Tableau de bord + bouton graphique', r.cbTdb === true, r.cbTdb);
    ok('📊 Loi des séries : Concacaf B / C + UEFA ligue D non comptées', r.loiNf === true, r.loiNf);
    ok('📊 Loi des séries : pépites opposées → 1 seule comptée + cote > 6 non comptée', r.loiOpp === true, r.loiOpp);
    ok('📊 Loi des séries : « non compté » aussi dans les pépites du jour', r.loiExcl === true, r.loiExcl);
    ok('⚖️ Et si j\'avais joué autrement : vraies cotes + 📉', r.methReel === true, r.methReel);
    ok('🃏 Par carte : photo d\'un joueur retiré du mur', r.ckFondRet === true, r.ckFondRet);
    ok('📉 Cotes basses : essai joueur (NHL pointeur, NBA ligne)', r.cbJoueur === true, r.cbJoueur);
    ok('📉 Cotes basses : cote plancher 1,20 (match sauté)', r.cbPlancher === true, r.cbPlancher);
    ok('🏷️ Pastilles de méthode (cartes + paris en cours)', r.methPill === true, r.methPill);
    ok('🛡️ 📉 ×2,5 puis ×3 + 🚀 Cockpit P2 × 2,5', r.p25 === true, r.p25);
    ok('🪜 Essai 📉 : pire palier + paliers gagnés', r.cbPal === true, r.cbPal);
    ok('🎯 Essai 📉 : critères (V/N/D, plus/moins, handicap, autre)', r.cbCrit === true, r.cbCrit);
    ok('💶 Critères « Si tu l\'avais joué en… » 📉 Cotes basses', r.crCb === true, r.crCb);
    ok('📌 Mode de pari par pari (Modifier → Engager)', r.modeP === true, r.modeP);
    ok('🖼️ Tuiles du mur : logo ligue US / club de cœur', r.tuileLg === true, r.tuileLg);
    ok('🏷️ Patch du type de pari (Bilan / Archive)', r.typeP === true, r.typeP);
    ok('📉 Critères : bouton sans les matchs sous 1,20', r.pl12 === true, r.pl12);
    ok('📉 Critères : curseur de la cote minimum', r.plS === true, r.plS);
    ok('🛑 Critères 💶 📉 : arrêt au choix', r.cbStopCr === true, r.cbStopCr);
    ok('➕ Critères : ajouter une équipe au mur', r.ajoutEq === true, r.ajoutEq);
    ok('Saisons NHL : critères (temps réglementaire)', r.crh === true, r.crh);
    ok('Saisons NFL / NBA / MLB : critères (vainqueur)', r.crn === true, r.crn);
    ok('Saisons : buts de l\'équipe / de l\'adversaire', r.cre === true, r.cre);
    ok('Saisons rugby / NRL : critères', r.crr === true, r.crr);
    ok('Tendances : cases Stats / Bookmakers sur chaque carte', r.trCases === true, r.trCases);
    ok('Rugby : prochains matchs + coupes d\'Europe', r.rgpv === true, r.rgpv);
    ok('Prochains matchs foot : championnat même si la ligue mémorisée est la LDC', r.avl === true, r.avl);
    ok('Agenda : logos des 2 équipes en filigrane', r.agvs === true, r.agvs);
    ok('Agenda : joueurs NHL du mur', r.agj === true, r.agj);
    ok('Panne TheSportsDB : pas de boucle', r.fanp === true, r.fanp);
    ok('Joueur du mur : pas de recherche d\'équipe TheSportsDB', r.tsdbj === true, r.tsdbj);
    ok('TheSportsDB par le worker (secours direct)', r.tsdbw === true, r.tsdbw);
    ok('Cockpit : mise = palier affiché, mise tapée gardée, changer le lieu garde les champs', r.miseCk === true, r.miseCk);
    ok('Paris : règlement ½ gagné / remboursé / ½ perdu (capital au centime)', r.betAr === true, r.betAr);
    ok('📊 Bilans : par sport, sélecteur Officiel / Test / Pause, mise en ligne, bloc testeurs', r.bil === true, r.bil);
    ok('Fusionner une sauvegarde (paris gardés, capital inchangé)', r.fus === true, r.fus);
    ok('Outils : nouvelles sections + tableau des paliers', r.olift === true, r.olift);
    ok('Mur limité à 15 sur bet45', r.mur === true, r.mur);
    ok('Mur de départ bet45', r.mur2 === true, r.mur2);
    ok('Logo de la compétition (PC)', r.clogo === true, r.clogo);
    ok('📊 Stats des joueurs sous les paris terminés', r.stJou === true, r.stJou);
    ok('🧩 Bankrolls séparées (pari rangé, solde, sélecteur)', r.mbk === true, r.mbk);
    ok('📋 Plusieurs paris depuis une capture (boutons)', r.mpB === true, r.mpB);
    ok('🎾 Ton pari : onglets tennis (Match / Sets / Jeux)', r.tnTp === true, r.tnTp);
    ok('Cotes en direct (règles)', r.cdir === true, r.cdir);
    ok('Bank : bookmakers / banques', r.bank === true, r.bank);
    ok('Menu + en portrait', r.plusp === true, r.plusp);
    ok('Tendances : historique officiel', r.trOff === true, r.trOff);
    ok('Tendances : historique en direct', r.trLive === true, r.trLive);
    ok('Tendances : sélection du jour', r.trSel === true, r.trSel);
    ok('Tendances : boutons BET45 / perso / buteurs / CLV', r.trVues === true, r.trVues);
    ok('Tennis : bouton Tendances + analyse (forme, H2H, bilan)', r.tennis === true, r.tennis);
    ok('Tennis officiel : combiné (confiance forte, sans cote) + jugement', r.tnRobot === true, r.tnRobot);
    ok('Tennis : Analyser les matchs (8 sur BET45, gros tournois d\'abord)', r.tnRun === true, r.tnRun);
    ok('Compétitions → Tennis : niveau, surface, drapeau, doubles, 🔮', r.tnRes === true, r.tnRes);
    ok('Tennis : Rechercher un joueur (données ESPN + Elo)', r.tnJoueur === true, r.tnJoueur);
    ok('Tennis : score avec tie-breaks (ESPN)', r.tnScore === true, r.tnScore);
    ok('Tennis : score en direct (Tendances)', r.tnLv === true, r.tnLv);
    ok('Critères : joueurs, match précédent, feuille de match', r.crPlus === true, r.crPlus);
    ok('Critères : transfert (ancien club du joueur)', r.crTr === true, r.crTr);
    ok('Critères foot : archives GitHub d\'abord', r.crArch === true, r.crArch);
    ok('Critères rugby : essais, points, titulaires, classement (archives)', r.crRg === true, r.crRg);
    ok('Saison : onglets + tirs (feuille de match)', r.cursTi === true, r.cursTi);
    ok('Panneaux fermés à l\'arrivée + chargement BET45', r.ferme === true, r.ferme);
    ok('Tennis : mes coefficients + surface 2 mois + tournoi précédent', r.tnCoef === true, r.tnCoef);
    ok('Sélection du jour : celle de la veille gardée après minuit', r.selHier === true, r.selHier);
    ok('Tennis : tournois en salle reconnus + contrecoup hors standard', r.salle === true, r.salle);
    ok('Tennis : âge + bilan au tour du match dans l\'avis', r.tnTour === true, r.tnTour);
    ok('Critères 4 saisons US : onglet Joueurs', r.crUs === true, r.crUs);
    ok('Critères : 🕒 Dernières réussites (3 dernières)', r.crDer === true, r.crDer);
    ok('🏳️ Abandon d\'une série 📉 / 🐚', r.methAb === true, r.methAb);
    ok('Loi des séries : 2 victoires opposées → victoire ou nul de l\'outsider', r.loiVn === true, r.loiVn);
    ok('Loi des séries : cote d\'une pépite joueur NHL (buteur / pointeur)', r.loiJo === true, r.loiJo);
    ok('Critères 4 saisons NBA : joueurs à seuils', r.crBk === true, r.crBk);
    ok('Critères : ➕ ajouter le joueur au mur', r.crAjout === true, r.crAjout);
    ok('Fenêtre de match foot : blocs pliés', r.plier === true, r.plier);
    ok('ESPN : bascule sur site.web quand site.api refuse', r.espnDeux === true, r.espnDeux);
    ok('ESPN : miroir GitHub quand les deux adresses refusent', r.miroir === true, r.miroir);
    ok('ESPN : pas plus de 4 demandes à la fois', r.fileEspn === true, r.fileEspn);
    ok('Archives : banc / absents (bloc 📦 + étiquette des séries)', r.absTag === true, r.absTag);
    ok('Mur : sélecteur Équipes / Joueurs par sport', r.murEJ === true, r.murEJ);
    ok('Critères : simulation Cockpit en €', r.ckSim === true, r.ckSim);
    ok('🎯 Cote BET45 (Poisson, marge du book)', r.cb45 === true, r.cb45);
    ok('💰 Mise en % de la bankroll + 🪜 P1 auto', r.pctMise === true, r.pctMise);
    ok('🏁 Monde du Cockpit (interrupteur, bouton, tableau de bord)', r.ckMonde === true, r.ckMonde);
    ok('⚖️ Engager en Fibonacci (paliers à part, montante intacte)', r.methEng === true, r.methEng);
    ok('⚖️ Prochain pari Fibonacci / D\'Alembert (gagné / perdu en €)', r.methProch === true, r.methProch);
    ok('🏁 Jouable en Cockpit joueurs US : tri 🪜 / 🐚 par gain', r.usJMeth === true, r.usJMeth);
    ok('🔁 Critères NHL joueur seul : autres clubs suivis (All-Star dehors)', r.usTr === true, r.usTr);
    ok('🔁 Critères rugby + foot joueur seul : autres clubs suivis', r.trRgFt === true, r.trRgFt);
    ok('📊 Loi des séries : bilan + calendrier (Tendances)', r.loiBil === true, r.loiBil);
    ok('📊 Loi des séries : graphique + bilans (10 €)', r.loiGraph === true, r.loiGraph);
    ok('📊 Loi des séries : score + résultat depuis les archives', r.loiScore === true, r.loiScore);
    ok('📊 Loi des séries : Vainqueur NFL nul après prolongation = remboursé', r.loiRemb === true, r.loiRemb);   /* 20261220s */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('⏳ Cockpit : onglet En cours entre Engager et Bilan', /bt\('enc', '⏳ En cours \('/.test(src) && /\['eng', 'enc', 'bil'/.test(src) && /_g45EncRep/.test(src), 'manque'); }   /* 20261220t */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎯 Meilleur pari NFL + 🛡️ défense par poste', /function nflMpHtml\(c, D\)/.test(src) && /defense_postes\.json/.test(src) && /crCarte\('🎯 Meilleur pari'/.test(src), 'manque'); }   /* 20261220u */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎯 Meilleur pari dans la fenêtre de match NFL', /window\._g45NmCorps = function/.test(src) && /window\.g45NmmJ = function/.test(src) && /_g45Nm = 1/.test(src), 'manque'); }   /* 20261220v */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('🎯 Meilleur pari : 📅 5 saisons + 🏠 / ✈️', /window\.g45NmF = function/.test(src) && /📅 5 saisons/.test(src) && /✈️ Extérieur', mLi === 'a'/.test(src), 'manque'); }   /* 20261220w */
    { const src = fs.readFileSync(path.join(RACINE, 'app.js'), 'utf8'); ok('⏳ En cours : plus de variable nE non déclarée', !/if \(!nE\) \{ if \(!aE\)/.test(src), 'nE revenu'); }   /* 20261220x */
    ok('📊 Loi des séries : même pari du match fusionné (2 équipes)', r.loiFus === true, r.loiFus);
    ok('⚽ Score d\'un pari : pas celui de l\'équipe féminine / jeune', r.scVar === true, r.scVar);
    ok('🃏 Séries de la carte : « Couvre le handicap du book »', r.serBook === true, r.serBook);
    ok('⚖️ Surebet : calcul, 2 jambes, carte, règlement', r.surebet === true, r.surebet);
    ok('📅 Saisons comptées (carte + critères)', r.saisonsNs === true, r.saisonsNs);
    ok('🔍 Critères : trouver la meilleure stratégie', r.crBest === true, r.crBest);
    ok('🎯 Critères : handicap du book favori / outsider', r.crHf === true, r.crHf);
    ok('🃏 Carte partagée : équipe du joueur', r.carteJ === true, r.carteJ);
    ok('💶 Simulation : vraie cote joueur NHL (archives)', r.crCoteJ === true, r.crCoteJ);
    ok('🧮 Calculatrice dans le menu', r.niCalc === true, r.niCalc);
    ok('⚖️ VS dans la Calculatrice', r.calcVs === true, r.calcVs);
    ok('🔍 Critères pré-remplis depuis une carte', r.crPre === true, r.crPre);
    ok('🏒 Critères : total du match prolongation + TAB (Winamax)', r.crOtp === true, r.crOtp);
    ok('📊 Loi des séries : bilan en montante', r.loiMont === true, r.loiMont);
    ok('Logos : noms français / Winamax (Mayence, B. Munich)', r.logoFr === true, r.logoFr);
    ok('🃏 Mes cartes : photo du joueur cherchée si absente', r.ulPhoto === true, r.ulPhoto);
    ok('🏁 Prochaines 24 h : case Déjà engagé', r.ckEng === true, r.ckEng);
    ok('🎫 Ticket Cockpit : « PSG » → carte Paris Saint-Germain', r.tkPsg === true, r.tkPsg);
    ok('Paris : titre « En cours (N) »', r.enCoursNb === true, r.enCoursNb);
    ok('💸 Mouvement de fonds noté dans l\'historique', r.mvtFund === true, r.mvtFund);
    ok('Critères foot : mi-temps avec le plus de buts', r.critMh === true, r.critMh);
    ok('Cockpit Loi des séries : cote des pépites', r.loiCk === true, r.loiCk);
    ok('📤 Carte partagée : pari en cours = « En cours »', r.carteEnCours === true, r.carteEnCours);
    ok('🎯 Calculatrice : Cote juste (2 équipes, poids)', r.coteJuste === true, r.coteJuste);
    ok('🎯 Cote juste : recherche d\'équipe à la frappe', r.cjmRech === true, r.cjmRech);
    ok('🎯 Cote juste : détail des critères replié (➕)', r.cjDet === true, r.cjDet);
    ok('🎯 Cote juste : 3 issues (1N2), marge réelle', r.cj3 === true, r.cj3);
    ok('🎯 Cote juste : nos stats 1N2 + issue en or', r.cj1n2 === true, r.cj1n2);
    ok('📊 Loi des séries : cote de chaque pépite', r.loiCote === true, r.loiCote);
    ok('📊 Loi des séries : cotes ≈ estimées (lignes, 60 min)', r.loiEst === true, r.loiEst);
    ok('🏅 KHL Individuel : podium + pastilles', r.khlInd === true, r.khlInd);
    ok('🌍 Cartes joueur : drapeau + pays + âge', r.age === true, r.age);
    ok('⚖️ Pari méthode : confirmation (Annuler = Cockpit)', r.methConf === true, r.methConf);
    ok('🏁 Jouable en Cockpit : joueurs NHL / NBA / NFL (valeurs)', r.usJ === true, r.usJ);
    ok('🏳️ Cockpit : abandonner une série (P1, perte gardée, nouvelle mise)', r.ckAb === true, r.ckAb);
    ok('🏁 Cockpit : 🚀 Engager, 📈 Bilan, 🕒 Archive, 📅 Agenda, 🃏 Mes cartes déplacés', r.ckBil === true, r.ckBil);
    ok('🪜 Grilles 6 à 9 paliers + ⏳ attente pendant une série', r.grAtt === true, r.grAtt);
    ok('Critères : 📋 match par match (palier, mise, gain)', r.crMpm === true, r.crMpm);
    ok('Outils : taille des archives GitHub (seuils)', r.archTaille === true, r.archTaille);
    ok('Calculer mes séries : pari joueur NBA lu', r.serNba === true, r.serNba);
    ok('Critères : classement des joueurs du championnat (règles)', r.clsJ === true, r.clsJ);
    ok('Séries individuelles NBA : combinaisons', r.nbaMqV === true, r.nbaMqV);
    ok('Séries individuelles NBA : paliers DraftKings', r.nbaDk === true, r.nbaDk);
    ok('Séries individuelles NFL : cote TD DraftKings', r.nflDk === true, r.nflDk);
    ok('Séries individuelles NHL : cotes DraftKings par nom', r.nhlDk === true, r.nhlDk);
    ok('Agenda : cote DraftKings des cartes joueur', r.agDk === true, r.agDk);
    ok('Fenêtre de match : cotes joueurs DraftKings', r.cjH === true, r.cjH);
    ok('Foot : buteur DraftKings (fenêtre + Agenda)', r.ftDk === true, r.ftDk);
    ok('Agenda : buts d\'équipe DraftKings (plus / moins séparés)', r.teqDk === true, r.teqDk);
    ok('Fenêtre de match : cotes match / équipes', r.ceH === true, r.ceH);
    ok('Compétitions : 📦 Cotes gardées', r.arch === true, r.arch);
    ok('📦 PDF de la saison', r.archPdf === true, r.archPdf);
    ok('Tennis : style de jeu (bonus polyvalent)', r.tnStyle === true, r.tnStyle);
    ok('Tennis : BET45 face au book (écart, value, ligne)', r.tnBk === true, r.tnBk);
    ok('Cyclisme : profil d\'étape (échelle 600 m, type, D+)', r.rcProf === true, r.rcProf);
    ok('Tennis : correction « % réel » en pause (brut affiché, corrigé pour le suivi)', r.tnReel === true, r.tnReel);
    ok('Tennis : bilan par surface et période (8 tournées)', r.tnPer === true, r.tnPer);
    ok('Tennis : vitesse des courts (rapprochement ville / nom, classes)', r.tnVit === true, r.tnVit);
    ok('Tennis : rang Elo / rang ATP (classement flatteur ou non)', r.tnRang === true, r.tnRang);
    ok('Tennis : service / retour (simulation tie-break, jeux) + value 1,50-2,50', r.tnSv === true, r.tnSv);
    ok('Tennis : value en test (bloc testeurs, bilan à part)', r.tnTv === true, r.tnTv);
    ok('Curseurs US : onglets Quart-temps / Contexte', r.sgQt === true, r.sgQt);
    ok('Curseurs NFL : onglet TD / FG', r.sgTd === true, r.sgTd);
    ok('Tendances officielles : octobre = période de test, hors totaux', r.trTest === true, r.trTest);
    ok('Tendances officielles : bilans par mois + total de l\'année', r.bilMois === true, r.bilMois);
    ok('Filtre joueur : 2 ou plus + combiné', r.jouMin === true, r.jouMin);
    ok('Cotes en direct NBA (DraftKings - Live Odds)', r.cdNba === true, r.cdNba);
    ok('Cotes en direct MLB / NHL (DraftKings - Live Odds)', r.cdUs === true, r.cdUs);
    ok('Mur : pari par lieu + club du joueur', r.ufLieu === true, r.ufLieu);
    ok('Agenda gardé jusqu\'au prochain match', r.agCache === true, r.agCache);
    ok('Secours ESPN posé', r.espSec === true, r.espSec);
    ok('Agenda : page d\'attente', r.agAtt === true, r.agAtt);
    ok('Équipe préférée (sans doublon)', r.fav === true, r.fav);
    ok('Tendances : cote mini = cote du marché', r.trMin === true, r.trMin);
    ok('Tendances : gardées jusqu\'au match', r.trGarde === true, r.trGarde);
    ok('Quota des cotes (son quota / tout le monde)', r.qt === true, r.qt);
    ok('Tendances : cote ≈ books FR (DK − 6 %)', r.trFr === true, r.trFr);
    ok('Cockpit : bouton vidéo de la méthode', r.vidcp === true, r.vidcp);
    ok('CLV : cotes gardées en mémoire + cartes', r.clv === true, r.clv);
    ok('Joueur NHL du mur : fiche Stats', r.nhlj === true, r.nhlj);
    ok('Joueur foot du mur : fiche refaite', r.mj === true, r.mj);
    ok('Ticket Cockpit : pari joueur → carte du joueur', r.tkj === true, r.tkj);
    ok('Ticket Cockpit : adversaire au mur → pari contre', r.tkc === true, r.tkc);
    ok('Ticket Cockpit : joueur du ticket précédent effacé', r.tkJ === true, r.tkJ);
    ok('F1 direct : meilleurs secteurs + carte 10 min après la fin', r.f1bs === true, r.f1bs);
    ok('Mur : 3 paris 🌍 / 🏠 / ✈️ + paliers par montante', r.ufTout === true, r.ufTout);
    ok('Ticket : équipe absente du mur → carte joueur de ce club', r.tkClub === true, r.tkClub);
    ok('Mur : bénéfice du mois en cours', r.mois === true, r.mois);
    ok('Surebet : cote LAY (−) + Winamax en 1er', r.sbLay === true, r.sbLay);
    ok('Mes équipes rangées par sport', r.murSp === true, r.murSp);
    ok('NFL : drive en cours (terrain)', r.nflDr === true, r.nflDr);
    ok('Bank : abonnements (prélèvement mensuel, sans doublon, synchro)', r.abo === true, r.abo);
    ok('Bank : historique des mouvements (dépôts / retraits)', r.mvt === true, r.mvt);
    ok('Montante : une seule échelle par championnat (Liga / La Liga…)', r.lcCanon === true, r.lcCanon);
    ok('🏈 Palier d\'un autre sport retiré (49ers NHL)', r.lcSport === true, r.lcSport);
    ok('🚀 Mise max en mode unique (= simulation)', r.palUni === true, r.palUni);
    ok('🆚 Face-à-face points NBA (calcul)', r.faf === true, r.faf);
    ok('🎯 Ton pari en onglets par sport (foot / hockey / basket, libellés sûrs, ticket lu)', r.tonPari === true, r.tonPari);
    ok('👥 Liste des joueurs des 2 équipes (compétition choisie, sinon championnat)', r.ljListe === true, r.ljListe);
    ok('🏆 Prochaines 24 h : coupes jamais jouées par la carte retirées', r.ckComp === true, r.ckComp);
    ok('🪑 Pépites NBA : remplaçant sur les derniers matchs', r.tiH === true, r.tiH);
    ok('🏦 Synchro Bank : mouvements de l\'autre appareil appliqués une fois', r.bkSync === true, r.bkSync);
    ok('🏦 Total déposé = dépôts − retraits', r.bkTot === true, r.bkTot);
    ok('🔁 Virement entre deux comptes', r.vir === true, r.vir);
    ok('📜 Historique par mois + 🗑 (solde inchangé)', r.mvtMois === true, r.mvtMois);
    ok('✅ Engager : sport + pari de la carte dans le formulaire', r.ckEngP === true, r.ckEngP);
    ok('🏉 Pro D2 : historique sur l\'appareil → archives des critères', r.pd2h === true, r.pd2h);
    ok('⚽ Le match (Engager) : VS, lieu / date en boutons, vrais champs déplacés', r.leMatch === true, r.leMatch);
    ok('🃏 Carte à 2 joueurs : titre « A ou B » + 2 photos', r.duoCarte === true, r.duoCarte);
    ok('📊 Loi des séries 🚀 : 1 pas par match, séries séparées par sport', r.loiMatch === true, r.loiMatch);
    ok('📊 Pépite outsider (cote > 2,20) / 6 derniers du championnat non comptée', r.loiOut === true, r.loiOut);
    ok('🏒 Logo NHL de secours ESPN', r.nhlLogo === true, r.nhlLogo);
    ok('F1 : critères 4 saisons + Jouable en Cockpit (page F1 + onglet Saisons)', r.f1cr === true, r.f1cr);
    ok('NHL Séries individuelles : 🔍 Pépites (50 joueurs)', r.pep === true, r.pep);
    ok('Critères 4 saisons : Jouable en Cockpit ? (classement de la ligue)', r.crCls === true, r.crCls);
    ok('Critères : 📌 Garder sur la carte', r.garde === true, r.garde);
    ok('Séries individuelles : 📌 sur la carte du joueur', r.regGarde === true, r.regGarde);
    ok('Outils → Équipes : 🔄 Calculer mes séries', r.serie === true, r.serie);
    ok('Séries individuelles : clic redessiné dans la zone visible', r.regVis === true, r.regVis);
    ok('🔄 Calculer mes séries : joueurs NHL / foot', r.serJ === true, r.serJ);
    ok('🔄 Calculer sur une carte jamais calculée', r.serUne === true, r.serUne);
    ok('🏁 Cockpit BET45 (Tendances)', r.ck === true, r.ck);
    ok('🏁 Cockpit BET45 : calendrier et graphique', r.ckCal === true, r.ckCal);
    ok('🏁 Cockpit BET45 : jours à venir (Agenda) dans le calendrier', r.ckFut === true, r.ckFut);
    ok('🎫 Panneau « Ton pari » (PC) : moteur et lecture du formulaire', r.tkpc === true, r.tkpc);
    ok('🏀 Fiche stats joueur NBA / NFL du mur (archives) branchée', r.usj === true, r.usj);
    ok('📚 DraftKings + archives (matchs semblables) et 🚑 absents branchés', r.sbl === true, r.sbl);
    ok('➕ Paris perdus de la série en cours (Cockpit)', r.ckPer === true, r.ckPer);
    ok('➡️ 📉 Passer une série Cockpit en Cotes basses', r.versCb === true, r.versCb);
    ok('📂 Archive de la fiche : filtre Lieu', r.archLieu === true, r.archLieu);
    ok('⚽ Cote estimée par les buts (Poisson)', r.pois === true, r.pois);
    ok('🏁 Compétition de la série en cours', r.compSerie === true, r.compSerie);
    ok('📚 Foot calé sur DraftKings', r.dkFoot === true, r.dkFoot);
    ok('👤 Joueur écrit → cote DraftKings du joueur', r.dkJ === true, r.dkJ);
    ok('🔄 Exchange : commission 3 % sur le gain', r.exch === true, r.exch);
    ok('👤 Liste des joueurs du club + 📅 saisons', r.jl === true, r.jl);
    ok('🎯 Calculatrice : par les buts / DraftKings', r.cjPois === true, r.cjPois);
    ok('🚀 Mise Cockpit selon la cote', r.monMise === true, r.monMise);
    ok('🚀 Mode unique : série 📉 reprise', r.mode1 === true, r.mode1);
    ok('📉 / 🚀 pastilles et filtre Bilan', r.pastCote === true, r.pastCote);
    ok('🚀 Simulation mode unique + mises selon la cote', r.simUni === true, r.simUni);
    ok('🚀 Paris 📉 basculés en Cockpit', r.mode1b === true, r.mode1b);
    ok('📂 Filtre Lieu : reste sur l\'onglet ouvert', r.ongLieu === true, r.ongLieu);
    ok('🏁 Duos NHL / NBA (Jouable en Cockpit)', r.duos === true, r.duos);
    ok('🔍 Recherche + puces dans 🃏 Mes cartes', r.mcRech === true, r.mcRech);
    ok('🏁 Cockpit BET45 publié (gones) et lu sur bet45', r.ckPub === true, r.ckPub);
    ok('← Retour de la fiche : revient au Mur (pas Pari → Bilan)', r.ficheRetour === true, r.ficheRetour);
    ok('Noms Sofascore / Flashscore cachés à l\'écran', r.sansNom === true, r.sansNom);
    ok('🧮 Simulateur de série + seuil 1,50 / 1,60', r.simSerie === true, r.simSerie);
    ok('✏️ Modifier : P2 de la carte + cases remplies en vert', r.ufP2 === true, r.ufP2);
    ok('🏆 Meilleure série + 📍 en ce moment sur la carte', r.serSq === true, r.serSq);
    ok('Classement US par conférence / division', r.clsDiv === true, r.clsDiv);
    ok('💳 Abonnement : ↩️ Annuler un prélèvement', r.aboAnn === true, r.aboAnn);
    ok('Pari en cours sport individuel : photo + Les autres', r.ecInd === true, r.ecInd);
    ok('➕ Répartir sur plusieurs tickets : argent par bookmaker', r.rpTk === true, r.rpTk);
    ok('➕ Répartir : pari simple sur 2 books', r.rpRan === true, r.rpRan);
    ok('🎯 Choisis ta carte : fenêtre, recherche, choix', r.ccCarte === true, r.ccCarte);
    ok('🆚 Choisis l\'adversaire : logos, recherche, choix', r.advCh === true, r.advCh);
    ok('📷 Zone « Colle ici » : plusieurs tickets d\'un coup', r.rpZone === true, r.rpZone);
    ok('🧮 Simulateur : reprendre en cours de série', r.simRp === true, r.simRp);
    ok('Pari en cours terminé : gagné / perdu (équipe + 2 joueurs)', r.ecFin === true, r.ecFin);
    ok('Pari touchdown NFL terminé : vert / rouge (plusieurs joueurs, passes de TD exclues)', r.ecTd === true, r.ecTd);   /* 20261222a */
    ok('🎲 Projection NBA : score prévu, handicap et total DraftKings', r.pj === true, r.pj);
  ok('🚑 Projection NBA : absents affichés, joueur important signalé', r.pjAbs === true, r.pjAbs);
  ok('🎲 Projection NBA : bande ▸ / ▾ en tête de 📊 Avant-match', r.pjBande === true, r.pjBande);
  ok('🏁 Projection NBA après le match : score final et ✅ / ❌', r.pjFin === true, r.pjFin);
  ok('🚑 Projection NBA : « sans lui », score corrigé, pistes handicap, % calés', r.pjSans === true, r.pjSans);   /* 20261222h */
  ok('🏒 Projection NHL + 😴 repos + 🥊 revanche (NHL / NBA)', r.pjNhl === true, r.pjNhl);   /* 20261223b */
  ok('🏈 Projection NFL : % DraftKings, pistes 🐶 / ❄️, QB titulaire absent', r.pjNfl === true, r.pjNfl);   /* 20261223e */
  ok('🖼️ Carte équipe sans logo → logo de l\'index des archives', r.ulIx === true, r.ulIx);   /* 20261225a */
  ok('✏️ Pari modifié (adversaire / date) → match recherché à nouveau', r.metaSig === true, r.metaSig);   /* 20261228a */
  ok('🚑 Combiné « au moins un de » : matchs avec un absent comptés (bouton)', r.jab === true, r.jab);   /* 20261228b */
  ok('🚑 Joueur absent toute la saison / matchs ratés écrits sous la saison', r.jRate === true, r.jRate);   /* 20261230b */
  ok('🎯 Match par match : buts de chaque joueur du combiné', r.mpmJ === true, r.mpmJ);   /* 20261230c */
    { const sr = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');   /* 20261222c */
      ok('Archive : boutons des paris en ligne sur téléphone (2 copies + style)', (sr.match(/<div class="g45-hact" style="position:relative;display:flex;flex-direction:column/g) || []).length === 2 && /g45-hact-css/.test(sr) && /div:has\(> \.g45-hact\)/.test(sr) && /min-width:601px/.test(sr)); }
    { const sr = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');   /* 20261222e-f */
      ok('Archive : type de pari au-dessus des joueurs + logo de ligue hors du texte', /if \(_jn\) \{ typeTxt = '<span style="display:inline-block;margin:3px 0 1px;background/.test(sr) && /var vide = lim - maxR;/.test(sr)); }
    { const sr = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');   /* 20261222h */
      ok('🎲 Projection BET45 NBA : bloc branché sur la fenêtre de match (avant-match)', /window\._g45PjPoser = poser;/.test(sr) && /window\._renderGenericDetail\._g45Pj = 1;/.test(sr) && /if \(\(st\.state !== 'pre' && st\.state !== 'post'\) \|\| !cp\.date\) return;/.test(sr)); }
    { const sr = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');   /* 20261222g */
      ok('Archive téléphone : logos des 2 clubs en haut (2 copies + fiche ESPN hl/al + style)', (sr.match(/\+\(_lgA\.logos\?_lgA\.logos\(_scoreA\):''\)/g) || []).length === 2 && /function _g45LogoEquipe\(nom, h, meta\)/.test(sr) && /hl: logoDe\(dom\), al: logoDe\(ext\)/.test(sr) && /\.g45-lgw\{display:flex!important;\}/.test(sr)); }
    ok('Joueurs PC : colonnes archives + Mes joueurs', r.ldPc === true, r.ldPc);
    ok('📊 Classement : ligue / conférence / division', r.stdDiv === true, r.stdDiv);
    ok('Fiche : filtre Lieu + Types en entier colorés', r.lieuF === true, r.lieuF);
    ok('🏉 Critères rugby : phases finales reconnues (Compétition)', r.rgPo === true, r.rgPo);
    ok('Critères : sélecteurs redessinés dans la zone visible', r.crVis === true, r.crVis);
    ok('🔄 Calculer mes séries : joueur dans un pari d\'équipe', r.serJE === true, r.serJE);
    ok('NFL Yards + pépites NBA / NFL (pire série → paliers)', r.yards === true, r.yards);
    ok('Séries NHL sur 4 saisons + mises au choix', r.reg4 === true, r.reg4);
    ok('Séries NFL sur 4 saisons', r.reg4n === true, r.reg4n);
    ok('Séries foot sur 4 saisons', r.reg4f === true, r.reg4f);
    ok('Séries : dates de la pire série', r.pd === true, r.pd);
    ok('MLB Strikeouts + NBA 4 saisons + dates (Marqueurs)', r.mlbK === true, r.mlbK);
    ok('Compétitions NBA : onglet Séries individuelles', r.nbaSr === true, r.nbaSr);
    ok('Classements → Joueurs : catégories traduites', r.ldFr === true, r.ldFr);
    ok('Journées : blasons retrouvés par le nom', r.jrLogo === true, r.jrLogo);
    ok('Séries individuelles : seuil 2 ou plus', r.regs === true, r.regs);
    /* 20261215e : 🚑 absents sur les cartes de l'Agenda (absents simulés) */
    const agAb = await page.evaluate(async () => {
      try {
        if (typeof window._g45AbsLire !== 'function' || typeof window._g45AgAbs !== 'function') return 'fonctions absentes';
        const vrai = window._g45AbsLire;
        window._g45AbsLire = () => Promise.resolve({ sp: 'hockey', T: [{ nom: 'Minnesota Wild', L: [{ n: 'Kirill Kaprizov', st: 'Out', ty: 'Lower Body' }, { n: 'Marcus Johansson', st: 'Day-To-Day' }, { n: 'Mats Zuccarello', st: 'Out' }] }] });
        const el = document.createElement('div');
        const o = { sp: '🏒', nom: 'Minnesota Wild', adv: 'Toronto Maple Leafs', date: '2026-12-15', tx: 'Kirill Kaprizov Au moins un de (Kirill Kaprizov, Joel Eriksson Ek) buteur + Johansson passeur' };
        el.innerHTML = '<div data-g45agab="' + encodeURIComponent(JSON.stringify(o)) + '"></div>';
        window._g45AgAbs(el); await new Promise(r => setTimeout(r, 50));
        window._g45AbsLire = vrai;
        const t = el.textContent;
        return (/Kirill Kaprizov absent ce soirForfait · Bas du corps/.test(t) && /Marcus Johansson incertain ce soir/.test(t) && !/Zuccarello/.test(t) && (t.match(/Kaprizov/g) || []).length === 1) || t;
      } catch (e) { return e.message; }
    });
    ok('🚑 Agenda : joueur du pari absent', agAb === true, agAb);
    /* 20261215f : Prochaines 24 h (téléphone) : fiche rangée + 🔎 Critères + 🚑 */
    const ck24 = await page.evaluate(async () => {
      try {
        if (typeof window._g45CkTableau !== 'function') return 'tableau absent';
        const u0 = state.u, vrai = window._g45AbsLire, at = Date.now(), d = new Date();
        state.u = [{ n: 'Kirill Kaprizov', type: 'joueur', sport: '🏒', club: 'Minnesota Wild', s: 9, l: 1, note: '🏠 Au moins un de (Kirill Kaprizov, Joel Eriksson Ek) buteur' }];
        window._g45CkAg = { j: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), L: [{ t: at + 3600e3, n: 'Kirill Kaprizov', d: 1, adv: 'Toronto Maple Leafs', sp: 'hockey' }] };
        window._g45AbsLire = () => Promise.resolve({ sp: 'hockey', T: [{ L: [{ n: 'Kirill Kaprizov', st: 'Out' }] }] });
        let el = document.getElementById('ck-tdb'), cree = false; if (!el) { el = document.createElement('div'); el.id = 'ck-tdb'; document.body.appendChild(el); cree = true; }
        const h1 = window._g45CkTableau(); el.innerHTML = h1; await new Promise(r => setTimeout(r, 80));
        const h2 = window._g45CkTableau(), h3 = window._g45CkTableau(); if (h2 !== h3) return 'tableau instable (redessin = clignement)';
        const t = el.textContent, h = el.innerHTML;
        window._g45AbsLire = vrai; state.u = u0; window._g45CkAg = null; if (cree) el.remove(); else el.innerHTML = '';
        return (/🔎 Critères/.test(t) && /Kirill Kaprizov absent ce soir/.test(t) && /g45SerCrit\(/.test(h) && /Au moins un de/.test(t)) || t.slice(0, 300);
      } catch (e) { return e.message; }
    });
    ok('🏁 Prochaines 24 h : 🔎 Critères + 🚑 absent', ck24 === true, ck24);
    /* Chart.js vient d'un CDN, simulé ici : son absence n'est pas une erreur de l'appli. */
    const vraies = erreurs.filter(m => !/Chart is not defined/.test(m));
    ok('Aucune erreur JavaScript', vraies.length === 0, vraies.slice(0, 3).join(' | '));
  } catch (e) {
    ok('Ouverture de la page', false, e.message);
  }
  await navig.close(); serveur.close();
  let echecs = 0;
  resultats.forEach(([v, n, d]) => { if (!v) echecs++; console.log((v ? '✅ ' : '❌ ') + n + (!v && d ? '  → ' + d : '')); });
  console.log(echecs ? '\n' + echecs + ' échec(s) : NE PAS LIVRER.' : '\nTout est bon (' + resultats.length + ' contrôles).');
  process.exit(echecs ? 1 : 0);
});
