import test from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack, codes, countPixels, dominantColors, sortedKeys, percentage } from '../src/colors.ts';
test('RGBA packing preserves all channels',()=>{ for(const v of [[255,255,255,255],[0,0,0,0],[12,34,56,128]]) assert.deepEqual(unpack(pack(...v)),v); });
test('HEX and HSL conversions including transparency',()=>{ assert.equal(codes(pack(255,0,0,255)).HEX,'#FF0000'); assert.equal(codes(pack(255,0,0,128)).HEX,'#FF000080'); assert.equal(codes(pack(0,255,0,255)).HSL,'hsl(120 100.0% 50.0%)'); });
test('exact histogram and dominant groups',()=>{const a=pack(255,0,0,255), b=pack(250,0,0,255), c=pack(0,0,255,255); const m=countPixels(new Uint8ClampedArray([...unpack(a),...unpack(b),...unpack(a),...unpack(c)])); assert.equal(m.size,3); assert.equal(m.get(a),2);assert.equal(sortedKeys(m)[0],a);assert.equal(dominantColors(m)[0].count,3);assert.equal(dominantColors(m)[0].key,a);});
test('percentage uses original pixel total',()=>{assert.equal(percentage(1,4),'25.00%');assert.equal(percentage(1,100000),'<0.01%');assert.equal(percentage(undefined,4),'—');});
