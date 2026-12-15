---
name: html-slides
description: 単一の HTML ファイルで動くスライド (プレゼン資料・発表デッキ) を作る。キー/スワイプ操作、切り替え演出、レイアウト (中央寄せ・段組み・カード・図形と矢印・As-is/To-be 比較・数字・引用・シンタックスハイライト付きコード)、ページ内アニメーション (数字のロール・矢印・強調マーカーなど)、テーマとフォントの差し替えに対応し、CSS・JS・フォントを埋め込んだ 1 ファイルを出力する。「スライドを作って」「プレゼン資料を HTML で」「発表用のデッキ」「slide deck / presentation を作りたい」など、HTML スライドの作成・編集の依頼で使う。
---

# html-slides

1280×720 固定のステージを画面サイズに合わせて拡縮する、依存ライブラリなしのスライドテンプレート。
`scripts/build.py` が CSS / JS / フォント / 画像を埋め込み、**1 つの HTML ファイル**として出力する (オフラインでも、ファイルを渡すだけでも動く)。

以下、このスキルのディレクトリ (この `SKILL.md` のある場所) を `<skill-dir>` と書く。

## 手順

1. **作業ディレクトリにテンプレートをコピーする。** デッキはユーザーのプロジェクト内に置く。`<skill-dir>` 自体は編集しない。

   ```bash
   mkdir -p slides && cp -r <skill-dir>/references/. slides/
   ```

   `slides/` に `index.html` / `style.css` / `main.js` / `highlight.js` / `themes/` ができる。

2. **`slides/index.html` のスライドを書き換える。** `<main id="stage">` の中身はレイアウト・アニメーション・切り替え演出の**見本集**なので、全部消して、内容に合わせた `<section class="slide">` を並べる。見本は全部使うものではない。**内容に合うものだけ選んで**使う (選び方は「スライドの書き方」)。`<title>` も直す。
3. **テーマとフォントを決める。** 同梱の `midnight` / `paper` から内容に合うものを選ぶ (指定がなければ `midnight` かテーマなしのままでよい)。「テーマとフォント」を参照。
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

- 見出しは表紙が `h1`、それ以外は `h2`。本文は `p` / `li`。見出しはスライドの上端に固定される (`center` のスライドを除く)。
- `.fragment` を付けた要素は、キーを押すたびに順に表示される。最後まで出ると次のスライドへ進む。
- 操作 (発表者に伝えるとき用): Space / Enter / → / ↓ で次、Backspace / ← / ↑ で前、Home / End で最初と最後、スワイプとタップ、右下のボタンでフルスクリーン。発表用リモコン (PageDown / PageUp) も使える。
- URL の末尾に `#5` を付けると 5 枚目を直接開く。表示中の番号は URL に残るので、再読み込みしても同じスライドに戻る。特定のスライドだけ確認したいときに使う。
- ステージは 1280×720 固定で、はみ出した分は**切り取られる**。1 枚に詰め込みすぎない。`--text-size` などで調整するか、スライドを分ける。
- **見本は選んで使う。** レイアウト・アニメーション・切り替え演出は、内容が必要とするものだけを使う。迷ったら、見出し + 箇条書き (または `.fragment` だけ) の素のスライドでよい。演出はデッキ全体で 1〜2 種類に絞ったほうが締まる。

### レイアウト

付けなければ「見出しが上端、その下に縦積み」。使うときだけ、次の表のとおりに書く (見本は `references/index.html` のサンプル)。

| 用途 | 書き方 |
| --- | --- |
| 表紙・章扉・終わり | `<section class="slide center">`: 縦横中央寄せ |
| 2 つを並べる (文章と図、比較) | 見出しの下に `<div class="cols">子 2 つ</div>`。比率は `style="--cols: 2fr 1fr"` (既定は `1fr 1fr`) |
| 並列の 3 点 (特徴、手順) | `<div class="grid"><div class="card"><h3>題</h3><p>説明</p></div>…</div>`。列数は `style="--n: 2"` (既定は 3) |
| 図形を矢印で繋ぐ (構成図、処理の流れ) | `<div class="flow"><div class="node">A</div><div class="arrow"><span>ラベル</span></div><div class="node accent">B</div></div>`。`node` と `arrow` を交互に並べる。`node accent` は強調したい図形。ラベルは省略可 |
| As-is / To-be の比較 (改善前後) | `<div class="compare"><div class="as-is"><h3>As-is</h3><ul>…</ul></div><div class="arrow"></div><div class="to-be"><h3>To-be</h3><ul>…</ul></div></div>`。3 つの子 (`as-is` / `arrow` / `to-be`) を必ずこの順に置く |
| 数字を 1 つ見せる | `<div class="stat"><strong data-roll>98%</strong><span>説明</span></div>`。`center` のスライドに置く。`data-roll` は数字の桁が転がって止まる演出 (後述) |
| 引用 | `<blockquote>本文<cite>出典</cite></blockquote>`。`center` のスライドに置く |
| コード | `<pre><code data-lang="python">…</code></pre>`。`data-lang` を付けるとシンタックスハイライトがかかる (言語は下記)。`<` `&` は `&lt;` `&amp;` にする。インデントは揃えなくてよい (共通の字下げは取られる) |

