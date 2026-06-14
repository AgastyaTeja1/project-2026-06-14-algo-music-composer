import type {
  Genre,
  CompositionConfig,
  Composition,
  ScheduledNote,
  ChordDef,
  DrumVoice,
} from '../types/music';
import {
  buildScaleMidis,
  buildChordMidis,
  chordLabel,
  rootNameFromOffset,
  clampMelodyMidi,
  midiToNote,
  noteToMidi,
  NOTE_TO_SEMITONE,
  seededRng,
} from './musicTheory';

// ---------------------------------------------------------------------------
// Chord progressions per genre: list of ChordDefs (relative to key root)
// ---------------------------------------------------------------------------

const PROGRESSIONS: Record<Genre, ChordDef[][]> = {
  lofi: [
    // i – VI – III – VII  (minor feel)
    [
      { rootOffset: 0, intervals: [0, 3, 7, 10] }, // im7
      { rootOffset: 8, intervals: [0, 4, 7, 11] }, // VImaj7
      { rootOffset: 3, intervals: [0, 4, 7, 11] }, // IIImaj7
      { rootOffset: 10, intervals: [0, 4, 7, 10] }, // VII7
    ],
    // i – iv – VII – III
    [
      { rootOffset: 0, intervals: [0, 3, 7, 10] },
      { rootOffset: 5, intervals: [0, 3, 7, 10] },
      { rootOffset: 10, intervals: [0, 4, 7] },
      { rootOffset: 3, intervals: [0, 4, 7] },
    ],
  ],
  jazz: [
    // IIm7 – V7 – Imaj7 – Imaj7
    [
      { rootOffset: 2, intervals: [0, 3, 7, 10] },
      { rootOffset: 7, intervals: [0, 4, 7, 10] },
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
    ],
    // IIm7 – V7 – Imaj7 – VIm7
    [
      { rootOffset: 2, intervals: [0, 3, 7, 10] },
      { rootOffset: 7, intervals: [0, 4, 7, 10] },
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 9, intervals: [0, 3, 7, 10] },
    ],
  ],
  classical: [
    // I – IV – V – I
    [
      { rootOffset: 0, intervals: [0, 4, 7] },
      { rootOffset: 5, intervals: [0, 4, 7] },
      { rootOffset: 7, intervals: [0, 4, 7] },
      { rootOffset: 0, intervals: [0, 4, 7] },
    ],
    // I – vi – IV – V
    [
      { rootOffset: 0, intervals: [0, 4, 7] },
      { rootOffset: 9, intervals: [0, 3, 7] },
      { rootOffset: 5, intervals: [0, 4, 7] },
      { rootOffset: 7, intervals: [0, 4, 7] },
    ],
  ],
  ambient: [
    // I – V held for 2 bars each
    [
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 7, intervals: [0, 4, 7, 11] },
      { rootOffset: 7, intervals: [0, 4, 7, 11] },
    ],
    // I – II – I – VI (Lydian flavour)
    [
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 2, intervals: [0, 4, 7] },
      { rootOffset: 0, intervals: [0, 4, 7, 11] },
      { rootOffset: 9, intervals: [0, 3, 7] },
    ],
  ],
  electronic: [
    // i – VII – VI – VII
    [
      { rootOffset: 0, intervals: [0, 3, 7] },
      { rootOffset: 10, intervals: [0, 4, 7] },
      { rootOffset: 8, intervals: [0, 4, 7] },
      { rootOffset: 10, intervals: [0, 4, 7] },
    ],
    // i – VI – III – VII
    [
      { rootOffset: 0, intervals: [0, 3, 7, 10] },
      { rootOffset: 8, intervals: [0, 4, 7] },
      { rootOffset: 3, intervals: [0, 4, 7] },
      { rootOffset: 10, intervals: [0, 4, 7] },
    ],
  ],
  epic: [
    // I – V – vi – IV  (the "four chords")
    [
      { rootOffset: 0, intervals: [0, 4, 7] },
      { rootOffset: 7, intervals: [0, 4, 7] },
      { rootOffset: 9, intervals: [0, 3, 7] },
      { rootOffset: 5, intervals: [0, 4, 7] },
    ],
    // I – IV – I – V
    [
      { rootOffset: 0, intervals: [0, 4, 7] },
      { rootOffset: 5, intervals: [0, 4, 7] },
      { rootOffset: 0, intervals: [0, 4, 7] },
      { rootOffset: 7, intervals: [0, 4, 7] },
    ],
  ],
  funk: [
    // I7 – IV7 – I7 – V7
    [
      { rootOffset: 0, intervals: [0, 4, 7, 10] },
      { rootOffset: 5, intervals: [0, 4, 7, 10] },
      { rootOffset: 0, intervals: [0, 4, 7, 10] },
      { rootOffset: 7, intervals: [0, 4, 7, 10] },
    ],
    // I7 – IV7 – bVII7 – IV7
    [
      { rootOffset: 0, intervals: [0, 4, 7, 10] },
      { rootOffset: 5, intervals: [0, 4, 7, 10] },
      { rootOffset: 10, intervals: [0, 4, 7, 10] },
      { rootOffset: 5, intervals: [0, 4, 7, 10] },
    ],
  ],
};

