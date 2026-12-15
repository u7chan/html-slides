(() => {
  const stage = document.getElementById('stage');
  const slides = [...stage.querySelectorAll('.slide')];
  const page = document.getElementById('page');
  const fsButton = document.getElementById('fullscreen');

  let cur = 0;  // 現在のスライド (0 始まり)
  let step = 0; // 現在のスライドで表示済みのフラグメント数

  const fragmentsOf = (i) => [...slides[i].querySelectorAll('.fragment')];

  // --- スライド切り替え演出 ---
  // 指定: #stage の data-transition = デッキ全体の既定 / .slide の data-transition = そのスライドに「入る」ときの演出
  // 戻るときは、離れるスライドの演出を逆向きに再生する。未指定は DEFAULT_TRANSITION。
  const TRANSITIONS = new Set(['fade', 'push', 'cut', 'morph', 'zoom', 'cube', 'flip']);
  const DEFAULT_TRANSITION = 'fade';

  let transitionTimer = null;
  let activeVT = null; // 実行中の View Transition (morph)
  let namedEls = [];   // view-transition-name を付けた要素 (終了時に外す)

  const transitionMs = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--t-ms')) || 500;

  function transitionFor(from, to, dir) {
    const name = (dir > 0 ? to : from).dataset.transition || stage.dataset.transition || DEFAULT_TRANSITION;
    if (TRANSITIONS.has(name)) return name;
    console.warn(`Unknown transition "${name}" (use: ${[...TRANSITIONS].join(', ')})`);
    return DEFAULT_TRANSITION;
  }

  // 実行中の演出を即座に完了状態にする
  function finishTransition() {
    clearTimeout(transitionTimer);
    if (activeVT) {
      activeVT.skipTransition();
      activeVT = null;
    }
    namedEls.forEach((el) => { el.style.viewTransitionName = ''; });
    namedEls = [];
    slides.forEach((s) => s.classList.remove('entering', 'leaving'));
    delete stage.dataset.anim;
  }

  // 現在の状態 (cur / step) を DOM に反映
  function apply() {
    slides.forEach((s, i) => s.classList.toggle('active', i === cur));
    fragmentsOf(cur).forEach((f, i) => f.classList.toggle('visible', i < step));
    page.textContent = `${cur + 1} / ${slides.length}`;
    // URL の #番号 に現在のスライドを残す (再読み込みしても同じスライドに戻る。履歴は増やさない)
    try { history.replaceState(null, '', `#${cur + 1}`); } catch { /* 埋め込み表示などで使えない場合は何もしない */ }
  }

  // morph: data-morph が同じ値の要素どうしを View Transitions API で滑らかに繋ぐ
  function morph(from, to) {
    const index = (slide) => {
      const map = new Map();
      slide.querySelectorAll('[data-morph]').forEach((el) => {
        if (!map.has(el.dataset.morph)) map.set(el.dataset.morph, el);
      });
      return map;
    };
    const a = index(from);
    const b = index(to);
    const name = (el, id) => {
      el.style.viewTransitionName = `morph-${id}`;
      namedEls.push(el);
    };
    a.forEach((el, id) => { if (b.has(id)) name(el, id); });

    const vt = document.startViewTransition(() => {
      apply();
      b.forEach((el, id) => { if (a.has(id)) name(el, id); });
    });
    activeVT = vt;
    vt.ready.catch(() => {}); // スキップされた場合のエラーは無視
    vt.finished.catch(() => {}).then(() => {
      if (activeVT !== vt) return;
      activeVT = null;
      namedEls.forEach((el) => { el.style.viewTransitionName = ''; });
      namedEls = [];
    });
  }

  function transitionTo(from, to, dir) {
    finishTransition();
    let name = transitionFor(from, to, dir);
    if (name === 'cut') return apply();
    if (name === 'morph') {
      if (document.startViewTransition) return morph(from, to);
      name = DEFAULT_TRANSITION; // 非対応ブラウザではフェード
    }
    // 旧スライドを .leaving、新スライドを .entering にして、CSS アニメーションで切り替える
    stage.dataset.anim = name;
    stage.style.setProperty('--d', dir); // 進む: 1 / 戻る: -1 (アニメーションの向き)
    from.classList.add('leaving');
    to.classList.add('entering');
    apply();
    transitionTimer = setTimeout(finishTransition, transitionMs() + 50);
  }

  function go(index, nextStep) {
    const from = slides[cur];
    const dir = index > cur ? 1 : -1;
    cur = index;
    step = nextStep;
    if (slides[index] === from) return apply();
    transitionTo(from, slides[index], dir);
  }

  // 次のアニメーション、なければ次のスライドへ
  function next() {
    if (step < fragmentsOf(cur).length) {
      go(cur, step + 1);
    } else if (cur < slides.length - 1) {
      go(cur + 1, 0);
    }
  }

  // 前のスライドへ (戻った先は表示完了状態)
  function prev() {
    if (cur > 0) go(cur - 1, fragmentsOf(cur - 1).length);
  }

  // URL の #番号 (1 始まり) が指すスライド (0 始まり)。範囲外や番号でなければ null
  function slideFromHash() {
    const m = /^#(\d+)$/.exec(location.hash);
    const i = m ? Number(m[1]) - 1 : -1;
    return i >= 0 && i < slides.length ? i : null;
  }
  window.addEventListener('hashchange', () => {
    const i = slideFromHash();
    if (i !== null && i !== cur) go(i, 0);
  });

  // --- 数字のロール (data-roll) ---
  // data-roll の要素の数字を 1 桁ずつ、0〜9 を 2 周分縦に並べた「窓」に差し替える (見た目と動きは CSS)。
  // 止まる位置は 2 周目の d 番目 (--to = 10 + d): どの桁も最低 1 周は回る。数字以外 (% , . 単位) はそのまま残す。
  document.querySelectorAll('[data-roll]').forEach((el) => {
    const text = el.textContent.trim();
    el.setAttribute('role', 'img'); // 分解した桁は読み上げ対象から外し、元の文字列を読ませる
    el.setAttribute('aria-label', text);
    el.textContent = '';
    let col = 0; // 左から何桁目の数字か (止まる順番をずらすのに使う)
    for (const ch of text) {
      const cell = document.createElement('span');
      cell.setAttribute('aria-hidden', 'true');
      if (/[0-9]/.test(ch)) {
        cell.className = 'roll';
        cell.style.setProperty('--to', 10 + Number(ch));
        cell.style.setProperty('--i', col++);
        const strip = document.createElement('span');
        strip.className = 'roll-strip';
        for (let n = 0; n < 20; n++) {
          const d = document.createElement('span');
          d.textContent = n % 10;
          strip.append(d);
        }
        cell.append(strip);
      } else {
        cell.className = 'roll-fixed';
        cell.textContent = ch;
      }
      el.append(cell);
    }
  });

  // --- 矢印の順番 (.flow) ---
  // .flow の中の .arrow に、何本目かを --i として付ける (CSS が 1 本ずつ時間をずらして伸ばすのに使う)
  document.querySelectorAll('.flow').forEach((flow) => {
    flow.querySelectorAll('.arrow').forEach((arrow, i) => arrow.style.setProperty('--i', i));
  });

  // --- キー操作 ---
  // PageDown / PageUp は、発表用リモコン (クリッカー) が送るキー
  const NEXT_KEYS = new Set([' ', 'Enter', 'ArrowRight', 'ArrowDown', 'PageDown']);
  const PREV_KEYS = new Set(['Backspace', 'ArrowLeft', 'ArrowUp', 'PageUp']);

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // ブラウザのショートカットは邪魔しない
    if (NEXT_KEYS.has(e.key)) {
      e.preventDefault();
      next();
    } else if (PREV_KEYS.has(e.key)) {
      e.preventDefault();
      prev();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      go(e.key === 'Home' ? 0 : slides.length - 1, 0);
    }
  });

  // --- タッチ操作 ---
  // スワイプ: 左へ→次 / 右へ→前。タップ: 画面左 1/3 →前、それ以外→次
  const SWIPE_MIN = 40; // px。これ未満の移動はタップ扱い
  let touchStart = null;

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    // 2 本目の指 (ピンチ等) や、ボタン上の操作はページ送りに使わない
    touchStart = e.isPrimary && !e.target.closest('button')
      ? { x: e.clientX, y: e.clientY }
      : null;
  });
  document.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch' || !touchStart) return;
    const dx = e.clientX - touchStart.x;
    const dy = e.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prev();
    } else if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) {
      if (e.clientX < window.innerWidth / 3) prev(); else next();
    }
  });
  document.addEventListener('pointercancel', () => { touchStart = null; });

  // --- フルスクリーン (解除は ESC: ブラウザ標準) ---
  fsButton.addEventListener('click', () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
    fsButton.blur(); // フォーカスが残ると Space/Enter でボタンが再実行されるため
  });
  document.addEventListener('fullscreenchange', () => {
    fsButton.classList.toggle('is-full', !!document.fullscreenElement);
  });

  // --- レスポンシブ: ステージを画面にフィットさせる ---
  function fit() {
    const style = getComputedStyle(document.documentElement);
    const w = parseFloat(style.getPropertyValue('--stage-w'));
    const h = parseFloat(style.getPropertyValue('--stage-h'));
    const scale = Math.min(window.innerWidth / w, window.innerHeight / h);
    stage.style.setProperty('--scale', scale);
  }
  window.addEventListener('resize', fit);

  fit();
  cur = slideFromHash() ?? 0;
  apply();
})();
