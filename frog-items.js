// ============================================================
// Items database (40 collectable items) + Frog SVG rendering
// ============================================================

const ITEMS = {
  // ===== COR (8) =====
  'cor-folha':     { slot: 'cor', name: 'Verde Folha',     rarity: 'comum',     fill: '#4ade80', isDefault: true },
  'cor-mata':      { slot: 'cor', name: 'Verde Mata',      rarity: 'comum',     fill: '#15803d' },
  'cor-terra':     { slot: 'cor', name: 'Marrom Terra',    rarity: 'comum',     fill: '#a16207' },
  'cor-veneno':    { slot: 'cor', name: 'Vermelho Veneno', rarity: 'raro',      fill: '#dc2626' },
  'cor-glass':     { slot: 'cor', name: 'Azul de Vidro',   rarity: 'raro',      fill: '#67e8f9' },
  'cor-mistico':   { slot: 'cor', name: 'Roxo Místico',    rarity: 'raro',      fill: '#a855f7' },
  'cor-dourado':   { slot: 'cor', name: 'Dourado',         rarity: 'lendario',  fill: 'gradient:gold' },
  'cor-arcoiris':  { slot: 'cor', name: 'Arco-íris',       rarity: 'lendario',  fill: 'gradient:rainbow' },
  // ===== TEXTURA (6) =====
  'tex-lisa':      { slot: 'textura', name: 'Lisa',          rarity: 'comum',     pattern: null, isDefault: true },
  'tex-pintas':    { slot: 'textura', name: 'Pintinhas',     rarity: 'comum',     pattern: 'dots' },
  'tex-listras':   { slot: 'textura', name: 'Listras',       rarity: 'comum',     pattern: 'stripes' },
  'tex-escamas':   { slot: 'textura', name: 'Escamas',       rarity: 'raro',      pattern: 'scales' },
  'tex-biolum':    { slot: 'textura', name: 'Bioluminescente', rarity: 'raro',    pattern: 'glow' },
  'tex-mistico':   { slot: 'textura', name: 'Brilho Místico', rarity: 'lendario', pattern: 'sparkle' },
  // ===== CHAPÉU (10) =====
  'cha-nenhum':    { slot: 'chapeu', name: 'Sem chapéu',   rarity: 'comum',     isDefault: true },
  'cha-folha':     { slot: 'chapeu', name: 'Folhinha',     rarity: 'comum' },
  'cha-bone':      { slot: 'chapeu', name: 'Boné',         rarity: 'comum' },
  'cha-cartola':   { slot: 'chapeu', name: 'Cartola',      rarity: 'comum' },
  'cha-sombreiro': { slot: 'chapeu', name: 'Sombreiro',    rarity: 'raro' },
  'cha-viking':    { slot: 'chapeu', name: 'Viking',       rarity: 'raro' },
  'cha-cogumelo':  { slot: 'chapeu', name: 'Cogumelo',     rarity: 'raro' },
  'cha-mago':      { slot: 'chapeu', name: 'Mago',         rarity: 'raro' },
  'cha-coroa':     { slot: 'chapeu', name: 'Coroa Real',   rarity: 'lendario' },
  'cha-pirata':    { slot: 'chapeu', name: 'Pirata',       rarity: 'lendario' },
  // ===== ÓCULOS (8) =====
  'ocu-nenhum':    { slot: 'oculos', name: 'Sem óculos',   rarity: 'comum',     isDefault: true },
  'ocu-classico':  { slot: 'oculos', name: 'Clássico',     rarity: 'comum' },
  'ocu-escuros':   { slot: 'oculos', name: 'Escuros',      rarity: 'comum' },
  'ocu-coracao':   { slot: 'oculos', name: 'Coração',      rarity: 'comum' },
  'ocu-lennon':    { slot: 'oculos', name: 'Lennon',       rarity: 'raro' },
  'ocu-monoculo':  { slot: 'oculos', name: 'Monóculo',     rarity: 'raro' },
  'ocu-steampunk': { slot: 'oculos', name: 'Steampunk',    rarity: 'raro' },
  'ocu-vr':        { slot: 'oculos', name: 'VR',           rarity: 'lendario' },
  // ===== ACESSÓRIO (8) =====
  'ace-nenhum':    { slot: 'acessorio', name: 'Sem acessório', rarity: 'comum', isDefault: true },
  'ace-lingua':    { slot: 'acessorio', name: 'Língua de fora', rarity: 'comum' },
  'ace-bigode':    { slot: 'acessorio', name: 'Bigode',     rarity: 'comum' },
  'ace-gravata':   { slot: 'acessorio', name: 'Gravatinha', rarity: 'comum' },
  'ace-cachimbo':  { slot: 'acessorio', name: 'Cachimbo',   rarity: 'raro' },
  'ace-pirulito':  { slot: 'acessorio', name: 'Pirulito',   rarity: 'raro' },
  'ace-lagrima':   { slot: 'acessorio', name: 'Lágrima',    rarity: 'raro' },
  'ace-master':    { slot: 'acessorio', name: 'Faixa Habit Master', rarity: 'lendario', earned: 'streak21' }
};

