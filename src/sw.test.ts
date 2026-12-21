import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Il service worker è un file a sé in public/: qui si esegue con un browser finto, quel tanto che serve all'installazione.

const PAGE = `<!doctype html><html><head>
  <link rel="icon" href="/pos-mercatino/favicon.svg" />
  <script type="module" crossorigin src="/pos-mercatino/assets/index-abc.js"></script>
  <link rel="stylesheet" crossorigin href="/pos-mercatino/assets/index-def.css">
</head><body><a href="https://example.org/altrove">fuori</a></body></html>`;

async function install(): Promise<Set<string>> {
  const base = 'https://cassa.test/pos-mercatino/sw.js';
  const saved = new Set<string>();
  const path = (url: string) => new URL(url, base).pathname;
  const cache = {
    addAll: async (urls: string[]) => urls.forEach((u) => saved.add(path(u))),
    put: async (url: string) => void saved.add(path(url)),
  };
  const handlers = new Map<string, (event: unknown) => void>();
  const self = {
    location: new URL(base),
    addEventListener: (type: string, handler: (event: unknown) => void) => handlers.set(type, handler),
    skipWaiting: () => {},
  };
  const run = new Function('self', 'caches', 'fetch', readFileSync('public/sw.js', 'utf8'));
  run(self, { open: async () => cache }, async () => new Response(PAGE));
  let done: Promise<unknown> = Promise.resolve();
  handlers.get('install')!({ waitUntil: (p: Promise<unknown>) => (done = p) });
  await done;
  return saved;
}

describe('service worker', () => {
  it('alla prima visita salva la pagina con il suo codice e il suo stile: poi si apre anche senza rete', async () => {
    const saved = await install();
    expect(saved).toContain('/pos-mercatino/');
    expect(saved).toContain('/pos-mercatino/assets/index-abc.js');
    expect(saved).toContain('/pos-mercatino/assets/index-def.css');
  });

  it('salva i caratteri di tutti i temi e niente da altri siti', async () => {
    const saved = await install();
    for (const font of ['public-sans', 'rubik', 'sofia-sans-semi-condensed']) {
      expect(saved).toContain(`/pos-mercatino/fonts/${font}-latin.woff2`);
    }
    expect([...saved].filter((p) => p.includes('altrove'))).toEqual([]);
  });
});
