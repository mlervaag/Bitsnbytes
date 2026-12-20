// ══════════════════════════════════════════
//  BITS & BYTES — kapitlene og felles oppførsel
//  Tegner kapittelnavigasjon i <nav id="chapter-nav">, forrige/neste i
//  <div id="chapter-foot">, og kobler opp faner (.tab-btn[data-tab]) og
//  hjelpetekster ([data-tip]).
// ══════════════════════════════════════════
(function (root) {
  'use strict';
  const CHAPTERS = [
    { id: 'strom', file: 'strom.html', title: 'Strøm og brytere', icon: '⚡',
      blurb: 'En lampe, et batteri og to brytere. Koble dem etter hverandre, og du har OG. Ved siden av hverandre, og du har ELLER.' },
    { id: 'transistor', file: 'transistor.html', title: 'Transistoren', icon: '◧',
      blurb: 'En bryter som skrus av og på med strøm i stedet for en finger. Den lille ideen som alle datamaskiner er bygget av.' },
    { id: 'gater', file: 'gater.html', title: 'Logiske gater', icon: '⊃',
      blurb: 'IKKE, OG, ELLER, XOR. Prøv dem, og bygg dem alle sammen av én eneste gate: NAND.' },
    { id: 'binar', file: 'binar.html', title: 'Binære tall', icon: '01',
      blurb: 'Tell med bare 0 og 1. Se hvorfor 8 brytere holder til 256 tall, og hva heksadesimal er godt for.' },
    { id: 'adderen', file: 'adderen.html', title: 'Adderen', icon: '+',
      blurb: '20 gater som legger sammen to tall. Se menten bølge gjennom kretsen, bit for bit.' },
    { id: 'minne', file: 'minne.html', title: 'Hukommelse', icon: '◉',
      blurb: 'To gater som holder på hverandre kan huske én bit. Legg til en klokke, og du har et register.' },
    { id: 'datamaskin', file: 'datamaskin.html', title: 'Datamaskinen', icon: '▣',
      blurb: 'Alt sammen: buss, registre, minne og en kontrollenhet. Skriv et program og se det kjøre, puls for puls.' },
    { id: 'data', file: 'data.html', title: 'Tekst, bilder og lyd', icon: '▦',
      blurb: 'En datamaskin kan bare tall. Se hvordan bokstaver, farger, bilder og lyd blir til bytes.' },
  ];

  function renderNav(currentId) {
    const nav = document.getElementById('chapter-nav');
    if (nav) {
      nav.className = 'chapters';
      nav.setAttribute('aria-label', 'Kapitler');
      const home = `<a href="index.html" class="home${currentId === 'hjem' ? ' here' : ''}" title="Kartet over alle kapitlene"><span class="t">Kart</span></a>`;
      nav.innerHTML = home + CHAPTERS.map((c, i) =>
        `<a href="${c.file}" title="${c.title}"${c.id === currentId ? ' class="here" aria-current="page"' : ''}><span class="n">${i + 1}</span><span class="t">${c.title}</span></a>`
      ).join('');
    }
    const foot = document.getElementById('chapter-foot');
    const idx = CHAPTERS.findIndex(c => c.id === currentId);
    if (foot && idx >= 0) {
      foot.className = 'chapter-foot';
      const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
      const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
      foot.innerHTML =
        (prev ? `<a class="prev" href="${prev.file}"><small>← Kapittel ${idx}</small>${prev.title}</a>` : `<a class="prev" href="index.html"><small>←</small>Kartet</a>`) +
        (next ? `<a class="next" href="${next.file}"><small>Kapittel ${idx + 2} →</small>${next.title}</a>` : `<a class="next" href="index.html"><small>Ferdig! →</small>Tilbake til kartet</a>`);
    }
  }

  function bindTabs() {
    document.querySelectorAll('.tab-btn[data-tab]').forEach(b => b.addEventListener('click', () => {
      const group = b.closest('.explanation') || document;
      group.querySelectorAll('.tab-btn,.tab-content').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      document.getElementById(b.dataset.tab).classList.add('active');
    }));
  }

  function bindTips() {
    let tip = document.getElementById('tooltip');
    if (!tip) { tip = document.createElement('div'); tip.id = 'tooltip'; tip.className = 'tooltip'; document.body.appendChild(tip); }
    document.addEventListener('mousemove', e => {
      const t = e.target.closest && e.target.closest('[data-tip]');
      if (!t) { tip.style.display = 'none'; return; }
      tip.style.display = 'block';
      tip.textContent = t.dataset.tip;
      tip.style.left = Math.min(e.clientX + 12, innerWidth - 250) + 'px';
      tip.style.top = (e.clientY + 14) + 'px';
    });
  }

  // ── SVG-hjelpere ──
  const NS = 'http://www.w3.org/2000/svg';
  function mk(tag, a, p) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v); } if (p) p.appendChild(e); return e; }
  const path = pts => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0]},${q[1]}`).join(' ');

  // Draw a gate body with its left edge at x, centred on y. Returns pin positions.
  function drawGate(g,type,x,y,out,opts){
    const w=(opts&&opts.w)||64,h=(opts&&opts.h)||46,hi=out===1;
    const base=type.replace(/^N(?!OT)/,'').replace('XN','X');
    const inv=['IKKE','NAND','NOR','XNOR'].includes(type);
    const t=y-h/2,b=y+h/2,bw=inv?w-10:w;
    let d;
    if(type==='IKKE'){d=`M${x},${t} L${x+bw},${y} L${x},${b} Z`}
    else if(base==='AND'||type==='OG'||type==='NAND'){d=`M${x},${t} L${x+bw*.5},${t} A${bw*.5},${h/2} 0 0 1 ${x+bw*.5},${b} L${x},${b} Z`}
    else{d=`M${x},${t} Q${x+bw*.55},${t} ${x+bw},${y} Q${x+bw*.55},${b} ${x},${b} Q${x+bw*.28},${y} ${x},${t} Z`}
    if(type==='XOR'||type==='XNOR')mk('path',{d:`M${x-8},${t} Q${x+bw*.28-8},${y} ${x-8},${b}`,fill:'none',stroke:hi?'var(--green)':'var(--mid)','stroke-width':2.2},g);
    mk('path',{class:'gate-body'+(hi?' hi':''),d},g);
    if(inv)mk('circle',{class:'bubble',cx:x+bw+5,cy:y,r:5,stroke:hi?'var(--green)':'var(--mid)'},g);
    if(!(opts&&opts.nolabel))mk('text',{class:'gate-txt',x:x+bw*.42,y:y+4,text:type==='IKKE'?'':type,fill:hi?'var(--green)':'var(--dim)'},g);
    const inX=(type==='OG'||type==='NAND'||type==='IKKE')?x:x+6;
    const pins=type==='IKKE'?[[x,y]]:[[inX,y-h/4],[inX,y+h/4]];
    return{ins:pins,out:[x+w,y]};
  }

  const KEY = 'bitsnbytes-besokt';
  function visited() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function markVisited(id) {
    try { const v = new Set(visited()); v.add(id); localStorage.setItem(KEY, JSON.stringify([...v])); } catch (e) { /* privat modus */ }
  }

  function init(currentId) {
    if (currentId && currentId !== 'hjem') markVisited(currentId);
    renderNav(currentId);
    bindTabs();
    bindTips();
  }

  const api = { CHAPTERS, init, renderNav, visited, mk, path, drawGate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Felles = api;
})(typeof window !== 'undefined' ? window : globalThis);
