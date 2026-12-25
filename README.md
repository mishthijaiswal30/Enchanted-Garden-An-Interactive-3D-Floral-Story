# Enchanted Garden — An Interactive 3D Floral Story

A full-screen, cinematic, automatically looping 3D night-garden experience built with **React**, **Three.js / React Three Fiber**, **custom GLSL shaders**, **GSAP**, and **Framer Motion**.

No card border, no menus, no text overlays, no manual controls—it opens edge-to-edge across the entire viewport, plays seamlessly on its own through a brisk ~30-second moonlit journey (`timeScale(1.45)`), gently fades out at the end, and loops endlessly from the beginning.

---

## 🌸 Live Demo

**Explore Enchanted Garden:** [Visit Live Website](https://enchanted-garden-eight.vercel.app)

Experience an interactive 3D floral story with beautiful animations and immersive interactions.

🔗 **Live Link:** https://enchanted-garden-eight.vercel.app

---

## Visual Journey

```text
Moonlit Garden  →  Firefly Whisper  →  Iridescent Wings  →  Heart of Blooms  →  Blooming Into You  →  (Auto-Loop)
```

| Chapter | Start | Description |
| --- | :---: | --- |
| **1. Moonlit Garden** | `0.0s` | Velvet midnight sky, full moon with soft angled rays, rolling dark-emerald grass swaying in travelling wind gusts, and photorealistic roses, Shasta daisies, peonies, lavender blooms, sapphire roses, and golden blossoms. |
| **2. Firefly Whisper** | `8.5s` | 170 golden fireflies drift along harmonic curves with glowing multi-echo light trails, softly kissing nearby petals and blades of grass. |
| **3. Iridescent Wings** | `16.5s` | 68 articulated 3D butterflies with translucent stained-glass veined wings (rose-gold, morpho sapphire, moonlit pearl, amethyst) fly organically and occasionally perch on blooms. |
| **4. Heart of Blooms** | `24.5s` | Over 18,500 instanced flowers lift into an aerial view over the continuous wind-swept grassland meadow, converging into a plump 3D heart framed by a white Shasta daisy border with a gentle heartbeat pulse. |
| **5. Blooming Into You** | `33.0s` | The floral heart unwinds into a luminous spiral vortex and resolves into a crisp floral mosaic portrait painted in berry-plum, rose, magenta, peach-gold, lavender, sapphire, and ivory tones—still surrounded by the living meadow and drifting butterflies—before softly fading back into Chapter 1. |

---

## Features

- **Edge-to-Edge Full-Screen 3D World** — Native DPR WebGL canvas filling `100vw × 100dvh` with automatic portrait/mobile aspect framing and zero box, bezel, or control bar distractions.
- **Automatic Endless Loop** — Starts playing as soon as assets finish loading and smoothly crossfades back into *Moonlit Garden* after every cycle.
- **Realistic Wind-Swept Grassland** — 7,600 curved 4-segment ground blades plus an 8,200-blade full-screen aerial meadow backdrop behind the Heart and Portrait scenes, driven by a travelling multi-layer gust shader with subtle moonlight wave glints.
- **Photorealistic Botanical Atlas** — Studio macro flowers and butterfly wings processed dynamically with smooth black-to-alpha extraction into a 3×2 floral atlas and 4 iridescent butterfly colorways.
- **Exact Image-to-Floral-Portrait Pipeline** — Client-side HTML5 Canvas sampler with Sobel edge detection, importance-weighted CDF sampling, soft background feathering, and a warm/cool botanical color ramp so the final portrait keeps the subject's real likeness and expression while glowing purely in flower colors.
- **Subtle Passive Parallax** — Moving the mouse, touching the screen, or tilting a mobile device gently shifts the camera viewpoint inside the meadow.
- **Synchronized Background Audio** — `public/bg-music.mp3` (`30.354s`, cropped from the original `49.972s–80.327s` section) is locked to the timeline via `TIMELINE_SCALE` in `src/state/storyTimeline.js` so the final line finishes precisely as the last scene fades out, then restarts cleanly on every loop (if a browser blocks unmuted autoplay, the first click, tap, or keypress unlocks it immediately at the current timestamp).
- **Pure Uninterrupted Canvas** — Zero on-screen text, badges, or buttons once loaded.
- **Graceful Fallbacks** — WebGL capability check, error boundary fallback, and adaptive particle counts (`18,500` desktop / `12,000` mobile).

---

## Tech Stack

- **React 18** + **Vite 5**
- **Three.js** (`0.169`)
- **@react-three/fiber** (`8.17`) & **@react-three/drei** (`9.114`)
- **GSAP** (`3.12`) — endlessly looping 60fps mutable-state timeline (zero per-frame React re-renders)
- **Framer Motion** (`11.11`) — chapter whisper & loading veil transitions
- **Custom GLSL Shaders** — midnight sky dome, travelling-gust grass blades, instanced floral morph & portrait mosaic, twinkling starfield, and firefly light trails

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (recommended `20+` or `22+`)
- **npm** `9+`

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Start the Vite dev server
npm run dev
```

Open the local URL printed in your terminal (by default `http://localhost:5173`). The story launches in full screen and starts playing automatically.

### Production Build

```bash
# Build optimized production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## How to Use Another Picture

Because the experience runs automatically in full screen with no UI buttons, replace the default portrait directly inside `public/`:

1. **Choose a good photo:**
   - A clear, well-lit face with solid contrast between the subject and background gives the sharpest floral mosaic.
   - Portrait orientation (around `3:4` or `4:5`, e.g., `768×1024` or `512×672`) fits naturally inside the viewport.
   - Crop the image so the face sits slightly above center (around `x ≈ 42%`, `y ≈ 36%` from top-left).

2. **Replace `public/portrait.jpg`:**
   - Overwrite `public/portrait.jpg` with your own photo.
   - *(Optional)* Also overwrite `public/portrait-full.jpg` if you want to keep both slots matched.

3. **If your new file is a `.png` or has a different filename:**
   Update the `url` inside `PORTRAIT_MODES.crop` in [`src/three/sceneConfig.js`](./src/three/sceneConfig.js):

   ```js
   export const PORTRAIT_MODES = {
     crop: {
       id: 'crop',
       label: 'Portrait Focus',
       url: '/your-new-portrait.png', // ← change filename here
       cropMask: false,               // ← set false for clean rectangular edge feathering
     },
     full: {
       id: 'full',
       label: 'Full Photo',
       url: '/your-new-portrait.png',
       cropMask: false,
     },
   };
   ```

4. **Important tip about `cropMask`:**
   - The default `cropMask: true` applies a custom elliptical mask tuned specifically to the original sample photo (including extra softening on the right corner).
   - For **any new photo**, either:
     - Set `cropMask: false` in `src/three/sceneConfig.js` (easiest—works cleanly with any framing), **or**
     - Adjust the mask coordinates inside `computeMask(u, v)` in [`src/utils/portraitSampler.js`](./src/utils/portraitSampler.js):
       ```js
       const dx = (u - 0.50) / 0.42; // horizontal center & width radius
       const dy = (v - 0.48) / 0.46; // vertical center & height radius
       ```
     - You can also shift the **fine-detail facial focus center** in `weights` (lines ~196–197) and `detailFactor` (lines ~417–418) of `src/utils/portraitSampler.js`:
       ```js
       const fdx = (u - 0.50) / 0.25; // adjust 0.50 to match your subject's face X (0..1)
       const fdy = (v - 0.36) / 0.23; // adjust 0.36 to match your subject's face Y (0..1)
       ```

5. **Optional — Customize the floral portrait color palette:**
   Edit `warmStops` and `coolStops` inside `mapToFloralColor(...)` in [`src/utils/portraitSampler.js`](./src/utils/portraitSampler.js) to shift the portrait between rose/peach, lavender/sapphire, or golden/crimson flower palettes.

6. **Rebuild & refresh:**
   ```bash
   npm run build
   npm run dev
   ```
   *(If the old image still appears, perform a hard refresh with `Ctrl+Shift+R` / `Cmd+Shift+R`.)*

---

## Replacing Botanical Sprites (Optional)

You can swap any flower or butterfly image inside `public/sprites/`. Keep the subject **centered on a pure `#000000` black background** with clean margins—`src/utils/floralTextures.js` automatically strips the black background smoothly into alpha transparency and builds the 3×2 flower atlas and 4 butterfly wing colorways.

---

## Project Structure

```text
├── index.html                          # Entry HTML & Google Fonts (Cormorant Garamond, Plus Jakarta Sans)
├── package.json                        # Scripts and dependencies
├── vite.config.js                      # Vite config with chunk splitting (three, r3f, motion)
├── .gitignore
├── LICENSE
├── public/
│   ├── bg-music.mp3                    # Trimmed background audio (30.354s) synced to the full loop
│   ├── portrait.jpg                    # Default portrait photo sampled for the final reveal
│   ├── portrait-full.jpg               # Uncropped backup copy
│   └── sprites/
│       ├── rose-pink.jpg               # Macro pastel-pink garden rose (black bg cutout)
│       ├── daisy-white.jpg             # Macro white Shasta daisy
│       ├── peony-magenta.jpg           # Macro ruffled magenta peony/tulip
│       ├── rose-blue.jpg               # Macro dew-kissed sapphire rose
│       └── butterfly-base.jpg          # Symmetrical luminous stained-glass butterfly
└── src/
    ├── main.jsx                        # React root mount
    ├── App.jsx                         # Full-screen WebGL canvas, auto-loop veil & chapter whisper
    ├── index.css                       # Global full-bleed layout & whisper typography
    ├── components/
    │   ├── LoadingScreen.jsx           # Animated loading veil while sampling textures & portrait
    │   └── ErrorFallback.jsx           # Graceful WebGL / image fallback card
    ├── state/
    │   ├── storyState.js               # Mutable animation state read at 60fps by Three.js useFrame
    │   └── storyTimeline.js            # Master 44-second endlessly looping GSAP choreography
    ├── utils/
    │   ├── floralTextures.js           # Black-to-alpha extraction, hue grading & glow/mist textures
    │   └── portraitSampler.js          # Terrain height, heart geometry, Sobel edge & CDF portrait builder
    └── three/
        ├── sceneConfig.js              # Timeline duration, chapters & default portrait path
        ├── shaders/
        │   ├── skyShader.js            # Moody midnight sky, moonlight scatter & subtle aurora veils
        │   └── petalPortraitShader.js  # GPU morphing vertex/fragment shaders for 18,500+ flowers
        └── components/
            ├── CardSceneContent.jsx    # Full-screen camera parallax, responsive pullback & lighting rig
            ├── EnchantedSky.jsx        # Sky dome, 3,200 twinkling stars, full moon & moonlight shafts
            ├── GardenTerrain.jsx       # Ground meadow + full-screen aerial grassland with wind shader
            ├── HeroFlowers.jsx         # Foreground stemmed botanical blooms with moonlight halos
            ├── FloralUniverse.jsx      # Instanced floral garden → heart → portrait mosaic + tinted underlay
            ├── FireflySystem.jsx       # 170 fireflies with multi-echo golden trails & dynamic point lights
            ├── ButterflySwarm.jsx      # 68 flapping iridescent butterflies with perching & vortex swirl
            └── FloatingParticles.jsx   # Ambient floating sparkles and drifting petals
```

---

## Privacy Note

The included sample portrait images (`public/portrait.jpg` and `public/portrait-full.jpg`) are intended for demonstration/personal use. If you publish a fork of this repository publicly, be sure to replace them with your own image or an image you have permission to share.

---

## License

Released under the [MIT License](./LICENSE).
