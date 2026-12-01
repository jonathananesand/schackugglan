// Fails when package-lock.json resolves packages from anywhere except the public npm registry.
// A private or company registry URL in the lockfile breaks CI (no credentials there) and leaks
// internal hostnames into a public repository. See .npmrc.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const PUBLIC_HOST = 'registry.npmjs.org';

export function foreignRegistryHosts(lock) {
  const hosts = new Set();
  for (const entry of Object.values(lock.packages ?? {})) {
    if (typeof entry.resolved !== 'string') continue;
    const host = new URL(entry.resolved).host;
    if (host !== PUBLIC_HOST) hosts.add(host);
  }
  return [...hosts];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
  const foreign = foreignRegistryHosts(lock);
  if (foreign.length > 0) {
    console.error(`package-lock.json resolves packages from ${foreign.join(', ')}.`);
    console.error(
      'Only https://registry.npmjs.org/ is allowed. Reinstall with the project .npmrc:',
    );
    console.error('  rm -rf node_modules package-lock.json && npm install');
    process.exit(1);
  }
}
