import { useState, useRef, useEffect, useCallback, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, Copy, Crosshair, Hand, ImagePlus, Image as ImageIcon, LoaderCircle, LayoutGrid, Maximize, Minus, Moon, Palette, Pipette, Plus, ShieldCheck, SlidersHorizontal, Star, Sun, Trash2, Upload, X } from 'lucide-react';
import { codes, pack, percentage, PAGE_SIZE, type Swatch, type Page } from './colors';
import type { Request, Response } from './protocol';
import { exportPalette, type ExportFormat } from './export';

type Tab = 'dominant'|'all'|'favorites';
type Mode = 'choose'|'basic'|'expert';
type Tool = 'picker'|'hand';
type Meta = { name:string; width:number; height:number; size:number; animated:boolean };
type Sample = { key:number; x:number; y:number; cells:number[]; left:number; top:number };
const emptyPage:Page={items:[],index:0,total:0};
const number=(n:number)=>n.toLocaleString('es-ES');
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const allowed=/\.(png|jpe?g|webp|gif)$/i;
const mime=/^image\/(png|jpeg|jpg|webp|gif)$/i;
const scopes:Record<Tab,string>={dominant:'dominantes',all:'pagina',favorites:'favoritos'};
function readStorage<T,>(key:string,fallback:T):T { try { const s=localStorage.getItem(key); return s?JSON.parse(s) as T:fallback; } catch { return fallback; } }
function savedColors():number[] { const v=readStorage<unknown>('chromadrop.favorites',[]); return Array.isArray(v)?[...new Set(v.filter((x):x is number=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=0xffffffff))]:[]; }
function initialTheme(): 'dark'|'light' { const value=readStorage<unknown>('chromadrop.theme',null); return value==='dark'||value==='light'?value:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'; }

export default function App() {
  const [theme,setTheme]=useState(initialTheme);
  const [favorites,setFavorites]=useState(savedColors);
  const [meta,setMeta]=useState<Meta|null>(null);
  const [mode,setMode]=useState<Mode>('choose');
  const modeHeading=useRef<HTMLHeadingElement>(null);
  const basicHeading=useRef<HTMLHeadingElement>(null);
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState(0);
  const [error,setError]=useState('');
  const [dominant,setDominant]=useState<Swatch[]>([]);
  const [page,setPage]=useState<Page>(emptyPage);
  const [total,setTotal]=useState(0);
  const [tab,setTab]=useState<Tab>('dominant');
  const [selected,setSelected]=useState<Swatch|null>(null);
  const [tool,setTool]=useState<Tool>('picker');
  const [zoom,setZoom]=useState<number|null>(null);
  const [pan,setPan]=useState({x:0,y:0});
  const [bounds,setBounds]=useState({width:0,height:0});
  const [hover,setHover]=useState<Sample|null>(null);
  const [point,setPoint]=useState<{x:number;y:number}|null>(null);
  const [dragOver,setDragOver]=useState(false);
  const [notice,setNotice]=useState('');
  const [copied,setCopied]=useState('');
  const [pageInput,setPageInput]=useState('1');
  const [exporting,setExporting]=useState(false);
  const [showSaved,setShowSaved]=useState(false);
  const welcomeHeading=useRef<HTMLHeadingElement>(null);
  const hadImage=useRef(false);
  const fileInput=useRef<HTMLInputElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const viewport=useRef<HTMLDivElement>(null);
  const worker=useRef<Worker|null>(null);
  const generation=useRef(0);
  const lookupId=useRef(0);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const dragDepth=useRef(0);
  const drag=useRef<{id:number;x:number;y:number;px:number;py:number}|null>(null);
  const [panning,setPanning]=useState(false);
  const [mobileSection,setMobileSection]=useState<'image'|'colors'|'saved'>('image');
  const touches=useRef(new Map<number,{x:number;y:number}>());
  const pinch=useRef<{distance:number;scale:number;centerX:number;centerY:number;panX:number;panY:number}|null>(null);
  const gesture=useRef(false);
  const imageSection=useRef<HTMLElement>(null);
  const inspectorSection=useRef<HTMLElement>(null);
  const paletteSection=useRef<HTMLElement>(null);
  function goTo(section:'image'|'colors'|'saved'){
    setMobileSection(section);
    if(section==='saved')setTab('favorites');
    else if(section==='colors'&&tab==='favorites')setTab('dominant');
    const target=section==='image'?imageSection.current:paletteSection.current;
    target?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function showInspector(){
    inspectorSection.current?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }

  const notify=useCallback((message:string,code='')=>{
    setNotice(message);setCopied(code);
    if(timer.current) clearTimeout(timer.current);
    timer.current=setTimeout(()=>{setNotice('');setCopied('');},2300);
  },[]);
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('chromadrop.theme',JSON.stringify(theme));}catch{/* storage can be disabled */}},[theme]);
  useEffect(()=>{try{localStorage.setItem('chromadrop.favorites',JSON.stringify(favorites));}catch{notify('No se pudieron guardar los favoritos en este navegador.');}},[favorites,notify]);
  useEffect(()=>{const el=viewport.current;if(!el)return;const ro=new ResizeObserver(([entry])=>setBounds({width:entry.contentRect.width,height:entry.contentRect.height}));ro.observe(el);return()=>ro.disconnect();},[]);
  useEffect(()=>()=>{generation.current++;worker.current?.terminate();if(timer.current)clearTimeout(timer.current);},[]);
  useEffect(()=>setPageInput(String(page.index+1)),[page.index]);
  useEffect(()=>{
    if(meta){hadImage.current=true;if(mode==='expert')viewport.current?.focus({preventScroll:true});else if(mode==='basic')basicHeading.current?.focus({preventScroll:true});else modeHeading.current?.focus({preventScroll:true});window.scrollTo(0,0);}
    else if(hadImage.current){hadImage.current=false;welcomeHeading.current?.focus({preventScroll:true});window.scrollTo(0,0);}
  },[meta,mode]);

  const reset=useCallback(()=>{
    generation.current++;lookupId.current++;worker.current?.terminate();worker.current=null;
    if(canvas.current){canvas.current.width=1;canvas.current.height=1;}
    setMeta(null);setMode('choose');setBusy(false);setProgress(0);setError('');setDominant([]);setPage(emptyPage);setTotal(0);setSelected(null);setHover(null);setPoint(null);setZoom(null);setPan({x:0,y:0});setTab('dominant');setTool('picker');setShowSaved(false);setMobileSection('image');drag.current=null;touches.current.clear();pinch.current=null;gesture.current=false;setPanning(false);
  },[]);
  const load=useCallback(async(file:File)=>{
    if(!mime.test(file.type)&&!allowed.test(file.name)){notify('Formato no compatible. Usa PNG, JPG, WEBP o GIF.');return;}
    reset();
    const id=generation.current;
    setBusy(true);
    let bitmap:ImageBitmap|null=null;
    try{
      // createImageBitmap freezes the default/first frame, including animated GIF.
      bitmap=await createImageBitmap(file);
      if(id!==generation.current)return;
      const el=canvas.current;
      if(!el)throw Error('El visor no está disponible.');
      el.width=bitmap.width;el.height=bitmap.height;
      const ctx=el.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error('Canvas no disponible.');
      ctx.clearRect(0,0,el.width,el.height);ctx.drawImage(bitmap,0,0);
      // Detect unsupported canvas dimensions before handing off the bitmap.
      ctx.getImageData(el.width-1,el.height-1,1,1);
      setMeta({name:file.name||'Imagen pegada',width:bitmap.width,height:bitmap.height,size:file.size,animated:/gif/i.test(file.type)||/\.gif$/i.test(file.name)});
      setTotal(bitmap.width*bitmap.height);
      const w=new Worker(new URL('./analyze.worker.ts',import.meta.url),{type:'module'});
      worker.current=w;
      const fail=(message:string)=>{if(id===generation.current){setError(message);setBusy(false);w.terminate();if(worker.current===w)worker.current=null;}};
      w.onerror=()=>fail('No se pudo completar el análisis. Prueba con una imagen más pequeña o un navegador actualizado.');
      w.onmessageerror=()=>fail('Error de comunicación con el motor de análisis.');
      w.onmessage=({data}:MessageEvent<Response>)=>{
        if(id!==generation.current)return;
        switch(data.type){
          case 'progress':setProgress(data.value);break;
          case 'ready':setDominant(data.dominant);setPage(data.page);setTotal(data.total);setProgress(100);setBusy(false);setSelected(old=>old??data.dominant[0]??null);break;
          case 'page':setPage(data.page);break;
          case 'lookup':if(data.id===lookupId.current)setSelected(old=>old?.key===data.key&&!old.grouped?{key:data.key,count:data.count}:old);break;
          case 'error':fail(data.message);break;
        }
      };
      const request:Request={type:'analyze',bitmap};
      w.postMessage(request,[bitmap]);bitmap=null;
    }catch(e){if(id===generation.current){setBusy(false);setError(e instanceof Error?e.message:'No se pudo abrir la imagen.');}}
    finally{bitmap?.close();}
  },[reset,notify]);

  useEffect(()=>{
    const paste=(e:ClipboardEvent)=>{
      const file=Array.from(e.clipboardData?.items??[]).find(i=>i.kind==='file'&&i.type.startsWith('image/'))?.getAsFile();
      if(file){e.preventDefault();void load(file);}
    };
    window.addEventListener('paste',paste);
    return()=>window.removeEventListener('paste',paste);
  },[load]);
  const fit=meta?Math.max(.0001,Math.min(1,Math.max(1,bounds.width-48)/meta.width,Math.max(1,bounds.height-48)/meta.height)):1;
  const scale=zoom??fit;
  const minZoom=Math.min(.05,fit);
  const adjustZoom=useCallback((factor:number)=>{
    if(!meta)return;
    setZoom(old=>clamp((old??fit)*factor,minZoom,32));setHover(null);
  },[meta,fit,minZoom]);
  const fitImage=useCallback(()=>{setZoom(null);setPan({x:0,y:0});setHover(null);},[]);
  const changeTool=useCallback((next:Tool)=>{setTool(next);setHover(null);},[]);
  useEffect(()=>{
    const keyboard=(e:KeyboardEvent)=>{
      if(!meta||mode!=='expert')return;
      if(e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable))return;
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      switch(e.key.toLowerCase()){
        case 'i':changeTool('picker');break;
        case 'h':changeTool('hand');break;
        case 'f':fitImage();break;
        case '+':case '=':adjustZoom(1.25);break;
        case '-':adjustZoom(.8);break;
        case 'escape':setHover(null);break;
        default:return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown',keyboard);return()=>window.removeEventListener('keydown',keyboard);
  },[changeTool,fitImage,adjustZoom,meta,mode]);

  useEffect(()=>{
    const el=viewport.current;
    if(!el||!meta)return;
    const onWheel=(e:WheelEvent)=>{e.preventDefault();adjustZoom(e.deltaY<0?1.12:1/1.12);};
    el.addEventListener('wheel',onWheel,{passive:false});
    return()=>el.removeEventListener('wheel',onWheel);
  },[meta,adjustZoom]);

  function selectColor(c:Swatch){
    setSelected(c);
    const id=++lookupId.current;
    if(c.count===undefined&&worker.current){const msg:Request={type:'lookup',key:c.key,id};worker.current.postMessage(msg);}
  }
  function toggleFavorite(key:number){setFavorites(old=>old.includes(key)?old.filter(k=>k!==key):[...old,key]);}
  async function copy(value:string){
    try{
      if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(value);
      else{
        const t=document.createElement('textarea');t.value=value;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error();
      }
      notify('Copiado: '+value,value);
    }catch{notify('No se pudo copiar. Selecciona el código manualmente.');}
  }
  function requestPage(index:number){
    const p=clamp(index,0,Math.max(0,Math.ceil(page.total/PAGE_SIZE)-1));
    if(worker.current&&Number.isFinite(p)){const msg:Request={type:'page',index:p};worker.current.postMessage(msg);}
  }
  function sampleAt(x:number,y:number,left:number,top:number):Sample|null{
    const c=canvas.current;if(!c||!meta)return null;
    const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return null;
    x=clamp(Math.floor(x),0,c.width-1);y=clamp(Math.floor(y),0,c.height-1);
    const x0=Math.max(0,x-4),y0=Math.max(0,y-4),x1=Math.min(c.width,x+5),y1=Math.min(c.height,y+5);
    const data=ctx.getImageData(x0,y0,x1-x0,y1-y0).data;
    const cells:number[]=[];
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      const sx=x+i,sy=y+j;
      if(sx<x0||sx>=x1||sy<y0||sy>=y1){cells.push(-1);continue;}
      const k=((sy-y0)*(x1-x0)+sx-x0)*4;cells.push(pack(data[k],data[k+1],data[k+2],data[k+3]));
    }
    return {key:cells[40],x,y,cells,left,top};
  }
  function fromPointer(e:ReactPointerEvent<HTMLDivElement>){
    const c=canvas.current,v=viewport.current;if(!c||!v||!meta)return null;
    const r=c.getBoundingClientRect(),b=v.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)return null;
    return sampleAt((e.clientX-r.left)/r.width*c.width,(e.clientY-r.top)/r.height*c.height,e.clientX-b.left,e.clientY-b.top);
  }
  function onPointerDown(e:ReactPointerEvent<HTMLDivElement>){
    if(!meta||e.button!==0&&e.button!==1)return;
    if(e.pointerType==='touch'){
      touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
      e.currentTarget.setPointerCapture(e.pointerId);
      if(touches.current.size>=2){
        const [a,b]=Array.from(touches.current.values());
        const rect=viewport.current!.getBoundingClientRect();
        pinch.current={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale,centerX:(a.x+b.x)/2-rect.left-rect.width/2,centerY:(a.y+b.y)/2-rect.top-rect.height/2,panX:pan.x,panY:pan.y};
        gesture.current=true;drag.current=null;setPanning(true);setHover(null);return;
      }
    }
    if(tool==='hand'||e.button===1){
      e.preventDefault();drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,px:pan.x,py:pan.y};e.currentTarget.setPointerCapture(e.pointerId);setPanning(true);setHover(null);
    }else{const s=fromPointer(e);if(s)setHover(s);}
  }
  function onPointerMove(e:ReactPointerEvent<HTMLDivElement>){
    if(e.pointerType==='touch'&&touches.current.has(e.pointerId)){
      touches.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(gesture.current){
        if(pinch.current&&touches.current.size>=2){
          const [a,b]=Array.from(touches.current.values()),p=pinch.current;
          const rect=viewport.current!.getBoundingClientRect();
          const next=clamp(p.scale*Math.hypot(a.x-b.x,a.y-b.y)/p.distance,minZoom,32);
          const cx=(a.x+b.x)/2-rect.left-rect.width/2,cy=(a.y+b.y)/2-rect.top-rect.height/2;
          setZoom(next);setPan({x:cx-(p.centerX-p.panX)*next/p.scale,y:cy-(p.centerY-p.panY)*next/p.scale});
        }
        return;
      }
    }
    if(drag.current?.id===e.pointerId){
      const d=drag.current;setPan({x:d.px+e.clientX-d.x,y:d.py+e.clientY-d.y});return;
    }
    if(tool==='picker')setHover(fromPointer(e));
  }
  function endPointer(e:ReactPointerEvent<HTMLDivElement>,cancel=false){
    if(e.pointerType==='touch'){
      touches.current.delete(e.pointerId);
      if(gesture.current){
        pinch.current=null;
        if(!touches.current.size){gesture.current=false;setPanning(false);}
        if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
        return;
      }
    }
    if(drag.current?.id===e.pointerId){drag.current=null;setPanning(false);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);return;}
    if(!cancel&&tool==='picker'&&e.button===0){const s=fromPointer(e);if(s){setPoint({x:s.x,y:s.y});selectColor({key:s.key});setHover(s);}}
    if(cancel)setHover(null);
    if(e.pointerType==='touch'&&e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keyboardPixel(e:ReactKeyboardEvent<HTMLDivElement>){
    if(!meta||tool!=='picker'||e.target!==e.currentTarget)return;
    const base=hover??point??{x:Math.floor(meta.width/2),y:Math.floor(meta.height/2)};
    let {x,y}=base;
    if(e.key==='ArrowLeft')x--;else if(e.key==='ArrowRight')x++;else if(e.key==='ArrowUp')y--;else if(e.key==='ArrowDown')y++;else if(e.key!=='Enter'&&e.key!==' ')return;
    e.preventDefault();
    const s=sampleAt(x,y,bounds.width/2,bounds.height/2);if(!s)return;
    setHover(s);
    if(e.key==='Enter'||e.key===' '){setPoint({x:s.x,y:s.y});selectColor({key:s.key});}
  }
  const favoriteItems:Swatch[]=favorites.map(key=>({key}));
  const items:Swatch[]=tab==='dominant'?dominant:tab==='all'?page.items:favoriteItems;
  const pageCount=Math.max(1,Math.ceil(page.total/PAGE_SIZE));
  const selectedCodes=selected?codes(selected.key):null;
  async function doExport(format:ExportFormat,scope:Tab=tab){
    setExporting(true);
    const palette=scope==='favorites'?favoriteItems:scope==='all'?page.items:dominant;
    try{await exportPalette(palette,format,scope==='favorites'?0:total,scopes[scope]+(scope==='all'?'-'+(page.index+1):''));notify('Paleta '+format+' exportada.');}
    catch(e){notify(e instanceof Error?e.message:'Error al exportar.');}
    finally{setExporting(false);}
  }
  function enterMode(next:Mode){setMode(next);setHover(null);}
  const swatchStyle=(key:number)=>({backgroundColor:codes(key).RGBA});
  const shortcuts=[['I','Gotero'],['H','Desplazar'],['F','Encajar'],['+ / −','Zoom']];
  return (
    <div className={'app-shell '+(!meta?'welcome-shell':mode==='expert'?'editor-shell':'simple-shell')} onDragEnter={e=>{if(Array.from(e.dataTransfer.types).includes('Files')){e.preventDefault();dragDepth.current++;setDragOver(true);}}} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';}} onDragLeave={e=>{e.preventDefault();dragDepth.current=Math.max(0,dragDepth.current-1);if(!dragDepth.current)setDragOver(false);}} onDrop={e=>{e.preventDefault();dragDepth.current=0;setDragOver(false);const file=e.dataTransfer.files[0];if(file)void load(file);}}>
      <input ref={fileInput} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" className="sr-only" tabIndex={-1} aria-label="Abrir imagen" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f);}} />
      <header className="topbar">
        <div className="brand"><img src={import.meta.env.BASE_URL+'logo.svg'} alt="" width="31" height="31"/><span>Chroma<span className="brand-light">Drop</span></span></div>
        <div className="header-center" hidden={!meta}><span className="workspace-label">{mode==='basic'?'MODO BÁSICO':mode==='expert'?'MODO EXPERTO':'ESTUDIO DE COLOR'}</span><span className="header-divider"/><span className="truncate">{meta?meta.name:'Sin imagen'}</span></div>
        <div className="header-actions">
          <button className="icon-btn theme-btn" title={theme==='dark'?'Modo claro':'Modo oscuro'} aria-label={theme==='dark'?'Activar modo claro':'Activar modo oscuro'} onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
          {meta&&<>{mode!=='choose'&&<button className="secondary-btn mode-switch" onClick={()=>enterMode(mode==='basic'?'expert':'basic')} title={mode==='basic'?'Cambiar a modo experto':'Cambiar a modo básico'} aria-label={mode==='basic'?'Cambiar a modo experto':'Cambiar a modo básico'}>{mode==='basic'?<SlidersHorizontal size={17}/>:<LayoutGrid size={17}/>}<span>{mode==='basic'?'Experto':'Básico'}</span></button>}<button className="delete-btn" title="Eliminar imagen actual" aria-label="Eliminar imagen actual" onClick={reset}><Trash2 size={17}/><span>Eliminar imagen</span></button><button className="primary-btn" aria-label="Abrir imagen" onClick={()=>fileInput.current?.click()}><Upload size={15}/><span>Abrir imagen</span></button></>}
          <a className={'welcome-doc-link '+(meta?'editor-doc-link':'')} href={import.meta.env.BASE_URL+'docs/'} target={meta?'_blank':undefined} rel={meta?'noopener noreferrer':undefined} aria-label="Documentación" title={meta?'Abrir documentación en otra pestaña':'Documentación'}><BookOpen size={17}/><span>Documentación</span></a>
        </div>
      </header>
      {!meta&&<main className="welcome-main" aria-labelledby="welcome-title">
        <div className="welcome-content">
          <p className="welcome-kicker">CHROMADROP / EXTRACTOR DE COLORES</p>
          <h1 id="welcome-title" ref={welcomeHeading} tabIndex={-1}>Encuentra el color<br className="welcome-break"/> exacto de una imagen.</h1>
          <p className="welcome-description">Abre una imagen, descubre su paleta y selecciona cualquier píxel. Todo en tu navegador, sin subir archivos a Internet.</p>
          <div className={'welcome-drop '+(dragOver?'dragging':'')}>
            <ImagePlus size={27} strokeWidth={1.6} aria-hidden="true"/>
            <button className="primary-btn welcome-open" disabled={busy} onClick={()=>fileInput.current?.click()}>{busy?<LoaderCircle className="spin" size={18}/>:<Upload size={18}/>} {busy?'Abriendo imagen…':'Abrir imagen'}</button>
            <p className="welcome-desktop-hint">O arrastra una imagen aquí · <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>V</kbd> para pegar</p>
            <p className="welcome-mobile-hint">Selecciona una imagen de tu dispositivo.</p>
            <span className="formats">PNG · JPG · JPEG · WEBP · GIF</span>
            {busy&&<button className="text-btn" onClick={reset}>Cancelar</button>}
          </div>
          {error&&<div className="welcome-error" role="alert"><span>{error}</span><button className="icon-btn" onClick={()=>setError('')} aria-label="Cerrar aviso"><X size={17}/></button></div>}
          <div className="welcome-features">
            <div><Pipette size={19}/><span><strong>Precisión por píxel</strong><small>Gotero y lupa</small></span></div>
            <div><Palette size={19}/><span><strong>Paletas completas</strong><small>HEX, RGB, RGBA y HSL</small></span></div>
            <div><ShieldCheck size={19}/><span><strong>100 % local</strong><small>Sin cuentas ni servidores</small></span></div>
          </div>
          <button className="welcome-saved-toggle" aria-expanded={showSaved} aria-controls="welcome-saved" onClick={()=>setShowSaved(v=>!v)}><Star size={16}/> Mis colores favoritos <span className="saved-count">{favorites.length}</span><ChevronDown size={15} className={showSaved?'rotated':''}/></button>
          <section id="welcome-saved" className="welcome-saved" hidden={!showSaved} aria-label="Colores favoritos">
            {favorites.length===0?<p className="muted note">Todavía no tienes colores guardados. Abre una imagen y pulsa la estrella del inspector.</p>:<>
              <div className="welcome-saved-grid">{favoriteItems.map(c=><button key={c.key} className={'grid-color '+(selected?.key===c.key?'selected':'')} onClick={()=>selectColor(c)} aria-pressed={selected?.key===c.key} title={'Ver '+codes(c.key).HEX}><span className="grid-swatch checker"><span style={swatchStyle(c.key)}/></span><code>{codes(c.key).HEX}</code></button>)}</div>
              {selected&&selectedCodes&&favorites.includes(selected.key)&&<div className="welcome-saved-inspector"><div className="section-heading"><h2>{selectedCodes.HEX}</h2><button className="icon-btn" onClick={()=>{toggleFavorite(selected.key);setSelected(null);}} aria-label="Quitar favorito"><Trash2 size={17}/></button></div><div className="code-table">{Object.entries(selectedCodes).map(([label,value])=><button key={label} className={'code-row '+(copied===value?'just-copied':'')} onClick={()=>void copy(value)} aria-label={'Copiar '+label+' '+value}><span className="code-label">{label}</span><code>{value}</code>{copied===value?<Check size={14}/>:<Copy size={14}/>}</button>)}</div></div>}
              <div className="welcome-saved-export"><span className="muted">Exportar favoritos</span><div className="export-buttons">{(['PNG','JSON','CSS'] as const).map(format=><button key={format} className="secondary-btn" disabled={exporting} onClick={()=>void doExport(format,'favorites')}>{format}<ArrowDownToLine size={14}/></button>)}</div></div>
            </>}
          </section>
        </div>
      </main>}
      {meta&&mode==='choose'&&<main className="mode-main" aria-labelledby="mode-title">
        <div className="mode-content">
          <div className="mode-file"><ImageIcon size={16}/><span className="truncate">{meta.name}</span><span className="muted">{meta.width} × {meta.height}</span></div>
          <h1 id="mode-title" ref={modeHeading} tabIndex={-1}>¿Cómo quieres trabajar?</h1>
          <p className="muted">Elige un modo. Puedes cambiarlo después sin volver a cargar la imagen.</p>
          <div className="mode-options">
            <button className="mode-option" onClick={()=>enterMode('basic')}><LayoutGrid size={25}/><strong>Modo básico</strong><span>Todos los colores de la imagen en una cuadrícula. Copia códigos HEX con un toque.</span><span className="mode-action">Ver colores <ArrowRight size={16}/></span></button>
            <button className="mode-option" onClick={()=>enterMode('expert')}><SlidersHorizontal size={25}/><strong>Modo experto</strong><span>Editor completo con gotero, lupa, zoom, códigos de color y herramientas avanzadas.</span><span className="mode-action">Abrir editor <ArrowRight size={16}/></span></button>
          </div>
          {busy&&<p className="mode-progress" role="status"><LoaderCircle size={16} className="spin"/> Analizando colores… {progress}%</p>}
          {error&&<p className="simple-error" role="alert">{error}</p>}
        </div>
      </main>}
      {meta&&mode==='basic'&&<main className="basic-main" aria-labelledby="basic-title">
        <div className="basic-content">
          <div className="basic-heading"><div><p className="welcome-kicker">MODO BÁSICO</p><h1 id="basic-title" ref={basicHeading} tabIndex={-1}>Colores de la imagen</h1><p className="muted basic-file"><ImageIcon size={15}/><span className="truncate">{meta.name}</span> · {meta.width} × {meta.height}</p></div><div className="basic-count"><strong>{number(page.total)}</strong><span>colores únicos</span></div></div>
          <div className="basic-toolbar"><p className="muted">Pulsa un color para copiar su código HEX.</p><div className="basic-exports"><span>Exportar página:</span>{(['PNG','JSON','CSS'] as const).map(format=><button className="secondary-btn" key={format} disabled={!page.items.length||exporting} onClick={()=>void doExport(format,'all')}>{format}<ArrowDownToLine size={13}/></button>)}</div></div>
          {busy&&<div className="basic-state" role="status"><LoaderCircle size={23} className="spin"/><strong>Analizando imagen… {progress}%</strong></div>}
          {error&&<p className="simple-error" role="alert">{error}</p>}
          {!busy&&!error&&!page.items.length&&<p className="basic-state">No se encontraron colores.</p>}
          <div className="basic-grid" key={page.index}>{page.items.map((c,i)=><div key={c.key} className="basic-color" style={{animationDelay:Math.min(i,12)*13+'ms'}}>
            <button className={'basic-copy '+(copied===codes(c.key).HEX?'just-copied':'')} onClick={()=>void copy(codes(c.key).HEX)} aria-label={'Copiar '+codes(c.key).HEX}>
              <span className="basic-swatch checker"><span style={swatchStyle(c.key)}/></span>
              <span className="basic-code"><code>{codes(c.key).HEX}</code>{copied===codes(c.key).HEX?<Check size={16}/>:<Copy size={16}/>}</span>
            </button>
            <div className="basic-color-footer"><span>{percentage(c.count,total)}</span><button className={'icon-btn '+(favorites.includes(c.key)?'is-favorite':'')} aria-label={(favorites.includes(c.key)?'Quitar favorito ':'Guardar favorito ')+codes(c.key).HEX} aria-pressed={favorites.includes(c.key)} onClick={()=>toggleFavorite(c.key)}><Star size={16} fill={favorites.includes(c.key)?'currentColor':'none'}/></button></div>
          </div>)}</div>
          {page.total>0&&<form className="pagination basic-pagination" onSubmit={e=>{e.preventDefault();const n=Number(pageInput);if(Number.isInteger(n)&&n>=1&&n<=pageCount)requestPage(n-1);else setPageInput(String(page.index+1));}}><button type="button" className="secondary-btn" disabled={page.index===0} onClick={()=>requestPage(page.index-1)}><ArrowLeft size={16}/> Anterior</button><label className="page-number"><input type="number" min={1} max={pageCount} value={pageInput} aria-label="Número de página" onChange={e=>setPageInput(e.target.value)}/><span>/ {number(pageCount)}</span></label><button type="button" className="secondary-btn" disabled={page.index>=pageCount-1} onClick={()=>requestPage(page.index+1)}>Siguiente <ArrowRight size={16}/></button></form>}
        </div>
      </main>}
      {/* Keep the canvas mounted while decoding and switching modes. */}
      <main className="workspace" hidden={!meta||mode!=='expert'}>
        <aside className="tools-panel">
          <section className="tool-section"><h2 className="eyebrow">Herramientas</h2>
            <button className={'tool-btn '+(tool==='picker'?'active':'')} title="Gotero (I)" aria-label="Gotero" aria-pressed={tool==='picker'} onClick={()=>changeTool('picker')}><Pipette size={17}/><span>Gotero</span><kbd>I</kbd></button>
            <button className={'tool-btn '+(tool==='hand'?'active':'')} title="Desplazar (H)" aria-label="Desplazar imagen" aria-pressed={tool==='hand'} onClick={()=>changeTool('hand')}><Hand size={17}/><span>Desplazar</span><kbd>H</kbd></button>
            <button className="tool-btn" title="Encajar (F)" aria-label="Encajar imagen" disabled={!meta} onClick={fitImage}><Maximize size={17}/><span>Encajar</span><kbd>F</kbd></button>
          </section>
          <section className="tool-section view-tools"><h2 className="eyebrow">Vista</h2>
            <div className="side-zoom"><button className="icon-btn" disabled={!meta} aria-label="Reducir zoom" onClick={()=>adjustZoom(.8)}><Minus size={16}/></button><span>{Math.round(scale*1000)/10}%</span><button className="icon-btn" disabled={!meta} aria-label="Aumentar zoom" onClick={()=>adjustZoom(1.25)}><Plus size={16}/></button></div>
            <button className="tool-btn" disabled={!meta} onClick={()=>{setZoom(1);setPan({x:0,y:0});setHover(null);}}><Crosshair size={16}/><span>Tamaño real</span></button>
          </section>
          <section className="tool-section file-section"><h2 className="eyebrow">Imagen</h2>
            {meta?<><div className="file-name"><ImageIcon size={15}/><span className="truncate" title={meta.name}>{meta.name}</span></div><dl className="file-data"><dt>Dimensiones</dt><dd>{number(meta.width)} × {number(meta.height)}</dd><dt>Píxeles</dt><dd>{number(total)}</dd><dt>Archivo</dt><dd>{meta.size>=1048576?(meta.size/1048576).toFixed(1)+' MB':(meta.size/1024).toFixed(1)+' KB'}</dd></dl>{meta.animated&&<p className="muted note">GIF · primer fotograma</p>}<button className="text-btn delete-text" onClick={reset}><Trash2 size={15}/> Eliminar imagen</button></>:<p className="muted note">Las propiedades aparecerán al abrir un archivo.</p>}
          </section>
          <div className="sidebar-bottom"><h2 className="eyebrow">Atajos</h2>{shortcuts.map(([key,label])=><div className="shortcut" key={key}><span>{label}</span><kbd>{key}</kbd></div>)}<p className="privacy"><ShieldCheck size={15}/> Privado por diseño</p></div>
        </aside>
        <section ref={imageSection} className="canvas-panel" aria-label="Visor de imagen">
          <div className="canvas-toolbar"><div className="flex items-center gap-2 min-w-0"><span className="canvas-dot"/><span className="truncate">{meta?meta.name:'Lienzo'}</span></div><span className="muted toolbar-hint">{tool==='picker'?'Seleccionar píxel':'Desplazar imagen'}</span></div>
          <div ref={viewport} className={'viewport '+(meta?'has-image ':'')+(panning?'panning ':tool==='hand'?'hand-mode ':'picker-mode ')} tabIndex={meta?0:-1} aria-label="Lienzo. Usa las flechas y Enter para seleccionar un píxel." onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endPointer} onPointerCancel={e=>endPointer(e,true)} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;touches.current.delete(e.pointerId);if(!touches.current.size){gesture.current=false;pinch.current=null;setPanning(false);}}} onPointerLeave={e=>{if(e.pointerType!=='touch'&&!drag.current)setHover(null);}} onKeyDown={keyboardPixel}>
            <div className={'image-plane checker '+(!meta?'hidden':'')} style={{width:(meta?.width??1)*scale,height:(meta?.height??1)*scale,transform:'translate(-50%, -50%) translate('+pan.x+'px, '+pan.y+'px)'}}>
              <canvas ref={canvas} width={1} height={1} className="source-canvas"/>
              {point&&meta&&<span className="pixel-marker" style={{left:(point.x+.5)*scale,top:(point.y+.5)*scale}}/>}
            </div>
            {hover&&tool==='picker'&&meta&&<div className="loupe" style={{left:clamp(hover.left+18,5,Math.max(5,bounds.width-134)),top:clamp(hover.top-150,5,Math.max(5,bounds.height-155))}} aria-hidden="true"><div className="loupe-grid checker">{hover.cells.map((key,i)=><div key={i} style={key<0?undefined:swatchStyle(key)} className={i===40?'center-cell':''}/>)}</div><div className="loupe-code"><span className="mini-swatch" style={swatchStyle(hover.key)}/>{codes(hover.key).HEX}</div></div>}
            {busy&&<div className="progress-card" role="status"><LoaderCircle size={16} className="spin"/><div><strong>{progress<90?'Analizando píxeles':'Organizando colores'}</strong><div className="progress-track"><div style={{width:Math.max(5,progress)+'%'}}/></div></div><span>{progress}%</span></div>}
            {error&&<div className="error-card" role="alert"><span>{error}</span><button className="icon-btn" aria-label="Cerrar aviso" onClick={()=>setError('')}><X size={15}/></button></div>}
          </div>
          <div className="canvas-footer"><span className="coordinate">{hover?'X '+hover.x+'   Y '+hover.y:point?'X '+point.x+'   Y '+point.y:'X —   Y —'}</span><div className="zoom-controls"><button className="icon-btn" disabled={!meta} onClick={()=>adjustZoom(.8)} aria-label="Reducir zoom"><Minus size={16}/></button><button className="zoom-value" disabled={!meta} onClick={fitImage} title="Encajar imagen">{Math.round(scale*1000)/10}% <ChevronDown size={12}/></button><button className="icon-btn" disabled={!meta} onClick={()=>adjustZoom(1.25)} aria-label="Aumentar zoom"><Plus size={16}/></button><span className="small-divider"/><button className="icon-btn" disabled={!meta} onClick={fitImage} aria-label="Encajar imagen"><Maximize size={16}/></button></div><span className="muted footer-size">{meta?meta.width+' × '+meta.height:'— × —'}</span></div>
        </section>
        {meta&&<section className="mobile-selection" aria-label="Color seleccionado">
          <div className="mobile-gesture-hint">{tool==='picker'?'Toca o desliza un dedo para elegir un píxel.':'Arrastra para mover la imagen.'} Pellizca para ampliar.</div>
          {selected&&selectedCodes?<div className="mobile-selected-row">
            <button className="mobile-color-detail" onClick={showInspector} aria-label="Ver todos los códigos del color"><span className="color-chip checker"><span style={swatchStyle(selected.key)}/></span><span><strong>{selectedCodes.HEX}</strong><small>Ver códigos de color</small></span><ChevronDown size={16}/></button>
            <button className="icon-btn" onClick={()=>void copy(selectedCodes.HEX)} aria-label="Copiar HEX" title="Copiar HEX">{copied===selectedCodes.HEX?<Check size={19}/>:<Copy size={19}/>}</button>
            <button className={'icon-btn '+(favorites.includes(selected.key)?'is-favorite':'')} onClick={()=>toggleFavorite(selected.key)} aria-label={favorites.includes(selected.key)?'Quitar favorito':'Guardar favorito'} aria-pressed={favorites.includes(selected.key)}><Star size={20} fill={favorites.includes(selected.key)?'currentColor':'none'}/></button>
          </div>:<p className="note muted">Selecciona un color en la imagen o en la paleta.</p>}
        </section>}
        <aside className="colors-panel" aria-label="Colores extraídos">
          <section ref={inspectorSection} className="inspector"><div className="section-heading"><h2>Color seleccionado</h2><span className="muted tiny">RGBA / sRGB</span></div>
            {selected&&selectedCodes?<><div className="selected-row"><div className="selected-swatch checker"><div style={swatchStyle(selected.key)}/></div><div className="selected-info"><strong>{selectedCodes.HEX}</strong><span>{percentage(selected.count,total)} {selected.count!==undefined?(selected.grouped?'del grupo':'de la imagen'):''}</span></div><button className={'icon-btn favorite-btn '+(favorites.includes(selected.key)?'is-favorite':'')} title={favorites.includes(selected.key)?'Quitar favorito':'Guardar favorito'} aria-label={favorites.includes(selected.key)?'Quitar favorito':'Guardar favorito'} aria-pressed={favorites.includes(selected.key)} onClick={()=>toggleFavorite(selected.key)}><Star size={19} fill={favorites.includes(selected.key)?'currentColor':'none'}/></button></div>
            <div className="code-table">{Object.entries(selectedCodes).map(([label,value])=><button key={label} className={'code-row '+(copied===value?'just-copied':'')} onClick={()=>void copy(value)} title={'Copiar '+label} aria-label={'Copiar '+label+' '+value}><span className="code-label">{label}</span><code>{value}</code>{copied===value?<Check size={14} className="accent"/>:<Copy size={14}/>}</button>)}</div></>:<div className="inspector-empty"><div className="unselected checker"/><div><strong>Ningún color seleccionado</strong><p>Usa el gotero o elige un color de la paleta.</p></div></div>}
          </section>
          <section ref={paletteSection} className="palette-panel"><div className="section-heading"><h2>Paleta de colores</h2><span className="muted tiny">{number(page.total)} únicos</span></div>
            <div className="tabs" role="group" aria-label="Tipo de paleta">
              <button aria-pressed={tab==='dominant'} className={tab==='dominant'?'active':''} onClick={()=>{setTab('dominant');setMobileSection('colors');}}>Dominantes</button>
              <button aria-pressed={tab==='all'} className={tab==='all'?'active':''} onClick={()=>{setTab('all');setMobileSection('colors');}}>Todos</button>
              <button aria-pressed={tab==='favorites'} className={tab==='favorites'?'active':''} onClick={()=>{setTab('favorites');setMobileSection('saved');}}><Star size={13}/> <span>Guardados</span>{favorites.length>0&&<small>{favorites.length}</small>}</button>
            </div>
            <div className="palette-content">
              {items.length>0?<>
                {tab==='dominant'&&<div className="distribution" title="Distribución de los grupos dominantes">{dominant.map(c=><button key={c.key} style={{flexGrow:c.count??0,backgroundColor:codes(c.key).RGBA}} title={codes(c.key).HEX+' · '+percentage(c.count,total)} aria-label={'Seleccionar '+codes(c.key).HEX} onClick={()=>selectColor(c)}/>)}<div className="remainder" style={{flexGrow:Math.max(0,total-dominant.reduce((s,c)=>s+(c.count??0),0))}}/></div>}
                {tab==='dominant'?<div className="dominant-list">{items.map(c=><div className={'color-row '+(selected?.key===c.key&&selected.grouped?'selected':'')} key={c.key}><button className="color-row-main" onClick={()=>selectColor(c)}><span className="color-chip checker"><span style={swatchStyle(c.key)}/></span><span className="color-name">{codes(c.key).HEX}</span><span className="color-percent">{percentage(c.count,total)}</span></button><button className="icon-btn compact" aria-label={'Copiar '+codes(c.key).HEX} title="Copiar HEX" onClick={()=>void copy(codes(c.key).HEX)}><Copy size={13}/></button></div>)}</div>:<div className="color-grid">{items.map(c=><button key={c.key} className={'grid-color '+(selected?.key===c.key?'selected':'')} onClick={()=>selectColor(c)} title={codes(c.key).HEX+' · '+percentage(c.count,total)} aria-label={'Seleccionar '+codes(c.key).HEX+' '+percentage(c.count,total)}><span className="grid-swatch checker"><span style={swatchStyle(c.key)}/></span><code>{codes(c.key).HEX}</code>{tab==='all'&&<small>{percentage(c.count,total)}</small>}</button>)}</div>}
                {tab==='dominant'&&<p className="note muted">Grupos de colores similares. Los porcentajes se calculan sobre todos los píxeles.</p>}
              </>:<div className="palette-empty">{tab==='favorites'?<Star size={24} strokeWidth={1.4}/>:<Pipette size={24} strokeWidth={1.4}/>}<p>{tab==='favorites'?'Tus colores favoritos vivirán aquí.':busy?'Extrayendo colores…':'Abre una imagen para generar una paleta.'}</p>{tab==='favorites'&&<span>Guarda un color desde el inspector.</span>}</div>}
            </div>
            {tab==='all'&&page.total>0&&<form className="pagination" onSubmit={e=>{e.preventDefault();const p=Number(pageInput);if(Number.isFinite(p)&&p>=1&&p<=pageCount)requestPage(p-1);else setPageInput(String(page.index+1));}}><button type="button" className="icon-btn" aria-label="Página anterior" disabled={page.index===0} onClick={()=>requestPage(page.index-1)}><ArrowLeft size={16}/></button><label className="page-number"><input type="number" min={1} max={pageCount} value={pageInput} aria-label="Número de página" onChange={e=>setPageInput(e.target.value)}/><span>/ {number(pageCount)}</span></label><button className="icon-btn" type="button" aria-label="Página siguiente" disabled={page.index>=pageCount-1} onClick={()=>requestPage(page.index+1)}><ArrowRight size={16}/></button></form>}
          </section>
          <section className="export-panel"><div className="section-heading"><h2><ArrowDownToLine size={15}/> Exportar</h2><span className="muted tiny">{tab==='all'?'Página actual':tab==='favorites'?'Guardados':'Dominantes'}</span></div><div className="export-buttons">{(['PNG','JSON','CSS'] as const).map(format=><button key={format} className="secondary-btn" disabled={!items.length||exporting} onClick={()=>void doExport(format)}>{format}<ArrowDownToLine size={13}/></button>)}</div></section>
        </aside>
      </main>
      <nav className="mobile-nav" hidden={!meta||mode!=='expert'} aria-label="Navegación rápida">
        <button aria-pressed={mobileSection==='image'} onClick={()=>goTo('image')}><ImageIcon size={20}/><span>Imagen</span></button>
        <button aria-pressed={mobileSection==='colors'} onClick={()=>goTo('colors')}><Palette size={20}/><span>Colores</span></button>
        <button aria-pressed={mobileSection==='saved'} onClick={()=>goTo('saved')}><Star size={20}/><span>Favoritos</span></button>
        <button onClick={()=>fileInput.current?.click()}><ImagePlus size={20}/><span>Abrir</span></button>
      </nav>
      <footer className="statusbar"><div><span className={'status-dot '+(busy?'working':'')}/>{busy?'Procesando':error?'Error de análisis':'Procesamiento local'}</div><div className="status-right"><ShieldCheck size={13}/> Tus imágenes no salen de tu dispositivo.</div></footer>
      {dragOver&&<div className="drop-overlay"><div><ImagePlus size={40} strokeWidth={1.4}/><strong>Suelta tu imagen</strong><span>Se analizará en tu dispositivo</span></div></div>}
      {notice&&<div className="toast" role="status">{copied?<Check size={17}/>:<span className="status-dot"/>}<span>{notice}</span><button className="icon-btn" aria-label="Cerrar notificación" onClick={()=>setNotice('')}><X size={14}/></button></div>}
    </div>
  );
}