// ---------------------------------------------------------------------------
// Rhythm templates per genre (beat positions within 1 measure = 4 beats)
// ---------------------------------------------------------------------------

interface MelodyTemplate {
  startFrac: number; // 0.0 – 1.0 within measure
  durFrac: number; // fraction of a beat
  weightTowardTop: number; // probability of moving up in scale
}

const MELODY_TEMPLATES: Record<Genre, MelodyTemplate[]> = {
  lofi: [
    { startFrac: 0, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 0.5, durFrac: 0.25, weightTowardTop: 0.4 },
    { startFrac: 0.75, durFrac: 0.25, weightTowardTop: 0.4 },
    { startFrac: 1, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 1.5, durFrac: 1, weightTowardTop: 0.55 },
    { startFrac: 2.5, durFrac: 0.5, weightTowardTop: 0.45 },
    { startFrac: 3, durFrac: 1, weightTowardTop: 0.5 },
  ],
  jazz: [
    { startFrac: 0, durFrac: 0.375, weightTowardTop: 0.5 },
    { startFrac: 0.375, durFrac: 0.375, weightTowardTop: 0.55 },
    { startFrac: 0.75, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 1.25, durFrac: 0.375, weightTowardTop: 0.45 },
    { startFrac: 1.75, durFrac: 0.75, weightTowardTop: 0.5 },
    { startFrac: 2.5, durFrac: 0.5, weightTowardTop: 0.55 },
    { startFrac: 3.0, durFrac: 0.375, weightTowardTop: 0.5 },
    { startFrac: 3.375, durFrac: 0.625, weightTowardTop: 0.45 },
  ],
  classical: [
    { startFrac: 0, durFrac: 0.5, weightTowardTop: 0.55 },
    { startFrac: 0.5, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 1, durFrac: 1, weightTowardTop: 0.5 },
    { startFrac: 2, durFrac: 0.5, weightTowardTop: 0.45 },
    { startFrac: 2.5, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 3, durFrac: 1, weightTowardTop: 0.5 },
  ],
  ambient: [
    { startFrac: 0, durFrac: 2, weightTowardTop: 0.5 },
    { startFrac: 2, durFrac: 2, weightTowardTop: 0.5 },
  ],
  electronic: [
    { startFrac: 0, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 0.25, durFrac: 0.25, weightTowardTop: 0.6 },
    { startFrac: 0.5, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 0.75, durFrac: 0.5, weightTowardTop: 0.45 },
    { startFrac: 1.25, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 1.5, durFrac: 0.5, weightTowardTop: 0.55 },
    { startFrac: 2, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 2.25, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 2.5, durFrac: 0.5, weightTowardTop: 0.45 },
    { startFrac: 3, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 3.25, durFrac: 0.25, weightTowardTop: 0.55 },
    { startFrac: 3.5, durFrac: 0.5, weightTowardTop: 0.5 },
  ],
  epic: [
    { startFrac: 0, durFrac: 1, weightTowardTop: 0.6 },
    { startFrac: 1, durFrac: 1, weightTowardTop: 0.55 },
    { startFrac: 2, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 2.5, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 3, durFrac: 1, weightTowardTop: 0.45 },
  ],
  funk: [
    { startFrac: 0, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 0.375, durFrac: 0.25, weightTowardTop: 0.55 },
    { startFrac: 0.75, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 1.25, durFrac: 0.25, weightTowardTop: 0.45 },
    { startFrac: 1.625, durFrac: 0.375, weightTowardTop: 0.5 },
    { startFrac: 2, durFrac: 0.25, weightTowardTop: 0.55 },
    { startFrac: 2.375, durFrac: 0.25, weightTowardTop: 0.5 },
    { startFrac: 2.75, durFrac: 0.5, weightTowardTop: 0.5 },
    { startFrac: 3.25, durFrac: 0.25, weightTowardTop: 0.45 },
    { startFrac: 3.5, durFrac: 0.5, weightTowardTop: 0.5 },
  ],
};

