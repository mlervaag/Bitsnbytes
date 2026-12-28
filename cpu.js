// ══════════════════════════════════════════
//  BITS & BYTES — 8-bit datamaskin
//  Prosessor, mikrosteg og assembler.
//  Ingen avhengigheter. Brukes av datamaskin.html og av testene i test/.
// ══════════════════════════════════════════
(function (root) {
  'use strict';

  // ── Instruksjonssettet ──
  // Hver instruksjon er én byte: øverste 4 bits er opkoden, nederste 4 bits er argumentet.
  const OPS = {
    NOP: 0x0, LDA: 0x1, ADD: 0x2, SUB: 0x3, STA: 0x4, LDI: 0x5,
    JMP: 0x6, JC: 0x7, JZ: 0x8, OUT: 0xE, HLT: 0xF,
  };
  const NAMES = {};
  for (const [k, v] of Object.entries(OPS)) NAMES[v] = k;
  const NO_ARG = new Set(['NOP', 'OUT', 'HLT']);

  const INFO = {
    NOP: 'Gjør ingenting.',
    LDA: 'Hent tallet på adresse n inn i A.',
    ADD: 'Legg tallet på adresse n til A.',
    SUB: 'Trekk tallet på adresse n fra A.',
    STA: 'Lagre A på adresse n.',
    LDI: 'Legg tallet n (0–15) rett inn i A.',
    JMP: 'Hopp til adresse n.',
    JC: 'Hopp til n hvis forrige regnestykke ga mente (C).',
    JZ: 'Hopp til n hvis forrige regnestykke ga null (Z).',
    OUT: 'Vis A på skjermen.',
    HLT: 'Stopp klokka.',
  };

  // ── Kontrollsignaler ──
  // Utganger (skriver til bussen): CO RO IO AO EO
  // Innganger (leser fra bussen):  MI II AI BI RI OI J
  // Andre: CE (tell opp PC), SU (trekk fra), FI (lagre flagg), HLT
  const SIGNALS = {
    HLT: 'Stopp klokka',
    MI: 'Minneadresse inn (MAR leser bussen)',
    RI: 'RAM inn (lagre bussen i minnet)',
    RO: 'RAM ut (minnet skriver til bussen)',
    IO: 'Instruksjon ut (argumentet skriver til bussen)',
    II: 'Instruksjon inn (IR leser bussen)',
    AI: 'A inn (A leser bussen)',
    AO: 'A ut (A skriver til bussen)',
    EO: 'Sum ut (ALU skriver til bussen)',
    SU: 'Trekk fra (ALU regner A − B)',
    BI: 'B inn (B leser bussen)',
    OI: 'Skjerm inn (skjermen leser bussen)',
    CE: 'Tell opp (PC + 1)',
    CO: 'Teller ut (PC skriver til bussen)',
    J: 'Hopp (PC leser bussen)',
    FI: 'Flagg inn (lagre C og Z)',
  };
  const SIGNAL_ORDER = ['HLT', 'MI', 'RI', 'RO', 'IO', 'II', 'AI', 'AO', 'EO', 'SU', 'BI', 'OI', 'CE', 'CO', 'J', 'FI'];

  const FETCH = [['CO', 'MI'], ['RO', 'II', 'CE']];

  // Mikrostegene etter henting (T2, T3, T4) for hver instruksjon.
  function execSteps(name, flags) {
    switch (name) {
      case 'LDA': return [['IO', 'MI'], ['RO', 'AI']];
      case 'ADD': return [['IO', 'MI'], ['RO', 'BI'], ['EO', 'AI', 'FI']];
      case 'SUB': return [['IO', 'MI'], ['RO', 'BI'], ['EO', 'AI', 'SU', 'FI']];
      case 'STA': return [['IO', 'MI'], ['AO', 'RI']];
      case 'LDI': return [['IO', 'AI']];
      case 'JMP': return [['IO', 'J']];
      case 'JC': return flags.c ? [['IO', 'J']] : [];
      case 'JZ': return flags.z ? [['IO', 'J']] : [];
      case 'OUT': return [['AO', 'OI']];
      case 'HLT': return [['HLT']];
      default: return [];
    }
  }

  function decode(byte) {
    const op = (byte >> 4) & 15;
    const name = NAMES[op] || null;
    return { op, arg: byte & 15, name };
  }

  function alu(a, b, sub) {
    const bb = sub ? (~b & 255) : b;
    const cin = sub ? 1 : 0;
    const raw = a + bb + cin;
    const result = raw & 255;
    return { a, b: bb, cin, result, carry: raw > 255 ? 1 : 0, zero: result === 0 ? 1 : 0 };
  }

  function createCPU(memory) {
    const mem = new Uint8Array(16);
    if (memory) for (let i = 0; i < 16; i++) mem[i] = (memory[i] || 0) & 255;
    return {
      mem, pc: 0, mar: 0, ir: 0, a: 0, b: 0, out: null, outputs: [],
      flags: { c: 0, z: 0 }, t: 0, halted: false, cycles: 0, instructions: 0,
    };
  }

  function stepsFor(cpu) {
    const d = decode(cpu.ir);
    return FETCH.concat(execSteps(d.name, cpu.flags));
  }

  function hex(n) { return n.toString(16).toUpperCase(); }

  function describe(cpu, sig, bus, aluRes) {
    const s = new Set(sig);
    const d = decode(cpu.ir);
    if (s.has('CO') && s.has('MI')) return `<strong>Hent</strong>: programtelleren (PC=${bus}) sendes til minneadresseregisteret.`;
    if (s.has('RO') && s.has('II')) return `<strong>Hent</strong>: minnet gir instruksjonen på adresse ${cpu.mar} til instruksjonsregisteret, og PC telles opp.`;
    if (s.has('IO') && s.has('MI')) return `<strong>${d.name}</strong>: argumentet (${bus}) blir adressen vi skal lese eller skrive.`;
    if (s.has('RO') && s.has('AI')) return `<strong>LDA</strong>: tallet ${bus} hentes fra adresse ${cpu.mar} inn i A.`;
    if (s.has('RO') && s.has('BI')) return `<strong>${d.name}</strong>: tallet ${bus} hentes fra adresse ${cpu.mar} inn i B.`;
    if (s.has('EO')) {
      const op = s.has('SU') ? '−' : '+';
      return `<strong>${d.name}</strong>: ALU-en regner ${cpu.a} ${op} ${cpu.b} = ${aluRes.result}${aluRes.carry ? ' med mente (C=1)' : ''}${aluRes.zero ? ', og svaret er null (Z=1)' : ''}. Svaret går inn i A.`;
    }
    if (s.has('AO') && s.has('RI')) return `<strong>STA</strong>: A (${bus}) lagres på adresse ${cpu.mar}.`;
    if (s.has('IO') && s.has('AI')) return `<strong>LDI</strong>: tallet ${bus} legges rett inn i A.`;
    if (s.has('IO') && s.has('J')) return `<strong>${d.name}</strong>: hopper til adresse ${bus}.`;
    if (s.has('AO') && s.has('OI')) return `<strong>OUT</strong>: A (${bus}) vises på skjermen.`;
    if (s.has('HLT')) return '<strong>HLT</strong>: klokka stopper. Programmet er ferdig.';
    return '';
  }

  // Ett mikrosteg (én klokkepuls). Returnerer hva som skjedde, så skjermen kan tegne det.
  function step(cpu) {
    if (cpu.halted) return null;
    const steps = stepsFor(cpu);
    const t = cpu.t;
    const sig = steps[t];
    const s = new Set(sig);
    const aluRes = alu(cpu.a, cpu.b, s.has('SU'));

    // 1. Hvem skriver til bussen?
    let bus = null, writer = null;
    if (s.has('CO')) { bus = cpu.pc; writer = 'pc'; }
    if (s.has('RO')) { bus = cpu.mem[cpu.mar]; writer = 'ram'; }
    if (s.has('IO')) { bus = cpu.ir & 15; writer = 'ir'; }
    if (s.has('AO')) { bus = cpu.a; writer = 'a'; }
    if (s.has('EO')) { bus = aluRes.result; writer = 'alu'; }

    // 2. Hvem leser fra bussen?
    const readers = [];
    const prevMar = cpu.mar;
    if (s.has('MI')) { cpu.mar = bus & 15; readers.push('mar'); }
    if (s.has('II')) { cpu.ir = bus; readers.push('ir'); }
    if (s.has('AI')) { cpu.a = bus; readers.push('a'); }
    if (s.has('BI')) { cpu.b = bus; readers.push('b'); }
    if (s.has('RI')) { cpu.mem[prevMar] = bus; readers.push('ram'); }
    if (s.has('OI')) { cpu.out = bus; cpu.outputs.push(bus); readers.push('out'); }
    if (s.has('J')) { cpu.pc = bus & 15; readers.push('pc'); }
    if (s.has('CE')) cpu.pc = (cpu.pc + 1) & 15;
    if (s.has('FI')) { cpu.flags = { c: aluRes.carry, z: aluRes.zero }; readers.push('flags'); }
    if (s.has('HLT')) cpu.halted = true;

    const desc = describe(Object.assign({}, cpu, { mar: s.has('RI') ? prevMar : cpu.mar, a: s.has('EO') ? aluRes.a : cpu.a }), sig, bus, aluRes);

    cpu.cycles++;
    const instrDone = t + 1 >= stepsFor(cpu).length || cpu.halted;
    cpu.t = instrDone ? 0 : t + 1;
    if (instrDone) cpu.instructions++;

    return { t, signals: sig, bus, writer, readers, alu: aluRes, desc, instrDone, address: s.has('RI') ? prevMar : cpu.mar };
  }

  // Kjør til gjeldende instruksjon er ferdig.
  function stepInstruction(cpu) {
    const events = [];
    let ev;
    do { ev = step(cpu); if (ev) events.push(ev); } while (ev && !ev.instrDone);
    return events;
  }

  function run(cpu, maxCycles) {
    const limit = maxCycles || 10000;
    let n = 0;
    while (!cpu.halted && n < limit) { step(cpu); n++; }
    return cpu;
  }

  // ══════════════════════════════════════════
  //  ASSEMBLER
  // ══════════════════════════════════════════
  function parseNumber(tok) {
    if (/^-?\d+$/.test(tok)) return parseInt(tok, 10);
    if (/^0x[0-9a-f]+$/i.test(tok)) return parseInt(tok.slice(2), 16);
    if (/^0b[01]+$/i.test(tok)) return parseInt(tok.slice(2), 2);
    return null;
  }

  function assemble(src) {
    const lines = src.split('\n');
    const items = [];
    const labels = {};
    const errors = [];

    lines.forEach((raw, idx) => {
      const lineNo = idx + 1;
      let line = raw.replace(/[;#].*$/, '').trim();
      if (!line) return;
      const m = line.match(/^([A-Za-zÆØÅæøå_][\wÆØÅæøå]*)\s*:\s*(.*)$/);
      if (m) {
        const key = m[1].toLowerCase();
        if (key in labels) errors.push({ line: lineNo, msg: `Merkelappen «${m[1]}» er brukt to ganger.` });
        labels[key] = items.length;
        line = m[2].trim();
        if (!line) return;
      }
      const parts = line.split(/[\s,]+/).filter(Boolean);
      const mn = parts[0].toUpperCase();
      if (mn !== 'DB' && !(mn in OPS)) {
        errors.push({ line: lineNo, msg: `Ukjent instruksjon «${parts[0]}».` });
        return;
      }
      if (parts.length > 2) {
        errors.push({ line: lineNo, msg: `For mange argumenter til ${mn}.` });
        return;
      }
      items.push({ mn, arg: parts[1], line: lineNo });
    });

    if (items.length > 16) {
      errors.push({ line: items[16].line, msg: `Programmet bruker ${items.length} bytes, men minnet har bare 16.` });
    }

    const mem = new Uint8Array(16);
    const lineOf = new Array(16).fill(null);
    items.slice(0, 16).forEach((it, addr) => {
      lineOf[addr] = it.line;
      let val = 0;
      if (it.mn === 'DB' || !NO_ARG.has(it.mn)) {
        if (it.arg === undefined) {
          errors.push({ line: it.line, msg: `${it.mn} trenger et argument.` });
          return;
        }
        const num = parseNumber(it.arg);
        if (num !== null) val = num;
        else if (it.arg.toLowerCase() in labels) val = labels[it.arg.toLowerCase()];
        else { errors.push({ line: it.line, msg: `Finner ikke merkelappen «${it.arg}».` }); return; }
      } else if (it.arg !== undefined) {
        errors.push({ line: it.line, msg: `${it.mn} tar ikke argument.` });
        return;
      }
      if (it.mn === 'DB') {
        if (val < 0 || val > 255) { errors.push({ line: it.line, msg: `DB må være mellom 0 og 255 (fikk ${val}).` }); return; }
        mem[addr] = val;
      } else {
        if (val < 0 || val > 15) { errors.push({ line: it.line, msg: `Argumentet til ${it.mn} må være mellom 0 og 15 (fikk ${val}).` }); return; }
        mem[addr] = (OPS[it.mn] << 4) | val;
      }
    });

    const kinds = items.slice(0, 16).map(it => (it.mn === 'DB' ? 'data' : 'code'));
    while (kinds.length < 16) kinds.push('empty');
    errors.sort((x, y) => x.line - y.line);
    return { mem, errors, labels, lineOf, kinds };
  }

  function disassemble(byte) {
    const d = decode(byte);
    if (!d.name) return '???';
    if (NO_ARG.has(d.name)) return d.arg ? `${d.name} (${d.arg})` : d.name;
    return `${d.name} ${d.arg}`;
  }

  // ══════════════════════════════════════════
  //  EKSEMPELPROGRAMMER
  // ══════════════════════════════════════════
  const PROGRAMS = [
    {
      id: 'tell',
      name: 'Tell med 3',
      about: 'Legger 3 til A om og om igjen og viser hvert svar. Når tallet blir større enn 255, gir addisjonen mente, og JC stopper programmet.',
      src: `; Tell med 3 til vi går over 255
start: LDI 0      ; A = 0
loop:  OUT        ; vis A
       ADD tre    ; A = A + 3
       JC slutt   ; mente? da er vi forbi 255
       JMP loop
slutt: HLT

tre:   DB 3`,
    },
    {
      id: 'ned',
      name: 'Nedtelling',
      about: 'Teller ned fra 10 til 0. SUB setter Z-flagget når svaret blir null, og JZ hopper ut av løkka.',
      src: `; Tell ned fra 10
start: LDI 10     ; A = 10
loop:  OUT        ; vis A
       SUB en     ; A = A - 1
       JZ null    ; ble det null?
       JMP loop
null:  OUT        ; vis 0
       HLT

en:    DB 1`,
    },
    {
      id: 'gange',
      name: '3 × 5',
      about: 'Datamaskinen kan ikke gange. Den legger sammen 3 fem ganger og teller ned en teller hver runde. Bruker 15 av de 16 bytene.',
      src: `; Gange med gjentatt addisjon: produkt = x * teller
loop:   LDA prod   ; A = produkt
        ADD x      ; + x
        STA prod   ; lagre
        LDA teller
        SUB en     ; teller - 1
        STA teller
        JZ ferdig  ; teller = 0?
        JMP loop
ferdig: LDA prod
        OUT
        HLT

x:      DB 3
teller: DB 5
prod:   DB 0
en:     DB 1`,
    },
    {
      id: 'fib',
      name: 'Fibonacci',
      about: 'Hvert tall er summen av de to før: 0, 1, 1, 2, 3, 5, 8 … Trikset: etter A = a + b er det forrige tallet (a + b) − a. Etter 144 blir neste sum 377, som ikke får plass i 8 bits, og programmet starter på nytt.',
      src: `; Fibonacci: 0 1 1 2 3 5 8 13 ...
start: LDI 1
       STA x      ; x = neste tall
       LDI 0      ; A = dette tallet
loop:  OUT        ; vis A
       STA y      ; y = dette tallet
       ADD x      ; A = dette + neste
       JC start   ; over 255? begynn på nytt
       STA x      ; neste = summen
       SUB y      ; A = summen - dette = gamle neste
       JMP loop

x:     DB 0
y:     DB 0`,
    },
  ];

  const api = {
    PROGRAMS,
    OPS, NAMES, INFO, SIGNALS, SIGNAL_ORDER, NO_ARG,
    createCPU, step, stepInstruction, run, stepsFor, decode, alu,
    assemble, disassemble, hex,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BB = api;
})(typeof window !== 'undefined' ? window : globalThis);
