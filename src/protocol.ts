import type { Swatch, Page } from './colors';
export type Request = { type:'analyze'; bitmap:ImageBitmap } | { type:'page'; index:number } | { type:'lookup'; key:number; id:number };
export type Response = { type:'progress'; value:number } | { type:'ready'; total:number; unique:number; dominant:Swatch[]; page:Page } | { type:'page'; page:Page } | { type:'lookup'; key:number; count:number; id:number } | { type:'error'; message:string };
