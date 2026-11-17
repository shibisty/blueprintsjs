// @vitest-environment node
import { parse } from 'acorn';
import { describe, expect, it } from 'vitest';
import { buildScript, buildStandalone, compileBlueprint, createRegistry, validateBlueprint } from '../src';
import { locales } from '../src/locales';
import { POPUP_BLUEPRINT } from './fixtures/popup';

describe('core without a DOM (Node, workers, build tools)', () => {
  it('has no document/window here', () => {
    expect(typeof (globalThis as any).document).toBe('undefined');
  });

  it('validates, compiles and builds the popup blueprint', () => {
    const registry = createRegistry();
    expect(validateBlueprint(POPUP_BLUEPRINT, registry).filter((d) => d.severity === 'error')).toEqual([]);
    const c = compileBlueprint(POPUP_BLUEPRINT, registry);
    expect(c.code).toContain('function');
    const { code, hasErrors } = buildScript([POPUP_BLUEPRINT], registry);
    expect(hasErrors).toBe(false);
    expect(() => parse(code, { ecmaVersion: 5 })).not.toThrow();
    const comp = buildStandalone({ ...POPUP_BLUEPRINT, kind: 'component', component: { type: 'bp-x' } } as any, registry);
    expect(() => parse(`(${comp.code})`, { ecmaVersion: 5 })).not.toThrow();
  });

  it('locales load without a DOM', () => {
    expect(Object.keys(locales)).toEqual(['ru', 'uk']);
  });
});
