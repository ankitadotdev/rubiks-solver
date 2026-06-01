# 🧩 Rubik's Cube Solver & Sandbox

An interactive web application built with Next.js and Three.js to edit, simulate, scan, and solve a Rubik's Cube.

---

## ✨ Features

- **3D Interactive Cube:** Paint colors directly on the cubelets, rotate, and zoom the 3D model in real time.
- **2D Cross Layout:** Flat 2D editor to paint and view cube faces easily.
- **Webcam Scanning:** Scan cube faces using your webcam or phone camera. Features stability detection to auto-capture faces.
- **Step-by-Step Solver:** Watch the optimal solving moves play out. Includes play/pause controls, speed settings, and plain-language movement guides.
- **Virtual Practice Sandbox:** Scramble the cube randomly and practice solving it manually in the browser.
- **Sound Effects:** Procedural turn and completion sound effects synthesized dynamically using the Web Audio API.
- **Responsive Layout:** Works smoothly across mobile, tablet, and desktop screens.

---

## 🎮 How to Use

1. **Input Colors:** Paint colors on the 3D cube / 2D grid, or click **Scan** to scan all 6 sides using your camera.
2. **Validate:** Click **Validate** to ensure the entered sticker configuration is solvable.
3. **Solve:** Click **Solve** to instantly generate the sequence of moves.
4. **Playback:** Use the player buttons (Play, Pause, Forward, Backward) or select individual moves from the step grid to watch the cube solve itself.

---

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1 - 6` | Select active brush color (White, Yellow, Red, Orange, Blue, Green) |
| `Space` | Play / Pause solution animation |
| `→` (Right Arrow) | Step forward |
| `←` (Left Arrow) | Step backward |

---

## 🛠 Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript
- **3D Graphics:** React Three Fiber (R3F) & Three.js
- **Styling:** Tailwind CSS & Custom CSS variables
- **State Management:** Zustand
- **Animations:** Framer Motion
- **Icons:** Lucide React

----