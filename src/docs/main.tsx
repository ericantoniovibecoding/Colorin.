import { useState,useEffect,useRef, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, BookOpen, Check, Copy, ExternalLink, FileCode, Menu, Search, X, Image as ImageIcon, Layers, Cpu, Palette, ShieldCheck } from 'lucide-react';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../styles.css';
import './docs.css';
import { groups, type Topic } from './content';
const topics=groups.flatMap(g=>g.topics);
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function Code({language,text}:{language:string;text:string}){
 const [copied,setCopied]=useState(false);
 const [failed,setFailed]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 async function copy(){try{await navigator.clipboard.writeText(text);setFailed(false);setCopied(true);if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),1600);}catch{setFailed(true);}}
 const colored=text.split(/(#[0-9A-Fa-f]{6,8}\b|\b(?:const|let|npm|npx|git|cd|return)\b|\b\d+(?:\.\d+)?%?|--[\w-]+|\/\/[^\n]*)/g).map((token,i)=>{
  const highlighted=/^(?:#|--|\/\/|\d|const$|let$|npm$|npx$|git$|cd$|return$)/.test(token);
  return highlighted?<span className="syntax-token" key={i}>{token}</span>:token;
 });
 return <div className="doc-code"><div className="doc-code-head"><span><FileCode size={14}/>{language}</span><button className="doc-copy" onClick={()=>void copy()} aria-label={'Copiar código '+language}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'Copiado':'Copiar'}</button></div><pre><code>{colored}</code></pre>{failed&&<p role="status" className="doc-copy-error">No se pudo copiar. Selecciona el código manualmente.</p>}</div>;
}
function Screenshot({kind}:{kind:'basic'|'expert'}){
 const [failed,setFailed]=useState(false);
 return <figure className="doc-figure">{failed?<p className="doc-photo-placeholder">La captura se genera al ejecutar las pruebas de navegador. <a href="../">Abre la aplicación para probar este modo.</a></p>:<img src={'./screenshots/'+kind+'.png'} alt={kind==='basic'?'Captura real de ChromaDrop: cuadrícula con códigos HEX y porcentajes':'Captura real de ChromaDrop: visor, gotero, inspector y paleta'} width="1100" height="760" loading="lazy" onError={()=>setFailed(true)}/>}<figcaption>{kind==='basic'?'Modo básico: colores exactos y sus porcentajes.':'Modo experto: visor, inspector y herramientas.'} Captura de la compilación con una imagen de prueba.</figcaption></figure>;
}
function Diagram(){return <figure className="doc-diagram"><div className="diagram-row"><span><ImageIcon size={20}/> Archivo local</span><ArrowRight size={20}/><span><Layers size={20}/> ImageBitmap</span></div><div className="diagram-branch"><div><Cpu size={22}/><strong>Web Worker</strong><small>OffscreenCanvas → histograma → páginas</small></div><div><Palette size={22}/><strong>Interfaz React</strong><small>Canvas → gotero → inspector</small></div></div><div className="diagram-output"><ShieldCheck size={20}/> Favoritos locales y exportaciones PNG / JSON / CSS</div><figcaption>Flujo de procesamiento. Todos los pasos se ejecutan en el navegador.</figcaption></figure>;}
function TopicSection({topic}:{topic:Topic}){return <section className="doc-section" id={topic.id} aria-labelledby={topic.id+'-heading'}><h2 id={topic.id+'-heading'}>{topic.title} <a className="anchor-link" href={'#'+topic.id} aria-label={'Enlace a '+topic.title}>#</a></h2><p className="doc-summary">{topic.summary}</p>{topic.paragraphs.map((p,i)=><p key={i}>{p}</p>)}{topic.steps&&<ol>{topic.steps.map(s=><li key={s}>{s}</li>)}</ol>}{topic.code&&<Code {...topic.code}/>} {topic.diagram&&<Diagram/>}{topic.screenshot&&<Screenshot kind={topic.screenshot}/>} {topic.links&&<div className="doc-related">{topic.links.map(l=><a key={l.href} href={l.href} {...(l.href.startsWith('http')?{target:'_blank',rel:'noreferrer'}:{})}>{l.label} {l.href.startsWith('http')?<ExternalLink size={13}/>:<ArrowRight size={13}/>}</a>)}</div>}</section>;}
function Docs(){
 const [query,setQuery]=useState('');
 const [menu,setMenu]=useState(false);
 const [active,setActive]=useState(topics[0].id);
 const [progress,setProgress]=useState(0);
 const sidebar=useRef<HTMLElement>(null);
 const search=useRef<HTMLInputElement>(null);
 const results=topics.filter(t=>normalize([t.title,t.summary,...t.paragraphs,...(t.steps??[]),t.code?.text??''].join(' ')).includes(normalize(query.trim())));
 useEffect(()=>{const keyboard=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search.current?.focus();}if(e.key==='Escape'){setQuery('');setMenu(false);}};window.addEventListener('keydown',keyboard);return()=>window.removeEventListener('keydown',keyboard);},[]);
 // Scrollspy and reading progress share one animation-frame update.
 useEffect(()=>{
  let frame=0;
  const update=()=>{
   frame=0;
   const offset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||136;
   const max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
   let id=topics[0].id;
   for(const t of topics){
    const el=document.getElementById(t.id);
    if(el&&el.getBoundingClientRect().top<=offset+24)id=t.id;
   }
   if(max>0&&window.scrollY>=max-2)id=topics[topics.length-1].id;
   setActive(id);
   setProgress(max?Math.max(0,Math.min(100,Math.round(window.scrollY/max*100))):100);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  const article=document.getElementById('manual');
  const resize=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
  if(article)resize?.observe(article);
  const initial=requestAnimationFrame(()=>{
   const hash=window.location.hash.slice(1);
   if(hash){try{document.getElementById(decodeURIComponent(hash))?.scrollIntoView({behavior:'instant'});}catch{/* Invalid hash: keep the current position. */}}
   update();
  });
  return()=>{cancelAnimationFrame(initial);cancelAnimationFrame(frame);resize?.disconnect();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
 },[]);
 // Only animate key elements, once, as each enters the viewport. No hidden content when JS or motion is unavailable.
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(media.matches||typeof IntersectionObserver==='undefined')return;
  const elements=Array.from(document.querySelectorAll<HTMLElement>('.doc-section > h2, .doc-section > .doc-summary, .doc-section > .doc-code, .doc-section > .doc-figure, .doc-section > .doc-diagram'));
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(!entry.isIntersecting)continue;
    entry.target.classList.add('doc-revealed');
    observer.unobserve(entry.target);
   }
  },{rootMargin:'0px 0px -24px 0px',threshold:0});
  for(const el of elements){
   if(el.getBoundingClientRect().top>=window.innerHeight)observer.observe(el);
  }
  const stop=()=>{if(media.matches)observer.disconnect();};
  media.addEventListener('change',stop);
  return()=>{observer.disconnect();media.removeEventListener('change',stop);};
 },[]);
 // Keep the current chapter visible in the sticky index without moving the article.
 useEffect(()=>{
  const panel=sidebar.current;
  const link=panel?.querySelector<HTMLElement>('a[aria-current="location"]');
  if(!panel||!link||!panel.clientHeight)return;
  const bounds=panel.getBoundingClientRect(), item=link.getBoundingClientRect();
  if(item.top<bounds.top+12)panel.scrollTop+=item.top-bounds.top-12;
  else if(item.bottom>bounds.bottom-12)panel.scrollTop+=item.bottom-bounds.bottom+12;
 },[active]);
 function go(id:string){setQuery('');setMenu(false);setActive(id);requestAnimationFrame(()=>{document.getElementById(id)?.scrollIntoView();history.replaceState(null,'','#'+id);});}
 const indexProgress=<div className="doc-index-progress"><div><span>Progreso de lectura</span><strong>{progress}%</strong></div><progress aria-label="Progreso de lectura" max={100} value={progress}/></div>;
 const nav=(mobile=false):ReactNode=><nav aria-label={mobile?'Secciones del manual móvil':'Secciones del manual'}>{groups.map(g=><div className="doc-nav-group" key={g.title}><h2>{g.title}</h2>{g.topics.map(t=><a href={'#'+t.id} key={t.id} aria-current={active===t.id?'location':undefined} onClick={()=>{setMenu(false);setActive(t.id);}}>{t.title}</a>)}</div>)}</nav>;
 return <div className="docs-shell">
   <a className="skip-doc" href="#manual">Saltar al contenido</a>
   <header className="doc-header"><a className="doc-brand" href="../" aria-label="Volver a ChromaDrop"><img src="../logo.svg" alt="" width="31" height="31"/><strong>ChromaDrop</strong></a><span className="doc-header-label"><BookOpen size={16}/> Documentación</span><div className="doc-header-actions"><a className="secondary-btn doc-back" href="../"><ArrowLeft size={16}/><span>Aplicación</span></a><button className="icon-btn doc-menu" aria-label="Menú de documentación" aria-expanded={menu} aria-controls="doc-mobile-nav" onClick={()=>setMenu(!menu)}>{menu?<X size={20}/>:<Menu size={20}/>}</button></div></header>
   <div className="doc-search-wrap"><div className="doc-search"><Search size={18}/><input ref={search} type="search" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Buscar en la documentación" placeholder="Buscar en la documentación…"/>{query?<button className="icon-btn" onClick={()=>{setQuery('');search.current?.focus();}} aria-label="Limpiar búsqueda"><X size={17}/></button>:<kbd>Ctrl K</kbd>}</div>
   {query.trim()&&<div className="doc-results" aria-label="Resultados de búsqueda"><p role="status">{results.length} {results.length===1?'resultado':'resultados'}</p>{results.length?results.map(t=><button key={t.id} onClick={()=>go(t.id)}><strong>{t.title}</strong><span>{t.summary}</span><ArrowRight size={16}/></button>):<p>No se encontraron coincidencias. Prueba otro término.</p>}</div>}</div>
   <div id="doc-mobile-nav" className="doc-mobile-nav" hidden={!menu}>{indexProgress}{nav(true)}</div>
   <div className="doc-layout"><aside className="doc-sidebar" ref={sidebar} aria-label="Índice de contenidos"><p className="doc-index-title">EN ESTA PÁGINA</p>{indexProgress}{nav()}</aside><main id="manual" className="doc-article"><div className="doc-intro"><p className="doc-kicker">MANUAL OFICIAL / CHROMADROP</p><h1>Documentación</h1><p>Aprende a extraer colores, dominar las herramientas y entender el funcionamiento del proyecto.</p><div className="doc-shortcuts"><a href="#abrir-imagen"><ImageIcon size={19}/><span><strong>Primeros pasos</strong><small>Abre tu primera imagen</small></span><ArrowRight size={15}/></a><a href="#arquitectura"><Cpu size={19}/><span><strong>Referencia técnica</strong><small>Conoce el motor de color</small></span><ArrowRight size={15}/></a></div></div>{groups.map(g=><div className="doc-group" key={g.title}><p className="doc-group-label">{g.title}</p>{g.topics.map(t=><TopicSection key={t.id} topic={t}/>)}</div>)}<footer className="doc-footer"><a href="../"><ArrowLeft size={16}/> Volver a ChromaDrop</a><a href="https://github.com/ericantoniovibecoding/chromadrop" target="_blank" rel="noreferrer">Código fuente <ExternalLink size={14}/></a></footer></main>
   </div>
 </div>;
}
createRoot(document.getElementById('root')!).render(<Docs/>);
