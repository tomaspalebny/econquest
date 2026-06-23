/* ============================================================
   ECONQUEST v4 — Game Data
   ============================================================ */

export const AVATARS = ['😎','🤓','🧑‍💼','👩‍🎓','🦊','🐱','🎮','🚀','🌟','💎','🎯','🧠'];
export const PLAYER_COLORS = ['#0000DC','#E50064','#22c55e','#F0AB00'];

export const checkpoints = {
  0:  {name:"Řeka Svratka",image:null,desc:"Start tvého dobrodružství! Z nádraží přes most do světa ekonomie."},
  8:  {name:"Hlavní nádraží",image:"./images/loc-nadrazi.jpg",desc:"Výchozí bod — brněnské hlavní nádraží. Tramvaj č. 4 tě vezme do centra!"},
  11: {name:"Katedrála Petrov",image:"./images/loc-petrov.jpg",desc:"Gotická dominanta Brna. Odtud vidíš celé město — a celou ekonomiku."},
  16: {name:"Náměstí Svobody",image:"./images/loc-svobodak.jpg",desc:"Srdce Brna s legendárním orlojem. Tady se točí čas i peníze!"},
  20: {name:"Moravské náměstí",image:"./images/loc-moravak.jpg",desc:"Jezdec Jošt ti připomíná, že i ve středověku se investovalo do koní."},
  23: {name:"Žerotínovo náměstí",image:"./images/loc-zerotinovo.jpg",desc:"Sídlo rektora Masarykovy univerzity. Debata s rektorem!",audio:"./rector.mp3"},
  28: {name:"Šilingrovo náměstí",image:"./images/loc-silingrovo.jpg",desc:"Centrum administrativy. Tady se rozhoduje o městském rozpočtu."},
  32: {name:"Zelný trh",image:"./images/loc-zelnak.jpg",desc:"Nejstarší trh v Brně. Nabídka a poptávka v praxi od středověku!"},
  38: {name:"Mendlovo nám./Starobrno",image:"./images/loc-mendlak.jpg",desc:"Mendel tu zkoumal genetiku, pivovar Starobrno vaří pivo. Obojí je věda!"},
  44: {name:"Výstaviště BVV",image:"./images/loc-vystaviste.jpg",desc:"Brněnské veletrhy — místo kde se byznys potkává s inovacemi."},
  49: {name:"Menza a koleje Vinařská",image:"./images/loc-vinarska.jpg",desc:"Studentský život na plný úvazek. Svíčková nebo řízek?"},
  63: {name:"ECON MUNI",image:"./images/loc-econ-muni.jpg",desc:"Cíl! Ekonomicko-správní fakulta Masarykovy univerzity. Gratulace!"}
};

// Tile types for all 64 tiles (0-63)
export const tileTypes = [
  'start',       // 0
  'event',       // 1
  'rest',        // 2
  'quiz',        // 3
  'chance',      // 4
  'event',       // 5
  'boost',       // 6: move forward!
  'invest',      // 7
  'checkpoint',  // 8: Hlavní nádraží
  'quiz',        // 9
  'event',       // 10
  'checkpoint',  // 11: Petrov
  'rest',        // 12
  'chance',      // 13
  'quiz',        // 14
  'event',       // 15
  'checkpoint',  // 16: Nám. Svobody
  'invest',      // 17
  'setback',     // 18: move back!
  'quiz',        // 19
  'checkpoint',  // 20: Moravské nám.
  'event',       // 21
  'chance',      // 22
  'checkpoint',  // 23: Žerotínovo nám.
  'rest',        // 24
  'quiz',        // 25
  'event',       // 26
  'boost',       // 27: move forward!
  'checkpoint',  // 28: Šilingrovo nám.
  'invest',      // 29
  'chance',      // 30
  'quiz',        // 31
  'checkpoint',  // 32: Zelný trh
  'event',       // 33
  'double',      // 34: double next roll!
  'rest',        // 35
  'quiz',        // 36
  'chance',      // 37
  'checkpoint',  // 38: Mendlovo/Starobrno
  'event',       // 39
  'invest',      // 40
  'setback',     // 41: move back!
  'quiz',        // 42
  'event',       // 43
  'checkpoint',  // 44: Výstaviště
  'rest',        // 45
  'chance',      // 46
  'boost',       // 47: move forward!
  'quiz',        // 48
  'checkpoint',  // 49: Menza/Vinařská
  'event',       // 50
  'invest',      // 51
  'double',      // 52: double next roll!
  'quiz',        // 53
  'event',       // 54
  'chance',      // 55
  'rest',        // 56
  'setback',     // 57: move back!
  'quiz',        // 58
  'event',       // 59
  'chance',      // 60
  'invest',      // 61
  'quiz',        // 62
  'finish'       // 63: CÍL
];

export const tileEmojis = {
  start:'🏁',event:'⚡',quiz:'🧠',invest:'📈',chance:'🎲',rest:'☕',checkpoint:'📍',finish:'🎓',boost:'⏩',setback:'⏪',double:'✖️2️⃣'
};

