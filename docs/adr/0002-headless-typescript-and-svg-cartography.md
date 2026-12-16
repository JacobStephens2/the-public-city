# Headless TypeScript Simulation Core and Browser SVG Cartography

We separate a pure, deterministic TypeScript simulation kernel (`src/sim/`, tested via Vitest) from a browser-native React + Tailwind UI rendering an interactive SVG historical-atlas map of Philadelphia, verified visually via Playwright, instead of adopting Three.js, Phaser, Godot 4, or Rust/Bevy.

## Considered Options

- **Phaser / Three.js**: Adds game-loop, asset-pipeline, and WebGL complexity unnecessary for strategic District cartography while reducing DOM inspectability.
- **Godot 4 / Rust + Bevy**: Slower edit-compile-visual-inspect feedback loops for AI-agent-heavy development on macOS compared to TypeScript + Vitest + Playwright.
- **Pure TypeScript headless kernel + React/Tailwind + SVG (chosen)**: Enables sub-second deterministic invariant tests over multi-century runs and crisp, accessible typographic atlas UI.

## Consequences

- Simulation modules in `src/sim/` must remain strictly free of React, DOM, and network dependencies.
- Visual polish relies on typographic clarity, historical cartography styling, and Sociological Lens overlays rather than 3D spectacle.
