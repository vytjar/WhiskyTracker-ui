// Copies the backend's OpenAPI contract into this repo and regenerates TypeScript types.
// Usage: npm run api:sync [-- path/to/openapi.json]
import { copyFile, mkdir, access, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(process.argv[2] ?? resolve(root, '../WhiskyTracker/contract/openapi.json'));
const contract = resolve(root, 'api/openapi.json');
const types = resolve(root, 'src/api/schema.d.ts');

try {
  await access(source);
} catch {
  console.error(`API contract not found: ${source}`);
  console.error('The backend publishes it at ../WhiskyTracker/contract/openapi.json.');
  console.error(
    'Check out the backend branch that has it, or pass a path: npm run api:sync -- <file>',
  );
  process.exit(1);
}

await mkdir(dirname(contract), { recursive: true });
await copyFile(source, contract);
const ast = await openapiTS(pathToFileURL(contract));
await writeFile(types, astToString(ast));
console.log(`Synced ${source}\n  -> api/openapi.json\n  -> src/api/schema.d.ts`);
