#!/usr/bin/env python3
"""Jednorázová migrace obsahu na v5 (duplicity, tagy, pojmy, studentská sada).
Idempotentní: opakované spuštění nic nezdvojí."""
import json
from pathlib import Path

D = Path(__file__).resolve().parent.parent / "data"
load = lambda n: json.loads((D / f"{n}.json").read_text("utf-8"))
def save(n, obj):
    (D / f"{n}.json").write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n", "utf-8")

# ------------------------------------------------------------------ kvízy
q = load("quizzes")
DROP = {"qz-21", "qz-28", "qz-32", "qz-34", "qz-25", "qz-31", "qz-20", "qz-10"}
q = [x for x in q if x["id"] not in DROP]

TAGS = {
 "qz-1": "peníze a inflace", "qz-2": "makroekonomie", "qz-3": "peníze a inflace", "qz-4": "trh",
 "qz-5": "spotřebitel", "qz-6": "informace a riziko", "qz-7": "dějiny ekonomie", "qz-8": "teorie her",
 "qz-9": "hospodářská politika", "qz-11": "hospodářská politika", "qz-12": "peníze a inflace",
 "qz-13": "mezinárodní obchod", "qz-14": "peníze a inflace", "qz-15": "trh", "qz-16": "tržní struktury",
 "qz-17": "peníze a inflace", "qz-18": "informace a riziko", "qz-19": "trh", "qz-22": "teorie her",
 "qz-23": "makroekonomie", "qz-24": "daně", "qz-26": "trh", "qz-27": "peníze a inflace",
 "qz-29": "ECON MUNI", "qz-30": "ECON MUNI", "qz-33": "Brno", "qz-35": "peníze a inflace",
 "qz-new-1": "ECON MUNI", "qz-new-2": "ECON MUNI", "qz-new-3": "trh", "qz-new-4": "informace a riziko",
 "qz-new-5": "náklady obětované příležitosti", "qz-new-6": "finance", "qz-new-7": "spotřebitel",
 "qz-new-8": "trh", "qz-new-9": "náklady obětované příležitosti", "qz-new-10": "spotřebitel",
 "qz-new-11": "externality a veřejné statky", "qz-new-12": "metody",
}
# Původní „studentské“ otázky jsou na prváka spíš lehké → maturantský pool (těžší úroveň).
TO_MATURANT = {"qz-11", "qz-12", "qz-13", "qz-14", "qz-23"}
for x in q:
    if x["id"].startswith("qz-emp"):
        x["tags"] = ["ECON MUNI"]
    elif not x.get("tags"):
        x["tags"] = [TAGS.get(x["id"], "obecné")]
    if x["id"] in TO_MATURANT:
        x["mode"] = "maturant"
        x["diff"] = 3
# Humorné „studentské“ otázky ponecháme studentům, ale jako lehčí rozcvičku.

def S(i, tag, diff, question, opts, correct, explain, wrong=None, **kw):
    d = {"id": f"st-{i}", "tags": [tag], "q": question, "opts": opts, "correct": correct,
         "diff": diff, "reward": 2 + diff, "explain": explain, "mode": "student"}
    if wrong: d["why_wrong"] = wrong
    d.update(kw)
    return d