// ─── TILE POSITIONS (percentage-based on board-illustrated.jpg 1536x2732) ───
// Path goes bottom→top: START at bottom of image, FINISH at top
export const tilePositions = [
  {x: 50, y: 95},  // 0: START - Řeka Svratka
  {x: 43, y: 93},  // 1
  {x: 36, y: 91},  // 2
  {x: 29, y: 89},  // 3
  {x: 22, y: 86},  // 4
  {x: 16, y: 83},  // 5
  {x: 12, y: 80},  // 6
  {x: 10, y: 76},  // 7
  {x: 12, y: 72},  // 8: CHECKPOINT - Hlavní nádraží
  {x: 18, y: 69},  // 9
  {x: 25, y: 67},  // 10
  {x: 32, y: 65},  // 11: CHECKPOINT - Katedrála Petrov
  {x: 40, y: 63},  // 12
  {x: 48, y: 62},  // 13
  {x: 56, y: 61},  // 14
  {x: 64, y: 60},  // 15
  {x: 72, y: 59},  // 16: CHECKPOINT - Náměstí Svobody
  {x: 80, y: 57},  // 17
  {x: 86, y: 54},  // 18
  {x: 88, y: 51},  // 19
  {x: 85, y: 48},  // 20: CHECKPOINT - Moravské náměstí (Jošt)
  {x: 78, y: 46},  // 21
  {x: 70, y: 45},  // 22
  {x: 62, y: 44},  // 23: CHECKPOINT - Žerotínovo náměstí (Rektor)
  {x: 54, y: 43},  // 24
  {x: 46, y: 42},  // 25
  {x: 38, y: 41},  // 26
  {x: 30, y: 40},  // 27
  {x: 22, y: 39},  // 28: CHECKPOINT - Šilingrovo náměstí
  {x: 15, y: 37},  // 29
  {x: 10, y: 35},  // 30
  {x: 10, y: 32},  // 31
  {x: 14, y: 29},  // 32: CHECKPOINT - Zelný trh
  {x: 20, y: 27},  // 33
  {x: 27, y: 26},  // 34
  {x: 34, y: 25},  // 35
  {x: 41, y: 24},  // 36
  {x: 48, y: 23},  // 37
  {x: 55, y: 22},  // 38: CHECKPOINT - Mendlovo nám./Starobrno
  {x: 62, y: 21},  // 39
  {x: 69, y: 20},  // 40
  {x: 76, y: 18},  // 41
  {x: 82, y: 16},  // 42
  {x: 84, y: 14},  // 43
  {x: 80, y: 12},  // 44: CHECKPOINT - Výstaviště BVV
  {x: 73, y: 11},  // 45
  {x: 66, y: 10},  // 46
  {x: 59, y: 9},   // 47
  {x: 52, y: 8.5}, // 48
  {x: 45, y: 8},   // 49: CHECKPOINT - Menza a koleje Vinařská
  {x: 38, y: 7},   // 50
  {x: 31, y: 6.5}, // 51
  {x: 24, y: 6},   // 52
  {x: 19, y: 5},   // 53
  {x: 16, y: 4},   // 54
  {x: 19, y: 3.5}, // 55
  {x: 25, y: 3},   // 56
  {x: 32, y: 2.5}, // 57
  {x: 39, y: 2.2}, // 58
  {x: 45, y: 2},   // 59
  {x: 52, y: 1.8}, // 60
  {x: 58, y: 2},   // 61
  {x: 63, y: 2.5}, // 62
  {x: 68, y: 3},   // 63: CÍL - ECON MUNI
];

