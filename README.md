# Formprint Studio

A browser-based 3D-print preparation workspace for inspecting meshes, adjusting model size and orientation, checking printer build-volume fit, and exporting an STL.

## Features

- Interactive Three.js viewport with orbit, pan, zoom, and preset camera views
- Import STL and OBJ models, or drag and drop them into the viewport
- Scale by dimensions or use uniform scaling; rotate the model in 90-degree increments
- Place the model on the build plate and preview it against selectable printer volumes
- Inspect triangle count, surface area, and model dimensions
- Preview the model in several filament colors and export a binary STL

The app runs locally in the browser. It does not upload models or generate print supports or slicer settings; use your slicer to finish print preparation.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```sh
npm run build
```

## Development

```sh
npm install
npm test        # vitest unit tests
pre-commit install  # optional: run hooks on commit
```
