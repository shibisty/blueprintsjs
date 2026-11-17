/**
 * blueprintsjs/locales — translations of the graph editor: UI, categories, built-in node
 * titles and descriptions, pin/setting labels and diagnostics. English is built into the
 * editor and the node definitions, so it has no dictionary here.
 *
 *   import { GraphEditor, createText } from 'blueprintsjs/editor';
 *   import { ru } from 'blueprintsjs/locales';
 *   new GraphEditor(host, { blueprint, registry, t: createText(ru) });
 *
 * @module
 */
import ru from './ru';
import uk from './uk';

export type Dictionary = Record<string, string>;
export { ru, uk };
/** All bundled dictionaries by language code. */
export const locales: Record<string, Dictionary> = { ru, uk };
