// C++ / C# の制御構造を行単位で抽出する軽量スキャナ。
// 正確なAST構築はせず、コメント・文字列・プリプロセッサを読み飛ばしながら
// 制御キーワードとブレースの対応を追跡する。検証用プロトタイプ品質。

const CTRL_TYPE = {
  if: 'cond', else: 'cond',
  for: 'loop', foreach: 'loop', while: 'loop', do: 'loop',
  switch: 'switch',
  try: 'except', catch: 'except', finally: 'except',
};

// 戻り値: ranges = [{startLine, endLine, type, depth}], lineCount
function parse(code) {
  const ranges = [];
  const stack = []; // {ctrl, type, startLine, virtual}
  let pending = null; // {type, startLine, stage: 'kw'|'inParen'|'awaitBody', parenBase}
  let line = 0;
  let parenDepth = 0;
  const n = code.length;
  let i = 0;

  function ctrlDepth() {
    let d = 0;
    for (const s of stack) if (s.ctrl) d++;
    return d;
  }

  function pushBlock(virtual) {
    stack.push({ ctrl: true, type: pending.type, startLine: pending.startLine, virtual });
    pending = null;
  }

  function popCtrl(entry, endLine) {
    if (entry.ctrl) {
      ranges.push({ startLine: entry.startLine, endLine, type: entry.type, depth: ctrlDepth() + 1 });
    }
  }

  function isWordChar(c) {
    return /[A-Za-z0-9_]/.test(c);
  }

  while (i < n) {
    const c = code[i];

    if (c === '\n') { line++; i++; continue; }

    // 行コメント
    if (c === '/' && code[i + 1] === '/') {
      while (i < n && code[i] !== '\n') i++;
      continue;
    }
    // ブロックコメント
    if (c === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') line++;
        i++;
      }
      i += 2;
      continue;
    }
    // プリプロセッサ行(#if 等を制御構造と誤認しないよう行ごと読み飛ばす)
    if (c === '#') {
      let onlyWsBefore = true;
      for (let j = i - 1; j >= 0 && code[j] !== '\n'; j--) {
        if (code[j] !== ' ' && code[j] !== '\t') { onlyWsBefore = false; break; }
      }
      if (onlyWsBefore) {
        while (i < n && code[i] !== '\n') {
          if (code[i] === '\\' && code[i + 1] === '\n') { line++; i += 2; continue; }
          i++;
        }
        continue;
      }
    }
    // C# verbatim 文字列 @"..."("" がエスケープ)
    if (c === '@' && code[i + 1] === '"') {
      i += 2;
      while (i < n) {
        if (code[i] === '"' && code[i + 1] === '"') { i += 2; continue; }
        if (code[i] === '"') { i++; break; }
        if (code[i] === '\n') line++;
        i++;
      }
      continue;
    }
    // C++ raw string R"delim( ... )delim"
    if (c === 'R' && code[i + 1] === '"' && (i === 0 || !isWordChar(code[i - 1]))) {
      let j = i + 2, delim = '';
      while (j < n && code[j] !== '(' && delim.length < 16) { delim += code[j]; j++; }
      if (code[j] === '(') {
        const closer = ')' + delim + '"';
        const end = code.indexOf(closer, j + 1);
        const stop = end === -1 ? n : end + closer.length;
        for (let k = i; k < stop; k++) if (code[k] === '\n') line++;
        i = stop;
        continue;
      }
    }
    // 通常文字列・文字リテラル
    if (c === '"' || c === "'") {
      const q = c;
      i++;
      while (i < n && code[i] !== q) {
        if (code[i] === '\\') i++;
        else if (code[i] === '\n') { line++; break; } // 行をまたぐ生文字列以外は打ち切り
        i++;
      }
      i++;
      continue;
    }

    // 識別子・キーワード
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && isWordChar(code[j])) j++;
      const word = code.slice(i, j);
      i = j;
      const type = CTRL_TYPE[word];
      if (type) {
        if (pending && pending.stage === 'awaitBody') {
          if (word === 'if' && pending.type === 'cond') {
            // else if チェーン: pending を維持して条件部を待つ
            pending.stage = 'kw';
            continue;
          }
          // 「if (x) for (...)」等: 外側をブレースなし文として仮プッシュ
          pushBlock(true);
        }
        pending = { type, startLine: line, stage: 'kw', parenBase: parenDepth };
        if (word === 'else' || word === 'try' || word === 'do' || word === 'finally') {
          pending.stage = 'awaitBody';
        }
        continue;
      }
      if (pending && pending.stage === 'awaitBody') {
        // ブレースなし単文の本体が始まった
        pushBlock(true);
      }
      continue;
    }

    if (c === '(') {
      parenDepth++;
      if (pending && pending.stage === 'kw') {
        pending.stage = 'inParen';
        pending.parenBase = parenDepth - 1;
      }
      i++;
      continue;
    }
    if (c === ')') {
      parenDepth--;
      if (pending && pending.stage === 'inParen' && parenDepth === pending.parenBase) {
        pending.stage = 'awaitBody';
      }
      i++;
      continue;
    }
    if (c === '{') {
      if (pending && pending.stage === 'awaitBody') {
        pushBlock(false);
      } else {
        if (pending) pending = null; // 条件部の途中で { は想定外。リセット
        stack.push({ ctrl: false, startLine: line });
      }
      i++;
      continue;
    }
    if (c === '}') {
      // 実ブレースの閉じ。仮想エントリが積まれていればまとめて閉じる
      while (stack.length && stack[stack.length - 1].virtual) {
        popCtrl(stack.pop(), line);
      }
      if (stack.length) popCtrl(stack.pop(), line);
      i++;
      continue;
    }
    if (c === ';' && parenDepth === 0) {
      if (pending && pending.stage === 'awaitBody') {
        // 「while(...);」(do-while 末尾)や空文
        ranges.push({ startLine: pending.startLine, endLine: line, type: pending.type, depth: ctrlDepth() + 1 });
        pending = null;
      }
      while (stack.length && stack[stack.length - 1].virtual) {
        popCtrl(stack.pop(), line);
      }
      i++;
      continue;
    }

    if (pending && pending.stage === 'awaitBody' && c !== ' ' && c !== '\t' && c !== '\r') {
      pushBlock(true); // 記号で始まる単文(*p = x; など)
    }
    i++;
  }

  // 閉じ忘れ(不完全コード)は EOF まで
  while (stack.length) popCtrl(stack.pop(), line);

  return { ranges, lineCount: line + 1 };
}

// 各行について「最も内側の制御構造」(lines)と、
// その行を覆う全制御構造のスタック(stacks、外側→内側順)を返す
function lineColors(code) {
  const { ranges, lineCount } = parse(code);
  const lines = new Array(lineCount).fill(null);
  const stacks = Array.from({ length: lineCount }, () => []);
  for (const r of ranges) {
    for (let l = r.startLine; l <= r.endLine && l < lineCount; l++) {
      stacks[l].push(r);
      if (!lines[l] || r.depth > lines[l].depth) {
        lines[l] = { type: r.type, depth: r.depth };
      }
    }
  }
  for (const s of stacks) s.sort((a, b) => a.depth - b.depth);
  return { lines, stacks, ranges, lineCount };
}

if (typeof module !== 'undefined') module.exports = { parse, lineColors, CTRL_TYPE };
