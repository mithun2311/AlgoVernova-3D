// 3D Actor skins. Emoji are written as escapes to keep this file plain ASCII.
export const SKINS = [
  {
    id: 'spider',
    name: 'Spider-Man',
    emoji: '\u{1F577}\uFE0F',
    partner: null,
    silk: true,
    blurb: 'Web-Zip: anchors onto blocks with silk, wraps and swings them through separate aerial paths before releasing them in position. On graphs he swings node to node and leaves web rings on visited nodes.',
  },
  {
    id: 'cat',
    name: 'Cat',
    emoji: '\u{1F431}',
    partner: '\u{1F43E}',
    silk: false,
    blurb: 'Pounce & Paw-Bat: crouches, pounces and swats a block with a quick paw motion. Tiles skid along opposing low paths and settle with a wobble. On graphs she leaps node to node and leaves paw prints.',
  },
  {
    id: 'puppy',
    name: 'Dog',
    emoji: '\u{1F436}',
    partner: '\u{1F9B4}',
    silk: false,
    blurb: 'Nose-Plow & Fetch: sniffs and lowers its nose to push one bar along the ground with little dust puffs while the second block makes a fetch-hop. On graphs he gallops along edges and buries a bone on each visited node.',
  },
  {
    id: 'robot',
    name: 'Robot',
    emoji: '\u{1F916}',
    partner: null,
    silk: false,
    blurb: 'MagnoGrip: walks beside values, opens articulated mechanical clamps, locks magnetic rings around blocks, lifts, carries and releases them. No webs or hanging.',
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
