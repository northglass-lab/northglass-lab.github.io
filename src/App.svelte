<script>
  import { onMount, tick } from 'svelte';
  import QRCode from 'qrcode';
  import material from './gold-filigree.webp?inline';
  import { readPagesCard } from '@gold/pages-card';
  const pagesDemo = typeof __GOLD_PAGES_DEMO__ !== 'undefined' && __GOLD_PAGES_DEMO__;
  let card = null, error = '', qr = '', dragging = false;
  let capture = !pagesDemo && Boolean(window.__LUCK_CARD__);
  const preview = !pagesDemo && !capture && new URLSearchParams(location.search).get('preview') === '1';
  const mobile = !capture && (window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent));
  let mobileCard, mobileShine, mobileBounds, mobilePointer, mobilePosition, mobileFrame = 0;
  let scale = capture ? 1 : Math.max(.12, Math.min(.62, (window.innerWidth - 32) / 1000, (window.innerHeight - (preview ? 160 : 110)) / 1280));
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let entryPhase = capture ? 'ready' : 'loading';
  let entryDrop, entryTurn, entryEffects, entrySparks, entrySweep;
  let replayEntrance = () => {}, revealEntrance = () => {};
  const sparks = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * 45 + 22.5) * Math.PI / 180;
    const x = Math.cos(angle), y = Math.sin(angle);
    const edge = Math.min(480 / Math.abs(x), 625 / Math.abs(y));
    return { x: x * edge, y: y * edge, endX: x * (edge + 145), endY: y * (edge + 145) + 45, turn: i * 47 };
  });
  const demo = { name: '深海鲸会梦到兜帽人吗', date: new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10), score: 100, label: '天选', blessing: '愿那些尚未说出口的期待，都在今天得到温柔的回应。', seed: '8f31b2', serial: 'PREVIEW · 仅供预览' };
  // 八句固定祝福按语义断行；保留文案原文和链接协议。
  const blessingBreaks = {
    '愿那些尚未说出口的期待，都在今天得到温柔的回应。': '愿那些尚未说出口的期待，\n都在今天得到温柔的回应。',
    '愿你认真种下的心愿，在某个清晨悄悄开花。': '愿你认真种下的心愿，\n在某个清晨悄悄开花。',
    '愿你有所奔赴，也有闲暇，看一朵云慢慢经过。': '愿你有所奔赴，也有闲暇，\n看一朵云慢慢经过。',
    '愿重逢不必等太久，想说的话，都来得及说。': '愿重逢不必等太久，\n想说的话，都来得及说。',
    '愿你所珍惜的，恰好也在温柔地珍惜着你。': '愿你所珍惜的，\n恰好也在温柔地珍惜着你。',
    '愿你推开窗时，风里已有远方捎来的消息。': '愿你推开窗时，\n风里已有远方捎来的消息。',
    '愿故事翻过这一页，下一行，恰好写着你的欢喜。': '愿故事翻过这一页，\n下一行，恰好写着你的欢喜。',
    '愿你偶然想起今天，嘴角仍有一点藏不住的笑意。': '愿你偶然想起今天，\n嘴角仍有一点藏不住的笑意。'
  };
  let view = { x: 38, y: 32, rx: 0, ry: 0, light: .72 };
  let aim = null, returnAt = 0, returnTimer, motionPhase = 'rest', wakeMotion = () => {};
  $: seed = parseInt(String(card?.seed || '8f31b2').slice(0, 6), 16) || 1;
  $: nameUnits = [...String(card?.name || '')].reduce((n, c) => n + (/^[\x00-\x7f]$/.test(c) ? .6 : 1), 0);
  function pointer(event) {
    if (capture || entryPhase !== 'ready') return;
    if (mobile) {
      if (event.pointerId !== mobilePointer || !mobileBounds) return;
      const { box } = mobileBounds;
      mobilePosition = {
        x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
        y: Math.max(0, Math.min(1, (event.clientY - box.top) / box.height))
      };
      if (!mobileFrame) mobileFrame = requestAnimationFrame(paintMobileCard);
      return;
    }
    if (event.pointerType === 'touch' && !dragging) return;
    // 用不会旋转的外容器计算坐标，避免姿态变化反过来影响鼠标位置。
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, (event.clientX - box.left) / box.width * 100));
    const y = Math.max(0, Math.min(100, (event.clientY - box.top) / box.height * 100));
    aim = { x, y, rx: reduced ? 0 : (50 - y) * .16, ry: reduced ? 0 : (x - 50) * .19, light: .72 };
    clearTimeout(returnTimer); returnAt = 0; motionPhase = 'follow'; wakeMotion();
  }
  function paintMobileCard() {
    mobileFrame = 0;
    if (!dragging || !mobileCard || !mobileShine) return;
    const { x, y } = mobilePosition;
    const { width, height } = mobileBounds;
    if (!reduced) mobileCard.style.transform = `rotateX(${(0.5 - y) * 18 + .01}deg) rotateY(${(x - 0.5) * 22 + .01}deg)`;
    mobileShine.style.transform = `translate3d(${x * width}px, ${y * height}px, 0) translate(-50%, -50%)`;
    mobileShine.style.opacity = '1';
  }
  function down(event) {
    if (capture || entryPhase !== 'ready' || dragging) return;
    if (mobile) {
      const layer = mobileShine?.parentElement;
      if (!layer) return;
      mobileBounds = { box: event.currentTarget.getBoundingClientRect(), width: layer.offsetWidth, height: layer.offsetHeight };
      mobilePointer = event.pointerId;
    }
    dragging = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointer(event);
  }
  function release(event) {
    if (entryPhase !== 'ready') return;
    if (mobile) {
      if (event.pointerId === mobilePointer) reset();
      return;
    }
    dragging = false;
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType !== 'mouse' || event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) reset();
  }
  function reset() {
    dragging = false;
    if (mobile) {
      cancelAnimationFrame(mobileFrame);
      mobileFrame = 0;
      mobilePointer = mobileBounds = null;
      if (mobileCard) mobileCard.style.removeProperty('transform');
      if (mobileShine) mobileShine.style.opacity = '0';
      return;
    }
    if (!aim || returnAt) return;
    returnAt = performance.now() + 200; motionPhase = 'hold';
    returnTimer = setTimeout(() => { aim = null; returnAt = 0; motionPhase = 'return'; wakeMotion(); }, 200);
  }
  function resize() {
    if (capture) return;
    if (mobile) reset();
    scale = Math.max(.12, Math.min(.62, (window.innerWidth - 32) / 1000, (window.innerHeight - (preview ? 160 : 110)) / 1280));
  }
  onMount(() => {
    let alive = true, timer, frame = 0, previous = performance.now();
    let entryAnimations = [], entryRun = 0;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function finishEntrance() {
      entryRun++;
      entryPhase = 'ready';
      for (const animation of entryAnimations) animation.cancel();
      entryAnimations = [];
    }
    function prepareEntrance() {
      if (!alive || capture || !card || entryPhase === 'entering') return;
      reset();
      clearTimeout(returnTimer); returnAt = 0; aim = null;
      cancelAnimationFrame(frame); frame = 0;
      view = { x: 38, y: 32, rx: 0, ry: 0, light: .72 };
      motionPhase = 'rest';
      entryPhase = 'waiting';
    }
    async function enter() {
      if (!alive || capture || document.hidden || !card || entryPhase !== 'waiting') return;
      if (reduced || typeof entryDrop?.animate !== 'function') { finishEntrance(); return; }
      // 入场只变换外层，卡面追踪只变换内层；两者不同时运行。
      reset();
      clearTimeout(returnTimer); returnAt = 0; aim = null;
      cancelAnimationFrame(frame); frame = 0;
      view = { x: 38, y: 32, rx: 0, ry: 0, light: .72 };
      motionPhase = 'rest';
      entryPhase = 'entering';
      const run = ++entryRun;
      await tick();
      if (!alive || run !== entryRun) return;
      const play = (element, frames, timing) => {
        const animation = element.animate(frames, { fill: 'both', ...timing });
        entryAnimations.push(animation);
      };
      play(entryDrop, [
        { opacity: .74, transform: 'translate3d(0,-35px,0) scale(.66) rotate(-2deg)', offset: 0 },
        { opacity: 1, transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', offset: 1 }
      ], { duration: 1000, easing: 'cubic-bezier(.3,.12,.4,1)' });
      play(entryTurn, [
        { transform: 'rotateY(-180deg) rotateX(0deg)', offset: 0 },
        { transform: 'rotateY(-90deg) rotateX(0deg)', offset: .5 },
        { transform: 'rotateY(0deg) rotateX(0deg)', offset: 1 }
      ], { delay: 800, duration: 900, easing: 'cubic-bezier(.25,.15,.45,1)' });
      play(entryEffects.querySelector('.entry-halo'), [
        { opacity: 0, transform: 'scale(.96)' },
        { opacity: .95, transform: 'scale(1.02)', offset: .24 },
        { opacity: .5, transform: 'scale(1.1)', offset: .65 },
        { opacity: 0, transform: 'scale(1.18)' }
      ], { delay: 1450, duration: 1050, easing: 'ease-out' });
      play(entryEffects.querySelector('.entry-rays'), [
        { opacity: 0, transform: 'scale(.95) rotate(-8deg)' },
        { opacity: .7, offset: .25 },
        { opacity: 0, transform: 'scale(1.12) rotate(8deg)' }
      ], { delay: 1450, duration: 1150, easing: 'ease-out' });
      play(entrySweep, [
        { opacity: 0, transform: 'translateX(-250%) skewX(-20deg)' },
        { opacity: .92, offset: .2 },
        { opacity: .8, offset: .72 },
        { opacity: 0, transform: 'translateX(530%) skewX(-20deg)' }
      ], { delay: 1680, duration: 900, easing: 'ease-in-out' });
      entrySparks.querySelectorAll('.entry-spark').forEach((element, i) => {
        const { x, y, endX, endY, turn } = sparks[i];
        play(element, [
          { opacity: 0, transform: `translate(${x}px,${y}px) scale(.7) rotate(${turn}deg)` },
          { opacity: 1, offset: .12 },
          { opacity: .8, offset: .5 },
          { opacity: 0, transform: `translate(${endX}px,${endY}px) scale(.4) rotate(${turn + 90}deg)` }
        ], { delay: 1650 + i % 3 * 50, duration: 900, easing: 'cubic-bezier(.15,.4,.4,1)' });
      });
      await Promise.all(entryAnimations.map(animation => animation.finished.catch(() => {})));
      if (alive && run === entryRun) finishEntrance();
    }
    revealEntrance = enter;
    replayEntrance = prepareEntrance;
    function preferenceChanged(event) {
      reduced = event.matches;
      if (reduced) { if (entryPhase === 'entering') finishEntrance(); reset(); }
    }
    motionPreference.addEventListener('change', preferenceChanged);
    wakeMotion = () => {
      if (!alive || capture || frame || document.hidden) return;
      previous = performance.now(); frame = requestAnimationFrame(animate);
    };
    function animate(time) {
      frame = 0;
      if (!alive) return;
      if (document.hidden) return;
      if (time - previous < 30) { frame = requestAnimationFrame(animate); return; }
      const dt = Math.min(40, Math.max(0, time - previous)); previous = time;
      const target = aim || { x: 38, y: 32, rx: 0, ry: 0, light: .72 };
      const alpha = 1 - Math.exp(-dt / (aim ? 65 : 175));
      view = Object.fromEntries(Object.entries(view).map(([key, value]) => [key, value + (target[key] - value) * alpha]));
      if (Object.keys(target).every((key) => Math.abs(view[key] - target[key]) < .01)) {
        view = { ...target };
        motionPhase = returnAt ? 'hold' : aim ? 'held' : 'rest';
        return;
      }
      frame = requestAnimationFrame(animate);
    }
    function visibility() {
      if (document.hidden && entryPhase === 'entering') finishEntrance();
      if (mobile) { reset(); return; }
      cancelAnimationFrame(frame); frame = 0;
      clearTimeout(returnTimer); returnAt = 0; aim = null; dragging = false;
      if (!document.hidden) { motionPhase = 'return'; wakeMotion(); }
    }
    document.addEventListener('visibilitychange', visibility);
    const controller = new AbortController();
    (async () => {
      try {
        if (pagesDemo) {
          const result = readPagesCard(location.hash, demo.date);
          if (result.expiresAt && Date.now() >= result.expiresAt) throw new Error('本次互动展示已结束。纪念静图仍可留存。');
          card = { ...result, seed: demo.seed };
        }
        else if (capture) card = window.__LUCK_CARD__;
        else if (preview) card = demo;
        else {
          const match = /^\/luck\/card\/(\d{4}-\d{2}-\d{2})\/([a-f0-9]{40})\/?$/.exec(location.pathname);
          if (!match) throw new Error('请通过今日纪念卡上的链接打开。');
          const response = await fetch(`/luck/data/${match[1]}/${match[2]}`, { cache: 'no-store', signal: controller.signal });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || '纪念卡暂时无法打开。');
          if (!alive) return;
          card = data;
        }
        if (!alive) return;
        if (!pagesDemo && card.link) qr = await QRCode.toDataURL(card.link, { width: 160, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#29251fff', light: '#fff9eaff' } });
        await document.fonts.load('600 200px Cinzel', '100');
        await document.fonts.load('italic 600 270px "Bodoni Moda"', '100');
        await document.fonts.ready;
        // 背景先解码再翻面，避免慢设备亮相时仍是空白卡面。
        const image = new Image(); image.src = material;
        await image.decode();
        await tick();
        if (!alive) return;
        document.documentElement.dataset.cardReady = 'true';
        if (!capture) prepareEntrance();
        if (!capture && card.expiresAt) timer = setInterval(() => {
          if (Date.now() >= card.expiresAt) { finishEntrance(); card = null; error = '本次互动展示已结束。纪念静图仍可留存。'; clearInterval(timer); }
        }, 1000);
      } catch (e) { if (alive) error = e.message || '加载失败，请稍后重试。'; }
    })();
    window.addEventListener('resize', resize);
    return () => { alive = false; finishEntrance(); controller.abort(); clearInterval(timer); clearTimeout(returnTimer); cancelAnimationFrame(frame); cancelAnimationFrame(mobileFrame); window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', visibility); motionPreference.removeEventListener('change', preferenceChanged); };
  });
</script>

{#if error}
  <main class="message"><span>✦</span><h1>今日的星光已收好</h1><p>{error}</p></main>
{:else if card}
  <main class:capture class:mobile class="stage" data-entry={entryPhase}>
    <div class="card-space" role="group" aria-label="可拖动的纪念卡" aria-busy={entryPhase !== 'ready'} style:width={`${1000 * scale}px`} style:height={`${1280 * scale}px`}
      onpointermove={pointer} onpointerdown={down} onpointerup={release} onpointercancel={mobile ? release : reset} onlostpointercapture={mobile ? release : undefined} onpointerleave={() => { if (!dragging) reset(); }}>
      <div class="scale" style:transform={`scale(${scale})`}>
        <div class="perspective">
          {#if entryPhase === 'entering'}
            <div class="entry-effects" bind:this={entryEffects} aria-hidden="true">
              <div class="entry-halo"></div><div class="entry-rays"></div>
            </div>
          {/if}
          <div class="entry-drop" bind:this={entryDrop}>
          <div class="entry-turn" bind:this={entryTurn}>
          {#if entryPhase !== 'ready'}
            <div class="card-back" aria-hidden="true">
              <svg class="back-constellation" viewBox="0 0 944 1224" fill="none">
                <path d="M142 276L233 212L327 258M633 246L711 199L793 297M133 907L235 1014L319 963M617 963L710 1033L801 934" stroke="currentColor" stroke-width="1.5"/>
                <g fill="currentColor"><circle cx="142" cy="276" r="4"/><circle cx="233" cy="212" r="6"/><circle cx="327" cy="258" r="3"/><circle cx="633" cy="246" r="3"/><circle cx="711" cy="199" r="5"/><circle cx="793" cy="297" r="4"/><circle cx="133" cy="907" r="4"/><circle cx="235" cy="1014" r="6"/><circle cx="319" cy="963" r="3"/><circle cx="617" cy="963" r="3"/><circle cx="710" cy="1033" r="5"/><circle cx="801" cy="934" r="4"/></g>
              </svg>
              <div class="back-seal">
                <svg viewBox="0 0 240 320" fill="none">
                  <defs><linearGradient id="question-gold" x1="55" y1="24" x2="176" y2="287" gradientUnits="userSpaceOnUse"><stop stop-color="#fff1c6"/><stop offset=".35" stop-color="#dfbb73"/><stop offset=".53" stop-color="#fff4cc"/><stop offset="1" stop-color="#bc8c40"/></linearGradient></defs>
                  <path d="M65 85C65 18 179 15 179 84C179 126 121 133 121 178V196" stroke="url(#question-gold)" stroke-width="27" stroke-linecap="round"/>
                  <rect x="107" y="245" width="28" height="28" rx="4" transform="rotate(45 121 259)" fill="url(#question-gold)"/>
                </svg>
              </div>
              <span class="back-ornament top">✦</span><span class="back-ornament bottom">✦</span>
            </div>
          {/if}
          <article class="gold-card" class:touch-dragging={mobile && dragging} bind:this={mobileCard} data-motion={motionPhase}
            style:--gx={`${view.x}%`} style:--gy={`${view.y}%`} style:--light={view.light}
            style:--rx={`${view.rx}deg`} style:--ry={`${view.ry}deg`} style:--edge-angle={`${35 + view.ry * 4}deg`}
            style:--material={`url('${material}')`} style:--foil-shift={`${seed % 100}%`}
            aria-hidden={entryPhase !== 'ready'} inert={entryPhase !== 'ready'} aria-label={`${card.name}的人品100分天选纪念卡`}>
            <div class="card-inside">
              <section class="art">
                <div class="number">100</div>
              </section>
              <section class="identity">
                <div class="who"><div class="overline">这份幸运，属于</div><div class="name" class:long={nameUnits > 24} class:very-long={nameUnits > 50}>{card.name}</div></div>
              </section>
              <div class="rule"><span>✦</span></div>
              <section class="blessing"><p>{blessingBreaks[card.blessing] || card.blessing}</p></section>
              <footer>
                <div class="record"><strong>{card.date.replaceAll('-', ' / ')}</strong></div>
                {#if qr}<div class="qr"><img src={qr} alt="当日互动卡二维码"/><span>当日互动</span></div>{:else}<div class="collected">满分限定<span>特别纪念</span></div>{/if}
              </footer>
            </div>
            {#if mobile}
              <div class="mobile-reflection" aria-hidden="true"><div class="mobile-shine" bind:this={mobileShine}></div></div>
            {:else}
              <div class="surface-foil"></div><div class="surface-glare"></div>
            {/if}
            {#if entryPhase === 'entering'}<div class="entry-sweep-clip" aria-hidden="true"><div class="entry-sweep" bind:this={entrySweep}></div></div>{/if}
          </article>
          </div>
          {#if entryPhase === 'waiting'}<button class="mystery-trigger" aria-label="点击揭晓今日金卡" onclick={() => revealEntrance()}></button>{/if}
          </div>
          {#if entryPhase === 'entering'}<div class="entry-sparks" bind:this={entrySparks} aria-hidden="true">{#each sparks as spark}<i class="entry-spark"></i>{/each}</div>{/if}
        </div>
      </div>
    </div>
    {#if !capture}<p class="hint">{entryPhase === 'ready' ? '拖动卡片，看看今天的光' : entryPhase === 'waiting' ? '点击卡面，揭晓今天的幸运' : entryPhase === 'loading' ? '正在收集星光……' : '幸运正在亮相……'}{#if !card.expiresAt}<span>演示卡面 · 非真实抽取结果</span>{:else}<span>北京时间当日有效 · 零点结束</span>{/if}</p>{/if}
    {#if preview}<button class="replay" onclick={() => replayEntrance()} disabled={entryPhase !== 'ready'}>再看一次</button>{/if}
  </main>
{:else}<main class="message"><span>✦</span><p>正在收集星光……</p></main>{/if}
