// In-app guide: reads the docs/guia markdown files (the single source for the app, the videos and the Google Doc).
// Only the subset of markdown those files use is supported: headings, paragraphs, lists, tables and quotes.

import type { ViewType } from '../types';

export interface Guide {
  id: string;
  /** Path relative to docs/guia, e.g. "02-placements/placements.md". */
  path: string;
  title: string;
  /** App view the guide is about ("Ir a la sección"); undefined for general pages. */
  section?: ViewType;
  /** Served video ("/guia/02-placements.mp4") and its poster image. */
  video?: string;
  poster?: string;
  updated?: string;
  duration?: string;
  /** Markdown shown in the app: no frontmatter, no video script, no Voz/Pantalla lines. */
  body: string;
}

const VIEWS: ViewType[] = ['Campaigns', 'Placements', 'Ads', 'Creatives', 'Audit', 'AuditQuantcast', 'FormatReport',
  'TrafficFolder', 'QuantcastNative', 'Settings'];

const frontmatterOf = (raw: string): { meta: Record<string, string>; rest: string } => {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { meta: {}, rest: raw };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, '$1');
  }
  return { meta, rest: raw.slice(match[0].length) };
};

/** Drops what is only for the video recorder: the "## Guion del vídeo" section and the Voz / Pantalla lines. */
export const readerBody = (markdown: string): string => {
  const out: string[] = [];
  let skipping = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^##\s/.test(line)) skipping = /^##\s+Guion del v[ií]deo/i.test(line);
    if (skipping) continue;
    if (/^\*\*(Voz|Pantalla):\*\*/.test(line)) continue;
    out.push(line.replace(/^\*\*Texto:\*\*\s*/, ''));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
};

export const parseGuide = (path: string, raw: string): Guide => {
  const { meta, rest } = frontmatterOf(raw);
  const video = meta.video && meta.video.startsWith('/') ? meta.video : undefined;
  const section = VIEWS.find((v) => v === meta.seccion);
  const fallbackTitle = (rest.match(/^#\s+(.+)$/m) || [])[1] || path;
  return {
    id: meta.id || path.replace(/\.md$/, ''),
    path,
    title: meta.titulo || fallbackTitle,
    section,
    video,
    poster: video?.replace(/\.mp4$/, '.jpg'),
    updated: meta.actualizado,
    duration: meta.duracion,
    body: readerBody(rest),
  };
};

/** GitHub-style heading anchor: "Tarea: crear placements (New Placement)" → "tarea-crear-placements-new-placement". */
export const slugify = (text: string): string =>
  text.toLowerCase().trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s/g, '-');

/** Resolves a link written in `fromPath` ("../02-placements/placements.md#x") to a guide path + anchor. */
export const resolveLink = (fromPath: string, href: string): { path: string; anchor?: string } | undefined => {
  if (/^[a-z]+:/i.test(href)) return undefined; // external
  const [file, anchor] = href.split('#');
  if (!file) return { path: fromPath, anchor };
  if (!file.endsWith('.md')) return undefined;
  const parts = fromPath.split('/').slice(0, -1);
  for (const piece of file.split('/')) {
    if (piece === '..') parts.pop();
    else if (piece !== '.') parts.push(piece);
  }
  return { path: parts.join('/'), anchor };
};

// --- Markdown → blocks -------------------------------------------------------------------------

export type ListItem = { text: string; children: Block[] };
export type Block =
  | { kind: 'heading'; level: number; text: string; anchor: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: ListItem[] }
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'quote'; text: string };

