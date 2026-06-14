# Algo Music Composer 🎵

![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=white)
![Tone.js](https://img.shields.io/badge/Tone.js-14.7-FF6B6B?logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.1-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38BDF8?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/Tests-49%20passing-22C55E?logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-A855F7)

> **Algorithmically compose endless original music** — pick a mood, key, and genre to generate melodies, harmonies, bass lines, and drum patterns in real-time using music theory rules. Export to MIDI. No API keys, no servers, all in-browser.

---

## Problem Statement

Most people lack the knowledge or time to compose original music. Professional DAWs are complex and expensive. AI music tools are opaque, require subscriptions, and don't teach you anything.

**Algo Music Composer** takes a different approach: it uses classical music theory — scales, chord progressions, voice leading, rhythmic templates — to algorithmically generate complete, listenable compositions directly in your browser. Every composition is unique, reproducible (via seeds), and exportable to MIDI so you can continue editing in any DAW.

The goal is both enjoyment and education: you can see exactly *why* the notes sound good (they follow real music theory rules) and adjust every parameter to explore different sonic territories.

---

## Features

- 🎼 **7 Genre Presets** — Lo-fi Hip-hop, Jazz, Classical, Ambient, Electronic, Epic/Cinematic, Funk, each with characteristic chord progressions, rhythms, and melodic patterns
- 🎹 **4-Track Composition** — Simultaneous melody, chord pads, bass line, and drum pattern generated from music theory rules
- 🔑 **12 Keys × 9 Scales** — Any key (C through B) with Major, Minor, Dorian, Phrygian, Lydian, Mixolydian, Pentatonic Major/Minor, Blues
- 🎲 **Seeded Randomness** — Deterministic generation: same seed = same composition every time. Randomize for infinite variation
- 🎛️ **Real-time Parameters** — Adjust BPM (50–180), complexity (simple → complex), and loop length (4 or 8 bars)
- 🖥️ **Piano Roll Visualization** — Color-coded note display with animated playhead showing all 4 tracks
- 📊 **Waveform Visualizer** — Live audio waveform with chromatic color cycling during playback
- 🎸 **Live Chord Display** — Current chord label highlighted in real-time as music plays
- 💾 **MIDI Export** — Download as standard MIDI (Format 1, 4 tracks) compatible with any DAW
- 🎨 **Glassmorphism UI** — Dark mode with frosted glass panels, gradient accents, and smooth Framer Motion animations
- 📱 **Mobile Responsive** — Works on phones, tablets, and desktops (320px to 4K)

---

## Tech Stack

| Technology | Purpose | Why Chosen |
|---|---|---|
| **React 18** | UI framework | Concurrent features, hooks, efficient re-renders |
| **TypeScript 5** (strict) | Language | Catches music theory bugs at compile time |
| **Tone.js 14** | Audio synthesis | Web Audio API abstraction with precise scheduling |
| **Vite 5** | Build tool | Lightning fast HMR, optimized production builds |
| **Tailwind CSS 3** | Styling | Utility-first, no CSS runtime overhead |
| **Framer Motion 11** | Animations | Declarative, physics-based UI animations |
| **Vitest 1** | Testing | Native ESM, fast, Vite-integrated test runner |
| **nginx** | Production serving | SPA routing, static asset caching, gzip |
| **Docker** | Containerization | Zero-dependency deployment |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (React App)                      │
│                                                             │
│  ┌─────────────┐    ┌──────────────────────────────────┐   │
│  │  Controls   │    │            PianoRoll              │   │
│  │  (Config)   │───▶│     (Canvas - 4 track view)      │   │
│  └─────────────┘    └──────────────────────────────────┘   │
│         │                        │                          │
│         ▼                        ▼                          │
│  ┌─────────────────────────────────────────┐               │
│  │            composer.ts                  │               │
│  │  ┌──────────────┐  ┌─────────────────┐ │               │
│  │  │ musicTheory  │  │  Drum patterns  │ │               │
│  │  │  - Scales    │  │  Chord progrn.  │ │               │
│  │  │  - Chords    │  │  Melody engine  │ │               │
│  │  └──────────────┘  └─────────────────┘ │               │
│  └──────────────┬──────────────────────────┘               │
│                 │ Composition                               │
│                 ▼                                           │
│  ┌─────────────────────────────────────────┐               │
│  │           audioEngine.ts                │               │
│  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌───────┐ │               │
│  │  │ Mel  │ │Chord │ │ Bass │ │ Drums │ │               │
│  │  │Synth │ │Poly  │ │Mono  │ │Membr. │ │               │
│  │  └──────┘ └──────┘ └──────┘ └───────┘ │               │
│  │         Tone.Transport (BPM clock)      │               │
│  │         Tone.Analyser → Visualizer      │               │
│  └─────────────────────────────────────────┘               │
│                                                             │
│  ┌─────────────────────────────────────────┐               │
│  │           midiExport.ts                 │               │
│  │   Uint8Array → MIDI Format 1 → Download │               │
│  └─────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────┘
```

---

## Project Structure

```
project-2026-06-14-algo-music-composer/
├── index.html                   # HTML entry point, Google Fonts
├── package.json                 # Dependencies and scripts
├── vite.config.ts               # Vite + Vitest configuration
├── tsconfig.json                # TypeScript strict mode config
├── tsconfig.node.json           # TypeScript for Vite config
├── tailwind.config.js           # Custom theme: melody/chords/bass/drums colors
├── postcss.config.js            # Autoprefixer
├── .eslintrc.cjs                # ESLint with TypeScript + React rules
├── .prettierrc                  # Prettier formatting rules
├── .env.example                 # Environment variable documentation
├── .gitignore                   # Standard ignores
├── Dockerfile                   # Multi-stage: deps → build → nginx
├── Dockerfile.dev               # Development image with hot reload
├── nginx.conf                   # SPA routing, CSP headers, gzip
├── docker-compose.yml           # Production: port 3000
├── docker-compose.dev.yml       # Development: port 5173 with volumes
│
├── src/
│   ├── main.tsx                 # React DOM entry point
│   ├── App.tsx                  # Root component: state, audio, config
│   ├── index.css                # Tailwind directives + scrollbar styles
│   │
│   ├── types/
│   │   └── music.ts             # All TypeScript interfaces and union types
│   │
│   ├── lib/
│   │   ├── musicTheory.ts       # Scale intervals, MIDI conversion, chord labels, seeded RNG
│   │   ├── composer.ts          # Algorithmic composition engine (7 genres × 4 tracks)
│   │   ├── audioEngine.ts       # Tone.js wrapper: synths, scheduling, analyser
│   │   └── midiExport.ts        # MIDI Format 1 binary writer
│   │
│   └── components/
│       ├── Header.tsx           # App title, GitHub link, status badge
│       ├── Controls.tsx         # Genre grid, key picker, scale select, sliders
│       ├── PianoRoll.tsx        # Canvas: note rectangles, playhead, legend
│       ├── Visualizer.tsx       # Canvas: waveform with color cycling
│       ├── TransportBar.tsx     # Play/Pause/Stop, progress bar, chord display, MIDI export
│       └── ChordDisplay.tsx     # Animated chord progression cards
│
└── tests/
    ├── musicTheory.test.ts      # 32 tests for music theory utilities
    └── composer.test.ts         # 17 tests for composition engine
```

---

## Quick Start (Docker)

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-14-algo-music-composer.git
cd project-2026-06-14-algo-music-composer

cp .env.example .env

docker-compose up -d
```

Open **http://localhost:3000** → click Play → music starts immediately.

---

## Local Development Setup

### Prerequisites

- Node.js 20+ (`node --version`)
- npm 9+ (`npm --version`)

### Install

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-14-algo-music-composer.git
cd project-2026-06-14-algo-music-composer
npm install
```

### Run

```bash
npm run dev
# → http://localhost:5173
```

### Test

```bash
npm test           # Run once
npm run test:watch # Watch mode
```

### Build

```bash
npm run build      # TypeScript check + Vite build → dist/
npm run preview    # Preview production build locally
```

### Lint & Format

```bash
npm run lint       # ESLint with zero warnings policy
npm run format     # Prettier
```

---

## Environment Variables

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| *(none)* | — | — | App runs entirely client-side. No env vars needed. | — |

A future `VITE_SAMPLE_CDN_URL` could point to audio sample packs for higher-quality synthesis. See `.env.example`.

---

## How the Composition Engine Works

### 1. Chord Progressions

Each genre has 2 progression templates defined as `ChordDef[]`:

```typescript
// Each chord: rootOffset (semitones from key) + interval pattern
{ rootOffset: 0,  intervals: [0, 3, 7, 10] }  // im7  (minor 7th on root)
{ rootOffset: 8,  intervals: [0, 4, 7, 11] }  // VImaj7
{ rootOffset: 3,  intervals: [0, 4, 7, 11] }  // IIImaj7
{ rootOffset: 10, intervals: [0, 4, 7, 10] }  // VII7
```

### 2. Melody Generation

The melody uses a **weighted random walk** on scale notes:

- Start on the tonic third for a bright opening
- Each step: move up or down 1–2 positions in the scale
- Occasional leaps (3–4 positions) when complexity > 0.6
- Notes clamped to MIDI 60–80 (comfortable melodic range)
- Rhythm templates are genre-specific (jazz uses swing 8ths, lo-fi uses sparse half-notes)

### 3. Bass Line

Follows chord roots + 5ths. Genre-specific:
- **Funk**: syncopated 16th-note patterns with ghost notes
- **Electronic**: driving 8th-note ostinato
- **Ambient**: whole-note pads
- **Default**: root on beat 1, fifth on beat 3

### 4. Chord Voicing

Chords are voiced for the piano range (C3–G5). 4-note chords get the fourth note voiced up an octave to avoid muddiness in the low-mids.

### 5. Drum Patterns

Genre-appropriate patterns with velocities:
- **Electronic**: 4-on-the-floor kick, closed hi-hats on 8ths
- **Funk**: syncopated kick, snare on 2 & 4
- **Jazz**: ride cymbal pattern, ghost snares
- **Classical / Ambient**: no drums

---

## Music Theory Reference

### Scales Used

| Scale | Intervals (semitones from root) |
|---|---|
| Major | 0, 2, 4, 5, 7, 9, 11 |
| Natural Minor | 0, 2, 3, 5, 7, 8, 10 |
| Dorian | 0, 2, 3, 5, 7, 9, 10 |
| Phrygian | 0, 1, 3, 5, 7, 8, 10 |
| Lydian | 0, 2, 4, 6, 7, 9, 11 |
| Mixolydian | 0, 2, 4, 5, 7, 9, 10 |
| Pentatonic Major | 0, 2, 4, 7, 9 |
| Pentatonic Minor | 0, 3, 5, 7, 10 |
| Blues | 0, 3, 5, 6, 7, 10 |

### Chord Types

| Symbol | Intervals |
|---|---|
| Major (no suffix) | 0, 4, 7 |
| Minor (m) | 0, 3, 7 |
| Diminished (dim) | 0, 3, 6 |
| Dominant 7th (7) | 0, 4, 7, 10 |
| Major 7th (maj7) | 0, 4, 7, 11 |
| Minor 7th (m7) | 0, 3, 7, 10 |
| Half-diminished (ø7) | 0, 3, 6, 10 |

---

## MIDI Export Format

The exported file is a **standard MIDI Format 1** file (multi-track):

| Track | Channel | Contents |
|---|---|---|
| Track 0 | — | Tempo event (BPM) |
| Track 1 | 0 | Melody |
| Track 2 | 1 | Chords |
| Track 3 | 2 | Bass |
| Track 4 | 9 | Drums (GM drum map) |

**Drum MIDI note map:**

| Voice | GM Note |
|---|---|
| Kick | 36 (Bass Drum 1) |
| Snare | 38 (Acoustic Snare) |
| Hi-hat (closed) | 42 |
| Hi-hat (open) | 46 |
| Clap | 39 (Hand Clap) |

Import the `.mid` file into Logic Pro, Ableton Live, GarageBand, FL Studio, REAPER, etc.

---

## Deployment

### Railway

```bash
railway login
railway init
railway up
```

Railway auto-detects the `Dockerfile` and deploys. Set no environment variables — none are needed.

### Fly.io

```bash
fly launch --name algo-music-composer
fly deploy
```

### DigitalOcean App Platform

1. Connect your GitHub repo
2. Select "Dockerfile" as build method
3. Set HTTP port to 80
4. Deploy

### VPS / Self-hosted

```bash
# On your server
docker pull ghcr.io/agastyateja1/project-2026-06-14-algo-music-composer
docker run -d -p 80:80 --restart unless-stopped ghcr.io/agastyateja1/project-2026-06-14-algo-music-composer

# Or build locally
git clone ...
docker-compose up -d  # → http://your-server:3000
```

---

## Design System

### Color Palette

| Token | Hex | Used For |
|---|---|---|
| `melody` | `#00d4ff` | Melody notes in piano roll |
| `chords` | `#a855f7` | Chord notes |
| `bass` | `#f97316` | Bass notes |
| `drums` | `#ec4899` | Drum events |
| Background | `#020617` | App background (slate-950) |
| Accent gradient | cyan → purple → pink | CTAs, titles, active states |

### Design Trends Implemented

1. **Glassmorphism** — All panels use `backdrop-blur-xl bg-white/5 border border-white/10` for a frosted glass look over the gradient background
2. **Motion UI** — Framer Motion powers page entry animations (staggered delays), active chord card transitions (spring physics), play/pause button icon swaps, and toast notifications
3. **Micro-interactions** — `whileTap={{ scale: 0.9 }}` on every button, hover color shifts on key buttons, shimmer animation on the Regenerate CTA
4. **Gradient accents** — Title text uses a 3-stop gradient, Play button uses gradient background, active genre badges use per-genre gradient fills
5. **Dark mode** — Full dark UI with carefully chosen opacity levels for depth without eye strain
6. **Neubrutalism elements** — Genre buttons use bold gradient fills and white ring borders when active; transport controls use high-contrast whites against the dark background

### Typography

- **Inter** — UI labels, body text
- **JetBrains Mono** — All code-like values (BPM numbers, note names, beat counters, chord labels)

---

## Performance

- **No server round-trips** — All synthesis and generation runs in-browser. Zero latency.
- **Seeded RNG** — Composition generation is O(n × measures). Negligible CPU cost.
- **Canvas rendering** — Piano roll and waveform use `requestAnimationFrame` with `ResizeObserver` for adaptive DPI scaling.
- **Tone.js scheduling** — Notes are scheduled ahead of time using the Web Audio clock for sample-accurate timing (no jitter).
- **Bundle size** — ~560 KB minified (Tone.js is ~350 KB). Gzip reduces to ~160 KB.
- **Production build** — nginx serves with `Cache-Control: immutable` for JS/CSS assets.

---

## Security

- **No user data collected** — Everything runs client-side. Nothing is sent to any server.
- **CSP headers** — nginx serves a strict Content Security Policy. Inline scripts are forbidden.
- **Security headers** — `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- **No external API calls** — The app never makes network requests after initial page load.
- **MIDI export** — Files are generated as in-memory `ArrayBuffer` and downloaded via object URL, never uploaded anywhere.

---

## Known Limitations

- **AudioContext gesture requirement** — Browsers require a user gesture before audio can start. The first Play click initializes the audio engine.
- **Melody quality** — The melody generation uses a weighted random walk; it doesn't use traditional counterpoint rules. Results are pleasant but occasionally have awkward leaps.
- **No sample-based synthesis** — All sounds are synthesized (oscillators, noise). High-quality sampled instruments would sound more realistic.
- **MIDI channel 10 drums** — Exported drums use General MIDI channel 10 conventions; some DAWs may require manual mapping.
- **Mobile playback** — iOS Safari may cut audio after app backgrounding (OS-level restriction).
- **Single composition** — Only one composition plays at a time; there's no multi-track mixing.

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Follow existing TypeScript strict patterns — no `any` types
4. Add tests for any new music theory or composition functions
5. Run `npm run lint && npm test` before committing
6. Submit a PR with a description of what changed and why

### Coding Standards

- **TypeScript strict mode** — All new code must pass `tsc --strict`
- **Functional style** — Prefer pure functions in `lib/`; keep side effects in `audioEngine.ts`
- **Test coverage** — All functions in `musicTheory.ts` and `composer.ts` should be tested
- **No magic numbers** — Name constants (scale intervals, drum velocities, etc.)

---

## License

MIT © 2026 AgastyaTeja1
