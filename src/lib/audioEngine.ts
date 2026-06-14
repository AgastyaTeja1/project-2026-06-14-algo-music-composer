import * as Tone from 'tone';
import type { Composition, ScheduledNote } from '../types/music';

type PlaybackState = 'stopped' | 'playing' | 'paused';

interface AudioEngineCallbacks {
  onStateChange?: (state: PlaybackState) => void;
  onBeat?: (beat: number) => void;
}

const DRUM_FREQ_MAP: Record<string, number> = {
  kick: 50,
  snare: 200,
  hihat: 8000,
  openhat: 6000,
  clap: 1500,
};

export class AudioEngine {
  private melSynth: Tone.Synth | null = null;
  private chordSynth: Tone.PolySynth | null = null;
  private bassSynth: Tone.MonoSynth | null = null;
  private kickSynth: Tone.MembraneSynth | null = null;
  private metalSynth: Tone.MetalSynth | null = null;
  private noiseSynth: Tone.NoiseSynth | null = null;

  private parts: Tone.Part[] = [];
  private beatLoop: Tone.Loop | null = null;
  private analyser: Tone.Analyser | null = null;

  private state: PlaybackState = 'stopped';
  private callbacks: AudioEngineCallbacks = {};
  private initialized = false;

  async initialize(callbacks: AudioEngineCallbacks = {}): Promise<void> {
    if (this.initialized) return;
    this.callbacks = callbacks;

    await Tone.start();

    // Melody: warm sine with slight vibrato
    this.melSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.1, sustain: 0.7, release: 0.5 },
    });

    // Chords: soft pad
    this.chordSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.1, decay: 0.2, sustain: 0.8, release: 1.2 },
    });

    // Bass: punchy mono synth
    this.bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.01, decay: 0.15, sustain: 0.5, release: 0.3 },
      filterEnvelope: { attack: 0.01, decay: 0.1, sustain: 0.2, release: 0.2, baseFrequency: 200, octaves: 2 },
    });

    // Drums
    this.kickSynth = new Tone.MembraneSynth({
      pitchDecay: 0.07,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.4, sustain: 0.01, release: 0.1 },
    });

    this.metalSynth = new Tone.MetalSynth({
      envelope: { attack: 0.001, decay: 0.05, release: 0.01 },
      harmonicity: 5.1,
      modulationIndex: 32,
      resonance: 4000,
      octaves: 1.5,
    });

    this.noiseSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.1, sustain: 0, release: 0.05 },
    });

    // Analyser for visualization
    this.analyser = new Tone.Analyser('waveform', 512);

    // Routing with gain staging
    const melGain = new Tone.Gain(0.7);
    const chordGain = new Tone.Gain(0.35);
    const bassGain = new Tone.Gain(0.65);
    const drumGain = new Tone.Gain(0.55);

    const limiter = new Tone.Limiter(-3);

    this.melSynth.connect(melGain);
    this.chordSynth.connect(chordGain);
    this.bassSynth.connect(bassGain);
    this.kickSynth.connect(drumGain);
    this.metalSynth.connect(drumGain);
    this.noiseSynth.connect(drumGain);

    melGain.connect(limiter);
    chordGain.connect(limiter);
    bassGain.connect(limiter);
    drumGain.connect(limiter);
    limiter.connect(this.analyser);
    limiter.toDestination();

    this.initialized = true;
  }

  loadComposition(composition: Composition): void {
    this.stop();
    this.clearParts();

    if (!this.initialized) return;

    const loopEnd = `${composition.loopMeasures}m`;
    Tone.getTransport().bpm.value = composition.config.bpm;

    const melodyNotes: ScheduledNote[] = [];
    const chordNotes: ScheduledNote[] = [];
    const bassNotes: ScheduledNote[] = [];
    const drumNotes: ScheduledNote[] = [];

    for (const note of composition.notes) {
      switch (note.track) {
        case 'melody': melodyNotes.push(note); break;
        case 'chords': chordNotes.push(note); break;
        case 'bass': bassNotes.push(note); break;
        case 'drums': drumNotes.push(note); break;
      }
    }

    if (this.melSynth && melodyNotes.length > 0) {
      const part = new Tone.Part((time, note: ScheduledNote) => {
        this.melSynth?.triggerAttackRelease(
          note.note,
          `${note.durationBeats * 60 / Tone.getTransport().bpm.value}s`,
          time,
          note.velocity
        );
      }, melodyNotes.map((n) => ({ time: `${Math.floor(n.startBeat / 4)}m:${n.startBeat % 4}`, ...n })));
      part.loop = true;
      part.loopEnd = loopEnd;
      this.parts.push(part);
    }

    if (this.chordSynth && chordNotes.length > 0) {
      const part = new Tone.Part((time, note: ScheduledNote) => {
        const notes = note.note.split(',').map((n) => n.trim());
        const dur = `${note.durationBeats * 60 / Tone.getTransport().bpm.value}s`;
        this.chordSynth?.triggerAttackRelease(notes, dur, time, note.velocity);
      }, chordNotes.map((n) => ({ time: `${Math.floor(n.startBeat / 4)}m:${n.startBeat % 4}`, ...n })));
      part.loop = true;
      part.loopEnd = loopEnd;
      this.parts.push(part);
    }

    if (this.bassSynth && bassNotes.length > 0) {
      const part = new Tone.Part((time, note: ScheduledNote) => {
        const dur = `${note.durationBeats * 60 / Tone.getTransport().bpm.value}s`;
        this.bassSynth?.triggerAttackRelease(note.note, dur, time, note.velocity);
      }, bassNotes.map((n) => ({ time: `${Math.floor(n.startBeat / 4)}m:${n.startBeat % 4}`, ...n })));
      part.loop = true;
      part.loopEnd = loopEnd;
      this.parts.push(part);
    }

    if (drumNotes.length > 0) {
      const part = new Tone.Part((time, note: ScheduledNote) => {
        this.triggerDrum(note.note, note.velocity, time);
      }, drumNotes.map((n) => ({ time: `${Math.floor(n.startBeat / 4)}m:${n.startBeat % 4}`, ...n })));
      part.loop = true;
      part.loopEnd = loopEnd;
      this.parts.push(part);
    }

    // Beat counter for UI
    let lastBeat = -1;
    this.beatLoop = new Tone.Loop((time) => {
      const beat = Math.floor(Tone.getTransport().ticks / Tone.getTransport().PPQ) % composition.totalBeats;
      Tone.getDraw().schedule(() => {
        if (beat !== lastBeat) {
          lastBeat = beat;
          this.callbacks.onBeat?.(beat);
        }
      }, time);
    }, '16n');
  }

  private triggerDrum(voice: string, velocity: number, time: number): void {
    const freq = DRUM_FREQ_MAP[voice] ?? 200;
    switch (voice) {
      case 'kick':
        this.kickSynth?.triggerAttackRelease(freq, '8n', time, velocity);
        break;
      case 'snare':
        this.noiseSynth?.triggerAttackRelease('16n', time, velocity * 0.8);
        break;
      case 'hihat':
        this.metalSynth?.triggerAttackRelease(freq, '32n', time, velocity * 0.5);
        break;
      case 'openhat':
        this.metalSynth?.triggerAttackRelease(freq, '8n', time, velocity * 0.45);
        break;
      case 'clap':
        this.noiseSynth?.triggerAttackRelease('8n', time, velocity * 0.9);
        break;
    }
  }

  play(): void {
    if (!this.initialized) return;
    for (const part of this.parts) part.start(0);
    this.beatLoop?.start(0);
    Tone.getTransport().start();
    this.setState('playing');
  }

  pause(): void {
    Tone.getTransport().pause();
    this.setState('paused');
  }

  stop(): void {
    Tone.getTransport().stop();
    Tone.getTransport().position = 0;
    this.setState('stopped');
  }

  setBpm(bpm: number): void {
    Tone.getTransport().bpm.value = bpm;
  }

  getAnalyserData(): Float32Array | null {
    if (!this.analyser) return null;
    return this.analyser.getValue() as Float32Array;
  }

  getState(): PlaybackState {
    return this.state;
  }

  private setState(s: PlaybackState): void {
    this.state = s;
    this.callbacks.onStateChange?.(s);
  }

  private clearParts(): void {
    for (const part of this.parts) {
      part.stop();
      part.dispose();
    }
    this.parts = [];
    this.beatLoop?.stop();
    this.beatLoop?.dispose();
    this.beatLoop = null;
    Tone.getTransport().cancel();
  }

  dispose(): void {
    this.stop();
    this.clearParts();
    this.melSynth?.dispose();
    this.chordSynth?.dispose();
    this.bassSynth?.dispose();
    this.kickSynth?.dispose();
    this.metalSynth?.dispose();
    this.noiseSynth?.dispose();
    this.analyser?.dispose();
    this.initialized = false;
  }
}

// Singleton
export const audioEngine = new AudioEngine();
