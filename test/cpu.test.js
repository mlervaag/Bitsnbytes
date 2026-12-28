// Kjør med: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const BB = require('../cpu.js');

function runProgram(id, cycles) {
  const p = BB.PROGRAMS.find(x => x.id === id);
  const asm = BB.assemble(p.src);
  assert.deepEqual(asm.errors, [], `${id}: ${JSON.stringify(asm.errors)}`);
  const cpu = BB.createCPU(asm.mem);
  BB.run(cpu, cycles || 5000);
  return cpu;
}

test('alu legger sammen og trekker fra med toerkomplement', () => {
  assert.deepEqual(BB.alu(7, 5, false), { a: 7, b: 5, cin: 0, result: 12, carry: 0, zero: 0 });
  const s = BB.alu(7, 5, true);
  assert.equal(s.result, 2); assert.equal(s.carry, 1);
  const z = BB.alu(5, 5, true);
  assert.equal(z.result, 0); assert.equal(z.zero, 1);
  const o = BB.alu(200, 100, false);
  assert.equal(o.result, 44); assert.equal(o.carry, 1);
  const neg = BB.alu(3, 5, true);
  assert.equal(neg.result, 254); assert.equal(neg.carry, 0);
});

test('henting tar to mikrosteg og ADD tre til', () => {
  const asm = BB.assemble('ADD 2\nHLT\nDB 9');
  const cpu = BB.createCPU(asm.mem);
  cpu.a = 1;
  const ev = BB.stepInstruction(cpu);
  assert.deepEqual(ev.map(e => e.signals), [['CO', 'MI'], ['RO', 'II', 'CE'], ['IO', 'MI'], ['RO', 'BI'], ['EO', 'AI', 'FI']]);
  assert.equal(cpu.a, 10);
  assert.equal(cpu.pc, 1);
  assert.equal(ev[0].writer, 'pc');
  assert.deepEqual(ev[4].readers, ['a', 'flags']);
});

test('JC og JZ hopper bare når flagget er satt', () => {
  const asm = BB.assemble('JZ 3\nLDI 7\nHLT\nLDI 9\nHLT');
  const cpu = BB.createCPU(asm.mem);
  BB.run(cpu);
  assert.equal(cpu.a, 7);
  const cpu2 = BB.createCPU(asm.mem);
  cpu2.flags.z = 1;
  BB.run(cpu2);
  assert.equal(cpu2.a, 9);
});

test('STA skriver til minnet', () => {
  const asm = BB.assemble('LDI 12\nSTA 15\nHLT');
  const cpu = BB.run(BB.createCPU(asm.mem));
  assert.equal(cpu.mem[15], 12);
});

test('assembleren melder feil på norsk med linjenummer', () => {
  const r = BB.assemble('LDA\nFOO 3\nJMP ingensteds\nLDI 16\nOUT 3');
  assert.deepEqual(r.errors.map(e => e.line), [1, 2, 3, 4, 5]);
  const big = BB.assemble(Array(17).fill('NOP').join('\n'));
  assert.match(big.errors[0].msg, /16/);
});

test('assembleren forstår merkelapper, hex og binær', () => {
  const r = BB.assemble('start: LDI 0x3\n  JMP start\nx: DB 0b1010');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(Array.from(r.mem.slice(0, 3)), [0x53, 0x60, 10]);
  assert.equal(BB.disassemble(0x53), 'LDI 3');
  assert.equal(BB.disassemble(0xE0), 'OUT');
});

test('eksempel: tell med 3', () => {
  const cpu = runProgram('tell');
  assert.ok(cpu.halted);
  const want = []; for (let n = 0; n <= 255; n += 3) want.push(n);
  assert.deepEqual(cpu.outputs, want);
});

test('eksempel: nedtelling', () => {
  const cpu = runProgram('ned');
  assert.ok(cpu.halted);
  assert.deepEqual(cpu.outputs, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
});

test('eksempel: 3 × 5', () => {
  const cpu = runProgram('gange');
  assert.ok(cpu.halted);
  assert.deepEqual(cpu.outputs, [15]);
});

test('eksempel: fibonacci', () => {
  const cpu = runProgram('fib', 600);
  assert.ok(!cpu.halted);
  assert.deepEqual(cpu.outputs.slice(0, 13), [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144]);
  // 144 + 233 = 377 får ikke plass i 8 bits, så den starter på nytt
  assert.equal(cpu.outputs[13], 0);
});

test('alle eksempler får plass i 16 bytes', () => {
  for (const p of BB.PROGRAMS) assert.deepEqual(BB.assemble(p.src).errors, [], p.id);
});
