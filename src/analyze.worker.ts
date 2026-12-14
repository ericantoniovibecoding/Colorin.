import { countPixels, dominantColors, sortedKeys, PAGE_SIZE } from './colors';
import type { Request, Response } from './protocol';
const send = (message:Response) => self.postMessage(message);
let counts = new Map<number,number>();
let keys = new Uint32Array(0) as Uint32Array<ArrayBufferLike>;
function page(index:number) {
  const last = Math.max(0,Math.ceil(keys.length/PAGE_SIZE)-1);
  index = Math.min(last,Math.max(0,Math.floor(index)));
  return { index, total:keys.length, items:Array.from(keys.subarray(index*PAGE_SIZE,(index+1)*PAGE_SIZE),key=>({key,count:counts.get(key)!})) };
}
self.onmessage = ({data}:MessageEvent<Request>) => {
  try {
    if (data.type === 'page') { send({type:'page',page:page(data.index)}); return; }
    if (data.type === 'lookup') { send({type:'lookup',key:data.key,count:counts.get(data.key)||0,id:data.id}); return; }
    const bitmap = data.bitmap;
    try {
      counts = new Map();
      const {width,height} = bitmap;
      // Read bounded tiles, never downsample the original image.
      const tile = new OffscreenCanvas(Math.min(width,1024),Math.min(height,256));
      const ctx = tile.getContext('2d',{willReadFrequently:true});
      if (!ctx) throw Error('Canvas no disponible.');
      let done = 0;
      for (let y=0;y<height;y+=256) {
        const h = Math.min(256,height-y);
        for (let x=0;x<width;x+=1024) {
          const w = Math.min(1024,width-x);
          ctx.clearRect(0,0,tile.width,tile.height);
          ctx.drawImage(bitmap,x,y,w,h,0,0,w,h);
          countPixels(ctx.getImageData(0,0,w,h).data,counts);
          done += w*h;
        }
        send({type:'progress',value:Math.round(done/(width*height)*90)});
      }
      keys = sortedKeys(counts);
      send({type:'ready',total:width*height,unique:keys.length,dominant:dominantColors(counts),page:page(0)});
    } finally { bitmap.close(); }
  } catch (error) { send({type:'error',message:error instanceof Error ? error.message : 'Error al analizar la imagen.'}); }
};
