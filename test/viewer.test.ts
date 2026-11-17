// Read-only viewer: the graph is shown but cannot be changed; display-only nodes (no compile); auto layout.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { autoLayout, createBlueprint, defineNode, NodeRegistry, type Blueprint } from '../src';
import { GraphEditor } from '../src/editor';
import { POPUP_BLUEPRINT } from './fixtures/popup';
import { registry } from './helpers/run';

let ed: GraphEditor | undefined;
afterEach(() => { ed?.destroy(); ed = undefined; });
const ptr = (el: Element, type: string, o: MouseEventInit = {}) =>
  el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX: 0, clientY: 0, ...o }));
const key = (k: string, o: KeyboardEventInit = {}) => ed!.root.querySelector('.bpe-canvas')!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...o }));
const clone = (bp: Blueprint) => JSON.parse(JSON.stringify(bp)) as Blueprint;

describe('read-only viewer', () => {
  it('shows the graph without palette, details, undo or name editing', () => {
    ed = new GraphEditor({ blueprint: clone(POPUP_BLUEPRINT), registry, readonly: true }).mount();
    expect(ed.root.classList.contains('is-readonly')).toBe(true);
    expect(ed.root.querySelectorAll('.bpe-node')).toHaveLength(4);
    expect(ed.root.querySelector('.bpe-palette')).toBeNull();
    expect(ed.root.querySelector('.bpe-name')).toBeNull();
    expect(ed.root.querySelector('.bpe-title')!.textContent).toBe(POPUP_BLUEPRINT.name);
    expect(ed.root.querySelector('.bpe-tabs')).toBeNull();
    expect(ed.root.querySelectorAll('input.bpe-lit')).toHaveLength(0);
  });

  it('links cannot be changed: no wiring, alt-click, delete, paste, undo or search', () => {
    const bp = clone(POPUP_BLUEPRINT), onChange = vi.fn();
    ed = new GraphEditor({ blueprint: bp, registry, readonly: true, onChange }).mount();
    const before = JSON.stringify(ed.state.toJSON().links);
    const canvas = ed.root.querySelector('.bpe-canvas')!;
    const dot = ed.root.querySelector('.bpe-pin[data-side="out"] .bpe-dot')!;
    (document as any).elementFromPoint = () => ed!.root.querySelector('.bpe-pin[data-side="in"]');
    ptr(dot, 'pointerdown'); ptr(canvas, 'pointermove', { clientX: 80, clientY: 40 }); ptr(canvas, 'pointerup', { clientX: 80, clientY: 40 });
    ptr(ed.root.querySelector('.bpe-pin[data-side="in"].is-linked .bpe-dot')!, 'pointerdown', { altKey: true }); ptr(canvas, 'pointerup');
    ed.state.select(['open']); key('Delete'); key('x', { ctrlKey: true }); key('v', { ctrlKey: true }); key('z', { ctrlKey: true }); key('c');
    canvas.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    delete (document as any).elementFromPoint;
    expect(ed.root.querySelector('.bpe-search')).toBeNull();
    expect(ed.state.node('open')).toBeTruthy();
    expect(JSON.stringify(ed.state.toJSON().links)).toBe(before);
    expect(ed.state.bp.comments ?? []).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('node clicks, status classes and refresh', () => {
    const onNodeClick = vi.fn(), done = new Set<string>();
    ed = new GraphEditor({ blueprint: clone(POPUP_BLUEPRINT), registry, readonly: true, onNodeClick, nodeClass: (n) => (done.has(n.id) ? 'is-done' : undefined) }).mount();
    const node = ed.root.querySelector('.bpe-node[data-id="open"]')!;
    ptr(node, 'pointerdown'); ptr(ed.root.querySelector('.bpe-canvas')!, 'pointerup');
    expect(onNodeClick).toHaveBeenCalledTimes(1);
    expect(onNodeClick.mock.calls[0]![0].id).toBe('open');
    done.add('open'); ed.refresh();
    expect(ed.root.querySelector('.bpe-node[data-id="open"]')!.classList.contains('is-done')).toBe(true);
  });

  it('nodes are not moved unless movable', () => {
    ed = new GraphEditor({ blueprint: clone(POPUP_BLUEPRINT), registry, readonly: true }).mount();
    const pos = [...ed.state.node('open')!.pos], canvas = ed.root.querySelector('.bpe-canvas')!;
    ptr(ed.root.querySelector('.bpe-node[data-id="open"]')!, 'pointerdown');
    ptr(canvas, 'pointermove', { clientX: 120, clientY: 90 }); ptr(canvas, 'pointerup', { clientX: 120, clientY: 90 });
    expect(ed.state.node('open')!.pos).toEqual(pos);
  });
});

describe('display-only nodes and auto layout', () => {
  it('a node without compile() is registered and rendered', () => {
    const reg = new NodeRegistry().add(defineNode({ type: 'quest.stage', category: 'quest', title: 'Stage', ports: { inputs: [{ id: 'in', type: 'exec' }], outputs: [{ id: 'out', type: 'exec' }] } }));
    const bp = createBlueprint({ name: 'Q' });
    bp.nodes = [{ id: 'a', type: 'quest.stage', pos: [0, 0] }, { id: 'b', type: 'quest.stage', pos: [0, 0] }];
    bp.links = [{ from: ['a', 'out'], to: ['b', 'in'] }];
    ed = new GraphEditor({ blueprint: bp, registry: reg, readonly: true }).mount();
    expect(ed.root.querySelectorAll('.bpe-node')).toHaveLength(2);
  });

  it('layers follow links, cycles do not loop, siblings stack', () => {
    const bp = createBlueprint({ name: 'L' });
    bp.nodes = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, type: 't', pos: [0, 0] as [number, number] }));
    bp.links = [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd'], ['d', 'b'], ['d', 'e']].map(([x, y]) => ({ from: [x!, 'o'] as [string, string], to: [y!, 'i'] as [string, string] }));
    autoLayout(bp, { gapX: 100, width: () => 200, height: () => 50, gapY: 10 });
    const p = Object.fromEntries(bp.nodes.map((n) => [n.id, n.pos]));
    expect(p.a![0]).toBe(0);
    expect(p.b![0]).toBe(300);
    expect(p.c![0]).toBe(300);
    expect(p.d![0]).toBe(600);
    expect(p.e![0]).toBe(900);
    expect(p.b![1]).not.toBe(p.c![1]);
  });
});
