import { mkdir, writeFile } from 'node:fs/promises';

const baseUrl = 'https://firstsnow.henne-unimog.de/';
const targetUrl = new URL('../.cache/first-snow/', import.meta.url);
const files = ['challenge.js', 'festival.js'];

await mkdir(targetUrl, { recursive: true });

for (const file of files) {
  const response = await fetch(new URL(file, baseUrl));
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  const source = await response.text();
  await writeFile(new URL(file, targetUrl), source, 'utf8');
  console.log(`Geladen: ${file}`);
}