STUDENT = [
 S(1, "principy ekonomie", 2, "Podle Mankiwa „racionální lidé uvažují na okraji“. Co to znamená?",
   ["Porovnávají dodatečný přínos a dodatečné náklady další jednotky", "Rozhodují se podle průměrných nákladů",
    "Vybírají vždy extrémní řešení", "Ignorují ceny a řídí se zvykem"], 0,
   "Rozhodnutí o další hodině učení dává smysl, pokud mezní přínos ≥ mezní náklad. Průměr tu nerozhoduje."),
 S(2, "náklady obětované příležitosti", 2, "Jdeš na magistra místo práce za 35 000 Kč měsíčně. Školné je 0, koleje stojí stejně jako nájem v práci. Jaké jsou roční ekonomické náklady studia?",
   ["420 000 Kč ušlé mzdy", "0 Kč, školné je zdarma", "Cena kolejí", "420 000 Kč + nájem"], 0,
   "Bydlet musíš v obou variantách, takže se neliší. Rozhoduje ušlá mzda 12 × 35 000.",
   "Bydlení není náklad studia, protože bys ho platil i v práci."),
 S(3, "mezinárodní obchod", 3, "Česko vyrobí za hodinu 4 auta nebo 8 tun piva, Slovensko 1 auto nebo 4 tuny piva. Kdo má komparativní výhodu v pivu?",
   ["Slovensko", "Česko", "Nikdo", "Oba stejně"], 0,
   "Náklad 1 t piva: Česko 0,5 auta, Slovensko 0,25 auta. Slovensko obětuje méně, i když má absolutní nevýhodu ve všem."),
 S(4, "elasticita", 3, "Cena lístku na Kometu vzroste z 200 na 300 Kč a prodej klesne z 6 000 na 4 000. Jaká je cenová elasticita poptávky (středová metoda, v absolutní hodnotě)?",
   ["1,0", "0,5", "2,0", "0,67"], 0,
   "%ΔQ = 2000/5000 = 40 %, %ΔP = 100/250 = 40 %. E = 1, jednotková elasticita, tržby se nezmění (1,2 mil. Kč)."),
 S(5, "elasticita", 2, "Kavárna u fakulty zdraží espresso a tržby jí vzrostou. Co z toho plyne?",
   ["Poptávka je v tomto rozsahu neelastická", "Poptávka je elastická", "Espresso je méněcenný statek", "Nabídka je dokonale elastická"], 0,
   "Při |E| < 1 klesne množství procentně méně, než vzroste cena, takže tržby rostou."),
 S(6, "elasticita", 3, "Důchodová elasticita poptávky po lyžařských zájezdech je 2,5. Co platí?",
   ["Jde o luxusní (normální) statek", "Jde o méněcenný statek", "Jde o nezbytnost", "Poptávka je cenově neelastická"], 0,
   "E_I > 1: s růstem důchodu se výdaje na statek zvyšují víc než proporcionálně."),
 S(7, "trh", 2, "Mrazy zničí úrodu jahod a zároveň influencer spustí jahodovou dietu. Co určitě víme o rovnováze?",
   ["Cena vzroste, změna množství je nejistá", "Cena i množství vzrostou", "Množství klesne, cena nejistá", "Nic, posuny se vyruší"], 0,
   "Nabídka doleva (P↑, Q↓) a poptávka doprava (P↑, Q↑). Cena roste v obou případech, množství závisí na velikosti posunů.",
   figure="sd-both"),
 S(8, "regulace cen", 2, "Město zavede strop nájemného pod rovnovážnou úrovní. Co se v krátkém období stane nejspíš?",
   ["Převis poptávky, fronty a horší údržba bytů", "Převis nabídky bytů", "Nic, pokud je strop závazný", "Růst nabídky bytů"], 0,
   "Závazný strop drží cenu pod rovnováhou. Qd > Qs, byty se přidělují jinak než cenou (známosti, čekání) a v dlouhém období nabídka ještě klesá."),
 S(9, "daně", 3, "Na trh s energetickými nápoji se uvalí spotřební daň 10 Kč/ks. Poptávka je velmi neelastická, nabídka elastická. Kdo nese většinu daně?",
   ["Kupující", "Prodávající", "Stát", "Rozdělí se vždy napůl"], 0,
   "Daňové břemeno nese ta strana trhu, která je méně elastická. Nezáleží na tom, kdo daň formálně odvádí."),
 S(10, "daně", 3, "Proč mrtvá váha (deadweight loss) daně roste se čtvercem sazby?",
   ["Trojúhelník ztráty roste s výškou i šířkou zároveň", "Protože stát vybere méně", "Protože roste inflace", "Neroste, je konstantní"], 0,
   "Dvojnásobná daň zvětší výšku i základnu trojúhelníku zhruba dvakrát, takže plocha vzroste asi čtyřikrát."),
 S(11, "přebytky", 3, "Poptávka P = 100 − Q, nabídka P = Q. Jaký je přebytek spotřebitele v rovnováze?",
   ["1 250", "2 500", "5 000", "625"], 0,
   "Rovnováha Q = 50, P = 50. Přebytek spotřebitele = ½ · 50 · (100 − 50) = 1 250.",
   type="number", answer=1250, tolerance=0),
 S(12, "externality a veřejné statky", 2, "Továrna u Svratky znečišťuje vodu. Jaké je učebnicové řešení podle Pigoua?",
   ["Daň ve výši mezních externích nákladů", "Dotace výroby", "Zákaz všech továren", "Cenový strop na výrobky"], 0,
   "Pigouovská daň zahrne externí náklad do ceny, takže soukromé optimum splyne se společenským."),
 S(13, "externality a veřejné statky", 3, "Coaseho teorém tvrdí, že soukromé vyjednávání vede k efektivnímu výsledku, pokud…",
   ["…jsou vlastnická práva jasná a transakční náklady nízké", "…zasáhne stát", "…je trh monopolní", "…jsou všichni altruisté"], 0,
   "Pak je jedno, komu práva přidělíš, efektivní výsledek vznikne. Rozdělení práv ovlivní jen to, kdo komu zaplatí."),
 S(14, "externality a veřejné statky", 2, "Ohňostroj na Petrově je příklad…",
   ["Veřejného statku (nevylučitelný, nerivalitní)", "Soukromého statku", "Společného zdroje", "Klubového statku"], 0,
   "Nikomu nezabráníš ve sledování a tvůj pohled nikomu neubere. Hrozí proto free-riding."),
 S(15, "externality a veřejné statky", 2, "Rybník, kde může lovit každý, a ryb ubývá. Co to je?",
   ["Tragédie obecní pastviny (společný zdroj)", "Veřejný statek", "Přirozený monopol", "Pozitivní externalita"], 0,
   "Společný zdroj je rivalitní a nevylučitelný. Každý loví víc, než je společensky optimální."),
 S(16, "náklady", 3, "Firma má fixní náklady 1 000 a variabilní VC = 10Q. Jaké jsou průměrné celkové náklady při Q = 100?",
   ["20", "10", "110", "1 100"], 0,
   "ATC = (FC + VC)/Q = (1000 + 1000)/100 = 20.",
   type="number", answer=20, tolerance=0),
 S(17, "náklady", 2, "Křivka mezních nákladů (MC) protíná průměrné celkové náklady (ATC)…",
   ["…v jejich minimu", "…v jejich maximu", "…nikdy", "…v bodě nulové produkce"], 0,
   "Když MC < ATC, průměr klesá. Když MC > ATC, průměr roste. Proto se protnou v minimu ATC."),
 S(18, "dokonalá konkurence", 3, "Firma v dokonalé konkurenci v krátkém období dočasně ukončí výrobu, když…",
   ["P < minimum AVC", "P < minimum ATC", "P = MC", "Má účetní ztrátu"], 0,
   "Fixní náklady jsou v krátkém období utopené. Vyrábět se vyplatí, dokud cena kryje aspoň variabilní náklady.",
   "P < min ATC znamená ztrátu, ale pokud P > AVC, výroba část fixních nákladů pokryje."),
 S(19, "dokonalá konkurence", 3, "Jaký je dlouhodobý ekonomický zisk firem v dokonalé konkurenci?",
   ["Nulový", "Kladný", "Záporný", "Rovný účetnímu zisku"], 0,
   "Volný vstup do odvětví stlačí cenu na minimum ATC. Účetní zisk může být kladný, ekonomický je nulový."),
 S(20, "tržní struktury", 3, "Monopol čelí poptávce P = 20 − Q a má MC = 4. Jaké množství zvolí?",
   ["8", "16", "10", "4"], 0,
   "MR = 20 − 2Q = 4, z toho Q = 8 a P = 12. V dokonalé konkurenci by bylo Q = 16.",
   type="number", answer=8, tolerance=0),
 S(21, "tržní struktury", 2, "Proč je u monopolu mezní příjem nižší než cena?",
   ["Aby prodal další kus, musí snížit cenu všech kusů", "Kvůli daním", "Protože MC roste", "Není, MR = P"], 0,
   "Klesající poptávka znamená, že snížení ceny se týká i dosud prodaných jednotek."),
 S(22, "tržní struktury", 2, "Studentská sleva v kině je příklad…",
   ["Cenové diskriminace", "Dumpingu", "Kartelu", "Cenového stropu"], 0,
   "Firma účtuje různým skupinám různé ceny podle jejich ochoty platit, tedy podle elasticity poptávky."),
 S(23, "teorie her", 3, "Dva bufety na Lipové: když oba drží cenu, každý vydělá 10. Když jeden zlevní, vydělá 15 a druhý 2. Když zlevní oba, má každý 5. Nashova rovnováha je…",
   ["Oba zlevní", "Oba drží cenu", "Jen jeden zlevní", "Neexistuje"], 0,
   "Zlevnit je dominantní strategie (15 > 10 a 5 > 2). Vězňovo dilema, proto jsou kartely nestabilní."),
 S(24, "tržní struktury", 2, "Co je typické pro monopolistickou konkurenci (kavárny v Brně)?",
   ["Diferencovaný produkt a volný vstup", "Jediný prodejce", "Homogenní produkt", "Vysoké bariéry vstupu"], 0,
   "Každá kavárna má trochu tržní síly díky odlišnosti, ale v dlouhém období vstup stlačí zisk k nule."),
 S(25, "spotřebitel", 3, "Spotřebitel je v optimu, když…",
   ["MU_x / P_x = MU_y / P_y", "MU_x = MU_y", "Utratí nejméně", "P_x = P_y"], 0,
   "Poslední koruna musí přinést stejný užitek v každém statku. Tečna indiferenční křivky a rozpočtové linie."),
 S(26, "spotřebitel", 3, "Zdraží-li statek, substituční efekt vždy vede k…",
   ["Nižší spotřebě tohoto statku", "Vyšší spotřebě", "Žádné změně", "Záleží na důchodu"], 0,
   "Substituční efekt je vždy proti směru ceny. U Giffenova statku ho přebije silný opačný důchodový efekt."),
 S(27, "trh práce", 2, "Firma najímá pracovníky, dokud…",
   ["Hodnota mezního produktu práce = mzda", "Průměrný produkt = mzda", "Zisk je nulový", "MP práce je maximální"], 0,
   "VMPL = P · MPL. Další pracovník se vyplatí, dokud přidá víc hodnoty, než stojí."),
 S(28, "makroekonomie", 2, "Co se NEZAPOČÍTÁ do HDP ČR?",
   ["Nákup ojetého auta od souseda", "Nové auto ze Škodovky", "Plat učitele", "Nová dálnice"], 0,
   "HDP měří hodnotu nově vyrobených finálních statků a služeb za období. Ojeté auto už bylo započítáno dřív."),
 S(29, "makroekonomie", 3, "Nominální HDP vzrostl o 7 %, deflátor HDP o 4 %. O kolik přibližně vzrostl reálný HDP?",
   ["3 %", "11 %", "7 %", "1,75 %"], 0,
   "Reálný růst ≈ nominální růst − růst cenové hladiny."),
 S(30, "peníze a inflace", 3, "Hypotéka má nominální úrok 5 % a inflace je 3 %. Jaký je přibližný reálný úrok?",
   ["2 %", "8 %", "15 %", "1,67 %"], 0,
   "Fisherova rovnice: r ≈ i − π. Inflace dlužníkovi pomáhá, věřiteli škodí."),
 S(31, "peníze a inflace", 3, "Rovnice směny MV = PY. Pokud je V stálé a Y roste o 2 %, jak rychle musí růst M pro nulovou inflaci?",
   ["2 %", "0 %", "4 %", "Nezáleží"], 0,
   "Procentní změny: %M + %V = %P + %Y. Nulová inflace tedy vyžaduje %M = %Y."),
 S(32, "peníze a inflace", 3, "Banky drží povinné rezervy 10 % a nic navíc. Jaký je jednoduchý peněžní multiplikátor?",
   ["10", "0,1", "100", "1"], 0,
   "Multiplikátor = 1 / poměr rezerv = 1/0,1. Ve skutečnosti je menší, protože lidé drží hotovost a banky rezervy navíc.",
   type="number", answer=10, tolerance=0),
 S(33, "trh práce", 2, "Absolvent hledající první práci je příklad nezaměstnanosti…",
   ["Frikční", "Cyklické", "Strukturální z technologií", "Sezónní"], 0,
   "Frikční nezaměstnanost vzniká párováním pracovníků a míst. Je přirozenou součástí fungujícího trhu."),
 S(34, "makroekonomie", 3, "Mezní sklon ke spotřebě je 0,8. Jak velký je jednoduchý výdajový multiplikátor?",
   ["5", "0,8", "1,25", "8"], 0,
   "1/(1 − MPC) = 1/0,2 = 5. Daně, dovoz a vytěsňování ho v realitě zmenšují.",
   type="number", answer=5, tolerance=0),
 S(35, "hospodářská politika", 3, "Vláda zvýší výdaje financované dluhem a zvýší se úrokové sazby. Investice firem klesnou. Jak se tomu říká?",
   ["Vytěsňování (crowding out)", "Likvidní past", "Ricardiánská ekvivalence", "Monetizace dluhu"], 0,
   "Vládní poptávka po úsporách zvedne úrok a omezí soukromé investice."),
 S(36, "hospodářská politika", 3, "Podle rozšířené Phillipsovy křivky (Friedman–Phelps) v dlouhém období…",
   ["Neexistuje trvalý trade-off mezi inflací a nezaměstnaností", "Vyšší inflace trvale sníží nezaměstnanost", "Nezaměstnanost je vždy nulová", "Inflace nezávisí na penězích"], 0,
   "Očekávání se přizpůsobí a nezaměstnanost se vrátí k přirozené míře. Dlouhodobá Phillipsova křivka je svislá."),
 S(37, "makroekonomie", 2, "Ropný šok zvýší výrobní náklady v celé ekonomice. Co nastane v modelu AD–AS?",
   ["Posun krátkodobé AS doleva: stagflace", "Posun AD doprava", "Posun dlouhodobé AS doprava", "Deflace a boom"], 0,
   "Nákladový šok přináší vyšší ceny i nižší produkt. Centrální banka pak volí mezi inflací a výstupem."),
 S(38, "mezinárodní obchod", 3, "Big Mac stojí v ČR 120 Kč a v USA 5 USD. Jaký kurz CZK/USD implikuje parita kupní síly?",
   ["24 Kč/USD", "600 Kč/USD", "0,04 Kč/USD", "120 Kč/USD"], 0,
   "PPP: e = P_domácí / P_zahraniční = 120 / 5. Pokud je tržní kurz vyšší, koruna je podle PPP podhodnocená.",
   type="number", answer=24, tolerance=0),
 S(39, "mezinárodní obchod", 3, "V otevřené ekonomice platí identita S − I = NX. Co znamená, že ČR má přebytek obchodní bilance?",
   ["Národní úspory převyšují domácí investice", "Investice převyšují úspory", "Vláda má přebytek", "Koruna posiluje"], 0,
   "Přebytek NX je zrcadlem čistého odlivu kapitálu (NCO). Země půjčuje zbytek světa."),
 S(40, "růst", 2, "Proč chudší země mohou růst rychleji než bohaté (catch-up efekt)?",
   ["Klesající mezní produkt kapitálu", "Mají víc peněz", "Mají nižší daně", "Neplatí to nikdy"], 0,
   "Malá zásoba kapitálu znamená, že každá další jednotka přidá hodně produktu."),
 S(41, "informace a riziko", 2, "Pojišťovna zjistí, že pojištění kupují hlavně ti nejrizikovější. To je…",
   ["Nepříznivý výběr", "Morální hazard", "Signalizace", "Cenová diskriminace"], 0,
   "Nepříznivý výběr vzniká z asymetrie informací před uzavřením smlouvy. Morální hazard jde o chování po ní."),
 S(42, "informace a riziko", 2, "Proč může diplom fungovat jako signál, i kdyby škola nic nenaučila?",
   ["Získat ho je levnější pro schopnější lidi", "Protože ho zaměstnavatelé milují", "Kvůli zákonu", "Nemůže"], 0,
   "Spenceův model signalizace: diplom odliší typy, pokud jeho náklad klesá se schopností."),
 S(43, "spotřebitel", 2, "Kamarád říká: „Mám permanentku do posilovny, tak tam musím chodit, i když mě to nebaví.“ Kde je chyba?",
   ["Permanentka je utopený náklad, rozhoduje jen budoucí přínos a náklad", "Nikde, je to racionální", "Měl by koupit dražší", "Chyba je v ceně"], 0,
   "Peníze za permanentku jsou pryč v každém případě. Mají se porovnat jen budoucí přínosy a náklady návštěvy."),
 S(44, "trh", 3, "Kamarád tvrdí: „Když zdraží benzín, poptávka po benzínu klesne, takže cena zase spadne.“ Kde je chyba?",
   ["Plete posun poptávky s pohybem po křivce", "Nikde", "Benzín je Giffenův statek", "Cena nikdy neklesá"], 0,
   "Vyšší cena snižuje poptávané množství (pohyb po křivce). Poptávka jako celá křivka se tím neposouvá.",
   figure="sd-move"),
]
q = [x for x in q if not x["id"].startswith("st-")] + STUDENT

