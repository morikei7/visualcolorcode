# Visual Color Code (VS Code 拡張)

C / C++ / C# の制御構造を背景色で可視化する拡張機能のプロトタイプです。

- ループ (`for` / `foreach` / `while` / `do`) = 緑(安全)
- 条件分岐 (`if` / `else`) = 琥珀、`switch` = オレンジ(注意)
- 例外処理 (`try` / `catch` / `finally`) = 赤(危険)
- ネストが 1 段深くなるごとに色が濃くなります(6 段で飽和)
- ブロックの色は開始行のインデント位置から閉じブレースまで帯状に続くため、
  入れ子の長方形として構造が見えます
- オーバービュールーラー(スクロールバー部分)にも色が反映されます

## 使い方

- `.c` / `.cpp` / `.h` / `.cs` などのファイルを開くと自動で色が付きます
- コマンドパレット (Ctrl+Shift+P) → 「Visual Color Code: 色分けの切り替え」でオン/オフ

## 開発

このフォルダを VS Code で開いて F5 を押すと、拡張機能開発ホストで起動します。

パッケージ化:

```
npx --yes @vscode/vsce package
code --install-extension visual-color-code-0.1.0.vsix
```
