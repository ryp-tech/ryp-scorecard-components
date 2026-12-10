import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

// Library build: emits both ESM and CJS, plus a single bundled .d.ts via
// vite-plugin-dts. react / react-dom / recharts stay external (peer deps) so
// consumers reuse their own copies and there's only one React (and one
// recharts) instance at runtime.
export default defineConfig({
  plugins: [
    react(),
    dts({ insertTypesEntry: true, rollupTypes: true }),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'RypScorecardComponents',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime', 'recharts', 'react-day-picker'],
      output: {
        globals: { react: 'React', 'react-dom': 'ReactDOM', recharts: 'Recharts' },
      },
    },
    sourcemap: true,
  },
});
