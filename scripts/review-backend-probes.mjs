import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
await mkdir('artifacts/audit-2026-11-30',{recursive:true});
await build({entryPoints:['tests/probes/review-2026-11-30.ts'],outfile:'artifacts/audit-2026-11-30/backend-probe.cjs',bundle:true,platform:'node',format:'cjs',packages:'external',target:'node24'});
const result=spawnSync(process.execPath,['artifacts/audit-2026-11-30/backend-probe.cjs'],{stdio:'inherit',windowsHide:true});
process.exitCode=result.status??1;
