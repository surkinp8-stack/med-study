const krebsAtomIds = {
  oxalo: ['Q1', 'Q2', 'Q3', 'Q4', 'o2'],
  acetyl: ['B', 'A', 'coa', 'A.1'],
  citryl: ['Q4', 'Q3', 'Q2', 'B', 'A', 'o2', 'Q1', 'A.1', 'coa'],
  citrate: ['Q4', 'Q3', 'Q2', 'B', 'A', 'o2', 'Q1'],
  aconitate: ['Q4', 'Q3', 'Q2', 'B', 'A', 'Q1'],
  isocitrate: ['Q4', 'Q3', 'Q2', 'B', 'A', 'o2', 'Q1'],
  oxalosuccinate: ['Q4', 'Q3', 'Q2', 'B', 'A', 'o2', 'Q1'],
  ketoglutarate: ['Q4', 'Q3', 'Q2', 'B', 'A', 'o2'],
  succinyl: ['coa4', 'Q3', 'Q2', 'B', 'A', 'o2'],
  succinate: ['Q3', 'Q2', 'B', 'A'],
  fumarate: ['Q3', 'Q2', 'B', 'A'],
  malate: ['Q3', 'Q2', 'B', 'A', 'o7'],
  oxaloEnd: ['Q3', 'Q2', 'B', 'A', 'o7']
};

const krebsMotionDetails = [
  [
    {},
    {partner: 'water', waterId: 'A.2', chips: [['waterLabel', 'H₂O · гидролиз', 'input']]},
    {expand: 'A', chips: [['coa', 'HS–КоА', 'output']]}
  ],
  [
    {},
    {partner: 'water', waterId: 'o2', chips: [['waterLabel', 'H₂O · отщепление', 'output']]},
    {}
  ],
  [
    {expand: 'Q1', chips: [['nad', 'NAD⁺', 'input']]},
    {expand: 'Q1', chips: [['nad', 'NADH', 'output'], ['transfer', 'H⁻', 'transfer']]},
    {carbonDioxide: 'Q1', chips: [['nad', 'NADH', 'output']]}
  ],
  [
    {expand: 'Q4', chips: [['nad4', 'NAD⁺', 'input'], ['coa4', 'HS–КоА', 'reagent']]},
    {carbonDioxide: 'Q4', chips: [['nad4', 'NADH', 'output'], ['transfer4', '2e⁻ через комплекс', 'transfer']]}
  ],
  [
    {chips: [['gdp', 'GDP', 'input'], ['phosphate', 'Pᵢ', 'reagent']]},
    {expand: 'Q3', chips: [['gdp', 'GTP', 'output'], ['coa4', 'HS–КоА', 'reagentOut']]}
  ],
  [
    {chips: [['fad', 'FAD · связан с ферментом', 'bound']]},
    {chips: [['fad', 'FADH₂ · связан с ферментом', 'bound'], ['transfer6', '2H', 'transfer']]}
  ],
  [
    {waterId: 'o7', chips: [['water7', 'H₂O', 'input']]},
    {}
  ],
  [
    {chips: [['nad8', 'NAD⁺', 'input']]},
    {chips: [['nad8', 'NADH', 'output'], ['transfer8', 'H⁻', 'transfer']]}
  ]
];

const krebsPalette = {
  background: '#0b1924', text: '#edf6f6', muted: '#a6bdc5',
  bond: '#c4d2d7', active: '#66e7c7', leaving: '#ffac90',
  A: '#cab8ff', B: '#f6aedb', ring: '#49796f'
};

function krebsMotionGraph(id, ids, center, scale, {active = [], leaving = [], expand} = {}) {
  const shape = krebsStructures[id];
  const atoms = new Map();
  const bonds = new Map();

  function atom(key, label, x, y, tone) {
    atoms.set(key, {key, label, x: center.x + (x - 150) * scale, y: center.y + (y - 65) * scale, tone});
  }

  function bond(first, second, order = 1) {
    const key = [first, second].sort().join('|');
    bonds.set(key, {first, second, order});
  }

  shape.atoms.forEach(([label, x, y], i) => {
    const key = ids[i];
    const tone = leaving.includes(i) ? 'leaving' : active.includes(i) ? 'active' : 'text';
    if (key !== expand) {
      atom(key, label, x, y, tone);
      return;
    }
    const directions = y > 95 ? [[-31, 30], [31, 30]] :
      x < 150 ? [[-28, -29], [-30, 30]] : [[29, -29], [30, 30]];
    atom(key, 'C', x, y, tone);
    directions.forEach(([dx, dy], j) => {
      const oxygen = `${key}.${j + 1}`;
      atom(oxygen, j ? 'O⁻' : 'O', x + dx, y + dy, tone);
      bond(key, oxygen, j ? 1 : 2);
    });
  });
  shape.bonds.forEach(([a, b, order]) => bond(ids[a], ids[b], order));
  return {atoms, bonds, size: Math.max(12, Math.min(24, scale * 19))};
}

