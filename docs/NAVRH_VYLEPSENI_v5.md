# EconQuest v5 – návrh úprav (pro studenty Mikroekonomie 1)

Stav k 24. 12. 2026, commit 7c13277. Nic jsem neměnil, je to jen návrh.

## 0. Hlavní zjištění

1. Hra vznikla jako náborová hra pro maturanty. Obsah je převážně makro (inflace, QE, Phillipsova křivka) a fakultní trivia (děkan, počet zaměstnanců, HR Award). Mikroekonomie 1 v ní skoro chybí: elasticita, přebytky, mezní veličiny, náklady, tržní struktury, teorie her jsou tam jen okrajově.
2. Kritická chyba: u 44 z 57 kvízů (77 %) je správná odpověď na první pozici a možnosti se nemíchají. Hráč, který vždy klikne na A, má úspěšnost 77 %. Tím se ztrácí smysl kvízů i žebříčku.
3. Ověření skóre na serveru je jen zdánlivé. Server sčítá `coins_delta`, které posílá klient, takže si kdokoli může přes konzoli poslat `+999` a dostat se do žebříčku jako „verified“.
4. XSS: přezdívka se vkládá přes `innerHTML` v žebříčku (`leaderboard.js:82`), v HUD (`board-renderer.js:193`) a ve výsledcích (`game-engine.js:206`). Přezdívka typu `<img onerror=…>` se spustí každému, kdo si otevře žebříček.
5. Duplicity: Phillipsova křivka 2×, HDP 2×, QE 2×, morální hazard 2×, pád kryptoměn 2×, influencer 2×, stávka šalin 2×.
6. Ekonomie se ve hře neučí, jen se testuje. Po špatné odpovědi se ukáže vysvětlení a hra jede dál, chybu si nic nepamatuje a k tématu se už nevrátí. U investic hráč nevidí pravděpodobnosti, takže se nenaučí očekávanou hodnotu ani riziko.

## A. Herní a výukový design

### A1. Nový režim „Mikro 1“ (výchozí pro výuku)
- Do výběru režimu přibude `mikro` vedle maturant/student/employee. Fakultní trivia v něm nebudou.
- Kapitoly navážu na osnovu kurzu, každá kapitola = jedno téma:

| Kapitola (úsek Brna) | Téma | Nosný příklad |
|---|---|---|
| 1 Hlavák | Vzácnost, náklady obětované příležitosti, PPF | Káva na peróně, čas vs. peníze |
| 2 Svoboďák, Moravák | Nabídka, poptávka, rovnováha, posuny vs. pohyby po křivce | Orloj a kulička, vánoční trhy |
| 3 Zelňák | Elasticita, přebytky, cenové stropy a daně | Zelňák v sezóně, strop na nájmy |
| 4 Mendlák, Starobrno | Spotřebitel: užitek, mezní užitek, rozpočtové omezení | Třetí pivo vs. první |
| 5 Výstaviště | Firma: náklady, MC = MR, krátké a dlouhé období | Stánek na veletrhu |
| 6 Vinařská a Lipová | Tržní struktury, teorie her, externality | Menza jako monopol, vězňovo dilema u zápisu v ISu |

- Obtížnost poroste po kapitolách: na začátku pojmy, na konci výpočty (např. „P = 20 − Q, MC = 4, jaké Q zvolí monopol?“).

### A2. Příběh: z „Fantoma inflace“ na mikro detektivku
- Nová zápletka „Kdo zdražil smažák?“: v menze na Vinařské vyskočila cena smažáku na dvojnásobek. Hráč cestou Brnem sbírá stopy a vylučuje podezřelé: poptávkový šok (přijímačky), nákladový šok (cena eedamu), daň, kartel bufetů, cenový strop, který vyrobil frontu.
- Na konci si hráč vybere viníka. Správné řešení vyžaduje spojit stopy (posun nabídky + nízká elasticita). Za správné určení je bonus, za špatné hráč dostane vtipný, ale věcný „posudek oponenta“.
- Postavy, které se vracejí (jména fiktivní): Dr. Marginal (mluví jen v mezních veličinách), Spolubydlící Externalita (bubeník), Monopolistka paní z bufetu, Homo economicus, který na všechno odpoví „záleží na elasticitě“.