# Nové lehké maturantské otázky (mikro, obrázek, hledání chyby)
MAT = [
 {"id": "mt-1", "tags": ["trh"], "q": "Před Vánoci roste zájem o kapry, ale počet kaprů je daný. Co se stane s cenou?",
  "opts": ["Vzroste", "Klesne", "Nezmění se", "Kapři zmizí"], "correct": 0, "diff": 1, "reward": 2,
  "explain": "Poptávka se posune doprava, nabídka zůstává, takže rovnovážná cena roste.", "mode": "maturant", "figure": "sd-demand"},
 {"id": "mt-2", "tags": ["náklady obětované příležitosti"], "q": "Máš večer na učení na přijímačky nebo na hraní. Co je náklad obětované příležitosti hraní?",
  "opts": ["Body, které by ti učení přineslo", "Cena hry", "Elektřina", "Nic, hraní je zdarma"], "correct": 0, "diff": 1, "reward": 2,
  "explain": "Náklad je hodnota nejlepší alternativy, které se vzdáš. Tady čas na učení.", "mode": "maturant"},
 {"id": "mt-3", "tags": ["elasticita"], "q": "Na co lidé při zdražení omezí spotřebu nejméně?",
  "opts": ["Inzulín", "Kino", "Konkrétní značka jogurtu", "Dovolená v Chorvatsku"], "correct": 0, "diff": 2, "reward": 3,
  "explain": "Nezbytnosti bez náhražek mají neelastickou poptávku. Značkový jogurt snadno nahradíš jiným.", "mode": "maturant"},
 {"id": "mt-4", "tags": ["externality a veřejné statky"], "q": "Soused si zasadí kvetoucí zahradu a ty se z ní těšíš zadarmo. Co to je?",
  "opts": ["Pozitivní externalita", "Negativní externalita", "Monopol", "Inflace"], "correct": 0, "diff": 1, "reward": 2,
  "explain": "Přínos dopadá na někoho, kdo za něj neplatí. Trh takových věcí vytvoří méně, než je ideální.", "mode": "maturant"},
 {"id": "mt-5", "tags": ["regulace cen"], "q": "Vláda nařídí, že pizza smí stát nejvýš 50 Kč. Co se nejspíš stane?",
  "opts": ["Pizzerie budou pizzu nabízet méně a vzniknou fronty", "Pizzy bude víc", "Nic", "Pizza zdraží"], "correct": 0, "diff": 2, "reward": 3,
  "explain": "Cenový strop pod rovnováhou vyrobí nedostatek. Za 50 Kč se mnoha pizzeriím nevyplatí péct.", "mode": "maturant"},
 {"id": "mt-6", "tags": ["trh"], "q": "Spolužák: „Když jsou nové iPhony dražší, lidé jich kupují víc, takže vyšší cena zvyšuje poptávku.“ Co přehlíží?",
  "opts": ["Zároveň vzrostl zájem (posun poptávky), ne vliv ceny", "Nic, má pravdu", "Inflaci", "Daně"], "correct": 0, "diff": 2, "reward": 3,
  "explain": "Při stejném zájmu vyšší cena množství sníží. Vidíme spíš posun celé poptávkové křivky.", "mode": "maturant"},
]
q = [x for x in q if not x["id"].startswith("mt-")] + MAT
save("quizzes", q)