export const events = [
  // Original events
  {title:"Inflační monster útočí! 👹",desc:"Ceny v menze stouply o 300%. Oběd stojí 450 Kč.",image:"./images/inflation-monster.jpg",
   choices:[{text:"Zaplatím 💸",coins:-3,feedback:"Oběd za 450 Kč. Alespoň jsi najedený."},{text:"Hladovka 🥺",coins:-1,feedback:"Šetříš, ale ztrácíš energii. Přeskočíš jedno kolo.",skipTurn:true}]},
  {title:"Black Friday v Brně! 🛍️",desc:"Slevy 80%! Ale potřebuješ to vůbec?",image:"./images/black-friday.jpg",
   choices:[{text:"Koupím! 🛒",coins:-4,feedback:"Máš nové věci, které nepotřebuješ. Klasický Black Friday."},{text:"Odolám 💪",coins:2,feedback:"Gratuluji! Odolal jsi marketingovému tlaku. +2 EcoCoiny!"}]},
  {title:"Startup nebo scam? 🧦",desc:"Kamarád nabízí investici do blockchainových ponožek.",image:"./images/blockchain-socks.jpg",
   choices:[{text:"Investuji 3 coiny 🧦",coins:0,feedback:"",random:{prob:0.3,win:9,lose:-3}},{text:"Odmítnu 🙅",coins:1,feedback:"Rozumné rozhodnutí. +1 za opatrnost."}]},
  {title:"Centrální banka zasahuje 🏛️",desc:"Jsi guvernérem ČNB na den. Co uděláš se sazbami?",image:"./images/central-bank.jpg",
   choices:[{text:"Zvýšit sazby 📈",coins:2,feedback:"Inflace klesá, ekonomové tě chválí! +2"},{text:"Snížit sazby 📉",coins:-1,feedback:"Inflace roste, noviny tě kritizují. -1"}]},
  {title:"Spolubydlící externality 🥁",desc:"Spolubydlící hraje v noci na bubny. Jak vyřešíš tuto externalitu?",image:null,
   choices:[{text:"Coaseho řešení: zaplatíš za ticho 💰",coins:-2,feedback:"Zaplatíš 2 coiny, ale máš klid na učení. Coase by byl pyšný!"},{text:"Regulace: zavolám policii 🚔",coins:-1,feedback:"Policie přijela, spolubydlící je naštvaný. Vztahy trpí. -1"}]},
  {title:"Daňový audit! 📋",desc:"Finanční úřad klepe na dveře. Jak vypadá tvé daňové přiznání?",image:null,
   choices:[{text:"Mám vše v pořádku ✅",coins:2,feedback:"Perfektní přiznání! Úředník je překvapený. +2"},{text:"Zapomněl jsem přiznání 😱",coins:-3,feedback:"Pokuta za pozdní podání. -3 EcoCoiny."}]},
  {title:"Měnový spekulant 💱",desc:"Nakoupíš eura za 25 Kč/EUR? Kurz se může změnit...",image:null,
   choices:[{text:"Nakoupím eura! 💶",coins:0,feedback:"",random:{prob:0.5,win:3,lose:-2}},{text:"Ne, díky 🙄",coins:0,feedback:"Necháš to být. Žádná ztráta, žádný zisk."}]},
  {title:"Stávka v tramvajích 🚋",desc:"Brněnský DPmB stávkuje! Jak se dostaneš do školy?",image:null,
   choices:[{text:"Taxi 🚕",coins:-3,feedback:"Taxi stálo skoro víc než oběd. -3"},{text:"Pěšky 🚶",coins:0,feedback:"Hodinu jdeš pěšky. Přeskočíš kolo, ale ušetříš.",skipTurn:true}]},
  {title:"Ekonomická krize 2008 📉",desc:"Trhy padají! Všichni prodávají v panice. Co uděláš?",image:null,
   choices:[{text:"Prodat vše v panice! 📉",coins:-2,feedback:"Prodal jsi na dně. Klasická chyba. -2"},{text:"HODL! 💎🙌",coins:3,feedback:"Trhy se zotavily. Trpělivost se vyplatila! +3"}]},
  {title:"Zelená dotace 🌱",desc:"EU ti schválila dotaci na solární panely pro kolej!",image:null,
   choices:[{text:"Super! ☀️",coins:3,feedback:"Zelená energie a +3 EcoCoiny. Win-win!"},{text:"Odmítnu dotaci ❌",coins:0,feedback:"Dotace propadla. Byrokracie tě odradila."}]},
  {title:"Monopolista útočí 🏪",desc:"Jediný obchod v okolí zdražil rohlíky na 50 Kč/kus.",image:null,
   choices:[{text:"Zaplatit 😤",coins:-2,feedback:"Monopolní cena. Potřebuješ antimonopolní úřad! -2"},{text:"Péct sám 🍞",coins:1,feedback:"Pečeš vlastní rohlíky! +1, ale přeskočíš kolo.",skipTurn:true}]},
  {title:"Pojistná událost 💧",desc:"Praskla trubka na koleji, ale máš pojištění!",image:null,
   choices:[{text:"Uplatnit pojištění ✅",coins:1,feedback:"Pojišťovna zaplatila škodu. +1 za prozíravost!"},{text:"Opravím sám 🔧",coins:-1,feedback:"DIY oprava nevyšla. Škoda se zvětšila. -1"}]},
  {title:"Trade war! 🍺",desc:"USA zavedly clo 200% na české pivo. Export padá.",image:null,
   choices:[{text:"To je hrozné! 😢",coins:-2,feedback:"České pivovary trpí. Dopady na ekonomiku. -2"},{text:"Hledám nové trhy 🌍",coins:1,feedback:"Diversifikace exportu! Asie má žízeň. +1"}]},
  {title:"Neviditelná ruka trhu 🖐️",desc:"Adam Smith se ti zjevil ve snu a pošeptal ti radu...",image:null,
   choices:[{text:"Poslechnu radu 👂",coins:0,feedback:"",random:{prob:0.6,win:2,lose:-1}},{text:"Ignoruju přízrak 😴",coins:0,feedback:"Sen zapomenut. Žádný efekt."}]},
  {title:"Hyperinflace 🇻🇪",desc:"Tvé úspory ztratily 90% hodnoty přes noc!",image:null,
   choices:[{text:"To je katastrofa! 😱",coins:-3,feedback:"Hyperinflace je děsivá. -3 EcoCoiny."},{text:"Převedu na cizí měnu 💱",coins:-1,feedback:"Zachráníš aspoň něco. Diverzifikace měn! -1"}]},
  {title:"Sdílená ekonomika 🚗",desc:"Půjčíš své auto přes sdílenou platformu?",image:null,
   choices:[{text:"Ano, sdílím! 🚗",coins:2,feedback:"Sdílená ekonomika ti přinesla +2!"},{text:"Radši MHD 🚋",coins:1,feedback:"Šalina je spolehlivá. +1"}]},
  {title:"Kryptoměnový crash 📱",desc:"Bitcoin spadl o 40%! Je čas koupit dip?",image:null,
   choices:[{text:"Kupuji dip! 📉",coins:0,feedback:"",random:{prob:0.5,win:4,lose:-3}},{text:"Ne, díky 🙅",coins:0,feedback:"Bezpečná volba. Žádná ztráta."}]},
  {title:"Gig ekonomika 💻",desc:"Nabídka freelance práce na víkend. Přijmeš?",image:null,
   choices:[{text:"Beru práci! 💼",coins:2,feedback:"Víkend pryč, ale +2 EcoCoiny v kapse!"},{text:"Volný víkend 🏖️",coins:0,feedback:"Odpočinek je taky důležitý. Work-life balance!"}]},
  // Pop-culture NEW events
  {title:"Squid Game: Ekonomická edice 🦑",desc:"Hraješ ekonomickou verzi Squid Game. Vsaď vše nebo odstup.",image:null,
   choices:[{text:"All-in! 🎯",coins:0,feedback:"",random:{prob:0.5,win:6,lose:-4}},{text:"Odstoupím 🚪",coins:1,feedback:"Bezpečná volba. +1 za přežití."}]},
  {title:"Elon tweetnul 🐦",desc:"Elon Musk tweetnul o EcoCoinech. Cena letí nahoru... nebo dolů?",image:null,
   choices:[{text:"Nakoupím! 🚀",coins:0,feedback:"",random:{prob:0.5,win:4,lose:-4}},{text:"Ignoruju 🙄",coins:0,feedback:"Moudrá volba. Elon tweety jsou nepředvídatelné."}]},
  {title:"GTA VI cenová válka 🎮",desc:"Nová hra stojí 2500 Kč. Nabídka vs. poptávka v praxi.",image:null,
   choices:[{text:"Koupím v presale 💸",coins:-3,feedback:"Máš hru jako první, ale peněženka pláče. -3"},{text:"Počkám na slevu 🕐",coins:1,feedback:"Za 3 měsíce koupíš za polovinu. Trpělivost se vyplatí! +1"}]},
  {title:"Taylor Swift ekonomika 🎵",desc:"Swiftonomics: Koncert v Brně zvýšil HDP regionu o 2%. Koupíš lístek?",image:null,
   choices:[{text:"VIP lístek! 🌟",coins:0,feedback:"",random:{prob:0.5,win:6,lose:-4}},{text:"Stání 🎶",coins:0,feedback:"",random:{prob:0.7,win:3,lose:-2}}]},
  {title:"Netflix or chill? 📺",desc:"Sdílení hesel zrušeno. Každý platí sám — konec free-ridingu.",image:null,
   choices:[{text:"Vlastní účet 💳",coins:-2,feedback:"Platíš sám. Férovost stojí -2."},{text:"Sdílím dál 🤫",coins:0,feedback:"",random:{prob:0.4,win:0,lose:-3}}]},
  {title:"Influencer ekonomika 📸",desc:"Tvůj TikTok viral s ekonomickým tipem. Brand deal!",image:null,
   choices:[{text:"Přijmu reklamu 💰",coins:3,feedback:"Brand deal za +3! Ale ztratíš trochu kredibility."},{text:"Odmítnu 🤚",coins:1,feedback:"+1 za respekt a autentičnost."}]},
  {title:"AI nahrazuje práci 🤖",desc:"ChatGPT dělá tvou domácí práci. Ale co lidský kapitál?",image:null,
   choices:[{text:"Používám AI 🖥️",coins:2,feedback:"Ušetříš čas, +2. Ale co ses naučil?"},{text:"Učím se sám 📚",coins:-1,feedback:"-1 teď, ale budeš chytřejší. Investice do sebe!"}]},
  {title:"Crypto Bros vs. TradFi 💎",desc:"Diamond hands nebo paper hands?",image:null,
   choices:[{text:"HODL! 💎🙌",coins:0,feedback:"",random:{prob:0.5,win:5,lose:-4}},{text:"Prodám 📄",coins:1,feedback:"Paper hands, ale +1 jistota."}]},
  // v4.1 new events
  {title:"Influencer ekonomika 📸",desc:"Spolužák vydělává víc na Instagramu než ty budeš po škole. Ekonomika pozornosti.",
   choices:[{text:"Začnu taky 📱",coins:0,feedback:"",random:{prob:0.3,win:5,lose:-2}},{text:"Zůstanu u makra 📊",coins:2,feedback:"Stabilní příjem > virální obsah. +2"}]},
  {title:"Cena elektřiny šokuje ⚡",desc:"Účet za elektřinu na koleji: 3000 Kč. Za měsíc. Za pokoj.",
   choices:[{text:"Zaplatím 😤",coins:-3,feedback:"Energetická krize je reálná. -3"},{text:"Stěhuju se ke kamarádovi 🏠",coins:-1,feedback:"Sdílení bytu = sdílení nákladů. Efektivní! -1"}]},
  {title:"AI ti píše seminárku 🤖",desc:"ChatGPT nabízí pomoc se seminářovou prací. Co uděláš?",
   choices:[{text:"Nechám AI psát 🤖",coins:-4,feedback:"Profesor poznal AI text. Musíš přepsat. -4"},{text:"Napíšu sám, AI jen na korekturu ✍️",coins:2,feedback:"Chytrá automatizace! Dostal jsi jedničku. +2"}]},
  {title:"Brněnská doprava stávkuje 🚋",desc:"Řidiči tramvají chtějí vyšší platy. Celé Brno stojí.",
   choices:[{text:"Podporuji stávku ✊",coins:0,feedback:"Solidarita s pracovníky. Žádný zisk, žádná ztráta."},{text:"Jedu na kole 🚲",coins:1,feedback:"Alternativní doprava! Ušetříš a posílíš. +1"}]},
  {title:"Discord server ekonomů 💬",desc:"Založil jsi Discord pro spolužáky z ekonomie. 500 členů!",
   choices:[{text:"Monetizuji to 💰",coins:0,feedback:"",random:{prob:0.4,win:4,lose:-1}},{text:"Nechám to free 🆓",coins:2,feedback:"Sociální kapitál > finanční kapitál. +2"}]},
  {title:"Stipendium nebo brigáda? 🤔",desc:"Můžeš se učit na stipendium nebo jít na brigádu do Alzy.",
   choices:[{text:"Stipendium 📚",coins:3,feedback:"Investice do vzdělání se vyplatila! +3"},{text:"Brigáda 🏪",coins:2,feedback:"Praktické zkušenosti + peníze. +2"}]},
  {title:"NFT od spolužáka 🖼️",desc:"Spolužák ti nabízí koupit NFT jeho kresby za 500 Kč.",
   choices:[{text:"Koupím, bude to hit! 🎨",coins:0,feedback:"",random:{prob:0.15,win:8,lose:-3}},{text:"Ne, díky 🙅",coins:0,feedback:"Opatrnost je matka moudrosti."}]},
  {title:"Startup weekend v Brně 🚀",desc:"JIC pořádá startup weekend. Vstupné 500 Kč.",
   choices:[{text:"Jdu! 🏆",coins:0,feedback:"",random:{prob:0.5,win:5,lose:-2}},{text:"Radši učení 📖",coins:1,feedback:"Stabilní volba. +1"}]},
  {title:"Sdílená ekonomika 🏠",desc:"Pronajmeš svůj pokoj na Airbnb když jedeš domů na víkend?",
   choices:[{text:"Pronajmu 🔑",coins:0,feedback:"",random:{prob:0.6,win:3,lose:-2}},{text:"Nechám to být 😌",coins:0,feedback:"Klid na duši je taky hodnota."}]},
  {title:"Kryptoměny padají 📉",desc:"Bitcoin spadl o 40% přes noc. Tvůj spolubydlící pláče.",
   choices:[{text:"Nakoupím dip! 📊",coins:0,feedback:"",random:{prob:0.5,win:4,lose:-3}},{text:"FIAT money gang 💵",coins:1,feedback:"Tradiční finance mají své výhody. +1"}]},
  {title:"Greenwashing v akci 🌿",desc:"Firma tvrdí, že je eko, ale recykluje jen obaly. Co uděláš?",
   choices:[{text:"Napíšu recenzi ✍️",coins:2,feedback:"Transparentnost na trhu! +2"},{text:"Ignoruji to 🤷",coins:0,feedback:"Tržní selhání pokračuje."}]},
  {title:"Fiskální balíček vlády 📋",desc:"Vláda snižuje daně o 5%. Co to znamená?",
   choices:[{text:"Hurá, víc peněz! 🥳",coins:2,feedback:"Expanzivní fiskální politika ti přidala +2!"},{text:"To zvýší deficit 😰",coins:1,feedback:"Správný postřeh! Ale zatím +1 do kapsy."}]},
  {title:"Praxe na ČNB 🏛️",desc:"Nabídli ti praxi na České národní bance. Ale musíš obětovat prázdniny.",
   choices:[{text:"Beru! 🏛️",coins:4,feedback:"Nejlepší investice do kariéry! +4"},{text:"Chci volno 🏖️",coins:0,feedback:"Odpočinek je taky důležitý."}]},
  {title:"Black swan událost 🦢",desc:"Nepředvídatelná krize zasáhla trhy. Nikdo to nečekal.",
   choices:[{text:"Hedguju portfolio 🛡️",coins:1,feedback:"Připravenost se vyplatí. +1"},{text:"Panikařím 😱",coins:-3,feedback:"Panika = špatné rozhodnutí. -3"}]},
  {title:"Ekonomická debata 🎤",desc:"Na přednášce se rozhoří debata: Keynes vs. Hayek!",
   choices:[{text:"Team Keynes 📊",coins:0,feedback:"",random:{prob:0.5,win:2,lose:0}},{text:"Team Hayek 📈",coins:0,feedback:"",random:{prob:0.5,win:2,lose:0}}]},
];

