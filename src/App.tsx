import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Header } from './components/Header';
import { Controls } from './components/Controls';
import { PianoRoll } from './components/PianoRoll';
import { Visualizer } from './components/Visualizer';
import { TransportBar } from './components/TransportBar';
import { ChordDisplay } from './components/ChordDisplay';
import type { CompositionConfig, Composition } from './types/music';
import { GENRE_DEFAULT_SCALE } from './types/music';
import { compose } from './lib/composer';
import { audioEngine } from './lib/audioEngine';

const DEFAULT_CONFIG: CompositionConfig = {
  genre: 'lofi',
  keyRoot: 'C',
  scale: 'pentatonic_minor',
  bpm: 85,
  complexity: 0.5,
  measures: 4,
};

type PlayState = 'stopped' | 'playing' | 'paused';

export default function App() {
  const [config, setConfig] = useState<CompositionConfig>(DEFAULT_CONFIG);
  const [composition, setComposition] = useState<Composition | null>(null);
  const [playState, setPlayState] = useState<PlayState>('stopped');
  const [currentBeat, setCurrentBeat] = useState(0);
  const [seed, setSeed] = useState<number>(Math.floor(Math.random() * 100000));
  const [audioReady, setAudioReady] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const configRef = useRef(config);
  configRef.current = config;

  // Rebuild composition whenever config or seed changes (but don't autoplay)
  useEffect(() => {
    const comp = compose(config, seed);
    setComposition(comp);
    setCurrentBeat(0);

    if (playState === 'playing' || playState === 'paused') {
      audioEngine.loadComposition(comp);
      if (playState === 'playing') {
        audioEngine.play();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, seed]);

  const handlePlay = useCallback(async () => {
    if (!composition) return;

    if (!audioReady) {
      await audioEngine.initialize({
        onStateChange: (s) => setPlayState(s as PlayState),
        onBeat: (beat) => setCurrentBeat(beat),
      });
      setAudioReady(true);
      audioEngine.loadComposition(composition);
    }

    if (playState === 'paused') {
      audioEngine.play();
    } else {
      audioEngine.loadComposition(composition);
      audioEngine.play();
    }
    setPlayState('playing');
  }, [composition, playState, audioReady]);

  const handlePause = useCallback(() => {
    audioEngine.pause();
    setPlayState('paused');
  }, []);

  const handleStop = useCallback(() => {
    audioEngine.stop();
    setPlayState('stopped');
    setCurrentBeat(0);
  }, []);

  const handleRegenerate = useCallback(() => {
    const newSeed = Math.floor(Math.random() * 100000);
    setSeed(newSeed);
    setCurrentBeat(0);
    showNotification('New composition generated');
  }, []);

  const handleConfigChange = useCallback((next: CompositionConfig) => {
    setConfig(next);
    // Auto-update scale when genre changes
    if (next.genre !== config.genre) {
      next = { ...next, scale: GENRE_DEFAULT_SCALE[next.genre] };
      setConfig(next);
    }
    setCurrentBeat(0);
  }, [config.genre]);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2000);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioEngine.dispose();
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-purple-900/20 rounded-full blur-3xl" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-cyan-900/15 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <Header />

      <main className="flex-1 flex flex-col gap-4 p-4 lg:p-6 overflow-hidden relative">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4 min-h-0">
          {/* Left: controls */}
          <Controls
            config={config}
            onChange={handleConfigChange}
            onRegenerate={handleRegenerate}
          />

          {/* Right: piano roll + visualizer */}
          <div className="flex flex-col gap-4 min-h-0">
            {/* Piano roll */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex-1 min-h-0"
              style={{ minHeight: '200px' }}
            >
              <PianoRoll
                composition={composition}
                currentBeat={currentBeat}
                isPlaying={playState === 'playing'}
              />
            </motion.div>

            {/* Waveform visualizer */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Visualizer isPlaying={playState === 'playing'} />
            </motion.div>

            {/* Chord display */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <ChordDisplay composition={composition} currentBeat={currentBeat} />
            </motion.div>
          </div>
        </div>

        {/* Transport bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <TransportBar
            isPlaying={playState === 'playing'}
            isPaused={playState === 'paused'}
            composition={composition}
            currentBeat={currentBeat}
            onPlay={handlePlay}
            onPause={handlePause}
            onStop={handleStop}
          />
        </motion.div>
      </main>

      {/* Toast notification */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="fixed bottom-24 left-1/2 px-4 py-2 rounded-full text-sm
              bg-white/10 backdrop-blur-xl border border-white/20 text-white/80"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
