// 3D Actor skins. Emoji are written as escapes to keep this file plain ASCII.
export const SKINS = [
  {
    id: 'spider',
    name: 'Nexaris',
    emoji: '\u{26A1}',
    partner: null,
    silk: true,
    blurb: 'Energy Tether: controls blocks using cyan energy from his gauntlets. Walks between graph nodes and marks visited nodes with energy rings.',
  },
  {
    id: 'cat',
    name: 'Persian Cat',
    emoji: '\u{1F431}',
    partner: '\u{1F43E}',
    silk: false,
    blurb: 'Paw Push: approaches recorded data changes and reaches toward the moving block. Walks between graph nodes and leaves paw prints.',
  },
  {
    id: 'puppy',
    name: 'Beagle',
    emoji: '\u{1F436}',
    partner: '\u{1F9B4}',
    silk: false,
    blurb: 'Nose Push: lowers its head to guide a moving bar, with a second sliding lane for simultaneous swaps. Walks along graph edges and leaves a bone marker.',
  },
  {
    id: 'robot',
    name: 'MagnoGrip',
    emoji: '\u{1F916}',
    partner: null,
    silk: false,
    blurb: 'MagnoGrip: a blue-and-orange industrial robot approaches a block, grips and carries it with articulated clamps, and releases it at its destination. No webs or hanging.',
  },
  {
    id: 'exam',
    name: 'Normal',
    emoji: null,
    partner: null,
    silk: false,
    clean: true,
    blurb: 'Clean 3D glowing pointer cones with zero character distraction, ideal for focused learning and projectors.',
  },
];

export const getSkin = (id) => SKINS.find((s) => s.id === id) || SKINS.find(s => s.id === 'exam');