// Drum patterns: beat positions and voices per genre
interface DrumEvent {
  beatFrac: number; // position in beats within measure
  voice: DrumVoice;
  velocity: number;
}

const DRUM_PATTERNS: Record<Genre, DrumEvent[]> = {
  lofi: [
    { beatFrac: 0, voice: 'kick', velocity: 0.7 },
    { beatFrac: 1, voice: 'hihat', velocity: 0.4 },
    { beatFrac: 1, voice: 'snare', velocity: 0.55 },
    { beatFrac: 2, voice: 'kick', velocity: 0.65 },
    { beatFrac: 2.5, voice: 'kick', velocity: 0.5 },
    { beatFrac: 3, voice: 'hihat', velocity: 0.35 },
    { beatFrac: 3, voice: 'snare', velocity: 0.55 },
    { beatFrac: 3.5, voice: 'hihat', velocity: 0.3 },
  ],
  jazz: [
    { beatFrac: 0, voice: 'hihat', velocity: 0.6 },
    { beatFrac: 0.5, voice: 'hihat', velocity: 0.35 },
    { beatFrac: 1, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 1.5, voice: 'snare', velocity: 0.45 },
    { beatFrac: 2, voice: 'hihat', velocity: 0.6 },
    { beatFrac: 2.5, voice: 'hihat', velocity: 0.35 },
    { beatFrac: 3, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 3.5, voice: 'snare', velocity: 0.45 },
  ],
  classical: [], // No drums in classical
  ambient: [],
  electronic: [
    { beatFrac: 0, voice: 'kick', velocity: 0.85 },
    { beatFrac: 0.5, voice: 'hihat', velocity: 0.55 },
    { beatFrac: 1, voice: 'kick', velocity: 0.8 },
    { beatFrac: 1, voice: 'snare', velocity: 0.7 },
    { beatFrac: 1.5, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 2, voice: 'kick', velocity: 0.85 },
    { beatFrac: 2.5, voice: 'hihat', velocity: 0.55 },
    { beatFrac: 3, voice: 'kick', velocity: 0.8 },
    { beatFrac: 3, voice: 'snare', velocity: 0.7 },
    { beatFrac: 3.5, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 3.75, voice: 'openhat', velocity: 0.4 },
  ],
  epic: [
    { beatFrac: 0, voice: 'kick', velocity: 0.9 },
    { beatFrac: 1, voice: 'snare', velocity: 0.75 },
    { beatFrac: 2, voice: 'kick', velocity: 0.85 },
    { beatFrac: 2.5, voice: 'kick', velocity: 0.7 },
    { beatFrac: 3, voice: 'snare', velocity: 0.8 },
    { beatFrac: 3.5, voice: 'clap', velocity: 0.6 },
  ],
  funk: [
    { beatFrac: 0, voice: 'kick', velocity: 0.85 },
    { beatFrac: 0.375, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 0.75, voice: 'hihat', velocity: 0.45 },
    { beatFrac: 1, voice: 'snare', velocity: 0.75 },
    { beatFrac: 1.375, voice: 'kick', velocity: 0.6 },
    { beatFrac: 1.5, voice: 'hihat', velocity: 0.45 },
    { beatFrac: 2, voice: 'kick', velocity: 0.8 },
    { beatFrac: 2.375, voice: 'hihat', velocity: 0.5 },
    { beatFrac: 2.75, voice: 'snare', velocity: 0.7 },
    { beatFrac: 3, voice: 'snare', velocity: 0.65 },
    { beatFrac: 3.375, voice: 'kick', velocity: 0.55 },
    { beatFrac: 3.75, voice: 'hihat', velocity: 0.45 },
  ],
};

// ---------------------------------------------------------------------------
// Composition engine
// ---------------------------------------------------------------------------

function pickProgression(genre: Genre, rng: () => number): ChordDef[] {
  const options = PROGRESSIONS[genre];
  return options[Math.floor(rng() * options.length)];
}

