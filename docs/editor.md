# Editor

```js
import { GraphEditor, createText } from 'blueprintsjs/editor';
```

`GraphEditor` is a full-window blueprint editor built with plain DOM and SVG. It edits a **copy** of the blueprint and hands it back through callbacks; it never stores anything itself.

```js
const editor = new GraphEditor({
  blueprint,                       // Blueprint (copied)
  registry,                        // NodeRegistry — the palette and the compiler
  onChange: (bp) => save(bp),      // after every edit (not on selection or mid-drag)
  onClose: (bp) => save(bp),       // "Done" / close(); bp includes the viewport (bp.editor)
}).mount();                        // appends to document.body and fits the graph
```

## Options

| Option | Type | |
|---|---|---|
| `blueprint` | `Blueprint` | Required. |
| `registry` | `NodeRegistry` | Required. Palette = `registry.list()`. |
| `t` | `Text` | Translations, see below. Default: English. |
| `onChange` | `(bp) => void` | After every change of the blueprint. Debounce it if saving is expensive. |
| `onClose` | `(bp) => void` | When the user presses "Done" (or `close()` is called). |
| `code` | `(bp) => string` | JavaScript shown in the JS tab. Default: the blueprint built alone. |
| `pages` | `() => { id, name }[]` | Pages offered for `template` blueprints. The page list is shown when there are two or more. |
| `pickSelector` | `() => Promise<string \| null>` | Adds an eyedropper next to selector fields (e.g. pick an element in a preview). |
| `validateComponentType` | `(type) => string \| null` | Checks the component type field; return an error message or `null`. |
| `clipboardKey` | `string \| false` | `localStorage` key for copy/paste between blueprints (default `'bp-clipboard'`); `false` keeps it in memory. |
| `injectCss` | `boolean` | Add the editor stylesheet to the document (default `true`). |
| `dir` | `'ltr' \| 'rtl'` | Text direction. |
| `theme` | `'dark' \| 'light' \| 'auto'` | Colour theme (default `'dark'`); `'auto'` follows `prefers-color-scheme`. Sets `data-theme` on `root`. |
| `embedded` | `boolean` | Fill the parent element instead of the window (class `bpe--embedded`). Mount into a positioned element. |
| `readonly` | `boolean` | Read-only viewer (class `is-readonly`): nodes and links cannot be changed — no palette, details, wiring, deleting, literal editing, undo or search. Pan, zoom, fit, minimap and selection work; left-drag on the empty canvas pans. |
| `movable` | `boolean` | Read-only mode: nodes can still be dragged for reading (not reported through `onChange`). |
| `onNodeClick` | `(node, event) => void` | A node was clicked without dragging (both modes; meant for viewers). |
| `nodeClass` | `(node) => string \| undefined` | Extra CSS classes of a node (statuses such as `done`, `active`); call `refresh()` after they change. |
| `showCode` | `boolean` | Show the JavaScript tab (default: on when editing, off in read-only mode). |
| `autoLayout` | `boolean \| { gapX, gapY, origin }` | Lay the graph out on mount by the rendered node sizes (generated graphs without positions). |

## Methods and properties

| | |
|---|---|
| `mount(parent = document.body)` | Insert and fit. Returns the editor. |
| `close()` | Calls `onClose` with the blueprint (and viewport), then `destroy()`. |
| `destroy()` | Removes the editor without `onClose`. Dispatches `bpe:closed` on `root`. |
| `state` | The `GraphState` (see below): `editor.state.toJSON()` is the current blueprint. |
| `root` | The editor element (`.bpe`). |
| `setTab('graph' \| 'code')` | Switch between the graph and the JavaScript view. |
| `fit(onlySelection?)`, `setZoom(z)`, `focusNode(id)` | Viewport. |
| `addNodeAtCenter(type)` | Add a node; returns its id. |
| `layout(options?)` | Automatic layered layout by the rendered node sizes (no undo step). |
| `refresh()` | Re-render nodes and wires (after `nodeClass` results changed). |
| `theme`, `setTheme(theme)` | Current colour theme; switch it without rebuilding the editor. |
| `readonly` | `true` in the read-only viewer mode. |
| `copy()`, `paste()`, `commentSelection()` | Same as the shortcuts. |

## Controls

| Action | |
|---|---|
| Add a block | drag from the palette, or click it; right-click / double-click / `Tab` / `A` on the canvas opens the search |
| Connect | drag from a pin to a pin; incompatible pins dim. Drop on empty space → search filtered to blocks that fit, connected automatically |
| Disconnect | drag a wire off a connected input; `Alt`+click a pin or a wire |
| Pan | right or middle mouse button, or `Space` + drag |
| Zoom | mouse wheel (25–200%, around the cursor) |
| Select | click; `Shift`/`Ctrl`+click to add; drag a frame on empty space |
| Delete | `Delete` / `Backspace` |
| Copy, paste, cut, duplicate, select all | `Ctrl`+`C` / `V` / `X` / `D` / `A` |
| Undo, redo | `Ctrl`+`Z`, `Ctrl`+`Y` (or `Ctrl`+`Shift`+`Z`) |
| Comment around the selection | `C` |
| Fit all / selection | `F` |
| Close search, clear selection | `Esc` |

Every key press inside the editor is stopped at its root, so the host page's shortcuts do not fire behind it.

The right panel shows the settings of the selected block (or of the blueprint when nothing is selected: name, description, kind, pages and condition, component settings, variables) and the list of problems. Clicking a problem selects its block. In the JavaScript tab, clicking a `// n3 · …` comment jumps to the block.

## Translations

The editor takes a `Text` function: `(key, englishFallback, ...args) => string`, with `%s` replaced by `args` in order. `createText(...dictionaries)` builds one: the first dictionary that has the key wins, then English.