const SLOT_INFO = {
  cor:       { label: 'Cor',       icon: '🎨' },
  textura:   { label: 'Textura',   icon: '✨' },
  chapeu:    { label: 'Chapéu',    icon: '🎩' },
  oculos:    { label: 'Óculos',    icon: '👓' },
  acessorio: { label: 'Acessório', icon: '💋' }
};

function getColorFill(corId) {
  const item = ITEMS[corId];
  if (!item) return '#4ade80';
  if (item.fill === 'gradient:gold') return 'url(#gold-gradient)';
  if (item.fill === 'gradient:rainbow') return 'url(#rainbow-gradient)';
  return item.fill;
}

function svgDefs(corId, texId) {
  let defs = '';
  defs += `<linearGradient id="gold-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="50%" stop-color="#eab308"/><stop offset="100%" stop-color="#a16207"/></linearGradient>`;
  defs += `<linearGradient id="rainbow-gradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb7185"/><stop offset="25%" stop-color="#fbbf24"/><stop offset="50%" stop-color="#4ade80"/><stop offset="75%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#a78bfa"/></linearGradient>`;
  const item = ITEMS[texId];
  if (item && item.pattern === 'dots') {
    defs += `<pattern id="tex-dots" x="0" y="0" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="3" fill="rgba(0,0,0,0.18)"/><circle cx="24" cy="20" r="3" fill="rgba(0,0,0,0.18)"/></pattern>`;
  }
  if (item && item.pattern === 'stripes') {
    defs += `<pattern id="tex-stripes" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="6" height="20" fill="rgba(0,0,0,0.16)"/></pattern>`;
  }
  if (item && item.pattern === 'scales') {
    defs += `<pattern id="tex-scales" x="0" y="0" width="20" height="16" patternUnits="userSpaceOnUse"><path d="M 10 0 a 10 10 0 0 1 10 10 M -10 10 a 10 10 0 0 1 10 -10 a 10 10 0 0 1 10 10" fill="none" stroke="rgba(0,0,0,0.22)" stroke-width="1.2"/></pattern>`;
  }
  if (item && item.pattern === 'glow') {
    defs += `<radialGradient id="tex-glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="rgba(94,234,212,0.5)"/><stop offset="100%" stop-color="rgba(94,234,212,0)"/></radialGradient>`;
  }
  if (item && item.pattern === 'sparkle') {
    defs += `<pattern id="tex-sparkle" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2" fill="#fde68a"/><circle cx="30" cy="22" r="1.5" fill="#fcd34d"/><circle cx="18" cy="32" r="1.8" fill="#fef3c7"/></pattern>`;
  }
  return `<defs>${defs}</defs>`;
}

function texOverlay(texId) {
  const item = ITEMS[texId];
  if (!item || !item.pattern) return '';
  if (item.pattern === 'glow') return `<ellipse cx="256" cy="340" rx="180" ry="135" fill="url(#tex-glow)" opacity="0.7"/>`;
  const pid = `tex-${item.pattern}`;
  return `<g style="mix-blend-mode: multiply" opacity="0.85">
    <path d="M 110 290 Q 110 210 256 210 Q 402 210 402 290 L 402 380 Q 402 462 256 462 Q 110 462 110 380 Z" fill="url(#${pid})"/>
    <circle cx="170" cy="178" r="74" fill="url(#${pid})"/>
    <circle cx="342" cy="178" r="74" fill="url(#${pid})"/>
  </g>`;
}

function frogBase(fill) {
  return `<path d="M 110 290 Q 110 210 256 210 Q 402 210 402 290 L 402 380 Q 402 462 256 462 Q 110 462 110 380 Z" fill="${fill}"/>
    <ellipse cx="256" cy="380" rx="100" ry="55" fill="rgba(255,255,255,0.18)"/>
    <circle cx="170" cy="178" r="74" fill="${fill}"/>
    <circle cx="342" cy="178" r="74" fill="${fill}"/>`;
}

