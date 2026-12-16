export interface SubtitleCue {
  text: string;
  startFrac: number;
}

export interface PrologueSlide {
  id: string;
  eraBadge: string;
  title: string;
  imageSrc: string;
  audioSrc: string;
  subtitle: string;
  cues: SubtitleCue[];
  motionClass: 'kb-in' | 'kb-pan-right' | 'kb-pan-left' | 'kb-out';
  fallbackDurationMs: number;
}

export const PROLOGUE_SLIDES: PrologueSlide[] = [
  {
    id: 'prologue-1',
    eraBadge: 'Before 1682 · Lenapehoking',
    title: 'The Council Elms of Shackamaxon',
    imageSrc: '/assets/prologue-1.jpg',
    audioSrc: '/audio/prologue-1.mp3',
    subtitle:
      'Long before a street grid touched this peninsula, the Lenape knew these waters as Lenapehoking. At Shackamaxon, beneath the river elms, council and trade bound the Delaware Valley together.',
    cues: [
      {
        startFrac: 0,
        text: 'Long before a street grid touched this peninsula, the Lenape knew these waters as Lenapehoking.',
      },
      {
        startFrac: 0.5,
        text: 'At Shackamaxon, beneath the river elms, council and trade bound the Delaware Valley together.',
      },
    ],
    motionClass: 'kb-in',
    fallbackDurationMs: 12000,
  },
  {
    id: 'prologue-2',
    eraBadge: '1681–1682 · Penn’s Charter & Holme’s Grid',
    title: 'A Greene Country Towne Between Two Rivers',
    imageSrc: '/assets/prologue-2.jpg',
    audioSrc: '/audio/prologue-2.mp3',
    subtitle:
      "In 1681, King Charles granted William Penn a vast province to settle a royal debt. Penn and Surveyor-General Thomas Holme drew a bold two-river grid—a 'greene country towne' meant to welcome dissenters, merchants, and artisans alike.",
    cues: [
      {
        startFrac: 0,
        text: 'In 1681, King Charles granted William Penn a vast province to settle a royal debt.',
      },
      {
        startFrac: 0.42,
        text: "Penn and Surveyor-General Thomas Holme drew a bold two-river grid—a 'greene country towne' meant to welcome dissenters, merchants, and artisans alike.",
      },
    ],
    motionClass: 'kb-pan-right',
    fallbackDurationMs: 14000,
  },
  {
    id: 'prologue-3',
    eraBadge: '1682–1775 · Emergent Social Life',
    title: 'Parishes, Guilds, & Mutual Aid',
    imageSrc: '/assets/prologue-3.jpg',
    audioSrc: '/audio/prologue-3.mp3',
    subtitle:
      'Yet no map governs a city on its own. As English Quakers, Lenape custodians, Swedish mariners, Palatine weavers, and African Philadelphians meet between these rivers, something larger emerges: rents, guilds, churches, mutual aid—and the fragile trust that holds a neighborhood together.',
    cues: [
      {
        startFrac: 0,
        text: 'Yet no map governs a city on its own.',
      },
      {
        startFrac: 0.22,
        text: 'As English Quakers, Lenape custodians, Swedish mariners, Palatine weavers, and African Philadelphians meet between these rivers, something larger emerges:',
      },
      {
        startFrac: 0.68,
        text: 'rents, guilds, churches, mutual aid—and the fragile trust that holds a neighborhood together.',
      },
    ],
    motionClass: 'kb-pan-left',
    fallbackDurationMs: 17000,
  },
  {
    id: 'prologue-4',
    eraBadge: '1776–1854 · The Test of Centuries',
    title: 'Epidemics, Industry, & Institutional Inertia',
    imageSrc: '/assets/prologue-4.jpg',
    audioSrc: '/audio/prologue-4.mp3',
    subtitle:
      'Over the coming centuries, wars, canals, epidemics, and waves of migration will test every ward. Without strong civic institutions, rapid change frays into anomie and exclusion; yet every institutional choice you make leaves deep inertia behind.',
    cues: [
      {
        startFrac: 0,
        text: 'Over the coming centuries, wars, canals, epidemics, and waves of migration will test every ward.',
      },
      {
        startFrac: 0.48,
        text: 'Without strong civic institutions, rapid change frays into anomie and exclusion; yet every institutional choice you make leaves deep inertia behind.',
      },
    ],
    motionClass: 'kb-in',
    fallbackDurationMs: 15000,
  },
  {
    id: 'prologue-5',
    eraBadge: 'Your Charge · Philadelphia’s Steward',
    title: 'Who Gets to Flourish?',
    imageSrc: '/assets/prologue-5.jpg',
    audioSrc: '/audio/prologue-5.mp3',
    subtitle:
      "You are not an omnipotent architect—you are Philadelphia's evolving Steward. Look through the lenses of sociology, charter institutions, navigate historical inflection points, and ask one question across every cohort: who gets to flourish?",
    cues: [
      {
        startFrac: 0,
        text: "You are not an omnipotent architect—you are Philadelphia's evolving Steward.",
      },
      {
        startFrac: 0.42,
        text: 'Look through the lenses of sociology, charter institutions, navigate historical inflection points, and ask one question across every cohort: who gets to flourish?',
      },
    ],
    motionClass: 'kb-out',
    fallbackDurationMs: 15000,
  },
];
