# Bits & Bytes — fra strøm til program

Hvordan virker en datamaskin? Åtte interaktive kapitler som bygger en datamaskin fra bunnen: fra en lampe og en bryter til en maskin du kan programmere selv. Alt kan klikkes på, og hvert kapittel har forklaringsfaner for den som vil vite mer.

Inspirert av museumseksponater som viser digital logikk på en håndgripelig måte. Skrevet på norsk, for alle fra ungdomsskolen og opp.

## Kapitlene

`index.html` er kartet over alle kapitlene, med en «kretsbane» mellom dem og merking av kapitler du har besøkt.

| # | Side | Hva du gjør |
|---|---|---|
| 1 | `strom.html` — Strøm og brytere | Klikk på brytere i en krets. Etter hverandre gir OG, ved siden av hverandre gir ELLER, og trappebryteren gir XOR. Sannhetstabellen fylles ut mens du prøver. |
| 2 | `transistor.html` — Transistoren | En bryter styrt av strøm. Bygg IKKE, NAND og NOR av transistorer, se kanalen dannes i et snitt gjennom silisiumet, og zoom fra en mynt ned til et atom. |
| 3 | `gater.html` — Logiske gater | Gate-lab med sju gater, bygg IKKE/OG/ELLER/XOR av bare NAND, og «gjett gaten»: utforsk en ukjent boks som en forsker. |
| 4 | `binar.html` — Binære tall | Lampebrett med 1–8 bits, heks og desimal, automatisk telling, spillet «treff tallet» og en kalkulator for hvor mange bits som trengs. |
| 5 | `adderen.html` — Adderen | Den opprinnelige 4-bits adderen: se menten bølge gjennom 20 gater. |
| 6 | `minne.html` — Hukommelse | En SR-lås av to NOR-gater som husker, en D-vippe med tidsdiagram, og en liten RAM med adressevelger. |
| 7 | `datamaskin.html` — Datamaskinen | En programmerbar 8-bits datamaskin med buss, registre, minne og kontrollenhet. Se under. |
| 8 | `data.html` — Tekst, bilder og lyd | Se tekst som UTF-8-bytes, bland farger av RGB, tegn piksler og se dem som bytes, og hør hva målinger per sekund og bits gjør med lyd. |

## Mer om kapittel 7: Datamaskinen

Adderen fra kapittel 5 blir hjertet i en liten 8-bits datamaskin som du kan programmere selv og se kjøre, én klokkepuls om gangen.

- **Hele maskinen synlig** — PC, MAR, RAM, IR, A, B, ALU, skjerm og en felles 8-bits buss. Delen som skriver til bussen lyser oransje, de som leser lyser grønt.
- **Kontrollenheten** — viser mikrosteget (T0–T4) og hvilke av de 16 kontrollsignalene (`CO MI RO II CE` …) som er på.
- **Inne i ALU-en** — den samme kolonne-for-kolonne-addisjonen som i kapittel 5, men 8 bits. Ved `SUB` vises toerkomplement: B snudd + 1.
- **16 bytes minne** — program og data side om side. Klikk på en bit for å endre den, også mens programmet kjører.
- **Assembler** — skriv program med merkelapper, `DB`, kommentarer og tall i desimal, hex eller binært. Feil vises på norsk med linjenummer.
- **Fire eksempelprogrammer** — tell med 3, nedtelling, 3 × 5 med gjentatt addisjon og Fibonacci.
- **Kjør i ditt tempo** — mikrosteg, én instruksjon, eller kjør fra 1 Hz til 1 kHz. Tastatur: mellomrom, Enter, K og N.
- **Del program** — «Kopier lenke» legger hele koden i lenken.
- **Seks forklaringsfaner** — bussen, klokke og mikrosteg, instruksjonssettet, minus med pluss, og oppgaver å prøve selv.

### Instruksjonssettet

Én byte per instruksjon: 4 bit opkode + 4 bit argument.

