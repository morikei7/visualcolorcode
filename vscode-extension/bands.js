// 各行を「その行を覆う制御ブロック群」のセグメント(帯)に分解する。
// HTML ビューアー版と同じレイアウトロジックの純粋関数部分。

const { lineColors } = require('./parser.js');

function indentOf(text) {
  let c = 0;
  while (c < text.length && (text[c] === ' ' || text[c] === '\t')) c++;
  return c;
}

// 戻り値: [{line, start, end, type, depth}] (end === -1 は行末まで)
function computeBands(code) {
  const { stacks, ranges } = lineColors(code);
  const src = code.split('\n');
  const cols = ranges.map(r => indentOf(src[r.startLine] || ''));
  const colOf = new Map(ranges.map((r, i) => [r, cols[i]]));
  const bands = [];
  for (let i = 0; i < src.length; i++) {
    const stack = stacks[i];
    if (!stack || !stack.length) continue;
    let prev = 0;
    for (let k = 0; k < stack.length; k++) {
      const start = Math.max(colOf.get(stack[k]), prev);
      const end = k + 1 < stack.length ? Math.max(colOf.get(stack[k + 1]), start) : -1;
      bands.push({ line: i, start, end, type: stack[k].type, depth: stack[k].depth });
      prev = start;
    }
  }
  return bands;
}

module.exports = { computeBands };
