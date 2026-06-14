import { motion, AnimatePresence } from 'framer-motion';
import type { Composition } from '../types/music';

interface ChordDisplayProps {
  composition: Composition | null;
  currentBeat: number;
}

export function ChordDisplay({ composition, currentBeat }: ChordDisplayProps) {
  if (!composition) return null;

  const currentMeasureIdx = Math.floor(currentBeat / 4) % composition.chordLabels.length;

  return (
    <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4">
      <h3 className="text-xs uppercase tracking-widest text-white/40 font-mono mb-3">
        Chord Progression
      </h3>
      <div className="flex gap-2 flex-wrap">
        {composition.chordLabels.map((label, idx) => (
          <AnimatePresence key={`${label}-${idx}`}>
            <motion.div
              animate={{
                scale: idx === currentMeasureIdx ? 1.08 : 1,
                opacity: idx === currentMeasureIdx ? 1 : 0.45,
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className={`px-4 py-2 rounded-xl font-mono font-bold text-sm transition-all
                ${idx === currentMeasureIdx
                  ? 'bg-gradient-to-r from-purple-500/30 to-cyan-500/30 border border-purple-400/50 text-white shadow-lg shadow-purple-500/20'
                  : 'bg-white/5 border border-white/10 text-white/50'
                }`}
            >
              {label}
            </motion.div>
          </AnimatePresence>
        ))}
      </div>
    </div>
  );
}