```js
import { ru, uk, locales } from 'blueprintsjs/locales';

createText(ru)                               // Russian
createText({ 'ui.done': 'Save' }, ru)        // your wording over Russian
createText(locales[lang])                    // by language code (undefined → English)
```

Keys:

| Key | For |
|---|---|
| `ui.*` | editor interface |
| `cat.<category>` | palette categories |
| `node.<type>`, `desc.<type>` | block titles and descriptions |
| `label.<English label>` | pin and setting labels (`label.Selector`) |
| `diag.<code>` | problem messages (`%s` = `args`) |

For a new language, copy `src/locales/ru.ts` (≈ 290 keys) and translate the values; English needs no dictionary. Blocks you add get English titles unless you add their keys to your dictionary.

`diagnosticText(t, diagnostic)` translates a diagnostic outside the editor.

## Styling

By default the editor is a fixed, full-window overlay (`.bpe`, `z-index: 10000`); with `embedded: true` it fills its parent instead. It has its own colour themes — `dark` (default), `light` and `auto` (follows the system) — so it looks the same in any host. Hooks:

- `theme` option / `setTheme()` — pick the theme (`data-theme` attribute on `.bpe`).
- `--bpe-<token>` CSS variables — every colour of the stylesheet is a token (`--bpe-bg`, `--bpe-panel`, `--bpe-text`, `--bpe-control`, `--bpe-node-bg`, `--bpe-selected`, `--bpe-t-keyword`, …; the full list with both themes' values is the exported `THEME_TOKENS`). Override them on `.bpe` with a more specific selector, e.g. `#app .bpe[data-theme=light] { --bpe-bg: #fff }`.
- `--bpe-accent` CSS variable — accent colour (buttons, focus); it is not part of a theme, so it can be set on any ancestor.
- `PIN_COLORS`, `CATEGORY_COLORS` — exported objects; change them before creating the editor.
- `injectCss: false` + your own copy of `EDITOR_CSS` — full control. `injectEditorCss(doc?)` adds the default stylesheet (`<style id="bpe-style">`) once.
- A node's `color` sets its header colour.
- To place the editor in a panel, tab or split view instead of the whole window, pass `embedded: true` and mount it into a positioned element (`position: relative`); it fills that element.

## `GraphState`: your own UI

`GraphState` is the editing model under the editor, without DOM: use it for a custom editor, tests, or scripted changes.

```js
import { GraphState } from 'blueprintsjs/editor';

const s = new GraphState(blueprint, registry);
const a = s.addNode('event.element', [40, 40], { selector: '.btn' });
const b = s.addNode('dom.toggleClass', [360, 40], { target: '#menu', className: 'open' });
s.connect([a, 'then'], [b, 'exec']);   // false if not allowed; replaces the wire on a data input / exec output
s.undo();
s.redo();
s.on((kind) => render());                 // 'graph' | 'move' | 'selection' | 'meta' | 'history'
s.toJSON();                               // the blueprint
```

Main methods: `addNode`, `moveBy`, `snapNodes`, `setProps`, `setNodeFlags`, `connect`, `canLink`, `disconnect`, `removeLink`, `linksOf`, `isLinked`, `deleteSelection`, `select`, `toggleSelect`, `selectAll`, `clearSelection`, `setMeta`, `addVariable`, `updateVariable`, `removeVariable`, `addComment`, `updateComment`, `copy`, `paste`, `diagnostics`, `bounds`, `undo`, `redo`, `canUndo`, `canRedo`. Wrap a gesture in `begin()` / `end()` to record it as one undo step; `mutate(fn, kind)` runs a change with history and notification. Node ids are short (`n1`, `n2`…), positions snap to an 8 px grid (`GRID`, `snap`).

## Syntax highlighting

`highlight(code, prefix = 'bpe')` returns a `<code>` element with one `<span class="bpe-ln">` per line and `<span class="bpe-t-<kind>">` tokens (used by the JS tab); `tokenize(code)` returns the tokens (`{ kind, text }`).

## Read-only viewer

For graphs generated by an app — dependency trees, quest lines, pipelines — show them with the same look but without editing:

```js
import { autoLayout, createBlueprint, defineNode, NodeRegistry } from 'blueprintsjs';
import { GraphEditor } from 'blueprintsjs/editor';

// display-only node types: no `compile`
const registry = new NodeRegistry().add(defineNode({
  type: 'app.step', category: 'flow', title: 'Step',
  ports: { inputs: [{ id: 'in', type: 'exec' }], outputs: [{ id: 'out', type: 'exec' }] },
}));
const bp = createBlueprint({ name: 'Quest' });
bp.nodes = steps.map((s) => ({ id: s.id, type: 'app.step', pos: [0, 0], title: s.title, lines: s.notes, color: s.done ? '#2e6b5f' : undefined }));
bp.links = edges.map(([a, b]) => ({ from: [a, 'out'], to: [b, 'in'] }));

const viewer = new GraphEditor({
  blueprint: bp, registry, readonly: true, movable: true, embedded: true,
  autoLayout: { gapX: 90, gapY: 18 },          // or autoLayout(bp, …) yourself before mounting
  nodeClass: (n) => (picked.has(n.id) ? 'is-picked' : undefined),
  onNodeClick: (n) => { toggle(n.id); viewer.refresh(); },
}).mount(panel);
```

- Node instances may carry `title`, `lines` (text under the title instead of the settings summary) and `color` (header).
- `autoLayout(bp, { width, height, gapX, gapY, origin })` — layered layout by the longest path, back edges ignored, barycentre sweeps to reduce crossings. Exported from the core (no DOM).
- Compiling a graph with display-only nodes yields a warning per node and no code for them.