function frogEyesAndMouth() {
  return `<circle cx="170" cy="178" r="52" fill="#ffffff"/>
    <circle cx="342" cy="178" r="52" fill="#ffffff"/>
    <circle cx="172" cy="186" r="24" fill="#0a0a0a"/>
    <circle cx="344" cy="186" r="24" fill="#0a0a0a"/>
    <circle class="frog-eye-shine" cx="181" cy="176" r="10" fill="#ffffff"/>
    <circle class="frog-eye-shine" cx="353" cy="176" r="10" fill="#ffffff"/>
    <path d="M 178 340 Q 256 408 334 340" stroke="#0a0a0a" stroke-width="14" fill="none" stroke-linecap="round"/>
    <ellipse cx="128" cy="346" rx="20" ry="13" fill="#fb7185" opacity="0.45"/>
    <ellipse cx="384" cy="346" rx="20" ry="13" fill="#fb7185" opacity="0.45"/>`;
}

function renderChapeu(id) {
  switch (id) {
    case 'cha-folha': return `<g><ellipse cx="256" cy="105" rx="78" ry="22" fill="#15803d"/><path d="M 178 100 Q 256 30 334 100 Q 320 75 256 65 Q 192 75 178 100 Z" fill="#22c55e" stroke="#14532d" stroke-width="2"/><line x1="256" y1="65" x2="256" y2="105" stroke="#14532d" stroke-width="2"/></g>`;
    case 'cha-bone': return `<g><path d="M 165 105 Q 165 50 256 50 Q 347 50 347 105 Z" fill="#1e40af"/><ellipse cx="256" cy="106" rx="100" ry="10" fill="#1e3a8a"/><rect x="180" y="106" width="155" height="14" rx="4" fill="#1e40af"/><text x="256" y="84" text-anchor="middle" font-family="Inter" font-weight="700" font-size="38" fill="white">F</text></g>`;
    case 'cha-cartola': return `<g><ellipse cx="256" cy="115" rx="105" ry="14" fill="#0a0a0a"/><rect x="190" y="20" width="132" height="100" fill="#0a0a0a"/><rect x="190" y="80" width="132" height="14" fill="#dc2626"/><rect x="190" y="20" width="132" height="6" fill="#1a1a1a"/></g>`;
    case 'cha-sombreiro': return `<g><ellipse cx="256" cy="100" rx="160" ry="22" fill="#92400e"/><ellipse cx="256" cy="92" rx="60" ry="40" fill="#a16207"/><ellipse cx="256" cy="65" rx="50" ry="30" fill="#a16207"/><ellipse cx="256" cy="100" rx="60" ry="6" fill="rgba(0,0,0,0.18)"/></g>`;
    case 'cha-viking': return `<g><path d="M 175 110 Q 175 55 256 50 Q 337 55 337 110 Z" fill="#525252"/><ellipse cx="256" cy="110" rx="84" ry="10" fill="#404040"/><path d="M 165 90 Q 130 50 110 60 Q 130 78 168 105 Z" fill="#fef3c7" stroke="#92400e" stroke-width="2"/><path d="M 347 90 Q 382 50 402 60 Q 382 78 344 105 Z" fill="#fef3c7" stroke="#92400e" stroke-width="2"/><circle cx="256" cy="68" r="8" fill="#fbbf24"/></g>`;
    case 'cha-cogumelo': return `<g><path d="M 145 102 Q 145 32 256 32 Q 367 32 367 102 Z" fill="#dc2626"/><circle cx="200" cy="68" r="11" fill="#fef9c3"/><circle cx="256" cy="55" r="13" fill="#fef9c3"/><circle cx="312" cy="68" r="11" fill="#fef9c3"/><circle cx="225" cy="92" r="9" fill="#fef9c3"/><circle cx="288" cy="92" r="9" fill="#fef9c3"/><ellipse cx="256" cy="105" rx="115" ry="10" fill="#fef3c7"/></g>`;
    case 'cha-mago': return `<g><path d="M 200 110 L 256 0 L 312 110 Z" fill="#1e1b4b"/><ellipse cx="256" cy="110" rx="65" ry="9" fill="#312e81"/><text x="240" y="78" font-family="serif" font-size="22" fill="#fbbf24">★</text><text x="262" y="65" font-family="serif" font-size="14" fill="#fde68a">✦</text></g>`;
    case 'cha-coroa': return `<g><path d="M 178 110 L 178 60 L 210 90 L 230 50 L 256 85 L 282 50 L 302 90 L 334 60 L 334 110 Z" fill="url(#gold-gradient)" stroke="#a16207" stroke-width="2"/><circle cx="230" cy="78" r="5" fill="#dc2626"/><circle cx="256" cy="98" r="5" fill="#3b82f6"/><circle cx="282" cy="78" r="5" fill="#10b981"/><rect x="178" y="100" width="156" height="8" fill="#a16207"/></g>`;
    case 'cha-pirata': return `<g><path d="M 145 100 Q 145 70 175 65 Q 256 30 337 65 Q 367 70 367 100 Z" fill="#0a0a0a"/><ellipse cx="256" cy="100" rx="115" ry="9" fill="#171717"/><g transform="translate(220,40)"><circle cx="36" cy="22" r="20" fill="#fafafa"/><ellipse cx="29" cy="20" rx="3.5" ry="5" fill="#0a0a0a"/><ellipse cx="43" cy="20" rx="3.5" ry="5" fill="#0a0a0a"/><path d="M 28 36 L 36 30 L 44 36" stroke="#0a0a0a" stroke-width="2" fill="none"/><line x1="20" y1="50" x2="52" y2="50" stroke="#fafafa" stroke-width="3"/></g></g>`;
  }
  return '';
}