### A3. Odbočky v trase
- Na Moraváku rozcestí: rychlá trasa přes Kounicovu (méně polí, víc kvízů s rizikem) nebo vyhlídková přes Špilberk (víc polí a odpočinku). Hráč si tak sám vyzkouší náklady obětované příležitosti a čas vs. riziko.
- Volitelná vedlejší mise „Brigáda v Alze“: tři tahy pracuješ, každý tah máš nabídku odejít. Učí to mezní produkt, utopené náklady a rozhodování na okraji.
- Tajné pole „Lipová – knihovna“: dostane se tam jen ten, kdo má sérii 3 správných odpovědí. Dostane tam jednu těžkou otázku za vysokou odměnu.

### A4. Kvízy, které učí
- Míchání možností při každém zobrazení (opraví chybu z bodu 0.2).
- Nové typy otázek kromě ABCD:
  - „Posuň křivku“: na jednoduchém SVG grafu hráč klikne, která křivka se posune a kterým směrem.
  - Výpočet s číselnou odpovědí (elasticita, přebytek, zisk).
  - „Najdi chybu v úvaze“, např. kamarád říká, že když zdraží, prodá víc.
- Mechanika „opravák“: otázka zodpovězená špatně se vrátí později v jiné podobě. Za správnou odpověď na druhý pokus hráč dostane polovinu odměny. Hra si tak pamatuje mezery.
- Vysvětlení po odpovědi bude vždy obsahovat i to, proč jsou špatné odpovědi špatně, a jeden řádek „V reálu:“ s brněnským nebo běžným příkladem.
- Štítky témat (`tags` jsou zatím všude prázdné) využiju pro závěrečné shrnutí.

### A5. Investice a události jako experimenty
- U investic se ukáže pravděpodobnost a výnosy a hráč spočítá očekávanou hodnotu. Po rozhodnutí přijde krátké vyhodnocení: „EV tvé volby +0,6, EV nejlepší +1,0. Riskoval jsi navíc za −0,4.“ Dnes jsou KnedlíkCoin (EV −1,2) nebo GameStop záporné, ale hráč se to nedozví.
- Každá událost dostane štítek s pojmem (např. „Externalita · Coaseho teorém“) a jednu větu vysvětlení po volbě. U spolubydlícího s bubny tak půjde opravdu o Coase: vyjednávání, kompenzace, vymezení práv.
- Přidám 10–15 nových mikro událostí, například:
  - Cenová diskriminace u lístků na Kometu
  - Cenový strop na koleji a fronty
  - Daň z cukru: kdo ji doopravdy zaplatí
  - Kartel kebabů na Česáku
  - Vězňovo dilema u skupinové seminárky
  - Utopené náklady u nudného filmu v Artu
- Odstraním nebo sloučím duplicity a slabé položky (například „Ve Vlkovi z Wall Street hraje…“, „Kolik dostaneš za START v Monopoly“, „Kolik obyvatel má Brno“).

### A6. Ekonomika hry jako lekce
- Obchod („batůžek“) navážu na mikro: štít = pojištění s viditelnou prémií, Šalina Express = investice do času. Přibude položka „Konzultace u Dr. Marginala“ (nápověda za mince), u které je vidět cena informace.
- Inflace během hry: od kapitoly 4 ceny v obchodě rostou o 1 minci, aby hráč viděl rozdíl mezi nominální a reálnou hodnotou.
- Pro více hráčů tržní kolo na Zelňáku: hráči tajně nabízejí cenu za jednu výhodu a vyhrává nejvyšší nabídka (aukce). Je to krátké a vtipné a vysvětluje rovnovážnou cenu a ochotu platit.

### A7. Závěr hry s výukovým přínosem
- Místo samotného archetypu přijde „Výpis z indexu“: úspěšnost podle témat (např. elasticita 2/4, náklady 3/3), tři pojmy k zopakování s odkazem na kapitolu skript a celkový profil rizika podle investičních voleb.
- Tlačítko „Stáhnout tahák“ uloží do PDF nebo vytiskne seznam pojmů, se kterými se hráč během hry setkal.
- Pro vyučujícího: kód třídy a export výsledků do CSV (`/api/leaderboard/classes` už existuje), aby šlo vidět, která témata dělají skupině potíže.

### A8. Humor (bez upozorňování na vtip)
- Popisky v duchu IS MUNI, menzy a šaliny, jak je zavedl story.json. Humor posílím u postav a u zpětné vazby („Správně. Homo economicus by byl hrdý, kdyby uměl cítit.“).
- Špatné odpovědi okomentuje fiktivní „recenzent 2“.

### A9. Zestručnění
- 64 polí a modal skoro na každém poli dělají hru na 30+ minut. Pro seminář (15–20 minut) přidám režim „Seminář“ se 40 poli a dvěma kapitolami podle výběru vyučujícího.
- Rychlé texty u polí `boost`, `setback`, `double` sloučím do jedné krátké toast notifikace místo modalu s tlačítkem.

