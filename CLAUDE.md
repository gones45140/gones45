# CLAUDE.md — GONES45 / BET45

Lis ce fichier EN ENTIER avant toute action (il est court exprès). Le détail de tout l'historique est dans HISTORIQUE.md
(à chercher avec grep, jamais à lire en entier). Mis à jour le 31/10/2026 (version déployée : 20270102g, même app.js sur gones45 et fenotte45).

## 1. Le projet

GONES45 (marque affichée : BET45) : PWA gratuite de suivi de paris sportifs,
développée en solo par Antoine (Orléans). Hébergée sur GitHub Pages
(gones45140.github.io/gones45), partagée avec des amis.

Antoine communique en français, souvent vite, avec des MAJUSCULES pour insister.
Réponds en français, simplement.

Antoine est malvoyant : texte blanc, grand (13–14 px minimum), contrasté.
Principe validé : « blason / logo derrière, bande sombre sous le texte ».

## 2. Règles NON NÉGOCIABLES

1. 100 % gratuit. Jamais d'option, de plan ou de service payant (Cloudflare,
   API, hébergement…). Ne pas reproposer Supabase.
   PROJET (expliqué par Antoine le 11/10) : AUJOURD'HUI tout est gratuit, pour lui comme pour les utilisateurs, et
   il ne paie RIEN → la règle s'applique pleinement. PLUS TARD : un abonnement utilisateurs (statut « soutien »
   user_supporter, verrou _g45AccesPremium déjà en place) apportera des rentrées ; ALORS il pourra payer des services
   pour faire évoluer l'appli tout en gardant une marge. Tant qu'il ne l'a pas dit, on reste au gratuit.
   Verrou premium aujourd'hui côté appli seulement → pour un vrai abonnement, vérifier côté serveur (Supabase / worker).
2. Changement visuel = maquette AVANT livraison. Décris ou montre le rendu,
   attends le « oui » d'Antoine, puis code. Une correction de bug purement
   fonctionnelle n'en a pas besoin.
3. SONDER AVANT DE CODER. Toute hypothèse non vérifiée sur une API (ESPN
   surtout) s'est révélée fausse au moins en partie. Si tu ne peux pas appeler
   l'API toi-même, donne à Antoine UNE commande console courte qui affiche
   exactement ce qu'il te faut (évite les réponses tronquées : supprime links,
   limite avec .slice(0,800)), et attends le résultat.
4. Ne refactorise pas app.js. ~3,4 Mo, un seul fichier, volontairement.
   Ajoute des blocs commentés, datés, qui expliquent le POURQUOI.
5. Région dupliquée : plusieurs fonctions existent en DEUX copies
   (toggleQuickStat, saveEditBet, g45SofaClassement, NBA_TEAMS,
   resolveNbaTeam, loadTeamCompo…). Toujours `grep -c` et corriger les deux.
6. Pas de secrets dans le code (clés, jetons).

## 3. Fichiers et versions (?v=)

DEUX DÉPÔTS GITHUB : gones45140/gones45 et gones45140/fenotte45 (un AUTRE dépôt).
(GONE45140/GONES45 et gones45140/manifest.json existent aussi : ne pas y toucher.)
3e dépôt PUBLIC gones45140/gones45-archives (créé par Antoine le 30/10) : archive des cotes + feuilles de match, ses PROPRES robots (cotes-archive toutes les 2 h, rattrapage à la main) ; lu par l'appli en raw.
app.js est déposé dans les deux ; indexfenotte.html et auth-guard.js
n'existent QUE dans fenotte45 — une session cloud sur gones45 ne les voit pas :
les demander à Antoine.

| Fichier | Dépôt | Rôle |
|---|---|---|
| index.html | gones45 | page principale, charge `app.js?v=…` |
| indexfenotte.html | fenotte45 | variante, charge `auth-guard.js?v=…` |
| auth-guard.js | fenotte45 | garde d'accès, crée le script `./app.js?v=…` (s.src) |
| app.js | les deux | toute l'application |
| worker.js | Cloudflare Worker fd-proxy.touraine-antoine.workers.dev (proxy CORS, cron, push) — DÉPLOYABLE PAR CLAUDE depuis le 15/10 (logs / observability COUPÉS le 29/10 : Cloudflare les fait payer au volume dès le 01/12 — ne pas les rallumer) : secret réseau CLOUDFLARE_API_TOKEN (Bearer, api.cloudflare.com/client/v4/, droits : Scripts Workers Modifier, reste Lu), compte 484f39cfd0f071e821782d569d5ed76d. TOUJOURS : télécharger le script (content/v2) + settings, garder une copie, PUT multipart avec les liaisons NON secrètes réécrites (ai AI, d1 DB, kv PUSH_KV, VAPID_PUBLIC / VAPID_SUBJECT) + keep_bindings [secret_text] + observability, puis revérifier liaisons et cron (*/5). |
| style.css | les deux (identiques) | `?v=20260927i` dans index.html et indexfenotte.html |

