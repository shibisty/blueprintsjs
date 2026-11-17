import { describe, expect, it } from 'vitest';
import { BUILTIN_NODES, createRegistry } from '../src';
import { createText, defaultText, diagnosticText, GraphEditor } from '../src/editor';
import { locales, ru, uk } from '../src/locales';
import { POPUP_BLUEPRINT } from './fixtures/popup';

const placeholders = (s: string) => (s.match(/%s/g) || []).length;

describe('locales', () => {
  it('ru/uk: every built-in node has a title and a description; same keys and placeholders in both', () => {
    expect(locales).toEqual({ ru, uk });
    for (const [lang, d] of Object.entries(locales)) {
      for (const n of BUILTIN_NODES) {
        expect(d[`node.${n.type}`], `${lang} node.${n.type}`).toBeTruthy();
        expect(d[`desc.${n.type}`], `${lang} desc.${n.type}`).toBeTruthy();
      }
    }
    expect(Object.keys(ru).sort()).toEqual(Object.keys(uk).sort());
    for (const k of Object.keys(ru)) expect(placeholders(uk[k]), k).toBe(placeholders(ru[k]));
  });

  it('createText: first dictionary with the key wins, then the English fallback; %s in order', () => {
    const t = createText({ 'ui.done': 'OK!' }, null, ru);
    expect(t('ui.done', 'Done')).toBe('OK!');
    expect(t('ui.graph', 'Graph')).toBe(ru['ui.graph']);
    expect(t('nope', 'Fallback %s/%s', 1, 'b')).toBe('Fallback 1/b');
    expect(createText()('x', 'A %s', 'z')).toBe('A z');
    expect(defaultText('x', '%s+%s', 1, 2)).toBe('1+2');
  });

  it('diagnostics are translated with translated labels', () => {
    const t = createText(ru);
    const msg = diagnosticText(t, { code: 'required-input', message: 'Input "Target" is not set', args: ['Target'] });
    expect(ru['diag.required-input']).toBeTruthy();
    expect(msg).not.toContain('is not set');
    expect(msg).toContain(ru['label.Target'] || 'Target');
  });

  it('the editor renders in Russian with createText(ru)', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const ed = new GraphEditor({ blueprint: POPUP_BLUEPRINT, registry: createRegistry(), t: createText(ru) }).mount(host);
    expect(host.textContent).toContain(ru['ui.done']);
    expect(host.textContent).toContain(ru['node.event.element']);
    ed.destroy();
    expect(host.children.length).toBe(0);
    host.remove();
  });
});
