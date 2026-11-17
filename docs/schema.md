# Blueprint format

Blueprints are plain JSON, versioned by `schema`. The [JSON Schema](../schema/blueprint.schema.json) ships with the package:

```js
import schema from 'blueprintsjs/schema.json' with { type: 'json' };
```

| Field | Type | |
|---|---|---|
| `schema` | number | Format version (`SCHEMA_VERSION`, now `1`). |
| `id` | string | Unique id (`bp_…`). |
| `name`, `description` | string | |
| `kind` | `"global"` \| `"template"` \| `"component"` | See the [guide](guide.md#kinds). |
| `enabled` | boolean | Disabled blueprints are left out of `buildScript`. |
| `target` | `{ pages?: string[], when?: string }` | Template blueprints: host pages and the runtime CSS condition. |
| `component` | `{ type, label?, html?, css?, params? }` | Component blueprints. |
| `libraries` | string[] | Ids of libraries the blueprint needs (for the host). |
| `variables` | `{ id, name, type, default? }[]` | |
| `nodes` | `{ id, type, pos: [x, y], props?, disabled?, collapsed? }[]` | |
| `links` | `{ from: [node, pin], to: [node, pin] }[]` | From an output to an input. |
| `comments` | `{ id, text, pos, size, color? }[]` | Comment boxes in the editor. |
| `editor` | `{ pan?: [x, y], zoom? }` | Viewport saved by the editor. |

Store a list of them however you like. `grapesjs-scripts`, for example, keeps them in the GrapesJS project data together with its own settings.

## The popup blueprint

```json
{
  "schema": 1,
  "id": "bp_popup",
  "name": "Popup",
  "kind": "global",
  "enabled": true,
  "variables": [],
  "nodes": [
    { "id": "open",  "type": "event.element",   "pos": [40, 40],   "props": { "selector": ".js-popup-open", "event": "click" } },
    { "id": "show",  "type": "dom.addClass",    "pos": [360, 40],  "props": { "target": "#popup", "className": "is-open" } },
    { "id": "close", "type": "event.element",   "pos": [40, 240],  "props": { "selector": ".js-popup-close", "event": "click" } },
    { "id": "hide",  "type": "dom.removeClass", "pos": [360, 240], "props": { "target": "#popup", "className": "is-open" } }
  ],
  "links": [
    { "from": ["open", "then"],  "to": ["show", "exec"] },
    { "from": ["close", "then"], "to": ["hide", "exec"] }
  ]
}
```

- `props` holds the block settings and the values typed into unconnected inputs (`target`, `className` above).
- `links` go from an output `[node, pin]` to an input `[node, pin]`.
- Loading normalizes the data: unknown kinds become `global`, wires to missing nodes are dropped, positions become numbers. Migrations from older schemas will live in `normalizeBlueprint`, so always load stored data through it.

## What it compiles to

```js
// open · On element event
__bp_delegate(__d, root, "click", ".js-popup-open", function (event, self) {
  // show · Add class
  __bp_q(root, "#popup").forEach(function (el) { el.classList.add("is-open"); });
});
```

The page script is one IIFE: the blueprints first, then only the runtime helpers they use; it starts on `DOMContentLoaded`. Each blueprint returns a function that removes its listeners and timers (used by the preview).
