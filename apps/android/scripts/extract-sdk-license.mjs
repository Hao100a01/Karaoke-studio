import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const source = new URL('.android-cache/cache/sdkbin-1_b75fa71f-repository2-4_xml', root);
const destination = new URL('ANDROID-SDK-LICENSE.txt', root);
const xml = await readFile(source, 'utf8');
const match = /<license\s+id="android-sdk-license"\s+type="text">([\s\S]*?)<\/license>/.exec(xml);
if (!match) throw new Error('Official cached android-sdk-license element not found.');
const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const text = match[1].replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos);/gi, (_, entity) => {
  if (entity.startsWith('#x')) return String.fromCodePoint(parseInt(entity.slice(2), 16));
  if (entity.startsWith('#')) return String.fromCodePoint(parseInt(entity.slice(1), 10));
  return named[entity];
});
await writeFile(destination, `${text}\n\n--- SOURCE REFERENCE (not part of agreement) ---\nLicense ID: android-sdk-license\nOfficial repository: https://dl.google.com/android/repository/repository2-4.xml\nCached file: ${fileURLToPath(source)}\nExtracted without translating or rewriting the agreement. No acceptance recorded.\n`, 'utf8');
console.log(`Extracted android-sdk-license (${text.length} characters) to ${fileURLToPath(destination)}. No licenses accepted.`);
