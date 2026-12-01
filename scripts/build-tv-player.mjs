import {build} from 'esbuild';
await build({entryPoints:['apps/android/player/index.ts'],bundle:true,platform:'browser',format:'iife',target:'chrome90',outfile:'apps/android/assets/host-player.js'});