À CHAQUE livraison, monter la version aux 3 endroits (format AAAAMMJJ + lettre) :
index.html (app.js) dans gones45 ; indexfenotte.html (auth-guard.js) et
auth-guard.js (s.src d'app.js) dans fenotte45. Livrer app.js dans LES DEUX dépôts.

Contrôle : `grep -on "?v=2026[0-9]*[a-z]" index.html indexfenotte.html auth-guard.js`

fenotte45 : TOUJOURS livrer ensemble app.js + indexfenotte.html + auth-guard.js
(consigne d'Antoine). Plus de lettre après « z » dans la journée → prendre la date
du lendemain + « a » (ex. 20260927z → 20260928a) : ce n'est qu'une clé de cache.
gones45 reçoit des commits automatiques « Sync paris Antoine » (fichier chiffré
données/paris_antoine.json, toutes les minutes quand l'appli tourne) : avant de
pousser, `git fetch origin main && git rebase origin/main`, sinon le push est refusé.

## 4. Procédure de livraison

1. `node --check app.js` (et tout fichier JS modifié), puis OBLIGATOIRE :
   `node tests/smoke.js` (dans gones45) — ouvre l'appli dans Chromium, tout
   l'extérieur simulé, 11 contrôles (démarrage, pari simple + joueur, montante,
   render, fenêtre de match, Outils/santé, règles gagné/perdu, avis IA, radars, zéro erreur JS).
   Code de sortie 1 = NE PAS LIVRER. Ajouter un contrôle quand on crée une
   fonction importante.
2. Simulations node : extraire la zone modifiée (entre deux repères de texte),
   la charger dans vm avec des faux fetch / localStorage / document, et vérifier
   les cas limites. Donner le nombre de tests passés.
3. Les harnais de tests découpent le code entre deux repères : si tu modifies un
   repère, le test casse sans que le code soit faux → recaler le repère.
4. Monter ?v= (section 3).
5. Vérifier les fichiers livrés octet par octet (cmp). Le 22/09, un ancien
   app.js était parti à côté d'un index.html neuf.
6. Commit clair en français : `20260928d — filtre X : …`.
7. Rappeler à Antoine : Ctrl+Maj+R (seulement). NE PLUS donner la commande console de contrôle des scripts (27/10 :
   « à chaque fois tu demandes mais je le vois direct » — la version app.js?v=… s'affiche dans les liens de sa console).

## 5. Où trouver les choses (le détail est dans HISTORIQUE.md)

TOUT le détail daté (pourquoi, sondes, pièges, captures, confirmations d'Antoine) est dans HISTORIQUE.md, mot pour mot.
AVANT de toucher une zone : `grep -n "<fonction ou mot-clé>" HISTORIQUE.md` puis lire autour. Ne pas lire HISTORIQUE.md en entier.
Index des zones (fonction d'entrée → mot à chercher dans HISTORIQUE.md) :
- Saisons hors foot `_g45SaisonsGen` (l'ancien loadNbaSaisons n'est plus affiché) · foot `loadTeamSaisons` · critères 4 saisons `_g45CrHtml`
- Séries individuelles `_g45RegBloc` / `g45RegOuvrir` / `_g45RegCalc` / `_g45RegHtml` / `_g45RegPhotos`
- Compétitions `loadCompetTab`, `_g45CompetMatchs`, `_g45CompetEquipes`, classements `g45ClsRender` / `_g45ClsRenderUS` (stats d'équipe NBA prises / subies des feuilles archivées `_g45BxLire` / `_g45BxClasser`, aussi 🛡️ Adversaire de ⚖️ Plus ou moins ?)
- Fenêtre de match `_renderGenericDetail` (hors foot), `_renderSaisonDetail` (foot), NHL avant match `_g45NhlAvPoser` ; foot ⚔️ Attaques & défenses + 🌦️ Météo `_g45Adm` (Open-Meteo, 20261220g) ; critères foot 🛡️ Adversaire `advFootHtml` / `meteoHtml` (20261220f)
- Agenda (dans le monde du Cockpit depuis 20261104m, #ck-ag) `loadCalendrier` (`_agSuivis`, `_agJou`, `_agPalier`, cache 'ag1'), cotes `_g45AgCotes`
- Ticket `_g45TicketIa` / `_g45TicketRemplir` / `_g45TicketRemplirCockpit` / `_g45TkRacines`
- Paris : comptabilité `_g45BetEffetTotal` / `_g45BetAppliquer` (seule source de vérité), cartes « en cours » (data-g45ec), synchro `_g45PushBetsGithub` / `_g45BetsFusion` ; 📊 stats des joueurs sous les paris terminés `_g45StBande` (20270101a)
- 🧩 Bankrolls séparées (mode spécial state.bkOn, 20270101d) `_g45Mb` / `g45MbChoisir` (sélecteur case BANKROLL, choix par appareil g45_bkSel), paris h.bk, state.bks
- Mur / accueil `_g45AccRegrouper`, cartes joueur `_g45JoueurVisLire`, logos `g45LogoUrlDe`, fond `_g45FondLogo`, limite bet45 `_g45MurLimite`
- 🎲 Projection BET45 NBA (fenêtre de match avant-match, archives, 20261222h) `_g45PjProjeter` / `_g45PjHtml` / `_g45PjPoser`
- Tendances `g45TrRun` / `_g45TrRender`, officielles `_g45TrOffHtml` (robot .github/scripts/tendances.mjs), sélection du jour `_g45TrSelHtml`, 🏁 Cockpit BET45 `_g45CkHtml` (Cockpit d'Antoine PUBLIÉ par gones dans données/cockpit_bet45.json `ckPublier`, lu par bet45 ; cartes du mur qui jouent, séries u.psL de « 🔄 Calculer mes séries » `g45SerLancer`, Outils → Équipes), 📊 Bilans `_g45BilHtml` (gones, sélecteur Officiel / Test / Pause par pari → données/robot_reglages.json { etat } lu par le robot ; test / pause suivis dans J.pz)
- Tennis (analyse ESPN) `g45TnAnalyser` / `_g45TnSaison` / `_g45TnCalc` / `_g45TnSurf`, bouton Tendances perso `_g45TnPerso`, Elo `_g45TnEloDe`, recherche joueur `searchTennisPlayer` / `_g45TjCalc`, classement par surface `_g45TcListe` (robot .github/scripts/elo.mjs)
- Marqueurs `g45ButeursView`, `g45MarqueursUS`, `g45NbaMq` · CLV `g45ClvView` · quota cotes `_g45QtHtml`
- IA du match `_g45MultiAI` · articles `_g45ArticleBloc` · santé `g45SanteTester` (gones seulement : `_g45SanteActive`)
- 🎿 Biathlon (IBU biathlonresults.com) `g45BiaOpen` / `g45BiaCourse` → `_g45BiaCourseV2` (photos, tirs en ronds, ski, 20261220n ; courses d’une étape 20261220o)
- KHL `g45KhlDetailMatch`, Euroleague / Pro A `_g45ElRendre`, Top 14 / Pro D2 `g45LnrRender` / `_g45Pd2Rendre`, NRL `g45NrlStatsRender`, KBO `_g45KboRendre`, F1 `g45F1Detail` / `_g45F1Off…` (rappel 🔔 15 min avant : worker `f1Rappel` ; tracés à l'avance : robot gones45-archives f1-traces, 20261121a)
- Stockage `_G45_CACHE_PREFIXES` / `_G45_CACHE_MORTS` (nouvelle version de clé = ancienne dans MORTS), nettoyage ?menage=1, diagnostic ?diag=1
- 🏉 Pro D2 historique LOCAL (CGU LNR : jamais dans gones45-archives) : IndexedDB g45pd2h, `_g45Pd2Hist` / `_g45Pd2Arch` (archives virtuelles rugby/prod2/… lues par aLire), worker host=lnr &ex=lite / &ex=st (20261127h)
- 📊 Loi des séries (onglet Cockpit 'loi', 20261105r) : robot gones45-archives loi-series.yml / .github/scripts/loi_series.mjs (chaque matin) → loi/loi_series.json ; app `loiHtml` / `g45LoiCreer` ; 🔎 Critères de n'importe quelle équipe (20261106i, index loi/equipes.json, `loiCrHtml` / `g45LoiCrCarte`)
- 🏁 Monde du Cockpit (onglet #t-cockpit, bouton barre du bas, interrupteur state.ckOn dans Outils → ➕ Équipes, 20261104o) `_g45CkTableau` / `g45CkOuvrir` / `_g45CkPoser` ; grilles `_g45Grille(u)` (u.g perso / STRATS), `_g45GrilleDemande`, mise % `_g45PctDessiner` ; 🎯 objectif bankroll → tout à P1 `_g45ObjHtml` / `g45ObjRaz` (20261218a) ; seuil de la formule `_g45Seuil(u)` (1,50 défaut / 1,60 si state.seuil160 ; par carte u.seuil 'l' / 'a', 20261130x), P2 × 2,5 ou × 3 `_g45P2(u)` (state.p2x3 / u.p2 't', 20261130z), 🧮 Simulateur de série (Calculatrice, `_g45SimSerie`, 20261130w)
- Secours ESPN : 2e adresse site.web (20261101s) puis 🪞 miroir GitHub gones45-archives/miroir (robot miroir.mjs, 20261101u) puis copie IndexedDB g45esp ; relais TheSportsDB (worker host=tsdb), Social (social.js, 2 projets Supabase)

PIÈGES À NE JAMAIS OUBLIER :
- Fonctions en DEUX copies (render, loadTeamCompo, openClub, deleteArchived, pari, rendu des cartes du mur…) : `grep -c`, corriger les deux.
- Beaucoup de fonctions sont ENVELOPPÉES par des blocs en fin d'app.js : chercher toutes les affectations (`nom = ` / `window.nom = `).
- Les harnais de test découpent entre deux repères : un repère modifié casse le test.
- Script de patch écrit avec Write : les \uXXXX deviennent de vrais caractères → recaler les repères.
- Un écran qui se redessine après une recherche doit toujours voir un résultat « connu » ensuite (sinon boucle sans fin, cf. 20261016p).
- Hors bet45 seulement (outils d'Antoine) : `_g45SanteActive()`.

## 6. Interdits et sujets clos (détail : HISTORIQUE.md)

- Respecter les CGU : NE PAS lire lnh.fr, fis-ski.com, koreabaseball.com, npb.jp, football-data.co.uk, Transfermarkt, FotMob, Flashscore,
  motogp.com au-delà de l'existant ; pas de jeton lnb.fr ; pas de scraping de bookmakers / Oddsportal / DraftKings ; pas de multi-comptes
  pour contourner un quota ; Polymarket (ANJ) et Kalshi abandonnés ; jamais les photos de be-basketball.
  LNR (lnr.fr) : CGU = usage personnel et strictement privé seulement → pas d'archivage LNR dans gones45-archives (public) sans autorisation (03/11).
- Abandonné / refusé (ne pas reproposer) : NPB, handball, ski alpin (16/11 : FIS interdit, ESPN rien, TheSportsDB sans Coupe du monde), Workers AI (IA), BTS The Odds API par match, stats live Pro A Sofascore,
  mi-temps Pro D2, papier peint clair, panneaux pub autour du terrain, tuile « ➕ Ajouter », mode Survivor L1 (08/11 : le Discord préfère séparer jeu et paris), avis IA sur mon pari dans le formulaire (25/11 : « ça apporte rien », l'IA du match de la fenêtre de match suffit).
- Antoine parie sur la FIN des séries : ne pas lui refaire la leçon sur le « biais du parieur ».

## 7. Reste à faire / en attente (détail : HISTORIQUE.md § 7)

- ⏸️ PAUSE DÉCEMBRE 2026 (Antoine, 30/11 : « coupure en décembre, reprise en janvier ; ça me permettra de voir ce qui ne fonctionne pas et de profiter de Noël »). À LA REPRISE : demander à Antoine sa liste de ce qui ne marche pas ; faire les bilans prévus mi-décembre (Loi des séries 16/12, pépites joueurs 19/12) ; confirmations à l'écran en attente (fiche d'équipe 20261130b → v : bannière / blason, prochains matchs, écriture blanche partout, noms Sofascore cachés). Mode 🆕 Lissé (formule jusqu'à 1,60) DISPONIBLE mais Antoine garde le mode d'aujourd'hui (30/11) : à reparler avec le 🧮 simulateur.
- ⚾ Lanceurs MLB dans l'Agenda : sonde probables à faire par Antoine (ou mars).
- 🏒 1N2 NHL 60 min = ESTIMÉ (_g45Nhl1N2, 20261031x, vainqueur DraftKings + propBet 153 prolongation, marge type Winamax) ; vraie source 3-way à chercher : TheRundown (sonde à faire, quota).
- Cotes en direct hors foot : NBA (20261020q), MLB et NHL (20261024p), NFL (20261025l) BRANCHÉES (core odds provider 200).
- Abonnement : EN RÉFLEXION (Antoine, 30/10 : « ça m'aide pour moi perso et mes amis » ; pas de commercialisation sur ESPN — risque technique + CGU ; le DON reste). Plan prêt, NON codé (_G45_ABO_PLAN false) ; micro-entreprise reportée ; verrou serveur à faire le moment venu. PAS AVANT JANVIER 2027 (Antoine, 28/10). AVANT le lancement : (1) Groq passé en payant (Dev Tier) — aujourd'hui UNE clé gratuite partagée par tous (limites 429, ex. vision 1000 tokens de sortie / min) ; (2) audit des CGU « usage commercial » de chaque source (ESPN = API interne non officielle, risque n°1 ; TheSportsDB clé 123 ; Jolpica ; API NHL ; Groq gratuit ; logos / photos / cotes) → remplacer ou payer.
- RGPD : SQL supprimer-compte.sql à installer par Antoine dans les 2 projets Supabase.
- 🎾 Cotes tennis : TheRundown (gratuit, worker /rundown, secret RUNDOWN_KEY) branché dans le robot (20261020m). Cote book + 💎 value dans l'analyse et les résultats : FAIT (20261022w). À faire : autres sports via TheRundown selon la consommation.
- 🎾 vers le 10/11 : BILAN du suivi BET45 / book (J.dz dans tendances_officielles.json, TOUS les matchs avec cote depuis 20261023c ; p brut, pr corrigé, f book) : qui est le plus juste ? → recaler / mélanger avec le book. Correction « % réel » EN PAUSE (_G45_TN_REEL_PAUSE) d'ici là. Même jour : bilan des 🧪 value tennis en test (J.tv, cote 1,50-2,50, cote FR × 0,94) → vraie sélection si positif, sinon arrêt. FAIT le 11/11 (HISTORIQUE) : book plus juste, value BET45 négative, J.tv 3/9 → Antoine : on LAISSE EN TEST pour l'instant.
- 🏀 15/11 : AVANT de remettre les points NBA dans la sélection officielle (NBA_PAUSE, tendances.mjs), contrôler le % de réussite des points NBA (ligne ESPN et +3 %) — demande d'Antoine. Même jour : buts NHL (NHL_BUTS_PAUSE, 20261023w ; NHL 3/12 au 23/10) et total de points NFL (NFL_PTS_PAUSE, 23x) en pause → décider s'ils reviennent. Antoine peut le faire SEUL dans Tendances → 📊 Bilans (gones), sélecteur + « Mettre en ligne » (abonnement Claude REPRIS pour un mois le 02/11 : Claude peut faire ce bilan avec lui).
- TheRundown (gratuit) : PAS de rugby ; sports dispo 1 NCAAF, 2 NFL, 3 MLB, 4 NBA, 5 NCAAB, 6 NHL, 7 UFC, 8 WNBA, 9 CFL, 10 MLS, 11 EPL, 16 C1, 33 C3, 34 Liga MX, 38 ATP, 39 WTA, 40 golf, 41 F1 → 2e source de cotes possible (direct NHL / NFL / MLB, foot, F1). Tendances rugby = stats sans cote (à faire si Antoine veut).
- 📅 1 AN DU 1er PARI (date affichée sous Bénéfice, 20261025f) : Antoine veut un BILAN PDF de l'année gardé, puis bénéfice / pertes repartis de 0 en gardant la bankroll (idée : date de départ du bénéfice, paris NON supprimés).
- 🏍 MotoGP EN PAUSE (25/10, confirmé 27/10) : api.motogp.pulselive.com = 403 (bloqué par MotoGP, NE PAS contourner, CGU) ; TheSportsDB 4407 clé gratuite = inutilisable (eventsseason : 15 séances du 1er GP seulement ; eventspastleague : 1 GP sans résultat). Ne pas reproposer sans nouvelle source gratuite et autorisée. ÉCRANS RETIRÉS le 27/10 (20261027i, demande d'Antoine) ; saisie de paris 🏍 gardée.
- 🏁 « Jouable en Cockpit ? » : F1 (20261027d), équipes foot / NHL / NFL / NBA / MLB (20261027h ; NHL et NFL VUS par Antoine sur vraies données le 29/10, archives : Chicago, Bills 72 % / 🏠 83 %), pépites NHL (20261027g), pépites NBA / NFL + 📏 Yards NFL (20261027j), Séries NHL / NFL / foot 4 saisons + dates (k–m, v), 🔥 Strikeouts MLB + NBA 4 saisons (n) — à confirmer sur vraies données.
- 🏦 Cotes joueurs DraftKings (propBets ESPN, 20261030j-k) : NBA (Milestones), NFL (TD), NHL (buteur / passeur / pointeur, joueur retrouvé par le nom, 20261030n), Agenda joueurs (o), fenêtre de match (p) et FOOT (buteur / 2 buts / carton, q) FAITES ; foot « les deux marquent » (152) dans l'Agenda par l'ORDRE (1er = oui, comme la page ESPN, w) ; buts d'équipe foot 253 / NHL 151 dans l'Agenda (plus / moins séparés par la logique, t) ; ⚡ Décisif foot ESTIMÉ (buteur + passeur, t) — NHL Agenda CONFIRMÉ par Antoine (capture 29/10 : Pastrnak / Celebrini passeur 1,74 / 1,64) ; NFL à confirmer à l'écran. MLB : en mars (saison finie).
- 📦 Archive des cotes d'avant-match (DÉPÔT gones45140/gones45-archives depuis 20261031a : robot cotes-archive.yml / .github/scripts/cotes_archive.mjs lancé TOUTES LES HEURES par le worker (GitHub seul le retardait, 30/10), rangé cotes/<sport foot|hockey|basket|football-us>/<ligue>/<saison juillet→juin, ex. 2026-27>/matchs/AAAA-MM.json + index PAR SAISON equipes.json, equipes/<id>.json, joueurs.json, joueurs/<idEspn>.json (20261031b-c) + carrière par sport cotes/<sport>/joueurs/<idEspn>.json (transferts, 20261031h) ; robot rattrapage.yml = 4 saisons passées, score + feuille + cotes de clôture, fiches r: 1 ; FAIT le 29/10 pour 11 ligues ≈ 23 000 matchs, 252 Mo ; + MLB, ned.1, por.1, fra.2, bra.1, arg.1, sélections (saisons civiles « 2026 ») le 31/10) : fenêtre d'un match FINI → bloc 📦 (_g45ArchMatchHtml, 20261031u) ; onglet Compétitions → championnat → « 📦 Cotes gardées » (g45CotesArch, 20261030y ; équipe / mois, score final + FEUILLE DE MATCH ajoutés par le robot après le match (f, bu, st : buteurs / passeurs / stats joueurs, 20261030z) → ✅ / ❌ et 📋 dans l'onglet). PDF par CHAMPIONNAT et par SAISON (Antoine : « fin d'année en PDF, nouveau PDF l'année d'après » → « année footballistique » → « ou NHL, par saison en fait ») : FAIT 20261031w : robot pdf-saison (gones45-archives, le 3 du mois) → pdf/<sport>/<ligue>/<saison>/<Championnat>.pdf + equipes/<Club>.pdf pour chaque saison terminée à partir de 2026-27 (bouton ligue + saison pour une ancienne) ; + bouton 📄 dans l'onglet (20261031i). Vérifier aussi « les deux marquent » (1,38 / 3,00 identiques sur 2 matchs au 1er passage).
- 🎯 CAP (Antoine, 31/10) : « le but est de ne plus aller chercher les archives dans ESPN mais sur GitHub ; ESPN servira toujours pour le direct et autres ; on continuera de remplir petit à petit » → une fois le rattrapage 4 saisons fini, brancher les écrans d'HISTORIQUE (séries 4 saisons, critères, Séries individuelles, Cockpit…) sur gones45-archives, écran par écran, en comparant les chiffres avec ESPN avant de basculer. FAIT le 29/10 (20261031k → s) : critères 4 saisons (foot, NHL, NBA, NFL, MLB équipes), Séries individuelles foot / NFL / NBA (NHL = nhle.com + secours archives), Séries équipes / Cockpit, chaque fois COMPARÉ à ESPN avant bascule (notes HISTORIQUE). ESPN reste en secours.
- 💶 Simulation Cockpit des critères : étape B FAITE (20261103i) pour les paris de résultat seuls (vraie cote de fermeture m[12]) ; foot 5 saisons remplies par le robot handicaps.yml « foot » (lancé le 03/11, vérifier qu'il a fini : ml / hc / tot avant 2025-26).
- 🎯 « A passé la ligne du book » pour les JOUEURS NBA (critères) : VRAIES lignes over / under gardées (fiche.j[id].o types 1 pts, 2 passes, 3 rebonds, 4 3pts, 87-90 combinés ; toute la saison 2026-27 relue le 03/11, 20261103f) → FAIT (20261103h, bouton « 🎯 Ligne du book »). Équipes : handicap (b), total match (d), total équipe (f) FAITS.
- 🏉 Critères rugby sur les archives FAITS (20261103k : onglet Essais, joueurs essai / points buteur / titulaire, Jouable en Cockpit équipes + joueurs 20 matchs mini) — à confirmer par Antoine à l'écran (Top 14, NRL).
- 🏁 Monde du Cockpit : ÉTAPE 1 FAITE (20261104h : interrupteur, désactivé par défaut sauf si déjà des paris de montante ; Tableau de bord) ; 20261104i : formulaire de montante (#sub-strat), Bilan Cockpit et Archive Cockpit DÉPLACÉS dans le monde (onglets 🚀 Engager / 📈 Bilan / 🕒 Archive) ; 20261104k : Cockpit BET45 aussi (onglet 📊 ; Tendances le garde en « 🏁 Cockpit d'Antoine » pour qui n'a PAS le Cockpit = vitrine, futur coin abonnement) ; 20261104l : Mises par palier → onglet 🪜 Mes grilles (la case « Je joue en montante » reste dans Outils) ; critères : 💶, 📋 et « Jouable en Cockpit ? » (aussi F1) cachés si le Cockpit est coupé ; 20261104m : AGENDA (#t-cal) déplacé dans le monde (onglet 📅), bouton Agenda de la barre caché pour tous (Cockpit coupé → showTab('t-cal') ouvre ⭐ Suivies) ; 20261104p : onglet 🃏 Mes cartes (#ulist + « Calculer mes séries » déplacés le temps de l'onglet ; séries cachées dans Outils → Équipes). FAIT au 04/11 (20261104q → z) : onglets dans l'ordre d'Antoine (Tableau de bord, Mes cartes, Mes grilles, Engager, Bilan, Archive, Agenda, Cockpit BET45, 🔍 Trouver), 🏳️ Abandonner une série, Séries individuelles / Séries équipes réservées au Cockpit, PDF des cotes gardées réservé à gones. Compte test « ami » d'Antoine : badgone36 (bet45, Cockpit coupé). RESTE à vérifier : cartes du MUR (paliers / pire série visibles sans Cockpit ?). CLV, critères, % de bankroll, Bilan global : laissés hors du Cockpit (servent à tous).
- ⚖️ Méthodes (06/11) : simulation des critères en 🚀 / 🐚 Fibonacci / 🪜 D'Alembert / 📏 fixe FAITE (20261106f) ; Engager par méthode FAIT (20261106g : onglets, paliers u.lm à part, paris méthode = paris simples isS faux) ; filtre Bilan / Archive FAIT (20261106h).
- 🏒 KHL (Antoine, 06/11 : « on n'a pas fait la KHL, faudra le faire ») : absente de la Loi des séries et de 🔎 Critères (pas d'archives KHL dans gones45-archives) → SOURCE = notre site russe khl.ru déjà utilisé par l'appli (g45KhlApi, event_v2…) : robot d'archivage KHL (saisons passées + chaque jour), puis Loi des séries et 🔎 Critères.
- 🏒 BUTS PAR TIERS-TEMPS NHL + KHL dans les critères (onglet Buts, Antoine 06/11) : les archives n'ont QUE le score final (f {h,a}, m[4]) → ajouter les scores par période (ESPN linescores NHL, event_v2 khl.ru) au robot + rattrapage, puis critères par tiers = marchés du book montrés par Antoine (captures Omsk / CSKA) : tiers avec le plus de buts (1er / 2e / 3e / plusieurs), résultat du tiers 1N2, équipe qui marque le 1er but du tiers (ou aucun), nombre de buts du tiers +/− 1,5, les deux marquent dans le tiers, handicap ±0,5, vainqueur remboursé si nul, double chance. SONDES 06/11 : NHL ESPN scoreboard competitors[].linescores [{value, period 1/2/3}] ✅ ; KHL event_v2 : goals[] {time s, score « 5:0 », period} + matchs passés avec scores {first_period « 0:3 », second_period, third_period, overtime, bullitt} ✅ ; event_v2 3001039 coupé : worker corrigé le 06/11. events_v2 (liste LÉGÈRE, 16 par page, stage 407 = saison en cours) a AUSSI scores {first_period, second_period, third_period, overtime, bullitt} + score ✅ → archivage KHL rapide sans fiche lourde (sauf « 1er but du tiers » = goals[] de event_v2). FAIT 06/11 : 1) NHL tiers 5 saisons (≈ 98 %), 2) archive KHL 5 saisons (3 652 matchs, robot khl.yml chaque matin), 3) onglet ⏱️ Tiers-temps des critères (20261106m, NHL + KHL ; KHL via 🔎 Critères). « 1er but du tiers » FAIT (20261106v : NHL plays ESPN + déduction ; KHL déduction seule, cas 1-1 non comptés) ; KHL dans les pépites de la Loi des séries FAIT (20261106u) ; fiche équipe KHL : critères FAITS (20261106n). ⚠️ Compétitions → KHL → Individuel = « Statistiques joueurs KHL indisponibles » (capture 06/11) : players_v2 / event_v2 khl.ru rendus COUPÉS par webcaster et gardés en cache → worker CORRIGÉ le 06/11 (JSON incomplet jamais gardé, 2e essai) : à revérifier par Antoine.
- 📊 Classement NHL Global / Domicile / Extérieur : FAIT (20261108f, archives) — à confirmer à l'écran par Antoine.
- 🏁 « Jouable en Cockpit ? » JOUEURS NHL / NBA / NFL : FAIT (20261107b, usClsJHtml ; vérifié archives NHL pointeur 🏠 : McDavid / Draisaitl / Pastrnak pire 2, Zacha 5) — à confirmer à l'écran par Antoine.
- 🎯 Calculatrice Cote juste : FAIT (20261108f bloc + 20261108g match : championnat, 🏠 / ✈️, panneau de critères complet, marge du book) — à confirmer à l'écran par Antoine.
- 🏀🏈 « Quart-temps / mi-temps avec le plus de points » NBA / NFL : FAIT 20261123e (archives pe, onglet ⏱️ Quart-temps) — à confirmer à l'écran par Antoine.
- 📊 Loi des séries vers le 16/12 : refaire le tableau par tranche de cote des pépites (seuil « non compté » à 6 depuis 20261116h, passé à 4 le 19/11 par Antoine (20261119d) → regarder la tranche 3–4).
- 👤 Pépites JOUEURS de la Loi des séries (18/11, NHL / foot / NBA / NFL, règles dans HISTORIQUE 20261118h → s) : « on laisse comme cela, on ajustera plus tard » (bruit NBA, seuils saison entière, cote 1,60 NBA). Vers le 19/12 : bilan des pépites joueurs retirées « book trop loin » (nf 6, écart > × 1,40) → resserrer / desserrer la limite.
- 🎯 Cote estimée US (19/11, tests archives : NHL 1 740 m., NBA 1 540 m. → historique des équipes ≈ pas mieux qu'une constante ; foot 1 894 m. → historique OK) : ligne « 📚 DraftKings + archives » dans « Ton pari » FAITE (20261120x, robot semblables.yml) — à confirmer à l'écran par Antoine ; face-à-face proportionnel (w) FAIT. 🚑 Absents dans « Ton pari » FAIT (20261120v, NHL / NBA / NFL, summary ESPN) — foot : ESPN rien, API-Sports gratuit refuse la saison en cours (sondés 22/11) → PREMIER LEAGUE seule via FPL (20261123r), autres championnats : aucune source gratuite autorisée ; à confirmer à l'écran par Antoine.
- 🏎 20261121a : vérifier le 1er passage du robot f1-traces (hors séance) et le rappel 🔔 au GP du Qatar (FP1 27/11 13:30 UTC).
- 🎯 Cote estimée foot : « par les buts » (Poisson archives, 20261122m) + « 📚 Calée sur DraftKings » (20261122n, 1N2 + BTS 152 + buts par équipe 253) + Calculatrice Cote juste (20261122u) — à confirmer à l'écran par Antoine.
- 🚀 MODE UNIQUE 🚀 + 📉 (maquette 21/11) : FAIT 20261122v-x (mise selon la cote, fusion + reprise des séries 📉 state.mode1, pastilles + filtre Bilan) — à confirmer à l'écran par Antoine.
- 🖼️ BANNIÈRES : FAIT 20261130c (Cockpit bannière + logo pour les cartes « logo au centre » sauf France ⚽, France 🏉 = écusson rugby, Shiffrin = photo Wikipédia) ; France ⚽ Cockpit = photo Commons XI France – Sénégal 16/06/2026 (20261130d)  ; PSG Cockpit = photo Commons Parc des Princes (20261130g). À confirmer à l'écran par Antoine.
- 👥 Avec / sans un coéquipier + 🏀 5 majeur (Ton pari) : NBA FAIT 20261213g-h (onglet 👥 Coéquipiers des critères, 5 modifiable) ; FOOT FAIT 20261214a (⚽ 11 type modifiable, absents Premier League seule) ; NHL FAIT 20261214b (⛸️ 5 plus utilisés + 🥅 gardiens ; absents du prochain match NHL dans l'onglet des critères : archives sans matchs à venir → seulement si le pari a adversaire + date) ; NFL FAIT 20261214d (🏈 attaque type QB + coureur + 3 receveurs, 🎯 son quarterback) ; MLB FAIT 20261214h (⚾ 8 batteurs les plus utilisés, absents pas lus) ; rugby plus tard (Antoine : « ok pour les autres sports »).
- 💤 SharpAPI (sharpapi.io, lu le 22/12) GARDÉ DE CÔTÉ « au cas où » (Antoine) : gratuit = DraftKings + FanDuel seulement, avant-match, 60 s de retard, 12 req/min, sans carte ; pas de book français (Pro 229 $), pas d'archives (Enterprise). Seul plus : FanDuel en 2e avis NBA / NHL / NFL. Ne pas brancher sans demande.
- 🌐 2e adresse bet45.pages.dev (Cloudflare Pages, copie auto de fenotte45, 20270102g) contre le blocage SFR de bet45.fr : Redirect URL Supabase AJOUTÉE, Jp CONFIRME (02/01) : ça passe sur SFR. APK de secours fr.bet45.secours FAITE (20270102g, release apk-secours-v1, bouton orange dans Outils).
- Cédric : toucher 🤍 sur Portugal. Worker : budget `_lourd` 4 → 2 proposé.

## 8. Façon de travailler en session cloud

CE FICHIER et HISTORIQUE.md sont dans les DEUX dépôts (gones45 et fenotte45), identiques : à chaque
mise à jour, les recopier dans les deux (cmp). Jamais de clé, jeton ou mot de passe.
Antoine lit mal les longs textes : réponses courtes, claires.

ÉCONOMIE (demande d'Antoine, 20/10) : CLAUDE.md doit rester COURT. Les notes datées de chaque livraison vont dans
HISTORIQUE.md (rubrique de la zone touchée), PAS ici. Ici on ne change que : la ligne de version, l'index § 5 si une
nouvelle zone apparaît, § 6 si un interdit est décidé, § 7 (reste à faire).

Une tâche (ou une liste regroupée par Antoine) par session, sur une branche, avec un commit à la fin.
Commence par `grep -n` dans app.js et HISTORIQUE.md : ne lis aucun des deux en entier.
Avant de coder, résume à Antoine ce que tu as compris et ce que tu vas toucher.
Si une API doit être vérifiée, donne la commande console et arrête-toi.
Fin de session : liste des fichiers modifiés, version ?v=, tests passés, note ajoutée dans HISTORIQUE.md.