# ------------------------------------------------------------------ události: pojem + lekce
ev = load("events")
DROP_EV = {"ev-27", "ev-36", "ev-30"}  # duplicity (influencer, krypto, stávka)
ev = [e for e in ev if e["id"] not in DROP_EV]
C = {
 "ev-1": ("Inflace", "Když rostou ceny, za stejné peníze koupíš méně. Reálný důchod klesá."),
 "ev-2": ("Rozhodování na okraji", "Sleva je výhodná, jen když bys věc koupil i tak. Ušetřit 80 % z věci, kterou nechceš, znamená utratit 20 %."),
 "ev-3": ("Riziko a asymetrie informací", "Kdo nabízí zázračný výnos, ví víc než ty. Ptej se, proč ti to nabízí zrovna on."),
 "ev-4": ("Měnová politika", "Vyšší sazby zdražují úvěry, tlumí poptávku a tím i inflaci. Nižší ekonomiku povzbudí, ale mohou přiživit inflaci."),
 "ev-5": ("Externality · Coaseho teorém", "Když jsou práva jasná a vyjednávání levné, dohodnete se sami. Stát je až druhá možnost."),
 "ev-6": ("Daně", "Daně platíme za veřejné statky. Vyhýbání se jim má očekávané náklady: pokutu × pravděpodobnost odhalení."),
 "ev-7": ("Měnový kurz", "Kurz je cena měny. Hýbe s ním nabídka a poptávka po korunách i eurech."),
 "ev-8": ("Substituty", "Když jedna služba vypadne, roste poptávka po náhradách (taxi, kolo, nohy)."),
 "ev-9": ("Finanční panika", "Prodávat v panice znamená fixovat ztrátu. Trhy se po krizích v minulosti obvykle zotavily, ale záruka to není."),
 "ev-10": ("Dotace", "Dotace snižuje cenu pro příjemce, ale někdo ji zaplatí z daní. Ptej se, kdo nese náklady."),
 "ev-11": ("Monopol", "Jediný prodejce si může dovolit vyšší cenu. Brání se mu substitucí nebo vlastní výrobou."),
 "ev-12": ("Pojištění", "Platíš jistou malou prémii, abys nemusel nést nejistou velkou ztrátu. To je cena za snížení rizika."),
 "ev-13": ("Clo", "Clo chrání domácí výrobce, ale zdražuje zboží spotřebitelům a vyvolává odvetu."),
 "ev-14": ("Neviditelná ruka", "Ceny nesou informaci. Když každý reaguje na ceny, trh koordinuje miliony rozhodnutí."),
 "ev-15": ("Hyperinflace", "Masivní tisk peněz ničí úspory. Lidé utíkají ke stabilní měně nebo k věcem."),
 "ev-16": ("Sdílená ekonomika", "Sdílení využije nevyužitý kapitál. Auto stojí 95 % času."),
 "ev-17": ("Volatilita", "Cena, která rychle padá, může stejně rychle padat dál. Nákup ve výprodeji je sázka, ne jistota."),
 "ev-18": ("Nabídka práce", "Volný čas má cenu. Vezmeš práci, když mzda převýší, kolik si ceníš svého víkendu."),
 "ev-19": ("Postoj k riziku", "All-in maximalizuje rozptyl, ne očekávaný výnos. Rizikově averzní lidé raději odstoupí."),
 "ev-20": ("Spekulativní bublina", "Cena hnaná náladou místo fundamentů se může prudce otočit."),
 "ev-21": ("Mezičasová cenová diskriminace", "Nedočkaví platí víc, trpěliví čekají na slevu. Firma tak odděluje zákazníky podle ochoty platit."),
 "ev-22": ("Multiplikátor regionální poptávky", "Koncert přinese utrácení za hotely, jídlo a dopravu, a to se dál šíří ekonomikou."),
 "ev-23": ("Free-riding", "Užívat si statek, za který platí jiní, je pohodlné, dokud to producent nezatrhne."),
 "ev-24": ("Ekonomika pozornosti", "Pozornost je vzácný zdroj, a co je vzácné, má cenu."),
 "ev-25": ("Lidský kapitál", "Nástroj, který dělá práci za tebe, šetří čas. Dovednosti si ale musíš budovat sám, jinak tvoje hodnota na trhu práce klesá."),
 "ev-26": ("Diverzifikace", "Všechno v jedné třídě aktiv znamená vysoké riziko. Rozložení snižuje kolísání."),
 "ev-28": ("Krátkodobá neelasticita", "Na skok cen energií se v krátkém období reaguje těžko, v dlouhém se mění chování."),
 "ev-29": ("Lidský kapitál", "Seminárka napsaná za tebe ti body dá, dovednost ne. A riziko odhalení je náklad navíc."),
 "ev-31": ("Síťové efekty", "Hodnota platformy roste s počtem uživatelů. Monetizace ale může lidi odehnat."),
 "ev-32": ("Investice do vzdělání", "Dnešní ušlá mzda je investice do vyšších budoucích příjmů."),
 "ev-33": ("Bubliny a vzácnost", "Uměle vytvořená vzácnost nemusí znamenat hodnotu, pokud o věc nikdo nestojí."),
 "ev-34": ("Podnikání a riziko", "Startup je loterie s malou šancí na velkou výhru. Zkušenost je výnos navíc."),
 "ev-35": ("Využití kapitálu", "Prázdný pokoj o víkendu je nevyužitý zdroj. Platforma propojí nabídku s poptávkou."),
 "ev-37": ("Asymetrie informací", "Firma ví o sobě víc než zákazník. Recenze a certifikace tu mezeru zmenšují."),
 "ev-38": ("Fiskální politika", "Nižší daně zvýší disponibilní důchod dnes, ale bez škrtů zvýší deficit a dluh zítra."),
 "ev-39": ("Náklady obětované příležitosti", "Prázdniny mají cenu, ale praxe je investice, která se vrací."),
 "ev-40": ("Řízení rizika", "Černé labutě nejde předpovědět, ale jde se na ně připravit rezervou a diverzifikací."),
 "ev-41": ("Ekonomické školy", "Keynes: v krizi má pomoct stát. Hayek: zásahy narušují cenové signály. Obě strany mají argumenty."),
}
for e in ev:
    if e["id"] in C:
        e["concept"], e["lesson"] = C[e["id"]]