- **画像**: ファイルを `slides/` に置き、`<img src="images/a.png" alt="説明">` と書く (png / jpg / gif / webp / avif / svg)。ビルドで埋め込まれる。幅は段やスライドに収まるが、高さは自動では収まらない。縦長の画像は `style="height: 480px"` のように高さを指定する (幅は自動で決まる)。
- `cols` / `grid` / `flow` / `compare` はラッパーなので、見出し (`h2`) はその外に書く。段数・列数・図形の数を増やしすぎると文字が窮屈になる (`cols` と `grid` は 2〜3、`flow` は 4 つまで)。
- 矢印は横向きのみ。`flow` は 1 行に収める (複数行にしたいときは `flow` を縦に重ねる)。
- **コードの言語**: `js` (`ts` / `jsx` / `tsx` も可) / `py` / `go` / `rust` / `sh` (`bash` も可) / `json` / `css` / `html`。ほかの言語は `data-lang` を付けない (色なしのまま)。ハイライトは正規表現による簡易版で、厳密な構文解析ではない。
- 色とフォントは変数 (`--accent` / `--code-bg` / `--font-heading` など) から取るので、テーマを替えれば一緒に変わる。

### コンテンツのアニメーション

- `.fragment` に `data-fx` を付けると出方が変わる。`left` (左から) / `right` (右から) / `zoom` (拡大しながら) / `blur` (ぼかしが解ける) / `pulse` (出た瞬間に一瞬だけ拡大して戻る。ポイントの強調に) / `wipe` (左から拭き取るように現れる。図形・カード・コードなどのブロック向け)。未指定は下から少し浮かぶ。
  - `pulse` は 1.25 倍まで寄る。幅いっぱいの大きなブロックに付けるとはみ出すので、文字や小さな図形に使う。
  - `pulse` を `<mark>` や `<span>` のような文字に付けると、その要素だけ `inline-block` になる。数文字の強調に使い、折り返す長い文には付けない。
  - `data-fx` のアニメーションは、スライドに入り直したときにもう一度再生される (戻ると全 `fragment` が表示済みになるため)。
- 例: `cols` の左の段に `data-fx="left"`、右の段に `data-fx="right"` を付けた `.fragment`。
- `data-roll` (`.stat` の `strong` に付ける): 数字の桁が下から転がって上がり、目的の数字で止まる (カウントアップ)。`<strong data-roll>98%</strong>`。`%` `,` `.` や単位はそのまま残り、数字 (半角) だけが回る。スライドに入るたびに再生され、`.fragment` と併用すれば出た直後に再生される (桁ごとに少しずつ遅れて止まる)。
  - **中身は数字と記号だけのプレーンテキスト**にする。`<small>` などの子要素を入れると、分解するときに消える。
  - **文中の数字には使わない。** 桁の窓が行の高さと合わず、周りの文字より少し上にずれる。大きな数字を単独で見せるとき (`.stat`) だけに使う。
  - 桁の途中では折り返さない。大きなフォントで長い数字を置くときは、`1280px` の幅に収まる大きさにする (はみ出した分は切り取られる)。
- `.arrow` (`flow` / `compare` の中): スライドに入ると左から伸びて先端が付く。`flow` の中では 1 本ずつ順に伸びる。`.arrow.dash` にすると点線が矢印の向きに流れ続ける (データやメッセージが流れ続けるイメージ)。`.arrow` 自身、またはそれを含む `.flow` / `.compare` に `.fragment` を付けると、キーを押して出たときに (順に) 伸びる。
- **動きを減らす設定** (`prefers-reduced-motion`) のときは、ロール・矢印・マーカーのアニメーションと、`data-fx` の動き (移動・拡大・ぼかし・拭き取り・`pulse`) が止まり、要素はフェードだけで出る。切り替え演出 (`push` / `zoom` / `cube` / `flip` / `morph`) は止まらない。
- `<mark>` (ポイントの強調): 文字が太くなり、下にマーカーが左から引かれる。どのスライドでも使え、`compare` の `as-is` の中では `--accent-2` の色になる。1 スライドに 1〜2 か所まで。多いと強調にならない。
- `.fragment` は 1 要素 1 ステップ。複数の要素を同じキー操作で同時に出す仕組みは無い (1 つのラッパーに `.fragment` を付ければ、その中身は一緒に出る)。

### 切り替え演出

`data-transition` で指定する。`fade` / `push` / `cut` / `morph` / `zoom` / `cube` / `flip`。未指定は `fade`。

