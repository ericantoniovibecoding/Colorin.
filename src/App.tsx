import {
  useState,
  useRef,
  useEffect,
  useCallback,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { ToolIcon } from './ToolIcon';
import { Chip, ColorTable, ExportLinks, Favorite, Inspector, Pagination } from './Palette';
import { codes, pack, percentage, PAGE_SIZE, type Swatch, type Page } from './colors';
import type { Request, Response } from './protocol';
import { exportPalette, type ExportFormat } from './export';

type Tab = 'dominant' | 'all' | 'favorites';
type Mode = 'choose' | 'basic' | 'expert';
type Tool = 'picker' | 'hand';
type Meta = { name: string; width: number; height: number; size: number; animated: boolean };
type Sample = { key: number; x: number; y: number; cells: number[]; left: number; top: number };
const emptyPage: Page = { items: [], index: 0, total: 0 };
const number = (n: number) => n.toLocaleString('es-ES');
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const allowed = /\.(png|jpe?g|webp|gif)$/i;
const mime = /^image\/(png|jpeg|jpg|webp|gif)$/i;
const scopes: Record<Tab, string> = { dominant: 'dominantes', all: 'pagina', favorites: 'favoritos' };
function readStorage<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}
function savedColors(): number[] {
  const v = readStorage<unknown>('chromadrop.favorites', []);
  return Array.isArray(v)
    ? [
        ...new Set(
          v.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= 0xffffffff)
        ),
      ]
    : [];
}

