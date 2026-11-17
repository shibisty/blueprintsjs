/**
 * Automatic layout for graphs that come without positions (generated, read-only views): layered,
 * left to right along the links. Layers by longest path (cycles are broken by DFS order), order
 * inside a layer by the barycentre of the previous layer, a few sweeps both ways.
 */
import type { Blueprint } from './types';

export interface LayoutOptions {
  /** Horizontal gap between layers (default 120). */
  gapX?: number;
  /** Vertical gap between nodes in a layer (default 28). */
  gapY?: number;
  /** Node size used for spacing (default 220 × height from `height`). */
  width?: (id: string) => number;
  height?: (id: string) => number;
  /** Top-left corner (default [0, 0]). */
  origin?: [number, number];
}

/** Sets `pos` of every node in place and returns the blueprint. */
export function autoLayout(bp: Blueprint, o: LayoutOptions = {}): Blueprint {
  const gapX = o.gapX ?? 120, gapY = o.gapY ?? 28, W = o.width ?? (() => 220), H = o.height ?? (() => 80), [ox, oy] = o.origin ?? [0, 0];
  const ids = bp.nodes.map((n) => n.id), index = new Map(ids.map((id, i) => [id, i]));
  const out = new Map<string, string[]>(ids.map((id) => [id, []])), inc = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const l of bp.links) {
    const a = l.from[0], b = l.to[0];
    if (a === b || !index.has(a) || !index.has(b)) continue;
    out.get(a)!.push(b); inc.get(b)!.push(a);
  }
  // убрать обратные рёбра (циклы) обходом в глубину
  const state = new Map<string, 0 | 1 | 2>(), back = new Set<string>();
  const dfs = (v: string) => {
    state.set(v, 1);
    for (const w of out.get(v)!) {
      if (state.get(w) === 1) back.add(`${v}>${w}`);
      else if (!state.get(w)) dfs(w);
    }
    state.set(v, 2);
  };
  for (const id of ids) if (!inc.get(id)!.length && !state.get(id)) dfs(id);
  for (const id of ids) if (!state.get(id)) dfs(id);
  const fwd = (v: string) => out.get(v)!.filter((w) => !back.has(`${v}>${w}`));
  const preds = (v: string) => inc.get(v)!.filter((u) => !back.has(`${u}>${v}`));
  // слой = длина самого длинного пути от истока
  const layer = new Map<string, number>();
  const visit = (v: string): number => {
    const known = layer.get(v);
    if (known !== undefined) return known;
    layer.set(v, 0);
    const l = Math.max(0, ...preds(v).map((u) => visit(u) + 1));
    layer.set(v, l);
    return l;
  };
  ids.forEach(visit);
  const layers: string[][] = [];
  for (const id of ids) (layers[layer.get(id)!] ??= []).push(id);
  // порядок внутри слоя: барицентр соседей, несколько проходов
  const pos = new Map<string, number>();
  const setPos = () => layers.forEach((L) => L.forEach((id, i) => pos.set(id, i)));
  setPos();
  const bary = (v: string, ns: string[]) => (ns.length ? ns.reduce((a, u) => a + pos.get(u)!, 0) / ns.length : pos.get(v)!);
  for (let it = 0; it < 4; it++) {
    for (let i = 1; i < layers.length; i++) layers[i]!.sort((a, b) => bary(a, preds(a)) - bary(b, preds(b)) || index.get(a)! - index.get(b)!), setPos();
    for (let i = layers.length - 2; i >= 0; i--) layers[i]!.sort((a, b) => bary(a, fwd(a)) - bary(b, fwd(b)) || index.get(a)! - index.get(b)!), setPos();
  }
  // координаты: слои — колонки, внутри — столбиком по центру самой высокой колонки
  const colH = layers.map((L) => L.reduce((a, id) => a + H(id) + gapY, -gapY));
  const maxH = Math.max(0, ...colH);
  let x = ox;
  const byId = new Map(bp.nodes.map((n) => [n.id, n]));
  layers.forEach((L, i) => {
    let y = oy + (maxH - colH[i]!) / 2;
    for (const id of L) { byId.get(id)!.pos = [Math.round(x), Math.round(y)]; y += H(id) + gapY; }
    x += Math.max(...L.map(W)) + gapX;
  });
  return bp;
}
