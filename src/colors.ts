export type Swatch = { key: number; count?: number; grouped?: boolean };
export type Page = { items: Swatch[]; index: number; total: number };
export const PAGE_SIZE = 60;
export const pack = (r: number, g: number, b: number, a: number) => ((r << 24) | (g << 16) | (b << 8) | a) >>> 0;
export const unpack = (key: number): [number, number, number, number] => [key >>> 24, (key >>> 16) & 255, (key >>> 8) & 255, key & 255];
const hexByte = (n: number) => n.toString(16).padStart(2, '0').toUpperCase();
export function codes(key: number) {
  const [r,g,b,a] = unpack(key);
  const x = r / 255, y = g / 255, z = b / 255;
  const max = Math.max(x,y,z), min = Math.min(x,y,z), d = max - min, l = (max + min) / 2;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2*l - 1));
    h = max === x ? ((y-z)/d + 6) % 6 : max === y ? (z-x)/d + 2 : (x-y)/d + 4;
    h *= 60;
  }
  const hex = '#' + hexByte(r) + hexByte(g) + hexByte(b) + (a === 255 ? '' : hexByte(a));
  const alpha = Number((a/255).toFixed(4));
  return { HEX: hex, RGB: 'rgb(' + r + ', ' + g + ', ' + b + ')', RGBA: 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')', HSL: 'hsl(' + Math.round(h)%360 + ' ' + (s*100).toFixed(1) + '% ' + (l*100).toFixed(1) + '%)' };
}
export function percentage(count: number | undefined, total: number) {
  if (count === undefined || !total) return '—';
  if (count && count / total * 100 < .01) return '<0.01%';
  return (count / total * 100).toFixed(2) + '%';
}
export function countPixels(data: Uint8ClampedArray, counts = new Map<number, number>()) {
  for (let i=0; i<data.length; i+=4) {
    const key = pack(data[i],data[i+1],data[i+2],data[i+3]);
    counts.set(key,(counts.get(key) || 0)+1);
  }
  return counts;
}
export function dominantColors(counts: Map<number,number>, limit = 12): Swatch[] {
  const buckets = new Map<number, {key:number; count:number; peak:number}>();
  for (const [key,count] of counts) {
    const [r,g,b,a] = unpack(key);
    // Group similar RGBA colors into 16-level RGB / 8-level alpha bins.
    const bin = ((r>>4)<<11) | ((g>>4)<<7) | ((b>>4)<<3) | (a>>5);
    const old = buckets.get(bin);
    if (!old) buckets.set(bin,{key,count,peak:count});
    else {
      old.count += count;
      if (count > old.peak || (count === old.peak && key < old.key)) { old.key=key; old.peak=count; }
    }
  }
  return [...buckets.values()].sort((a,b)=>b.count-a.count || a.key-b.key).slice(0,limit).map(({key,count})=>({key,count,grouped:true}));
}
export function sortedKeys(counts: Map<number,number>) {
  return Uint32Array.from(counts.keys()).sort((a,b)=>counts.get(b)!-counts.get(a)! || a-b);
}