export const quizzes = [
  // Original quizzes
  {q:"Co se stane, když vláda vytiskne dvakrát víc peněz?",opts:["Vzroste inflace","Vzroste HDP","Sníží se nezaměstnanost","Banky zkrachují"],correct:0,diff:1,reward:2,
   explain:"Více peněz v oběhu → vyšší cenová hladina → inflace. Peníze ztrácí hodnotu."},
  {q:"Co je HDP?",opts:["Hrubý domácí produkt","Hlavní daňový příjem","Hrubá domácí poptávka","Hodnota domácích podniků"],correct:0,diff:1,reward:2,
   explain:"HDP = celková hodnota všeho zboží a služeb vyrobených v zemi za rok."},
  {q:"Co je inflace?",opts:["Růst cenové hladiny","Růst HDP","Pokles nezaměstnanosti","Zvýšení daní"],correct:0,diff:1,reward:2,
   explain:"Inflace = trvalý růst obecné cenové hladiny. Peníze kupují méně."},
  {q:"Kdo je spotřebitel?",opts:["Ten, kdo kupuje zboží","Ten, kdo vyrábí","Stát","Banka"],correct:0,diff:1,reward:2,
   explain:"Spotřebitel = ekonomický subjekt, který nakupuje zboží a služby pro vlastní spotřebu."},
  {q:"Proč je diamant dražší než voda?",opts:["Mezní užitek","Je vzácnější","Je tvrdší","Je krásnější"],correct:0,diff:2,reward:3,
   explain:"Paradox hodnoty! Voda má vysoký celkový užitek, ale nízký mezní. Diamant má vysoký mezní užitek."},
  {q:"Co je morální hazard?",opts:["Pojištění vede k riskantnějšímu chování","Podvod v bance","Daňový únik","Korupce"],correct:0,diff:2,reward:3,
   explain:"Morální hazard = člověk riskuje víc, protože ví, že důsledky ponese někdo jiný (pojišťovna)."},
  {q:"Kdo napsal Bohatství národů?",opts:["Adam Smith","Karl Marx","John Keynes","Milton Friedman"],correct:0,diff:2,reward:3,
   explain:"Adam Smith vydal 'Bohatství národů' v roce 1776. Je považován za otce moderní ekonomie."},
  {q:"Co je Nashova rovnováha?",opts:["Nikdo nemůže zlepšit pozici změnou strategie","Rovnováha na trhu","Rovnost příjmů","Vyrovnaný rozpočet"],correct:0,diff:2,reward:3,
   explain:"V Nashově rovnováze žádný hráč nemůže jednostranně zlepšit svůj výsledek. Klíčový koncept teorie her!"},
  {q:"Co je fiskální politika?",opts:["Vládní příjmy a výdaje","Měnová politika ČNB","Zahraniční obchod","Regulace bank"],correct:0,diff:2,reward:3,
   explain:"Fiskální politika = řízení ekonomiky prostřednictvím státního rozpočtu (daně + výdaje)."},
  {q:"Co je monopol?",opts:["Jediný prodejce na trhu","Desková hra","Státní podnik","Velká firma"],correct:0,diff:2,reward:3,
   explain:"Monopol = tržní struktura s jediným prodejcem, který určuje cenu. (A taky desková hra!)"},
  {q:"Co je Phillipsova křivka?",opts:["Inverzní vztah inflace a nezaměstnanosti","Růstová křivka HDP","Křivka poptávky","Laferova křivka"],correct:0,diff:3,reward:4,
   explain:"Phillipsova křivka ukazuje, že nižší nezaměstnanost často znamená vyšší inflaci a naopak."},
  {q:"Co je likvidní past?",opts:["Monetární politika ztrácí účinnost","Past na likvidní kapitál","Nedostatek hotovosti","Bankovní krize"],correct:0,diff:3,reward:4,
   explain:"V likvidní pasti jsou úrokové sazby tak nízké, že další snižování už nestimuluje ekonomiku."},
  {q:"Co je komparativní výhoda?",opts:["I méně efektivní země profituje ze specializace","Výhoda velkých firem","Konkurenční výhoda","Technologický náskok"],correct:0,diff:3,reward:4,
   explain:"David Ricardo ukázal, že i méně produktivní země může profitovat z obchodu, pokud se specializuje."},
  {q:"Co je kvantitativní uvolňování?",opts:["Centrální banka nakupuje aktiva pro zvýšení nabídky peněz","Snížení daní","Deregulace trhů","Rozpočtový schodek"],correct:0,diff:3,reward:4,
   explain:"QE = centrální banka nakupuje dluhopisy a jiná aktiva, čímž pumpuje peníze do ekonomiky."},
  // Pop-culture quizzes
  {q:"V seriálu Breaking Bad Walt 'vaří'. Co je v ekonomii 'šedá ekonomika'?",opts:["Ekonomická aktivita mimo oficiální statistiky","Obchod s drogami","Nelegální podnikání","Šedý trh s elektronikou"],correct:0,diff:2,reward:3,
   explain:"Šedá ekonomika zahrnuje veškerou ekonomickou aktivitu, která se neobjevuje v oficiálních statistikách — od nezdaněné práce po barterový obchod."},
  {q:"V Hunger Games má Kapitol monopol na zdroje. Co je to monopol?",opts:["Jeden prodejce ovládá celý trh","Vláda kontroluje ceny","Hodně firem soutěží","Mezinárodní obchod"],correct:0,diff:1,reward:2,
   explain:"Monopol = tržní struktura, kdy jediný prodejce ovládá celý trh a může diktovat cenu. Přesně jako Kapitol!"},
  {q:"Mr. Beast rozdává peníze. Co se stane s inflací, když se lokálně zvýší množství peněz?",opts:["Lokálně se zvýší ceny","Nic, peníze jsou zadarmo","Sníží se nezaměstnanost","Stoupne HDP"],correct:0,diff:2,reward:3,
   explain:"Když se lokálně zvýší množství peněz (třeba Mr. Beast rozdá miliony), obchodníci mohou zvýšit ceny kvůli vyšší poptávce."},
  {q:"Ve Hře o trůny se říká 'A Lannister always pays his debts.' Co je to v ekonomii?",opts:["Kreditní historie a reputace na trhu","Daňová politika","Státní dluh","Bankovní úvěr"],correct:0,diff:2,reward:3,
   explain:"Splácení dluhů buduje kreditní historii a reputaci. Lannisterové měli skvělý rating — dokud jim nedošlo zlato!"},
  // v4.1 new quizzes
  {q:"Co je to 'neviditelná ruka trhu'?",opts:["Regulace státu","Samoregulace trhu podle Smithe","Manipulace cen","Černý trh"],
   correct:1,diff:1,reward:2,explain:"Adam Smith popsal, jak vlastní zájem jednotlivců vede k prospěchu celé společnosti."},
  {q:"Kolik obyvatel má Brno?",opts:["180 000","250 000","380 000","420 000"],
   correct:2,diff:1,reward:2,explain:"Brno má přibližně 380 tisíc obyvatel a je druhé největší město ČR."},
  {q:"Co je to HDP?",opts:["Hrubý domácí produkt","Hlavní daňový příjem","Hodnota domácího podnikání","Hrubý devizový přebytek"],
   correct:0,diff:1,reward:2,explain:"HDP (Hrubý domácí produkt) měří celkovou hodnotu všech výrobků a služeb vyrobených v zemi."},
  {q:"Který ekonom dostal Nobelovu cenu za teorii her?",opts:["Paul Krugman","John Nash","Milton Friedman","Joseph Stiglitz"],
   correct:1,diff:2,reward:3,explain:"John Nash dostal Nobelovu cenu v roce 1994. Znáš ho z filmu A Beautiful Mind!"},
  {q:"Co je stagflace?",opts:["Rychlý růst ekonomiky","Stagnace + inflace zároveň","Deflace spojená s růstem","Pokles nezaměstnanosti"],
   correct:1,diff:3,reward:4,explain:"Stagflace je kombinace stagnující ekonomiky a vysoké inflace — noční můra ekonomů."},
  {q:"Kolik procent DPH je základní sazba v ČR?",opts:["15%","19%","21%","25%"],
   correct:2,diff:1,reward:2,explain:"Základní sazba DPH v České republice je 21%."},
  {q:"Ve filmu Vlk z Wall Street hraje hlavní roli:",opts:["Brad Pitt","Leonardo DiCaprio","Matt Damon","Christian Bale"],
   correct:1,diff:1,reward:2,explain:"Leonardo DiCaprio hraje Jordana Belforta, kontroverzního burzovního makléře."},
  {q:"Co je to arbitráž?",opts:["Typ soudního sporu","Využití cenových rozdílů na různých trzích","Státní regulace","Daňový únik"],
   correct:1,diff:2,reward:3,explain:"Arbitráž je strategie, kdy kupuješ levně na jednom trhu a prodáváš dráž na jiném."},
  {q:"Která měna se v ČR používá?",opts:["Euro","Česká koruna","Slovenská koruna","Polský zlotý"],
   correct:1,diff:1,reward:2,explain:"Česká koruna (CZK) je oficiální měnou ČR. Do eurozóny jsme zatím nevstoupili."},
  {q:"Co je Phillipsova křivka?",opts:["Vztah inflace a nezaměstnanosti","Růst HDP","Devizový kurz","Výnosová křivka dluhopisů"],
   correct:0,diff:3,reward:4,explain:"Phillipsova křivka ukazuje inverzní vztah mezi inflací a nezaměstnaností."},
  {q:"Kdo se zasloužil o založení Masarykovy univerzity?",opts:["Edvard Beneš","T. G. Masaryk","Jan Masaryk","Karel Engliš"],
   correct:3,diff:2,reward:3,explain:"Karel Engliš, významný ekonom a politik, se zasloužil o založení MU v roce 1919."},
  {q:"Jak se jmenuje ekonomická fakulta Masarykovy univerzity?",opts:["ESF MUNI","ECON MUNI","FEK MUNI","EKF MUNI"],
   correct:1,diff:1,reward:2,explain:"Správně! ECON MUNI — Ekonomicko-správní fakulta Masarykovy univerzity v Brně."},
  {q:"Ve hře Monopoly, kolik dostaneš za průchod přes START?",opts:["100","150","200","250"],
   correct:2,diff:1,reward:2,explain:"V klasickém Monopoly dostáváš 200 za průchod přes START."},
  {q:"Co je to kvantitativní uvolňování (QE)?",opts:["Tisk peněz centrální bankou","Snížení daní","Zvýšení úrokových sazeb","Privatizace bank"],
   correct:0,diff:3,reward:4,explain:"QE je nekonvenční nástroj měnové politiky, kdy centrální banka nakupuje aktiva a 'pumpuje' peníze do ekonomiky."},
  {q:"Který pivovar sídlí u Mendlova náměstí?",opts:["Pilsner Urquell","Budvar","Starobrno","Kozel"],
   correct:2,diff:1,reward:2,explain:"Pivovar Starobrno sídlí přímo u Mendlova náměstí v Brně a vaří pivo od roku 1325!"},
  {q:"Co je to morální hazard?",opts:["Podvod na pojišťovnu","Riskování, protože důsledky nese někdo jiný","Neetické investování","Insider trading"],
   correct:1,diff:2,reward:3,explain:"Morální hazard nastává, když někdo riskuje víc, protože ví, že náklady ponese někdo jiný."},
  {q:"Jaký je symbol české koruny?",opts:["Kč","CZK","CK","KC"],
   correct:0,diff:1,reward:2,explain:"Symbol české koruny je Kč, mezinárodní kód je CZK."},
];