## B. Bezpečnost

1. XSS: zavedu funkci `escapeHtml()`, nebo lépe skládání DOM přes `textContent`, pro všechny uživatelské údaje (přezdívka, škola, třída). Na serveru přidám whitelist znaků pro přezdívku. Do `index.html` doplním CSP (`default-src 'self'`).
2. Skóre bez důvěry ke klientu: server pošle při startu seed. Klient hlásí jen akce (hod, volbu, odpověď) a server je přehraje proti obsahu v `data/*.json`, takže `coins_delta` počítá sám. Jako mezikrok bych zavedl aspoň whitelist povolených delt podle typu události a kontrolu, že součet je dosažitelný.
3. Kvízové odpovědi jsou v `quizzes.json` volně ke čtení. Pro žebříček je to v pořádku, jen to uvedu v dokumentaci. Případný „soutěžní režim“ by vyhodnocoval na serveru.
4. `CORS_ORIGINS` má výchozí hodnotu `*`. Nastavím výchozí doménu a `*` povolím jen pro vývoj.
5. `SECRET_KEY` se při chybějící proměnné prostředí náhodně generuje, takže po restartu přestanou platit všechny rozehrané hry. Přidám varování v logu a doplním `.env.example`.
6. Lokálně leží `econquest.db`, `.hermes_state.json` a `.pytest_cache`. Jsou v `.gitignore`, ale doplním `.pytest_cache/` a `.roomodes` podle potřeby.

## C. Přehlednost kódu

1. `modal.js` má 563 řádků a 8 funkcí, které se skoro opakují (event, invest, chance, rest, boost…). Rozdělím ho na `modal-core.js` (show, close, continue) a `tiles/*.js` s jedním handlerem na typ políčka. Handlery zaregistruji do mapy `TILE_HANDLERS[type]`, takže nový typ políčka znamená jen nový soubor.
2. Jedna funkce `resolveOutcome(choice)` pro logiku `random/prob/win/lose`, která je teď zkopírovaná třikrát.
3. Konstanty (ceny v obchodě 4/5, lifeline 2/3, start 10, záchrana 4, cílové bonusy 5/3/1, prahy konců 15/8) přesunu do `data/rules.json`. Vyučující je tak může ladit bez zásahu do kódu.
4. Cyklické importy (`game-engine` ↔ `modal` ↔ `dice`) nahradím jednoduchým event busem (`emit('tileLanded')`).
5. `sessionStorage` cache dat bez verze způsobuje, že studenti po aktualizaci obsahu vidí staré otázky. Přidám verzi obsahu do klíče a sjednotím ji se `CACHE_NAME` v `sw.js`.
6. Validátor obsahu (`scripts/validate-content.py`) rozšířím o kontroly: duplicitní otázky, rozložení správných odpovědí, povinné `tags` a `explain` a dosažitelnost konců.
7. Testy:
   - Pytest pro XSS a falešné delty skóre.
   - Malé JS testy (Vitest) pro `resolveOutcome`, míchání odpovědí a výpočet EV.
   - GitHub Action, která spustí validátor a testy.

## D. Doporučené pořadí implementace

| Fáze | Obsah | Odhad |
|---|---|---|
| 1 Rychlé opravy | Míchání odpovědí, XSS, odstranění duplicit, CORS, verze cache | malá |
| 2 Refaktor | Rozdělení modal.js, rules.json, resolveOutcome, rozšíření validátoru a testy | střední |
| 3 Mikro obsah | Režim Mikro 1, 6 kapitol, cca 60 nových mikro otázek s tagy, štítky událostí, EV u investic | velká (hlavně texty) |
| 4 Výukové mechaniky | Opravák, výpis z indexu, nové typy otázek (grafy, výpočty) | střední |
| 5 Příběh a odbočky | „Kdo zdražil smažák?“, rozcestí na Moraváku, brigáda, tajné pole, aukce na Zelňáku | střední |
| 6 Server | Přehrávání akcí na serveru, kód třídy, CSV export | střední |

## Otázky k odsouhlasení
1. Má Mikro 1 nahradit stávající režimy, nebo běžet vedle nich (maturantský režim nechat pro dny otevřených dveří)?
2. Podle jakých skript nebo osnovy mám řadit témata (vlastní sylabus předmětu, nebo standardní pořadí podle Mankiwa či Holmana)?
3. Chceš rovnou i fázi 6 (server), nebo hra poběží hlavně staticky na GitHub Pages?
