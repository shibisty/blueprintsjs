# Guide

## What a blueprint is

A blueprint is a small program drawn as a graph. **Nodes** (blocks) are connected by **wires** between their **pins**:

- **exec pins** (white) say *what happens next*. An exec output can feed one exec input; to do several things in a row, use **Sequence** (`flow.sequence`) or chain the blocks.
- **data pins** carry values. A data input takes one wire; an output can feed many inputs. Pin types: `string`, `number`, `boolean`, `element`, `elements`, `event`, `object`, `any`.

Allowed wires: same type; anything ↔ `any`; `element` → `elements`; `number`/`boolean` → `string`; anything → `boolean`. `canConnect(fromType, toType)` implements this rule.

An unconnected data input uses the value typed on the block (stored in `node.props[pinId]`). On `element`/`elements` inputs that value is a **CSS selector**, resolved in the blueprint root when the block runs.

## How it runs

The compiler follows the same model as UE5 Blueprints:

1. **Event nodes start chains.** "On element event", "On start", "On page event", "On timer", "On key", "On custom event". Each sets up a listener; its exec output runs when the event fires.
2. **Action nodes run in exec order.** Each continues with its `then` output (or other exec outputs: `true`/`false` of a Branch, `Then 0…N` of a Sequence, `body`/`completed` of For Each…).
3. **Pure nodes** (no exec pins: math, compare, concat, find element…) are **evaluated where their value is used**, every time it is used. Data wires that loop back on themselves are reported as `cycle`.
4. **Outputs of action nodes** (the element of "On element event", the result of "JavaScript") keep **their last value** — they are variables of the blueprint, assigned when the node runs.
5. **Variables** (`bp.variables`) live as long as the blueprint runs; "Get"/"Set" nodes read and write them.
6. **Disabled nodes** are compiled as pass-through: execution continues to their first exec output.
7. Nodes not reachable from any event are reported (`unreachable`) and left out.

Element events are **delegated to the root** (the document for page blueprints), so they work for elements added later. `mouseenter`/`mouseleave` and `focus`/`blur` are mapped to bubbling events with the right checks.

## Kinds

| Kind | Root | When it runs | Built with |
|---|---|---|---|
| `global` | `document` | on every page | `buildScript` |
| `template` | `document` | only where `target.when` (CSS selector) matches the document; `target.pages` lists the host's pages that get it | `buildScript` |
| `component` | the component element | once per instance; `ctx.params` holds the instance parameters | `buildStandalone` |

`target.pages` is metadata for your host: `buildScript` does not filter by it. Pick the blueprints for a page yourself, as `grapesjs-scripts` does:

```js
const forPage = (pageId) => all.filter((b) => b.kind !== 'template' || !b.target?.pages?.length || b.target.pages.includes(pageId));
buildScript(forPage('about'), registry);
```

Component blueprints describe the component in `bp.component`: `type`, `label`, `html`, `css`, and `params` (`{ id, label, type: 'string' | 'number' | 'boolean' | 'select', default, options }`). The "Component parameter" node reads `ctx.params[id]`.

## Stopping

Everything a blueprint sets up — listeners, intervals, timeouts, debounce timers — is registered with a disposer list. Each compiled blueprint returns a function that undoes it:

- page script (`target: 'page'`): starts itself; nothing to stop;
- preview (`target: 'preview'`): evaluates to `start(document) → dispose`;
- component (`buildStandalone`): `function (root, ctx) → dispose`.

A host that previews scripts in an editor (re-running them after each change) calls `dispose()` before starting again.

## Errors at runtime

Each blueprint runs in its own `try/catch` at start; an error in one does not stop the others (it is logged as `[blueprint <id>]`). Library calls (`lib.call`, `lib.new`, `lib.method`) warn in the console instead of throwing when the global is missing.

## Global libraries

`lib.call`, `lib.new`, `lib.method`, `lib.get` reach globals by path (`gsap.to`, `Swiper`, `AOS.init`) at the moment the block runs, so the library may load later than the script. Loading the library is the host's job (a `<script>` tag, a CDN link…).

## The JavaScript node

`code.js` runs your code with `inputs` (its input pins) and `ctx` (`root`, `document`, `window`, `params`). Return an object with the outputs: `return { result: 42 };`. With **Async**, return a Promise; the chain continues when it resolves. Inputs and outputs are edited as a list of pins (the `pins` setting).

`code.expression` is the pure version: a single expression of `a` and `b`.

## Integrating in a host

A host application usually:

1. **stores** blueprints as JSON (they are plain data; `normalizeBlueprint` makes any input safe to load);
2. **edits** them with `GraphEditor` (or its own UI over `GraphState`);
3. **validates** with `validateBlueprint` / the `diagnostics` of a build, and shows problems;
4. **previews** with `buildScript(…, { target: 'preview' })` and disposes before each re-run;
5. **exports** with `buildScript` (page) and `buildStandalone` (components), then optionally minifies.

`grapesjs-scripts` is a complete example of such a host (GrapesJS page builder): it adds an element picker (`pickSelector`), page lists (`pages`), component type validation (`validateComponentType`), live preview in the canvas and export to files.
