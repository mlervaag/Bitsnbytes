# Bits & Bytes — fra logiske gater til en programmerbar datamaskin

En interaktiv webapp som visuelt demonstrerer hvordan to 4-bits tall adderes gjennom logiske gater. Strøm animeres sakte gjennom kretsen fra input til resultat, med lysende ledninger og synlige AND, OR, XOR-gater.

Inspirert av museumseksponater som viser digital logikk på en håndgripelig måte.

## Skjermbilde

Appen har et mørkt neon-tema med fargekodede signaler:
- **Cyan** — A-bits (første tall)
- **Magenta** — B-bits (andre tall)
- **Oransje** — Mente/carry (overføring mellom kolonner)
- **Grønn** — Sum (resultat-bits)

## Funksjoner

### Interaktiv krets
- Velg to tall (0–15) med +/- knapper
- Se signalene flyte gjennom alle 20 logiske gater i sanntid
- Animasjonshastighet justerbar (1x–10x)
- «Spill av»-knapp for å kjøre animasjonen på nytt

### Binær addisjon på papir
- Synkronisert papir-visning som viser kolonne-for-kolonne addisjon
- Kobler den kjente «addisjon på papir»-metoden med kretslogikken
- Viser mente (carry) som bæres mellom kolonner

### Trinnvis forklaring
- Tekstbeskrivelse oppdateres i sanntid under animasjonen
- Forklarer hva hver Full Adder beregner (Ai + Bi + Cin = Sum, Carry)

### 5-bit resultat
- LED-lignende indikatorer viser S4 S3 S2 S1 S0
- Desimaltall-visning av resultatet

### Pedagogisk innhold (5 faner)
1. **Binære tall** — Posisjonsverdier, konvertering desimal↔binær, 4-bit tabell
2. **Logiske gater** — AND, OR, XOR med sannhetstabeller og forklaringer
3. **Full Adder** — Hvordan 5 gater legger sammen 1 bit + carry
4. **Ripple-Carry** — Hvordan 4 Full Adders kobles i serie
5. **I virkeligheten** — Moderne CPUer, transistorer, carry-lookahead

## Kapittel 2: Datamaskinen (`datamaskin.html`)

Adderen fra kapittel 1 blir hjertet i en liten 8-bits datamaskin som du kan programmere selv og se kjøre, én klokkepuls om gangen.

- **Hele maskinen synlig** — PC, MAR, RAM, IR, A, B, ALU, skjerm og en felles 8-bits buss. Delen som skriver til bussen lyser oransje, de som leser lyser grønt.
- **Kontrollenheten** — viser mikrosteget (T0–T4) og hvilke av de 16 kontrollsignalene (`CO MI RO II CE` …) som er på.
- **Inne i ALU-en** — den samme kolonne-for-kolonne-addisjonen som i kapittel 1, men 8 bits. Ved `SUB` vises toerkomplement: B snudd + 1.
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

Fortsatt ingen avhengigheter og ingen byggesteg. Kapittel 1 er én HTML-fil. Kapittel 2 er én HTML-fil pluss `cpu.js`, som holder prosessoren, mikrostegene og assembleren slik at de kan testes uten nettleser:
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

## Kretsarkitektur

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
├── index.html        # Kapittel 1: 4-bits adderen (HTML + CSS + JS + SVG)
├── datamaskin.html   # Kapittel 2: datamaskinen
├── cpu.js            # Prosessor, mikrosteg, assembler og eksempelprogrammer
├── test/cpu.test.js  # node --test
└── README.md         # Denne filen
```

## Nettleserstøtte

Fungerer i alle moderne nettlesere med SVG-støtte:
- Chrome / Edge
- Firefox
- Safari

## Lisens

MIT
