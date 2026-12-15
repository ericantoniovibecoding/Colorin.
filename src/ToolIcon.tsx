// Cada carácter corresponde a un píxel. Las herramientas se dibujan a escala 1:1.
const ink: Record<string, string> = {
  x: '#101010',
  w: '#fff',
  g: '#777',
  b: '#68aff0',
  c: '#d6f4ff',
  y: '#ffdb9a',
  s: '#c98c43',
};
const picker = [
  '...........xxx..',
  '..........xgggx.',
  '.........xgwggx.',
  '.......x.xgggx..',
  '......xgxgggx...',
  '.......xgggx....',
  '......xwxgxgx...',
  '.....xwcx.xx....',
  '....xwcx........',
  '...xwcx.........',
  '..xbbx..........',
  '..xbx...........',
  '.xbx............',
  '.xx.............',
  '................',
  '................',
];
const hand = [
  '......xx........',
  '...xx.xyxxx.....',
  '...xyxxyxyx.xx..',
  '...xyxxyxyxxyx..',
  '...xyxxyxyxxyx..',
  '.x.xyxxyxyxxyx..',
  'xyxxyywywywyyx..',
  'xyyxyyyyyyyyyx..',
  '.xwywyyyyyyysx..',
  '..xyyyyyyyyysx..',
  '..xyyyyyyyyysx..',
  '...xyyyyyyysx...',
  '....xyyyyyysx...',
  '....xsyyyyssx...',
  '....xxxxxxxxx...',
  '................',
];
const glass = [
  '...xxxxx........',
  '..xwwwwwx.......',
  '.xwwwwwwcx......',
  'xwwwwwwwwcx.....',
  'xwwwwwwwwcx.....',
  'xwwxxxxxwcx.....',
  'xwwwwwwwwcx.....',
  'xcwwwwwwwcx.....',
  '.xcwwwwwcx......',
  '..xcccccxgx.....',
  '...xxxxx.xgx....',
  '..........xgx...',
  '...........xgx..',
  '............xgx.',
  '.............xx.',
  '................',
];
const fit = [
  '................',
  '.xxxxx....xxxxx.',
  '.xxxx......xxxx.',
  '.xxx........xxx.',
  '.xx.x......x.xx.',
  '.x...x....x...x.',
  '......x..x......',
  '................',
  '................',
  '......x..x......',
  '.x...x....x...x.',
  '.xx.x......x.xx.',
  '.xxx........xxx.',
  '.xxxx......xxxx.',
  '.xxxxx....xxxxx.',
  '................',
];
const icons = {
  picker,
  hand,
  out: glass,
  in: glass.map((row, y) => (y >= 3 && y <= 7 ? row.slice(0, 5) + 'x' + row.slice(6) : row)),
  fit,
};

function draw(name: keyof typeof icons) {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" shapeRendering="crispEdges">
      {Object.entries(ink).map(([key, fill]) => {
        const d = icons[name]
          .map((row, y) => Array.from(row, (v, x) => (v === key ? 'M' + x + ' ' + y + 'h1v1h-1z' : '')).join(''))
          .join('');
        return d ? <path key={key} fill={fill} d={d} /> : null;
      })}
    </svg>
  );
}

// No se vuelven a trazar los iconos en cada movimiento del gotero.
const artwork = { picker: draw('picker'), hand: draw('hand'), out: draw('out'), in: draw('in'), fit: draw('fit') };
export function ToolIcon({ name }: { name: keyof typeof artwork }) {
  return artwork[name];
}
