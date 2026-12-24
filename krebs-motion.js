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
    x: width * (partner && !mobile ? .34 : .50),
    y: height * (partner && mobile ? .43 : .49)
  };
  const atomIds = reactionIndex === 7 && frame.molecule === 'oxalo' ? krebsAtomIds.oxaloEnd : krebsAtomIds[frame.molecule];
  const mainScale = Math.min(mobile ? width * .0029 : width * (partner ? .00195 : .0021), partner ? 1.42 : 1.8);
  const primary = krebsMotionGraph(frame.molecule, atomIds, mainPosition, mainScale,
    {...frame, expand: detail.expand});
  const names = [{text: krebsStructures[frame.molecule].name, x: mainPosition.x,
    y: mainPosition.y + Math.max(69, 54 * mainScale) + (detail.expand && mainScale > 1 ? 18 : 0)}];

  if (partner) {
    const center = {x: width * (mobile ? .5 : .76), y: height * (mobile ? .72 : .49)};
    const sideScale = Math.min(mainScale * (partner === 'acetyl' ? .85 : .68), 1.2);
    let ids = krebsAtomIds[partner];
    if (partner === 'water') ids = [`${detail.waterId}-h1`, detail.waterId, `${detail.waterId}-h2`];
    if (partner === 'co2') ids = [`${detail.carbonDioxide}.1`, detail.carbonDioxide, `${detail.carbonDioxide}.2`];
    const secondary = krebsMotionGraph(partner, ids, center, sideScale,
      {active: frame.partnerActive, leaving: partner === 'co2' ? [0, 1, 2] : []});
    for (const [key, atom] of secondary.atoms) primary.atoms.set(key, atom);
    for (const [key, bond] of secondary.bonds) primary.bonds.set(key, bond);
    names.push({text: krebsStructures[partner].name, x: center.x, y: center.y + Math.max(34, 43 * sideScale)});
  }

  const transferTargets = {transfer: 'nad', transfer4: 'nad4', transfer6: 'fad', transfer8: 'nad8'};
  const chipPositions = {
    input: [.24, .24], reagent: [.74, .24], bound: [.50, .28],
    output: [.77, .87], reagentOut: [.25, .87], transfer: [.60, .70]
  };
  for (const [key, label, lane] of detail.chips ?? []) {
    const [x, y] = chipPositions[lane];
    primary.atoms.set(key, {
      key, label, x: width * x, y: height * y, chip: true, transfer: transferTargets[key],
      tone: lane === 'input' || lane === 'reagent' || lane === 'bound' ? 'muted' : 'active'
    });
  }
  return {...primary, names, center: {x: width * .5, y: height * .48}};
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
    const gap = Math.min(length * .39, dashed ? 9 : 5);
    context.save();
    context.globalAlpha = opacity;
    context.strokeStyle = color;
    context.lineWidth = weight;
    if (dashed) context.setLineDash([5, 6]);
    context.beginPath();
    context.moveTo(from.x + ux * gap, from.y + uy * gap);
    context.lineTo(to.x - ux * gap, to.y - uy * gap);
    context.stroke();
    context.restore();
  }

  function ring(t, index) {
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
    const marker = points[index];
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
      context.strokeStyle = i === index ? krebsPalette.active : krebsPalette.ring;
      context.lineWidth = i === index ? 1.8 : 1.1;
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
    const from = a ?? oldState.atoms.get(b.key.split('.')[0]) ?? oldState.center;
    const to = b ?? newState.atoms.get(a.key.split('.')[0]) ?? newState.center;
    return {x: krebsMix(from.x, to.x, t), y: krebsMix(from.y, to.y, t)};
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
    const atomKeys = new Set([...from.atoms.keys(), ...to.atoms.keys()]);
    const position = new Map([...atomKeys].map(key => [key, atomPosition(from.atoms.get(key), to.atoms.get(key), from, to, t)]));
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
        const move = p => ({x: p.x + Math.sin(angle) * offset, y: p.y - Math.cos(angle) * offset});
        const breaking = was && !is;
        const forming = is && !was;
        const alpha = breaking ? Math.max(0, 1 - t * 1.65) : forming ? Math.min(1, Math.max(0, (t - .18) * 1.38)) : 1;
        const color = breaking ? krebsPalette.leaving : forming ? krebsPalette.active : krebsPalette.bond;
        strokeLine(move(a), move(b), color, breaking || forming ? 2.7 : 1.6, opacity * alpha, breaking && t > .12);
      }
    }
    const size = krebsMix(from.size, to.size, t);
    for (const key of atomKeys) {
      const a = from.atoms.get(key);
      const b = to.atoms.get(key);
      if (a?.transfer || b?.transfer) {
        if (!a && b && t > 0 && t < 1) {
          const destination = position.get(b.transfer);
          const origin = from.center;
          const point = {
            x: krebsMix(origin.x, destination.x, t),
            y: krebsMix(origin.y, destination.y, t) - Math.sin(Math.PI * t) * 32
          };
          paintAtom(b, point, size, Math.sin(Math.PI * t));
        }
      } else if (a && b) {
        paintAtom(t < .5 ? a : b, position.get(key), size, 1);
      } else {
        paintAtom(a ?? b, position.get(key), size, a ? 1 - t : t);
      }
    }
    const names = t < .5 ? from.names : to.names;
    context.globalAlpha = opacity * (from === to ? 1 : Math.abs(1 - t * 2));
    context.fillStyle = krebsPalette.muted;
    context.textAlign = 'center';
    context.font = '650 13px system-ui';
    names.forEach(({text, x, y}) => context.fillText(text, x, y));
    context.restore();
  }

  function draw() {
    if (!width || !height) return;
    const {index, frame, zoom, mix, previous} = getView();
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
    ring(easedZoom, index);
    if (zoom > .44) {
      const to = krebsMotionState(index, frame, width, height);
      const from = previous ? krebsMotionState(previous.index, previous.frame, width, height) : to;
      const {cx, cy, points} = krebsRingLayout(width, height);
      const target = points[index];
      const offset = (1 - easedZoom) * .68;
      context.save();
      context.translate((target.x - cx) * offset, (target.y - cy) * offset);
      paintStates(from, to, krebsEase(mix), Math.min(1, (zoom - .44) * 1.8));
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