function renderOculos(id) {
  switch (id) {
    case 'ocu-classico': return `<g><circle cx="170" cy="178" r="50" fill="none" stroke="#0a0a0a" stroke-width="6"/><circle cx="342" cy="178" r="50" fill="none" stroke="#0a0a0a" stroke-width="6"/><line x1="220" y1="178" x2="292" y2="178" stroke="#0a0a0a" stroke-width="6"/></g>`;
    case 'ocu-escuros': return `<g><ellipse cx="170" cy="180" rx="56" ry="42" fill="#0a0a0a"/><ellipse cx="342" cy="180" rx="56" ry="42" fill="#0a0a0a"/><ellipse cx="155" cy="170" rx="14" ry="8" fill="rgba(255,255,255,0.18)"/><ellipse cx="327" cy="170" rx="14" ry="8" fill="rgba(255,255,255,0.18)"/><line x1="226" y1="178" x2="286" y2="178" stroke="#0a0a0a" stroke-width="8"/></g>`;
    case 'ocu-coracao': return `<g><path d="M 170 158 C 130 130 110 175 170 215 C 230 175 210 130 170 158 Z" fill="rgba(248,113,113,0.55)" stroke="#dc2626" stroke-width="4"/><path d="M 342 158 C 302 130 282 175 342 215 C 402 175 382 130 342 158 Z" fill="rgba(248,113,113,0.55)" stroke="#dc2626" stroke-width="4"/><line x1="222" y1="178" x2="290" y2="178" stroke="#dc2626" stroke-width="5"/></g>`;
    case 'ocu-lennon': return `<g><circle cx="170" cy="178" r="38" fill="rgba(180,232,255,0.25)" stroke="#0a0a0a" stroke-width="4"/><circle cx="342" cy="178" r="38" fill="rgba(180,232,255,0.25)" stroke="#0a0a0a" stroke-width="4"/><line x1="208" y1="178" x2="304" y2="178" stroke="#0a0a0a" stroke-width="4"/></g>`;
    case 'ocu-monoculo': return `<g><circle cx="342" cy="178" r="55" fill="rgba(255,255,255,0.18)" stroke="#0a0a0a" stroke-width="5"/><line x1="395" y1="200" x2="430" y2="290" stroke="#0a0a0a" stroke-width="3"/></g>`;
    case 'ocu-steampunk': return `<g><circle cx="170" cy="180" r="55" fill="#a16207" stroke="#422006" stroke-width="6"/><circle cx="170" cy="180" r="38" fill="rgba(94,234,212,0.4)" stroke="#422006" stroke-width="2"/><circle cx="342" cy="180" r="55" fill="#a16207" stroke="#422006" stroke-width="6"/><circle cx="342" cy="180" r="38" fill="rgba(94,234,212,0.4)" stroke="#422006" stroke-width="2"/><rect x="220" y="172" width="72" height="14" fill="#422006"/><circle cx="226" cy="155" r="6" fill="#fbbf24"/><circle cx="290" cy="210" r="5" fill="#fbbf24"/></g>`;
    case 'ocu-vr': return `<g><rect x="100" y="138" width="312" height="92" rx="16" fill="#1e293b" stroke="#0a0a0a" stroke-width="3"/><rect x="118" y="156" width="120" height="56" rx="10" fill="rgba(94,234,212,0.65)"/><rect x="274" y="156" width="120" height="56" rx="10" fill="rgba(168,85,247,0.65)"/><circle cx="178" cy="184" r="10" fill="white"/><circle cx="334" cy="184" r="10" fill="white"/></g>`;
  }
  return '';
}

