const vscode = require('vscode');
const { computeBands } = require('./bands.js');

// 注意度ベースの配色: ループ=緑(安全)、if=琥珀・switch=オレンジ(分岐は注意)、try/catch=赤(例外)
const PALETTE = {
  cond: '232,160,32',
  loop: '76,165,110',
  switch: '236,126,16',
  except: '214,62,80',
};
const MAX_DEPTH = 6;
const LANGS = new Set(['c', 'cpp', 'csharp']);

const decoCache = new Map();
let enabled = true;
let debounceTimer = null;

function alphaFor(depth) {
  return Math.min(0.10 + (depth - 1) * 0.115, 0.68);
}

function decoFor(type, depth, wholeLine) {
  const d = Math.min(depth, MAX_DEPTH);
  const key = `${type}:${d}:${wholeLine ? 1 : 0}`;
  let deco = decoCache.get(key);
  if (!deco) {
    deco = vscode.window.createTextEditorDecorationType({
      backgroundColor: `rgba(${PALETTE[type]},${alphaFor(d)})`,
      isWholeLine: !!wholeLine,
      overviewRulerColor: wholeLine || d > 1
        ? `rgba(${PALETTE[type]},${Math.min(alphaFor(d) + 0.25, 0.95)})`
        : `rgba(${PALETTE[type]},0.45)`,
      overviewRulerLane: vscode.OverviewRulerLane.Center,
    });
    decoCache.set(key, deco);
  }
  return { key, deco };
}

function refresh(editor) {
  if (!editor) return;
  if (!LANGS.has(editor.document.languageId)) return;

  const used = new Map(); // key -> Range[]
  if (enabled) {
    const doc = editor.document;
    const bands = computeBands(doc.getText());
    for (const b of bands) {
      if (b.line >= doc.lineCount) continue;
      const lineLen = doc.lineAt(b.line).text.length;
      let range;
      let wholeLine = false;
      if (b.end === -1) {
        // 最内ブロック: 開始位置から行末まで。行が短い/空行なら行全体を塗る
        if (lineLen <= b.start) {
          wholeLine = true;
          range = new vscode.Range(b.line, 0, b.line, 0);
        } else {
          range = new vscode.Range(b.line, b.start, b.line, lineLen);
        }
      } else {
        const end = Math.min(b.end, lineLen);
        if (end <= b.start) continue;
        range = new vscode.Range(b.line, b.start, b.line, end);
      }
      const { key } = decoFor(b.type, b.depth, wholeLine);
      if (!used.has(key)) used.set(key, []);
      used.get(key).push(range);
    }
  }
  // 使われなくなった装飾もクリアするため、キャッシュ全体を反映する
  for (const [key, deco] of decoCache) {
    editor.setDecorations(deco, used.get(key) || []);
  }
}

function refreshAll() {
  for (const editor of vscode.window.visibleTextEditors) refresh(editor);
}

function activate(context) {
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(editor => refresh(editor)),
    vscode.workspace.onDidChangeTextDocument(e => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        for (const editor of vscode.window.visibleTextEditors) {
          if (editor.document === e.document) refresh(editor);
        }
      }, 150);
    }),
    vscode.commands.registerCommand('visualColorCode.toggle', () => {
      enabled = !enabled;
      refreshAll();
      vscode.window.setStatusBarMessage(
        `Visual Color Code: ${enabled ? 'オン' : 'オフ'}`, 2000);
    }),
  );
  refreshAll();
}

function deactivate() {
  for (const deco of decoCache.values()) deco.dispose();
  decoCache.clear();
}

module.exports = { activate, deactivate };