| Instruksjon | Opkode | Hva den gjør |
|---|---|---|
| `NOP` | 0000 | Ingenting |
| `LDA n` | 0001 | A = minne[n] |
| `ADD n` | 0010 | A = A + minne[n], setter C og Z |
| `SUB n` | 0011 | A = A − minne[n], setter C og Z |
| `STA n` | 0100 | minne[n] = A |
| `LDI n` | 0101 | A = n (0–15) |
| `JMP n` | 0110 | Hopp til n |
| `JC n` | 0111 | Hopp hvis C = 1 |
| `JZ n` | 1000 | Hopp hvis Z = 1 |
| `OUT` | 1110 | Vis A på skjermen |
| `HLT` | 1111 | Stopp klokka |

## Teknologi

Ingen avhengigheter og ingen byggesteg. Hvert kapittel er én HTML-fil. `felles.css` og `felles.js` har stilen, kapittellista, navigasjonen og tegnefunksjonene for gater. `cpu.js` har prosessoren, mikrostegene og assembleren fra kapittel 7, slik at de kan testes uten nettleser.

Byggesteinene:
- **HTML** — Struktur og innhold
- **CSS** — Dark theme med CSS custom properties, neon glow-effekter
- **JavaScript** — Kretslogikk, SVG-generering, animasjonssystem
- **SVG** — Programmatisk tegnet kretsdiagram med gater og ledninger

Ingen build-verktøy, ingen npm, ingen rammeverk. Bare åpne `index.html` i en nettleser.

## Kjøre appen

```
# Åpne direkte i nettleser
open index.html

# Eller bruk en enkel HTTP-server
python3 -m http.server 8000
# Gå til http://localhost:8000
```

## Tester

```
node --test
```

Testene i `test/` sjekker ALU-en, mikrostegene, hoppene, assembleren og at alle eksempelprogrammene gir riktig utdata.

## Kretsarkitektur (kapittel 5)

### Full Adder (1 bit)
Hver Full Adder har 3 innganger og 2 utganger:

```
Innganger: A, B, Cin (carry inn)
Gater:
  XOR1: P = A ⊕ B        (delvis sum / propagate)
  AND1: G = A · B         (direkte carry / generate)
  XOR2: S = P ⊕ Cin       (endelig sum)
  AND2: H = P · Cin        (propagert carry)
  OR:   Cout = G + H       (total carry ut)
Utganger: S (sum-bit), Cout (carry ut)
```

### 4-bit Ripple-Carry Adder

Fire Full Adders i kjede der carry «bølger» fra FA0 til FA3:

```
  A3,B3      A2,B2      A1,B1      A0,B0
    │          │          │          │
┌───┴───┐  ┌───┴───┐  ┌───┴───┐  ┌───┴───┐
│  FA3  │←─│  FA2  │←─│  FA1  │←─│  FA0  │←─ Cin=0
└───┬───┘  └───┬───┘  └───┬───┘  └───┬───┘
  S4,S3      S2          S1          S0
```

- **FA0** beregnes først (Cin = 0)
- Carry fra FA0 → FA1 → FA2 → FA3
- Resultat: 5 bits (S4 S3 S2 S1 S0), verdi 0–30

## Filstruktur

```
Bitsnbytes/
├── index.html        # Kartet over kapitlene
├── strom.html        # 1 Strøm og brytere
├── transistor.html   # 2 Transistoren
├── gater.html        # 3 Logiske gater
├── binar.html        # 4 Binære tall
├── adderen.html      # 5 Adderen
├── minne.html        # 6 Hukommelse
├── datamaskin.html   # 7 Datamaskinen
├── data.html         # 8 Tekst, bilder og lyd
├── felles.css        # Felles stil
├── felles.js         # Kapittelliste, navigasjon, faner, gate-tegning
├── cpu.js            # Prosessor, mikrosteg, assembler og eksempelprogrammer
├── test/cpu.test.js  # node --test
└── README.md
```

## Nettleserstøtte

Fungerer i alle moderne nettlesere med SVG-støtte:
- Chrome / Edge
- Firefox
- Safari

## Lisens

MIT
