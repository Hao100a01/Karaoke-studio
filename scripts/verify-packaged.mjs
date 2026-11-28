import {resolve} from 'node:path';
process.env.ATFUTA_TEST_EXECUTABLE=resolve(process.argv[2]??'releases/win-unpacked/ATFUTA Karaoke Studio.exe');
await import(process.argv.includes('--search')?'./verify-v03.mjs':'./verify-desktop.mjs');
