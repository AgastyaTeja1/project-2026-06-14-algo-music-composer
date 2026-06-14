import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Square, Download, Music } from 'lucide-react';
import type { Composition } from '../types/music';
import { downloadMidi } from '../lib/midiExport';

interface TransportBarProps {
  isPlaying: boolean;
  isPaused: boolean;
  composition: Composition | null;
  currentBeat: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
}

export function TransportBar({
  isPlaying,
  isPaused,
  composition,
  currentBeat,
  onPlay,
  onPause,
  onStop,
}: TransportBarProps) {
  const totalBeats = composition?.totalBeats ?? 1;
  const progress = Math.min(1, currentBeat / totalBeats);
  const currentMeasure = Math.floor(currentBeat / 4) + 1;
  const totalMeasures = composition?.loopMeasures ?? 0;
  const beat = (Math.floor(currentBeat) % 4) + 1;

  const handleExport = () => {
    if (!composition) return;
    const genre = composition.config.genre;
    const key = composition.config.keyRoot;
    downloadMidi(composition, `${genre}-${key}-composition.mid`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-4"
    >
      {/* Progress bar */}
      <div className="relative mb-4 h-1.5 bg-white/10 rounded-full overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full"
          style={{ width: `${progress * 100}%` }}
          transition={{ duration: 0 }}
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        {/* Time display */}
        <div className="font-mono text-sm text-white/60 min-w-[80px]">
          {composition ? (
            <span>
              <span className="text-white/90">{currentMeasure}</span>
              <span className="text-white/30">/</span>
              <span>{totalMeasures}</span>
              <span className="ml-2 text-white/40 text-xs">beat {beat}</span>
            </span>
          ) : (
            <span className="text-white/30">–/–</span>
          )}
        </div>

        {/* Transport buttons */}
        <div className="flex items-center gap-3">
          <motion.button
            onClick={onStop}
            whileTap={{ scale: 0.9 }}
            disabled={!composition}
            className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white
              transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Stop"
          >
            <Square className="w-4 h-4" fill="currentColor" />
          </motion.button>

          <motion.button
            onClick={isPlaying ? onPause : onPlay}
            whileTap={{ scale: 0.92 }}
            className="relative px-8 py-3 rounded-xl font-semibold text-white overflow-hidden
              bg-gradient-to-r from-cyan-500 to-purple-600
              shadow-lg shadow-cyan-500/30 hover:shadow-cyan-500/50
              transition-shadow active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
            disabled={!composition && !isPlaying}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={isPlaying ? 'pause' : 'play'}
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-2"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" fill="currentColor" />
                    Pause
                  </>
                ) : isPaused ? (
                  <>
                    <Play className="w-4 h-4" fill="currentColor" />
                    Resume
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" fill="currentColor" />
                    Play
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>

        {/* Right: chord info + export */}
        <div className="flex items-center gap-3 min-w-[80px] justify-end">
          {composition && (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentMeasure}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="flex items-center gap-1.5"
              >
                <Music className="w-3 h-3 text-purple-400" />
                <span className="font-mono text-sm text-purple-300">
                  {composition.chordLabels[(currentMeasure - 1) % composition.chordLabels.length]}
                </span>
              </motion.div>
            </AnimatePresence>
          )}

          <motion.button
            onClick={handleExport}
            whileTap={{ scale: 0.92 }}
            disabled={!composition}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold
              bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white
              transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            title="Export MIDI"
            aria-label="Export as MIDI file"
          >
            <Download className="w-3.5 h-3.5" />
            MIDI
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