function generateMelodyForMeasure(
  scaleMidis: number[],
  measureBeatStart: number,
  genre: Genre,
  complexity: number,
  rng: () => number,
  prevMidi: number
): ScheduledNote[] {
  const templates = MELODY_TEMPLATES[genre];
  const notes: ScheduledNote[] = [];
  let currentMidi = prevMidi;

  // Filter templates by complexity – simple = fewer notes
  const filtered =
    complexity < 0.4
      ? templates.filter((_, i) => i % 2 === 0)
      : complexity < 0.7
        ? templates.filter((_, i) => i % 3 !== 2)
        : templates;

  for (const tmpl of filtered) {
    // Step-wise motion: pick from ±2 scale positions
    const idx = scaleMidis.indexOf(currentMidi);
    const safeIdx = idx >= 0 ? idx : Math.floor(scaleMidis.length / 2);

    let nextIdx: number;
    const r = rng();
    if (r < tmpl.weightTowardTop) {
      nextIdx = Math.min(safeIdx + 1 + Math.floor(rng() * 2), scaleMidis.length - 1);
    } else {
      nextIdx = Math.max(safeIdx - 1 - Math.floor(rng() * 2), 0);
    }

    // Occasional leap (when complexity is high)
    if (complexity > 0.6 && rng() < 0.15) {
      const leap = Math.floor(rng() * 4) + 2;
      nextIdx = Math.min(safeIdx + leap, scaleMidis.length - 1);
    }

    currentMidi = clampMelodyMidi(scaleMidis[nextIdx]);

    notes.push({
      note: midiToNote(currentMidi),
      startBeat: measureBeatStart + tmpl.startFrac,
      durationBeats: tmpl.durFrac * (0.85 + rng() * 0.1), // slight humanization
      velocity: 0.55 + rng() * 0.3,
      track: 'melody',
    });
  }

  return notes;
}

function generateChordsForMeasure(
  rootMidi: number,
  chord: ChordDef,
  measureBeatStart: number,
  genre: Genre
): ScheduledNote[] {
  const midiNotes = buildChordMidis(rootMidi, chord).map((m) => {
    // Put chords one octave below melody
    if (m > 67) return m - 12;
    return m;
  });

  if (genre === 'ambient') {
    // Long, sustained pads
    return [
      {
        note: midiNotes.map(midiToNote).join(','),
        startBeat: measureBeatStart,
        durationBeats: 4,
        velocity: 0.45,
        track: 'chords',
      },
    ];
  }

  if (genre === 'classical') {
    // Alberti bass-style: split chord
    return [
      {
        note: midiNotes.map(midiToNote).join(','),
        startBeat: measureBeatStart,
        durationBeats: 2,
        velocity: 0.5,
        track: 'chords',
      },
      {
        note: midiNotes.map(midiToNote).join(','),
        startBeat: measureBeatStart + 2,
        durationBeats: 2,
        velocity: 0.48,
        track: 'chords',
      },
    ];
  }

  // Default: on the downbeat, half-note duration
  return [
    {
      note: midiNotes.map(midiToNote).join(','),
      startBeat: measureBeatStart,
      durationBeats: genre === 'funk' ? 1 : 2,
      velocity: 0.5,
      track: 'chords',
    },
  ];
}

