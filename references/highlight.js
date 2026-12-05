// シンタックスハイライト: <pre><code data-lang="python"> の中身を、トークンごとに <span class="tok-…"> で包む。
// 外部ライブラリなしの簡易版 (正規表現で、コメント → 文字列 → 数値 → キーワード … の順に拾う)。
// 色はテーマ変数 --tok-* (style.css / themes/*.css)。data-lang の無い <code> は触らない。
// コードのスライドを使わないなら、このファイルと index.html の <script src="highlight.js"> を消してよい。
(() => {
  // 規則は [クラス名, 正規表現の文字列] の並び。先に書いたものが優先される
  // (コメントと文字列を先に取るので、その中身をキーワードとして拾わない)。キャプチャグループは使わない。
  const words = (list) => `(?<!\\.)\\b(?:${list.split(' ').join('|')})\\b`; // 直前が . のもの (a.type など) は取らない
  const NUM = /\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?)\b/.source;
  const TYPE = /\b[A-Z]\w*\b/.source;
  const FUNC = /[A-Za-z_$][\w$]*(?=\s*\()/.source;
  const DQ = /"(?:\\.|[^"\\\n])*"/.source;
  const SQ = /'(?:\\.|[^'\\\n])*'/.source;
  const BT = /`(?:\\.|[^`\\])*`/.source;
  const SLASH_COMMENT = /\/\/.*|\/\*[\s\S]*?\*\//.source;

  const clike = (keywords, strings, func = FUNC) => [
    ['c', SLASH_COMMENT],
    ['s', strings],
    ['n', NUM],
    ['k', words(keywords)],
    ['f', func], // 呼び出し (大文字始まりでも関数の色: fmt.Println(…) など)
    ['t', TYPE],
  ];

  const LANGS = {
    js: clike(
      'const let var function return if else for while do switch case break continue new class extends super ' +
      'import export from default async await yield try catch finally throw typeof instanceof delete in of this ' +
      'null undefined true false interface type enum implements public private protected readonly static as',
      [DQ, SQ, BT].join('|'),
    ),
    go: clike(
      'package import func return if else for range switch case default break continue go defer select chan map ' +
      'struct interface type var const nil true false fallthrough goto',
      [DQ, SQ, BT].join('|'),
    ),
    rust: clike(
      'fn let mut const static struct enum impl trait pub use mod crate self super match if else for while loop in ' +
      'return break continue as ref move async await where unsafe dyn Self true false',
      DQ,
      /[A-Za-z_]\w*!?(?=\s*\()/.source, // println!( などのマクロも関数として拾う
    ),
    py: [
      ['c', /#.*/.source],
      ['s', /[rbfuRBFU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/.source],
      ['n', NUM],
      ['k', words(
        'def class return if elif else for while in not and or is import from as with try except finally raise pass ' +
        'break continue lambda yield None True False async await global nonlocal del assert',
      )],
      ['f', FUNC],
      ['t', `${words('str int float bool list dict tuple set bytes object')}|${TYPE}`],
    ],
    sh: [
      ['c', /(?<=^|\s)#.*/.source],
      ['s', `${DQ}|${/'[^'\n]*'/.source}`],
      ['t', /\$\{[^}\n]*\}|\$[A-Za-z_]\w*|\$[0-9#?@*!$-]/.source], // 変数
      ['n', /(?<=\s)--?[A-Za-z][\w-]*/.source], // オプション (-f / --flag)
      ['k', words('if then else elif fi for in do done while until case esac function return exit local export source unset set')],
      ['f', /(?<=^\s*(?:\$ )?|[|;&]\s*)[A-Za-z_.\/][\w.\/-]*/.source], // 行頭・パイプ・&&・; の後のコマンド名
    ],
    json: [
      ['f', /"(?:\\.|[^"\\\n])*"(?=\s*:)/.source], // キー
      ['s', DQ],
      ['n', /-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/.source],
      ['k', words('true false null')],
    ],
    css: [
      ['c', /\/\*[\s\S]*?\*\//.source],
      ['s', `${DQ}|${SQ}`],
      ['k', /@[\w-]+/.source], // @media など
      ['n', /#[0-9a-fA-F]{3,8}\b|(?<![\w-])-?\d*\.?\d+(?:%|[a-z]+)?/.source],
      ['f', /(?<![\w-])[\w-]+(?=\s*:)/.source], // プロパティ名
    ],
    html: [
      ['c', /<!--[\s\S]*?-->/.source],
      ['k', /<\/?[A-Za-z][\w:-]*|\/?>/.source], // タグ
      ['s', /(?<==\s*)(?:"[^"]*"|'[^']*')/.source], // 属性値
      ['f', /[A-Za-z_:@][\w:.-]*(?=\s*=)/.source], // 属性名
    ],
  };
  const ALIAS = {
    javascript: 'js', jsx: 'js', ts: 'js', tsx: 'js', typescript: 'js',
    golang: 'go', rs: 'rust', python: 'py',
    bash: 'sh', shell: 'sh', zsh: 'sh',
    htm: 'html', xml: 'html', svg: 'html',
  };

  const compiled = {};
  const compile = (name) => {
    compiled[name] ||= {
      re: new RegExp(LANGS[name].map(([, source]) => `(${source})`).join('|'), 'gm'),
      classes: LANGS[name].map(([cls]) => cls),
    };
    return compiled[name];
  };

  // 先頭の空行・末尾の空白と、全行に共通するインデントを取る (HTML の中でインデントして書いても揃うように)
  const dedent = (text) => {
    const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
    const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^[ \t]*/)[0].length));
    return Number.isFinite(indent) ? lines.map((l) => l.slice(indent)).join('\n') : lines.join('\n');
  };

  function paint(code, { re, classes }) {
    const out = document.createDocumentFragment();
    let last = 0;
    let m;
    re.lastIndex = 0;
    while ((m = re.exec(code))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      if (m.index > last) out.append(code.slice(last, m.index));
      const span = document.createElement('span');
      span.className = `tok-${classes[m.findIndex((g, i) => i > 0 && g !== undefined) - 1]}`;
      span.textContent = m[0];
      out.append(span);
      last = re.lastIndex;
    }
    out.append(code.slice(last));
    return out;
  }

  document.querySelectorAll('code[data-lang]').forEach((el) => {
    const lang = el.dataset.lang.toLowerCase();
    const name = ALIAS[lang] || lang;
    if (!LANGS[name]) {
      console.warn(`Unknown language "${lang}" (use: ${[...Object.keys(LANGS), ...Object.keys(ALIAS)].join(', ')})`);
      return;
    }
    el.replaceChildren(paint(dedent(el.textContent), compile(name)));
  });
})();