export const investments = [
  {title:"Akciový automat 📊",desc:"Vyber si investici!",image:"./images/investor-student.jpg",
   choices:[
     {text:"ČeskýGoogle s.r.o. 🔍",coins:0,random:{prob:0.4,win:6,lose:-3}},
     {text:"Svíčková Holdings 🥩",coins:0,random:{prob:0.5,win:4,lose:-2}},
     {text:"KnedlíkCoin 🥟",coins:0,random:{prob:0.2,win:10,lose:-4}}
   ]},
  {title:"Nemovitostní bublina 🏠",desc:"Kup byt v Brně za 5 coinů. Ceny mohou růst... nebo spadnout.",image:null,
   choices:[
     {text:"Kupuji byt! 🏠",coins:0,random:{prob:0.5,win:8,lose:-5}},
     {text:"Radši ne 🙅",coins:0,feedback:"Někdy je lepší počkat."}
   ]},
  {title:"Kryptoměny 🪙",desc:"Bitcoin nebo Ethereum? Obojí je volatilní...",image:null,
   choices:[
     {text:"Bitcoin! ₿",coins:0,random:{prob:0.45,win:4,lose:-4}},
     {text:"Ethereum! Ξ",coins:0,random:{prob:0.5,win:3,lose:-3}},
     {text:"Nic 🙅",coins:0,feedback:"Krypto je divočina. Rozumná volba."}
   ]},
  {title:"Státní dluhopisy 🏛️",desc:"Bezpečná investice do českých státních dluhopisů.",image:null,
   choices:[{text:"Investuji do dluhopisů 📄",coins:1,feedback:"Jistota +1. Státní dluhopisy jsou nudné, ale bezpečné!"},{text:"Hledám vyšší výnos 🎲",coins:0,feedback:"",random:{prob:0.35,win:4,lose:-2}}]},
  {title:"Startup angel 👼",desc:"Kamarád má startup. Investuješ 4 coiny?",image:null,
   choices:[
    {text:"Investuji! 🚀",coins:0,random:{prob:0.2,win:12,lose:-4}},
    {text:"Příliš riskantní 🙅",coins:0,feedback:"80% startupů zkrachuje. Moudrá volba."}
   ]},
  {title:"Zlato 🥇",desc:"Safe haven investice. Stabilní, ale přijdeš o kolo.",image:null,
   choices:[{text:"Kupuji zlato! ✨",coins:2,feedback:"Zlato je jistota. +2, ale přeskočíš kolo.",skipTurn:true},{text:"Nechám to být 🙅",coins:0,feedback:"Zlato ti neuteklo, ale ani nepřineslo."}]},
  // New investments
  {title:"GameStop / Meme Stocks 🦍",desc:"Reddit říká nakupovat GME. Apes together strong?",image:null,
   choices:[
     {text:"To the moon! 🚀",coins:0,random:{prob:0.35,win:8,lose:-5}},
     {text:"Nechám to být 🤷",coins:0,feedback:"Rozumná volba. Meme stocks jsou kasino."}
   ]},
  {title:"NFT Umění 🖼️",desc:"Koupíš pixelový obrázek opice za 3 coiny?",image:null,
   choices:[
     {text:"Ape in! 🐒",coins:0,random:{prob:0.25,win:7,lose:-3}},
     {text:"To je bublina 🫧",coins:0,feedback:"Většina NFT ztratila 95% hodnoty. Dobrý instinkt."}
   ]},
  // v4.1 new investments
  {title:"Studentský e-shop 🛒",desc:"Spolužák zakládá e-shop s merch. Chceš investovat?",
   choices:[{text:"Investuji 3 coiny 💰",coins:0,feedback:"",random:{prob:0.45,win:6,lose:-3}},{text:"Počkám 🤔",coins:0,feedback:"Opatrnost."}]},
  {title:"Akcie Tesly 🚗",desc:"Tesla padá o 15%. Koupit teď, nebo počkat?",
   choices:[{text:"Buy the dip! 📉",coins:0,feedback:"",random:{prob:0.5,win:4,lose:-3}},{text:"Radši ETF 📊",coins:1,feedback:"Diverzifikace! +1"}]},
  {title:"Brněnské nemovitosti 🏠",desc:"Byt 2+kk v Brně za 4 miliony. Investice?",
   choices:[{text:"Koupím na hypotéku 🏦",coins:0,feedback:"",random:{prob:0.6,win:5,lose:-2}},{text:"Radši nájem 🔑",coins:0,feedback:"Flexibilita má svou cenu."}]},
  {title:"Dluhopisy ČR 🇨🇿",desc:"Státní dluhopisy nabízí 4% ročně. Nudné ale jisté?",
   choices:[{text:"Koupím dluhopisy 📜",coins:2,feedback:"Bezpečná investice! +2"},{text:"Chci víc rizika 🎰",coins:0,feedback:"",random:{prob:0.35,win:5,lose:-3}}]},
  {title:"Index S&P 500 🌍",desc:"Historicky roste o 10% ročně. Investuješ globálně?",
   choices:[{text:"Pasivní investování ✅",coins:2,feedback:"Warren Buffett by souhlasil! +2"},{text:"Stock picking 🎯",coins:0,feedback:"",random:{prob:0.3,win:6,lose:-2}}]},
  {title:"Crowdfunding projekt 🎯",desc:"Na Hithitu je projekt brněnského startupu. 3 dny do konce!",
   choices:[{text:"Podpořím 300 Kč 🤝",coins:0,feedback:"",random:{prob:0.4,win:4,lose:-2}},{text:"Sleduji zpovzdálí 👀",coins:0,feedback:"Vyčkávání je taky strategie."}]},
  {title:"Forex — euro/koruna 💱",desc:"Euro je za 24.50 Kč. Analytici čekají posílení koruny.",
   choices:[{text:"Shortuju euro 📉",coins:0,feedback:"",random:{prob:0.45,win:3,lose:-3}},{text:"Nechám to být 😌",coins:0,feedback:"Forex je kasino v obleku."}]},
];

