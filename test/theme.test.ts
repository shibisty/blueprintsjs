import { afterEach, describe, expect, it } from 'vitest';
import { GraphEditor, EDITOR_CSS, THEME_TOKENS } from '../src/editor';
import { graph, registry } from './helpers/run';

let ed: GraphEditor | undefined;
afterEach(() => {
  ed?.destroy();
  ed = undefined;
});

describe('editor themes', () => {
  it('dark by default; theme option and setTheme switch data-theme', () => {
    ed = new GraphEditor({ blueprint: graph([]), registry }).mount();
    expect(ed.root.dataset.theme).toBe('dark');
    expect(ed.theme).toBe('dark');
    ed.setTheme('light');
    expect(ed.root.dataset.theme).toBe('light');
    ed.destroy();
    ed = new GraphEditor({ blueprint: graph([]), registry, theme: 'auto' }).mount();
    expect(ed.theme).toBe('auto');
  });

  it('both themes define the same tokens, and the CSS uses only defined tokens', () => {
    expect(Object.keys(THEME_TOKENS.light).sort()).toEqual(Object.keys(THEME_TOKENS.dark).sort());
    const used = new Set([...EDITOR_CSS.matchAll(/var\(--bpe-([a-z0-9-]+)/g)].map((m) => m[1]));
    used.delete('accent'); // set by the host page, with a fallback
    for (const name of used) expect(THEME_TOKENS.dark, name).toHaveProperty(name);
  });

  it('no hard-coded theme colours are left in the rules', () => {
    const rules = EDITOR_CSS.split('\n').filter((l) => !/^\.bpe(\[data-theme=\w+\])?\{--bpe-|^@media|^\.bpe\[data-theme=light\] \.bpe-pin/.test(l));
    const left = rules.join('\n').match(/#[0-9a-f]{3,6}\b/gi) || [];
    // allowed: the accent fallback and white text on coloured headers / primary buttons
    expect(left.filter((c) => !/^#(d278c9|fff)$/i.test(c))).toEqual([]);
  });
});
