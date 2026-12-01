# Visual Color Code

Colour C / C++ / C# control structures (`if` / `for` / `while` / `switch` / `try`) as backgrounds, darker the deeper they nest, so you can grasp a file's structure at a glance.

<!-- screenshot -->

> Status: **experimental** (prototype quality).

## Design

- **Colour by caution level** (default): loops = green (safe), `if` / `else` = amber, `switch` = orange, `try` / `catch` / `finally` = red.
  An older category palette (blue / teal / purple / coral) is selectable in the viewer.
- **Depth = opacity**: depth 1 = alpha 0.10, +0.115 per level, capped at 0.68.
- **Bands, not one colour per line**: each line shows stacked bands for all enclosing blocks, split at the indentation of each block's opening line, so nesting reads as nested rectangles.
- **Parser**: a lightweight token scanner (no AST, no tree-sitter, zero dependencies). It skips comments, strings, preprocessor lines, raw strings and C# verbatim strings, and handles brace-less single-statement `if` / `for` / `while`.

## Two stages

1. **Standalone HTML viewer** - `viewer/index.html` + `viewer/parser.js`.
2. **VS Code extension** - `vscode-extension/`, reusing the same scanner with `TextEditorDecorationType`. On this machine, computing bands for a ~20,000-line file took about 50 ms.

`viewer/parser.js` and `vscode-extension/parser.js` are identical copies. The extension must be self-contained, so both are kept; if you edit one, update the other.

## Viewer

Open `viewer/index.html` directly in a browser (no server or build). Then either:

- open a file with the "ファイルを開く" button (`.c .h .cc .cpp .cxx .hpp .hh .cs .txt`),
- drag and drop a file onto the page, or
- click the built-in C++ / C# sample buttons.

You can toggle colouring, change font size and switch palette. Try it with `samples/sample.cpp`. The UI labels are in Japanese.

## VS Code extension

Requires VS Code 1.85+. Activates on C, C++ and C# files; use the command "Visual Color Code: 色分けの切り替え" to toggle.

```
cd vscode-extension
npx @vscode/vsce package
code --install-extension visual-color-code-0.1.0.vsix
```

For development, open `vscode-extension/` in VS Code and press F5.

## Tests

```
node tests/test-parser.js
```

Prints the detected control type and depth per line for a small sample (a manual check, not an assertion suite).

## License

MIT - see [LICENSE](LICENSE).

---

# 日本語

C / C++ / C# の制御構造(`if` / `for` / `while` / `switch` / `try`)を背景色で塗り分け、ネストが深いほど濃くすることで、ファイルの構造をひと目で把握できるようにするツールです。

<!-- screenshot -->

> 状態: **実験的**(プロトタイプ品質)

## 設計

- **注意度による配色**(既定): ループ = 緑(安全)、`if` / `else` = 琥珀、`switch` = オレンジ、`try` / `catch` / `finally` = 赤。従来のカテゴリ配色(青・青緑・紫・珊瑚)もビューアーで選べます。
- **深さ = 不透明度**: 深さ 1 = α0.10、1 段ごとに +0.115、上限 0.68。
- **行ごとの単色ではなく帯**: 各行は、その行を囲むすべてのブロックを、各ブロック開始行のインデント位置で区切った帯として重ねて表示します。入れ子が長方形の入れ子として見えます。
- **パーサー**: 軽量なトークンスキャナ(AST なし・tree-sitter なし・依存ゼロ)。コメント、文字列、プリプロセッサ行、raw 文字列、C# verbatim 文字列を読み飛ばし、波括弧のない単文の `if` / `for` / `while` にも対応します。

## 2 段構成

1. **単体 HTML ビューアー** - `viewer/index.html` と `viewer/parser.js`
2. **VS Code 拡張** - `vscode-extension/`。同じスキャナを再利用し `TextEditorDecorationType` で描画します。手元では約 2 万行のファイルの帯計算が約 50 ms でした。

`viewer/parser.js` と `vscode-extension/parser.js` は同一内容のコピーです(拡張を単体で完結させるため両方置いています)。片方を編集したらもう片方も更新してください。

## ビューアーの使い方

`viewer/index.html` をブラウザで直接開きます(サーバー・ビルド不要)。「ファイルを開く」ボタン、ファイルのドラッグ&ドロップ、または内蔵の C++ / C# サンプルボタンでコードを表示できます。`samples/sample.cpp` でお試しください。

## VS Code 拡張のビルドとインストール

```
cd vscode-extension
npx @vscode/vsce package
code --install-extension visual-color-code-0.1.0.vsix
```

開発時は `vscode-extension/` を VS Code で開いて F5 を押します。

## テスト

```
node tests/test-parser.js
```

## ライセンス

MIT - [LICENSE](LICENSE) を参照。
