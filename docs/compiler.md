# Compiler and runtime

```js
import { createRegistry, buildScript, buildStandalone, compileBlueprint, validateBlueprint } from 'blueprintsjs';
```

Everything here is pure: no DOM, no globals, safe in Node, workers and build tools.

## Registry

```ts
createRegistry(extra?: NodeDef[]): NodeRegistry   // built-ins + extra (same `type` replaces a built-in)
new NodeRegistry(defs?: NodeDef[])                // empty or your own set

registry.add(def) / remove(type) / get(type) / has(type) / list() / categories()
registry.ports(nodeOrType, props?)                // pins of a node (dynamic pins resolved)
registry.pin(node, 'in' | 'out', pinId)
registry.isPure(node)                             // no exec pins
```

`BUILTIN_NODES` is the array of built-in definitions; each one is also exported by name.

## `buildScript(blueprints, registry, options?)`

Combines `global` and `template` blueprints into one script (component blueprints are skipped; disabled ones too unless `includeDisabled`).

| Option | Default | |
|---|---|---|
| `target` | `'page'` | `'page'`: a self-starting IIFE (starts on `DOMContentLoaded`). `'preview'`: an expression that evaluates to `function start(document) → dispose`. |
| `includeDisabled` | `false` | Include blueprints with `enabled: false`. |
| `banner` | generated-by note | Comment at the top; `false` for none. |
| `comments` | `true` | `// n3 · Add class` before the code of each node. |
| `title` | node title | `(def, node) => string` — title used in those comments (e.g. translated). |
| `indent` | two spaces | Indentation unit. |

Returns `BuildResult`:

```ts
{
  code: string;                                   // the script
  blueprints: CompiledBlueprint[];                // per blueprint: id, name, code, helpers, diagnostics
  diagnostics: (Diagnostic & { blueprintId })[];
  hasErrors: boolean;                             // still built: broken parts are left out
}
```

Output layout:

```js
/* banner */
(function () {
  'use strict';
  var blueprints = [ { id: "…", when: null | "selector", run: function (root, ctx) { …; return dispose; } }, … ];
  function start(doc) { … }      // runs each blueprint whose `when` matches; returns dispose-all
  // Runtime helpers             // only those used, each once
  …
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(document); });
  else start(document);
})();
```

The code is **ES5** and every string in it is a JSON literal made safe for `<script>` (`</script>`, `<!--`, U+2028/2029 escaped), so it can be inlined in HTML.

## `buildStandalone(blueprint, registry, options?)`

One blueprint (normally a `component`) as a self-contained function expression, helpers included:

```js
function (root, ctx) { /* helpers */ return (function (root, ctx) { …; return dispose; })(root, ctx); }
```

Call it once per instance with the element and `{ params }`:

```js
const { code } = buildStandalone(bp, registry);
const run = (0, eval)(`(${code})`);
const dispose = run(element, { params: { delay: 300 } });
```

Takes the `CompileOptions` (`comments`, `title`, `indent`).

## `compileBlueprint(blueprint, registry, options?)`

The lower level: one blueprint to `CompiledBlueprint` — `code` is `function (root, ctx) { … }` *without* helpers; `helpers` lists the helper names it calls (`resolveHelpers(names)` sorts them with dependencies; `HELPERS[name].code` is the source). Use it to assemble your own output format.

## `validateBlueprint(blueprint, registry)`

Structural checks without compiling. `buildScript` and `compileBlueprint` report the same problems plus compile-time ones.

## Diagnostics

```ts
interface Diagnostic {
  severity: 'error' | 'warning';
  code: string;          // stable, see below
  message: string;       // English
  args?: string[];       // values for a translated message (`diag.<code>` with %s)
  nodeId?: string; pinId?: string; link?: Link;
}
```

| Code | Severity | Meaning |
|---|---|---|
| `unknown-node` | error | No definition for the node type. |
| `duplicate-node` | error | Two nodes share an id. |
| `dangling-link` | error | A wire points to a missing node. |
| `dangling-pin` | error | A wire points to a missing pin (e.g. a dynamic pin that disappeared). |
| `type-mismatch` | error | The wire connects incompatible pin types. |
| `multiple-inputs` | error | More than one wire into a data input. |
| `required-input` | error | A required input has neither a wire nor a value. |
| `required-prop` | error | A required setting is empty. |
| `unknown-variable` | error | A variable node refers to a missing variable. |
| `bad-selector` | error | A selector value is not valid CSS. |
| `cycle` | error | Pure nodes depend on themselves. |
| `compile-error` | error | A node's `compile` threw, or asked for a missing output. |
| `node-warning` | warning | Reported by a node with `c.warn()`. |
| `unreachable` | warning | Not connected to any event; never runs. |
| `no-events` | warning | The blueprint has no event node. |

A broken node never breaks the build: it is left out and reported. `diagnosticText(t, d)` from `blueprintsjs/editor` gives the translated message.

## Runtime helpers

Generated code calls small functions named `__bp_<name>`; only the ones used are emitted:

| Helper | Does |
|---|---|
| `list` | anything → array (NodeList, single element, null) |
| `on` | `addEventListener` + registers removal |
| `delegate` | delegated element event on the root (hover/focus mapped to bubbling events) |
| `q` | elements by selector: in the root, within elements, or `closest` |
| `els` | value → elements (a selector string or elements) |
| `timeout`, `interval` | timers that are cleared on dispose |
| `show`, `hide`, `visible` | display helpers that remember the original `display` |
| `dispatch` | `CustomEvent` with detail |
| `lib` | reach globals by path: `get`, `call`, `create` (`new`), `method` |
| `store` | `localStorage` that never throws |

Nodes ask for them through `c.h(name)` (see [Writing nodes](custom-nodes.md)).

## Schema helpers

```ts
createBlueprint({ name, kind?, ...rest })   // fills defaults, new id `bp_…`
normalizeBlueprint(anything)                // safe load: fixes types, drops broken nodes/wires
uid(prefix)                                 // short random id
SCHEMA_VERSION                              // 1
jsLiteral(value) / ident(text)              // script-safe literal / identifier
```