STUDENT_EV = [
 {"id": "ev-st-1", "mode": "student", "tags": ["regulace cen"], "title": "Strop na kolejné 🏢",
  "desc": "Univerzita zastropuje kolejné na polovině tržní ceny. Pokojů je ale pořád stejně.",
  "concept": "Cenový strop", "lesson": "Závazný strop vytvoří převis poptávky. O přidělení pak rozhoduje pořadník nebo známosti, ne ochota platit.",
  "choices": [{"text": "Zapíšu se do pořadníku 📝", "coins": 1, "feedback": "Dostal ses na 214. místo. Aspoň jsi pochopil nedostatek."},
              {"text": "Podnájem od kamaráda za tržní cenu 🤫", "coins": 0, "random": {"prob": 0.5, "win": 3, "lose": -3, "winMsg": "Černý trh funguje. Cena se vrátila k rovnováze.", "loseMsg": "Kolej to zjistila. Pokuta."}}]},
 {"id": "ev-st-2", "mode": "student", "tags": ["teorie her"], "title": "Skupinová seminárka 👥",
  "desc": "Čtyřčlenný tým, společná známka. Každý může makat, nebo se svézt.",
  "concept": "Vězňovo dilema · free-riding", "lesson": "Individuálně se vyplatí nedělat, kolektivně je to katastrofa. Proto existuje peer-review uvnitř týmu.",
  "choices": [{"text": "Makám, i když ostatní ne 💪", "coins": 2, "feedback": "Známka A. Lidský kapitál +1."},
              {"text": "Spolehnu se na ostatní 😴", "coins": 0, "random": {"prob": 0.3, "win": 2, "lose": -3, "winMsg": "Vyšlo to, někdo to za tebe udělal.", "loseMsg": "Všichni čtyři měli stejný nápad. Známka F."}}]},
 {"id": "ev-st-3", "mode": "student", "tags": ["daně"], "title": "Cukrová daň 🥤",
  "desc": "Stát zavede daň na slazené nápoje 5 Kč/l. Kofola v menze zdraží o 4 Kč.",
  "concept": "Daňová incidence", "lesson": "Cena vzrostla o 4 z 5 Kč, tedy 80 % daně nese kupující. Má méně elastickou poptávku než prodejce nabídku.",
  "choices": [{"text": "Přejdu na vodu 💧", "coins": 1, "feedback": "Substituce. Přesně o to dani šlo."},
              {"text": "Kofolu si nevezmu nikým 🥤", "coins": -1, "feedback": "Neelastická poptávka. Platíš daň a stát je spokojený."}]},
 {"id": "ev-st-4", "mode": "student", "tags": ["tržní struktury"], "title": "Kartel kebabů na Česáku 🥙",
  "desc": "Tři stánky se domluvily na ceně 189 Kč. Jeden majitel ti potají nabízí 150 Kč.",
  "concept": "Kartel a jeho nestabilita", "lesson": "Každý člen kartelu má motivaci podvádět. Proto kartely bez vymáhání dohody padají.",
  "choices": [{"text": "Beru za 150 🥙", "coins": 2, "feedback": "Kartel se rozpadá. Spotřebitelský přebytek se vrací."},
              {"text": "Udám kartel ÚOHS 🕵️", "coins": 1, "feedback": "Leniency program by ti dal imunitu, kdybys byl člen. Ale díky."}]},
 {"id": "ev-st-5", "mode": "student", "tags": ["náklady obětované příležitosti"], "title": "Nudný film v Artu 🎬",
  "desc": "Zaplatil jsi 180 Kč za lístek a po 20 minutách tě film nebaví.",
  "concept": "Utopené náklady", "lesson": "180 Kč je pryč v obou případech. Zůstaň, jen když je zbytek filmu lepší než nejlepší alternativa.",
  "choices": [{"text": "Odcházím na pivo 🍺", "coins": 2, "feedback": "Racionální. Utopené náklady jsi ignoroval."},
              {"text": "Zaplatil jsem, tak vydržím 😩", "coins": -1, "feedback": "Klam utopených nákladů. Ztratil jsi peníze i večer."}]},
 {"id": "ev-st-6", "mode": "student", "tags": ["tržní struktury"], "title": "Lístky na Kometu 🏒",
  "desc": "Klub prodává studentům lístek za 150 Kč a ostatním za 350 Kč. Spolužák chce, abys mu jeden přeprodal.",
  "concept": "Cenová diskriminace a arbitráž", "lesson": "Cenová diskriminace funguje jen tehdy, když jde zabránit přeprodeji. Proto se kontrolují ISICy.",
  "choices": [{"text": "Přeprodám za 300 💸", "coins": 0, "random": {"prob": 0.6, "win": 3, "lose": -2, "winMsg": "Arbitráž vyšla.", "loseMsg": "Kontrola ISICu u vstupu. Lístek propadl."}},
              {"text": "Nechám to být 🙂", "coins": 1, "feedback": "Bez rizika, bez arbitráže."}]},
 {"id": "ev-st-7", "mode": "student", "tags": ["peníze a inflace"], "title": "ČNB zvedá sazby 🏦",
  "desc": "Inflace je 8 %, ČNB zvýší repo sazbu o 1,5 p. b. Máš úspory na spořicím účtu a kamarád shání hypotéku.",
  "concept": "Transmisní mechanismus", "lesson": "Vyšší sazby zdraží úvěry, zvýhodní úspory, posílí korunu a ochladí poptávku. Proto inflace klesá se zpožděním.",
  "choices": [{"text": "Nechám peníze na spořáku 🐷", "coins": 2, "feedback": "Vyšší nominální úrok. Reálný je ale pořád záporný, jen méně."},
              {"text": "Půjčím si na byt hned 🏠", "coins": -2, "feedback": "Drahá fixace. Načasování proti cyklu bolí."}]},
 {"id": "ev-st-8", "mode": "student", "tags": ["trh práce"], "title": "Minimální mzda v Alze 📦",
  "desc": "Minimální mzda vzrostla o 15 %. Sklad najímá méně brigádníků, ale platí víc.",
  "concept": "Cenová podlaha na trhu práce", "lesson": "Kdo práci má, vydělá víc. Část lidí ji ale nedostane. Jak velký je ten efekt, závisí na elasticitě poptávky po práci (a na monopsonu).",
  "choices": [{"text": "Mám štěstí, beru vyšší mzdu 💼", "coins": 0, "random": {"prob": 0.7, "win": 3, "lose": -1, "winMsg": "Byl jsi mezi vybranými.", "loseMsg": "Místo dostal někdo jiný."}},
              {"text": "Raději doučování na volné noze 📚", "coins": 1, "feedback": "Trh bez podlahy, jistá menší odměna."}]},
]
ev = [e for e in ev if not e["id"].startswith("ev-st-")] + STUDENT_EV
save("events", ev)

