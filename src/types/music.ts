export type NoteName =
  | 'C'
  | 'C#'
  | 'D'
  | 'D#'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'G#'
  | 'A'
  | 'A#'
  | 'B';

export type ScaleType =
  | 'major'
  | 'minor'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'pentatonic_major'
  | 'pentatonic_minor'
  | 'blues';

export type Genre = 'lofi' | 'jazz' | 'classical' | 'ambient' | 'electronic' | 'epic' | 'funk';

export type TrackType = 'melody' | 'chords' | 'bass' | 'drums';

export type DrumVoice = 'kick' | 'snare' | 'hihat' | 'openhat' | 'clap';

export interface CompositionConfig {
  genre: Genre;
  keyRoot: NoteName;
  scale: ScaleType;
  bpm: number;
  complexity: number; // 0.0 – 1.0
  measures: number; // 4 or 8
}

export interface ScheduledNote {
  note: string; // e.g. "C4" or drum voice
  startBeat: number; // in quarter beats from measure start
  durationBeats: number;
  velocity: number; // 0.0 – 1.0
  track: TrackType;
}

export interface ChordDef {
  rootOffset: number; // semitones above key root
  intervals: number[]; // semitone intervals within chord
}

export interface Composition {
  config: CompositionConfig;
  notes: ScheduledNote[];
  chordLabels: string[]; // human-readable chord names per measure
  totalBeats: number;
  loopMeasures: number;
}

export const GENRE_LABELS: Record<Genre, string> = {
  lofi: 'Lo-fi Hip-hop',
  jazz: 'Jazz',
  classical: 'Classical',
  ambient: 'Ambient',
  electronic: 'Electronic',
  epic: 'Epic / Cinematic',
  funk: 'Funk',
};

export const SCALE_LABELS: Record<ScaleType, string> = {
  major: 'Major',
  minor: 'Natural Minor',
  dorian: 'Dorian',
  phrygian: 'Phrygian',
  lydian: 'Lydian',
  mixolydian: 'Mixolydian',
  pentatonic_major: 'Pentatonic Major',
  pentatonic_minor: 'Pentatonic Minor',
  blues: 'Blues',
};

export const GENRE_DEFAULT_SCALE: Record<Genre, ScaleType> = {
  lofi: 'pentatonic_minor',
  jazz: 'dorian',
  classical: 'major',
  ambient: 'lydian',
  electronic: 'minor',
  epic: 'major',
  funk: 'mixolydian',
};