function renderAcessorio(id) {
  switch (id) {
    case 'ace-lingua': return `<g><path d="M 240 360 Q 256 432 282 415 Q 296 405 282 380 Q 270 360 240 360 Z" fill="#fb7185"/><line x1="262" y1="382" x2="270" y2="408" stroke="#dc2626" stroke-width="2"/></g>`;
    case 'ace-bigode': return `<g><path d="M 178 320 Q 220 308 256 322 Q 292 308 334 320 Q 310 340 256 332 Q 202 340 178 320 Z" fill="#0a0a0a"/></g>`;
    case 'ace-gravata': return `<g transform="translate(256,395)"><path d="M -28 -10 L -8 0 L -28 10 Z" fill="#dc2626"/><path d="M 28 -10 L 8 0 L 28 10 Z" fill="#dc2626"/><circle cx="0" cy="0" r="7" fill="#7f1d1d"/></g>`;
    case 'ace-cachimbo': return `<g><rect x="316" y="350" width="42" height="6" rx="2" fill="#422006"/><ellipse cx="372" cy="356" rx="14" ry="11" fill="#422006"/><ellipse cx="372" cy="350" rx="9" ry="3" fill="#a16207"/><path d="M 372 342 Q 380 332 374 322 Q 378 314 370 306" stroke="rgba(255,255,255,0.5)" stroke-width="3" fill="none"/></g>`;
    case 'ace-pirulito': return `<g><line x1="335" y1="352" x2="345" y2="430" stroke="#fafafa" stroke-width="4"/><circle cx="335" cy="352" r="22" fill="#ec4899"/><path d="M 335 352 Q 345 342 348 350" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M 326 360 Q 320 364 322 372" stroke="white" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
    case 'ace-lagrima': return `<g><path d="M 145 215 Q 130 240 142 255 Q 158 256 158 235 Z" fill="rgba(94,234,212,0.85)" stroke="#0e7490" stroke-width="2"/><ellipse cx="148" cy="225" rx="3" ry="6" fill="rgba(255,255,255,0.7)"/></g>`;
    case 'ace-master': return `<g><path d="M 110 400 Q 256 440 402 400 L 402 432 Q 256 470 110 432 Z" fill="url(#gold-gradient)" stroke="#a16207" stroke-width="2"/><text x="256" y="425" text-anchor="middle" font-family="Inter" font-weight="700" font-size="20" fill="#422006">MASTER</text></g>`;
  }
  return '';
}

function renderFrog(equippedOverride, opts) {
  opts = opts || {};
  const eq = equippedOverride || (window.state && state.equipped) || { cor:'cor-folha', textura:'tex-lisa', chapeu:'cha-nenhum', oculos:'ocu-nenhum', acessorio:'ace-nenhum' };
  const corId = eq.cor || 'cor-folha';
  const texId = eq.textura || 'tex-lisa';
  const fill = getColorFill(corId);
  const animClass = opts.animated === false ? '' : 'avatar-frog';
  return `<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    ${svgDefs(corId, texId)}
    <g class="${animClass}">
      ${opts.background !== false ? `<rect width="512" height="512" rx="80" fill="#14321f"/>` : ''}
      ${frogBase(fill)}
      ${texOverlay(texId)}
      ${frogEyesAndMouth()}
      ${eq.acessorio && eq.acessorio !== 'ace-nenhum' ? renderAcessorio(eq.acessorio) : ''}
      ${eq.oculos && eq.oculos !== 'ocu-nenhum' ? renderOculos(eq.oculos) : ''}
      ${eq.chapeu && eq.chapeu !== 'cha-nenhum' ? renderChapeu(eq.chapeu) : ''}
    </g>
  </svg>`;
}

function renderItemPreview(itemId) {
  const item = ITEMS[itemId];
  if (!item) return '';
  const eq = { cor: 'cor-folha', textura: 'tex-lisa', chapeu: 'cha-nenhum', oculos: 'ocu-nenhum', acessorio: 'ace-nenhum' };
  eq[item.slot] = itemId;
  return renderFrog(eq, { animated: false, background: true });
}
