export type MusicMood = 'pastoral' | 'tension' | 'flourishing';

export interface MusicTrack {
  id: string;
  title: string;
  mood: MusicMood;
  src: string;
  description: string;
  attribution: string;
}

export const ERA1_MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'colonial-delaware-pastoral',
    title: 'Delaware River Pastoral (1682)',
    mood: 'pastoral',
    src: '/audio/colonial-delaware-pastoral.mp3',
    description:
      'Harpsichord, solo cello, baroque guitar, and wooden flute for Penn’s early riverfront grid.',
    attribution: 'Generated via ACE Music v1 (acemusic.ai)',
  },
  {
    id: 'industrial-tension-wards',
    title: 'Turbulent Wards (Crisis)',
    mood: 'tension',
    src: '/audio/industrial-tension-wards.mp3',
    description:
      'Muted low cello pulse and understated snare cadence for epidemics, anomie spikes, and Inflection Points.',
    attribution: 'Generated via ACE Music v1 (acemusic.ai)',
  },
  {
    id: 'commonwealth-flourishing',
    title: 'Pluralist Commonwealth',
    mood: 'flourishing',
    src: '/audio/commonwealth-flourishing.mp3',
    description:
      'Warm string quartet and fortepiano chamber theme when broad Human Flourishing rises.',
    attribution: 'Generated via ACE Music v1 (acemusic.ai)',
  },
];
