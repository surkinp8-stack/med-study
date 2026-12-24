const krebsStructures = {
  oxalo: {
    name: 'Оксалоацетат', formula: '⁻OOC–C(=O)–CH₂–COO⁻',
    atoms: [['⁻OOC', 43, 74], ['C', 111, 74], ['CH₂', 177, 74], ['COO⁻', 250, 74], ['O', 111, 26]],
    bonds: [[0, 1], [1, 2], [2, 3], [1, 4, 2]]
  },
  acetyl: {
    name: 'Ацетил-КоА', formula: 'CH₃–C(=O)–S–КоА',
    atoms: [['CH₃', 64, 74], ['C', 144, 74], ['S–КоА', 231, 74], ['O', 144, 26]],
    bonds: [[0, 1], [1, 2], [1, 3, 2]]
  },
  citryl: {
    name: 'Цитрил-КоА', formula: '⁻OOC–CH₂–C(OH)(COO⁻)–CH₂–C(=O)–S–КоА',
    atoms: [['⁻OOC', 29, 65], ['CH₂', 82, 65], ['C', 137, 65], ['CH₂', 182, 65], ['C', 225, 65], ['OH', 137, 18], ['COO⁻', 137, 112], ['O', 225, 21], ['S–КоА', 273, 65]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 6], [4, 7, 2], [4, 8]]
  },
  citrate: {
    name: 'Цитрат', formula: '⁻OOC–CH₂–C(OH)(COO⁻)–CH₂–COO⁻',
    atoms: [['⁻OOC', 30, 65], ['CH₂', 90, 65], ['C', 150, 65], ['CH₂', 210, 65], ['COO⁻', 270, 65], ['OH', 150, 18], ['COO⁻', 150, 112]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [2, 6]]
  },
  aconitate: {
    name: 'цис-Аконитат', formula: '⁻OOC–CH=C(COO⁻)–CH₂–COO⁻',
    atoms: [['⁻OOC', 43, 22], ['CH', 94, 65], ['C', 153, 65], ['CH₂', 207, 102], ['COO⁻', 270, 102], ['COO⁻', 180, 22]],
    bonds: [[0, 1], [1, 2, 2], [2, 3], [3, 4], [2, 5]]
  },
  isocitrate: {
    name: 'Изоцитрат', formula: '(2R,3S)-⁻OOC–CH(OH)–CH(COO⁻)–CH₂–COO⁻',
    atoms: [['⁻OOC', 30, 65], ['CH', 90, 65], ['CH', 150, 65], ['CH₂', 210, 65], ['COO⁻', 270, 65], ['OH', 90, 18], ['COO⁻', 150, 112]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [2, 6]]
  },
  oxalosuccinate: {
    name: 'Оксалосукцинат', formula: '⁻OOC–C(=O)–CH(COO⁻)–CH₂–COO⁻',
    atoms: [['⁻OOC', 30, 65], ['C', 90, 65], ['CH', 150, 65], ['CH₂', 210, 65], ['COO⁻', 270, 65], ['O', 90, 18], ['COO⁻', 150, 112]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5, 2], [2, 6]]
  },
  ketoglutarate: {
    name: 'α-Кетоглутарат', formula: '⁻OOC–C(=O)–CH₂–CH₂–COO⁻',
    atoms: [['⁻OOC', 30, 65], ['C', 90, 65], ['CH₂', 150, 65], ['CH₂', 210, 65], ['COO⁻', 270, 65], ['O', 90, 18]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5, 2]]
  },
  succinyl: {
    name: 'Сукцинил-КоА', formula: 'КоА–S–C(=O)–CH₂–CH₂–COO⁻',
    atoms: [['КоА–S', 34, 65], ['C', 102, 65], ['CH₂', 157, 65], ['CH₂', 212, 65], ['COO⁻', 270, 65], ['O', 102, 18]],
    bonds: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5, 2]]
  },
  succinate: {
    name: 'Сукцинат', formula: '⁻OOC–CH₂–CH₂–COO⁻',
    atoms: [['⁻OOC', 40, 65], ['CH₂', 111, 65], ['CH₂', 184, 65], ['COO⁻', 260, 65]],
    bonds: [[0, 1], [1, 2], [2, 3]]
  },
  fumarate: {
    name: 'Фумарат', formula: '(E)-⁻OOC–CH=CH–COO⁻',
    atoms: [['⁻OOC', 45, 28], ['CH', 111, 65], ['CH', 184, 65], ['COO⁻', 256, 102]],
    bonds: [[0, 1], [1, 2, 2], [2, 3]]
  },
  malate: {
    name: 'L-Малат', formula: '(S)-⁻OOC–CH(OH)–CH₂–COO⁻',
    atoms: [['⁻OOC', 43, 74], ['CH', 111, 74], ['CH₂', 177, 74], ['COO⁻', 250, 74], ['OH', 111, 26]],
    bonds: [[0, 1], [1, 2], [2, 3], [1, 4]]
  },
  water: {
    name: 'Вода', formula: 'H–O–H',
    atoms: [['H', 86, 88], ['O', 150, 45], ['H', 214, 88]],
    bonds: [[0, 1], [1, 2]]
  },
  nad: {
    name: 'NAD⁺', formula: 'Никотинамидное кольцо, C4 до переноса гидрида',
    atoms: [['N⁺–R', 128, 16], ['CH', 170, 41], ['C', 170, 88], ['CH', 128, 113],
      ['CH', 86, 88], ['CH', 86, 41], ['C(=O)NH₂', 242, 88]],
    bonds: [[0, 1, 2], [1, 2], [2, 3, 2], [3, 4], [4, 5, 2], [5, 0], [2, 6]]
  },
  nadh: {
    name: 'NADH', formula: 'Восстановленное никотинамидное кольцо, группа CH₂ в положении C4',
    atoms: [['N–R', 128, 16], ['CH', 170, 41], ['C', 170, 88], ['CH₂', 128, 113],
      ['CH', 86, 88], ['CH', 86, 41], ['C(=O)NH₂', 242, 88]],
    bonds: [[0, 1], [1, 2, 2], [2, 3], [3, 4], [4, 5, 2], [5, 0], [2, 6]]
  },
  co2: {
    name: 'Углекислый газ', formula: 'O=C=O',
    atoms: [['O', 78, 64], ['C', 150, 64], ['O', 222, 64]],
    bonds: [[0, 1, 2], [1, 2, 2]]
  }
};

