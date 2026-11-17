# blueprintsjs

Visual scripting for the web. Build behaviour from **node graphs** — "blueprints", in the spirit of Unreal Engine 5 Blueprints and n8n — and compile them to **plain, dependency-free JavaScript** that runs on any page.

- **Graph → JavaScript compiler.** ES5 output, no runtime library: only the few helpers a graph uses are inlined. Every blueprint returns a `dispose` function that removes its listeners and timers.
- **63 built-in nodes**: events (element, page, timer, keyboard, custom), flow (branch, sequence, delay, debounce, throttle, do-once, for-each, switch), DOM, data, variables, math, logic, global libraries (`gsap.to`, `new Swiper(…)`), and a **custom JavaScript node** for everything else.
- **Embeddable graph editor**: drag-and-drop palette, typed wires, node search, comments, minimap, undo/redo, copy/paste, inline values, problems list and a live JavaScript view. Framework-free (DOM + SVG).
- **Extensible**: a node is data (pins, settings) plus a `compile` function — the built-ins use the same API.
- **Plain JSON** blueprints with a [JSON Schema](schema/blueprint.schema.json).
- **Typed** (TypeScript), ESM + CommonJS + a `<script>` build, no dependencies. The core runs without a DOM (Node, workers, build steps).
- Editor translations: English built in, Russian and Ukrainian included.

```
On element event (.js-open, click) ──exec──▶ Add class (#popup, is-open)
On element event (.js-close, click) ─exec──▶ Remove class (#popup, is-open)
```

compiles to (comments trimmed):

```js
(function () {
  'use strict';
  var blueprints = [{ id: "bp_popup", when: null, run: function (root, ctx) {
    var __d = [];
    __bp_delegate(__d, root, "click", ".js-open", function (event, self) {
      __bp_q(root, "#popup").forEach(function (el) { el.classList.add("is-open"); });
    });
    __bp_delegate(__d, root, "click", ".js-close", function (event, self) {
      __bp_q(root, "#popup").forEach(function (el) { el.classList.remove("is-open"); });
    });
    return function () { __d.splice(0).forEach(function (f) { try { f(); } catch (e) {} }); };
  } }];
  function start(doc) { /* runs every blueprint, collects their dispose functions */ }
  // Runtime helpers — only the ones used
  function __bp_delegate(d, root, type, sel, fn) { /* … */ }
  function __bp_q(root, sel, mode, from) { /* … */ }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(document); });
  else start(document);
})();
```

## Install

```sh
npm install blueprintsjs
```

