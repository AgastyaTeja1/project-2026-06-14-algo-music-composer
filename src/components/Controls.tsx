import { motion } from 'framer-motion';
import { Shuffle } from 'lucide-react';
import type { CompositionConfig, Genre, NoteName, ScaleType } from '../types/music';
import { GENRE_LABELS, SCALE_LABELS, GENRE_DEFAULT_SCALE } from '../types/music';
import { NOTE_NAMES } from '../lib/musicTheory';

interface ControlsProps {
  config: CompositionConfig;
  onChange: (next: CompositionConfig) => void;
  onRegenerate: () => void;
}

const GENRES: Genre[] = ['lofi', 'jazz', 'classical', 'ambient', 'electronic', 'epic', 'funk'];
const SCALES: ScaleType[] = [
  'major',
  'minor',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'pentatonic_major',
  'pentatonic_minor',
  'blues',
];

const GENRE_COLORS: Record<Genre, string> = {
  lofi: 'from-amber-500 to-orange-600',
  jazz: 'from-blue-500 to-indigo-600',
  classical: 'from-emerald-500 to-teal-600',
  ambient: 'from-violet-500 to-purple-600',
  electronic: 'from-cyan-500 to-blue-600',
  epic: 'from-red-500 to-rose-600',
  funk: 'from-yellow-500 to-amber-600',
};

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-xs text-white/60 uppercase tracking-wider font-mono">{label}</span>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-full">
          {format ? format(value) : value}
        </span>
      </div>
      <div className="relative">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-1.5 appearance-none rounded-full cursor-pointer
            bg-white/10
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-4
            [&::-webkit-slider-thumb]:h-4
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:bg-gradient-to-r
            [&::-webkit-slider-thumb]:from-cyan-400
            [&::-webkit-slider-thumb]:to-purple-400
            [&::-webkit-slider-thumb]:shadow-lg
            [&::-webkit-slider-thumb]:cursor-grab
            [&::-webkit-slider-thumb]:active:cursor-grabbing"
          aria-label={label}
        />
      </div>
    </div>
  );
}

export function Controls({ config, onChange, onRegenerate }: ControlsProps) {
  const set = <K extends keyof CompositionConfig>(key: K, value: CompositionConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  return (
    <motion.aside
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }}
      className="flex flex-col gap-5 h-full overflow-y-auto pr-1"
      aria-label="Composition controls"
    >
      {/* Genre */}
      <section className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-white/40 font-mono">Genre</h2>
        <div className="grid grid-cols-2 gap-2">
          {GENRES.map((g) => (
            <motion.button
              key={g}
              onClick={() => {
                set('genre', g);
                set('scale', GENRE_DEFAULT_SCALE[g]);
              }}
              whileTap={{ scale: 0.95 }}
              className={`relative overflow-hidden rounded-xl px-3 py-2.5 text-xs font-semibold transition-all
                ${config.genre === g
                  ? 'text-white shadow-lg ring-1 ring-white/20'
                  : 'text-white/50 hover:text-white/80 bg-white/5 hover:bg-white/10'
                }`}
              aria-pressed={config.genre === g}
            >
              {config.genre === g && (
                <span
                  className={`absolute inset-0 bg-gradient-to-r ${GENRE_COLORS[g]} opacity-80`}
                />
              )}
              <span className="relative">{GENRE_LABELS[g]}</span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Key */}
      <section className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-white/40 font-mono">Key</h2>
        <div className="grid grid-cols-6 gap-1.5">
          {NOTE_NAMES.map((note) => (
            <motion.button
              key={note}
              onClick={() => set('keyRoot', note as NoteName)}
              whileTap={{ scale: 0.9 }}
              className={`rounded-lg py-1.5 text-xs font-mono font-bold transition-all
                ${config.keyRoot === note
                  ? 'bg-gradient-to-b from-cyan-500 to-blue-600 text-white shadow-lg shadow-cyan-500/30'
                  : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/80'
                }`}
              aria-pressed={config.keyRoot === note}
            >
              {note}
            </motion.button>
          ))}
        </div>
      </section>

      {/* Scale */}
      <section className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
        <h2 className="text-xs uppercase tracking-widest text-white/40 font-mono">Scale</h2>
        <select
          value={config.scale}
          onChange={(e) => set('scale', e.target.value as ScaleType)}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white/80
            focus:outline-none focus:ring-2 focus:ring-cyan-500/50 cursor-pointer"
          aria-label="Scale type"
        >
          {SCALES.map((s) => (
            <option key={s} value={s} className="bg-slate-900">
              {SCALE_LABELS[s]}
            </option>
          ))}
        </select>
      </section>

      {/* Sliders */}
      <section className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
        <h2 className="text-xs uppercase tracking-widest text-white/40 font-mono">Parameters</h2>

        <Slider
          label="Tempo"
          value={config.bpm}
          min={50}
          max={180}
          step={1}
          onChange={(v) => set('bpm', v)}
          format={(v) => `${v} BPM`}
        />

        <Slider
          label="Complexity"
          value={config.complexity}
          min={0}
          max={1}
          step={0.05}
          onChange={(v) => set('complexity', v)}
          format={(v) => {
            if (v < 0.35) return 'Simple';
            if (v < 0.65) return 'Medium';
            return 'Complex';
          }}
        />

        <Slider
          label="Measures"
          value={config.measures}
          min={4}
          max={8}
          step={4}
          onChange={(v) => set('measures', v)}
          format={(v) => `${v} bars`}
        />
      </section>

      {/* Regenerate */}
      <motion.button
        onClick={onRegenerate}
        whileTap={{ scale: 0.97 }}
        className="relative overflow-hidden rounded-2xl p-4 font-semibold text-white
          bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-600
          shadow-lg shadow-purple-500/30
          hover:shadow-purple-500/50 transition-shadow
          active:scale-95 transition-all"
        aria-label="Regenerate composition"
      >
        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent
          animate-shimmer bg-[length:200%_100%]" />
        <span className="relative flex items-center justify-center gap-2">
          <Shuffle className="w-4 h-4" />
          Regenerate
        </span>
      </motion.button>
    </motion.aside>
  );
}