export default function App() {
  const [darkMode, setDarkMode] = useState(() => readStorage<unknown>('chromadrop.darkMode', false) === true);
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'classic';
    try {
      localStorage.setItem('chromadrop.darkMode', JSON.stringify(darkMode));
    } catch {
      // The theme still works when storage is unavailable.
    }
  }, [darkMode]);
  const [favorites, setFavorites] = useState(savedColors);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [mode, setMode] = useState<Mode>('choose');
  const modeHeading = useRef<HTMLHeadingElement>(null);
  const basicHeading = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [dominant, setDominant] = useState<Swatch[]>([]);
  const [page, setPage] = useState<Page>(emptyPage);
  const [total, setTotal] = useState(0);
  const [tab, setTab] = useState<Tab>('dominant');
  const [selected, setSelected] = useState<Swatch | null>(null);
  const [tool, setTool] = useState<Tool>('picker');
  const [zoom, setZoom] = useState<number | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const [hover, setHover] = useState<Sample | null>(null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState('');
  const [exporting, setExporting] = useState(false);
  const [panel, setPanel] = useState<'options' | 'favorites' | null>(null);
  const [showLoupe, setShowLoupe] = useState(true);
  const [percentages, setPercentages] = useState(false);
  const welcomeHeading = useRef<HTMLHeadingElement>(null);
  const hadImage = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const worker = useRef<Worker | null>(null);
  const generation = useRef(0);
  const lookupId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragDepth = useRef(0);
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number } | null>(null);
  const [panning, setPanning] = useState(false);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{
    distance: number;
    scale: number;
    centerX: number;
    centerY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const gesture = useRef(false);
  const paletteSection = useRef<HTMLElement>(null);

  const notify = useCallback((message: string, code = '') => {
    setNotice(message);
    setCopied(code);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setNotice('');
      setCopied('');
    }, 2300);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem('chromadrop.favorites', JSON.stringify(favorites));
    } catch {
      notify('No se pudieron guardar los favoritos en este navegador.');
    }
  }, [favorites, notify]);
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setBounds({ width: entry.contentRect.width, height: entry.contentRect.height })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(
    () => () => {
      generation.current++;
      worker.current?.terminate();
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  useEffect(() => {
    if (meta) {
      hadImage.current = true;
      if (mode === 'expert') viewport.current?.focus({ preventScroll: true });
      else if (mode === 'basic') basicHeading.current?.focus({ preventScroll: true });
      else modeHeading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    } else if (hadImage.current) {
      hadImage.current = false;
      welcomeHeading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [meta, mode]);

  const reset = useCallback(() => {
    generation.current++;
    lookupId.current++;
    worker.current?.terminate();
    worker.current = null;
    if (canvas.current) {
      canvas.current.width = 1;
      canvas.current.height = 1;
    }
    setMeta(null);
    setMode('choose');
    setBusy(false);
    setProgress(0);
    setError('');
    setDominant([]);
    setPage(emptyPage);
    setTotal(0);
    setSelected(null);
    setHover(null);
    setPoint(null);
    setZoom(null);
    setPan({ x: 0, y: 0 });
    setTab('dominant');
    setTool('picker');
    setPanel(null);
    setNotice('');
    setCopied('');
    if (fileInput.current) fileInput.current.value = '';
    drag.current = null;
    touches.current.clear();
    pinch.current = null;
    gesture.current = false;
    setPanning(false);
  }, []);
  const load = useCallback(
    async (file: File) => {
      if (!mime.test(file.type) && !allowed.test(file.name)) {
        notify('Formato no compatible. Usa PNG, JPG, WEBP o GIF.');
        return;
      }
      reset();
      const id = generation.current;
      setBusy(true);
      let bitmap: ImageBitmap | null = null;
      try {
        // createImageBitmap freezes the default/first frame, including animated GIF.
        bitmap = await createImageBitmap(file);
        if (id !== generation.current) return;
        const el = canvas.current;
        if (!el) throw Error('El visor no está disponible.');
        el.width = bitmap.width;
        el.height = bitmap.height;
        const ctx = el.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw Error('Canvas no disponible.');
        ctx.clearRect(0, 0, el.width, el.height);
        ctx.drawImage(bitmap, 0, 0);
        // Detect unsupported canvas dimensions before handing off the bitmap.
        ctx.getImageData(el.width - 1, el.height - 1, 1, 1);
        setMeta({
          name: file.name || 'Imagen pegada',
          width: bitmap.width,
          height: bitmap.height,
          size: file.size,
          animated: /gif/i.test(file.type) || /\.gif$/i.test(file.name),
        });
        setTotal(bitmap.width * bitmap.height);
        const w = new Worker(new URL('./analyze.worker.ts', import.meta.url), { type: 'module' });
        worker.current = w;
        const fail = (message: string) => {
          if (id === generation.current) {
            setError(message);
            setBusy(false);
            w.terminate();
            if (worker.current === w) worker.current = null;
          }
        };
        w.onerror = () =>
          fail('No se pudo completar el análisis. Prueba con una imagen más pequeña o un navegador actualizado.');
        w.onmessageerror = () => fail('Error de comunicación con el motor de análisis.');
        w.onmessage = ({ data }: MessageEvent<Response>) => {
          if (id !== generation.current) return;
          switch (data.type) {
            case 'progress':
              setProgress(data.value);
              break;
            case 'ready':
              setDominant(data.dominant);
              setPage(data.page);
              setTotal(data.total);
              setProgress(100);
              setBusy(false);
              setSelected((old) => old ?? data.dominant[0] ?? null);
              break;
            case 'page':
              setPage(data.page);
              break;
            case 'lookup':
              if (data.id === lookupId.current)
                setSelected((old) =>
                  old?.key === data.key && !old.grouped ? { key: data.key, count: data.count } : old
                );
              break;
            case 'error':
              fail(data.message);
              break;
          }
        };
        const request: Request = { type: 'analyze', bitmap };
        w.postMessage(request, [bitmap]);
        bitmap = null;
      } catch (e) {
        if (id === generation.current) {
          setBusy(false);
          setError(e instanceof Error ? e.message : 'No se pudo abrir la imagen.');
        }
      } finally {
        bitmap?.close();
      }
    },
    [reset, notify]
  );

  async function pasteImage() {
    const id = generation.current;
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((value) => mime.test(value));
        if (!type) continue;
        const blob = await item.getType(type);
        if (id === generation.current) {
          await load(new File([blob], 'Imagen pegada', { type }));
        }
        return;
      }
      notify('Copia una imagen PNG, JPG, WebP o GIF y vuelve a pegarla.');
    } catch {
      notify('Pega la imagen con Ctrl + V o ⌘ + V, o pulsa Examinar.');
    }
  }

  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.items ?? [])
        .find((i) => i.kind === 'file' && i.type.startsWith('image/'))
        ?.getAsFile();
      if (file) {
        e.preventDefault();
        void load(file);
      }
    };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [load]);
  const fit = meta
    ? Math.max(
        0.0001,
        Math.min(1, Math.max(1, bounds.width) / meta.width, Math.max(1, bounds.height) / meta.height)
      )
    : 1;
  const scale = zoom ?? fit;
  const minZoom = Math.min(0.05, fit);
  const adjustZoom = useCallback(
    (factor: number) => {
      if (!meta) return;
      setZoom((old) => clamp((old ?? fit) * factor, minZoom, 32));
      setHover(null);
    },
    [meta, fit, minZoom]
  );
  const fitImage = useCallback(() => {
    setZoom(null);
    setPan({ x: 0, y: 0 });
    setHover(null);
  }, []);
  const changeTool = useCallback((next: Tool) => {
    setTool(next);
    setHover(null);
  }, []);
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (!meta || mode !== 'expert') return;
      if (
        e.target instanceof HTMLElement &&
        (e.target.matches('input,textarea,select') || e.target.isContentEditable)
      )
        return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case 'i':
          changeTool('picker');
          break;
        case 'h':
          changeTool('hand');
          break;
        case 'f':
          fitImage();
          break;
        case '+':
        case '=':
          adjustZoom(1.25);
          break;
        case '-':
          adjustZoom(0.8);
          break;
        case 'escape':
          setHover(null);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [changeTool, fitImage, adjustZoom, meta, mode]);

  useEffect(() => {
    const el = viewport.current;
    if (!el || !meta) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      adjustZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [meta, adjustZoom]);

  function selectColor(c: Swatch) {
    setSelected(c);
    const id = ++lookupId.current;
    if (c.count === undefined && worker.current) {
      const msg: Request = { type: 'lookup', key: c.key, id };
      worker.current.postMessage(msg);
    }
  }
  function toggleFavorite(key: number) {
    setFavorites((old) => (old.includes(key) ? old.filter((k) => k !== key) : [...old, key]));
  }
  async function copy(value: string) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const t = document.createElement('textarea');
        t.value = value;
        t.style.position = 'fixed';
        t.style.left = '-9999px';
        document.body.append(t);
        t.select();
        const ok = document.execCommand('copy');
        t.remove();
        if (!ok) throw Error();
      }
      notify('Copiado: ' + value, value);
    } catch {
      notify('No se pudo copiar. Selecciona el código manualmente.');
    }
  }
  function requestPage(index: number) {
    const p = clamp(index, 0, Math.max(0, Math.ceil(page.total / PAGE_SIZE) - 1));
    if (worker.current && Number.isFinite(p)) {
      const msg: Request = { type: 'page', index: p };
      worker.current.postMessage(msg);
    }
  }
  function sampleAt(x: number, y: number, left: number, top: number): Sample | null {
    const c = canvas.current;
    if (!c || !meta) return null;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    x = clamp(Math.floor(x), 0, c.width - 1);
    y = clamp(Math.floor(y), 0, c.height - 1);
    const x0 = Math.max(0, x - 4),
      y0 = Math.max(0, y - 4),
      x1 = Math.min(c.width, x + 5),
      y1 = Math.min(c.height, y + 5);
    const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    const cells: number[] = [];
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const sx = x + i,
          sy = y + j;
        if (sx < x0 || sx >= x1 || sy < y0 || sy >= y1) {
          cells.push(-1);
          continue;
        }
        const k = ((sy - y0) * (x1 - x0) + sx - x0) * 4;
        cells.push(pack(data[k], data[k + 1], data[k + 2], data[k + 3]));
      }
    return { key: cells[40], x, y, cells, left, top };
  }
  function fromPointer(e: ReactPointerEvent<HTMLDivElement>) {
    const c = canvas.current,
      v = viewport.current;
    if (!c || !v || !meta) return null;
    const r = c.getBoundingClientRect(),
      b = v.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX >= r.right || e.clientY < r.top || e.clientY >= r.bottom) return null;
    return sampleAt(
      ((e.clientX - r.left) / r.width) * c.width,
      ((e.clientY - r.top) / r.height) * c.height,
      e.clientX - b.left,
      e.clientY - b.top
    );
  }
  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (!meta || (e.button !== 0 && e.button !== 1)) return;
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      e.currentTarget.setPointerCapture(e.pointerId);
      if (touches.current.size >= 2) {
        const [a, b] = Array.from(touches.current.values());
        const rect = viewport.current!.getBoundingClientRect();
        pinch.current = {
          distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
          scale,
          centerX: (a.x + b.x) / 2 - rect.left - rect.width / 2,
          centerY: (a.y + b.y) / 2 - rect.top - rect.height / 2,
          panX: pan.x,
          panY: pan.y,
        };
        gesture.current = true;
        drag.current = null;
        setPanning(true);
        setHover(null);
        return;
      }
    }
    if (tool === 'hand' || e.button === 1) {
      e.preventDefault();
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
      setPanning(true);
      setHover(null);
    } else {
      const s = fromPointer(e);
      if (s) setHover(s);
    }
  }
  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch' && touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (gesture.current) {
        if (pinch.current && touches.current.size >= 2) {
          const [a, b] = Array.from(touches.current.values()),
            p = pinch.current;
          const rect = viewport.current!.getBoundingClientRect();
          const next = clamp((p.scale * Math.hypot(a.x - b.x, a.y - b.y)) / p.distance, minZoom, 32);
          const cx = (a.x + b.x) / 2 - rect.left - rect.width / 2,
            cy = (a.y + b.y) / 2 - rect.top - rect.height / 2;
          setZoom(next);
          setPan({
            x: cx - ((p.centerX - p.panX) * next) / p.scale,
            y: cy - ((p.centerY - p.panY) * next) / p.scale,
          });
        }
        return;
      }
    }
    if (drag.current?.id === e.pointerId) {
      const d = drag.current;
      setPan({ x: d.px + e.clientX - d.x, y: d.py + e.clientY - d.y });
      return;
    }
    if (tool === 'picker') setHover(fromPointer(e));
  }
  function endPointer(e: ReactPointerEvent<HTMLDivElement>, cancel = false) {
    if (e.pointerType === 'touch') {
      touches.current.delete(e.pointerId);
      if (gesture.current) {
        pinch.current = null;
        if (!touches.current.size) {
          gesture.current = false;
          setPanning(false);
        }
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        return;
      }
    }
    if (drag.current?.id === e.pointerId) {
      drag.current = null;
      setPanning(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      return;
    }
    if (!cancel && tool === 'picker' && e.button === 0) {
      const s = fromPointer(e);
      if (s) {
        setPoint({ x: s.x, y: s.y });
        selectColor({ key: s.key });
        setHover(e.pointerType === 'touch' ? null : s);
      }
    }
    if (cancel) setHover(null);
    if (e.pointerType === 'touch' && e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keyboardPixel(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!meta || tool !== 'picker' || e.target !== e.currentTarget) return;
    const base = hover ?? point ?? { x: Math.floor(meta.width / 2), y: Math.floor(meta.height / 2) };
    let { x, y } = base;
    if (e.key === 'ArrowLeft') x--;
    else if (e.key === 'ArrowRight') x++;
    else if (e.key === 'ArrowUp') y--;
    else if (e.key === 'ArrowDown') y++;
    else if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const s = sampleAt(x, y, bounds.width / 2, bounds.height / 2);
    if (!s) return;
    setHover(s);
    if (e.key === 'Enter' || e.key === ' ') {
      setPoint({ x: s.x, y: s.y });
      selectColor({ key: s.key });
    }
  }
  const favoriteItems: Swatch[] = favorites.map((key) => ({ key }));
  const items: Swatch[] = tab === 'dominant' ? dominant : tab === 'all' ? page.items : favoriteItems;
  async function doExport(format: ExportFormat, scope: Tab = tab) {
    setExporting(true);
    const palette = scope === 'favorites' ? favoriteItems : scope === 'all' ? page.items : dominant;
    try {
      await exportPalette(
        palette,
        format,
        scope === 'favorites' ? 0 : total,
        scopes[scope] + (scope === 'all' ? '-' + (page.index + 1) : '')
      );
      notify('Paleta ' + format + ' exportada.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Error al exportar.');
    } finally {
      setExporting(false);
    }
  }
  function enterMode(next: Mode) {
    setMode(next);
    setHover(null);
    setPanel(null);
  }
  function togglePanel(next: 'favorites' | 'options') {
    if (next === 'favorites' && meta && mode === 'expert') {
      setPanel(null);
      setTab('favorites');
      paletteSection.current?.focus();
      return;
    }
    setPanel(panel === next ? null : next);
  }
  const actions = { favorites, copy, copied, toggleFavorite };
  const zoomLabel = (Math.round(scale * 1000) / 10).toLocaleString('es-ES') + ' %';
  const ratio = meta ? clamp(meta.width / meta.height, 1, 2) : 4 / 3;
  const position = hover ?? point;
  const accept = '.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif';
  const nav = (
    <nav aria-label="Acciones" className="links">
      {meta && (
        <button type="button" className="link" onClick={() => fileInput.current?.click()}>
          Abrir imagen
        </button>
      )}
      <button
        type="button"
        className="link"
        aria-label="Favoritos"
        onClick={() => togglePanel('favorites')}
        aria-expanded={meta && mode === 'expert' ? undefined : panel === 'favorites'}
      >
        Favoritos
      </button>
      <button
        type="button"
        className="link"
        aria-expanded={panel === 'options'}
        onClick={() => togglePanel('options')}
      >
        Opciones
      </button>
    </nav>
  );
  const panels =
    panel === 'options' ? (
      <section className="panel options" aria-label="Opciones">
        <h2>Opciones</h2>
        <label>
          <input type="checkbox" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)} /> Modo oscuro
        </label>
        <label>
          <input type="checkbox" checked={showLoupe} onChange={(e) => setShowLoupe(e.target.checked)} /> Mostrar la
          lupa del gotero
        </label>
        <label>
          <input type="checkbox" checked={percentages} onChange={(e) => setPercentages(e.target.checked)} /> Mostrar
          porcentajes en la tabla
        </label>
        <p>
          Admite PNG, JPG, JPEG, WEBP y GIF. También puedes arrastrar una imagen o pegarla con Ctrl + V o ⌘ + V.
        </p>
        <p>
          <b>Atajos del editor</b>
          <br />I para el gotero, H para desplazar, F para encajar y + / − para el zoom. Usa las flechas y pulsa
          Intro para tomar una muestra.
        </p>
        <button type="button" onClick={() => setPanel(null)}>
          Cerrar opciones
        </button>
      </section>
    ) : panel === 'favorites' ? (
      <section className="panel welcome-saved" aria-label="Colores favoritos">
        <h2>Favoritos ({favorites.length})</h2>
        {!favorites.length ? (
          <p>Aún no hay colores guardados. Pulsa «Guardar» junto a un color para añadirlo.</p>
        ) : (
          <>
            <ColorTable
              items={favoriteItems}
              caption="Mis colores favoritos"
              actions={actions}
              total={0}
              selected={selected}
              selectColor={selectColor}
              percentages={false}
            />
            {selected && favorites.includes(selected.key) && (
              <Inspector color={selected} actions={actions} total={0} />
            )}
            <ExportLinks
              label="Exportar favoritos"
              disabled={exporting}
              onExport={(format) => void doExport(format, 'favorites')}
            />
          </>
        )}
      </section>
    ) : null;
  const imageActions = meta && (
    <div className="image-actions links">
      {mode !== 'choose' && (
        <button
          type="button"
          className="link mode-switch"
          aria-label={'Cambiar a modo ' + (mode === 'expert' ? 'básico' : 'experto')}
          onClick={() => enterMode(mode === 'expert' ? 'basic' : 'expert')}
        >
          {mode === 'expert' ? 'Modo básico' : 'Modo experto'}
        </button>
      )}
      <button type="button" className="link" aria-label="Cerrar imagen actual" onClick={reset}>
        Cerrar imagen
      </button>
    </div>
  );
  const analysis = busy ? (
    <p role="status">{meta ? 'Analizando colores… ' + progress + ' %' : 'Abriendo imagen…'}</p>
  ) : error ? (
    <p className="error" role="alert">
      {error}{' '}
      <button type="button" className="link" onClick={() => setError('')}>
        Cerrar aviso
      </button>
    </p>
  ) : null;
  return (
    <div
      className={'app-shell ' + (!meta ? 'welcome-shell' : mode === 'expert' ? 'editor-shell' : 'simple-shell')}
      onDragEnter={(e) => {
        if (Array.from(e.dataTransfer.types).includes('Files')) {
          e.preventDefault();
          dragDepth.current++;
          setDragOver(true);
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (!dragDepth.current) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepth.current = 0;
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) void load(file);
      }}
    >
      {!meta ? (
        <main className="welcome-main" aria-labelledby="welcome-title">
          <div className="welcome-content">
            <h1 id="welcome-title" className="sr-only" ref={welcomeHeading} tabIndex={-1}>
              Extractor de colores
            </h1>
            <div className="welcome-drop">
              <input
                ref={fileInput}
                hidden
                type="file"
                accept={accept}
                aria-label="Examinar archivos"
                disabled={busy}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = '';
                  if (file) void load(file);
                }}
              />
              <button
                type="button"
                className="image-drop"
                data-dragging={dragOver}
                disabled={busy}
                onClick={() => fileInput.current?.click()}
              >
                <svg width="26" height="22" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <rect x="1" y="1" width="24" height="20" rx="2" />
                  <circle cx="8" cy="7" r="2" />
                  <path d="M1 17l6-5 4 3 6-7 8 9" />
                </svg>
                <span>{dragOver ? 'Suelta la imagen aquí' : 'Arrastra o pega una imagen'}</span>
                <small>PNG, JPG, WebP o GIF</small>
              </button>
              <div className="picker-actions">
                <button type="button" onClick={pasteImage} disabled={busy}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                    <rect x="5" y="1" width="6" height="3" rx="1" />
                    <path d="M5 3H2.5v12h11V3H11" />
                  </svg>
                  Pegar
                </button>
                <button type="button" className="browse" onClick={() => fileInput.current?.click()} disabled={busy}>
                  Examinar...
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                    <path d="M2 8h12M9 3l5 5-5 5" />
                  </svg>
                </button>
              </div>
            </div>
            {analysis}
            {nav}
            <p className="welcome-privacy">Tus imágenes se procesan solo en tu dispositivo.</p>
            {panels}
            <footer className="welcome-footer">
              <p><img src="./logo.svg?v=palette-2" width="16" height="16" alt="" />Colorín · Software de código abierto</p>
              <div className="links">
                <a className="link" href="./acerca.html">Acerca de</a>
                <a className="link" href="https://github.com/ericantoniovibecoding/Colorin./issues/new">Informar de un error</a>
              </div>
            </footer>
          </div>
        </main>
      ) : (
        <>
          <input
            ref={fileInput}
            type="file"
            accept={accept}
            hidden
            aria-label="Elegir otra imagen"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void load(f);
            }}
          />
          <header className="topbar">{nav}</header>
          {panels}
        </>
      )}
      {meta && mode === 'choose' && (
        <main className="mode-main">
          <h1 id="mode-title" ref={modeHeading} tabIndex={-1}>
            ¿Cómo quieres trabajar?
          </h1>
          <p className="filename">
            {meta.name} · {meta.width} × {meta.height} px
          </p>
          <div className="mode-choices">
            <button type="button" onClick={() => enterMode('basic')}>
              Modo básico
            </button>
            <span>Cuadrícula de colores y copia rápida de HEX.</span>
            <button type="button" onClick={() => enterMode('expert')}>
              Modo experto
            </button>
            <span>Imagen, gotero, lupa y tabla de colores.</span>
          </div>
          {analysis}
          {imageActions}
        </main>
      )}
      {meta && mode === 'basic' && (
        <main className="basic-main">
          <div className="section-heading">
            <h1 ref={basicHeading} tabIndex={-1}>
              Colores de la imagen
            </h1>
            {imageActions}
          </div>
          <p className="filename">
            {meta.name} · {meta.width} × {meta.height} px · {number(page.total)} colores únicos
          </p>
          <div className="basic-toolbar">
            <span>Pulsa una muestra para copiar el código HEX.</span>
            <ExportLinks
              label="Exportar página"
              disabled={!page.items.length || exporting}
              onExport={(format) => void doExport(format, 'all')}
            />
          </div>
          {analysis}
          <div className="basic-grid">
            {page.items.map((c) => (
              <div key={c.key} className="basic-color">
                <button
                  type="button"
                  className="basic-copy"
                  onClick={() => void copy(codes(c.key).HEX)}
                  aria-label={'Copiar ' + codes(c.key).HEX}
                >
                  <Chip color={c.key} />
                  <code>{codes(c.key).HEX}</code>
                </button>
                <div>
                  <small>{percentage(c.count, total)}</small>
                  <Favorite actions={actions} color={c.key} />
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} requestPage={requestPage} />
        </main>
      )}
      {/* Keep the canvas mounted while decoding and switching modes. */}
      <main className="workspace" hidden={!meta || mode !== 'expert'} aria-label="Editor de colores">
        <section className="canvas-panel" aria-label="Visor de imagen" id="image">
          <div className="section-heading">
            <h1 className="filename" title={meta?.name}>
              {meta?.name}
            </h1>
            {meta && (
              <small className="mobile-size">
                {meta.width} × {meta.height} px
              </small>
            )}
          </div>
          <div className="tools" role="group" aria-label="Herramientas">
            <button
              title="Gotero (I)"
              aria-label="Gotero"
              aria-pressed={tool === 'picker'}
              onClick={() => changeTool('picker')}
            >
              <ToolIcon name="picker" />
            </button>
            <button
              title="Desplazar (H)"
              aria-label="Desplazar imagen"
              aria-pressed={tool === 'hand'}
              onClick={() => changeTool('hand')}
            >
              <ToolIcon name="hand" />
            </button>
            <button title="Reducir zoom (−)" aria-label="Reducir zoom" onClick={() => adjustZoom(0.8)}>
              <ToolIcon name="out" />
            </button>
            <button title="Aumentar zoom (+)" aria-label="Aumentar zoom" onClick={() => adjustZoom(1.25)}>
              <ToolIcon name="in" />
            </button>
            <button title="Encajar (F)" aria-label="Encajar imagen" onClick={fitImage}>
              <ToolIcon name="fit" />
            </button>
            <button
              className="zoom-value"
              title="Tamaño real"
              aria-label={zoomLabel + ' · Tamaño real'}
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
                setHover(null);
              }}
            >
              {zoomLabel}
            </button>
          </div>
          <div
            ref={viewport}
            role="group"
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space"
            style={{ aspectRatio: ratio }}
            className={'viewport ' + (panning ? 'panning' : tool === 'hand' ? 'hand-mode' : 'picker-mode')}
            tabIndex={meta ? 0 : -1}
            aria-label="Lienzo. Usa las flechas y Enter para seleccionar un píxel."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endPointer}
            onPointerCancel={(e) => endPointer(e, true)}
            onLostPointerCapture={(e) => {
              if (drag.current?.id === e.pointerId) drag.current = null;
              touches.current.delete(e.pointerId);
              if (!touches.current.size) {
                gesture.current = false;
                pinch.current = null;
                setPanning(false);
              }
            }}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch' && !drag.current) setHover(null);
            }}
            onKeyDown={keyboardPixel}
          >
            <div
              className={'image-plane checker ' + (!meta ? 'hidden' : '')}
              style={{
                width: (meta?.width ?? 1) * scale,
                height: (meta?.height ?? 1) * scale,
                transform: 'translate(-50%, -50%) translate(' + pan.x + 'px, ' + pan.y + 'px)',
              }}
            >
              <canvas
                ref={canvas}
                width={1}
                height={1}
                className="source-canvas"
                style={{ imageRendering: scale > 1 ? 'pixelated' : 'auto' }}
              />
              {point && meta && (
                <span
                  className="pixel-marker"
                  style={{ left: (point.x + 0.5) * scale, top: (point.y + 0.5) * scale }}
                />
              )}
            </div>
            {showLoupe && hover && tool === 'picker' && meta && (
              <div
                className="loupe"
                style={{
                  left: clamp(hover.left + 18, 5, Math.max(5, bounds.width - 134)),
                  top: clamp(hover.top - 150, 5, Math.max(5, bounds.height - 144)),
                }}
                aria-hidden="true"
              >
                <div className="loupe-grid checker">
                  {hover.cells.map((key, i) => (
                    <div
                      key={i}
                      style={key < 0 ? undefined : { backgroundColor: codes(key).RGBA }}
                      className={i === 40 ? 'center-cell' : ''}
                    />
                  ))}
                </div>
                <div className="loupe-code">
                  <span className="mini-swatch" style={{ backgroundColor: codes(hover.key).RGBA }} />
                  {codes(hover.key).HEX}
                </div>
              </div>
            )}
          </div>
          {meta && (
            <div className="properties">
              <small>
                <span className="desktop-size">
                  {meta.width} × {meta.height} px ·{' '}
                </span>
                {number(total)} píxeles ·{' '}
                {meta.size >= 1048576
                  ? (meta.size / 1048576).toFixed(1) + ' MB'
                  : (meta.size / 1024).toFixed(1) + ' KB'}
                {meta.animated && ' · GIF (primer fotograma)'}
              </small>
              <small className="coordinate">{position ? 'X ' + position.x + ' · Y ' + position.y : ''}</small>
            </div>
          )}
          {analysis}
          {selected && <Inspector color={selected} total={total} actions={actions} />}
          {imageActions}
        </section>
        <section ref={paletteSection} className="palette-panel" aria-label="Colores extraídos" tabIndex={-1}>
          <div className="section-heading">
            <h2>Paleta de colores</h2>
            <small>{number(page.total)} únicos</small>
          </div>
          <div className="tabs links" role="group" aria-label="Tipo de paleta">
            <button className="link" aria-pressed={tab === 'dominant'} onClick={() => setTab('dominant')}>
              Dominantes
            </button>
            <button className="link" aria-pressed={tab === 'all'} onClick={() => setTab('all')}>
              Todos
            </button>
            <button className="link" aria-pressed={tab === 'favorites'} onClick={() => setTab('favorites')}>
              Favoritos
            </button>
          </div>
          <div className="palette-content">
            {items.length > 0 ? (
              <ColorTable
                key={tab + '-' + (tab === 'all' ? page.index : 0)}
                items={items}
                actions={actions}
                selected={selected}
                total={total}
                selectColor={selectColor}
                percentages={percentages}
                caption={
                  tab === 'favorites'
                    ? 'Colores favoritos'
                    : tab === 'dominant'
                      ? 'Colores dominantes'
                      : 'Todos los colores'
                }
              />
            ) : (
              <p>
                {tab === 'favorites'
                  ? 'Pulsa «Guardar» junto a un color para añadirlo a tus favoritos.'
                  : busy
                    ? 'Extrayendo colores…'
                    : 'No hay colores disponibles.'}
              </p>
            )}
          </div>
          {tab === 'all' && <Pagination page={page} requestPage={requestPage} />}
          <ExportLinks
            label={tab === 'all' ? 'Exportar página' : 'Exportar'}
            disabled={!items.length || exporting}
            onExport={(format) => void doExport(format)}
          />
          {tab === 'dominant' && dominant.length > 0 && (
            <details className="distribution">
              <summary>Distribución de colores</summary>
              <div className="strip">
                {dominant.map((c) => (
                  <button
                    key={c.key}
                    style={{ flexGrow: c.count ?? 0, backgroundColor: codes(c.key).RGBA }}
                    title={codes(c.key).HEX + ' · ' + percentage(c.count, total)}
                    aria-label={'Seleccionar ' + codes(c.key).HEX + ' · ' + percentage(c.count, total)}
                    onClick={() => selectColor(c)}
                  />
                ))}
                <span style={{ flexGrow: Math.max(0, total - dominant.reduce((s, c) => s + (c.count ?? 0), 0)) }} />
              </div>
              <p>
                Los grupos reúnen tonos similares. Cada porcentaje se calcula sobre todos los píxeles de la imagen.
              </p>
            </details>
          )}
          <a className="mobile-back" href="#image">
            Volver a la imagen
          </a>
        </section>
      </main>
      {dragOver && meta && (
        <div role="status" className="drop-message">
          Suelta la imagen para extraer sus colores.
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}{' '}
          <button type="button" className="link" aria-label="Cerrar notificación" onClick={() => setNotice('')}>
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}
