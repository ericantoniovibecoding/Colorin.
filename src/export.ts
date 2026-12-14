import { codes, percentage, type Swatch } from './colors';
export type ExportFormat = 'PNG'|'JSON'|'CSS';
export function download(blob:Blob,name:string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function exportPalette(items:Swatch[],format:ExportFormat,total:number,scope:string) {
  if (!items.length) throw Error('No hay colores para exportar.');
  const name = 'chromadrop-'+scope;
  if (format==='JSON') {
    const payload={scope,totalPixels:total||null,colors:items.map(c=>({...codes(c.key),count:c.count??null,percentage:c.count!==undefined&&total?c.count/total*100:null,grouped:!!c.grouped}))};
    download(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),name+'.json'); return;
  }
  if (format==='CSS') {
    const css = ':root {\n'+items.map((c,i)=>'  --color-'+String(i+1).padStart(2,'0')+': '+codes(c.key).HEX+';').join('\n')+'\n}\n';
    download(new Blob([css],{type:'text/css'}),name+'.css'); return;
  }
  const canvas = document.createElement('canvas'), cols=Math.min(6,items.length);
  canvas.width=cols*180+32; canvas.height=Math.ceil(items.length/cols)*126+76;
  const ctx=canvas.getContext('2d');
  if (!ctx) throw Error('Canvas no disponible.');
  ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#202327';ctx.font='bold 22px sans-serif';ctx.fillText('ChromaDrop',16,31);
  ctx.font='12px monospace';ctx.fillStyle='#62666d';ctx.fillText(scope.toUpperCase()+' / '+items.length+' colores',16,51);
  items.forEach((c,i)=>{
    const x=16+(i%cols)*180,y=68+Math.floor(i/cols)*126;
    for(let j=0;j<8;j++)for(let k=0;k<16;k++){ctx.fillStyle=(j+k)%2?'#ddd':'#f5f5f5';ctx.fillRect(x+k*10,y+j*10,10,10);}
    ctx.fillStyle=codes(c.key).RGBA;ctx.fillRect(x,y,160,80);
    ctx.font='bold 14px monospace';ctx.fillStyle='#202327';ctx.fillText(codes(c.key).HEX,x,y+98);
    ctx.font='12px monospace';ctx.fillStyle='#62666d';ctx.fillText(percentage(c.count,total),x,y+114);
  });
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo crear el PNG.')),'image/png'));
  download(blob,name+'.png');
}