function generateBassForMeasure(
  rootMidi: number,
  chord: ChordDef,
  measureBeatStart: number,
  genre: Genre,
  rng: () => number
): ScheduledNote[] {
  const chordRoot = rootMidi + chord.rootOffset;
  // Bass lives 1–2 octaves below middle C
  let bassMidi = chordRoot;
  while (bassMidi > 50) bassMidi -= 12;
  while (bassMidi < 36) bassMidi += 12;

  const fifth = bassMidi + 7;

  if (genre === 'funk') {
    // Syncopated funk bass line
    return [
      { note: midiToNote(bassMidi), startBeat: measureBeatStart, durationBeats: 0.25, velocity: 0.8, track: 'bass' },
      { note: midiToNote(bassMidi), startBeat: measureBeatStart + 0.5, durationBeats: 0.25, velocity: 0.65, track: 'bass' },
      { note: midiToNote(fifth), startBeat: measureBeatStart + 0.75, durationBeats: 0.25, velocity: 0.7, track: 'bass' },
      { note: midiToNote(bassMidi), startBeat: measureBeatStart + 1.5, durationBeats: 0.25, velocity: 0.75, track: 'bass' },
      { note: midiToNote(bassMidi + 2), startBeat: measureBeatStart + 1.875, durationBeats: 0.125, velocity: 0.6, track: 'bass' },
      { note: midiToNote(bassMidi), startBeat: measureBeatStart + 2, durationBeats: 0.25, velocity: 0.8, track: 'bass' },
      { note: midiToNote(fifth), startBeat: measureBeatStart + 2.75, durationBeats: 0.25, velocity: 0.65, track: 'bass' },
      { note: midiToNote(bassMidi), startBeat: measureBeatStart + 3.5, durationBeats: 0.5, velocity: 0.7, track: 'bass' },
    ];
  }

  if (genre === 'electronic') {
    // Driving 8th-note pattern
    const events: ScheduledNote[] = [];
    for (let i = 0; i < 8; i++) {
      const beat = measureBeatStart + i * 0.5;
      const note = i % 4 === 0 ? bassMidi : i % 2 === 0 ? fifth : bassMidi + (rng() > 0.7 ? 2 : 0);
      events.push({ note: midiToNote(note), startBeat: beat, durationBeats: 0.4, velocity: 0.7 + rng() * 0.1, track: 'bass' });
    }
    return events;
  }

  if (genre === 'ambient') {
    // Slow, whole-note roots
    return [
      { note: midiToNote(bassMidi), startBeat: measureBeatStart, durationBeats: 3.5, velocity: 0.5, track: 'bass' },
    ];
  }

  // Default: root on beat 1, fifth on beat 3
  return [
    { note: midiToNote(bassMidi), startBeat: measureBeatStart, durationBeats: 1.5, velocity: 0.7, track: 'bass' },
    { note: midiToNote(fifth), startBeat: measureBeatStart + 2, durationBeats: 1.5, velocity: 0.65, track: 'bass' },
  ];
}

function generateDrumsForMeasure(genre: Genre, measureBeatStart: number): ScheduledNote[] {
  return DRUM_PATTERNS[genre].map((ev) => ({
    note: ev.voice,
    startBeat: measureBeatStart + ev.beatFrac,
    durationBeats: 0.1,
    velocity: ev.velocity,
    track: 'drums' as const,
  }));
}

/** Main composition function. Returns a loopable Composition. */
export function compose(config: CompositionConfig, seed?: number): Composition {
  const rng = seededRng(
    seed ??
      (NOTE_TO_SEMITONE[config.keyRoot] * 1000 +
        config.bpm * 17 +
        config.genre.length * 31 +
        Date.now() % 9973)
  );

  const rootMidi = NOTE_TO_SEMITONE[config.keyRoot] + 60; // C4 = 60
  const scaleMidis = buildScaleMidis(rootMidi, config.scale);
  const progression = pickProgression(config.genre, rng);
  const progLen = progression.length;

  const notes: ScheduledNote[] = [];
  const chordLabels: string[] = [];

  let prevMelodyMidi = rootMidi + 4; // start on the third

  for (let m = 0; m < config.measures; m++) {
    const measureBeatStart = m * 4;
    const chord = progression[m % progLen];
    const chordRoot = rootMidi + chord.rootOffset;
    const chordRootName = [
      'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
    ][chordRoot % 12];

    chordLabels.push(chordLabel(chordRootName as Parameters<typeof chordLabel>[0], chord.intervals));

    // Melody
    const melodyNotes = generateMelodyForMeasure(
      scaleMidis,
      measureBeatStart,
      config.genre,
      config.complexity,
      rng,
      prevMelodyMidi
    );
    notes.push(...melodyNotes);
    if (melodyNotes.length > 0) {
      prevMelodyMidi = noteToMidi(melodyNotes[melodyNotes.length - 1].note.split(',')[0]);
    }

    // Chords
    notes.push(...generateChordsForMeasure(rootMidi, chord, measureBeatStart, config.genre));

    // Bass
    notes.push(...generateBassForMeasure(rootMidi, chord, measureBeatStart, config.genre, rng));

    // Drums
    notes.push(...generateDrumsForMeasure(config.genre, measureBeatStart));
  }

  return {
    config,
    notes,
    chordLabels,
    totalBeats: config.measures * 4,
    loopMeasures: config.measures,
  };
}

// Re-export for convenience
export { rootNameFromOffset };
