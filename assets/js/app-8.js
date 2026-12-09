
/* === Lazy Base64 Decoder + Reel Provider + Dark Native Case Modal + Archive + Lightbox === */
(() => {
  'use strict';

  // TODO: 待设计师确认当前状态口径（「求职中 · 月内到岗」或「在职看机会」），修改此单一常量即全站同步
  const AVAILABILITY_STATUS = Object.freeze({
    state: '求职中 · 月内到岗',
    short: '广州 · 11年经验 · 求职中 · 月内到岗',
    full: '广州 · 高级视觉设计师 · 11年经验 · 求职中 · 月内到岗',
  });
  window.__AVAILABILITY_STATUS = AVAILABILITY_STATUS;
  document.querySelectorAll('[data-availability-status]').forEach(el => {
    const mode = el.dataset.availabilityStatus === 'short' ? 'short' : el.dataset.availabilityStatus === 'state' ? 'state' : 'full';
    el.textContent = AVAILABILITY_STATUS[mode];
  });

  const navBar = document.getElementById('nav');
  const heroCtaRow = document.querySelector('.hero-cta-row');
  if (navBar && heroCtaRow) {
    const setNavCtaVisible = show => {
      navBar.classList.toggle('is-cta-visible', Boolean(show));
      navBar.querySelectorAll('.nav-pill').forEach(el => {
        el.setAttribute('aria-hidden', show ? 'false' : 'true');
        el.tabIndex = show ? 0 : -1;
      });
    };
    const initRect = heroCtaRow.getBoundingClientRect();
    setNavCtaVisible(initRect.bottom <= 0);
    if ('IntersectionObserver' in window) {
      const heroCtaIo = new IntersectionObserver(entries => {
        const entry = entries[0];
        if (!entry) return;
        setNavCtaVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      }, { threshold: 0 });
      heroCtaIo.observe(heroCtaRow);
    }
  }

  const toastEl = document.getElementById('portfolio-toast');
  let toastHideTimer = 0;
  let toastClearTimer = 0;
  const showPortfolioToast = msg => {
    if (!toastEl || !msg) return;
    clearTimeout(toastHideTimer);
    clearTimeout(toastClearTimer);
    toastEl.textContent = msg;
    const openDlg = document.querySelector('dialog[open]');
    if (typeof toastEl.showPopover === 'function') {
      if (toastEl.parentElement !== document.body) document.body.appendChild(toastEl);
      try { toastEl.hidePopover(); } catch {}
      try { toastEl.showPopover(); } catch {}
    } else if (openDlg && toastEl.parentElement !== openDlg) {
      openDlg.appendChild(toastEl);
    }
    toastEl.classList.remove('is-visible');
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    toastHideTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastClearTimer = setTimeout(() => {
        if (typeof toastEl.hidePopover === 'function') {
          try { toastEl.hidePopover(); } catch {}
        }
        if (toastEl.parentElement !== document.body) document.body.appendChild(toastEl);
      }, 260);
    }, 1800);
  };
  window.__showPortfolioToast = showPortfolioToast;

  const readJson = id => {
    const el = document.getElementById(id);
    if (!el) return null;
    const data = JSON.parse(el.textContent);
    el.remove();
    return data;
  };

  const META = readJson('portfolio-works-meta');
  if (!META) return;

  window.__getPortfolioReelUrl = reelKey => reelKey ? `./assets/reels/${reelKey}` : '';

  const getVideoUrl = asset => {
    if (window.__PORTFOLIO_ASSETS?.[asset]) return window.__PORTFOLIO_ASSETS[asset];
    return asset ? `./assets/videos/${asset}` : '';
  };

  const getThumbUrl = item => item?.id ? `./assets/thumbs/${item.id}.webp` : '';

  const getFullTileUrls = item => {
    const n = Number(item?.tileCount || 0);
    return Array.from({ length: n }, (_, i) => `./assets/full/${item.id}-${i}.webp`);
  };

  const VIDEO_ASSET_TO_ID = {
    'aigc-video-wide.mp4': 'vid-01',
    'aigc-video-v1.mp4': 'vid-02',
    'aigc-video-v2.mp4': 'vid-03',
  };
  const getAltThumbUrl = item => item?.hasAltThumb ? `./assets/thumbs/${item.id}-alt.webp` : '';
  const getPreviewVideoUrl = item => item?.previewVideoAsset ? `./assets/videos/${item.previewVideoAsset}` : '';
  const isFineDesktop = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;

  const getVideoPosterUrl = (asset, item) => {
    if (item?.id) {
      const u = getThumbUrl(item);
      if (u) return u;
    }
    const vidId = VIDEO_ASSET_TO_ID[asset];
    if (vidId) {
      const u = getThumbUrl({ id: vidId });
      if (u) return u;
    }
    return window.__PORTFOLIO_ASSETS?.['case-08-cover.jpg'] || '';
  };

  const buildVideoPosterFallback = (posterUrl, title, badgeText = '高清静帧预览', state = 'fallback') => {
    const fig = document.createElement('figure');
    fig.className = 'video-poster-fallback';
    fig.dataset.videoState = state;
    const img = document.createElement('img');
    img.src = posterUrl;
    img.alt = title || 'AIGC 商业短片静帧预览';
    img.decoding = 'async';
    const cap = document.createElement('figcaption');
    cap.className = 'video-poster-fallback__badge';
    cap.textContent = badgeText;
    fig.append(img, cap);
    return fig;
  };

  const headOkCache = new Map();
  const checkHeadReady = (src, signal) => {
    if (!src) return Promise.resolve(false);
    if (/^(?:blob:|data:|file:)/i.test(src)) return Promise.resolve(true);
    if (headOkCache.has(src)) return headOkCache.get(src);
    const p = fetch(src, { method: 'HEAD', signal }).then(res => {
      if (res.status === 405) return true;
      if (!res.ok) return false;
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.startsWith('text/html')) return false;
      return true;
    }).catch(() => true);
    headOkCache.set(src, p);
    return p;
  };

  const createProbedVideo = async (src, signal) => {
    const testEl = document.createElement('video');
    const canPlay = typeof testEl.canPlayType === 'function'
      ? (testEl.canPlayType('video/mp4; codecs="avc1.42E01E"') || testEl.canPlayType('video/mp4'))
      : 'maybe';
    if (!src || !canPlay) return null;
    const headOk = await checkHeadReady(src, signal);
    if (!headOk || signal?.aborted) return null;

    return new Promise(resolve => {
      const vid = document.createElement('video');
      vid.muted = true;
      vid.defaultMuted = true;
      vid.playsInline = true;
      vid.preload = 'metadata';
      if (/^https?:\/\//i.test(src)) vid.crossOrigin = 'anonymous';
      let done = false;
      const cleanup = () => {
        clearTimeout(timer);
        vid.removeEventListener('loadedmetadata', checkReady);
        vid.removeEventListener('durationchange', checkReady);
        vid.removeEventListener('error', onFail);
        vid.removeEventListener('abort', onFail);
        signal?.removeEventListener('abort', onFail);
      };
      const finish = ok => {
        if (done) return;
        done = true;
        cleanup();
        if (!ok) {
          try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch {}
          resolve(null);
        } else {
          resolve(vid);
        }
      };
      const checkReady = () => {
        if (signal?.aborted) return finish(false);
        if (Number.isFinite(vid.duration) && vid.duration > 0 && vid.videoWidth > 0) finish(true);
      };
      const onFail = () => finish(false);
      const timer = setTimeout(() => finish(false), 8000);
      vid.addEventListener('loadedmetadata', checkReady);
      vid.addEventListener('durationchange', checkReady);
      vid.addEventListener('error', onFail);
      vid.addEventListener('abort', onFail);
      signal?.addEventListener('abort', onFail, { once: true });
      vid.src = src;
      vid.load();
    });
  };

  const createSafeVideoEl = (asset, item, title, opts = {}) => {
    const src = getVideoUrl(asset);
    const posterUrl = getVideoPosterUrl(asset, item);
    const ac = new AbortController();
    const placeholder = buildVideoPosterFallback(posterUrl, title, '视频加载中…', 'loading');
    placeholder._videoAbort = ac;

    createProbedVideo(src, ac.signal).then(vid => {
      if (ac.signal.aborted || !placeholder.isConnected) {
        if (vid) { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch {} }
        return;
      }
      if (!vid) {
        placeholder.dataset.videoState = 'fallback';
        const cap = placeholder.querySelector('.video-poster-fallback__badge');
        if (cap) cap.textContent = '高清静帧预览';
        return;
      }
      vid.className = opts.className || '';
      vid.controls = true;
      vid.loop = true;
      vid.muted = true;
      vid.defaultMuted = true;
      vid.setAttribute('muted', '');
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      if (posterUrl) vid.poster = posterUrl;
      vid._videoAbort = ac;
      vid.addEventListener('error', () => {
        try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch {}
        if (vid.isConnected) vid.replaceWith(buildVideoPosterFallback(posterUrl, title, '高清静帧预览', 'fallback'));
      }, { once: true });
      placeholder.replaceWith(vid);
      if (opts.autoplay) vid.play().catch(() => {});
    });

    return placeholder;
  };

  const CHAPTER_LABELS = {
    all: '全部作品',
    '01': '01 电商视觉设计',
    '02': '02 店铺设计',
    '03': '03 产品包装与 AIGC',
    '04': '04 品牌视觉'
  };

  const CAT_LABELS = Object.fromEntries(META.categories.map(c => [c.id, c.label]));
  const items = META.archive || [];
  const itemById = new Map(items.map(it => [it.id, it]));

  const lockScroll = (owner, on) => {
    if (typeof window.__portfolioSetLock === 'function') window.__portfolioSetLock(owner, on);
    else document.documentElement.classList.toggle('interaction-locked', on);
  };

  const isolateModalScroll = el => {
    if (!el) return;
    el.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    el.addEventListener('touchmove', e => e.stopPropagation(), { passive: true });
  };

  /* --- 1. Archive Gallery & Swiss Index Engine --- */
  const archiveSection = document.getElementById('archive');
  const chaptersHost = archiveSection?.querySelector('[data-archive-chapters]');
  const subcatsHost = archiveSection?.querySelector('[data-archive-subcats]');
  const gridHost = archiveSection?.querySelector('[data-archive-grid]');
  const indexHost = archiveSection?.querySelector('[data-archive-index]');
  const floatPreview = archiveSection?.querySelector('[data-archive-preview]');
  const floatImg = floatPreview?.querySelector('img');
  if (floatPreview && floatPreview.parentElement !== document.body) {
    document.body.appendChild(floatPreview);
  }
  const viewBtns = [...(archiveSection?.querySelectorAll('[data-archive-view]') || [])];
  const moreWrap = archiveSection?.querySelector('[data-archive-more-wrap]');
  const moreBtn = archiveSection?.querySelector('[data-archive-more]');
  const totalEl = archiveSection?.querySelector('[data-archive-total]');
  const countEl = archiveSection?.querySelector('[data-archive-count]');
  const resetBtn = archiveSection?.querySelector('[data-archive-reset]');
  const handoffBtn = document.querySelector('[data-archive-handoff]');
  const handoffCountEl = document.querySelector('[data-archive-handoff-count]');

  if (totalEl) totalEl.textContent = String(items.length);
  if (handoffCountEl) handoffCountEl.textContent = String(items.length);
  handoffBtn?.addEventListener('click', e => {
    e.preventDefault();
    ensureArchiveRendered();
    archiveSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  let activeChapter = 'all';
  let activeCat = 'all';
  let activeView = 'gallery';
  let showLimit = 60;
  let currentFiltered = items;
  let lastMasonryCols = 0;

  const getMasonryColCount = () => {
    const w = window.innerWidth;
    if (w >= 1560) return 6;
    if (w >= 1240) return 5;
    if (w >= 960) return 4;
    if (w >= 640) return 3;
    return 2;
  };

  const computeFiltered = () => items.filter(it => {
    if (activeChapter !== 'all' && it.chapter !== activeChapter) return false;
    if (activeCat !== 'all' && it.cat !== activeCat) return false;
    return true;
  });

  const hideFloatPreview = () => {
    floatPreview?.classList.remove('is-visible');
  };

  const renderFilters = () => {
    if (!chaptersHost || !subcatsHost) return;
    const chKeys = ['all', '01', '02', '03', '04'];
    chaptersHost.replaceChildren(...chKeys.map(ch => {
      const count = ch === 'all' ? items.length : items.filter(i => i.chapter === ch).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `archive-chapter-btn${activeChapter === ch ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activeChapter === ch));
      btn.innerHTML = `<span>${CHAPTER_LABELS[ch]}</span><span class="archive-chapter-btn__count">${count}</span>`;
      btn.addEventListener('click', () => {
        activeChapter = ch;
        activeCat = 'all';
        showLimit = ch === 'all' ? (activeView === 'index' ? 48 : 60) : 999;
        renderFilters();
        renderGrid();
      });
      return btn;
    }));

    const visibleCats = activeChapter === 'all'
      ? META.categories
      : META.categories.filter(c => c.chapter === activeChapter);

    const catButtons = [];
    const allSub = document.createElement('button');
    allSub.type = 'button';
    allSub.className = `archive-cat-btn${activeCat === 'all' ? ' is-active' : ''}`;
    const allSubCount = activeChapter === 'all' ? items.length : items.filter(i => i.chapter === activeChapter).length;
    allSub.innerHTML = `<span>${activeChapter === 'all' ? '全部品类' : '本章节全部'}</span><span class="archive-cat-btn__num">${allSubCount}</span>`;
    allSub.addEventListener('click', () => {
      activeCat = 'all';
      showLimit = activeChapter === 'all' ? (activeView === 'index' ? 48 : 60) : 999;
      renderFilters();
      renderGrid();
    });
    catButtons.push(allSub);

    visibleCats.forEach(cat => {
      const count = items.filter(i => i.cat === cat.id).length;
      if (!count) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `archive-cat-btn${activeCat === cat.id ? ' is-active' : ''}`;
      btn.innerHTML = `<span>${cat.label}</span><span class="archive-cat-btn__num">${count}</span>`;
      btn.addEventListener('click', () => {
        activeCat = cat.id;
        showLimit = 999;
        renderFilters();
        renderGrid();
      });
      catButtons.push(btn);
    });
    subcatsHost.replaceChildren(...catButtons);
  };

  const renderGrid = () => {
    archiveRendered = true;
    if (!gridHost || !indexHost) return;
    hideFloatPreview();
    currentFiltered = computeFiltered();
    const visible = currentFiltered.slice(0, showLimit);

    gridHost.hidden = activeView !== 'gallery';
    indexHost.hidden = activeView !== 'index';
    if (countEl) countEl.textContent = `当前显示 ${currentFiltered.length} / ${items.length} 件`;
    if (resetBtn) resetBtn.hidden = activeChapter === 'all' && activeCat === 'all';

    if (activeView === 'gallery') {
      const colCount = getMasonryColCount();
      lastMasonryCols = colCount;
      const cols = Array.from({ length: colCount }, () => {
        const col = document.createElement('div');
        col.className = 'archive-masonry-col';
        return col;
      });
      const colHeights = new Array(colCount).fill(0);

      visible.forEach((item, idx) => {
        // Compute natural display aspect ratio (height / width) clamped cleanly for masonry balance
        const rawW = Number(item.tw || item.w || 4);
        const rawH = Number(item.th || item.h || 5);
        let hOverW = rawH / Math.max(1, rawW);
        if (item.type === 'tall') hOverW = Math.max(hOverW, 1.32);
        hOverW = Math.max(0.56, Math.min(1.78, hOverW));

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'archive-card';
        card.setAttribute('aria-label', `${item.title} (${CAT_LABELS[item.cat] || item.cat})`);

        const media = document.createElement('div');
        media.className = 'archive-card__media';
        media.style.aspectRatio = `1000 / ${Math.round(hOverW * 1000)}`;

        const img = document.createElement('img');
        img.loading = idx < colCount * 2 ? 'eager' : 'lazy';
        img.decoding = 'async';
        img.alt = item.title;
        img.src = getThumbUrl(item);
        media.appendChild(img);

        if (item.type === 'video') {
          const badge = document.createElement('span');
          badge.className = 'archive-card__badge is-video';
          badge.textContent = `FILM · ${item.duration}`;
          media.appendChild(badge);
          const play = document.createElement('span');
          play.className = 'archive-card__play';
          play.innerHTML = '<span class="archive-card__play-circle" aria-hidden="true">▶</span>';
          media.appendChild(play);

          const pSrc = getPreviewVideoUrl(item);
          let pVid = null;
          const startPreview = () => {
            if (!pSrc || !isFineDesktop()) return;
            if (!pVid) {
              pVid = document.createElement('video');
              pVid.className = 'archive-card__preview-video';
              pVid.muted = true;
              pVid.defaultMuted = true;
              pVid.loop = true;
              pVid.playsInline = true;
              pVid.preload = 'none';
              pVid.setAttribute('aria-hidden', 'true');
              pVid.src = pSrc;
              pVid.addEventListener('error', () => { pVid?.remove(); pVid = null; }, { once: true });
              media.appendChild(pVid);
            }
            pVid.classList.add('is-playing');
            pVid.play().catch(() => {});
          };
          const stopPreview = () => {
            if (!pVid) return;
            pVid.classList.remove('is-playing');
            try { pVid.pause(); } catch {}
          };
          card.addEventListener('pointerenter', startPreview);
          card.addEventListener('pointerleave', stopPreview);
          card.addEventListener('blur', stopPreview);
        } else {
          if (item.hasAltThumb) {
            let altImg = null;
            let altFailed = false;
            const loadAlt = () => {
              if (altFailed || !isFineDesktop()) return;
              if (!altImg) {
                const altUrl = getAltThumbUrl(item);
                if (!altUrl) return;
                altImg = document.createElement('img');
                altImg.className = 'archive-card__alt-img';
                altImg.alt = '';
                altImg.loading = 'lazy';
                altImg.decoding = 'async';
                altImg.addEventListener('load', () => { if (!altFailed) altImg.classList.add('is-loaded'); }, { once: true });
                altImg.addEventListener('error', () => { altFailed = true; altImg?.remove(); altImg = null; }, { once: true });
                altImg.src = altUrl;
                media.appendChild(altImg);
                if (altImg.complete && altImg.naturalWidth > 0) altImg.classList.add('is-loaded');
              }
            };
            card.addEventListener('pointerenter', loadAlt);
          }
          if (item.type === 'tall') {
            const badge = document.createElement('span');
            badge.className = 'archive-card__badge';
            badge.textContent = '长图';
            media.appendChild(badge);
          }
        }

        const cta = document.createElement('span');
        cta.className = 'archive-card__hover-cta';
        cta.setAttribute('aria-hidden', 'true');
        cta.textContent = '↗';
        media.appendChild(cta);

        const body = document.createElement('div');
        body.className = 'archive-card__body';
        body.innerHTML = `<div class="archive-card__head"><span class="archive-card__idx"></span><h3 class="archive-card__title"></h3></div><span class="archive-card__cat"></span>`;
        body.querySelector('.archive-card__idx').textContent = String(idx + 1).padStart(3, '0');
        body.querySelector('.archive-card__title').textContent = item.title;
        body.querySelector('.archive-card__cat').textContent = CAT_LABELS[item.cat] || item.cat;

        card.append(media, body);
        card.addEventListener('click', () => openLightboxList(currentFiltered, idx));

        // Shortest-column placement preserves left-to-right reading order across the top
        let minCol = 0;
        for (let c = 1; c < colCount; c++) {
          if (colHeights[c] < colHeights[minCol]) minCol = c;
        }
        cols[minCol].appendChild(card);
        colHeights[minCol] += hOverW + 0.16;
      });
      gridHost.replaceChildren(...cols);
    } else {
      const positionFloatPreview = (clientX, clientY) => {
        if (!floatPreview) return;
        const px = Math.max(16, Math.min(window.innerWidth - 272, clientX + 28));
        const py = Math.max(24, Math.min(window.innerHeight - 332, clientY - 140));
        floatPreview.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      };
      const frag = document.createDocumentFragment();
      const idxHead = document.createElement('div');
      idxHead.className = 'archive-index-head';
      idxHead.setAttribute('aria-hidden', 'true');
      idxHead.innerHTML = '<span>序号</span><span>作品名称</span><span>品类</span><span>规格/类型</span><span></span>';
      frag.appendChild(idxHead);
      visible.forEach((item, idx) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'archive-row';
        row.setAttribute('data-index-item', item.id);
        row.innerHTML = `<span class="archive-row__idx"></span><span class="archive-row__title"></span><span class="archive-row__cat"></span><span class="archive-row__type"></span><span class="archive-row__arrow" aria-hidden="true">↗</span>`;
        row.querySelector('.archive-row__idx').textContent = String(idx + 1).padStart(3, '0');
        row.querySelector('.archive-row__title').textContent = item.title;
        row.querySelector('.archive-row__cat').textContent = CAT_LABELS[item.cat] || item.cat;
        row.querySelector('.archive-row__type').textContent = item.type === 'video' ? `视频 ${item.duration}` : (item.type === 'tall' ? '长页' : `${item.w}×${item.h}`);
        const showRowPreview = e => {
          if (!floatPreview || !floatImg) return;
          const url = getThumbUrl(item);
          if (url && floatImg.src !== url) floatImg.src = url;
          const rect = row.getBoundingClientRect();
          const cx = typeof e?.clientX === 'number' && e.clientX > 0 ? e.clientX : rect.left + rect.width * 0.55;
          const cy = typeof e?.clientY === 'number' && e.clientY > 0 ? e.clientY : rect.top + rect.height * 0.5;
          positionFloatPreview(cx, cy);
          floatPreview.classList.add('is-visible');
        };
        row.addEventListener('pointerenter', showRowPreview);
        row.addEventListener('mouseenter', showRowPreview);
        row.addEventListener('focus', showRowPreview);
        row.addEventListener('pointermove', e => positionFloatPreview(e.clientX, e.clientY));
        row.addEventListener('mousemove', e => positionFloatPreview(e.clientX, e.clientY));
        row.addEventListener('pointerleave', hideFloatPreview);
        row.addEventListener('mouseleave', hideFloatPreview);
        row.addEventListener('blur', hideFloatPreview);
        row.addEventListener('click', () => { hideFloatPreview(); openLightboxList(currentFiltered, idx); });
        frag.appendChild(row);
      });
      indexHost.replaceChildren(frag);
    }

    const remaining = currentFiltered.length - visible.length;
    if (moreWrap && moreBtn) {
      moreWrap.hidden = remaining <= 0;
      if (remaining > 0) moreBtn.textContent = `展开剩余 ${remaining} 件作品 ↘`;
    }
  };

  viewBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.archiveView;
      if (!next || next === activeView) return;
      activeView = next;
      viewBtns.forEach(b => b.classList.toggle('is-active', b.dataset.archiveView === activeView));
      if (activeChapter === 'all' && activeCat === 'all' && showLimit < 999) {
        showLimit = activeView === 'index' ? 48 : 60;
      }
      renderGrid();
    });
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    if (activeView !== 'gallery') return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (getMasonryColCount() !== lastMasonryCols) renderGrid();
    }, 120);
  }, { passive: true });

  moreBtn?.addEventListener('click', () => {
    showLimit = currentFiltered.length;
    renderGrid();
  });

  resetBtn?.addEventListener('click', () => {
    activeChapter = 'all';
    activeCat = 'all';
    showLimit = activeView === 'index' ? 48 : 60;
    renderFilters();
    renderGrid();
  });

  window.__jumpToArchiveCategory = catId => {
    const found = META.categories.find(c => c.id === catId);
    activeChapter = found ? found.chapter : 'all';
    activeCat = found ? catId : 'all';
    showLimit = 999;
    renderFilters();
    renderGrid();
    setTimeout(() => {
      document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  let archiveRendered = false;
  const ensureArchiveRendered = () => {
    if (archiveRendered) return;
    archiveRendered = true;
    renderGrid();
  };

  renderFilters();
  if ('IntersectionObserver' in window && archiveSection) {
    const archIo = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        archIo.disconnect();
        ensureArchiveRendered();
      }
    }, { rootMargin: '500px 0px' });
    archIo.observe(archiveSection);
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(() => ensureArchiveRendered(), { timeout: 3500 });
    }
  } else {
    ensureArchiveRendered();
  }

  /* --- 2. Archive Lightbox --- */
  const lb = document.getElementById('archive-lightbox');
  const lbCat = lb?.querySelector('[data-lb-cat]');
  const lbTitle = lb?.querySelector('[data-lb-title]');
  const lbStage = lb?.querySelector('[data-lb-stage]');
  const lbZoom = lb?.querySelector('[data-lb-zoom]');
  const lbPrev = lb?.querySelector('[data-lb-prev]');
  const lbNext = lb?.querySelector('[data-lb-next]');
  const lbClose = lb?.querySelector('[data-lb-close]');
  const lbTop = lb?.querySelector('[data-lb-top]');
  let lbList = [];
  let lbIndex = 0;
  let lbZoomed = false;

  const stopLbVideos = () => {
    lb?.querySelectorAll('[data-video-state], video').forEach(el => {
      try { el._videoAbort?.abort(); } catch {}
      if (el.tagName === 'VIDEO') {
        try { el.pause(); el.removeAttribute('src'); el.load(); } catch {}
      }
    });
  };
  isolateModalScroll(lbStage);
  lbTop?.addEventListener('click', () => lbStage?.scrollTo({ top: 0, behavior: 'smooth' }));
  lbStage?.addEventListener('scroll', () => {
    lbTop?.classList.toggle('is-visible', lbStage.scrollTop > 480);
  }, { passive: true });

  const renderLightboxItem = () => {
    if (!lb || !lbStage || !lbList.length) return;
    stopLbVideos();
    lbIndex = ((lbIndex % lbList.length) + lbList.length) % lbList.length;
    const item = lbList[lbIndex];
    lbZoomed = false;

    if (lbCat) lbCat.textContent = `${CAT_LABELS[item.cat] || item.cat} · ${String(lbIndex + 1).padStart(2, '0')} / ${String(lbList.length).padStart(2, '0')}`;
    if (lbTitle) lbTitle.textContent = item.title;
    lbStage.scrollTop = 0;
    lbTop?.classList.remove('is-visible');
    lbStage.replaceChildren();

    if (item.type === 'video') {
      lbStage.classList.add('is-centered');
      if (lbZoom) lbZoom.hidden = true;
      lbStage.appendChild(createSafeVideoEl(item.videoAsset, item, item.title, { className: 'lightbox__video', autoplay: true }));
    } else if (item.type === 'tall') {
      lbStage.classList.remove('is-centered');
      if (lbZoom) lbZoom.hidden = true;
      const wrap = document.createElement('div');
      wrap.className = 'lightbox__tall-wrap';
      getFullTileUrls(item).forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = item.title;
        img.decoding = 'async';
        wrap.appendChild(img);
      });
      lbStage.appendChild(wrap);
    } else {
      lbStage.classList.add('is-centered');
      if (lbZoom) { lbZoom.hidden = false; lbZoom.textContent = '放大原宽'; }
      const urls = getFullTileUrls(item);
      const img = document.createElement('img');
      img.className = 'lightbox__img-fit';
      img.src = urls[0] || getThumbUrl(item);
      img.alt = item.title;
      img.decoding = 'async';
      lbStage.appendChild(img);
    }
  };

  const openLightboxList = (list, idx) => {
    if (!lb || typeof lb.showModal !== 'function' || !list.length) return;
    lbList = list;
    lbIndex = idx;
    renderLightboxItem();
    if (!lb.open) {
      lockScroll('archive', true);
      lb.showModal();
    }
  };

  const closeLightbox = () => {
    if (!lb?.open) return;
    stopLbVideos();
    lb.close();
  };

  lbZoom?.addEventListener('click', () => {
    const img = lbStage?.querySelector('img');
    if (!img) return;
    lbZoomed = !lbZoomed;
    img.className = lbZoomed ? 'lightbox__img-zoom' : 'lightbox__img-fit';
    lbStage.classList.toggle('is-centered', !lbZoomed);
    lbZoom.textContent = lbZoomed ? '适配窗口' : '放大原宽';
    lbStage.scrollTop = 0;
  });
  lbPrev?.addEventListener('click', () => { lbIndex--; renderLightboxItem(); });
  lbNext?.addEventListener('click', () => { lbIndex++; renderLightboxItem(); });
  lbClose?.addEventListener('click', closeLightbox);
  lb?.addEventListener('click', e => {
    if (e.target !== lb) return;
    const r = lb.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeLightbox();
  });
  lb?.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); lbIndex--; renderLightboxItem(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); lbIndex++; renderLightboxItem(); }
  });
  lb?.addEventListener('close', () => {
    stopLbVideos();
    lockScroll('archive', false);
  });

  /* --- 3. Dark-Studio Native Case Modal (#project-dialog — 100% 作品分类原图) --- */
  const setupCaseDialog = () => {
    const dialog = document.getElementById('project-dialog');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const cases = META.cases || [];
    const chapterEl = dialog.querySelector('[data-dialog-chapter]');
    const swatchesEl = dialog.querySelector('[data-dialog-swatches]');
    const titleEl = dialog.querySelector('[data-dialog-title]');
    const metaEl = dialog.querySelector('[data-dialog-meta]');
    const tabsBar = dialog.querySelector('[data-dialog-tabs]');
    const viewport = dialog.querySelector('[data-dialog-viewport]');
    const contentHost = dialog.querySelector('[data-dialog-content]');
    const topBtn = dialog.querySelector('[data-dialog-top]');
    const shareBtn = dialog.querySelector('[data-dialog-share]');
    const prevBtn = dialog.querySelector('[data-dialog-prev]');
    const nextBtn = dialog.querySelector('[data-dialog-next]');
    const jumpBtn = dialog.querySelector('[data-dialog-jump]');
    const fJumpBtn = dialog.querySelector('[data-dialog-footer-jump]');
    const fNextBtn = dialog.querySelector('[data-dialog-footer-next]');
    const closeBtn = dialog.querySelector('[data-dialog-close]');

    let currentIdx = 0;
    let opener = null;
    let activeMode = 'all';
    let lastTrackedCaseSlug = '';

    const trackCaseView = slug => {
      if (!slug || slug === lastTrackedCaseSlug) return;
      lastTrackedCaseSlug = slug;
      const send = () => {
        if (typeof window.umami?.track === 'function') {
          window.umami.track('case-view', { case: slug });
          return true;
        }
        return false;
      };
      if (!send()) {
        let tries = 0;
        const timer = setInterval(() => {
          if (send() || ++tries >= 20) clearInterval(timer);
        }, 200);
      }
    };

    const pauseCaseVideos = () => {
      contentHost?.querySelectorAll('[data-video-state], video').forEach(el => {
        try { el._videoAbort?.abort(); } catch {}
        if (el.tagName === 'VIDEO') {
          try { el.pause(); } catch {}
        }
      });
    };

    const renderTallItem = (container, item) => {
      const label = document.createElement('div');
      label.className = 'case-modal__section-label';
      label.innerHTML = `<span>${item.title}</span><span>原图长页 · 上下滚动浏览</span>`;
      const wrap = document.createElement('div');
      wrap.className = 'case-modal__tall-wrap';
      getFullTileUrls(item).forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = item.title;
        img.decoding = 'async';
        wrap.appendChild(img);
      });
      container.append(label, wrap);
    };

    const renderGalleryGrid = (container, regularItems, headingText) => {
      if (!regularItems.length) return;
      const label = document.createElement('div');
      label.className = 'case-modal__section-label';
      label.innerHTML = `<span>${headingText}</span><span>共 ${regularItems.length} 件原图 · 点击放大</span>`;
      const grid = document.createElement('div');
      grid.className = 'case-modal__gallery';
      regularItems.forEach((item, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `case-modal__art-card${item.w && item.h && (item.w / item.h > 1.55) ? ' is-wide' : ''}`;
        const media = document.createElement('div');
        media.className = 'case-modal__art-media';
        const img = document.createElement('img');
        img.loading = 'lazy';
        img.decoding = 'async';
        img.alt = item.title;
        const urls = getFullTileUrls(item);
        img.src = urls[0] || getThumbUrl(item);
        media.appendChild(img);
        const meta = document.createElement('div');
        meta.className = 'case-modal__art-meta';
        meta.innerHTML = `<span></span><span class="case-modal__art-hint">点击放大 ↗</span>`;
        meta.children[0].textContent = item.title;
        card.append(media, meta);
        card.addEventListener('click', () => openLightboxList(regularItems, idx));
        grid.appendChild(card);
      });
      container.append(label, grid);
    };

    const renderVideosGrid = container => {
      const label = document.createElement('div');
      label.className = 'case-modal__section-label';
      label.innerHTML = `<span>AIGC 商业动态短片</span><span>共 ${(META.videosMeta || []).length} 段 · 支持有声播放</span>`;
      const grid = document.createElement('div');
      grid.className = 'case-modal__videos';
      (META.videosMeta || []).forEach(vm => {
        const card = document.createElement('article');
        card.className = `case-modal__video-card${vm.ratio === '16:9' ? ' is-wide' : ''}`;
        const wrap = document.createElement('div');
        wrap.className = 'case-modal__video-wrap';
        wrap.appendChild(createSafeVideoEl(vm.asset, null, vm.title, { autoplay: false }));
        const meta = document.createElement('div');
        meta.className = 'case-modal__video-meta';
        meta.innerHTML = `<span></span><span class="case-modal__video-badge"></span>`;
        meta.children[0].textContent = vm.title;
        meta.children[1].textContent = `${vm.ratio} · ${vm.duration}`;
        card.append(wrap, meta);
        grid.appendChild(card);
      });
      container.append(label, grid);
    };

    const renderCase = idx => {
      currentIdx = ((idx % cases.length) + cases.length) % cases.length;
      const c = cases[currentIdx];
      pauseCaseVideos();

      if (chapterEl) chapterEl.textContent = `${c.chapter} / ${c.chapterName} · 专题 ${String(currentIdx + 1).padStart(2, '0')} / ${String(cases.length).padStart(2, '0')}`;
      if (titleEl) titleEl.textContent = c.title;
      if (metaEl) metaEl.textContent = c.summary;
      if (swatchesEl) {
        swatchesEl.replaceChildren(...(c.palette || []).map(hex => {
          const dot = document.createElement('span');
          dot.className = 'case-modal__swatch';
          dot.style.backgroundColor = hex;
          dot.title = hex;
          return dot;
        }));
      }

      const caseItems = (c.itemIds || []).map(id => itemById.get(id)).filter(Boolean);
      const tallItems = caseItems.filter(it => it.type === 'tall');
      const regularItems = caseItems.filter(it => it.type === 'image');

      if (c.caseStudy) {
        dialog.classList.add('is-case-study');
        if (shareBtn) {
          shareBtn.hidden = false;
          shareBtn.textContent = '复制案例链接';
        }
        if (tabsBar) {
          tabsBar.hidden = true;
          tabsBar.replaceChildren();
        }
        if (c.slug) {
          const targetHash = `#case/${c.slug}`;
          if (location.hash !== targetHash) history.replaceState(null, '', targetHash);
          trackCaseView(c.slug);
        }

        const cs = c.caseStudy;
        const container = document.createElement('article');
        container.className = 'cs-container';

        // C2: Unified A / B / C / D 4-Block Meta Header
        const abcd = cs.metaABCD || {};
        const abcdHeader = document.createElement('div');
        abcdHeader.className = 'cs-abcd-header';
        [
          ['A · 项目', abcd.project || c.title],
          ['B · 客户与行业', abcd.clientIndustry || ''],
          ['C · 我的角色', abcd.role || ''],
          ['D · 交付物与工具链', abcd.deliverablesTools || ''],
        ].forEach(([tag, val]) => {
          const cell = document.createElement('div');
          cell.className = 'cs-abcd-cell';
          const k = document.createElement('span');
          k.className = 'cs-abcd-cell__tag';
          k.textContent = tag;
          const v = document.createElement('span');
          v.className = 'cs-abcd-cell__val';
          v.textContent = val;
          cell.append(k, v);
          abcdHeader.appendChild(cell);
        });
        container.appendChild(abcdHeader);

        // Item 2: Client Background (<=120) & Scope Brief (<=60) below A/B/C/D meta header
        if (cs.clientBackground || cs.scopeBrief) {
          const briefGrid = document.createElement('div');
          briefGrid.className = 'cs-brief-grid';
          if (cs.clientBackground) {
            const bgCard = document.createElement('div');
            bgCard.className = 'cs-brief-card';
            bgCard.innerHTML = `<span class="cs-brief-card__label">客户背景</span><p class="cs-brief-card__text"></p>`;
            bgCard.querySelector('.cs-brief-card__text').textContent = cs.clientBackground;
            briefGrid.appendChild(bgCard);
          }
          if (cs.scopeBrief) {
            const scCard = document.createElement('div');
            scCard.className = 'cs-brief-card';
            scCard.innerHTML = `<span class="cs-brief-card__label">诉求与范围</span><p class="cs-brief-card__text"></p>`;
            scCard.querySelector('.cs-brief-card__text').textContent = cs.scopeBrief;
            briefGrid.appendChild(scCard);
          }
          container.appendChild(briefGrid);
        }

        const makeSection = (num, titleText) => {
          const sec = document.createElement('section');
          sec.className = 'cs-section';
          const head = document.createElement('div');
          head.className = 'cs-section__head';
          const numSpan = document.createElement('span');
          numSpan.className = 'cs-section__num';
          numSpan.textContent = num;
          const h3 = document.createElement('h3');
          h3.className = 'cs-section__title';
          h3.textContent = titleText;
          head.append(numSpan, h3);
          sec.appendChild(head);
          return sec;
        };

        // C5: Desktop Two-Column Case Layout (Left Info Rail + Right Single-Column Gallery)
        const splitBody = document.createElement('div');
        splitBody.className = 'cs-split-body';
        const leftCol = document.createElement('div');
        leftCol.className = 'cs-left-col';
        const rightCol = document.createElement('div');
        rightCol.className = 'cs-right-col';

        const hero = document.createElement('header');
        hero.className = 'cs-hero';
        const badgeEl = document.createElement('span');
        badgeEl.className = 'cs-badge';
        badgeEl.textContent = cs.badge || c.subtitle;
        const onelinerEl = document.createElement('p');
        onelinerEl.className = 'cs-oneliner';
        onelinerEl.textContent = cs.oneliner;
        const metaGrid = document.createElement('div');
        metaGrid.className = 'cs-meta-grid';
        (cs.meta || []).forEach(m => {
          const box = document.createElement('div');
          box.className = 'cs-meta-item';
          const k = document.createElement('span');
          k.className = 'cs-meta-item__k';
          k.textContent = m.label;
          const v = document.createElement('span');
          v.className = 'cs-meta-item__v';
          v.textContent = m.value;
          box.append(k, v);
          metaGrid.appendChild(box);
        });
        hero.append(badgeEl, onelinerEl, metaGrid);
        leftCol.appendChild(hero);

        const s1 = makeSection('01', '问题');
        const p1 = document.createElement('p');
        p1.className = 'cs-body';
        p1.textContent = cs.problem;
        s1.appendChild(p1);
        leftCol.appendChild(s1);

        const s2 = makeSection('02', '我的关键决策');
        const dGrid = document.createElement('div');
        dGrid.className = 'cs-decisions-grid';
        (cs.decisions || []).forEach(d => {
          const card = document.createElement('div');
          card.className = 'cs-decision';
          const dn = document.createElement('span');
          dn.className = 'cs-decision__num';
          dn.textContent = `DECISION ${d.num}`;
          const dt = document.createElement('h4');
          dt.className = 'cs-decision__title';
          dt.textContent = d.title;
          const db = document.createElement('p');
          db.className = 'cs-decision__body';
          db.textContent = d.body;
          card.append(dn, dt, db);
          dGrid.appendChild(card);
        });
        s2.appendChild(dGrid);
        leftCol.appendChild(s2);

        const s3 = makeSection('03', '过程与工艺链路');
        const p3 = document.createElement('p');
        p3.className = 'cs-body';
        p3.textContent = cs.process;
        s3.appendChild(p3);
        if (cs.craftPipeline?.length) {
          const pipe = document.createElement('div');
          pipe.className = 'cs-pipeline';
          cs.craftPipeline.forEach(st => {
            const box = document.createElement('div');
            box.className = 'cs-pipe-step';
            box.innerHTML = `<div class="cs-pipe-step__head"><span class="cs-pipe-step__num"></span><strong class="cs-pipe-step__title"></strong></div><p class="cs-pipe-step__detail"></p>`;
            box.querySelector('.cs-pipe-step__num').textContent = st.step;
            box.querySelector('.cs-pipe-step__title').textContent = st.title;
            box.querySelector('.cs-pipe-step__detail').textContent = st.detail;
            pipe.appendChild(box);
          });
          s3.appendChild(pipe);
        }
        if (cs.processNote) {
          const note = document.createElement('p');
          note.className = 'cs-note';
          note.textContent = cs.processNote;
          s3.appendChild(note);
        }
        leftCol.appendChild(s3);

        // B2: Collab Boundary + AIGC Disclosure Dual Cards
        if (cs.collabBoundary || cs.aigcDisclosure) {
          const dualSec = makeSection('B2', '我的角色与协作边界 / AIGC 使用标注');
          const dualGrid = document.createElement('div');
          dualGrid.className = 'cs-dual-grid';
          if (cs.collabBoundary) {
            const cCard = document.createElement('div');
            cCard.className = 'cs-subcard';
            cCard.innerHTML = `<h4 class="cs-subcard__title">我的主导职责 &amp; 团队协作边界</h4><ul></ul>`;
            const ulB = cCard.querySelector('ul');
            (cs.collabBoundary.myRole || []).forEach(txt => {
              const li = document.createElement('li');
              li.textContent = `主导：${txt}`;
              ulB.appendChild(li);
            });
            (cs.collabBoundary.collab || []).forEach(txt => {
              const li = document.createElement('li');
              li.textContent = `协同：${txt}`;
              ulB.appendChild(li);
            });
            dualGrid.appendChild(cCard);
          }
          if (cs.aigcDisclosure) {
            const aCard = document.createElement('div');
            aCard.className = 'cs-subcard';
            aCard.innerHTML = `<h4 class="cs-subcard__title">AIGC 使用与人工精修边界</h4><p></p><p></p>`;
            aCard.querySelectorAll('p')[0].textContent = `AIGC 辅助：${cs.aigcDisclosure.aiScope}`;
            aCard.querySelectorAll('p')[1].textContent = `人工定稿：${cs.aigcDisclosure.humanScope}`;
            dualGrid.appendChild(aCard);
          }
          dualSec.appendChild(dualGrid);
          leftCol.appendChild(dualSec);
        }

        // B2 + C3: Design System Trio (Palette Interactive Cards + 3-Row Typography + Logo Safe Zone)
        if (cs.paletteSpec || cs.typographySpec || cs.logoSpec) {
          const sysSec = makeSection('SPEC', '视觉规范三件套（色卡 / 字体账 / Logo 净空）');
          if (cs.paletteSpec?.length) {
            const palGrid = document.createElement('div');
            palGrid.className = 'cs-palette-grid';
            cs.paletteSpec.forEach(sw => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'cs-swatch-card';
              const isValidHex = /^#[0-9a-f]{3,6}$/i.test(sw.hex);
              btn.innerHTML = `<div class="cs-swatch-card__chip"></div><div class="cs-swatch-card__meta"><span class="cs-swatch-card__hex"></span><span class="cs-swatch-card__role"></span></div>`;
              if (isValidHex) btn.querySelector('.cs-swatch-card__chip').style.background = sw.hex;
              btn.querySelector('.cs-swatch-card__hex').textContent = sw.hex;
              btn.querySelector('.cs-swatch-card__role').textContent = sw.label || sw.role;
              btn.addEventListener('click', async () => {
                if (!isValidHex) {
                  showPortfolioToast('色值待真实吸色核对 (#TODO)');
                  return;
                }
                let ok = false;
                try { await navigator.clipboard.writeText(sw.hex); ok = true; } catch {}
                showPortfolioToast(ok ? `已复制色值 ${sw.hex}` : `色值 ${sw.hex}`);
              });
              palGrid.appendChild(btn);
            });
            sysSec.appendChild(palGrid);
          }
          if (cs.typographySpec?.length) {
            const tTable = document.createElement('div');
            tTable.className = 'cs-type-table';
            cs.typographySpec.forEach(tr => {
              const row = document.createElement('div');
              row.className = 'cs-type-row';
              row.innerHTML = `<strong></strong><span></span><span></span>`;
              row.children[0].textContent = tr.slot;
              row.children[1].textContent = `${tr.original}（${tr.relation}）`;
              row.children[2].textContent = `商用替代：${tr.alt}`;
              tTable.appendChild(row);
            });
            sysSec.appendChild(tTable);
          }
          if (cs.logoSpec) {
            const lBox = document.createElement('div');
            lBox.className = 'cs-logo-zone';
            lBox.innerHTML = `<div class="cs-logo-zone__box"><strong>Logo 净空与使用禁区示意</strong><span>${cs.logoSpec.minClear}</span></div><p class="cs-logo-zone__rules"></p>`;
            lBox.querySelector('.cs-logo-zone__rules').textContent = cs.logoSpec.rules;
            sysSec.appendChild(lBox);
          }
          leftCol.appendChild(sysSec);
        }

        const s4 = makeSection('04', '结果');
        const ul = document.createElement('ul');
        ul.className = 'cs-results-list';
        (cs.results || []).forEach(r => {
          const li = document.createElement('li');
          li.textContent = r;
          ul.appendChild(li);
        });
        s4.appendChild(ul);
        if (cs.resultNote) {
          const rNote = document.createElement('p');
          rNote.className = 'cs-note';
          rNote.textContent = cs.resultNote;
          s4.appendChild(rNote);
        }
        leftCol.appendChild(s4);

        // Right Single-Column Gallery (C1 Before/After Slider, B4 Huajing Carousel, Full-Res Works)
        if (cs.beforeAfter) {
          const ba = cs.beforeAfter;
          const bItem = itemById.get(ba.beforeItemId);
          const aItem = itemById.get(ba.afterItemId);
          const bUrl = (bItem && (getFullTileUrls(bItem)[0] || getThumbUrl(bItem))) || '';
          const aUrl = (aItem && (getFullTileUrls(aItem)[0] || getThumbUrl(aItem))) || '';
          if (bUrl && aUrl) {
            const baCard = document.createElement('section');
            baCard.className = 'cs-ba-card';
            baCard.innerHTML = `
              <div class="cs-ba-head"><h4 class="cs-ba-title"></h4><span class="case-modal__art-hint">拖动滑块对比 ⇄</span></div>
              <div class="cs-ba-stage">
                <img class="cs-ba-before" alt=""/>
                <div class="cs-ba-after-wrap"><img class="cs-ba-after" alt=""/></div>
                <span class="cs-ba-tag is-before"></span>
                <span class="cs-ba-tag is-after"></span>
                <div class="cs-ba-divider"></div>
                <div class="cs-ba-handle">⇄</div>
              </div>
              <input class="cs-ba-range" type="range" min="5" max="95" value="50" aria-label="对比滑块"/>
              <p class="cs-pipe-step__detail"></p>
            `;
            baCard.querySelector('.cs-ba-title').textContent = ba.title;
            baCard.querySelector('.cs-ba-before').src = bUrl;
            baCard.querySelector('.cs-ba-before').alt = ba.beforeLabel;
            baCard.querySelector('.cs-ba-after').src = aUrl;
            baCard.querySelector('.cs-ba-after').alt = ba.afterLabel;
            baCard.querySelector('.is-before').textContent = ba.beforeLabel;
            baCard.querySelector('.is-after').textContent = ba.afterLabel;
            baCard.querySelector('.cs-pipe-step__detail').textContent = ba.note || '';
            const stage = baCard.querySelector('.cs-ba-stage');
            const range = baCard.querySelector('.cs-ba-range');
            range.addEventListener('input', () => { stage.style.setProperty('--ba-pos', `${range.value}%`); });
            rightCol.appendChild(baCard);
          }
        }

        if (cs.isHuajing && c.huajingModules?.length) {
          const hjMods = document.createElement('div');
          hjMods.className = 'cs-hj-modules';
          c.huajingModules.forEach(mod => {
            const card = document.createElement('section');
            card.className = 'cs-hj-mod';
            card.innerHTML = `
              <div class="cs-hj-mod__head">
                <div class="cs-hj-mod__title-wrap">
                  <span class="cs-hj-mod__num"></span>
                  <h4 class="cs-hj-mod__title"></h4>
                </div>
              </div>
              <div class="cs-hj-mod__media"></div>
              <p class="cs-hj-mod__summary"></p>
              <p class="cs-hj-mod__todo"></p>
            `;
            card.querySelector('.cs-hj-mod__num').textContent = mod.num || '';
            card.querySelector('.cs-hj-mod__title').textContent = mod.title || '';
            if (mod.aspect) card.querySelector('.cs-hj-mod__media').style.aspectRatio = mod.aspect;
            const mediaHost = card.querySelector('.cs-hj-mod__media');
            const isVid = mod.mediaType === 'video' || /\.mp4$/i.test(mod.src || '');
            if (isVid) {
              const v = document.createElement('video');
              v.src = mod.src;
              if (mod.poster) v.poster = mod.poster;
              v.muted = true;
              v.playsInline = true;
              v.controls = true;
              v.preload = 'metadata';
              mediaHost.appendChild(v);
            } else {
              const img = document.createElement('img');
              img.src = mod.src;
              img.alt = `${mod.num || ''} ${mod.title || ''}`.trim();
              img.loading = 'lazy';
              img.decoding = 'async';
              mediaHost.appendChild(img);
            }
            card.querySelector('.cs-hj-mod__summary').textContent = mod.summary || '';
            const todoEl = card.querySelector('.cs-hj-mod__todo');
            if (mod.todo) todoEl.textContent = mod.todo;
            else todoEl.remove();
            hjMods.appendChild(card);
          });
          rightCol.appendChild(hjMods);
        }

        if (!cs.isHuajing || regularItems.length || tallItems.length) {
          const s5 = makeSection('05', '全套图（右栏单列原图）');
          if (cs.galleryNote) {
            const gDesc = document.createElement('p');
            gDesc.className = 'cs-body';
            gDesc.textContent = cs.galleryNote;
            s5.appendChild(gDesc);
          }
          const gWrap = document.createElement('div');
          gWrap.className = 'cs-gallery-wrap';
          if (regularItems.length) renderGalleryGrid(gWrap, regularItems, `${c.title} · 主视觉与物料原图`);
          tallItems.forEach(it => renderTallItem(gWrap, it));
          s5.appendChild(gWrap);
          rightCol.appendChild(s5);
        }

        splitBody.append(leftCol, rightCol);
        container.appendChild(splitBody);

        // C4: Sticky Bottom CTA Bar inside Case Modal
        const prevCase = cases[(currentIdx - 1 + cases.length) % cases.length];
        const nextCase = cases[(currentIdx + 1) % cases.length];
        const stickyCta = document.createElement('div');
        stickyCta.className = 'case-sticky-cta';
        stickyCta.innerHTML = `
          <div class="case-sticky-cta__left">
            <button type="button" class="case-modal__next" data-sticky-book="">${cs.isHuajing ? '预约实机演示（电话/微信） ↗' : '预约沟通 / 聊聊需求 ↗'}</button>
            <a class="case-modal__btn case-modal__btn--accent" href="./assets/tanweihua-resume.pdf" download="谭伟华-高级视觉设计师-简历.pdf" target="_blank" rel="noopener" data-umami-event="resume-download">下载简历 PDF ↓</a>
          </div>
          <div class="case-sticky-cta__right">
            <button type="button" class="case-modal__btn" data-sticky-prev="">← ${prevCase.title}</button>
            <button type="button" class="case-modal__btn" data-sticky-next="">${nextCase.title} →</button>
          </div>
        `;
        stickyCta.querySelector('[data-sticky-book]').addEventListener('click', () => { closeCase(); openContactSheet(); });
        stickyCta.querySelector('[data-sticky-prev]').addEventListener('click', () => renderCase(currentIdx - 1));
        stickyCta.querySelector('[data-sticky-next]').addEventListener('click', () => renderCase(currentIdx + 1));
        container.appendChild(stickyCta);

        activeMode = 'case-study';
        contentHost?.replaceChildren(container);
        if (viewport) {
          viewport.scrollTop = 0;
          requestAnimationFrame(() => { if (viewport) viewport.scrollTop = 0; });
        }
        topBtn?.classList.remove('is-visible');
        if (fNextBtn) fNextBtn.textContent = `下一个专题：${nextCase.title} →`;
        return;
      }

      lastTrackedCaseSlug = '';
      dialog.classList.remove('is-case-study');
      if (shareBtn) shareBtn.hidden = true;
      if (location.hash.startsWith('#case/')) {
        history.replaceState(null, '', location.pathname + location.search);
      }

      // Build smart sub-tabs when case has videos or multiple tall pages (or tall + regular)
      const tabSpecs = [];
      if (c.hasAigcVideos) {
        tabSpecs.push({ key: 'videos', label: `AIGC 短视频 (${(META.videosMeta || []).length})` });
        tabSpecs.push({ key: 'gallery', label: `AIGC 生图与精修 (${regularItems.length})` });
      } else if (tallItems.length > 0) {
        tallItems.forEach((it, ti) => {
          tabSpecs.push({ key: `tall:${ti}`, label: it.title });
        });
        if (regularItems.length > 0) {
          tabSpecs.push({ key: 'gallery', label: `配套原图画廊 (${regularItems.length})` });
        }
      }

      const activateTab = key => {
        activeMode = key;
        pauseCaseVideos();
        if (tabsBar) {
          tabsBar.querySelectorAll('.case-modal__tab').forEach(b => {
            b.classList.toggle('is-active', b.dataset.tabKey === key);
          });
        }
        const frag = document.createDocumentFragment();
        if (key === 'videos') {
          renderVideosGrid(frag);
        } else if (key === 'gallery') {
          renderGalleryGrid(frag, regularItems, `${c.title} · 高清原图`);
        } else if (key.startsWith('tall:')) {
          const ti = Number(key.slice(5));
          if (tallItems[ti]) renderTallItem(frag, tallItems[ti]);
        } else {
          // Default pure gallery case (no tall pages, no videos)
          renderGalleryGrid(frag, regularItems, `${c.title} · 精选原图`);
        }
        contentHost?.replaceChildren(frag);
        if (viewport) {
          viewport.scrollTop = 0;
          requestAnimationFrame(() => { if (viewport) viewport.scrollTop = 0; });
        }
        topBtn?.classList.remove('is-visible');
      };

      if (tabsBar) {
        if (tabSpecs.length > 1) {
          tabsBar.hidden = false;
          tabsBar.replaceChildren(...tabSpecs.map(spec => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'case-modal__tab';
            b.dataset.tabKey = spec.key;
            b.textContent = spec.label;
            b.addEventListener('click', () => activateTab(spec.key));
            return b;
          }));
          activateTab(tabSpecs[0].key);
        } else {
          tabsBar.hidden = true;
          tabsBar.replaceChildren();
          activateTab(tabSpecs[0]?.key || 'all');
        }
      }

      const nextCase = cases[(currentIdx + 1) % cases.length];
      if (fNextBtn) fNextBtn.textContent = `下一个专题：${nextCase.title} →`;
    };

    const dragHandle = dialog.querySelector('[data-dialog-drag]');
    const dialogHeader = dialog.querySelector('.case-modal__header');
    let lastTriggerEl = null;
    let isClosingAnim = false;
    const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const getMorphDelta = (triggerEl, targetRect) => {
      if (!triggerEl?.getBoundingClientRect) return null;
      const tr = triggerEl.getBoundingClientRect();
      if (!tr.width || !tr.height || !targetRect.width || !targetRect.height) return null;
      const dx = (tr.left + tr.width / 2) - (targetRect.left + targetRect.width / 2);
      const dy = (tr.top + tr.height / 2) - (targetRect.top + targetRect.height / 2);
      const sx = Math.max(0.18, Math.min(0.96, tr.width / targetRect.width));
      const sy = Math.max(0.18, Math.min(0.96, tr.height / targetRect.height));
      return { dx, dy, sx, sy };
    };

    const openCase = (index, triggerEl) => {
      if (!cases.length || isClosingAnim) return;
      renderCase(Number(index) || 0);
      if (!dialog.open) {
        opener = document.activeElement;
        lastTriggerEl = triggerEl || opener;
        lockScroll('project', true);
        dialog.showModal();
        closeBtn?.focus({ preventScroll: true });
        if (!prefersReducedMotion() && typeof dialog.animate === 'function') {
          if (window.innerWidth < 768) {
            dialog.animate(
              [{ transform: 'translateY(100%)', opacity: 0.7 }, { transform: 'translateY(0)', opacity: 1 }],
              { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }
            );
          } else {
            const dlgRect = dialog.getBoundingClientRect();
            const delta = getMorphDelta(lastTriggerEl, dlgRect);
            if (delta) {
              dialog.animate(
                [
                  { transform: `translate(${delta.dx}px, ${delta.dy}px) scale(${delta.sx}, ${delta.sy})`, opacity: 0.25 },
                  { transform: 'translate(0px, 0px) scale(1, 1)', opacity: 1 },
                ],
                { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }
              );
            }
          }
        }
      }
    };

    const closeCase = () => {
      if (!dialog.open || isClosingAnim) return;
      pauseCaseVideos();
      if (prefersReducedMotion() || typeof dialog.animate !== 'function') {
        dialog.close();
        return;
      }
      isClosingAnim = true;
      const finishClose = () => {
        isClosingAnim = false;
        dialog.style.transform = '';
        if (dialog.open) dialog.close();
      };
      if (window.innerWidth < 768) {
        const anim = dialog.animate(
          [{ transform: dialog.style.transform || 'translateY(0)', opacity: 1 }, { transform: 'translateY(100%)', opacity: 0.6 }],
          { duration: 260, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'both' }
        );
        anim.onfinish = finishClose;
        anim.oncancel = finishClose;
      } else {
        const dlgRect = dialog.getBoundingClientRect();
        const delta = getMorphDelta(lastTriggerEl?.isConnected ? lastTriggerEl : opener, dlgRect);
        if (delta) {
          const anim = dialog.animate(
            [
              { transform: 'translate(0px, 0px) scale(1, 1)', opacity: 1 },
              { transform: `translate(${delta.dx}px, ${delta.dy}px) scale(${delta.sx}, ${delta.sy})`, opacity: 0.15 },
            ],
            { duration: 280, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' }
          );
          anim.onfinish = finishClose;
          anim.oncancel = finishClose;
        } else {
          isClosingAnim = false;
          dialog.close();
        }
      }
    };

    // Mobile (<768px) pull-down drag handle gesture to close bottom sheet
    [dragHandle, dialogHeader].forEach(zone => {
      if (!zone) return;
      let dragStartY = 0;
      let dragging = false;
      let currentDy = 0;
      zone.addEventListener('pointerdown', e => {
        if (window.innerWidth >= 768 || !dialog.open) return;
        if (zone === dialogHeader && e.target.closest('button, a')) return;
        dragStartY = e.clientY;
        currentDy = 0;
        dragging = true;
        try { zone.setPointerCapture(e.pointerId); } catch {}
      });
      zone.addEventListener('pointermove', e => {
        if (!dragging) return;
        currentDy = Math.max(0, e.clientY - dragStartY);
        dialog.style.transform = `translateY(${currentDy}px)`;
      });
      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        if (currentDy > 90) {
          closeCase();
        } else {
          const from = dialog.style.transform || 'translateY(0)';
          dialog.style.transform = '';
          if (currentDy > 4 && typeof dialog.animate === 'function') {
            dialog.animate([{ transform: from }, { transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' });
          }
        }
        currentDy = 0;
      };
      zone.addEventListener('pointerup', endDrag);
      zone.addEventListener('pointercancel', endDrag);
    });

    const jumpToCat = () => {
      const cat = cases[currentIdx]?.archiveCat;
      closeCase();
      if (cat) window.__jumpToArchiveCategory?.(cat);
    };

    const SLUG_ALIASES = {
      changlong: 'chimelong',
      yinghuang: 'emperor-lion',
    };
    const normalizeCaseSlug = raw => {
      const cleaned = decodeURIComponent(String(raw || '')).trim().toLowerCase().replace(/^\/+|\/+$/g, '');
      return SLUG_ALIASES[cleaned] || cleaned;
    };

    window.__openProjectDialog = openCase;
    window.__openCaseBySlug = (slug, triggerEl) => {
      const target = normalizeCaseSlug(slug);
      const idx = cases.findIndex(cs => cs.slug === target);
      if (idx >= 0) openCase(idx, triggerEl);
    };
    shareBtn?.addEventListener('click', async () => {
      const c = cases[currentIdx];
      if (!c?.slug) return;
      const shareUrl = `${location.origin}${location.pathname}#case/${c.slug}`;
      let copied = false;
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch {
        const field = document.createElement('textarea');
        field.value = shareUrl;
        field.setAttribute('readonly', '');
        field.style.cssText = 'position:fixed;top:-200px;left:-200px;opacity:0';
        (dialog.open ? dialog : document.body).append(field);
        field.select();
        try { copied = document.execCommand('copy'); } catch {}
        field.remove();
      }
      shareBtn.textContent = copied ? '已复制案例链接' : `#case/${c.slug}`;
      showPortfolioToast(copied ? '已复制案例链接' : `已定位案例链接 #case/${c.slug}`);
      setTimeout(() => { shareBtn.textContent = '复制案例链接'; }, 2000);
    });
    prevBtn?.addEventListener('click', () => renderCase(currentIdx - 1));
    nextBtn?.addEventListener('click', () => renderCase(currentIdx + 1));
    fNextBtn?.addEventListener('click', () => renderCase(currentIdx + 1));
    jumpBtn?.addEventListener('click', jumpToCat);
    fJumpBtn?.addEventListener('click', jumpToCat);
    closeBtn?.addEventListener('click', closeCase);
    topBtn?.addEventListener('click', () => viewport?.scrollTo({ top: 0, behavior: 'smooth' }));
    isolateModalScroll(viewport);
    viewport?.addEventListener('scroll', () => {
      topBtn?.classList.toggle('is-visible', activeMode !== 'videos' && viewport.scrollTop > 520);
    }, { passive: true });

    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeCase();
    });
    dialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); renderCase(currentIdx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); renderCase(currentIdx + 1); }
    });
    dialog.addEventListener('close', () => {
      pauseCaseVideos();
      lockScroll('project', false);
      lastTrackedCaseSlug = '';
      if (location.hash.startsWith('#case/')) {
        history.replaceState(null, '', location.pathname + location.search);
      }
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      opener = null;
    });

    const entry = document.querySelector('[data-project-entry]');
    const carousel = document.querySelector('[data-glass-carousel]');
    const lookbookKindEl = document.querySelector('[data-lookbook-kind]');
    const lookbookBadgeEl = document.querySelector('[data-lookbook-result]');
    const lookbookCaseTitleEls = [...document.querySelectorAll('[data-lookbook-case-title]')];
    const lookbookCountEl = document.querySelector('[data-lookbook-count]');
    const lookbookCardsHost = document.querySelector('[data-lookbook-cards]');

    const renderLookbookRail = activeIndex => {
      const c = cases[Number(activeIndex) || 0];
      if (!c) return;
      if (lookbookKindEl) {
        const isDeep = Boolean(c.caseStudy);
        lookbookKindEl.textContent = isDeep ? '深度案例 · FULL CASE' : '精选图集 · GALLERY';
        lookbookKindEl.classList.toggle('is-deep', isDeep);
      }
      if (lookbookBadgeEl) {
        lookbookBadgeEl.textContent = c.resultBadge || c.summary;
        if (c.badgeScope) lookbookBadgeEl.setAttribute('data-scope', c.badgeScope);
        else lookbookBadgeEl.removeAttribute('data-scope');
      }
      lookbookCaseTitleEls.forEach(el => {
        el.textContent = c.title;
      });
      if (!lookbookCardsHost) return;

      const idxNum = Number(activeIndex) || 0;
      const picked = (c.itemIds || [])
        .map(id => itemById.get(id))
        .filter(Boolean)
        .slice(0, 3);

      const attachClassifiedCard = (title, src, fallbackW, fallbackH, onClick) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lookbook-slice-card';
        btn.innerHTML =
          '<div class="lookbook-slice-card__frame">' +
          '<div class="lookbook-slice-card__viewport">' +
          '<img alt="" loading="eager" decoding="async"/>' +
          '<span class="lookbook-slice-card__fade" aria-hidden="true"></span>' +
          '</div>' +
          '<span class="lookbook-slice-card__long-badge" hidden="">长图</span>' +
          '</div>' +
          '<div class="lookbook-slice-card__meta">' +
          '<span class="lookbook-slice-card__title"></span>' +
          '<span class="lookbook-slice-card__action">查看大图 ↗</span>' +
          '</div>';
        const frame = btn.querySelector('.lookbook-slice-card__frame');
        const img = btn.querySelector('img');
        const longBadge = btn.querySelector('.lookbook-slice-card__long-badge');
        btn.querySelector('.lookbook-slice-card__title').textContent = title;

        const classifyFrame = (wHint, hHint) => {
          const nw = img.naturalWidth || wHint || 0;
          const nh = img.naturalHeight || hHint || 0;
          const isLong = nw > 0 && (nh / nw) > 1.65;
          frame.classList.toggle('is-long', isLong);
          frame.classList.toggle('is-portrait', !isLong);
          longBadge.hidden = !isLong;
        };

        classifyFrame(fallbackW, fallbackH);
        img.addEventListener('load', () => classifyFrame(fallbackW, fallbackH), { once: true });
        img.src = src;
        if (img.complete && img.naturalWidth > 0) classifyFrame(fallbackW, fallbackH);

        btn.addEventListener('click', () => onClick(btn));
        return btn;
      };

      const cards = [];
      if (c.caseStudy?.isHuajing && c.huajingSlides?.length) {
        c.huajingSlides.slice(0, 3).forEach(sl => {
          cards.push(attachClassifiedCard(sl.label, sl.src, 0, 0, btn => openCase(idxNum, btn)));
        });
      } else {
        picked.forEach(item => {
          const isTallSource = Number(item.w) > 0 && (Number(item.h) / Number(item.w)) > 1.65 && Number(item.tileCount || 0) >= 1;
          const cardSrc = isTallSource ? `./assets/full/${item.id}-0.webp` : getThumbUrl(item);
          cards.push(
            attachClassifiedCard(
              item.title,
              cardSrc,
              Number(item.w) || 0,
              Number(item.h) || 0,
              () => openLightboxList(picked, picked.indexOf(item))
            )
          );
        });
      }
      if (lookbookCountEl) {
        lookbookCountEl.textContent = `(${String(cards.length).padStart(2, '0')})`;
      }
      lookbookCardsHost.replaceChildren(...cards);
    };

    const captionEl = document.querySelector('.glass-carousel__caption');
    const isLightBgHex = hex => {
      const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '').trim());
      if (!m) return false;
      const n = parseInt(m[1], 16);
      const toLin = v => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      const lum = 0.2126 * toLin((n >> 16) & 255) + 0.7152 * toLin((n >> 8) & 255) + 0.0722 * toLin(n & 255);
      return lum > 0.35;
    };

    const syncEntryLabel = () => {
      if (!entry || !carousel) return;
      const activeIdx = Number(carousel.dataset.activeIndex || 0);
      const c = cases[activeIdx];
      const label = c?.caseStudy ? '查看案例' : '查看原图';
      entry.innerHTML = `${label}<span aria-hidden="true">↗</span>`;
      const activeItemEl = carousel.querySelector(`.glass-carousel__item[data-project-index="${activeIdx}"]`);
      captionEl?.classList.toggle('is-light-bg', isLightBgHex(activeItemEl?.dataset.cardBg));
      renderLookbookRail(activeIdx);
    };
    if (entry && carousel) {
      entry.addEventListener('click', () => {
        const activeIdx = Number(carousel.dataset.activeIndex || 0);
        const activeCard = carousel.querySelector(`.glass-carousel__item[data-project-index="${activeIdx}"]`) || entry;
        openCase(activeIdx, activeCard);
      });
      new MutationObserver(syncEntryLabel).observe(carousel, { attributes: true, attributeFilter: ['data-active-index'] });
      syncEntryLabel();
    }

    document.querySelectorAll('[data-case-slug]').forEach(el => {
      el.addEventListener('click', e => {
        e.preventDefault();
        window.__openCaseBySlug(el.dataset.caseSlug, el);
      });
    });

    const checkHashRoute = () => {
      if (location.hash.startsWith('#case/')) {
        const slug = location.hash.slice(6).trim();
        if (slug) window.__openCaseBySlug(slug);
      }
    };
    window.addEventListener('hashchange', checkHashRoute);
    checkHashRoute();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupCaseDialog, { once: true });
  else setupCaseDialog();

  /* --- 4. Quick Contact Sheet Dialog (#contact-sheet) --- */
  const contactSheet = document.getElementById('contact-sheet');
  const hydrateQrSrc = img => {
    if (img && !img.getAttribute('src') && img.dataset.qrSrc) img.src = img.dataset.qrSrc;
  };
  const openContactSheet = () => {
    if (!contactSheet || typeof contactSheet.showModal !== 'function') return;
    hydrateQrSrc(contactSheet.querySelector('.contact-sheet__qr-img'));
    if (!contactSheet.open) {
      lockScroll('contact', true);
      contactSheet.showModal();
    }
  };
  const closeContactSheet = () => {
    if (contactSheet?.open) contactSheet.close();
  };
  document.querySelectorAll('[data-open-contact]').forEach(btn => {
    btn.addEventListener('click', openContactSheet);
  });
  contactSheet?.querySelector('[data-contact-close]')?.addEventListener('click', closeContactSheet);
  contactSheet?.addEventListener('click', e => {
    if (e.target !== contactSheet) return;
    const r = contactSheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeContactSheet();
  });
  contactSheet?.addEventListener('close', () => lockScroll('contact', false));

  /* --- 5. WeChat QR Fullscreen Zoom Lightbox (#qr-zoom-dialog) --- */
  const qrImg = contactSheet?.querySelector('.contact-sheet__qr-img');
  const qrZoomDialog = document.getElementById('qr-zoom-dialog');
  const openQrZoom = () => {
    if (!qrZoomDialog || typeof qrZoomDialog.showModal !== 'function' || qrImg?.hidden) return;
    hydrateQrSrc(qrZoomDialog.querySelector('.qr-zoom-dialog__img'));
    if (!qrZoomDialog.open) qrZoomDialog.showModal();
  };
  qrImg?.addEventListener('click', openQrZoom);
  qrImg?.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openQrZoom();
    }
  });
  qrZoomDialog?.addEventListener('click', () => {
    if (qrZoomDialog.open) qrZoomDialog.close();
  });
})();