# ------------------------------------------------------------------ investice: lekce
inv = load("investments")
for i in inv:
    i.setdefault("lesson", "Porovnej očekávanou hodnotu (EV = p·výhra + (1−p)·ztráta) a riziko. Vyšší EV obvykle znamená i vyšší rozptyl.")
save("investments", inv)

# ------------------------------------------------------------------ příběh pro studenty
st = load("story")
st["title_student"] = "Kdo zdražil smažák?"
st["subtitle_student"] = "Ekonomická detektivka mezi Hlavákem a Lipovou"
st["synopsis_student"] = "Smažený sýr v menze na Vinařské přes noc podražil na dvojnásobek. Projdi Brno, sbírej stopy z mikro i makra a na konci urči viníka. Za správnou analýzu dostaneš bonus, za špatnou posudek oponenta."
st["intro_student"] = {"narrator": "Dr. Marginal, katedra ekonomie",
  "text": "Kolego, máme problém. Smažák stojí 178 Kč. Studenti stávkují a děkanát chce do zítřka analýzu. Podezřelých je pět. Sbírej stopy, odpovídej přesně a pamatuj: ekonom nikdy neřekne „prostě zdražili“. Ekonom řekne „posunula se křivka“. Kterou, to zjistíš."}
st["chapters_student"] = [
  {"id": "sch1", "name": "Kapitola 1: Hlavák a náklady", "checkpoint_range": [0, 12], "tiles_hint": "Principy • náklady obětované příležitosti",
   "narrative": "Na nádraží potkáš dodavatele z Vysočiny. Stěžuje si, že cena eidamu na burze vyskočila o 60 %. Mlékárna zdražila, protože krávy prý taky čtou zprávy o inflaci.",
   "clue": "Stopa #1: Vstupní náklady (sýr, olej, energie) výrazně vzrostly."},
  {"id": "sch2", "name": "Kapitola 2: Svoboďák a nabídka s poptávkou", "checkpoint_range": [13, 27], "tiles_hint": "Trh • posuny křivek",
   "narrative": "Na Moraváku zjistíš, že počet studentů se letos nezměnil a menza nevaří víc ani méně porcí. Paní u výdeje šeptá, že lidé si smažák berou dál, i když nadávají.",
   "clue": "Stopa #2: Poptávka se neposunula a poptávané množství na zdražení skoro nereaguje."},
  {"id": "sch3", "name": "Kapitola 3: Zelňák a elasticita", "checkpoint_range": [28, 43], "tiles_hint": "Elasticita • daně • regulace",
   "narrative": "Na Zelňáku ti trhovkyně vysvětlí, že nová daň se týká jen alkoholu, smažák ne. A kartel? Bufety kolem Lipové zdražily každý jinak a jeden dokonce zlevnil.",
   "clue": "Stopa #3: Žádná nová daň, cenová koordinace neexistuje. Kartel vypadá nepravděpodobně."},
  {"id": "sch4", "name": "Kapitola 4: Lipová a verdikt", "checkpoint_range": [44, 63], "tiles_hint": "Tržní struktury • makro",
   "narrative": "Na Vinařské najdeš ceník. Menza nemá v kampusu blízkou konkurenci a celková inflace je 3 %, smažák ale podražil o 100 %. Dr. Marginal čeká tvůj verdikt.",
   "clue": "Stopa #4: Obecná inflace nevysvětlí stoprocentní skok. Jde o konkrétní trh."}
]
st["suspects_student"] = {
  "question": "Kdo (nebo co) zdražil smažák?",
  "options": [
    {"text": "Nákladový šok (posun nabídky doleva) + neelastická poptávka a místní tržní síla menzy", "correct": True},
    {"text": "Poptávkový šok: víc studentů chce smažák", "correct": False},
    {"text": "Nová spotřební daň", "correct": False},
    {"text": "Kartel bufetů na Lipové", "correct": False},
    {"text": "Celková inflace v ekonomice", "correct": False}
  ],
  "right": "Přesně tak. Dražší vstupy posunuly nabídku doleva. Poptávka je neelastická a menza nemá konkurenci, takže skoro celé zdražení přenesla na studenty. Dr. Marginal ti uděluje čestný titul „Mezní hodnotitel“ (+3 🪙).",
  "wrong": "Posudek oponenta: „Autor přehlédl stopy. Poptávka se neposunula, daň neexistuje, kartel se rozpadl a inflace má 3 %, ne 100 %. Doporučuji přepracovat.“ Správně: nákladový šok + neelastická poptávka + tržní síla menzy."
}
st["finale_student"] = {
  "narrator": "Dr. Marginal",
  "reveal_text": "Případ smažák je uzavřen. Ekonomie ti nedá jednu správnou odpověď na všechno. Dá ti ale postup: najít, která křivka se posunula, jak je elastická a kdo má tržní sílu.",
  "ending_good": "Výborně. Tvůj rozbor by obstál i na státnicích. Dr. Marginal tě doporučuje jako demonstrátora (mezní užitek té pozice zatím neznámý).",
  "ending_neutral": "Solidní. Pár posunů křivek ti ještě utíká, ale zkouškové se dá zvládnout. Mrkni do výpisu níže, co zopakovat.",
  "ending_bad": "Inflace tvých chyb předběhla růst tvých znalostí. Nevadí, Mankiw má 36 kapitol a ty máš celý semestr."
}
st["streak_messages_student"] = {"2": "2× správně. Mezní užitek z bodů zatím neklesá.", "3": "🔥 3× v řadě! +2 🪙 a otevřela se tajná knihovna.",
  "4": "4×. Tvůj lidský kapitál roste rychleji než HDP.", "5": "5× správně! Dr. Marginal pokyvuje.", "6": "🔥 6×! Tohle je dlouhodobá rovnováha."}
