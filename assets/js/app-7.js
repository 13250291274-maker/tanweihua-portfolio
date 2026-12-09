
(() => {
  'use strict';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const bar = document.createElement('div');
  bar.id = 'agx-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.prepend(bar);

  let progressFrame = 0;
  function updateProgress() {
    if (progressFrame) return;
    progressFrame = requestAnimationFrame(() => {
      progressFrame = 0;
      const { scrollHeight, clientHeight } = document.documentElement;
      const range = scrollHeight - clientHeight;
      const progress = range > 0 ? Math.max(0, Math.min(1, scrollY / range)) : 0;
      bar.style.setProperty('--portfolio-progress', progress);
    });
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  new ResizeObserver(updateProgress).observe(document.body);
  updateProgress();

  document.querySelectorAll('.expertise-strip p').forEach(paragraph => {
    const parts = paragraph.textContent.split(/(\s*·\s*)/);
    if (parts.length < 3) return;
    paragraph.replaceChildren(...parts.map((part, index) => {
      if (index % 2) return part;
      const tag = document.createElement('span');
      tag.className = 'expertise-tag';
      tag.textContent = part;
      return tag;
    }));
  });

  if (!reduceMotion.matches) {
    const countUps = new Map();
    const observer = new IntersectionObserver((entries, source) => {
      entries.forEach(({ isIntersecting, target: element }) => {
        if (!isIntersecting || reduceMotion.matches) return;
        source.unobserve(element);
        countUps.get(element)();
      });
    }, { threshold: .6 });
    document.querySelectorAll('.stats-wrapper h6:last-of-type').forEach(element => {
      const original = element.textContent;
      const match = original.match(/^(.*?)(\d+(?:\.\d+)?)(\s*(?:年|岁)\s*)$/);
      if (!match) return;
      const [, prefix, number, suffix] = match;
      const decimals = number.split('.')[1]?.length || 0;
      countUps.set(element, () => {
        const start = performance.now();
        function tick(now) {
          const progress = Math.max(0, Math.min(1, (now - start) / 920));
          if (reduceMotion.matches || progress === 1) {
            element.textContent = original;
            return;
          }
          const value = Number(number) * (1 - (1 - progress) ** 3);
          element.textContent = `${prefix}${value.toFixed(decimals)}${suffix}`;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      observer.observe(element);
    });
  }

  const portrait = document.querySelector('.image-sequence__element > [data-sequence-canvas]');
  const statement = document.querySelector('.personal-statement');
  let stopPointer = () => {};
  function configurePointer() {
    const stopCurrentPointer = stopPointer;
    stopPointer = () => {};
    stopCurrentPointer();
    if (!finePointer.matches || reduceMotion.matches) return;

    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    const browseButton = document.querySelector('.button-097[href="#work"]');
    let magneticWrap = null;
    if (browseButton && !browseButton.closest('.agx-magnetic-wrap')) {
      magneticWrap = document.createElement('span');
      magneticWrap.className = 'agx-magnetic-wrap';
      browseButton.parentNode.insertBefore(magneticWrap, browseButton);
      magneticWrap.appendChild(browseButton);

      let rect;
      magneticWrap.addEventListener('mouseenter', () => { rect = magneticWrap.getBoundingClientRect(); }, options);
      magneticWrap.addEventListener('mousemove', event => {
        if (!rect) return;
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-6, Math.min(6, (event.clientX - cx) * .12));
        const dy = Math.max(-4, Math.min(4, (event.clientY - cy) * .12));
        magneticWrap.style.transform = `translate(${dx}px,${dy}px)`;
        browseButton.style.transform = `translate(${dx * .2}px,${dy * .2}px)`;
      }, options);
      magneticWrap.addEventListener('mouseleave', () => {
        magneticWrap.style.transform = '';
        browseButton.style.transform = '';
      }, options);
    }
    const particles = Array.from({ length: 3 }, (_, index) => {
      const element = document.createElement('div');
      const size = `${5 + index * 2}px`;
      element.className = 'agx-trail';
      element.setAttribute('aria-hidden', 'true');
      element.style.width = element.style.height = size;
      element.style.backgroundColor = `rgba(243, 66, 19, ${.11 - index * .025})`;
      element.style.filter = `blur(${1 + index}px)`;
      document.body.append(element);
      return { element, x: 0, y: 0 };
    });
    let aimX = 0, aimY = 0, frame = 0, pointerInside = false;

    function drawTrail() {
      let settling = false;
      particles.forEach((particle, index) => {
        const ease = .26 - index * .025;
        particle.x += (aimX - particle.x) * ease;
        particle.y += (aimY - particle.y) * ease;
        particle.element.style.left = `${particle.x}px`;
        particle.element.style.top = `${particle.y}px`;
        settling ||= Math.abs(particle.x - aimX) + Math.abs(particle.y - aimY) > .3;
      });
      frame = settling ? requestAnimationFrame(drawTrail) : 0;
    }

    function resetPortrait() {
      portrait?.style.removeProperty('--portrait-rx');
      portrait?.style.removeProperty('--portrait-ry');
      portrait?.removeAttribute('data-tilted');
    }

    function hidePointer() {
      pointerInside = false;
      particles.forEach(({ element }) => element.style.opacity = '0');
      statement?.style.removeProperty('transform');
      resetPortrait();
      cancelAnimationFrame(frame);
      frame = 0;
    }

    window.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      aimX = event.clientX;
      aimY = event.clientY;
      if (!pointerInside) {
        pointerInside = true;
        particles.forEach(particle => {
          particle.x = aimX;
          particle.y = aimY;
          particle.element.style.opacity = '1';
        });
      }
      if (!frame) frame = requestAnimationFrame(drawTrail);
      const ripple = event.target.closest?.('.expertise-strip p, .stats-wrapper > h6');
      if (ripple) {
        const bounds = ripple.getBoundingClientRect();
        ripple.style.setProperty('--ripple-x', `${aimX - bounds.left}px`);
        ripple.style.setProperty('--ripple-y', `${aimY - bounds.top}px`);
      }
      if (statement) {
        const rx = (aimY / innerHeight * 2 - 1) * 1.5;
        const ry = (aimX / innerWidth * 2 - 1) * -2;
        statement.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
    }, options);
    document.documentElement.addEventListener('pointerleave', hidePointer, options);
    window.addEventListener('blur', hidePointer, options);
    const hero = portrait?.closest('#header');
    hero?.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const bounds = portrait.parentElement.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX >= bounds.right ||
          event.clientY < bounds.top || event.clientY >= bounds.bottom) {
        resetPortrait();
        return;
      }
      const horizontal = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
      const vertical = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
      portrait.style.setProperty('--portrait-rx', `${(-vertical * 1.25).toFixed(2)}deg`);
      portrait.style.setProperty('--portrait-ry', `${(horizontal * 1.75).toFixed(2)}deg`);
      portrait.dataset.tilted = '';
    }, options);
    hero?.addEventListener('pointerleave', resetPortrait, options);

    stopPointer = () => {
      controller.abort();
      hidePointer();
      particles.forEach(({ element }) => element.remove());
      if (magneticWrap) {
        magneticWrap.style.transform = '';
        browseButton.style.transform = '';
        magneticWrap.parentNode.insertBefore(browseButton, magneticWrap);
        magneticWrap.remove();
      }
    };
  }
  reduceMotion.addEventListener('change', configurePointer);
  finePointer.addEventListener('change', configurePointer);
  configurePointer();
})();
