import { describe, expect, it } from 'vitest';
import { foreignRegistryHosts } from './check-lockfile.mjs';

const lock = (...urls: string[]) => ({
  packages: {
    '': { name: 'app' },
    ...Object.fromEntries(urls.map((resolved, i) => [`node_modules/p${i}`, { resolved }])),
  },
});

describe('foreignRegistryHosts', () => {
  it('accepts a lockfile that only uses the public npm registry', () => {
    expect(foreignRegistryHosts(lock('https://registry.npmjs.org/a/-/a-1.0.0.tgz'))).toEqual([]);
  });

  it('reports any other registry host once', () => {
    const found = foreignRegistryHosts(
      lock(
        'https://registry.npmjs.org/a/-/a-1.0.0.tgz',
        'https://registry.example.com/npm/b/-/b-1.0.0.tgz',
        'https://registry.example.com/npm/c/-/c-1.0.0.tgz',
      ),
    );
    expect(found).toEqual(['registry.example.com']);
  });

  it('ignores entries without a resolved url (the root package, workspaces, links)', () => {
    expect(
      foreignRegistryHosts({ packages: { '': {}, 'node_modules/x': { link: true } } }),
    ).toEqual([]);
  });
});
