import { afterEach } from 'vitest';

if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = function () {};
if (!(globalThis as any).CSS?.escape) (globalThis as any).CSS = { ...(globalThis as any).CSS, escape: (s: string) => s.replace(/["\\]/g, '\\$&') };

afterEach(() => {
  if (typeof document !== 'undefined') document.getElementById('bpe-style')?.remove();
});
