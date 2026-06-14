import { useEffect, useRef } from 'react';
import type { Composition } from '../types/music';

interface PianoRollProps {
  composition: Composition | null;
  currentBeat: number;
  isPlaying: boolean;
}

const TRACK_COLORS: Record<string, string> = {
  melody: '#00d4ff',
  chords: '#a855f7',
  bass: '#f97316',
  drums: '#ec4899',
};

const MIDI_MIN = 36;
const MIDI_MAX = 84;
const MIDI_RANGE = MIDI_MAX - MIDI_MIN;

function noteToY(note: string, height: number): number {
  // Simple mapping: C4=60 → middle of roll
  const match = note.match(/^([A-G]#?)(-?\d+)$/);
  if (!match) return height / 2;

  const noteMap: Record<string, number> = {
    C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11,
  };
  const semitone = noteMap[match[1]] ?? 0;
  const octave = parseInt(match[2], 10);
  const midi = (octave + 1) * 12 + semitone;
  const clamped = Math.max(MIDI_MIN, Math.min(MIDI_MAX, midi));
  return height - ((clamped - MIDI_MIN) / MIDI_RANGE) * height;
}

const DRUM_Y_MAP: Record<string, number> = {
  kick: 0.92,
  snare: 0.78,
  hihat: 0.64,
  openhat: 0.56,
  clap: 0.70,
};

export function PianoRoll({ composition, currentBeat, isPlaying }: PianoRollProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      // Background
      ctx.fillStyle = '#0a0a14';
      ctx.fillRect(0, 0, width, height);

      // Grid lines (beat lines)
      if (composition) {
        const pxPerBeat = width / composition.totalBeats;
        for (let b = 0; b <= composition.totalBeats; b++) {
          const x = b * pxPerBeat;
          ctx.strokeStyle = b % 4 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)';
          ctx.lineWidth = b % 4 === 0 ? 1.5 : 0.5;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();

          // Measure number
          if (b % 4 === 0 && b < composition.totalBeats) {
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.fillText(`${b / 4 + 1}`, x + 3, 12);
          }
        }

        // Horizontal grid
        for (let row = 0; row < 8; row++) {
          const y = (row / 8) * height;
          ctx.strokeStyle = 'rgba(255,255,255,0.03)';
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Notes
        for (const note of composition.notes) {
          const color = TRACK_COLORS[note.track] ?? '#ffffff';
          const startX = (note.startBeat / composition.totalBeats) * width;
          const noteWidth = Math.max(2, (note.durationBeats / composition.totalBeats) * width - 1);

          let yPos: number;
          let noteHeight: number;

          if (note.track === 'drums') {
            yPos = (DRUM_Y_MAP[note.note] ?? 0.5) * height;
            noteHeight = 4;
          } else {
            const noteNames = note.note.split(',');
            // Draw each note in a chord separately
            for (const nn of noteNames) {
              const y = noteToY(nn.trim(), height);
              const nh = Math.max(3, height / MIDI_RANGE);
              ctx.globalAlpha = note.velocity * 0.9;
              ctx.fillStyle = color;
              ctx.shadowColor = color;
              ctx.shadowBlur = 6;
              ctx.beginPath();
              ctx.roundRect(startX, y - nh / 2, noteWidth, nh, 2);
              ctx.fill();
              ctx.shadowBlur = 0;
            }
            ctx.globalAlpha = 1;
            continue;
          }

          ctx.globalAlpha = note.velocity * 0.9;
          ctx.fillStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.roundRect(startX, yPos - noteHeight / 2, noteWidth, noteHeight, 1);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.globalAlpha = 1;
        }
      }

      // Playhead
      if (composition && (isPlaying || currentBeat > 0)) {
        const playheadX = (currentBeat / composition.totalBeats) * width;

        // Glow
        const grad = ctx.createLinearGradient(playheadX - 8, 0, playheadX + 8, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.15)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(playheadX - 8, 0, 16, height);

        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(playheadX, 0);
        ctx.lineTo(playheadX, height);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Track legend
      const tracks = [
        { label: 'Melody', color: TRACK_COLORS.melody },
        { label: 'Chords', color: TRACK_COLORS.chords },
        { label: 'Bass', color: TRACK_COLORS.bass },
        { label: 'Drums', color: TRACK_COLORS.drums },
      ];
      tracks.forEach(({ label, color }, i) => {
        const x = width - 200 + i * 50;
        const y = height - 14;
        ctx.fillStyle = color;
        ctx.fillRect(x, y - 5, 12, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = '9px JetBrains Mono, monospace';
        ctx.fillText(label, x, y + 6);
      });
    };

    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };

    const resizeObserver = new ResizeObserver(() => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
      draw();
    });

    resizeObserver.observe(canvas);
    animRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animRef.current);
      resizeObserver.disconnect();
    };
  }, [composition, currentBeat, isPlaying]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/10 bg-[#0a0a14]">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        aria-label="Piano roll visualization"
        role="img"
      />
      {!composition && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-white/30 font-mono text-sm">Press Play to compose</p>
        </div>
      )}
    </div>
  );
}
