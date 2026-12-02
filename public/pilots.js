(() => {
  const VALID_KEYS = ['speech', 'video', 'music', 'image', 'eval', 'medical', 'legal'];

  const JSONL_SAMPLES = {
    speech: {
      task_id: 'pilot-speech-042',
      modality: 'speech_mos_cmos',
      specialist_role: 'Speech & Voice AI Evaluation Specialist',
      qa_tier: '2-pass_adjudicated',
      iaa_status: 'calibrated',
      turnaround_sla: '3_business_days',
      human_catch: 'Clip C prosody break at 0:01.8; Clip D preferred (−1 CMOS; + favors first clip, − favors second clip)',
      deliverable: {
        clips: [
          { id: 'clip_a', mos: 4.4, status: 'verified', note: 'Natural pause before "Friday"; slight sibilance on "scheduled."' },
          { id: 'clip_b', mos: 3.0, status: 'flagged', note: 'Final syllable of "Friday" carries unnatural stress.' }
        ],
        ab_comparison: {
          pair: ['clip_c', 'clip_d'],
          cmos: -1,
          cmos_scale: '+ favors first clip, - favors second clip',
          preferred: 'clip_d',
          timestamp_flag: '0:01.8',
          rationale: 'Clip D flows as one phrase; Clip C breaks at 0:01.8.'
        }
      }
    },
    video: {
      task_id: 'pilot-video-019',
      modality: 'video_action_boundaries',
      fps: 30,
      specialist_role: 'Robotics & Computer Vision Data Specialist',
      qa_tier: '2-pass_frame_adjudicated',
      turnaround_sla: '3_business_days',
      human_catch: 'Tightened 3 AI draft boundaries and flagged grip occlusion at frames 157-165',
      deliverable: {
        verified_actions: [
          { label: 'pick_up', frame_range: [36, 95], ai_draft_range: [33, 99] },
          { label: 'pour', frame_range: [126, 173], ai_draft_range: [121, 178] },
          { label: 'place', frame_range: [204, 245], ai_draft_range: [201, 249] }
        ],
        visibility_flags: [
          { type: 'grip_occluded', frame_range: [157, 165], note: 'Visible stream still supports pour label during occlusion.' }
        ]
      }
    },
    music: {
      task_id: 'pilot-music-014',
      modality: 'music_structure_and_tags',
      excerpt_seconds: 50.4,
      specialist_role: 'Music & Generative Audio Annotation Specialist',
      qa_tier: '2-pass_ear_verified',
      turnaround_sla: '3_business_days',
      human_catch: 'Shifted Bridge boundary from 0:32.0 to 0:31.2 on synth pad entry',
      deliverable: {
        sections: [
          { section: 'verse', start_sec: 0.0, end_sec: 12.0, instruments: ['clean_guitar', 'bass', 'light_drums'], mood: 'reflective', tempo_bpm: 100 },
          { section: 'chorus', start_sec: 12.0, end_sec: 31.2, instruments: ['layered_guitars', 'bass', 'full_kit'], mood: 'upbeat', tempo_bpm: 100 },
          { section: 'bridge', start_sec: 31.2, end_sec: 50.4, instruments: ['synth_pad', 'bass', 'sparse_drums'], mood: 'subdued', feel: 'half_time' }
        ],
        boundary_corrections: [{ section: 'bridge', draft_start_sec: 32.0, verified_start_sec: 31.2 }]
      }
    },
    image: {
      task_id: 'pilot-image-031',
      modality: 'image_bbox_verification',
      resolution: [1000, 600],
      specialist_role: 'Multimodal & VLM QA Lead',
      qa_tier: 'gold_set_adjudicated',
      turnaround_sla: '3_business_days',
      human_catch: 'Tightened parcel bbox to exclude empty counter; quarantined occluded object',
      deliverable: {
        objects: [
          { label: 'parcel', status: 'verified', bbox_xyxy: [160, 120, 460, 480], draft_bbox_xyxy: [120, 90, 540, 510] },
          { label: 'unknown_occluded', status: 'flagged_for_review', bbox_xyxy: [680, 330, 840, 450], note: 'Only top visible; class withheld for second review.' }
        ]
      }
    },
    vlm: {
      task_id: 'pilot-vlm-038',
      modality: 'vlm_grounding_and_reasoning',
      specialist_role: 'Multimodal & VLM QA Lead',
      qa_tier: '2-pass_gold_adjudicated',
      iaa_status: 'calibrated',
      turnaround_sla: '3_business_days',
      human_catch: 'Caught chart reference-line conflation (84% -> 68%), tightened parcel IoU (0.61 -> 0.96), and flagged invalid GUI step',
      deliverable: {
        spatial_grounding: {
          resolution: [1000, 600],
          objects: [
            { label: 'parcel', status: 'verified', bbox_xyxy: [160, 120, 460, 480], draft_bbox_xyxy: [120, 90, 540, 510], iou_after_fix: 0.96 },
            { label: 'unknown_occluded', status: 'quarantined', bbox_xyxy: [680, 330, 840, 450], note: 'Occluded behind foreground bin; class withheld.' }
          ]
        },
        chart_vqa_audit: {
          ai_draft_answer: 'Q3 fulfillment reached 84%.',
          failure_taxonomy: 'visual_hallucination.reference_line_conflation',
          verified_values: { Q1: '54%', Q2: '62%', Q3: '68%', target_line: '84%' },
          grounded_sft_rewrite: 'Q3 fulfillment reached 68%, up from 62% in Q2 and 54% in Q1, remaining 16 points below the 84% dashed target line.'
        },
        gui_trajectory_check: {
          ai_draft_action: 'click("Export PDF")',
          status: 'flagged_disabled_control',
          verified_action_path: ['Reports', 'Export', 'CSV']
        }
      }
    },
    eval: {
      task_id: 'pilot-llm-027',
      modality: 'llm_rubric_rlhf_sft',
      specialist_role: 'LLM Evaluation & Human Feedback Specialist',
      qa_tier: 'senior_rubric_adjudication',
      turnaround_sla: '3_business_days',
      human_catch: 'Penalized Candidate B for hallucinated PDF export & wrong navigation path; authored grounded SFT rewrite',
      deliverable: {
        ranking: ['candidate_a', 'candidate_b'],
        scores: {
          candidate_a: { grounding: 5, completeness: 4, clarity: 5 },
          candidate_b: { grounding: 2, completeness: 2, clarity: 4 }
        },
        rationale: 'Candidate B invents PDF export and cites Settings instead of Reports.',
        sft_rewrite: 'CSV is the only supported format. Open Reports, select Export, then choose CSV.'
      }
    },
    medical: {
      task_id: 'pilot-medical-008',
      modality: 'clinical_claim_audit',
      specialist_role: 'PRC-Licensed Physician (MD) + Registered Nurse (RN)',
      qa_tier: 'blind_clinical_safety_qa',
      turnaround_sla: '3_business_days',
      human_catch: 'Corrected wrong laterality (right -> left knee), contradicted swelling claim, and removed unsupported stair limitation',
      deliverable: {
        claim_audit: [
          { claim: 'Pain after walking', source: 'L1', status: 'supported' },
          { claim: 'Right knee & swelling', source: 'L1-L2', status: 'corrected', fix: 'Left knee; no swelling observed' },
          { claim: 'Unable to climb stairs', source: null, status: 'removed', fix: 'Unsupported in source note' }
        ],
        corrected_summary: 'The patient reported left knee pain after walking [L1]. No swelling was observed [L2].'
      }
    },
    legal: {
      task_id: 'pilot-legal-011',
      modality: 'contract_clause_audit',
      specialist_role: 'Juris Doctor (JD), Bar-Admitted Attorney',
      qa_tier: 'source_grounded_legal_qa',
      turnaround_sla: '3_business_days',
      human_catch: 'Fixed notice window (60 -> 30 days written) and delivery method (email -> tracked mail) with exact clause citations',
      deliverable: {
        claim_audit: [
          { claim: 'Either party may terminate', clause: '§ 8.1', status: 'supported' },
          { claim: '60 days notice', clause: '§ 8.1', status: 'corrected', fix: '30 days written notice' },
          { claim: 'Notice by email', clause: '§ 11.2', status: 'corrected', fix: 'Tracked mail to Schedule A address' }
        ],
        cited_rewrite: 'Either party may terminate on 30 days’ written notice (§ 8.1) via tracked mail to the Schedule A address (§ 11.2).'
      }
    }
  };

  const SERVICE_MAP = {
    speech: 'Speech & Voice AI Evaluation',
    video: 'VLM & Multimodal Data Annotation',
    music: 'VLM & Multimodal Data Annotation',
    image: 'VLM & Multimodal Data Annotation',
    eval: 'RLHF / Preference & Reasoning Data',
    medical: 'Medical AI Evaluation',
    legal: 'Legal AI Evaluation'
  };

  const WORKFLOW_LABELS = {
    speech: 'Speech & Voice AI Evaluation',
    video: 'Video & Robotics Action Boundaries',
    music: 'Music & Generative Audio Structure',
    image: 'Image & VLM Bounding-Box QA',
    eval: 'LLM Rubric Evaluation & SFT Rewrites',
    medical: 'Medical AI Clinical Claim Audit',
    legal: 'Legal Contract & Clause Grounding'
  };

  const BRIEF_MAP = {
    speech: 'Interested in a 50-sample, 3-day Speech pilot (MOS/CMOS listening evaluation and timestamped prosody flags).',
    video: 'Interested in a 50-sample, 3-day Video pilot (frame-accurate action boundaries and occlusion QA).',
    music: 'Interested in a 50-sample, 3-day Music pilot (section boundaries, instrument tags, and mood/tempo QA).',
    image: 'Interested in a 50-sample, 3-day Image/VLM pilot (tight bounding boxes and edge-case escalation).',
    eval: 'Interested in a 50-sample, 3-day LLM Evaluation pilot (rubric scoring, pairwise ranking, and SFT rewrites).',
    medical: 'Interested in a 50-sample, 3-day Medical AI Evaluation pilot (physician-led clinical claim verification).',
    legal: 'Interested in a 50-sample, 3-day Legal AI Evaluation pilot (attorney-led contract and clause grounding).'
  };

  // Exclusive playback for side-by-side speech listening clips
  const speechAudios = [...document.querySelectorAll('[data-speech-audio]')];
  speechAudios.forEach((audio) => {
    audio.addEventListener('play', () => {
      speechAudios.forEach((other) => {
        if (other !== audio && !other.paused) other.pause();
      });
    });
  });

  // Hydrate any JSONL code blocks and copy/download controls (shared with service pages)
  document.querySelectorAll('[data-jsonl-key]').forEach((scope) => {
    const key = scope.dataset.jsonlKey;
    const sample = JSONL_SAMPLES[key];
    if (!sample) return;
    const pre = scope.querySelector('[data-jsonl-code]');
    if (pre) pre.textContent = JSON.stringify(sample, null, 2);

    const copyBtn = scope.querySelector('[data-copy-jsonl]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(sample));
          const prev = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = prev; }, 1600);
        } catch {
          copyBtn.textContent = 'Copy unavailable';
        }
      });
    }

    const downloadBtn = scope.querySelector('[data-download-jsonl]');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const blob = new Blob([`${JSON.stringify(sample)}\n`], { type: 'application/x-ndjson' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `aces-pilot-sample-${key}.jsonl`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      });
    }
  });

  // Interactive bounding-box layer toggles (shared across /pilots#image and /services/vlm-evaluation)
  document.querySelectorAll('[data-box-scope], [data-pilot-panel="image"]').forEach((boxScope) => {
    boxScope.querySelectorAll('[data-box-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isActive = btn.classList.toggle('is-active');
        btn.setAttribute('aria-pressed', String(isActive));
        const box = boxScope.querySelector(`[data-box="${btn.dataset.boxToggle}"]`);
        if (box) box.classList.toggle('is-hidden', !isActive);
      });
    });
  });

  const tablist = document.querySelector('[data-pilot-tabs]');
  if (!tablist) return;
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[data-pilot-panel]')];
  const copyLinkBtn = document.querySelector('[data-copy-link]');
  let activeKey = 'speech';

  function setPanelView(panel, mode) {
    const humanView = panel.querySelector('[data-human-view]');
    const jsonlView = panel.querySelector('[data-jsonl-view]');
    const buttons = panel.querySelectorAll('[data-view-btn]');
    const isJson = mode === 'jsonl';
    if (humanView) humanView.hidden = isJson;
    if (jsonlView) jsonlView.hidden = !isJson;
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.viewBtn === mode));
    });
  }

  function selectKey(key, { updateHash = true, focusTab = false } = {}) {
    const normalized = VALID_KEYS.includes(key) ? key : 'speech';
    activeKey = normalized;

    tabs.forEach((tab) => {
      const selected = tab.dataset.key === normalized;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
      if (selected) {
        tab.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      }
    });

    panels.forEach((panel) => {
      const selected = panel.dataset.pilotPanel === normalized;
      panel.hidden = !selected;
    });

    const workflowInput = document.querySelector('#aces-form input[name="workflow"]');
    const sourcePageInput = document.querySelector('#aces-form input[name="sourcePage"]');
    if (workflowInput) workflowInput.value = WORKFLOW_LABELS[normalized] || normalized;
    if (sourcePageInput) sourcePageInput.value = `${location.pathname}#${normalized}`;

    if (updateHash && window.location.hash !== `#${normalized}`) {
      history.replaceState(null, '', `#${normalized}`);
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectKey(tab.dataset.key));
    tab.addEventListener('keydown', (event) => {
      let dest;
      if (event.key === 'ArrowRight') dest = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') dest = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') dest = 0;
      else if (event.key === 'End') dest = tabs.length - 1;
      else return;
      event.preventDefault();
      selectKey(tabs[dest].dataset.key, { focusTab: true });
    });
  });

  // View switches (Human Review <-> JSONL Deliverable) + workflow CTA
  panels.forEach((panel) => {
    const key = panel.dataset.pilotPanel;
    panel.querySelectorAll('[data-view-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setPanelView(panel, btn.dataset.viewBtn));
    });

    const ctaBtn = panel.querySelector('[data-pilot-cta]');
    if (ctaBtn) {
      ctaBtn.addEventListener('click', () => {
        const serviceSelect = document.getElementById('service');
        const messageField = document.getElementById('message');
        const workflowInput = document.querySelector('#aces-form input[name="workflow"]');
        const sourcePageInput = document.querySelector('#aces-form input[name="sourcePage"]');
        if (serviceSelect && SERVICE_MAP[key]) {
          serviceSelect.value = SERVICE_MAP[key];
        }
        if (workflowInput) {
          workflowInput.value = WORKFLOW_LABELS[key] || key;
        }
        if (sourcePageInput) {
          sourcePageInput.value = `${location.pathname}#${key}`;
        }
        if (messageField && !messageField.value.trim() && BRIEF_MAP[key]) {
          messageField.value = BRIEF_MAP[key];
        }
        const formSection = document.getElementById('pilot-request');
        if (formSection) formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const nameField = document.getElementById('name');
        if (nameField) setTimeout(() => nameField.focus({ preventScroll: true }), 450);
      });
    }
  });

  // Copy deep link button
  if (copyLinkBtn) {
    copyLinkBtn.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}#${activeKey}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyLinkBtn.textContent = 'Link copied';
        setTimeout(() => { copyLinkBtn.textContent = 'Copy link'; }, 1600);
      } catch {
        copyLinkBtn.textContent = `#${activeKey}`;
      }
    });
  }

  // Interactive Video layer filter
  const videoPanel = document.querySelector('[data-pilot-panel="video"]');
  if (videoPanel) {
    const filterBtns = videoPanel.querySelectorAll('[data-video-layer]');
    const rows = videoPanel.querySelectorAll('[data-layer-row]');
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.videoLayer;
        filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        rows.forEach((row) => {
          const match = target === 'all' || row.dataset.layerRow === target;
          row.classList.toggle('is-dimmed', !match);
        });
      });
    });
  }

  // Interactive source-citation highlight for Medical & Legal
  document.querySelectorAll('[data-cite-scope]').forEach((scope) => {
    const chips = scope.querySelectorAll('[data-cite-key]');
    const rows = scope.querySelectorAll('[data-cite-rows]');
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const active = chip.classList.toggle('is-active');
        chips.forEach((c) => { if (c !== chip) c.classList.remove('is-active'); });
        const key = active ? chip.dataset.citeKey : '';
        rows.forEach((row) => {
          const refs = (row.dataset.citeRows || '').split(',');
          row.classList.toggle('is-highlighted', Boolean(key && refs.includes(key)));
        });
      });
    });
  });

  // Initialize from hash
  const initialHash = window.location.hash.replace('#', '').toLowerCase();
  selectKey(VALID_KEYS.includes(initialHash) ? initialHash : 'speech', { updateHash: false });

  window.addEventListener('hashchange', () => {
    const next = window.location.hash.replace('#', '').toLowerCase();
    if (VALID_KEYS.includes(next)) selectKey(next, { updateHash: false });
  });
})();
