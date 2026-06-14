import { motion } from 'framer-motion';
import { Music2, Github } from 'lucide-react';

export function Header() {
  return (
    <header className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/10">
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-3"
      >
        <div className="relative">
          <div className="absolute inset-0 rounded-xl bg-purple-500/30 blur-lg" />
          <div className="relative bg-gradient-to-br from-purple-500 to-cyan-500 rounded-xl p-2">
            <Music2 className="w-6 h-6 text-white" />
          </div>
        </div>
        <div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Algo Music Composer
          </h1>
          <p className="text-xs text-white/40 font-mono">music theory · procedural generation</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-4"
      >
        <a
          href="https://github.com/AgastyaTeja1"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-white/40 hover:text-white/80 transition-colors text-sm"
          aria-label="View on GitHub"
        >
          <Github className="w-4 h-4" />
          <span className="hidden sm:inline">GitHub</span>
        </a>

        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 py-1">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-white/60 font-mono">No API needed</span>
        </div>
      </motion.div>
    </header>
  );
}
