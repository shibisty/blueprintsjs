import { defineConfig, type UserConfig } from 'vite';

// Three builds into dist/ (see "build" in package.json):
//   --mode es   ESM for the three entries; shared code in chunks/*.js, so `blueprintsjs`
//               and `blueprintsjs/editor` share one NodeRegistry class;
//   --mode cjs  the same as CommonJS (*.cjs — the package is "type": "module");
//   --mode umd  one browser bundle with everything → `window.Blueprints`.
export default defineConfig(({ mode }): UserConfig => {
  if (mode === 'umd')
    return {
      build: {
        emptyOutDir: false,
        sourcemap: true,
        lib: { entry: 'src/umd.ts', name: 'Blueprints', formats: ['umd'], fileName: () => 'blueprintsjs.umd.cjs' },
        rollupOptions: { output: { exports: 'named' } },
      },
    };
  const cjs = mode === 'cjs';
  const ext = cjs ? 'cjs' : 'js';
  return {
    build: {
      emptyOutDir: !cjs,
      sourcemap: true,
      minify: false,
      lib: {
        entry: { index: 'src/index.ts', editor: 'src/editor/index.ts', locales: 'src/locales/index.ts' },
        formats: [cjs ? 'cjs' : 'es'],
        fileName: (_format, name) => `${name}.${ext}`,
      },
      rollupOptions: { output: { exports: 'named', chunkFileNames: `chunks/[name]-[hash].${ext}` } },
    },
  };
});