const LIST_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/** Parses list lines starting at `start` with indent >= `indent`; returns the list and the next line index. */
const parseList = (lines: string[], start: number, indent: number): { block: Block; next: number } => {
  const first = lines[start].match(LIST_ITEM)!;
  const ordered = /\d/.test(first[2]);
  const items: ListItem[] = [];
  let i = start;
  while (i < lines.length) {
    const m = lines[i].match(LIST_ITEM);
    if (!m) {
      // Continuation line of the current item (indented text) or end of the list.
      if (lines[i].trim() && /^\s+/.test(lines[i]) && items.length) {
        items[items.length - 1].text += ' ' + lines[i].trim();
        i++;
        continue;
      }
      break;
    }
    const itemIndent = m[1].length;
    if (itemIndent < indent) break;
    if (itemIndent > indent && items.length) {
      const nested = parseList(lines, i, itemIndent);
      items[items.length - 1].children.push(nested.block);
      i = nested.next;
      continue;
    }
    items.push({ text: m[3], children: [] });
    i++;
  }
  return { block: { kind: 'list', ordered, items }, next: i };
};

export const parseMarkdown = (markdown: string): Block[] => {
  const lines = markdown.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, text: heading[2].trim(), anchor: slugify(heading[2]) });
      i++;
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const header = cells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push({ kind: 'table', header, rows });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const text: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) text.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ kind: 'quote', text: text.join(' ') });
      continue;
    }
    if (LIST_ITEM.test(line)) {
      const { block, next } = parseList(lines, i, line.match(LIST_ITEM)![1].length);
      blocks.push(block);
      i = next;
      continue;
    }
    const text: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>|\s*\|)/.test(lines[i]) && !LIST_ITEM.test(lines[i])) {
      text.push(lines[i++].trim());
    }
    blocks.push({ kind: 'paragraph', text: text.join(' ') });
  }
  return blocks;
};

// --- Inline -------------------------------------------------------------------------------------

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; children: Inline[] }
  | { kind: 'italic'; children: Inline[] }
  | { kind: 'code'; text: string }
  | { kind: 'link'; href: string; children: Inline[] };

const INLINE = /(\*\*([^*]+?)\*\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)\s]+)\))|(\*([^*\s][^*]*?)\*)/;

export const parseInline = (text: string): Inline[] => {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = rest.match(INLINE);
    if (!m || m.index === undefined) { out.push({ kind: 'text', text: rest }); break; }
    if (m.index > 0) out.push({ kind: 'text', text: rest.slice(0, m.index) });
    if (m[1]) out.push({ kind: 'bold', children: parseInline(m[2]) });
    else if (m[3]) out.push({ kind: 'code', text: m[4] });
    else if (m[5]) out.push({ kind: 'link', href: m[7], children: parseInline(m[6]) });
    else out.push({ kind: 'italic', children: parseInline(m[9]) });
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
};

// --- Index ---------------------------------------------------------------------------------------

/** Guide shown by the "?" button of each app view. */
export const GUIDE_FOR_VIEW: Partial<Record<ViewType, string>> = {
  Campaigns: 'campaigns',
  Placements: 'placements',
  Ads: 'ads',
  Creatives: 'creatives',
  Audit: 'audit-dv360',
  AuditQuantcast: 'audit-quantcast',
  FormatReport: 'formatos-pendientes',
  TrafficFolder: 'traficar-desde-carpeta',
  QuantcastNative: 'quantcast-nativa',
  Settings: 'settings',
};

/** Guides in menu order (folder names start with the menu position). README.md files of sub folders are included. */
export const buildGuides = (files: Record<string, string>): { guides: Guide[]; shortcuts?: string } => {
  const guides: Guide[] = [];
  let shortcuts: string | undefined;
  for (const path of Object.keys(files).sort((a, b) => {
    // A folder's README first, then its pages.
    const key = (p: string) => p.replace(/README\.md$/, '0README.md');
    return key(a).localeCompare(key(b));
  })) {
    if (path === 'README.md') {
      const match = files[path].match(/##\s+¿Qué quiero hacer\?[^\n]*\n([\s\S]*?)(?=\n##\s|$)/);
      shortcuts = match?.[1].trim();
      continue;
    }
    guides.push(parseGuide(path, files[path]));
  }
  return { guides, shortcuts };
};