save("story", st)

# ------------------------------------------------------------------ checkpoint tipy pro studenty (odborné)
cp = load("checkpoints")
TIPS = {
 "8": "Mankiw, princip 1: Lidé čelí volbám. Kufr řízků od mámy je dar, ale místo v kufru má náklad obětované příležitosti.",
 "11": "Princip 2: Cena něčeho je to, čeho se kvůli tomu vzdáš. Výstup na Petrov stojí 10 minut, ne 0 Kč.",
 "16": "Princip 3: Racionální lidé uvažují na okraji. Další trdelník má nižší mezní užitek než ten první.",
 "20": "Princip 4: Lidé reagují na pobídky. Zóna placeného stání změnila parkování víc než sto výzev.",
 "23": "Princip 5: Obchod může zlepšit postavení všech. Krajský úřad i kavárna vedle těží ze specializace.",
 "28": "Princip 6: Trhy jsou obvykle dobrým způsobem organizace ekonomické aktivity.",
 "32": "Princip 7: Vláda někdy může výsledky trhu zlepšit, třeba při externalitách nebo tržní síle.",
 "38": "Princip 8: Životní úroveň závisí na produktivitě. Proto se pivovar automatizuje.",
 "44": "Princip 9: Když vláda tiskne příliš peněz, ceny rostou. Princip 10: Krátkodobě společnost volí mezi inflací a nezaměstnaností.",
 "49": "Na Vinařské se rozhoduje o spotřebitelském optimu: MU/P smažáku vs. MU/P salátu.",
}
for k, t in TIPS.items():
    if k in cp:
        cp[k]["tip_student"] = t
save("checkpoints", cp)
print("ok", len(q), "quizzes", len(ev), "events")
