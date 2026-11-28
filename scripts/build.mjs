import { build as viteBuild } from 'vite';
import { build } from 'esbuild';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';
await viteBuild({ root: resolve('apps/desktop'), base: '/', plugins: [react(), tailwindcss()], build: { outDir: resolve('dist/renderer'), emptyOutDir: true } });
await build({ entryPoints: ['apps/desktop/electron/main.ts'], bundle: true, platform: 'node', format: 'cjs', packages: 'external', outfile: 'dist/main.cjs', target: 'node24' });
await build({ entryPoints: ['apps/desktop/electron/preload.ts'], bundle: true, platform: 'node', format: 'cjs', external: ['electron'], outfile: 'dist/preload.cjs', target: 'node24' });
