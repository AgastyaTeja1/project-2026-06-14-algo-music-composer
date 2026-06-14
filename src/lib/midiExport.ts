import type { Composition } from '../types/music';
import { noteToMidi } from './musicTheory';

// DRUM_MIDI_MAP maps drum voices to General MIDI drum channel note numbers
const DRUM_MIDI_MAP: Record<string, number> = {
  kick: 36,
  snare: 38,
  hihat: 42,
  openhat: 46,
  clap: 39,
};

function writeVarLen(value: number): number[] {
  const bytes: number[] = [];
  let v = value;
  bytes.unshift(v & 0x7f);
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function writeUint32(value: number): number[] {
  return [(value >> 24) & 0xff, (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

function writeUint16(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff];
}

interface MidiEvent {
  tick: number;
  bytes: number[];
}

function buildTrackChunk(events: MidiEvent[]): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick);
  const trackBytes: number[] = [];
  let prevTick = 0;

  for (const ev of sorted) {
    const delta = ev.tick - prevTick;
    prevTick = ev.tick;
    trackBytes.push(...writeVarLen(delta), ...ev.bytes);
  }

  // End-of-track meta event
  trackBytes.push(0x00, 0xff, 0x2f, 0x00);

  const header = [0x4d, 0x54, 0x72, 0x6b, ...writeUint32(trackBytes.length)];
  return [...header, ...trackBytes];
}

/**
 * Export a Composition to a standard MIDI file (Format 1, multiple tracks).
 * Returns a Uint8Array ready for download.
 */
export function compositionToMidi(composition: Composition): Uint8Array {
  const { config, notes } = composition;
  const ppq = 480; // pulses per quarter note

  function beatsToTicks(beats: number): number {
    return Math.round(beats * ppq);
  }

  // Track 0: tempo track
  const bpm = config.bpm;
  const microsPerBeat = Math.round(60_000_000 / bpm);
  const tempoBytes = [
    (microsPerBeat >> 16) & 0xff,
    (microsPerBeat >> 8) & 0xff,
    microsPerBeat & 0xff,
  ];
  const tempoTrack = buildTrackChunk([
    { tick: 0, bytes: [0xff, 0x51, 0x03, ...tempoBytes] },
  ]);

  // Separate note tracks by type
  const melodyEvents: MidiEvent[] = [];
  const chordsEvents: MidiEvent[] = [];
  const bassEvents: MidiEvent[] = [];
  const drumEvents: MidiEvent[] = [];

  for (const sn of notes) {
    const startTick = beatsToTicks(sn.startBeat);
    const durationTick = Math.max(1, beatsToTicks(sn.durationBeats) - 5);
    const vel = Math.round(Math.min(127, sn.velocity * 127));

    if (sn.track === 'drums') {
      const drumNote = DRUM_MIDI_MAP[sn.note] ?? 42;
      drumEvents.push({ tick: startTick, bytes: [0x99, drumNote, vel] });
      drumEvents.push({ tick: startTick + durationTick, bytes: [0x89, drumNote, 0] });
      continue;
    }

    const channel = sn.track === 'melody' ? 0 : sn.track === 'chords' ? 1 : 2;
    const noteOn = channel === 0 ? 0x90 : channel === 1 ? 0x91 : 0x92;
    const noteOff = noteOn + 0x10;

    // Handle polychord notes (comma-separated)
    const noteNames = sn.note.split(',');
    for (const nn of noteNames) {
      let midiNum: number;
      try {
        midiNum = noteToMidi(nn.trim());
      } catch {
        continue;
      }
      midiNum = Math.max(0, Math.min(127, midiNum));

      const evList =
        sn.track === 'melody' ? melodyEvents : sn.track === 'chords' ? chordsEvents : bassEvents;

      evList.push({ tick: startTick, bytes: [noteOn, midiNum, vel] });
      evList.push({ tick: startTick + durationTick, bytes: [noteOff, midiNum, 0] });
    }
  }

  const melodyTrack = buildTrackChunk(melodyEvents);
  const chordsTrack = buildTrackChunk(chordsEvents);
  const bassTrack = buildTrackChunk(bassEvents);
  const drumTrack = buildTrackChunk(drumEvents);

  const numTracks = 5; // tempo + 4 instrument tracks
  const header = [
    0x4d, 0x54, 0x68, 0x64, // "MThd"
    ...writeUint32(6), // header length
    ...writeUint16(1), // format 1
    ...writeUint16(numTracks),
    ...writeUint16(ppq),
  ];

  const allBytes = [
    ...header,
    ...tempoTrack,
    ...melodyTrack,
    ...chordsTrack,
    ...bassTrack,
    ...drumTrack,
  ];

  return new Uint8Array(allBytes);
}

export function downloadMidi(composition: Composition, filename = 'composition.mid'): void {
  const data = compositionToMidi(composition);
  const blob = new Blob([data.buffer as ArrayBuffer], { type: 'audio/midi' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
