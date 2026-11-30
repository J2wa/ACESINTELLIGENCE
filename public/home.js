(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reduce) {
    const reveals = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.classList.remove('awaiting-reveal');
          reveals.unobserve(target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });

    document.querySelectorAll('.reveal').forEach((element) => {
      element.classList.add('awaiting-reveal');
      reveals.observe(element);
    });
  }

  const steps = document.querySelector('[data-steps]');
  const items = [...steps.querySelectorAll('.step')];
  const showSteps = () => {
    steps.style.setProperty('--p', 1);
    items.forEach((step, index) => {
      if (reduce) step.classList.add('on');
      else setTimeout(() => step.classList.add('on'), 250 + index * 380);
    });
  };

  if ('IntersectionObserver' in window && !reduce) {
    const progress = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        showSteps();
        progress.disconnect();
      }
    }, { threshold: 0.25 });
    progress.observe(steps);
  } else {
    showSteps();
  }

  const benchMarquee = document.querySelector('[data-bench-marquee]');
  const benchBelt = benchMarquee?.querySelector('[data-bench-belt]');
  const benchTrack = benchMarquee?.querySelector('[data-bench-track]');
  const benchToggle = document.querySelector('[data-bench-toggle]');
  if (benchMarquee && benchBelt && benchTrack && !reduce) {
    const clone = benchTrack.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.removeAttribute('data-bench-track');
    benchBelt.appendChild(clone);
    benchMarquee.classList.add('is-scrolling');
    if (benchToggle) {
      benchToggle.hidden = false;
      benchToggle.addEventListener('click', () => {
        const paused = benchMarquee.classList.toggle('is-paused');
        benchToggle.setAttribute('aria-pressed', String(paused));
        benchToggle.textContent = paused ? 'Play' : 'Pause';
      });
    }
  }
})();
