---
name: html-slides
description: 単一の HTML ファイルで動くスライド (プレゼン資料・発表デッキ) を作る。キー/スワイプ操作、切り替え演出、ページ内アニメーション、テーマとフォントの差し替えに対応し、CSS・JS・フォントを埋め込んだ 1 ファイルを出力する。「スライドを作って」「プレゼン資料を HTML で」「発表用のデッキ」「slide deck / presentation を作りたい」など、HTML スライドの作成・編集の依頼で使う。
---

# html-slides

1280×720 固定のステージを画面サイズに合わせて拡縮する、依存ライブラリなしのスライドテンプレート。
`scripts/build.py` が CSS / JS / フォントを埋め込み、**1 つの HTML ファイル**として出力する (オフラインでも、ファイルを渡すだけでも動く)。

以下、このスキルのディレクトリ (この `SKILL.md` のある場所) を `<skill-dir>` と書く。

## 手順

1. **作業ディレクトリにテンプレートをコピーする。** デッキはユーザーのプロジェクト内に置く。`<skill-dir>` 自体は編集しない。

   ```bash
   mkdir -p slides && cp -r <skill-dir>/references/. slides/
   ```

   `slides/` に `index.html` / `style.css` / `main.js` / `themes/` ができる。

2. **`slides/index.html` のスライドを書き換える。** `<main id="stage">` の中身はサンプル (演出のデモ) なので消して、内容に合わせた `<section class="slide">` を並べる。書き方は下の「スライドの書き方」を参照。`<title>` も直す。
3. **テーマとフォントを決める。** 指定がなければ同梱の `midnight` かテーマなしのままでよい。「テーマとフォント」を参照。
4. **ビルドする。**

   ```bash
   python3 <skill-dir>/scripts/build.py slides -o dist/talk.html
   ```

   `-o` を省略すると `./dist/slides.html`。標準ライブラリだけで動く (Python 3.10+)。
5. **ブラウザで開いて確認する。** ページ送り、フラグメント、はみ出し (後述) を見る。ブラウザ操作ツールが `file:` を許可しない場合は、出力先で `python3 -m http.server` を起動して `http://127.0.0.1:<port>/` 経由で開く。

`references/` のテンプレートは、そのままビルドしても動くサンプルデッキになっている (`python3 <skill-dir>/scripts/build.py`)。記法の見本として読んでよい。

## スライドの書き方

```html
<section class="slide">
  <h2>見出し</h2>
  <p>本文</p>
  <ul>
    <li class="fragment">押すたびに 1 つずつ出る</li>
    <li class="fragment">2 つ目</li>
  </ul>
</section>
```

- 見出しは表紙が `h1`、それ以外は `h2`。本文は `p` / `li`。見出しはスライドの上端に固定される。
- `.fragment` を付けた要素は、キーを押すたびに順に表示される。最後まで出ると次のスライドへ進む。
- **切り替え演出**は `data-transition` で指定する。`fade` / `push` / `cut` / `morph` / `zoom` / `cube` / `flip`。未指定は `fade`。
  - `<main id="stage" data-transition="push">`: デッキ全体の既定。
  - `<section class="slide" data-transition="cube">`: そのスライドに**入る**ときの演出 (既定より優先)。戻るときは、離れるスライドの演出が逆向きに再生される。
  - `morph` は、前後のスライドで `data-morph="名前"` が同じ要素どうしを滑らかに繋ぐ。`.fragment` との併用は不可。非対応ブラウザではフェードになる。
- 操作 (発表者に伝えるとき用): Space / Enter / → / ↓ で次、Backspace / ← / ↑ で前、スワイプとタップ、右下のボタンでフルスクリーン。
- ステージは 1280×720 固定で、はみ出した分は**切り取られる**。1 枚に詰め込みすぎない。`--text-size` などで調整するか、スライドを分ける。

## テーマとフォント

見た目は `style.css` の `:root` にある CSS 変数で決まる。**`style.css` を直接いじらず、テーマで上書きする。**

| 変数 | 内容 |
| --- | --- |
| `--bg` / `--slide-bg` / `--fg` | 画面の余白色 / スライドの背景 / 文字色 |
| `--heading-fg` / `--accent` / `--accent-2` / `--code-bg` | 見出し色 / アクセント 2 色 / `code` の背景 |
| `--font-body` / `--font-heading` / `--font-mono` | 本文 / 見出し / 等幅のフォント |
| `--heading-weight` / `--h1-size` / `--h2-size` / `--text-size` / `--text-lh` | 見出しの太さ / 各サイズ / 行間 |
| `--slide-padding` / `--stage-w` / `--stage-h` | スライドの余白 / ステージの寸法 |
| `--t-ms` / `--t-ease` / `--ui-opacity` | 切り替えの長さと緩急 / ページ番号とボタンの不透明度 |

- **テーマの適用**: `<html data-theme="名前">` と、`style.css` の後ろでの `themes/名前.css` の `<link rel="stylesheet">` を揃える。この 2 つを外すと「テーマなし」(白背景) になる。
- **同梱**: `midnight` (ダーク背景、明朝系の見出し)。
- **新しいテーマ**: `themes/midnight.css` をコピーし、セレクタを `:root[data-theme="名前"]` にして、変えたい変数だけ書く。書かなかった変数は既定のまま。
- **Web フォント**: フォントファイル (woff2 推奨) を `themes/fonts/` に置いて、テーマの CSS に `@font-face { src: url("fonts/X.woff2") format("woff2"); }` を書き、`--font-heading` などで使う。`build.py` が `url()` の相対パスを `data:` URI にして埋め込む。日本語フォントは大きい (MB 級) ので、サブセット化したものを使う。
- 外部の `<link>` (Google Fonts など) はそのまま残るが、オフラインでは効かない。単一ファイルで完結させたいなら、フォントを同梱する。
- ユーザーが「このフォントで」「ブランドカラーで」と指定したら、テーマを 1 つ作ってそこに書く。フォントファイルが手元になければ、ライセンスの確認も含めて、ユーザーに用意してもらう。

## 制約・落とし穴

- `build.py` が埋め込むのは、`<link rel="stylesheet" href="….css">`、`<script src="….js">`、CSS 内の `url(相対パス)` だけ。属性は二重引用符で書く。
- **`<img src="a.png">` は埋め込まれない**。ビルド後に参照が切れる。画像は CSS の `background-image: url(相対パス)` で指定するか、`data:` URI を直接書く。
- `http(s)://` などの外部 URL はそのまま残る。参照先のファイルが存在しないとビルドはエラーで止まる。
- `style.css` 末尾の「サンプルデッキ用」(`code`、`.box`) は、使わなければ削除してよい。
- `main.js` が `.slide` / `.fragment` / `#stage` / `#page` / `#fullscreen` の ID・クラスに依存している。これらの名前は変えない。