function krebsMotionState(reactionIndex, frameIndex, width, height) {
  const frame = krebsReactions[reactionIndex].frames[frameIndex];
  const detail = krebsMotionDetails[reactionIndex][frameIndex];
  const partner = detail.partner ?? frame.partner;
  const mobile = width < 600;
  const mainPosition = {
    x: width * (partner && !mobile ? .29 : .50),
    y: height * (partner && mobile ? .37 : .49)
  };
  const atomIds = reactionIndex === 7 && frame.molecule === 'oxalo' ? krebsAtomIds.oxaloEnd : krebsAtomIds[frame.molecule];
  const mainScale = Math.min(mobile ? width * .00233 : width * (partner ? .00145 : .00195), partner ? 1.47 : 1.75);
  const primary = krebsMotionGraph(frame.molecule, atomIds, mainPosition, mainScale,
    {...frame, expand: detail.expand});
  if (partner) {
    const center = {x: width * (mobile ? .5 : .77), y: height * (mobile ? .69 : .49)};
    const sideScale = Math.min(mainScale * (partner === 'acetyl' ? .95 : .75), 1.14);
    let ids = krebsAtomIds[partner];
    if (partner === 'water') ids = [`${detail.waterId}-h1`, detail.waterId, `${detail.waterId}-h2`];
    if (partner === 'co2') ids = [`${detail.carbonDioxide}.1`, detail.carbonDioxide, `${detail.carbonDioxide}.2`];
    const secondary = krebsMotionGraph(partner, ids, center, sideScale,
      {active: frame.partnerActive, leaving: partner === 'co2' ? [0, 1, 2] : []});
    for (const [key, atom] of secondary.atoms) primary.atoms.set(key, atom);
    for (const [key, bond] of secondary.bonds) primary.bonds.set(key, bond);
  }

  const transferTargets = {transfer: 'nad', transfer4: 'nad4', transfer6: 'fad', transfer8: 'nad8'};
  const chipPositions = {
    input: [.21, .22], reagent: [.77, .22], bound: [.50, .23],
    output: [.75, .85], reagentOut: [.25, .85], transfer: [.58, .69]
  };
  for (const [key, label, lane] of detail.chips ?? []) {
    const [x, y] = chipPositions[lane];
    primary.atoms.set(key, {
      key, label, x: width * x, y: height * y, chip: true, transfer: transferTargets[key],
      tone: lane === 'input' || lane === 'reagent' || lane === 'bound' ? 'muted' : 'active'
    });
  }
  return {...primary, center: {x: width * .5, y: height * .48}};
}

function krebsRingLayout(width, height) {
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min((width - 100) * .49, height * .365);
  const points = Array.from({length: 8}, (_, index) => {
    const angle = index * Math.PI / 4 - Math.PI / 2;
    return {x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius, angle};
  });
  return {cx, cy, radius, points};
}

function krebsEase(value) {
  return value * value * (3 - 2 * value);
}

function krebsMix(from, to, t) {
  return from + (to - from) * t;
}

function krebsAtomClearance(points, width, height) {
  const entries = [...points.values()].filter(point => point.alpha > .08);
  for (let pass = 0; pass < 9; pass++) {
    for (let a = 0; a < entries.length - 1; a++) {
      const first = entries[a];
      for (let b = a + 1; b < entries.length; b++) {
        const second = entries[b];
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const overlapX = (first.w + second.w) / 2 + 5 - Math.abs(dx);
        const overlapY = (first.h + second.h) / 2 + 6 - Math.abs(dy);
        if (overlapX <= 0 || overlapY <= 0) continue;
        const axis = overlapX < overlapY ? 'x' : 'y';
        const delta = axis === 'x' ? dx : dy;
        const shift = (axis === 'x' ? overlapX : overlapY) * .52 * Math.sign(delta || 1);
        first[axis] -= shift;
        second[axis] += shift;
      }
    }
    for (const point of entries) {
      point.x = Math.max(point.w / 2 + 8, Math.min(width - point.w / 2 - 8, point.x));
      point.y = Math.max(point.h / 2 + 36, Math.min(height - point.h / 2 - 22, point.y));
    }
  }
}

