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

  // Dual-path inquiry switcher (50-Sample Pilot / Dataset Sprint vs Managed Eval Retainer / Expert Pod)
  const pathBtns = document.querySelectorAll('[data-inquiry-path]');
  const serviceSelect = document.getElementById('pilot-service');
  const messageLabel = document.getElementById('pilot-message-label');
  const messageInput = document.getElementById('pilot-message');
  const submitBtn = document.getElementById('pilot-submit-btn');
  const workflowHidden = document.querySelector('#aces-form input[name="workflow"]');

  if (pathBtns.length && serviceSelect && messageLabel && messageInput && submitBtn) {
    const PATHS = {
      pilot: {
        label: 'What dataset or 50-sample pilot should we scope?',
        placeholder: 'Modality, sample/unit volume, capture or annotation schema (JSONL/COCO), and target timeline.',
        button: 'Request Pilot / Sprint Scope',
        workflow: '50-Sample Pilot / Dataset Sprint',
        options: [
          'LLM / VLM & Documents (Annotation & Grounding)',
          'Speech & Voice AI (Capture & MOS/CMOS)',
          'Clinical & Legal QA (Domain Verification)',
          'Egocentric Video & VLA Demonstrations',
          'Data Collection & Adversarial Seeds',
          'RLHF / Preference & SFT Rewrites'
        ]
      },
      retainer: {
        label: 'Which eval cadence or credentialed specialist pod do you need?',
        placeholder: 'Release cadence (<24h Manila overnight SLA), modality, regulated credentials (MD/RN/PT/JD), and monthly volume.',
        button: 'Request Retainer / Pod Scope',
        workflow: 'Managed Eval Retainer / Expert Pod',
        options: [
          'Managed Pre-Release Eval Retainer (<24h SLA)',
          'LLM / VLM & Documents Continuous Regression QA',
          'Speech & Voice AI Continuous MOS/CMOS QA',
          'Dedicated Clinical & Legal QA Pod (MD/RN/PT/JD)',
          'Dedicated Egocentric Video & VLA QA Pod',
          'Finance / Reasoning & Multimodal Specialist Pod'
        ]
      }
    };

    const setPath = (key) => {
      const normalized = key === 'retainer' || key === 'pod' ? 'retainer' : 'pilot';
      const cfg = PATHS[normalized];
      pathBtns.forEach((btn) => {
        const active = btn.getAttribute('data-inquiry-path') === normalized;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      messageLabel.textContent = cfg.label;
      messageInput.placeholder = cfg.placeholder;
      submitBtn.textContent = cfg.button;
      submitBtn.dataset.label = cfg.button;
      if (workflowHidden) workflowHidden.value = cfg.workflow;
      serviceSelect.innerHTML = `<option value="">Select a focus area</option>${cfg.options
        .map((opt) => `<option>${opt}</option>`)
        .join('')}`;
    };

    pathBtns.forEach((btn) => {
      btn.addEventListener('click', () => setPath(btn.getAttribute('data-inquiry-path')));
    });

    document.querySelectorAll('[data-select-path]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const targetPath = trigger.getAttribute('data-select-path');
        if (targetPath) setPath(targetPath);
      });
    });

    const urlParams = new URLSearchParams(window.location.search);
    const reqPath = (urlParams.get('path') || urlParams.get('engagement') || '').toLowerCase();
    if (reqPath === 'retainer' || reqPath === 'pod') {
      setPath('retainer');
    } else {
      submitBtn.dataset.label = PATHS.pilot.button;
    }
  }
})();