function krebsStructure(id, {active = [], leaving = []} = {}) {
  const {name, formula, atoms, bonds} = krebsStructures[id];
  const width = 300;
  const height = 130;
  const xPercent = x => 100 * x / width;
  const yPercent = y => 100 * y / height;
  const lines = bonds.map(([start, end, order]) => {
    const [, x, y] = atoms[start];
    const [, endX, endY] = atoms[end];
    const dx = endX - x;
    const dy = endY - y;
    const accent = leaving.includes(start) || leaving.includes(end) ? 'leaving' :
      active.includes(start) && active.includes(end) ? 'active' : '';
    return `<span class="chem-bond ${order === 2 ? 'double' : ''} ${accent}"
      style="--x:${xPercent(x)}%;--y:${yPercent(y)}%;--length:${xPercent(Math.hypot(dx, dy))}%;--angle:${Math.atan2(dy, dx)}rad"></span>`;
  }).join('');
  const labels = atoms.map(([label, x, y], i) => {
    const accent = leaving.includes(i) ? 'leaving' : active.includes(i) ? 'active' : '';
    return `<span class="chem-atom ${accent}" style="--x:${xPercent(x)}%;--y:${yPercent(y)}%">${label}</span>`;
  }).join('');
  return `<span class="chem-graph" role="img" aria-label="${name}. ${formula}">${lines}${labels}</span>`;
}
