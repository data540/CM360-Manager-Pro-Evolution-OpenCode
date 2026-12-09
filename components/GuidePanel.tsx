import React from 'react';
import { ArrowRight, BookOpen, ChevronLeft, Download, PlayCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ViewType } from '../types';
import { Block, buildGuides, Guide, guideToHtml, Inline, parseInline, parseMarkdown, resolveLink } from '../services/guide';

declare global {
  interface ImportMeta {
    glob: (pattern: string, options: { query: string; import: string; eager: true }) => Record<string, string>;
  }
}

// The guide markdown is bundled with the app: docs/guia is the single source (app, videos and Google Doc).
const RAW = import.meta.glob('../docs/guia/**/*.md', { query: '?raw', import: 'default', eager: true });
const FILES = Object.fromEntries(Object.entries(RAW).map(([key, text]) => [key.replace('../docs/guia/', ''), text]));
export const { guides: GUIDES, shortcuts: SHORTCUTS } = buildGuides(FILES);

const VIEW_LABELS: Partial<Record<ViewType, string>> = {
  Campaigns: 'Campaigns',
  Placements: 'Placements',
  Ads: 'Ads',
  Creatives: 'Creatives',
  Audit: 'Audit DV360',
  AuditQuantcast: 'Audit Quantcast',
  FormatReport: 'Formatos pendientes',
  TrafficFolder: 'Traficar desde carpeta',
  QuantcastNative: 'Quantcast Nativa',
  Guia: 'Guía',
  Settings: 'Settings',
};
export const groupOf = (g: Guide) => (g.section ? VIEW_LABELS[g.section] || g.section : 'Inicio');

const formatDate = (iso?: string) => {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};

export type Navigate = (href: string, fromPath: string) => void;

/** Opens the whole guide in a new tab and the print dialog ("Guardar como PDF"). Returns false if the popup was blocked. */
const printGuide = (): boolean => {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.open();
  win.document.write(guideToHtml(GUIDES, SHORTCUTS, window.location.origin, new Date().toLocaleDateString('es-ES')));
  win.document.close();
  // Wait for the video posters so they show up in the PDF.
  const images = Array.from(win.document.images);
  Promise.all(images.map((img) => (img.complete ? null : new Promise((done) => { img.onload = img.onerror = done; }))))
    .then(() => { win.focus(); win.print(); });
  return true;
};

const InlineText: React.FC<{ nodes: Inline[]; from: string; onLink: Navigate }> = ({ nodes, from, onLink }) => (
  <>
    {nodes.map((n, i) => {
      switch (n.kind) {
        case 'text': return <React.Fragment key={i}>{n.text}</React.Fragment>;
        case 'bold': return <strong key={i} className="font-semibold text-slate-100"><InlineText nodes={n.children} from={from} onLink={onLink} /></strong>;
        case 'italic': return <em key={i}><InlineText nodes={n.children} from={from} onLink={onLink} /></em>;
        case 'code': return <code key={i} className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[0.85em] text-emerald-300 break-all">{n.text}</code>;
        case 'link': {
          const external = !resolveLink(from, n.href);
          return (
            <a key={i} href={external ? n.href : '#'} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined}
              onClick={external ? undefined : (e) => { e.preventDefault(); onLink(n.href, from); }}
              className="text-emerald-400 underline decoration-emerald-400/40 underline-offset-2 hover:text-emerald-300">
              <InlineText nodes={n.children} from={from} onLink={onLink} />
            </a>
          );
        }
      }
    })}
  </>
);