Or from [JSR](https://jsr.io/@shibisty/blueprintsjs) (Deno, Bun, Node):

```sh
deno add jsr:@shibisty/blueprintsjs
npx jsr add @shibisty/blueprintsjs   # npm / pnpm / yarn / bun
```

```ts
import { createRegistry, buildScript } from '@shibisty/blueprintsjs';
import { GraphEditor, createText } from '@shibisty/blueprintsjs/editor';
import { ru } from '@shibisty/blueprintsjs/locales';
```

Or without a bundler:

```html
<script src="https://cdn.jsdelivr.net/npm/blueprintsjs@0.1/dist/blueprintsjs.umd.cjs"></script>
<script>
  const { createRegistry, buildScript, GraphEditor, createText, locales } = window.Blueprints;
</script>
```

| Import | What | DOM |
|---|---|---|
| `blueprintsjs` | model, registry, built-in nodes, validation, compiler | not needed |
| `blueprintsjs/editor` | `GraphEditor`, `GraphState`, `createText`, syntax highlighter | needed |
| `blueprintsjs/locales` | editor translations (`ru`, `uk`) | not needed |
| `blueprintsjs/schema.json` | JSON Schema of a blueprint | — |
| `blueprintsjs/umd` | everything in one file for `<script>` (`window.Blueprints`) | — |

## Quick start

### Compile a blueprint

```js
import { createRegistry, createBlueprint, buildScript } from 'blueprintsjs';

const registry = createRegistry(); // the built-in nodes (+ your own: createRegistry([myNode]))

const popup = createBlueprint({
  name: 'Popup',
  kind: 'global',
  nodes: [
    { id: 'open',  type: 'event.element',   pos: [40, 40],   props: { selector: '.js-open', event: 'click' } },
    { id: 'show',  type: 'dom.addClass',    pos: [360, 40],  props: { target: '#popup', className: 'is-open' } },
    { id: 'close', type: 'event.element',   pos: [40, 240],  props: { selector: '.js-close', event: 'click' } },
    { id: 'hide',  type: 'dom.removeClass', pos: [360, 240], props: { target: '#popup', className: 'is-open' } },
  ],
  links: [
    { from: ['open', 'then'], to: ['show', 'exec'] },
    { from: ['close', 'then'], to: ['hide', 'exec'] },
  ],
});

const { code, diagnostics, hasErrors } = buildScript([popup], registry);
// code: a self-starting script — save it as a .js file or put it in a <script>
```

### Edit it visually

```js
import { GraphEditor, createText } from 'blueprintsjs/editor';
import { ru } from 'blueprintsjs/locales';

const editor = new GraphEditor({
  blueprint: popup,
  registry,
  t: createText(ru),                 // omit for English
  onChange: (bp) => save(bp),        // after every edit
  onClose: (bp) => save(bp),         // "Done" button
}).mount();                          // full-window overlay; or { embedded: true } + mount(panel)
```

Show a generated graph read-only (statuses, clicks, automatic layout): `new GraphEditor({ blueprint, registry, readonly: true, autoLayout: true, onNodeClick })` — see [the editor guide](docs/editor.md#read-only-viewer).

### Run and stop it (preview)

```js
const { code } = buildScript([popup], registry, { target: 'preview' });
const start = (0, eval)(code);      // → function start(document) → dispose
const dispose = start(document);
// …
dispose();                           // listeners and timers removed
```

## Concepts

- **Kinds.** `global` runs on every page. `template` runs only where `target.when` (a CSS selector) matches — your host decides which pages get it via `target.pages`. `component` compiles to `function (root, ctx) → dispose`, run once per component instance, with `ctx.params`.
- **Pins.** White `exec` pins set the order of execution; data pins carry values: `string`, `number`, `boolean`, `element`, `elements`, `event`, `object`, `any`. A text typed on an element pin is a CSS selector.
- **Events start chains.** Element events are delegated to the document, so they work for elements added later.
- **Pure nodes** (no exec pins — math, compare, concat…) are evaluated where their value is used. Outputs of action nodes keep their last value, like in UE5.
- **Variables** belong to a blueprint and live as long as it runs.

More in the [guide](docs/guide.md).

## Documentation

- [Guide](docs/guide.md) — concepts, execution model, kinds of blueprints, integration in a host app.
- [Compiler and runtime](docs/compiler.md) — `buildScript`, `buildStandalone`, `compileBlueprint`, output format, diagnostics.
- [Editor](docs/editor.md) — `GraphEditor` options and methods, controls, styling, translations, `GraphState`.
- [Writing nodes](docs/custom-nodes.md) — `defineNode`, the compile context, runtime helpers, testing.
- [Blueprint format](docs/schema.md) — the JSON, its schema and normalization.
- Node reference: [English](docs/nodes.md), [Русский](docs/nodes.ru.md) — generated from the registry.
- [Changelog](CHANGELOG.md).

A runnable demo (UMD build, popup + editor) is in [examples/index.html](examples/index.html): `npm run build`, then serve the package folder and open it.

## Used by

- [grapesjs-scripts](https://www.npmjs.com/package/grapesjs-scripts) — a GrapesJS plugin: a "Scripts" panel with this editor, element picker, live preview on the canvas, export, CDN libraries and component blocks.

## Compatibility

- Generated code: ES5 + `classList`/`closest`/`matches` (every current browser).
- Editor: current Chrome, Firefox, Safari, Edge.
- Core: Node 18+, any bundler; TypeScript `moduleResolution` `bundler`, `node16`/`nodenext` and `node10` are supported.

## Development

```sh
npm install
npm test            # vitest (jsdom + a Node-only suite for the core)
npm run typecheck
npm run build       # dist/: ESM, CJS, UMD, .d.ts/.d.cts
npm run docs:nodes  # docs/nodes*.md from the registry (after build)
npm run check:pack  # publint + are-the-types-wrong on the packed tarball
npm run check:jsr   # `jsr publish --dry-run`: JSR package contents and slow types
npm run e2e         # the demo page in headless Chrome (CHROME=path/to/chrome)
```

## License

MIT
