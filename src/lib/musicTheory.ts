import type { NoteName, ScaleType, ChordDef } from '../types/music';

export const NOTE_NAMES: NoteName[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

export const NOTE_TO_SEMITONE: Record<NoteName, number> = {
  C: 0,
  'C#': 1,
  D: 2,
  'D#': 3,
  E: 4,
  F: 5,
  'F#': 6,
  G: 7,
  'G#': 8,
  A: 9,
  'A#': 10,
  B: 11,
};

export const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic_major: [0, 2, 4, 7, 9],
  pentatonic_minor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
};

/** Convert MIDI note number to Tone.js note string like "C4". */
export function midiToNote(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  const name = NOTE_NAMES[midi % 12];
  return `${name}${octave}`;
}

/** Convert Tone.js note string like "C4" to MIDI number. */
export function noteToMidi(note: string): number {
  const match = note.match(/^([A-G]#?)(-?\d+)$/);
  if (!match) throw new Error(`Invalid note: ${note}`);
  const semitone = NOTE_TO_SEMITONE[match[1] as NoteName];
  const octave = parseInt(match[2], 10);
  return (octave + 1) * 12 + semitone;
}

/**
 * Build all MIDI pitches for a scale starting at rootMidi over two octaves.
 * Returns an ascending array.
 */
export function buildScaleMidis(rootMidi: number, scale: ScaleType): number[] {
  const intervals = SCALE_INTERVALS[scale];
  const result: number[] = [];
  for (let oct = 0; oct < 2; oct++) {
    for (const interval of intervals) {
      result.push(rootMidi + oct * 12 + interval);
    }
  }
  return result;
}

/**
 * Build chord MIDI pitches from a ChordDef relative to rootMidi.
 * Returned notes are in one octave, voiced for piano (spread across 1.5 octaves).
 */
export function buildChordMidis(rootMidi: number, def: ChordDef): number[] {
  const chordRoot = rootMidi + def.rootOffset;
  return def.intervals.map((interval, idx) => {
    const extra = idx >= 3 ? 12 : 0; // voice 4th note up an octave
    return chordRoot + interval + extra;
  });
}

/** Human-readable chord label, e.g. "Cm7". */
export function chordLabel(root: NoteName, intervals: number[]): string {
  const sorted = [...intervals].sort((a, b) => a - b);
  const has = (n: number) => sorted.includes(n % 12);

  let quality = '';
  if (has(4) && has(7) && has(11)) quality = 'maj7';
  else if (has(4) && has(7) && has(10)) quality = '7';
  else if (has(3) && has(7) && has(10)) quality = 'm7';
  else if (has(3) && has(6)) quality = 'dim';
  else if (has(4) && has(8)) quality = 'aug';
  else if (has(3) && has(7)) quality = 'm';
  else if (has(4) && has(7)) quality = '';
  else if (has(3) && has(6) && has(10)) quality = 'ø7';
  else quality = 'sus';

  return `${root}${quality}`;
}

/** Return root note name given rootOffset from a key. */
export function rootNameFromOffset(keyRoot: NoteName, offset: number): NoteName {
  const baseIdx = NOTE_TO_SEMITONE[keyRoot];
  return NOTE_NAMES[(baseIdx + offset + 12) % 12];
}

/** Clamp a MIDI number to a comfortable melodic range. */
export function clampMelodyMidi(midi: number): number {
  if (midi < 60) return midi + 12;
  if (midi > 80) return midi - 12;
  return midi;
}

/** Seeded pseudo-random number generator (Mulberry32). */
export function seededRng(seed: number) {
  let s = seed;
  return function (): number {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