export const Blocks: React.FC<{ blocks: Block[]; from: string; onLink: Navigate }> = ({ blocks, from, onLink }) => {
  const text = (s: string) => <InlineText nodes={parseInline(s)} from={from} onLink={onLink} />;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading': {
            if (b.level === 1) return null; // the page title is shown in the header
            const size = b.level === 2 ? 'text-lg mt-8 pb-2 border-b border-slate-800' : 'text-base mt-6';
            return React.createElement(`h${b.level}`, { key: i, id: b.anchor, className: `scroll-mt-6 font-bold text-white ${size}` }, text(b.text));
          }
          case 'paragraph': return <p key={i} className="mt-3 leading-relaxed text-slate-300">{text(b.text)}</p>;
          case 'quote': return <blockquote key={i} className="mt-3 border-l-2 border-emerald-500/50 pl-4 text-slate-400">{text(b.text)}</blockquote>;
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag key={i} className={`mt-3 space-y-1.5 pl-6 text-slate-300 ${b.ordered ? 'list-decimal' : 'list-disc'} marker:text-slate-500`}>
                {b.items.map((item, j) => (
                  <li key={j} className="leading-relaxed pl-1">
                    {text(item.text)}
                    {item.children.length > 0 && <Blocks blocks={item.children} from={from} onLink={onLink} />}
                  </li>
                ))}
              </Tag>
            );
          }
          case 'table': return (
            <div key={i} className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/80 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>{b.header.map((h, j) => <th key={j} className="px-3 py-2 font-bold">{text(h)}</th>)}</tr>
                </thead>
                <tbody>
                  {b.rows.map((row, j) => (
                    <tr key={j} className="border-t border-slate-800 align-top">
                      {row.map((cell, k) => <td key={k} className="px-3 py-2 text-slate-300">{text(cell)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
      })}
    </>
  );
};

const GuidePanel: React.FC = () => {
  const { guideTarget, openGuide, setCurrentView } = useApp();
  const guide = guideTarget ? GUIDES.find((g) => g.id === guideTarget.id) : undefined;
  const scroller = React.useRef<HTMLDivElement>(null);
  const [popupBlocked, setPopupBlocked] = React.useState(false);

  // Scroll to the requested heading, or to the top when the page changes.
  React.useEffect(() => {
    const anchor = guideTarget?.anchor;
    const el = anchor ? document.getElementById(anchor) : null;
    if (el) el.scrollIntoView({ block: 'start' });
    else scroller.current?.scrollTo({ top: 0 });
  }, [guideTarget]);

  const onLink: Navigate = (href, from) => {
    const target = resolveLink(from, href);
    const to = target && GUIDES.find((g) => g.path === target.path);
    if (to) openGuide(to.id, target.anchor);
  };

  const groups = GUIDES.reduce<{ label: string; guides: Guide[] }[]>((acc, g) => {
    const label = groupOf(g);
    const group = acc.find((x) => x.label === label);
    if (group) group.guides.push(g); else acc.push({ label, guides: [g] });
    return acc;
  }, []);

  return (
    <div className="view-root flex h-full overflow-hidden bg-slate-950/40">
      {/* Guide index, same order as the app menu */}
      <nav className="w-64 shrink-0 overflow-y-auto border-r border-slate-800 p-4 text-sm">
        <button onClick={() => openGuide()}
          className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 font-semibold ${!guide ? 'bg-emerald-500/10 text-emerald-300' : 'text-slate-300 hover:bg-slate-800/60'}`}>
          <BookOpen className="h-4 w-4" /> Índice de la guía
        </button>
        <button onClick={() => setPopupBlocked(!printGuide())} title="Abre la guía entera para guardarla como PDF"
          className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 font-semibold text-slate-300 hover:bg-slate-800/60">
          <Download className="h-4 w-4" /> Descargar PDF
        </button>
        {popupBlocked && (
          <p className="mt-1 px-3 text-xs text-amber-300">El navegador ha bloqueado la ventana. Permite las ventanas emergentes y vuelve a pulsar.</p>
        )}
        {groups.map((group) => (
          <div key={group.label} className="mt-4">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">{group.label}</p>
            {group.guides.map((g) => (
              <button key={g.id} onClick={() => openGuide(g.id)}
                className={`mt-0.5 flex w-full items-start gap-2 rounded-lg px-3 py-1.5 text-left ${guide?.id === g.id ? 'bg-emerald-500/10 text-emerald-300' : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'}`}>
                <span className="flex-1">{g.title.replace(/^Traficar desde carpeta · /, '')}</span>
                {g.video && <PlayCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div ref={scroller} className="flex-1 overflow-y-auto">
        {guide ? (
          <article className="mx-auto max-w-4xl p-8">
            <button onClick={() => openGuide()} className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300">
              <ChevronLeft className="h-3.5 w-3.5" /> Índice de la guía
            </button>
            <div className="mt-3 flex flex-wrap items-start gap-4">
              <div className="flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">{groupOf(guide)}</p>
                <h1 className="mt-1 text-2xl font-bold text-white">{guide.title}</h1>
                <p className="mt-1 text-xs text-slate-500">
                  {guide.updated && <>Actualizado el {formatDate(guide.updated)}</>}
                  {guide.duration && <> · {guide.duration}</>}
                </p>
              </div>
              {guide.section && guide.section !== 'Guia' && (
                <button onClick={() => setCurrentView(guide.section!)}
                  className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20">
                  Ir a la sección <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
            {guide.video && (
              <video key={guide.video} src={guide.video} poster={guide.poster} controls preload="none"
                className="mt-6 w-full rounded-xl border border-slate-800 bg-black shadow-2xl" />
            )}
            <div className="mt-2 text-[15px]">
              <Blocks blocks={parseMarkdown(guide.body)} from={guide.path} onLink={onLink} />
            </div>
          </article>
        ) : (
          <div className="mx-auto max-w-5xl p-8">
            <h1 className="text-2xl font-bold text-white">Guía de CM Traffic Studio</h1>
            <p className="mt-2 text-slate-400">
              Cómo se usa cada sección, en el mismo orden que el menú. Las tareas con vídeo llevan el icono <PlayCircle className="inline h-4 w-4" />.
              Desde cualquier sección, el botón <b className="text-slate-200">?</b> de la cabecera abre su guía en un panel a la derecha, para seguirla mientras trabajas.
            </p>
            <button onClick={() => setPopupBlocked(!printGuide())}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20">
              <Download className="h-4 w-4" /> Descargar la guía en PDF
            </button>
            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {GUIDES.map((g) => (
                <button key={g.id} onClick={() => openGuide(g.id)}
                  className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50 text-left transition-all hover:border-emerald-500/40">
                  {g.poster ? (
                    <div className="relative aspect-video bg-black">
                      <img src={g.poster} alt="" loading="lazy" className="h-full w-full object-cover opacity-70 group-hover:opacity-90" />
                      <PlayCircle className="absolute inset-0 m-auto h-10 w-10 text-white/90" />
                    </div>
                  ) : (
                    <div className="flex aspect-video items-center justify-center bg-slate-900">
                      <BookOpen className="h-8 w-8 text-slate-700" />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{groupOf(g)}</p>
                    <p className="mt-0.5 font-semibold text-slate-100">{g.title}</p>
                  </div>
                </button>
              ))}
            </div>
            {SHORTCUTS && (
              <section className="mt-10 text-[15px]">
                <h2 className="text-lg font-bold text-white">¿Qué quiero hacer?</h2>
                <Blocks blocks={parseMarkdown(SHORTCUTS)} from="README.md" onLink={onLink} />
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuidePanel;
