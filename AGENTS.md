# html-slides

単一ファイルで動く HTML スライドのテンプレートと、それを使うエージェントスキル。

## 構成

- `SKILL.md`: エージェントスキル本体。テンプレートをコピーしてデッキを作る手順と、記法・テーマ・制約を書いている。
- `references/`: スライドのテンプレート (`index.html` / `style.css` / `main.js` / `highlight.js` / `themes/`)。そのままビルドできるサンプルデッキを兼ねる。
- `scripts/build.py`: `index.html` が参照する CSS / JS / `url()` のフォント・画像を埋め込み、単一の HTML にする。標準ライブラリのみ。
- `dist/`: ビルド出力 (git 管理外)。

## ビルド

`python3 scripts/build.py` で `references/` を `dist/slides.html` に単一ファイル化する。

別のディレクトリをビルドするには `python3 scripts/build.py <dir> -o <出力先>`。出力先の既定はカレントディレクトリの `dist/slides.html`。

## 編集時の注意

- 見た目は `references/style.css` の `:root` の CSS 変数と、`references/themes/*.css` (`:root[data-theme="名前"]` で上書き) で変える。`data-theme` を付けない状態が「テーマなし」の既定で、この見た目は変えない。
- `build.py` が埋め込むのは、`<link rel="stylesheet" href="….css">`、`<script src="….js">`、CSS 内の `url(相対パス)`、`<img src="画像">`。`srcset` や `<video>` などは対象外。
- `references/` や `scripts/` のパス・仕様を変えたら、`SKILL.md` の手順と記述も合わせて直す。
- Mac の Safari はサポート外 (後読みの正規表現・`color-mix` を使っている)。Safari 向けの回避策を足さない。
- CSS の「出る前は `animation: none` で止める」規則 (`.fragment:not(.visible) …`) は、同じ詳細度の `.slide.active …` と記述順だけで勝っている。順番を入れ替えない。