- `<main id="stage" data-transition="push">`: デッキ全体の既定。
- `<section class="slide" data-transition="cube">`: そのスライドに**入る**ときの演出 (既定より優先)。戻るときは、離れるスライドの演出が逆向きに再生される。
- `morph` は、前後のスライドで `data-morph="名前"` が同じ要素どうしを滑らかに繋ぐ。`.fragment` との併用は不可。非対応ブラウザではフェードになる。
- 全体の既定を 1 つ決め、見せ場のスライドにだけ個別に指定するくらいがよい。

## テーマとフォント

見た目は `style.css` の `:root` にある CSS 変数で決まる。**`style.css` を直接いじらず、テーマで上書きする。**

| 変数 | 内容 |
| --- | --- |
| `--bg` / `--slide-bg` / `--fg` | 画面の余白色 / スライドの背景 / 文字色 |
| `--heading-fg` / `--accent` / `--accent-2` / `--code-bg` | 見出し色 / アクセント 2 色 / `code` の背景 |
| `--font-body` / `--font-heading` / `--font-mono` | 本文 / 見出し / 等幅のフォント |
| `--heading-weight` / `--h1-size` / `--h2-size` / `--text-size` / `--text-lh` | 見出しの太さ / 各サイズ / 行間 |
| `--tok-keyword` / `--tok-string` / `--tok-number` / `--tok-func` / `--tok-type` / `--tok-comment` | コードのシンタックスハイライトの色 (`--code-bg` の上で読める色にする) |
| `--slide-padding` / `--stage-w` / `--stage-h` | スライドの余白 / ステージの寸法 |
| `--t-ms` / `--t-ease` / `--ui-opacity` | 切り替えの長さと緩急 / ページ番号とボタンの不透明度 |

- **テーマの適用**: `<html data-theme="名前">` と、`style.css` の後ろでの `themes/名前.css` の `<link rel="stylesheet">` を揃える。この 2 つを外すと「テーマなし」(白背景) になる。
- **同梱**:
  - `midnight`: ダーク背景、明朝系の見出し。
  - `paper`: オフホワイトの紙に、太いゴシックの見出しと朱色 1 色。読み物・勉強会・図解向けで、強調は朱色 (`--accent`) に絞る。`compare` の `as-is` は文字を薄くし、その中の `mark` は暖かいグレー (`--accent-2`) のマーカーにする。見出しの下に太い罫線が付く (`--heading-weight` は 900。Black を持つフォントが無い環境では Bold になる)。
  - 切り替えるには、`index.html` の `<html data-theme="…">` と、`style.css` の後ろの `<link href="themes/….css">` の両方を差し替える。
- **新しいテーマ**: `themes/midnight.css` をコピーし、セレクタを `:root[data-theme="名前"]` にして、変えたい変数だけ書く。書かなかった変数は既定のまま。
- **Web フォント**: フォントファイル (woff2 推奨) を `themes/fonts/` に置いて、テーマの CSS に `@font-face { src: url("fonts/X.woff2") format("woff2"); }` を書き、`--font-heading` などで使う。`build.py` が `url()` の相対パスを `data:` URI にして埋め込む。日本語フォントは大きい (MB 級) ので、サブセット化したものを使う。
- 外部の `<link>` (Google Fonts など) はそのまま残るが、オフラインでは効かない。単一ファイルで完結させたいなら、フォントを同梱する。
- ユーザーが「このフォントで」「ブランドカラーで」と指定したら、テーマを 1 つ作ってそこに書く。フォントファイルが手元になければ、ライセンスの確認も含めて、ユーザーに用意してもらう。

## 制約・落とし穴

- `build.py` が埋め込むのは、`<link rel="stylesheet" href="….css">`、`<script src="….js">`、CSS 内の `url(相対パス)`、`<img src="画像">` だけ。属性は二重引用符で書く。
- `srcset`、`<picture>` の `<source>`、`<video>` / `<audio>`、HTML の `style` 属性に書いた `url()` は**埋め込まれない**。ビルド後に参照が切れる。画像は `<img src>` か、CSS ファイルの `background-image: url(相対パス)` で指定する。
- `http(s)://` などの外部 URL はそのまま残る。参照先のファイルが存在しないとビルドはエラーで止まる。
- **対象ブラウザ**: Mac の Safari はサポート外 (後読みの正規表現や `color-mix` を使うため、古い Safari では `highlight.js` や一部の見た目が動かない)。Safari 向けの回避策を足さない。
- `style.css` の「レイアウト」節 (使わないものだけ) と、末尾の「サンプルデッキ用」(`code`、`.box`) は、使わなければ削除してよい。
- `main.js` が `.slide` / `.fragment` / `#stage` / `#page` / `#fullscreen` の ID・クラスと、`data-roll` / `.flow` / `.arrow` に依存している。これらの名前は変えない。
- `highlight.js` はコードのハイライト専用で、ほかから独立している。コードのスライドを使わないなら、`index.html` の `<script src="highlight.js">` と `highlight.js` を消してよい。