export const chances = [
  {title:"Našel jsi 50 Kč na zemi!",desc:"Někdo ztratil, ty našel. Drobné štěstí!",coins:2},
  {title:"Ztratil jsi peněženku!",desc:"Všechny karty, doklady... a pár coinů.",coins:-3},
  {title:"Babička má narozeniny! 🎂",desc:"Dostáváš kapesné od babičky.",coins:3},
  {title:"Pokuta za jízdu načerno! 🎫",desc:"Revizoři v šalině. Měl jsi koupit lístek.",coins:-2},
  {title:"Výhra v soutěži MUNI! 🏆",desc:"Vyhrál jsi univerzitní ekonomickou soutěž!",coins:4},
  {title:"Rozbil se telefon 📱",desc:"Display prasklý. Oprava stojí...",coins:-2},
  {title:"Stipendium za výsledky! 🎓",desc:"Tvé výborné známky se vyplatily!",coins:3},
  {title:"Pizza s příplatkem za inflaci 🍕",desc:"Oblíbená pizza zdražila. Zase.",coins:-2},
  {title:"Cashback z nákupu! 💳",desc:"Kreditka vrátila malý bonus.",coins:1},
  // New chance tiles
  {title:"Virální TikTok tip 📱",desc:"Tvůj ekonomický tip na TikToku získal 1M zhlédnutí!",coins:3},
  {title:"Zrušená Ryanair rezervace ✈️",desc:"Let zrušen 2 hodiny před odletem. Díky, low-cost!",coins:-2},
  // v4.1 new chances
  {title:"Grandma economy 👵",desc:"Babička ti posílá 500 Kč 'na přilepšenou'.",coins:3,feedback:"Transfer od babičky je nejspolehlivější zdroj příjmů!"},
  {title:"Tramvajenka prošla! 🎫",desc:"Kontrola v šalině a ty máš platnou jízdenku!",coins:2,feedback:"Kdo platí, vyhrává! +2"},
  {title:"Ztracená peněženka 👛",desc:"Našel jsi peněženku a vrátil ji. Nálezné!",coins:2,feedback:"Poctivost se vyplácí! +2"},
  {title:"Výhra v tombole 🎰",desc:"Na kolejním večírku jsi vyhrál v tombole!",coins:3,feedback:"Štěstí přeje připraveným! +3"},
  {title:"Sleva na ISICku 🎓",desc:"ISIC karta ti ušetřila 200 Kč v kině.",coins:1,feedback:"Studentské slevy = ekonomická výhoda!"},
  {title:"Bug v bankomatu 🏧",desc:"Bankomat ti vydal o 200 Kč víc. Vrátíš je?",coins:0,feedback:"Bankovní chyba — nula z nuly pojde.",random:{prob:0.5,win:3,lose:-2}},
  {title:"Cashback na kartě 💳",desc:"Tvoje karta ti vrátila 1% z nákupů za měsíc.",coins:2,feedback:"Pasivní příjem z utrácení! +2"},
  {title:"Šťastná podkova 🧲",desc:"Našel jsi na zemi 50 Kč minci!",coins:1,feedback:"Malé štěstí. +1"},
  {title:"Daňový přeplatek 📋",desc:"Finanční úřad ti vrací přeplatek na dani!",coins:3,feedback:"Přiznání se podávat vyplatí! +3"},
  {title:"Porucha wifi na koleji 📶",desc:"Wifi nejede, nemůžeš nakupovat online. Ušetřil jsi!",coins:2,feedback:"Nucená úspora je taky úspora! +2"},
];

