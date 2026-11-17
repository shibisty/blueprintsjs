// Post-processes the declarations emitted by tsc (dist/**/*.d.ts):
//  - relative imports get explicit extensions, as Node16/NodeNext resolution requires
//    ('./core/types' → './core/types.js', './nodes' → './nodes/index.js');
//  - every file gets a CommonJS twin *.d.cts whose imports point to *.cjs,
//    so `require('blueprintsjs')` is typed as CommonJS ("exports" → "require" → "types").
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = join(import.meta.dirname, '..', 'dist');
const walk = (d) =>
  readdirSync(d).flatMap((f) => {
    const p = join(d, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.d.ts') ? [p] : [];
  });

const fix = (file, src, ext) =>
  src.replace(/(from\s+|import\(\s*)(['"])(\.\.?\/[^'"]*)\2/g, (m, pre, q, spec) => {
    if (/\.(c|m)?js$/.test(spec)) spec = spec.replace(/\.(c|m)?js$/, '');
    const abs = resolve(dirname(file), spec);
    let target;
    if (existsSync(abs + '.d.ts')) target = spec + '.' + ext;
    else if (existsSync(join(abs, 'index.d.ts'))) target = spec.replace(/\/$/, '') + '/index.' + ext;
    else throw new Error(`${file}: cannot resolve ${spec}`);
    return `${pre}${q}${target}${q}`;
  });

const files = walk(root);
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  writeFileSync(f, fix(f, src, 'js'));
  writeFileSync(f.replace(/\.d\.ts$/, '.d.cts'), fix(f, src, 'cjs'));
}
console.log(`declarations: ${files.length} .d.ts fixed, ${files.length} .d.cts written`);
