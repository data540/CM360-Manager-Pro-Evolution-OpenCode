import React from 'react';
import { ChevronLeft, Eye, EyeOff, Maximize2, PictureInPicture2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { parseMarkdown, resolveLink } from '../services/guide';
import { Blocks, groupOf, GUIDES, Navigate } from './GuidePanel';

export type DrawerTarget = { id: string; anchor?: string };
export type DrawerState = { current: DrawerTarget; history: DrawerTarget[] };

const WIDTH_KEY = 'cm360_guide_drawer_width';
const VIDEO_KEY = 'cm360_guide_drawer_video';
const MIN_WIDTH = 320;
const maxWidth = () => Math.max(MIN_WIDTH, Math.min(900, Math.round(window.innerWidth * 0.6)));
const clampWidth = (w: number) => Math.min(maxWidth(), Math.max(MIN_WIDTH, w));

/**
 * Guide of the current section in a right-hand panel that pushes the view to the left,
 * so the user can follow the text and the video while working.
 */
const GuideDrawer: React.FC<{
  state: DrawerState;
  onChange: (state: DrawerState) => void;
  onClose: () => void;
}> = ({ state, onChange, onClose }) => {
  const { openGuide } = useApp();
  const guide = GUIDES.find((g) => g.id === state.current.id);
  const root = React.useRef<HTMLElement>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  const video = React.useRef<HTMLVideoElement>(null);
  const [width, setWidth] = React.useState(() => clampWidth(Number(localStorage.getItem(WIDTH_KEY)) || 420));
  const [showVideo, setShowVideo] = React.useState(() => localStorage.getItem(VIDEO_KEY) !== '0');
  const [dragging, setDragging] = React.useState(false);

  React.useEffect(() => { localStorage.setItem(WIDTH_KEY, String(width)); }, [width]);
  React.useEffect(() => { localStorage.setItem(VIDEO_KEY, showVideo ? '1' : '0'); }, [showVideo]);

  // Scroll to the requested heading, or to the top when the page changes.
  React.useEffect(() => {
    const anchor = state.current.anchor;
    const el = anchor ? root.current?.querySelector<HTMLElement>(`[id="${CSS.escape(anchor)}"]`) : null;
    if (el) el.scrollIntoView({ block: 'start' });
    else scroller.current?.scrollTo({ top: 0 });
  }, [state.current]);

  // Esc closes the panel, unless the user is typing or a dialog of the app is open.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const active = document.activeElement;
      const inDrawer = !!active && !!root.current?.contains(active);
      if (!inDrawer && active && active !== document.body) return;
      if (!inDrawer && document.querySelector('[role="dialog"], .fixed.inset-0')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Drag the left edge to resize.
  React.useEffect(() => {
    if (!dragging) return;
    const move = (e: MouseEvent) => setWidth(clampWidth(window.innerWidth - e.clientX));
    const up = () => setDragging(false);
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    return () => {
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
    };
  }, [dragging]);

  const go = (target: DrawerTarget) => onChange({ current: target, history: [...state.history, state.current] });
  const back = () => onChange({ current: state.history[state.history.length - 1], history: state.history.slice(0, -1) });

  const onLink: Navigate = (href, from) => {
    const target = resolveLink(from, href);
    const to = target && GUIDES.find((g) => g.path === target.path);
    if (to) go({ id: to.id, anchor: target!.anchor });
  };

  const pictureInPicture = async () => {
    const el = video.current;
    if (!el) return;
    try {
      if (document.pictureInPictureElement === el) await document.exitPictureInPicture();
      else await el.requestPictureInPicture();
    } catch { /* not supported or no video data yet: ignore */ }
  };

  if (!guide) return null;
  const siblings = GUIDES.filter((g) => g.section && g.section === guide.section);
  const iconButton = 'flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100';

  return (
    <aside ref={root} style={{ width }} aria-label="Guía de la sección"
      className="guide-drawer relative flex h-full shrink-0 flex-col border-l border-slate-800 bg-slate-950">
      {/* Resize handle */}
      <div onMouseDown={(e) => { e.preventDefault(); setDragging(true); }} onDoubleClick={() => setWidth(420)}
        title="Arrastra para cambiar el ancho (doble clic: ancho normal)"
        className={`absolute -left-1 top-0 z-10 h-full w-2 cursor-col-resize ${dragging ? 'bg-emerald-500/40' : 'hover:bg-emerald-500/20'}`} />

      <div className="flex items-center gap-1 border-b border-slate-800 px-3 py-2">
        {state.history.length > 0 && (
          <button onClick={back} className={iconButton} title="Atrás" aria-label="Atrás"><ChevronLeft className="h-4 w-4" /></button>
        )}
        <div className="min-w-0 flex-1 px-1">
          <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">Guía · {groupOf(guide)}</p>
          {siblings.length > 1 ? (
            <select value={guide.id} onChange={(e) => go({ id: e.target.value })} aria-label="Elegir guía"
              className="mt-0.5 w-full truncate rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-sm font-semibold text-slate-100">
              {siblings.map((g) => <option key={g.id} value={g.id}>{g.title.replace(/^Traficar desde carpeta · /, '')}</option>)}
            </select>
          ) : (
            <p className="truncate text-sm font-semibold text-slate-100">{guide.title}</p>
          )}
        </div>
        <button onClick={() => openGuide(guide.id, state.current.anchor)} className={iconButton}
          title="Abrir en pantalla completa" aria-label="Abrir en pantalla completa"><Maximize2 className="h-4 w-4" /></button>
        <button onClick={onClose} className={iconButton} title="Cerrar (Esc)" aria-label="Cerrar la guía"><X className="h-4 w-4" /></button>
      </div>

      {guide.video && (
        <div className="shrink-0 border-b border-slate-800 p-3">
          {showVideo && (
            <video ref={video} key={guide.video} src={guide.video} poster={guide.poster} controls preload="none"
              className="w-full rounded-lg border border-slate-800 bg-black" />
          )}
          <div className={`flex items-center gap-3 text-xs text-slate-400 ${showVideo ? 'mt-2' : ''}`}>
            <button onClick={() => setShowVideo((v) => !v)} className="flex items-center gap-1.5 hover:text-slate-100">
              {showVideo ? <><EyeOff className="h-3.5 w-3.5" /> Ocultar vídeo</> : <><Eye className="h-3.5 w-3.5" /> Mostrar vídeo</>}
            </button>
            {showVideo && typeof document !== 'undefined' && document.pictureInPictureEnabled && (
              <button onClick={pictureInPicture} className="flex items-center gap-1.5 hover:text-slate-100"
                title="El vídeo sigue visible aunque cierres el panel">
                <PictureInPicture2 className="h-3.5 w-3.5" /> Ventana flotante
              </button>
            )}
          </div>
        </div>
      )}

      <div ref={scroller} className="flex-1 overflow-y-auto px-5 pb-8 text-sm">
        <Blocks blocks={parseMarkdown(guide.body)} from={guide.path} onLink={onLink} />
      </div>
    </aside>
  );
};

export default GuideDrawer;
