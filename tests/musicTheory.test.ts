import { describe, it, expect } from 'vitest';
import {
  midiToNote,
  noteToMidi,
  buildScaleMidis,
  buildChordMidis,
  chordLabel,
  clampMelodyMidi,
  seededRng,
  NOTE_NAMES,
  NOTE_TO_SEMITONE,
  SCALE_INTERVALS,
} from '../src/lib/musicTheory';
import type { ScaleType } from '../src/types/music';

describe('NOTE_NAMES and NOTE_TO_SEMITONE', () => {
  it('has 12 note names', () => {
    expect(NOTE_NAMES).toHaveLength(12);
  });

  it('maps C to 0 and B to 11', () => {
    expect(NOTE_TO_SEMITONE['C']).toBe(0);
    expect(NOTE_TO_SEMITONE['B']).toBe(11);
  });

  it('covers all chromatic notes', () => {
    const values = Object.values(NOTE_TO_SEMITONE);
    for (let i = 0; i < 12; i++) {
      expect(values).toContain(i);
    }
  });
});

describe('midiToNote', () => {
  it('converts middle C (60) to C4', () => {
    expect(midiToNote(60)).toBe('C4');
  });

  it('converts A4 (69) to A4', () => {
    expect(midiToNote(69)).toBe('A4');
  });

  it('converts C3 (48) correctly', () => {
    expect(midiToNote(48)).toBe('C3');
  });

  it('converts 61 to C#4', () => {
    expect(midiToNote(61)).toBe('C#4');
  });
});

describe('noteToMidi', () => {
  it('converts C4 to 60', () => {
    expect(noteToMidi('C4')).toBe(60);
  });

  it('converts A4 to 69', () => {
    expect(noteToMidi('A4')).toBe(69);
  });

  it('converts C#4 to 61', () => {
    expect(noteToMidi('C#4')).toBe(61);
  });

  it('round-trips midi -> note -> midi', () => {
    for (let midi = 36; midi <= 84; midi++) {
      const note = midiToNote(midi);
      expect(noteToMidi(note)).toBe(midi);
    }
  });

  it('throws on invalid note', () => {
    expect(() => noteToMidi('ZZ99')).toThrow();
  });
});

describe('buildScaleMidis', () => {
  it('returns 14 notes for a 7-note scale over 2 octaves', () => {
    const midis = buildScaleMidis(60, 'major');
    expect(midis).toHaveLength(14);
  });

  it('returns 10 notes for a pentatonic scale over 2 octaves', () => {
    const midis = buildScaleMidis(60, 'pentatonic_major');
    expect(midis).toHaveLength(10);
  });

  it('starts on the root midi', () => {
    const midis = buildScaleMidis(60, 'major');
    expect(midis[0]).toBe(60);
  });

  it('C major scale has correct semitone pattern', () => {
    const midis = buildScaleMidis(60, 'major');
    const firstOctave = midis.slice(0, 7);
    const expected = SCALE_INTERVALS.major.map((i) => 60 + i);
    expect(firstOctave).toEqual(expected);
  });

  it('is ascending', () => {
    const scales: ScaleType[] = ['major', 'minor', 'dorian', 'blues', 'pentatonic_minor'];
    for (const scale of scales) {
      const midis = buildScaleMidis(60, scale);
      for (let i = 1; i < midis.length; i++) {
        expect(midis[i]).toBeGreaterThan(midis[i - 1]);
      }
    }
  });
});

describe('buildChordMidis', () => {
  it('returns correct major triad', () => {
    const result = buildChordMidis(60, { rootOffset: 0, intervals: [0, 4, 7] });
    expect(result).toEqual([60, 64, 67]);
  });

  it('applies rootOffset correctly', () => {
    const result = buildChordMidis(60, { rootOffset: 5, intervals: [0, 4, 7] });
    // Root is 60 + 5 = 65 (F4)
    expect(result[0]).toBe(65);
    expect(result[1]).toBe(69); // A4
    expect(result[2]).toBe(72); // C5
  });

  it('voices 4-note chords across 1.5 octaves', () => {
    const result = buildChordMidis(60, { rootOffset: 0, intervals: [0, 4, 7, 10] });
    expect(result).toHaveLength(4);
    // 4th note is voiced up an octave
    expect(result[3]).toBe(60 + 10 + 12);
  });
});

describe('chordLabel', () => {
  it('labels major chord correctly', () => {
    expect(chordLabel('C', [0, 4, 7])).toBe('C');
  });

  it('labels minor chord correctly', () => {
    expect(chordLabel('A', [0, 3, 7])).toBe('Am');
  });

  it('labels major 7th correctly', () => {
    expect(chordLabel('C', [0, 4, 7, 11])).toBe('Cmaj7');
  });

  it('labels minor 7th correctly', () => {
    expect(chordLabel('D', [0, 3, 7, 10])).toBe('Dm7');
  });

  it('labels dominant 7th correctly', () => {
    expect(chordLabel('G', [0, 4, 7, 10])).toBe('G7');
  });

  it('labels diminished correctly', () => {
    expect(chordLabel('B', [0, 3, 6])).toBe('Bdim');
  });
});

describe('clampMelodyMidi', () => {
  it('clamps low notes up an octave', () => {
    expect(clampMelodyMidi(48)).toBe(60);
  });

  it('clamps high notes down an octave', () => {
    expect(clampMelodyMidi(82)).toBe(70);
  });

  it('leaves in-range notes unchanged', () => {
    expect(clampMelodyMidi(65)).toBe(65);
  });
});

describe('seededRng', () => {
  it('returns values between 0 and 1', () => {
    const rng = seededRng(12345);
    for (let i = 0; i < 100; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('is deterministic for the same seed', () => {
    const rng1 = seededRng(99);
    const rng2 = seededRng(99);
    for (let i = 0; i < 20; i++) {
      expect(rng1()).toBe(rng2());
    }
  });

  it('differs for different seeds', () => {
    const rng1 = seededRng(1);
    const rng2 = seededRng(2);
    const vals1 = Array.from({ length: 10 }, () => rng1());
    const vals2 = Array.from({ length: 10 }, () => rng2());
    expect(vals1).not.toEqual(vals2);
  });
});
