# Changelog

## 0.3.0 — unreleased

- Editor colour themes: `GraphEditor` option `theme: 'dark' | 'light' | 'auto'` (default `dark`, `auto` follows `prefers-color-scheme`), `editor.theme` and `editor.setTheme()`.
- Every colour of `EDITOR_CSS` is now a `--bpe-<token>` CSS variable; `THEME_TOKENS` exports both themes' values. The dark theme looks as before.

## 0.2.0 — 2026-11-17

- Published to JSR as `@shibisty/blueprintsjs` (`jsr.json`; TypeScript sources, entry points `.`, `./editor`, `./locales`). Exported node definitions and editor state now carry explicit types (no slow types).
- Read-only viewer: `GraphEditor` options `readonly`, `movable`, `onNodeClick`, `nodeClass`, `showCode`, `autoLayout`; methods `layout()` and `refresh()`. Nodes and links cannot be changed; pan, zoom, fit, minimap and selection work.
- Node instances: optional `title`, `lines` and `color`.
- Display-only node types: `compile` is optional; compiling one yields a warning and no code.
- `autoLayout(bp, options)` in the core: layered layout (longest path, back edges ignored, barycentre sweeps).

## 0.1.0 — 2026-11-17

First release, extracted from the `grapesjs-scripts` GrapesJS plugin so other apps can use it.

- Core (`blueprintsjs`): blueprint model and JSON Schema, node registry with typed pins and dynamic pins, validation with stable diagnostic codes, compiler to ES5 with on-demand runtime helpers, page/preview/component builds with `dispose`.
- 63 built-in nodes: events, flow, DOM, data, variables, math, logic, global libraries, custom JavaScript.
- Editor (`blueprintsjs/editor`): full-window graph editor (palette, typed wires, search, comments, minimap, undo/redo, clipboard, inline values, details panel, problems, JavaScript view), `embedded` mode that fills a parent element (tabs, split views), `GraphState` editing model, `createText` for translations.
- Locales (`blueprintsjs/locales`): Russian and Ukrainian.
- Builds: ESM, CommonJS, UMD (`window.Blueprints`), TypeScript declarations for both module systems.