function createKrebsCanvas(canvas, ringButtons, getView, getStyles) {
  const context = canvas.getContext('2d');
  let width = 0;
  let height = 0;

  function strokeLine(from, to, color, weight, opacity = 1, dashed = false) {
    if (opacity <= 0) return;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (length < 1) return;
    const ux = dx / length;
    const uy = dy / length;
    const clearance = atom => Math.min(length * .44,
      Math.min(atom.w / (2 * Math.abs(ux) || 1e-6), atom.h / (2 * Math.abs(uy) || 1e-6)) + 2);
    const startGap = clearance(from);
    const endGap = clearance(to);
    context.save();
    context.globalAlpha = opacity;
    context.strokeStyle = color;
    context.lineWidth = weight;
    if (dashed) context.setLineDash([5, 6]);
    context.beginPath();
    context.moveTo(from.x + ux * startGap, from.y + uy * startGap);
    context.lineTo(to.x - ux * endGap, to.y - uy * endGap);
    context.stroke();
    context.restore();
  }

  function ring(t, index, activeIndex = index) {
    const {cx, cy, radius, points} = krebsRingLayout(width, height);
    const target = points[index];
    const zoom = 1 + t * 2.85;
    const focus = {x: krebsMix(cx, target.x, t), y: krebsMix(cy, target.y, t)};
    const alpha = 1 - Math.min(1, t * 1.4);
    if (alpha <= 0) return;
    context.save();
    context.globalAlpha = alpha;
    context.translate(cx, cy);
    context.scale(zoom, zoom);
    context.translate(-focus.x, -focus.y);
    const marker = points[activeIndex];
    context.beginPath();
    context.arc(marker.x, marker.y, 13, 0, Math.PI * 2);
    context.fillStyle = '#22484b';
    context.fill();
    context.strokeStyle = krebsPalette.active;
    context.lineWidth = 1.3;
    context.stroke();
    for (const [i, point] of points.entries()) {
      const start = point.angle + .15;
      const end = point.angle + Math.PI / 4 - .15;
      context.beginPath();
      context.arc(cx, cy, radius, start, end);
      context.strokeStyle = i === activeIndex ? krebsPalette.active : krebsPalette.ring;
      context.lineWidth = i === activeIndex ? 1.8 : 1.1;
      context.stroke();
      const last = {x: cx + Math.cos(end) * radius, y: cy + Math.sin(end) * radius};
      context.beginPath();
      context.moveTo(last.x, last.y);
      for (const turn of [-1, 1]) {
        const direction = end + Math.PI / 2 + turn * .5;
        context.lineTo(last.x - Math.cos(direction) * 7, last.y - Math.sin(direction) * 7);
        context.moveTo(last.x, last.y);
      }
      context.stroke();
    }
    context.restore();
  }

  function atomPosition(a, b, oldState, newState, t) {
    const from = a ?? (b.chip ? {x: b.x - 52, y: b.y - 20} :
      oldState.atoms.get(b.key.split('.')[0]) ?? oldState.center);
    const to = b ?? (a.chip ? {x: a.x + 52, y: a.y + 20} :
      newState.atoms.get(a.key.split('.')[0]) ?? newState.center);
    const bend = Math.min(42, Math.abs(to.x - from.x) * .17) * Math.sin(Math.PI * t);
    return {
      x: krebsMix(from.x, to.x, t),
      y: krebsMix(from.y, to.y, t) + bend * (b?.tone === 'leaving' ? 1 : -.85)
    };
  }

  function box(atom, size) {
    context.font = atom.chip ? '650 13px system-ui' : `700 ${size}px system-ui`;
    const tracer = atom.key === 'A' || atom.key === 'B';
    return {
      w: context.measureText(atom.label).width + (atom.chip ? 22 : tracer ? 12 : 4),
      h: atom.chip ? 26 : size * (tracer ? 1.50 : 1)
    };
  }

  function paintAtom(atom, point, size, alpha) {
    if (alpha <= 0) return;
    const tone = krebsPalette[atom.key] ?? krebsPalette[atom.tone] ?? krebsPalette.text;
    context.save();
    context.globalAlpha *= alpha;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = atom.chip ? '650 13px system-ui' : `700 ${size}px system-ui`;
    const labelWidth = context.measureText(atom.label).width;
    if (atom.chip || krebsPalette[atom.key]) {
      const padding = atom.chip ? 11 : 6;
      const halfHeight = atom.chip ? 13 : size * .57;
      context.fillStyle = atom.chip ? '#162f3b' : '#2b2544';
      context.strokeStyle = tone;
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(point.x - labelWidth / 2 - padding, point.y - halfHeight, labelWidth + padding * 2, halfHeight * 2, 7);
      context.fill();
      context.stroke();
    } else {
      context.fillStyle = krebsPalette.background;
      context.fillRect(point.x - labelWidth / 2 - 2, point.y - size * .50, labelWidth + 4, size);
    }
    context.fillStyle = tone;
    context.fillText(atom.label, point.x, point.y);
    if (atom.key === 'A' || atom.key === 'B') {
      context.font = '700 10px system-ui';
      context.fillText(atom.key === 'A' ? 'C₁' : 'C₂', point.x, point.y + size * .84);
    }
    context.restore();
  }

  function paintStates(from, to, t, opacity) {
    if (opacity <= 0) return;
    context.save();
    context.globalAlpha = opacity;
    const size = krebsMix(from.size, to.size, t);
    const atomKeys = new Set([...from.atoms.keys(), ...to.atoms.keys()]);
    const position = new Map([...atomKeys].map(key => {
      const a = from.atoms.get(key);
      const b = to.atoms.get(key);
      const atom = (t < .5 ? a : b) ?? a ?? b;
      const shape = box(atom, size);
      const alpha = atom.transfer ? 0 : a && b ? 1 : a ? Math.max(0, 1 - t * 1.55) : Math.max(0, (t - .23) / .77);
      return [key, {...atomPosition(a, b, from, to, t), ...shape, atom, alpha}];
    }));
    krebsAtomClearance(position, width, height);
    for (const key of new Set([...from.bonds.keys(), ...to.bonds.keys()])) {
      const old = from.bonds.get(key);
      const next = to.bonds.get(key);
      const bond = next ?? old;
      const a = position.get(bond.first);
      const b = position.get(bond.second);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      for (let lane = 0; lane < Math.max(old?.order ?? 0, next?.order ?? 0); lane++) {
        const was = (old?.order ?? 0) > lane;
        const is = (next?.order ?? 0) > lane;
        const offset = lane === 0 ? 0 : 4;
        const move = p => ({...p, x: p.x + Math.sin(angle) * offset, y: p.y - Math.cos(angle) * offset});
        const breaking = was && !is;
        const forming = is && !was;
        const alpha = breaking ? Math.max(0, 1 - t * 1.65) : forming ? Math.min(1, Math.max(0, (t - .18) * 1.38)) : 1;
        const color = breaking ? krebsPalette.leaving : forming ? krebsPalette.active : krebsPalette.bond;
        strokeLine(move(a), move(b), color, breaking || forming ? 2.7 : 1.6, opacity * alpha, breaking && t > .12);
      }
    }
    for (const [key, point] of position) {
      const a = from.atoms.get(key);
      const b = to.atoms.get(key);
      if (point.atom.transfer && !a && b && t > 0 && t < 1) {
        const destination = position.get(point.atom.transfer);
        const origin = from.center;
        paintAtom(b, {
          x: krebsMix(origin.x, destination.x, t),
          y: krebsMix(origin.y, destination.y, t) - Math.sin(Math.PI * t) * 56
        }, size, Math.sin(Math.PI * t));
      } else {
        paintAtom(point.atom, point, size, point.alpha);
      }
    }
    context.restore();
  }

  function traveler(transport, zoom) {
    const {cx, cy, radius, points} = krebsRingLayout(width, height);
    const from = points[transport.from];
    const travel = krebsEase(transport.progress);
    const delta = transport.to === transport.from ? 0 : Math.PI / 4;
    const angle = from.angle + delta * travel;
    const orbit = radius * (width < 550 ? .40 : .50);
    const x = cx + Math.cos(angle) * orbit;
    const y = cy + Math.sin(angle) * orbit;
    const position = {
      x: krebsMix(x, width * .50, zoom),
      y: krebsMix(y, height * .48, zoom)
    };
    const source = krebsReactions[transport.from];
    const id = source.product;
    const ids = transport.from === 7 ? krebsAtomIds.oxaloEnd : krebsAtomIds[id];
    const scale = krebsMix(width < 550 ? .26 : .40, width < 550 ? .78 : 1.18, zoom);
    const graph = krebsMotionGraph(id, ids, position, scale);
    const capsuleWidth = 290 * scale + 24;
    const capsuleHeight = 104 * scale + 27;
    const opacity = Math.min(1, (1 - zoom) * 2.8);
    if (opacity <= 0) return;

    context.save();
    context.globalAlpha = opacity;
    if (travel > 0 && delta) {
      context.beginPath();
      context.arc(cx, cy, orbit, from.angle, angle);
      context.strokeStyle = '#66e7c7';
      context.lineWidth = 2;
      context.setLineDash([3, 5]);
      context.stroke();
      context.setLineDash([]);
    }
    context.shadowBlur = 20;
    context.shadowColor = '#66e7c744';
    context.fillStyle = '#172d3a';
    context.strokeStyle = '#65a79b';
    context.beginPath();
    context.roundRect(position.x - capsuleWidth / 2, position.y - capsuleHeight / 2,
      capsuleWidth, capsuleHeight, 12);
    context.fill();
    context.stroke();
    context.restore();
    const markerSize = key => key === 'A' || key === 'B' ? (width < 550 ? 12 : 14) : 6;
    for (const bond of graph.bonds.values()) {
      const first = graph.atoms.get(bond.first);
      const second = graph.atoms.get(bond.second);
      const a = {...first, w: markerSize(first.key), h: markerSize(first.key)};
      const b = {...second, w: markerSize(second.key), h: markerSize(second.key)};
      strokeLine(a, b, krebsPalette.bond, 1.15, opacity);
      if (bond.order > 1) {
        const direction = Math.atan2(b.y - a.y, b.x - a.x);
        const parallel = point => ({...point, x: point.x + Math.sin(direction) * 2.8,
          y: point.y - Math.cos(direction) * 2.8});
        strokeLine(parallel(a), parallel(b), krebsPalette.bond, 1, opacity);
      }
    }
    context.save();
    context.globalAlpha = opacity;
    for (const {key, x, y, label} of graph.atoms.values()) {
      const marked = key === 'A' || key === 'B';
      const radius = markerSize(key) / 2;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fillStyle = marked ? krebsPalette[key] : label.startsWith('O') ? '#ffb49a' : '#c4d2d7';
      context.fill();
      if (marked) {
        context.font = '750 8px system-ui';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#171a2a';
        context.fillText(key === 'A' ? '1' : '2', x, y);
      }
    }
    context.restore();
  }

  function draw() {
    if (!width || !height) return;
    const {index, frame, zoom, mix, previous, transport} = getView();
    context.clearRect(0, 0, width, height);
    context.fillStyle = krebsPalette.background;
    context.fillRect(0, 0, width, height);
    const light = context.createRadialGradient(width * .50, height * .51, 10, width * .50, height * .51, width * .49);
    light.addColorStop(0, '#162c38');
    light.addColorStop(1, krebsPalette.background);
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#29434b';
    for (let x = 14; x < width; x += 22) {
      for (let y = 16; y < height; y += 22) context.fillRect(x, y, 1, 1);
    }
    const easedZoom = krebsEase(zoom);
    ring(easedZoom, index, transport?.from ?? index);
    if (transport) traveler(transport, easedZoom);
    if (zoom > .44) {
      const to = krebsMotionState(index, frame, width, height);
      const from = previous ? krebsMotionState(previous.index, previous.frame, width, height) : to;
      const {cx, cy, points} = krebsRingLayout(width, height);
      const target = points[index];
      const offset = (1 - easedZoom) * .68;
      context.save();
      context.translate((target.x - cx) * offset, (target.y - cy) * offset);
      const opacity = transport ? Math.max(0, (zoom - .62) / .38) : Math.min(1, (zoom - .44) * 1.8);
      paintStates(from, to, krebsEase(mix), opacity);
      context.restore();
    }
    getStyles(easedZoom);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const layout = krebsRingLayout(width, height);
    ringButtons.forEach((element, index) => {
      const {x, y} = layout.points[index];
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
    });
    draw();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {draw, destroy: () => observer.disconnect()};
}
