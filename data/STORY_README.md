# Příběh — data/story.json

Soubor `data/story.json` obsahuje celý narativní oblík hry. Vše je editovatelné — frontend si texty jen čte a zobrazuje.

## Struktura

### Hlavní příběh
- `title` — název příběhu (zobrazuje se na úvodní obrazovce)
- `subtitle` — podtitulek
- `synopsis` — krátký popis případu (pro úvod / Jak hrát)
- `intro` — úvodní zpráva od vypravěče (`narrator` = kdo mluví, `text` = vlastní text)

### Kapitoly (`chapters`)
Příběh je rozdělen do 4 kapitol, každá pokrývá 2-3 checkpointy:
- `checkpoint_range` — které checkpointy (indexy) kapitola pokrývá
- `narrative` — hlavní dějový text kapitoly
- `clue` — stopa, kterou hráči v této kapitole najdou

Kapitoly se zobrazují při dosažení prvního checkpointu v rozsahu.

### Finále (`finale`)
- `reveal_text` — odhalení záhady na konci hry
- `ending_good` / `ending_neutral` / `ending_bad` — 3 konce podle skóre

### Hlášky při přistání na políčkách (`tile_messages`)
Pro každý typ políčka (`quiz`, `event`, `invest`, `chance`, `rest`, `boost`, `setback`, `double`, `checkpoint`) existuje pole náhodných hlášek. Frontend vybírá jednu náhodně. Přidávat/odebírat položky je bezpečné.

### Pass-phone hlášky (`pass_phone_messages`)
Zobrazují se při předávání telefonu mezi hráči v multiplayeru. Placeholder `@NAME@` se nahrazuje jménem hráče.

### Streak hlášky (`streak_messages`)
Klíč = počet správných odpovědí v řadě. Zobrazí se příslušná hláška.

### Varování při nízkém počtu mincí (`low_coins_warning`)
- `threshold` — při kolika EcoCoinech se varování zobrazí
- `messages` — náhodné hlášky

## Jak editovat

1. Otevři `data/story.json` v editoru
2. Měň texty, přidávej hlášky, upravuj kapitoly
3. Po úpravách spusť validaci: `python3 scripts/validate-content.py`
4. Pro kontrolu JSON syntaxe: `python3 -c "import json; json.load(open('data/story.json'))"`

## Tipy
- České uvozovky „" nepoužívej v JSON hodnotách — použij běžné uvozovky nebo žádné
- Emoji jsou v pořádku v JSON (např. ❓ 🪙 🎓)
- Klíče (názvy polí) neměň, pokud neupravuješ i frontend
- Pole hlášek mohou být prázdná `[]` — frontend to ošetří

## Varianty podle režimu (v5)

Ke každému klíči můžeš přidat variantu s příponou režimu: `_student`, `_employee`. Hra ji použije, pokud existuje, jinak vezme výchozí klíč. Platí pro `title`, `subtitle`, `synopsis`, `intro`, `chapters`, `finale` a `streak_messages`.

Studentský režim má navíc `suspects_student`, tedy závěrečný verdikt detektivky „Kdo zdražil smažák?“:
- `question`: otázka
- `options[]`: `{ text, correct }`, zobrazí se zamíchané
- `right` / `wrong`: text po správné / špatné odpovědi

## Herní pravidla

Ceny, bonusy a prahy konců jsou v `data/rules.json` a dají se ladit bez zásahu do kódu.

## Kvízy: nová pole

- `tags`: téma (povinné, z něj vzniká výpis z indexu)
- `why_wrong`: proč jsou chybné odpovědi chybné
- `type: "number"` + `answer` + `tolerance`: číselná odpověď
- `figure`: `sd-demand` | `sd-both` | `sd-move`, mini graf nabídky a poptávky

Studentský režim bere jen otázky s `mode: "student"`. Maturantský bere `maturant` a `both`.
