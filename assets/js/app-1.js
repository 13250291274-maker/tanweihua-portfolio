
/* Compatibility routines for an HTML file opened directly from disk. */
(() => {
  const assets = window.__PORTFOLIO_ASSETS;
  document.querySelectorAll('[data-player-src]').forEach(el => {
    const key = el.dataset.videoAsset;
    if (key && assets[key]) el.dataset.playerSrc = assets[key];
    else el.removeAttribute('data-player-src');
    const coverImg = el.querySelector('img[data-portable-asset]');
    const posterUrl = coverImg ? assets[coverImg.dataset.portableAsset] : '';
    if (posterUrl) el.dataset.playerPoster = posterUrl;
    el.dataset.playerLabel = el.nextElementSibling?.textContent.trim() || 'AIGC Showcase';
  });
  document.querySelectorAll('img[data-portable-asset]').forEach(img => {
    if (img.loading === 'lazy' && img.closest('picture')) return;
    img.src = assets[img.dataset.portableAsset] || img.getAttribute('src') || '';
    img.removeAttribute('srcset');
  });
  document.querySelector('[data-sequence-canvas]').dataset.staticSrc = assets['ezgif-frame-001.jpg'];
  document.querySelector('.nav-button:not(.is-menu)').setAttribute('aria-label', '返回顶部');
  const menu = document.querySelector('.nav-button.is-menu');
  menu.setAttribute('role', 'button');
  menu.setAttribute('aria-controls', 'portfolio-menu');
  document.querySelector('.navbar-link-wrapper').id = 'portfolio-menu';
  menu.addEventListener('keydown', e => {
    if (e.key === ' ') { e.preventDefault(); menu.click(); }
  });

window.__initFallbackCarousel = () => {
  const root = document.querySelector('[data-glass-carousel]');
  if (!root) return;
  if (root._portfolioFallbackCleanup) return root._portfolioFallbackCleanup;
  const list = root.querySelector('[data-glass-carousel-list]');
  const items = [...root.querySelectorAll('[data-glass-carousel-item]')];
  if (!list || !items.length) return;
  const total = items.length;
  const caption = root.querySelector('[data-caption-inner]') || root.querySelector('[data-glass-carousel-caption]');
  const counter = root.querySelector('[data-glass-carousel-counter]');
  const entry = root.querySelector('[data-project-entry]');
  const query = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const on = (target, type, listener, options = {}) => target?.addEventListener(type, listener, { ...options, signal: controller.signal });
  const original = new Map([root, list].map(el => [el, new Map(['tabindex', 'role', 'aria-label', 'aria-roledescription'].map(name => [name, el.getAttribute(name)]))]));
  let index = -1, pointer = null, moved = false, visible = false;
  let startX = 0, startLeft = 0, lastX = 0, lastTime = 0, velocity = 0, timer = 0;
  let captionAnimation = null;
  root.classList.add('is-fallback');
  root.dataset.glassCarousel = 'fallback';
  root.tabIndex = 0;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-roledescription', '轮播');
  root.setAttribute('aria-label', '作品轮播，可滑动或使用左右方向键浏览，按回车查看案例。');
  list.tabIndex = 0;
  list.setAttribute('aria-label', '作品轮播，可滑动或使用左右方向键浏览。');

  const nearest = left => {
    const center = left + list.clientWidth / 2;
    let next = 0, distance = Infinity;
    items.forEach((item, i) => {
      const delta = Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
      if (delta < distance) { distance = delta; next = i; }
    });
    return next;
  };
  const syncVideos = () => items.forEach((item, i) => {
    item.querySelector('[data-bunny-background-init]')?._setBunnyVisible?.(visible && !document.hidden && Math.abs(i - index) < 2);
  });
  const sync = () => {
    const next = nearest(list.scrollLeft);
    if (next !== index) {
      index = next;
      root.dataset.activeIndex = String(index);
      if (counter) counter.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      const content = items[index].querySelector('[data-glass-carousel-content]');
      const name = content?.querySelector('h3')?.textContent.trim();
      if (entry && name) entry.setAttribute('aria-label', `查看案例: ${name}`);
      if (caption && content) {
        captionAnimation?.cancel();
        const clone = content.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        clone.style.visibility = 'visible'; clone.style.bottom = 'auto';
        caption.replaceChildren(clone);
        if (!query.matches && caption.animate) captionAnimation = caption.animate([
          { opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }
        ], { duration: 300, easing: 'cubic-bezier(.22,.61,.36,1)' });
      }
      items.forEach((item, i) => item.setAttribute('aria-label', `第 ${i + 1} 个案例，共 ${total} 个`));
    }
    syncVideos();
  };
  const go = (i, behavior = query.matches ? 'instant' : 'smooth') => {
    const item = items[((i % total) + total) % total];
    list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior });
  };
  const onKey = event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault(); go(index + (event.key === 'ArrowRight' ? 1 : -1));
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); go(event.key === 'Home' ? 0 : total - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault(); window.__openProjectDialog?.(Math.max(0, index));
    }
  };
  on(list, 'keydown', onKey);
  on(root, 'keydown', event => { if (event.target === root) onKey(event); });
  on(root.querySelector('[data-carousel-prev]'), 'click', () => go(index - 1));
  on(root.querySelector('[data-carousel-next]'), 'click', () => go(index + 1));
  on(list, 'scroll', () => {
    sync(); clearTimeout(timer); timer = setTimeout(sync, 120);
  }, { passive: true });
  on(list, 'pointerdown', event => {
    if (event.pointerType !== 'mouse') { moved = false; return; }
    if (event.button !== 0) return;
    pointer = event.pointerId; moved = false; velocity = 0;
    startX = lastX = event.clientX; startLeft = list.scrollLeft; lastTime = performance.now();
    try { list.setPointerCapture(pointer); } catch {}
    list.classList.add('is-dragging');
  });
  on(list, 'pointermove', event => {
    if (pointer !== event.pointerId) return;
    const now = performance.now(), elapsed = Math.max(8, now - lastTime);
    velocity = velocity * .55 + (lastX - event.clientX) / elapsed * .45;
    lastX = event.clientX; lastTime = now;
    const delta = event.clientX - startX;
    moved ||= Math.abs(delta) > 5;
    list.scrollLeft = startLeft - delta;
  });
  const release = event => {
    if (pointer !== event.pointerId) return;
    const previous = pointer; pointer = null;
    const cancelled = event.type !== 'pointerup';
    const impulse = query.matches || cancelled || !moved ? 0 : velocity * 180 * Math.exp(-(performance.now() - lastTime) / 100);
    const travel = Math.max(-list.clientWidth * .85, Math.min(list.clientWidth * .85, impulse));
    const destination = nearest(list.scrollLeft + travel);
    list.classList.remove('is-dragging');
    try { if (list.hasPointerCapture(previous)) list.releasePointerCapture(previous); } catch {}
    sync(); go(destination);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => on(list, type, release));
  on(list, 'click', event => {
    if (moved) { moved = false; event.preventDefault(); event.stopPropagation(); return; }
    const item = event.target.closest?.('[data-glass-carousel-item]');
    const clicked = items.indexOf(item);
    if (clicked >= 0) window.__openProjectDialog?.(clicked);
  }, { capture: true });
  on(query, 'change', () => {
    captionAnimation?.cancel();
    if (query.matches) go(Math.max(0, index), 'instant');
  });
  on(document, 'visibilitychange', syncVideos);
  const resize = new ResizeObserver(sync);
  resize.observe(list);
  const visibility = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncVideos(); });
  visibility.observe(root);
  sync();

  const cleanup = () => {
    controller.abort(); clearTimeout(timer); captionAnimation?.cancel();
    resize.disconnect(); visibility.disconnect();
    if (pointer !== null) { try { list.releasePointerCapture(pointer); } catch {} }
    list.classList.remove('is-dragging'); root.classList.remove('is-fallback');
    root.setAttribute('data-glass-carousel', '');
    original.forEach((attributes, el) => attributes.forEach((value, name) => {
      if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
    }));
    items.forEach(item => item.querySelector('[data-bunny-background-init]')?._setBunnyVisible?.(null));
    delete root._portfolioFallbackCleanup;
  };
  root._portfolioFallbackCleanup = cleanup;
  return cleanup;
};


    const fallbackLogo = () => {
    const holder = document.querySelector('.t-shape');
    holder.classList.add('is-fallback');
    const logo = document.createElement('div'); logo.className = 'portable-logo';
    const svg = document.querySelector('.nav-button svg');
    for (let i = 0; i < 5; i++) logo.append(svg.cloneNode(true));
    holder.replaceChildren(logo);
  };
  const loadSculpture = () => {
    const holder = document.querySelector('.t-shape');
    if (!holder) return;

    const start = async () => {
      if (!window.__PORTFOLIO_WEBGL) { fallbackLogo(); return; }

      try {
        const { Application } = await import('@portfolio/spline/runtime.js');
        const canvas = holder.querySelector('canvas');
        const app = new Application(canvas);
        await app.load(assets['scene.splinecode']);
        window.__PORTFOLIO_SCULPTURE = app;
        holder.dataset.loaded = 'true';

        canvas.addEventListener('webglcontextlost', event => {
          event.preventDefault();
          app.dispose?.();
          fallbackLogo();
        }, { once: true });
      } catch (error) {
        console.warn('3D display switched to compatibility mode.', error);
        fallbackLogo();
      }
    };

    if (!('IntersectionObserver' in window)) { start(); return; }

    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    }, { rootMargin: '400px 0px' });

    observer.observe(holder);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadSculpture, { once: true });
  else loadSculpture();
})();