export const restTiles = [
  // Original rest tiles
  {title:"Káva na Zelňáku ☕",desc:"Piješ třetí espresso. Jsi ekonom, ne člověk.",coins:1},
  {title:"Výhled ze Špilberku 🏰",desc:"Brno je krásné... dokud se nepodíváš na ceny nájmů.",coins:1},
  {title:"Menza moment 🍽️",desc:"Svíčková nebo řízek? Nejtěžší ekonomické rozhodnutí dne.",coins:1},
  {title:"Prokrastinace 📱",desc:"Místo učení scrolluješ TikTok. Ekonomika čeká, algoritmus ne.",coins:1},
  {title:"Šalina zpoždění 🚋",desc:"Čekáš 20 minut na tramvaj. Přemýšlíš o oportunitních nákladech.",coins:1},
  {title:"Brněnský underground 🍸",desc:"Našel jsi tajný bar. Ekonomie životního stylu!",coins:1},
  {title:"Studijní skupina 📚",desc:"Konečně pochopíš IS-LM model. Nebo ne.",coins:1},
  {title:"Párty v kolejích 🎉",desc:"Sociální kapitál se buduje v pátek večer.",coins:1},
  {title:"Prof říká vtip 😐",desc:"Profesor říká vtip o nabídce a poptávce. Směje se jen on.",coins:1},
  {title:"Brno vs. Praha ⚔️",desc:"Spolužák tvrdí, že Praha je lepší. Vysvětlíš komparativní výhodu Brna.",coins:1},
  {title:"Ekonomický meme 📲",desc:"Sdílíš meme o inflaci. 47 lajků. Jsi influencer.",coins:1},
  {title:"Oběd u babičky 👵",desc:"Nejlepší jídlo ve městě, zadarmo. Záporná cena!",coins:1},
  {title:"Tramvajový filozof 🤔",desc:"V šalině potkáš filozofa, co ti vysvětlí Marx vs Keynes.",coins:1},
  // Pop-culture NEW rest tiles
  {title:"Spotify Wrapped ekonomika 🎧",desc:"Tvůj top žánr je 'Sad Economics Podcast'. Relatable.",coins:1},
  {title:"LinkedIn grindset 💼",desc:"Zveřejníš post 'Grateful for this opportunity'. 0 lajků.",coins:1},
  {title:"Meme stonks 📈",desc:"Koupil jsi GME protože Reddit řekl. Stonks only go up... right?",coins:1},
  {title:"Uber vs. Taxikáři ⚔️",desc:"Brněnský taxikář ti vysvětluje regulaci trhu. 45 minut.",coins:1},
  {title:"Side hustle 🏃",desc:"Prodáváš na Vinted oblečení co jsi nekoupil. Hustle culture!",coins:1},
  {title:"Tinder ekonomika 💕",desc:"Tržní mechanismus matchování. Poptávka převyšuje nabídku.",coins:1},
  {title:"Avokádový toast 🥑",desc:"Nemůžeš si dovolit byt, protože jíš avokádové toasty. Boomer logika.",coins:1},
  {title:"Quiet quitting 😶",desc:"Děláš jen to minimum. Efektivní alokace energie?",coins:1},
  // v4.1 new rest tiles
  {title:"Kávový dealer ☕",desc:"Třetí flat white dnes. Barista tě zná jménem.",coins:1},
  {title:"Knihovna o půlnoci 🌙",desc:"Učíš se ve 2 ráno. Tohle je ten studentský life.",coins:1},
  {title:"Ztracen v ISu 💻",desc:"Hledáš předmět v informačním systému MU. Už 45 minut.",coins:1},
  {title:"Rande vs. přednáška 💑",desc:"Rande nebo přednáška z mikra? Oportunitní náklady jsou vysoké.",coins:1},
  {title:"Brněnské počasí 🌧️",desc:"Ráno sluníčko, odpoledne déšť, večer sníh. Klasické Brno.",coins:1},
  {title:"Foodora or cook? 🍕",desc:"Objednáš si za 350 Kč nebo uvařit za 80? Nákladová analýza.",coins:1},
  {title:"Referát přes noc 📝",desc:"Píšeš referát v 3 ráno. Deadline ekonomika v praxi.",coins:1},
  {title:"Slevový kupon expired ❌",desc:"Kupon na slevu expiroval včera. Náklady promeškaných příležitostí.",coins:1},
  {title:"Group project pain 😩",desc:"5 lidí v týmu, 1 pracuje. Free rider problém IRL.",coins:1},
  {title:"Czech Dream 🎬",desc:"Koukáš na dokumentární film Český sen. Marketing je mocný.",coins:1},
];
