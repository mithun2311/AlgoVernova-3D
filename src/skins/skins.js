// 3D Actor skins. Emoji are written as escapes to keep this file plain ASCII.
export const SKINS = [
  {
    id: 'spider',
    name: 'Spider-Man',
    emoji: '\u{1F577}\uFE0F',
    partner: null,
    silk: true,
    blurb: 'Web-Zip: hangs from a silk line, cocoons the two bars in web, hoists them through the air and spins them across to swap. On graphs he swings node to node and leaves web rings on visited nodes.',
  },
  {
    id: 'cat',
    name: 'Cat',
    emoji: '\u{1F431}',
    partner: '\u{1F43E}',
    silk: false,
    blurb: 'Paw-Bat: a furry tabby that pounces in front of the bars and swats them past each other along the floor, tumbling and wobbling. On graphs she leaps node to node and leaves paw prints.',
  },
  {
    id: 'puppy',
    name: 'Dog',
    emoji: '\u{1F436}',
    partner: '\u{1F9B4}',
    silk: false,
    blurb: 'Nose-Plow & Fetch: a beagle bulldozes one bar along the floor with its snout (dust flies!) while the other bounds over it. On graphs he gallops along edges and buries a bone on each visited node.',
  },
  {
    id: 'exam',
    name: 'Exam Mode',
    emoji: null,
    partner: null,
    silk: false,
    clean: true,
    blurb: 'Clean 3D glowing pointer cones with zero character distraction, ideal for lab exams and projectors.',
  },
];

export const getSkin = (id) => SKINS.find((s) => s.id === id) || SKINS.find(s => s.id === 'exam');
