import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildGuides, GUIDE_FOR_VIEW, guideToHtml, parseGuide, parseInline, parseMarkdown, readerBody, resolveLink, slugify } from './guide';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const DOC = `---
id: placements
titulo: "Placements · demo"
seccion: Placements
video: /guia/02-placements.mp4
actualizado: 2026-12-09
---

# Placements

### 1. Pega el enlace
**Texto:** Pulsa **Leer carpeta**.
**Voz:** «Pega el enlace.»
**Pantalla:** pegar el enlace.

## Guion del vídeo
### Escena 1
**Voz:** «Hola.»
`;

test('frontmatter, poster and section come from the guide header', () => {
  const g = parseGuide('02-placements/placements.md', DOC);
  assert.equal(g.id, 'placements');
  assert.equal(g.title, 'Placements · demo');
  assert.equal(g.section, 'Placements');
  assert.equal(g.video, '/guia/02-placements.mp4');
  assert.equal(g.poster, '/guia/02-placements.jpg');
  assert.equal(g.updated, '2026-12-09');
});

test('the reader body drops the video script and the Voz / Pantalla lines, and keeps the Texto', () => {
  const body = readerBody(DOC.split('---\n').slice(2).join('---\n'));
  assert.match(body, /Pulsa \*\*Leer carpeta\*\*\./);
  assert.doesNotMatch(body, /Voz|Pantalla|Guion|Texto:/);
});

test('a video value that is not a path ("no", "sí (4)") means no video; an unknown section means none', () => {
  const g = parseGuide('x.md', '---\nid: x\nseccion: (todas)\nvideo: sí (4)\n---\n# X\n');
  assert.equal(g.video, undefined);
  assert.equal(g.section, undefined);
});

test('heading anchors match the links written in the guide', () => {
  assert.equal(slugify('Tarea: crear placements (New Placement)'), 'tarea-crear-placements-new-placement');
  assert.equal(slugify('Tarea: editar creatividades en masa (Edit)'), 'tarea-editar-creatividades-en-masa-edit');
  assert.equal(slugify('Bulk naming'), 'bulk-naming');
});

test('relative links resolve to guide paths', () => {
  assert.deepEqual(resolveLink('02-placements/placements.md', '../00-inicio/conceptos-clave.md#bulk-naming'),
    { path: '00-inicio/conceptos-clave.md', anchor: 'bulk-naming' });
  assert.deepEqual(resolveLink('08-traficar-desde-carpeta/README.md', 'completar-ads.md'),
    { path: '08-traficar-desde-carpeta/completar-ads.md', anchor: undefined });
  assert.deepEqual(resolveLink('README.md', '03-ads/ads.md'), { path: '03-ads/ads.md', anchor: undefined });
  assert.equal(resolveLink('README.md', 'https://example.com'), undefined);
});

test('markdown blocks: headings, nested lists, tables and quotes', () => {
  const blocks = parseMarkdown([
    '## Tarea', '', '1. Uno', '2. Dos:', '   - **A**', '   - B', '3. Tres', '',
    '| Quiero | Ve a |', '|---|---|', '| x | [Y](y.md) |', '', '> Nota', '', 'Texto',
    'seguido.',
  ].join('\n'));
  assert.deepEqual(blocks.map((b) => b.kind), ['heading', 'list', 'table', 'quote', 'paragraph']);
  const list = blocks[1] as Extract<typeof blocks[number], { kind: 'list' }>;
  assert.equal(list.ordered, true);
  assert.equal(list.items.length, 3);
  assert.equal(list.items[1].children.length, 1);
  assert.equal((blocks[4] as { text: string }).text, 'Texto seguido.');
});

test('inline: bold, italic, code and links', () => {
  assert.deepEqual(parseInline('Pulsa **Leer** y *mira* `x` en [Ads](../03-ads/ads.md).'), [
    { kind: 'text', text: 'Pulsa ' },
    { kind: 'bold', children: [{ kind: 'text', text: 'Leer' }] },
    { kind: 'text', text: ' y ' },
    { kind: 'italic', children: [{ kind: 'text', text: 'mira' }] },
    { kind: 'text', text: ' ' },
    { kind: 'code', text: 'x' },
    { kind: 'text', text: ' en ' },
    { kind: 'link', href: '../03-ads/ads.md', children: [{ kind: 'text', text: 'Ads' }] },
    { kind: 'text', text: '.' },
  ]);
});

test('the real guide: every view has its guide, every internal link and video exists', () => {
  const root = path.resolve(HERE, '../docs/guia');
  const files: Record<string, string> = {};
  const walk = (dir: string) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (e.name.endsWith('.md')) files[path.relative(root, full).replace(/\\/g, '/')] = fs.readFileSync(full, 'utf8');
  });
  walk(root);
  const { guides, shortcuts } = buildGuides(files);
  assert.ok(shortcuts && shortcuts.includes('|'));
  const ids = new Set(guides.map((g) => g.id));
  for (const id of Object.values(GUIDE_FOR_VIEW)) assert.ok(ids.has(id!), `falta la guía ${id}`);
  const anchorsOf = (p: string) => new Set(parseMarkdown(guides.find((g) => g.path === p)!.body)
    .filter((b) => b.kind === 'heading').map((b) => (b as { anchor: string }).anchor));
  const sources = [...guides.map((g) => [g.path, g.body]), ['README.md', shortcuts!]];
  for (const [from, body] of sources) {
    for (const m of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = resolveLink(from, m[1]);
      if (!target) continue;
      assert.ok(guides.some((g) => g.path === target.path), `${from}: enlace roto ${m[1]}`);
      if (target.anchor) assert.ok(anchorsOf(target.path).has(target.anchor), `${from}: ancla rota ${m[1]}`);
    }
  }
  for (const g of guides.filter((x) => x.video)) {
    assert.ok(fs.existsSync(path.resolve(HERE, '../public', `.${g.video}`)), `falta el vídeo ${g.video}`);
  }

  // The downloadable (printed) guide: every page, and every internal link points inside the document.
  const html = guideToHtml(guides, shortcuts, 'https://app.test', '09/12/2026');
  for (const g of guides) assert.ok(html.includes(`id="g-${g.id}"`), `falta ${g.id} en el PDF`);
  const ids2 = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/href="#([^"]*)"/g)) assert.ok(ids2.has(m[1]), `enlace roto en el PDF: #${m[1]}`);
  assert.ok(html.includes('https://app.test/guia/02-placements.mp4'));
  assert.ok(!/\*\*(Voz|Pantalla)/.test(html));
});
