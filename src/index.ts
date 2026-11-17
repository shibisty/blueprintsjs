/**
 * blueprintsjs — visual scripting graphs (blueprints) compiled to plain JavaScript.
 *
 * This entry is the core: graph model, node registry, the built-in nodes, validation and
 * the compiler. It touches no DOM and runs in Node, a worker or the browser.
 * The visual editor is in `blueprintsjs/editor`, its translations in `blueprintsjs/locales`.
 *
 * @module
 */
export * from './core/types';
export { NodeRegistry, defineNode, canConnect, defaultProps } from './core/registry';
export { compileBlueprint, jsLiteral, ident } from './core/compile';
export type { CompiledBlueprint, CompileOptions } from './core/compile';
export { buildScript, buildStandalone, DEFAULT_BANNER } from './core/build';
export type { BuildOptions, BuildResult } from './core/build';
export { HELPERS, HELPER_PREFIX, resolveHelpers } from './core/helpers';
export type { HelperDef } from './core/helpers';
export { validateBlueprint } from './core/validate';
export { createBlueprint, normalizeBlueprint, uid, SCHEMA_VERSION } from './core/schema';
export * from './nodes';
export { autoLayout } from './core/layout';
export type { LayoutOptions } from './core/layout';
export { VERSION } from './version';
