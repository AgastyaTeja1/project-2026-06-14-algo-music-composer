import { describe, it, expect } from 'vitest';
import { compose } from '../src/lib/composer';
import type { CompositionConfig, Genre } from '../src/types/music';

const BASE_CONFIG: CompositionConfig = {
  genre: 'lofi',
  keyRoot: 'C',
  scale: 'pentatonic_minor',
  bpm: 85,
  complexity: 0.5,
  measures: 4,
};

describe('compose', () => {
  it('returns a composition with notes', () => {
    const comp = compose(BASE_CONFIG, 42);
    expect(comp.notes.length).toBeGreaterThan(0);
  });

  it('sets totalBeats to measures * 4', () => {
    const comp = compose(BASE_CONFIG, 42);
    expect(comp.totalBeats).toBe(16);

    const comp8 = compose({ ...BASE_CONFIG, measures: 8 }, 42);
    expect(comp8.totalBeats).toBe(32);
  });

  it('sets loopMeasures correctly', () => {
    const comp = compose(BASE_CONFIG, 42);
    expect(comp.loopMeasures).toBe(4);
  });

  it('returns chordLabels matching measures', () => {
    const comp = compose(BASE_CONFIG, 42);
    expect(comp.chordLabels).toHaveLength(4);
  });

  it('all notes start within composition length', () => {
    const comp = compose(BASE_CONFIG, 42);
    for (const note of comp.notes) {
      expect(note.startBeat).toBeGreaterThanOrEqual(0);
      expect(note.startBeat).toBeLessThan(comp.totalBeats);
    }
  });

  it('all notes have positive duration', () => {
    const comp = compose(BASE_CONFIG, 42);
    for (const note of comp.notes) {
      expect(note.durationBeats).toBeGreaterThan(0);
    }
  });

  it('all notes have valid velocity (0-1)', () => {
    const comp = compose(BASE_CONFIG, 42);
    for (const note of comp.notes) {
      expect(note.velocity).toBeGreaterThan(0);
      expect(note.velocity).toBeLessThanOrEqual(1);
    }
  });

  it('all notes have a valid track type', () => {
    const validTracks = new Set(['melody', 'chords', 'bass', 'drums']);
    const comp = compose(BASE_CONFIG, 42);
    for (const note of comp.notes) {
      expect(validTracks.has(note.track)).toBe(true);
    }
  });

  it('includes melody notes', () => {
    const comp = compose(BASE_CONFIG, 42);
    const melodyNotes = comp.notes.filter((n) => n.track === 'melody');
    expect(melodyNotes.length).toBeGreaterThan(0);
  });

  it('includes bass notes', () => {
    const comp = compose(BASE_CONFIG, 42);
    const bassNotes = comp.notes.filter((n) => n.track === 'bass');
    expect(bassNotes.length).toBeGreaterThan(0);
  });

  it('is deterministic with the same seed', () => {
    const comp1 = compose(BASE_CONFIG, 777);
    const comp2 = compose(BASE_CONFIG, 777);
    expect(comp1.notes).toEqual(comp2.notes);
    expect(comp1.chordLabels).toEqual(comp2.chordLabels);
  });

  it('differs with a different seed', () => {
    const comp1 = compose(BASE_CONFIG, 1);
    const comp2 = compose(BASE_CONFIG, 2);
    const melodyBeats1 = comp1.notes.filter((n) => n.track === 'melody').map((n) => n.startBeat);
    const melodyBeats2 = comp2.notes.filter((n) => n.track === 'melody').map((n) => n.startBeat);
    // At least some notes should differ (not an exact match)
    expect(comp1.notes.map((n) => n.note).join()).not.toBe(
      comp2.notes.map((n) => n.note).join()
    );
    // Suppress unused variable warning
    void melodyBeats1;
    void melodyBeats2;
  });

  it('works for all genres', () => {
    const genres: Genre[] = ['lofi', 'jazz', 'classical', 'ambient', 'electronic', 'epic', 'funk'];
    for (const genre of genres) {
      const comp = compose({ ...BASE_CONFIG, genre }, 42);
      expect(comp.notes.length).toBeGreaterThan(0);
      expect(comp.chordLabels).toHaveLength(4);
    }
  });

  it('high complexity has more melody notes than low complexity', () => {
    const lowComp = compose({ ...BASE_CONFIG, complexity: 0.1 }, 42);
    const highComp = compose({ ...BASE_CONFIG, complexity: 0.95 }, 42);
    const lowMelody = lowComp.notes.filter((n) => n.track === 'melody').length;
    const highMelody = highComp.notes.filter((n) => n.track === 'melody').length;
    expect(highMelody).toBeGreaterThanOrEqual(lowMelody);
  });

  it('classical genre has no drum notes', () => {
    const comp = compose({ ...BASE_CONFIG, genre: 'classical' }, 42);
    const drums = comp.notes.filter((n) => n.track === 'drums');
    expect(drums).toHaveLength(0);
  });

  it('stores the config in the composition', () => {
    const comp = compose(BASE_CONFIG, 42);
    expect(comp.config).toEqual(BASE_CONFIG);
  });
});

describe('compose with different keys', () => {
  it('works in all 12 keys', () => {
    const keys = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
    for (const key of keys) {
      const comp = compose({ ...BASE_CONFIG, keyRoot: key }, 42);
      expect(comp.notes.length).toBeGreaterThan(0);
    }
  });
});
