# Interactive Particle Background

**Made by SACODER — SYED ADIL S**

A full-screen, interactive particle background built with plain HTML, CSS and JavaScript on the `<canvas>` element. Glowing dots drift across a dark screen, connect to their neighbours, and react to your mouse or finger.

No libraries, no build step.

## Features

- Six particle shapes: **Circle**, **Diamond**, **Star**, **Triangle**, **Hexagon** and **Ring**
- Three connection modes: **Lines**, **Triangles** and **Dots**, plus adjustable **link distance**, **glow**, **line opacity** and **line width**
- Three physics flow modes: **Float**, **Rise** and **Fall**
- Five preset colour themes (**Aurora**, **Cyberpunk**, **Emerald**, **Ember**, **Monochrome**), a **custom colour picker**, four **solid backgrounds**, and four **4K wallpapers** (**Nebula**, **Aurora**, **Cyber**, **Peaks**)
- Optional glowing **motion trails**, **cursor ring** toggle, and **live hero text** editor
- Mouse and touch interaction with **repel**, **attract**, and click **shockwave ripples**
- Live control panel with **Pause/Play** (`Space`), **Reset**, **Save PNG**, **Hero text** toggle, **Zen mode** (`H`), and saved preferences (`localStorage`)
- Fills the window and resizes with it
- Sharp rendering on high-DPI screens
- Starts at a slower speed when the system asks for reduced motion

## Project structure

```
.
├── index.html          # Page markup, hero section, and control panel
├── style.css           # Layout, animations, glassmorphic panel, and themes
├── script.js           # Canvas particles, shapes, physics, and persistence
├── assets/             # 4K background wallpapers (3840x2160)
│   ├── bg-nebula.jpg
│   ├── bg-aurora.jpg
│   ├── bg-cyber.jpg
│   └── bg-peaks.jpg
└── README.md
```

## Run locally

Clone the repository and open `index.html` in your browser:

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

Or serve it with a local server:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Controls

| Control | Range | Default |
| --- | --- | --- |
| Particle count | 30 to 250 | 120 |
| Particle size | 1 to 6 | 2 |
| Mouse radius | 40 to 300 | 120 |
| Speed | 0.2 to 3 | 1.2 |
| Link distance | 50 to 240 | 130 |
| Glow | 0 to 20 | 8 |
| Line opacity | 0.1 to 1 | 0.5 |
| Line width | 0.5 to 3 | 1 |
| Particle shape | Circle, Diamond, Star, Triangle, Hexagon, Ring | Circle |
| Connection mode | Lines, Triangles, Dots | Lines |
| Flow direction | Float, Rise, Fall | Float |
| Mouse force | Repel, Attract | Repel |
| Trails | Off, On | Off |
| Cursor ring | On, Off | On |
| Hero text | On, Off (editable live) | On |
| Color theme | Aurora, Cyberpunk, Emerald, Ember, Monochrome, Custom | Aurora |
| Background | Midnight, Pitch Black, Deep Navy, Void Purple | Midnight |
| 4K Wallpaper | Solid, Nebula, Aurora, Cyber, Peaks | Solid |
| Actions | Pause, Reset, Save PNG, Zen | — |

### Interactions & Shortcuts

- **Click / tap anywhere outside the panel:** toggles between **repel** and **attract** and triggers an expanding shockwave ripple.
- **`Space`:** pause or resume the animation.
- **`H`:** toggle **Zen mode** (hides the hero text and control panel; click **Show UI (H)** or press `H` again to restore).
- **Save PNG:** exports the live canvas (and active 4K wallpaper) as `sacoder-particles.png`.
- **Auto-save:** all sliders, shapes, themes, wallpapers, and custom hero text are persisted in `localStorage` (`sacoder-particles-cfg`).

## Customization

- **Colours:** edit `THEMES` in `script.js` (and the theme swatch buttons in `index.html`), or pick a custom colour directly in the panel.
- **Backgrounds & 4K wallpapers:** pick a solid preset or 4K wallpaper in the panel, or edit `BG_THEMES` / `BG_IMAGES` in `script.js` and swap images in `assets/`.
- **Heading and text:** edit live under **Edit hero text** in the panel, or update `.hero` in `index.html`.
- **Defaults & connection distance:** adjust `DEFAULTS` (including `link`) in `script.js`.

## Planned Upgrades

Ideas scoped for future iterations:

- [ ] **Custom wallpaper upload + mouse parallax** on `#bg-layer`
- [ ] **Branded PNG export** option to render the hero text onto `sacoder-particles.png`
- [ ] **Shareable preset links** encoded in the URL hash
- [ ] **Audio-reactive mode** driven by Web Audio API beat intensity
- [ ] **Interactive social links** on the author badge
- [ ] **Hero typography presets** and a **spatial grid** in `connect()` for 500+ particles

## Deploy with GitHub Pages

1. Push the files to your repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder, then save.

Your site will be available at `https://<your-username>.github.io/<your-repo>/`.
