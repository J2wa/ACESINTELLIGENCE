(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = (name, detail = {}) => {
    const code = ['speech', 'video', 'music', 'image', 'eval', 'medical', 'legal', 'finance', 'agent'].includes(detail.sample) ? detail.sample : 'general';
    const data = { source_page: 'home', service: code };
    try {
      if (typeof window.va === 'function') window.va('event', { name, data });
    } catch (_) {}
  };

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
  if (steps) {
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

  const liveStatus = document.createElement('div');
  liveStatus.className = 'sr-only';
  liveStatus.setAttribute('role', 'status');
  liveStatus.setAttribute('aria-live', 'polite');
  liveStatus.setAttribute('aria-atomic', 'true');
  document.body.appendChild(liveStatus);
  const announce = (msg) => {
    liveStatus.textContent = '';
    setTimeout(() => { liveStatus.textContent = msg; }, 20);
  };

  const bindTabKeyboard = (tabs, activateFn) => {
    tabs.forEach((tab, idx) => {
      tab.setAttribute('tabindex', tab.getAttribute('aria-selected') === 'true' ? '0' : '-1');
      tab.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx === null) return;
        e.preventDefault();
        activateFn(tabs[nextIdx]);
        tabs[nextIdx].focus();
      });
    });
  };

  // Hero 4-Tab Manual Switcher (zero auto-rotation, full keyboard nav)
  const heroTabs = [...document.querySelectorAll('[data-hero-tab]')];
  const activateHeroTab = (tab) => {
    const key = tab.getAttribute('data-hero-tab');
    heroTabs.forEach((t) => {
      const active = t === tab;
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !active;
        if (!active) {
          panel.querySelectorAll('audio, video').forEach((m) => {
            try { m.pause(); } catch (_) {}
          });
        }
      }
    });
    announce(`Hero sample switched to ${tab.textContent.trim()}.`);
    track('hero_tab_clicked', { sample: key });
  };
  heroTabs.forEach((tab) => tab.addEventListener('click', () => activateHeroTab(tab)));
  if (heroTabs.length) bindTabKeyboard(heroTabs, activateHeroTab);

  // Master-Detail Specimen Stage Switcher (only 1 sample open at a time)
  const stageTabs = [...document.querySelectorAll('[data-stage-tab]')];
  const stagePanels = [...document.querySelectorAll('[data-stage-panel]')];
  const activateStage = (key, { trackEvent = true } = {}) => {
    const targetTab = stageTabs.find((t) => t.getAttribute('data-stage-tab') === key);
    if (!targetTab) return false;
    stageTabs.forEach((t) => {
      const active = t === targetTab;
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });
    stagePanels.forEach((p) => {
      const active = p.getAttribute('data-stage-panel') === key;
      p.hidden = !active;
      if (!active) {
        p.querySelectorAll('audio, video').forEach((m) => {
          try { m.pause(); } catch (_) {}
        });
      }
    });
    if (trackEvent) {
      announce(`Showing ${targetTab.textContent.trim()} sample.`);
      track('sample_opened', { sample: key, surface: 'stage' });
    }
    return true;
  };

  stageTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activateStage(tab.getAttribute('data-stage-tab'));
    });
  });
  if (stageTabs.length) {
    bindTabKeyboard(stageTabs, (tab) => activateStage(tab.getAttribute('data-stage-tab')));
  }

  document.querySelectorAll('[data-open-sample]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const key = link.getAttribute('data-open-sample');
      if (!key) return;
      if (activateStage(key)) {
        e.preventDefault();
        const stageEl = document.getElementById('samples');
        if (stageEl) stageEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  const syncStageFromHash = () => {
    const m = window.location.hash.match(/^#sample-([a-z0-9-]+)$/i);
    if (m) activateStage(m[1].toLowerCase(), { trackEvent: false });
  };
  syncStageFromHash();
  window.addEventListener('hashchange', syncStageFromHash);

  // Hero Video & VLA mode toggle (swaps live bounding boxes + HUD + copy)
  const heroVideoBtns = [...document.querySelectorAll('[data-hero-video-mode]')];
  const heroVideoHud = document.getElementById('hero-video-hud');
  const heroVideoNote = document.getElementById('hero-video-note');
  heroVideoBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-hero-video-mode');
      heroVideoBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('[data-hero-vla-box]').forEach((box) => {
        box.hidden = box.getAttribute('data-hero-vla-box') !== mode;
      });
      if (heroVideoHud && heroVideoNote) {
        if (mode === 'draft') {
          heroVideoHud.innerHTML = '<strong>AI Draft · Frame 1.70s</strong><span>R-HAND swap · 2 false pos</span>';
          heroVideoNote.innerHTML = 'AI draft hallucinated COCO labels (<code>knife 0.39</code>, <code>kite 0.64</code>) and swapped <code>L-HAND</code> to <code>R-HAND</code> on the keyframe.';
        } else {
          heroVideoHud.innerHTML = '<strong>ACES Verified · Frame 1.70s</strong><span>L-HAND hold · R-HAND grasp</span>';
          heroVideoNote.innerHTML = 'Annotated keyframe snapshot: purged COCO false positives (<code>knife 0.39</code>, <code>kite 0.64</code>), fixed swapped L/R hand labels, and verified bimanual grasp state.';
        }
      }
      track('sample_opened', { sample: 'hero-video-' + mode, surface: 'hero' });
    });
  });

  // Hero Image & OCR mode toggle (dedicated scanned invoice)
  const heroOcrBtns = [...document.querySelectorAll('[data-hero-ocr-mode]')];
  const heroOcrNote = document.getElementById('hero-ocr-note');
  heroOcrBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-hero-ocr-mode');
      heroOcrBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('[data-hero-box]').forEach((box) => {
        box.hidden = box.getAttribute('data-hero-box') !== mode;
      });
      if (heroOcrNote) {
        heroOcrNote.innerHTML = mode === 'draft'
          ? 'AI OCR draft misread <code>$1,840.00</code> as <code>$1,340.00</code>, shifted Operating Margin up to <code>24.5%</code>, and hallucinated <code>AUTH-829</code> under the rubber stamp.'
          : 'Corrected digit misread (<code>$1,340 → $1,840</code>), fixed Operating Margin row shift (<code>24.5% → 11.8%</code>), and quarantined stamp-obscured code as <code>unknown_occluded</code>.';
      }
      track('sample_opened', { sample: 'hero-image-' + mode, surface: 'hero' });
    });
  });

  // Hero Finance series switcher
  const heroFinBtns = [...document.querySelectorAll('[data-hero-fin]')];
  const heroFinClaim = document.getElementById('hero-fin-claim');
  const heroFinVerdict = document.getElementById('hero-fin-verdict');
  const heroFinText = document.getElementById('hero-fin-claim-text');
  heroFinBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const series = btn.getAttribute('data-hero-fin');
      heroFinBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (heroFinClaim && heroFinVerdict && heroFinText) {
        if (series === 'cloud') {
          heroFinClaim.className = 'dbox is-fix';
          heroFinVerdict.textContent = 'supported';
          heroFinText.textContent = '“Cloud Revenue reached $42.8M in Q3.”';
        } else {
          heroFinClaim.className = 'dbox is-miss';
          heroFinVerdict.textContent = 'unsupported';
          heroFinText.textContent = '“Services revenue reached $42.8M in Q3.”';
        }
      }
      track('sample_opened', { sample: 'hero-finance-' + series, surface: 'hero' });
    });
  });

  // Reveal reviewer verdict toggles (Hero & Card Speech)
  document.querySelectorAll('[data-reveal-verdict]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-reveal-verdict');
      const box = document.getElementById('verdict-' + id);
      if (!box) return;
      const open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Hide reviewer verdict' : 'Reveal reviewer verdict';
      if (open) track('sample_verdict_revealed', { sample: id });
    });
  });

  // View Lens Receipt drawers
  document.querySelectorAll('[data-toggle-receipt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-toggle-receipt');
      const drawer = document.getElementById('receipt-' + id);
      if (!drawer) return;
      const open = drawer.hidden;
      drawer.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Hide Lens Receipt' : 'View Lens Receipt';
      if (open) track('sample_receipt_viewed', { sample: id });
    });
  });

  // Sample 02: Image & OCR overlay layers
  const imgBtns = [...document.querySelectorAll('[data-img-layer]')];
  imgBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-img-layer');
      imgBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      document.querySelectorAll('[data-sample-box]').forEach((box) => {
        const kind = box.getAttribute('data-sample-box');
        box.hidden = mode !== 'all' && kind !== mode;
      });
      track('sample_opened', { sample: 'image-ocr-' + mode, surface: 'stage' });
    });
  });

  // Sample 03: Egocentric Video scrubber, jump buttons & boxes/onset marker toggle
  const egoVideo = document.getElementById('home-ego-video');
  const egoScrub = document.getElementById('home-ego-scrub');
  const egoTime = document.getElementById('home-ego-time');
  const egoHud = document.getElementById('home-ego-hud');
  const egoMarkerBtn = document.querySelector('[data-ego-marker-toggle]');
  let markerOn = true;

  const updateEgoHud = (t) => {
    if (egoTime) egoTime.textContent = `${t.toFixed(2)}s`;
    if (!egoHud) return;
    egoHud.hidden = !markerOn;
    if (t < 1.53) {
      egoHud.innerHTML = `<strong>Idle pre-reach hover (${t.toFixed(2)}s)</strong><span>Excluded from VLA onset (starts 1.53s)</span>`;
    } else if (t < 1.70) {
      egoHud.innerHTML = `<strong>Operator Lens · Reach onset (${t.toFixed(2)}s)</strong><span>Purposeful trajectory → contact 1.70s</span>`;
    } else if (t <= 2.97) {
      egoHud.innerHTML = `<strong>Active grasp &amp; insert (${t.toFixed(2)}s)</strong><span>Contact 1.70s → release 2.97s</span>`;
    } else {
      egoHud.innerHTML = `<strong>Post-release / next step (${t.toFixed(2)}s)</strong><span>Dwell trimmed from grasp span</span>`;
    }
  };

  if (egoVideo && egoScrub) {
    egoScrub.addEventListener('input', () => {
      const t = Number(egoScrub.value);
      try { egoVideo.currentTime = t; } catch (_) {}
      updateEgoHud(t);
    });
    egoVideo.addEventListener('timeupdate', () => {
      egoScrub.value = String(egoVideo.currentTime.toFixed(2));
      updateEgoHud(egoVideo.currentTime);
    });
    document.querySelectorAll('[data-ego-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = Number(btn.getAttribute('data-ego-jump'));
        document.querySelectorAll('[data-ego-jump]').forEach((b) => b.classList.toggle('is-active', b === btn));
        try { egoVideo.currentTime = t; } catch (_) {}
        egoScrub.value = String(t);
        updateEgoHud(t);
        track('sample_opened', { sample: 'egocentric-jump-' + t, surface: 'stage' });
      });
    });
  }
  if (egoMarkerBtn && egoHud) {
    egoMarkerBtn.addEventListener('click', () => {
      markerOn = !markerOn;
      egoMarkerBtn.classList.toggle('is-active', markerOn);
      egoMarkerBtn.setAttribute('aria-pressed', String(markerOn));
      egoMarkerBtn.textContent = markerOn ? 'Onset marker: ON' : 'Onset marker: OFF';
      egoHud.hidden = !markerOn;
    });
  }

  // Sample 04: Music Structure QA vs Listener Lens toggle + jump buttons
  const musicTabs = [...document.querySelectorAll('[data-music-tab]')];
  const musicStructure = document.getElementById('music-view-structure');
  const musicListener = document.getElementById('music-view-listener');
  musicTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-music-tab');
      musicTabs.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (musicStructure && musicListener) {
        musicStructure.hidden = mode !== 'structure';
        musicListener.hidden = mode !== 'listener';
      }
      track('sample_opened', { sample: 'music-' + mode, surface: 'grid' });
    });
  });

  const musicAudio = document.getElementById('home-music-audio');
  document.querySelectorAll('[data-music-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!musicAudio) return;
      const t = Number(btn.getAttribute('data-music-jump'));
      try {
        musicAudio.currentTime = t;
        musicAudio.play().catch(() => {});
      } catch (_) {}
      track('sample_opened', { sample: 'music-audio-jump', surface: 'grid' });
    });
  });

  // Sample 07: Finance Cloud vs Services switcher
  const finBtns = [...document.querySelectorAll('[data-fin-series]')];
  const finBox = document.getElementById('fin-switch-box');
  const finStatus = document.getElementById('fin-switch-status');
  const finCopy = document.getElementById('fin-switch-copy');
  finBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = btn.getAttribute('data-fin-series');
      finBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (finBox && finStatus && finCopy) {
        if (s === 'cloud') {
          finBox.className = 'dbox is-fix';
          finStatus.textContent = 'supported';
          finCopy.innerHTML = '“Cloud Revenue reached $42.8M in Q3.” — Directly verified on the solid blue line (<strong>$42.8M</strong>).';
        } else {
          finBox.className = 'dbox is-miss';
          finStatus.textContent = 'unsupported';
          finCopy.innerHTML = '“Services revenue reached $42.8M in Q3.” — Legend maps $42.8M (solid blue) to Cloud; Services (dashed) is <strong>$31.4M</strong>.';
        }
      }
      track('sample_opened', { sample: 'finance-' + s, surface: 'grid' });
    });
  });

  // Dual-path inquiry switcher + 8-sample direct scoping
  const pathBtns = document.querySelectorAll('[data-inquiry-path]');
  const serviceSelect = document.getElementById('pilot-service');
  const messageLabel = document.getElementById('pilot-message-label');
  const messageInput = document.getElementById('pilot-message');
  const submitBtn = document.getElementById('pilot-submit-btn');
  const workflowHidden = document.querySelector('#aces-form input[name="workflow"]');
  const sampleHidden = document.querySelector('#aces-form input[name="selectedSample"]');
  const formEl = document.getElementById('aces-form');

  if (pathBtns.length && serviceSelect && messageLabel && messageInput && submitBtn) {
    const PATHS = {
      pilot: {
        label: 'What dataset or 50-sample pilot should we scope?',
        placeholder: 'Modality, sample/unit volume, capture or annotation schema (JSONL/COCO), and target timeline.',
        button: 'Request Pilot / Sprint Scope',
        workflow: '50-Sample Pilot / Dataset Sprint',
        options: [
          'Speech & Voice AI',
          'Philippine Speech Data Collection',
          'Human LLM Evaluation and Benchmarking',
          'AI Red Teaming and Safety Evaluation',
          'Image, Vision & Document OCR',
          'Egocentric Video & Robotics (VLA)',
          'Music & Audio Annotation',
          'Legal AI Evaluation',
          'Medical AI Evaluation',
          'Finance & Chart VLM Evaluation',
          'AI Agent & GUI Trajectory Evaluation',
          'Data Collection',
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
          'LLM / VLM & Document OCR Continuous Regression QA',
          'Speech & Voice AI Continuous MOS/CMOS QA',
          'Dedicated Clinical & Legal QA Pod (MD/RN/PT/JD)',
          'Dedicated Egocentric Video & VLA QA Pod',
          'Finance & Software Agent Specialist Pod'
        ]
      }
    };

    const SAMPLE_BRIEFS = {
      speech: {
        service: 'Speech & Voice AI',
        brief: 'Interested in scoping a 50-sample Speech & Voice AI pilot (Native Ear Lens: real-voice MOS/CMOS, pause/prosody timestamps, or ASR code-switching QA).'
      },
      'image-ocr': {
        service: 'Image, Vision & Document OCR',
        brief: 'Interested in scoping a 50-sample Image & Document OCR pilot (Analyst Lens: bounding-box tightening, unknown_occluded quarantine, and PDF/table OCR verification).'
      },
      'egocentric-video': {
        service: 'Egocentric Video & Robotics (VLA)',
        brief: 'Interested in scoping a 50-sample Egocentric Video & VLA annotation pilot (Operator Lens: 30 fps reach onset, contact/release bounds, and occlusion spans).'
      },
      music: {
        service: 'Music & Audio Annotation',
        brief: 'Interested in scoping a 50-sample Music pilot (section boundary Annotation QA, instrumentation tags, and Listener Lens search-fit pairs).'
      },
      legal: {
        service: 'Legal AI Evaluation',
        brief: 'Interested in scoping a Legal AI evaluation review (Counsel Lens: clause-backed contract verification and liability carve-out audits by bar-admitted attorneys).'
      },
      medical: {
        service: 'Medical AI Evaluation',
        brief: 'Interested in scoping a Medical AI evaluation review (Clinician Lens: clinical reasoning, safety gates, and chart-cited audits by licensed MDs/PTs/RNs).'
      },
      finance: {
        service: 'Finance & Chart VLM Evaluation',
        brief: 'Interested in scoping a Finance & Chart VLM review (Analyst Lens: legend-to-series grounding and financial table OCR verification).'
      },
      agents: {
        service: 'AI Agent & GUI Trajectory Evaluation',
        brief: 'Interested in scoping a Software & AI Agent evaluation pilot (Engineer Lens: multi-step tool-call, GUI trajectory, and permission guardrail audits).'
      }
    };

    let currentPath = 'pilot';
    const setPath = (key) => {
      const normalized = key === 'retainer' || key === 'pod' ? 'retainer' : 'pilot';
      currentPath = normalized;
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
    if (formEl) {
      formEl.addEventListener('reset', () => {
        setTimeout(() => setPath(currentPath), 0);
      });
    }

    pathBtns.forEach((btn) => {
      btn.addEventListener('click', () => setPath(btn.getAttribute('data-inquiry-path')));
    });

    document.querySelectorAll('[data-select-path]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const targetPath = trigger.getAttribute('data-select-path');
        if (targetPath) setPath(targetPath);
      });
    });

    document.querySelectorAll('[data-scope-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-scope-sample');
        const cfg = SAMPLE_BRIEFS[key];
        if (!cfg) return;
        setPath('pilot');
        serviceSelect.value = cfg.service;
        if (sampleHidden) sampleHidden.value = key;
        if (!messageInput.value.trim() || messageInput.dataset.prefilled === 'yes') {
          messageInput.value = cfg.brief;
          messageInput.dataset.prefilled = 'yes';
        }
        track('sample_scope_clicked', { sample: key, service: cfg.service });
        const target = document.getElementById('pilot-inquiry');
        if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        const nameEl = document.getElementById('pilot-name');
        if (nameEl) setTimeout(() => nameEl.focus({ preventScroll: true }), 420);
      });
    });

    let formStarted = false;
    if (formEl) {
      formEl.addEventListener('focusin', () => {
        if (formStarted) return;
        formStarted = true;
        track('inquiry_form_started', { selectedSample: sampleHidden?.value || 'direct' });
      });
    }

    const urlParams = new URLSearchParams(window.location.search);
    const reqPath = (urlParams.get('path') || urlParams.get('engagement') || '').toLowerCase();
    if (reqPath === 'retainer' || reqPath === 'pod') {
      setPath('retainer');
    } else {
      submitBtn.dataset.label = PATHS.pilot.button;
    }
  }

  // Real WAV waveform audio players (progressive enhancement over native <audio>)
  const WF_PEAKS = {
    c: [0.04, 0.14, 0.17, 0.49, 0.39, 0.48, 0.97, 0.75, 0.81, 0.97, 0.93, 0.97, 0.52, 0.38, 0.95, 0.97, 0.97, 0.82, 0.76, 0.38, 0.66, 0.76, 0.78, 0.9, 0.75, 0.55, 0.28, 0.11, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.13, 0.19, 0.54, 0.88, 1.0, 0.93, 0.64, 0.41, 0.45, 0.5, 0.35, 0.44, 0.42, 0.3, 0.24, 0.32, 0.28, 0.25, 0.16, 0.1, 0.03],
    d: [0.04, 0.08, 0.17, 0.5, 0.27, 0.44, 0.49, 0.99, 0.96, 0.76, 0.87, 0.98, 0.95, 0.98, 0.53, 0.41, 0.97, 0.92, 0.99, 0.98, 0.83, 0.78, 0.38, 0.4, 0.78, 0.74, 0.79, 0.91, 0.65, 0.77, 0.35, 0.29, 0.29, 0.24, 0.85, 0.99, 1.0, 1.0, 0.76, 0.77, 0.59, 0.64, 0.72, 0.68, 0.62, 0.76, 0.51, 0.46, 0.49, 0.56, 0.53, 0.35, 0.31, 0.2, 0.09, 0.04],
  };
  const fmtTime = (sec) => {
    const s = Math.max(0, Number.isFinite(sec) ? Math.round(sec * 10) / 10 : 0);
    return `0:0${s.toFixed(1)}`;
  };
  document.querySelectorAll('[data-wf-box]').forEach((box) => {
    const key = box.getAttribute('data-wf-box');
    const peaks = WF_PEAKS[key];
    const audio = box.querySelector('audio');
    const player = box.querySelector('.wf-player');
    const playBtn = box.querySelector('.wf-play');
    const icPlay = playBtn?.querySelector('.ic-play');
    const icPause = playBtn?.querySelector('.ic-pause');
    const trackEl = box.querySelector('.wf-track');
    const barsEl = box.querySelector('.wf-bars');
    const timeEl = box.querySelector('.wf-time');
    if (!peaks || !audio || !player || !playBtn || !trackEl || !barsEl) return;

    const fallbackDur = Number(player.getAttribute('data-wf-duration')) || 1;
    const bars = peaks.map((p, i) => {
      const bar = document.createElement('span');
      bar.className = 'wf-bar';
      const isGap = key === 'c' && (p === 0 || (i >= 27 && i <= 34));
      if (isGap) bar.classList.add('is-gap');
      const h = isGap ? 10 : Math.max(12, Math.round(p * 94));
      bar.style.setProperty('--h', `${h}%`);
      barsEl.appendChild(bar);
      return bar;
    });
    box.classList.add('is-wf-ready');

    const getDur = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : fallbackDur);
    const syncUi = () => {
      const dur = getDur();
      const ratio = Math.max(0, Math.min(1, audio.currentTime / dur));
      const playedIdx = Math.floor(ratio * bars.length);
      bars.forEach((b, i) => b.classList.toggle('is-played', i < playedIdx || (ratio > 0.99 && i === bars.length - 1)));
      trackEl.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      if (timeEl) timeEl.textContent = `${fmtTime(audio.currentTime)} / ${fmtTime(dur)}`;
      const playing = !audio.paused && !audio.ended;
      if (icPlay) icPlay.hidden = playing;
      if (icPause) icPause.hidden = !playing;
      playBtn.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} Clip ${key.toUpperCase()}`);
    };

    playBtn.addEventListener('click', () => {
      if (audio.paused || audio.ended) {
        document.querySelectorAll('audio').forEach((other) => {
          if (other !== audio && !other.paused) {
            try { other.pause(); } catch (_) {}
          }
        });
        audio.play().catch(() => {});
      } else {
        audio.pause();
      }
    });

    const seekRatio = (r) => {
      const clamped = Math.max(0, Math.min(1, r));
      try { audio.currentTime = clamped * getDur(); } catch (_) {}
      syncUi();
    };
    trackEl.addEventListener('click', (e) => {
      const rect = trackEl.getBoundingClientRect();
      if (!rect.width) return;
      seekRatio((e.clientX - rect.left) / rect.width);
    });
    trackEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        seekRatio((audio.currentTime + 0.25) / getDur());
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        seekRatio((audio.currentTime - 0.25) / getDur());
      }
    });

    ['timeupdate', 'play', 'pause', 'ended', 'loadedmetadata'].forEach((ev) => audio.addEventListener(ev, syncUi));
    syncUi();
  });

  // Mobile services bento scroll-snap pagination dots
  const bento = document.getElementById('services-bento');
  const bentoDots = document.getElementById('bento-dots');
  if (bento && bentoDots) {
    const cards = [...bento.querySelectorAll('.service-dir-card')];
    const dots = cards.map((card, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Show service card ${i + 1}`);
      b.setAttribute('aria-current', String(i === 0));
      b.addEventListener('click', () => {
        bento.scrollTo({ left: card.offsetLeft - 20, behavior: reduce ? 'auto' : 'smooth' });
      });
      bentoDots.appendChild(b);
      return b;
    });
    let raf = 0;
    const syncDots = () => {
      raf = 0;
      const center = bento.scrollLeft + bento.clientWidth * 0.3;
      let active = 0;
      let best = Infinity;
      cards.forEach((c, i) => {
        const dist = Math.abs(c.offsetLeft - center);
        if (dist < best) { best = dist; active = i; }
      });
      dots.forEach((d, i) => d.setAttribute('aria-current', String(i === active)));
    };
    bento.addEventListener('scroll', () => {
      if (!raf) raf = requestAnimationFrame(syncDots);
    }, { passive: true });
  }

  // Mobile sticky CTA (visible after hero scrolls out, hidden when contact form is in view)
  const stickyCta = document.getElementById('mobile-sticky-cta');
  const heroSection = document.querySelector('.hero');
  const contactSection = document.getElementById('pilot-inquiry');
  if (stickyCta && heroSection && contactSection && 'IntersectionObserver' in window) {
    let pastHero = false;
    let inContact = false;
    const syncSticky = () => {
      const show = pastHero && !inContact;
      stickyCta.classList.toggle('is-visible', show);
      stickyCta.setAttribute('aria-hidden', String(!show));
      stickyCta.inert = !show;
    };
    new IntersectionObserver(([entry]) => {
      pastHero = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      syncSticky();
    }, { threshold: 0.05 }).observe(heroSection);
    new IntersectionObserver(([entry]) => {
      inContact = entry.isIntersecting;
      syncSticky();
    }, { threshold: 0.08 }).observe(contactSection);
  }
})();
