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
          { id: 'clip_a', mos: 4.4, status: 'verified', note: 'Smooth delivery across the clause; natural inflection.' },
          { id: 'clip_b', mos: 3.0, status: 'flagged', note: 'Final syllable carries unnatural pitch stress and abrupt cutoff.' }
        ],
        ab_comparison: {
          pair: ['clip_c', 'clip_d'],
          cmos: -1,
          cmos_scale: '+ favors first clip, - favors second clip',
          preferred: 'clip_d',
          timestamp_flag: '0:01.8',
          rationale: 'Real human narration: Clip D flows as one phrase; Clip C drops into a 0.55s mid-phrase pause at 0:01.8.'
        }
      },
      lens_receipt: {
        lens: 'native_ear',
        claim_ref: '/deliverable/ab_comparison/preferred',
        verdict: 'supported',
        evidence_refs: ['/deliverable/ab_comparison/timestamp_flag', '/deliverable/ab_comparison/rationale'],
        evidence_status: { '/deliverable/ab_comparison/timestamp_flag': 'observed', '/deliverable/ab_comparison/rationale': 'observed' },
        decisive_detail: 'Clip C inserts an abrupt 0.55s mid-phrase pause at 0:01.8; Clip D maintains natural human narration flow.',
        gap: null,
        adjudication: null
      }
    },
    video: {
      task_id: 'pilot-ego-vla-s005',
      workload: 'robotics_vla_bimanual_policy',
      source_clip: 'ego-packing-glimpse.mp4 (00:26-00:38 of 20:00 episode)',
      fps: 30,
      specialist_role: 'Robotics & Egocentric VLA Specialist',
      qa_tier: '2-pass_bimanual_adjudicated',
      turnaround_sla: '3_business_days',
      human_catch: 'Purged out-of-domain COCO false positives (knife 0.39, toothbrush 0.31), corrected swapped egocentric L/R hands, and verified bimanual skill primitives',
      deliverable: {
        skill_primitive: 'bag_insert',
        coordination_mode: 'bimanual_asymmetric_support',
        time_range_sec: [28.0, 41.0],
        left_hand: { active: true, verb: 'hold_open', object: 'blue_plastic_bag', contact_state: 'grasping', grasp_type: 'precision_pinch' },
        right_hand: { active: true, verb: 'pick_and_insert', object: 'amber_spray_bottle', contact_state: 'grasping', grasp_type: 'power_wrap' },
        source_location: 'white_metal_rack_shelf_2',
        destination_location: 'blue_plastic_bag',
        affordances: ['graspable_bottle_body', 'flexible_bag_opening'],
        pre_condition: 'Three amber spray bottles stand upright on shelf 2; blue plastic bag held open in left hand.',
        post_condition: 'Spray bottles inserted upright into blue plastic bag; shelf 2 left edge cleared.'
      },
      lens_receipt: {
        lens: 'operator',
        claim_ref: '/deliverable/time_range_sec',
        verdict: 'supported',
        evidence_refs: ['/deliverable/left_hand', '/deliverable/right_hand'],
        evidence_status: { '/deliverable/left_hand': 'observed', '/deliverable/right_hand': 'observed' },
        decisive_detail: 'Purged COCO false positives and trimmed idle pre-reach hover to align exact bimanual grasp onset and insertion.',
        gap: null,
        adjudication: null
      }
    },
    music: {
      task_id: 'pilot-music-014',
      modality: 'music_structure_and_listener_lens',
      excerpt_seconds: 50.4,
      specialist_role: 'Music & Generative Audio Annotation Specialist',
      qa_tier: '2-pass_ear_verified',
      turnaround_sla: '3_business_days',
      human_catch: 'Shifted Bridge boundary from 0:32.0 to 0:31.2 on synth pad entry; paired with Listener Lens search-fit audit',
      deliverable: {
        sections: [
          { section: 'verse', start_sec: 0.0, end_sec: 12.0, instruments: ['clean_guitar', 'bass', 'light_drums'], mood: 'reflective', tempo_bpm: 100 },
          { section: 'chorus', start_sec: 12.0, end_sec: 31.2, instruments: ['layered_guitars', 'bass', 'full_kit'], mood: 'upbeat', tempo_bpm: 100 },
          { section: 'bridge', start_sec: 31.2, end_sec: 50.4, instruments: ['synth_pad', 'bass', 'sparse_drums'], mood: 'subdued', feel: 'half_time' }
        ],
        boundary_corrections: [{ section: 'bridge', draft_start_sec: 32.0, verified_start_sec: 31.2 }]
      },
      lens_receipt: {
        lens: 'listener',
        claim_ref: '/deliverable/boundary_corrections/0',
        verdict: 'supported',
        evidence_refs: ['/deliverable/sections/2'],
        evidence_status: { '/deliverable/sections/2': 'observed' },
        decisive_detail: 'Synth pad entry and half-time groove shift occur at 0:31.2, 0.8s earlier than the AI beat-grid split at 0:32.0.',
        gap: null,
        adjudication: null
      }
    },
    image: {
      task_id: 'pilot-image-031',
      modality: 'image_bbox_and_document_ocr',
      document: 'INV-2026-04189 (Pacific Freight & Logistics Corp.)',
      resolution: [1280, 720],
      specialist_role: 'Multimodal & Document OCR QA Lead',
      qa_tier: 'gold_set_adjudicated',
      turnaround_sla: '3_business_days',
      human_catch: 'Corrected invoice digit misread ($1,340 -> $1,840), fixed Operating Margin row shift (24.5% -> 11.8%), and quarantined stamp-obscured approval code as unknown_occluded',
      deliverable: {
        boxes: [
          { field: 'SKU-4402_amount', status: 'verified', bbox_xyxy: [968, 198, 1138, 238], draft_ocr: '$1,340.00', verified_ocr: '$1,840.00' },
          { field: 'FY25_operating_margin', status: 'verified', bbox_xyxy: [696, 480, 1134, 526], draft_ocr: '24.5%', verified_ocr: '11.8%' },
          { field: 'approval_code', status: 'flagged_for_review', label: 'unknown_occluded', bbox_xyxy: [244, 484, 457, 540], draft_ocr: 'AUTH-829', note: 'Obscured by CLEARED / RECEIVED rubber stamp; characters withheld.' }
        ]
      },
      lens_receipt: {
        lens: 'analyst',
        claim_ref: '/deliverable/boxes/1/draft_ocr',
        verdict: 'unsupported',
        evidence_refs: ['/deliverable/boxes/0', '/deliverable/boxes/1', '/deliverable/boxes/2'],
        evidence_status: { '/deliverable/boxes/0': 'observed', '/deliverable/boxes/1': 'observed', '/deliverable/boxes/2': 'observed' },
        decisive_detail: 'Corrected digit OCR ($1,340 -> $1,840), Operating Margin row shift (24.5% -> 11.8%), and quarantined stamp-obscured approval code.',
        gap: 'OCR draft hallucinated occluded stamp characters and shifted table row alignment up to Gross Margin.',
        adjudication: null
      }
    },
    vlm: {
      task_id: 'pilot-vlm-038',
      modality: 'vlm_grounding_and_ocr',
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
      },
      lens_receipt: {
        lens: 'analyst',
        claim_ref: '/deliverable/chart_vqa_audit/ai_draft_answer',
        verdict: 'unsupported',
        evidence_refs: ['/deliverable/chart_vqa_audit/verified_values'],
        evidence_status: { '/deliverable/chart_vqa_audit/verified_values': 'observed' },
        decisive_detail: '84% is the dashed target line; observed Q3 fulfillment bar is 68%.',
        gap: 'Model conflated the dashed target reference line with the Q3 actual bar.',
        adjudication: null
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
      },
      lens_receipt: {
        lens: 'engineer',
        claim_ref: '/deliverable/ranking',
        verdict: 'supported',
        evidence_refs: ['/deliverable/rationale', '/deliverable/sft_rewrite'],
        evidence_status: { '/deliverable/rationale': 'observed', '/deliverable/sft_rewrite': 'observed' },
        decisive_detail: 'Candidate B invented an unsupported PDF export option and cited the wrong menu path.',
        gap: null,
        adjudication: null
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
      },
      lens_receipt: {
        lens: 'clinician',
        claim_ref: '/deliverable/claim_audit/1',
        verdict: 'unsupported',
        evidence_refs: ['/deliverable/corrected_summary'],
        evidence_status: { '/deliverable/corrected_summary': 'observed' },
        decisive_detail: 'Chart lines L1–L2 document left knee pain with no swelling, contradicting the draft right-knee swelling claim.',
        gap: 'Wrong laterality and contradicted swelling finding in clinical summary.',
        adjudication: null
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
      },
      lens_receipt: {
        lens: 'counsel',
        claim_ref: '/deliverable/claim_audit/1',
        verdict: 'unsupported',
        evidence_refs: ['/deliverable/cited_rewrite'],
        evidence_status: { '/deliverable/cited_rewrite': 'observed' },
        decisive_detail: 'Section 8.1 requires 30 days written notice (not 60) and Section 11.2 requires tracked mail (not email).',
        gap: 'Misstated both termination notice period and notice delivery method.',
        adjudication: null
      }
    }
  };

  const SERVICE_MAP = {
    speech: 'Speech & Voice AI Evaluation',
    video: 'Egocentric Video & Robotics (VLA)',
    music: 'Music & Audio Annotation',
    image: 'Image, Vision & Document OCR',
    eval: 'RLHF / Preference & Reasoning Data',
    medical: 'Medical AI Evaluation',
    legal: 'Legal AI Evaluation'
  };

  const WORKFLOW_LABELS = {
    speech: 'Speech & Voice AI Evaluation',
    video: 'Egocentric Video, VLA & Robotics Data',
    music: 'Music & Generative Audio Structure',
    image: 'Image & Document OCR Bounding-Box QA',
    eval: 'LLM Rubric Evaluation & SFT Rewrites',
    medical: 'Medical AI Clinical Claim Audit',
    legal: 'Legal Contract & Clause Grounding'
  };

  const BRIEF_MAP = {
    speech: 'Interested in a 50-sample, 3-business-day Speech pilot (Native Ear Lens: MOS/CMOS listening evaluation and timestamped prosody flags).',
    video: 'Interested in a 50-clip, 3-business-day Egocentric Video / VLA pilot (Operator Lens: bimanual skill primitives, grasp taxonomy, detector QA, and VLM JSONL deliverables).',
    music: 'Interested in a 50-sample, 3-business-day Music pilot (section boundaries, instrument tags, and Listener Lens search-fit pairs).',
    image: 'Interested in a 50-sample, 3-business-day Image & Document OCR pilot (Analyst Lens: tight bounding boxes, occlusion quarantine, and OCR verification).',
    eval: 'Interested in a 50-sample, 3-business-day LLM Evaluation pilot (rubric scoring, pairwise ranking, and SFT rewrites).',
    medical: 'Interested in a 50-sample, 3-business-day Medical AI Evaluation pilot (Clinician Lens: physician-led clinical claim verification).',
    legal: 'Interested in a 50-sample, 3-business-day Legal AI Evaluation pilot (Counsel Lens: attorney-led contract and clause grounding).'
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
    if (!JSONL_SAMPLES[key]) return;
    const pre = scope.querySelector('[data-jsonl-code]');
    if (pre) pre.textContent = JSON.stringify(JSONL_SAMPLES[key], null, 2);

    const copyBtn = scope.querySelector('[data-copy-jsonl]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(JSONL_SAMPLES[key]));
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
        const suffix = scope.dataset.jsonlSuffix ? `-${scope.dataset.jsonlSuffix}` : '';
        const blob = new Blob([`${JSON.stringify(JSONL_SAMPLES[key])}\n`], { type: 'application/x-ndjson' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `aces-pilot-sample-${key}${suffix}.jsonl`;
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
        boxScope.querySelectorAll(`[data-box="${btn.dataset.boxToggle}"]`).forEach((box) => {
          box.classList.toggle('is-hidden', !isActive);
        });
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
      if (!selected) {
        const vid = panel.querySelector('[data-ego-video]');
        if (vid && !vid.paused) vid.pause();
      }
    });
    if (normalized === 'video') {
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }

    const workflowInput = document.querySelector('#aces-form input[name="workflow"]');
    const sourcePageInput = document.querySelector('#aces-form input[name="sourcePage"]');
    const sampleInput = document.querySelector('#aces-form input[name="selectedSample"]');
    if (workflowInput) workflowInput.value = WORKFLOW_LABELS[normalized] || normalized;
    if (sourcePageInput) sourcePageInput.value = `${location.pathname}#${normalized}`;
    if (sampleInput) sampleInput.value = `pilots-${normalized}`;
    try { if (typeof window.va === 'function') window.va('event', { name: 'sample_opened', data: { service: normalized, source_page: 'pilots' } }); } catch (_) {}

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
        const sampleInput = document.querySelector('#aces-form input[name="selectedSample"]');
        if (serviceSelect && SERVICE_MAP[key]) {
          serviceSelect.value = SERVICE_MAP[key];
        }
        if (workflowInput) {
          workflowInput.value = WORKFLOW_LABELS[key] || key;
        }
        if (sourcePageInput) {
          sourcePageInput.value = `${location.pathname}#${key}`;
        }
        if (sampleInput) {
          sampleInput.value = `pilots-${key}`;
        }
        if (messageField && (!messageField.value.trim() || messageField.dataset.prefilled === 'yes') && BRIEF_MAP[key]) {
          messageField.value = BRIEF_MAP[key];
          messageField.dataset.prefilled = 'yes';
        }
        try { if (typeof window.va === 'function') window.va('event', { name: 'sample_scope_clicked', data: { service: VALID_KEYS.includes(key) ? key : 'general', source_page: 'pilots' } }); } catch (_) {}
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

  // Interactive Egocentric Video, VLA & 5-Workload Glimpse Workbench
  const videoPanel = document.querySelector('[data-pilot-panel="video"]');
  if (videoPanel) {
    const EGO_CLIPS = {
      packing: {
        src: '/video/ego-packing-glimpse.mp4',
        poster: '/video/ego-packing-poster.webp',
        badge: '12s Glimpse · 00:26–00:38 (Packing)',
        duration: 12,
        qaVerifiedNote: '<strong>QA adjudication:</strong> Purged raw COCO false positives (<code>knife 0.39</code>, <code>toothbrush 0.31</code>) and fixed swapped egocentric L/R hand labels.',
        qaDraftNote: '<strong>AI Draft failures exposed:</strong> Raw detector labeled spray-bottle nozzles as <code>knife 0.39</code>, sponges as <code>toothbrush 0.31</code>, and flipped the right arm to <code>L-HAND</code>.',
        steps: [
          {
            start: 0, end: 2.5,
            skill: 'bag_open_or_unfold', coord: 'bimanual_symmetric',
            action: 'Unfold and stretch open the blue plastic bag handles in front of shelf 2 before loading bottles.',
            lhVerb: 'unfold_and_open · blue_plastic_bag', lhMeta: 'grasping · precision_pinch',
            rhVerb: 'unfold_and_open · blue_plastic_bag', rhMeta: 'grasping · finger_spread_open',
            flow: 'in_hands → in_hands (bag open)',
            affordances: 'flexible_bag_opening · separable_plastic_handles',
            narration: '“...put the spray bottle here inside the plastic...”',
            verifiedBoxes: [
              { label: 'L-HAND: unfold_open', kind: 'lhand', b: [0.15, 0.63, 0.31, 0.96] },
              { label: 'blue_plastic_bag', kind: 'vlm', b: [0.32, 0.52, 0.76, 0.94] },
              { label: 'amber_spray_bottles', kind: 'vlm', b: [0.54, 0.25, 0.66, 0.54] },
              { label: 'bottle 0.57', kind: 'cv', b: [0.81, 0.27, 0.93, 0.52] }
            ],
            draftBoxes: [
              { label: 'R-HAND [SWAPPED]', kind: 'err', b: [0.15, 0.63, 0.31, 0.96] },
              { label: 'kite 0.64 [FALSE POS]', kind: 'err', b: [0.30, 0.50, 0.78, 0.95] },
              { label: 'refrigerator 0.61 [FALSE POS]', kind: 'err', b: [0.48, 0.04, 0.98, 0.94] }
            ]
          },
          {
            start: 2.5, end: 12.1,
            skill: 'bag_insert', coord: 'bimanual_asymmetric_support',
            action: 'Hold the flexible blue bag open with the left hand while picking and inserting amber spray bottles from shelf 2 with the right hand.',
            lhVerb: 'hold_open · blue_plastic_bag', lhMeta: 'grasping · precision_pinch',
            rhVerb: 'pick_and_insert · amber_spray_bottle', rhMeta: 'grasping · power_wrap',
            flow: 'white_metal_rack_shelf_2 → blue_plastic_bag',
            affordances: 'graspable_bottle_body · flexible_bag_opening',
            narration: '“...and I’ll insert it with this on the trolley...”',
            verifiedBoxes: [
              { label: 'R-HAND: pick_and_insert', kind: 'rhand', b: [0.69, 0.53, 0.94, 0.80] },
              { label: 'sink 0.53', kind: 'cv', b: [0.01, 0.13, 0.19, 0.22] },
              { label: 'amber_spray_bottle', kind: 'vlm', b: [0.55, 0.35, 0.72, 0.68] },
              { label: 'blue_plastic_bag', kind: 'vlm', b: [0.35, 0.52, 0.72, 0.96] }
            ],
            draftBoxes: [
              { label: 'L-HAND [SWAPPED]', kind: 'err', b: [0.69, 0.53, 0.94, 0.80] },
              { label: 'knife 0.39 [FALSE POS]', kind: 'err', b: [0.65, 0.25, 0.72, 0.48] },
              { label: 'toothbrush 0.31 [FALSE POS]', kind: 'err', b: [0.82, 0.41, 0.91, 0.53] }
            ]
          }
        ],
        tracks: {
          left: [
            { label: 'Unfold blue bag', s: 0, w: 20.8, cls: '' },
            { label: 'Hold blue bag open (support)', s: 20.8, w: 79.2, cls: '' }
          ],
          right: [
            { label: 'Stretch rim', s: 0, w: 20.8, cls: 'is-right' },
            { label: 'Pick & insert amber spray bottles (×3)', s: 20.8, w: 79.2, cls: 'is-right' }
          ],
          audio: [
            { label: '“...spray bottle inside the plastic...”', s: 0, w: 46, cls: 'is-audio' },
            { label: 'Bag rustling', s: 46, w: 22, cls: 'is-idle' },
            { label: '“...insert it on the trolley...”', s: 68, w: 32, cls: 'is-audio' }
          ]
        }
      },
      disassembly: {
        src: '/video/ego-disassembly-glimpse.mp4',
        poster: '/video/ego-disassembly-poster.webp',
        badge: '12s Glimpse · 02:56–03:08 (Tool Disassembly)',
        duration: 12,
        qaVerifiedNote: '<strong>QA adjudication:</strong> Purged false <code>refrigerator 0.78</code> (metal rack) &amp; <code>scissors 0.65</code> (screwdriver) boxes; verified left-hand nut counter-torque.',
        qaDraftNote: '<strong>AI Draft failures exposed:</strong> Raw COCO detector misclassified the white metal rack as <code>refrigerator 0.78</code>, the screwdriver as <code>scissors</code>, and flipped bare watch-hand to <code>R-HAND</code>.',
        steps: [
          {
            start: 0, end: 9.0,
            skill: 'unscrew_fastener', coord: 'bimanual_tool_counter_torque',
            action: 'Drive Phillips screwdriver counterclockwise with the gloved right hand while the bare left hand stabilizes the inner hex nut behind shelf 1.',
            lhVerb: 'stabilize_nut · hex_nut', lhMeta: 'grasping · precision_pinch',
            rhVerb: 'unscrew_bolt · phillips_screwdriver', rhMeta: 'grasping · screwdriver_twist',
            flow: 'rack_shelf_1_front_right_corner → in_hands',
            affordances: 'phillips_screw_head · hex_nut_counter_torque · threaded_fastener',
            narration: '“Same routine for this side...”',
            verifiedBoxes: [
              { label: 'L-HAND: stabilize_nut', kind: 'lhand', b: [0.50, 0.28, 0.63, 0.49] },
              { label: 'phillips_screwdriver', kind: 'vlm', b: [0.55, 0.22, 0.86, 0.38] },
              { label: 'hex_bolt', kind: 'vlm', b: [0.53, 0.25, 0.59, 0.32] },
              { label: 'rack_shelf_1_panel', kind: 'vlm', b: [0.02, 0.14, 0.62, 0.38] }
            ],
            draftBoxes: [
              { label: 'R-HAND [SWAPPED]', kind: 'err', b: [0.50, 0.28, 0.63, 0.49] },
              { label: 'refrigerator 0.78 [FALSE POS]', kind: 'err', b: [0.02, 0.08, 0.94, 0.92] },
              { label: 'scissors 0.62 [FALSE POS]', kind: 'err', b: [0.57, 0.21, 0.85, 0.37] }
            ]
          },
          {
            start: 9.0, end: 11.0,
            skill: 'pick_and_place', coord: 'unimanual_left',
            action: 'Stage the freshly detached hex bolt and nut from the top corner onto the shelf 2 hardware pile.',
            lhVerb: 'place_fastener · hex_bolt', lhMeta: 'grasping · precision_pinch',
            rhVerb: 'hold_screwdriver · phillips_screwdriver', rhMeta: 'resting · power_wrap',
            flow: 'rack_shelf_1_front_right_corner → rack_shelf_2_surface',
            affordances: 'flat_staging_surface · hardware_grouping',
            narration: '“...dismantling this screw to get the metal...”',
            verifiedBoxes: [
              { label: 'rack_shelf_2_panel', kind: 'vlm', b: [0.26, 0.52, 0.94, 0.96] },
              { label: 'metal_wrench', kind: 'vlm', b: [0.55, 0.62, 0.68, 0.78] },
              { label: 'hex_bolt', kind: 'vlm', b: [0.35, 0.60, 0.44, 0.70] }
            ],
            draftBoxes: [
              { label: 'refrigerator 0.68 [FALSE POS]', kind: 'err', b: [0.16, 0.08, 0.96, 0.96] },
              { label: 'knife 0.26 [FALSE POS]', kind: 'err', b: [0.54, 0.61, 0.69, 0.79] }
            ]
          },
          {
            start: 11.0, end: 12.1,
            skill: 'inspect_or_read', coord: 'bimanual_asymmetric_support',
            action: 'Tactilely locate the next inner hex nut with left fingers while realigning the Phillips screwdriver tip.',
            lhVerb: 'locate_nut · hex_nut', lhMeta: 'touching · precision_pinch',
            rhVerb: 'realign_screwdriver · phillips_screwdriver', rhMeta: 'grasping · power_wrap',
            flow: 'rack_shelf_1_front_right_corner → rack_shelf_1_front_right_corner',
            affordances: 'tactile_nut_localization · phillips_screw_head',
            narration: '“...securing all of the remaining...”',
            verifiedBoxes: [
              { label: 'L-HAND: locate_nut', kind: 'lhand', b: [0.48, 0.31, 0.59, 0.53] },
              { label: 'R-HAND: realign_tool', kind: 'rhand', b: [0.59, 0.31, 0.76, 0.56] },
              { label: 'phillips_screwdriver', kind: 'vlm', b: [0.64, 0.45, 0.82, 0.68] }
            ],
            draftBoxes: [
              { label: 'R-HAND [SWAPPED]', kind: 'err', b: [0.48, 0.31, 0.59, 0.53] },
              { label: 'scissors 0.58 [FALSE POS]', kind: 'err', b: [0.62, 0.42, 0.83, 0.69] }
            ]
          }
        ],
        tracks: {
          left: [
            { label: 'Stabilize inner hex nut', s: 0, w: 75, cls: '' },
            { label: 'Stage bolt', s: 75, w: 16.7, cls: '' },
            { label: 'Locate', s: 91.7, w: 8.3, cls: '' }
          ],
          right: [
            { label: 'Twist Phillips screwdriver (counterclockwise)', s: 0, w: 75, cls: 'is-right' },
            { label: 'Hold tool', s: 75, w: 16.7, cls: 'is-idle' },
            { label: 'Align', s: 91.7, w: 8.3, cls: 'is-right' }
          ],
          audio: [
            { label: '“Same routine for this side.”', s: 0, w: 42, cls: 'is-audio' },
            { label: 'Metal screw turns', s: 42, w: 28, cls: 'is-idle' },
            { label: '“Dismantling this screw...”', s: 70, w: 30, cls: 'is-audio' }
          ]
        }
      }
    };

    const EGO_WORKLOADS = {
      vla: {
        title: 'Pipeline-Ready JSONL Record · Robotics & VLA Policy',
        desc: '<strong>Robotics &amp; VLA Policies:</strong> Frame-grounded bimanual manipulation primitives, left/right hand verbs, grasp taxonomy, counter-torque coordination, affordances, and pre/post conditions formatted for LeRobot, RLDS, or custom policy training.',
        brief: 'Interested in a 50-clip, 3-business-day Egocentric Robotics / VLA pilot (bimanual skill primitives, grasp taxonomy, affordances, and pre/post conditions).',
        sample: JSONL_SAMPLES.video
      },
      vlm: {
        title: 'Pipeline-Ready JSONL Record · VLM State-Change & Next-Action VQA',
        desc: '<strong>VLM Grounding &amp; VQA:</strong> Multi-frame pre→post state-change reasoning, dense egocentric captions, and autoregressive next-action prediction in ShareGPT / Qwen-VL / LLaVA / Gemini multimodal conversation format (1,419 pairs across 40 min).',
        brief: 'Interested in a 50-clip, 3-business-day Egocentric VLM pilot (dense captions, pre->post state-change VQA, and next-action prediction JSONL).',
        sample: {
          id: 'vlm_0391',
          task_type: 'state_change_reasoning',
          source_episode: 'e067ca8c (4-tier rack disassembly)',
          timestamp_range_sec: [710.0, 739.0],
          images: ['frames/frame_0356.jpg', 'frames/frame_0370.jpg'],
          conversations: [
            { role: 'user', content: '<image>\n<image>\nCompare the workspace state before (11:50) and after (12:19). What were the pre-condition, executed action, and resulting post-condition?' },
            { role: 'assistant', content: 'Pre-condition: All 4 corners and 8 gusset brackets of rack_shelf_1_panel are unbolted atop the slotted metal posts. Executed Action: Lift detached shelf panel clear of posts, unhook red_paws_eco_bag from doorknob, and slide panel inside (detach_panel -> bag_insert). Post-condition: Top tier of rack frame is open; shelf 1 panel is packed in red_paws_eco_bag on floor_left.' }
          ]
        }
      },
      qa: {
        title: 'Pipeline-Ready JSONL Record · CV Detector Hallucination & Handedness QA',
        desc: '<strong>CV Detector QA:</strong> Human adjudication over auto-labeling pipelines—quarantining out-of-domain COCO false positives (e.g., <code>knife 0.39</code>, <code>toothbrush 0.31</code>, <code>refrigerator 0.78</code>) and correcting egocentric L/R hand inversions.',
        brief: 'Interested in a 50-clip, 3-business-day Egocentric CV Detector QA pilot (hallucination purge, hand-object contact verification, and L/R handedness adjudication).',
        sample: {
          task_id: 'pilot-ego-qa-034',
          workload: 'cv_detector_hallucination_qa',
          frame_timestamp_sec: 34.0,
          qa_summary: { raw_coco_boxes: 714, verified_boxes: 139, false_positives_purged: 575 },
          frame_audit: [
            { raw_label: 'knife', raw_score: 0.39, decision: 'purged_false_positive', actual_object: 'amber_spray_bottle_nozzle' },
            { raw_label: 'toothbrush', raw_score: 0.31, decision: 'purged_false_positive', actual_object: 'yellow_sponge_pack' },
            { raw_label: 'sink', raw_score: 0.53, decision: 'verified', bbox_norm: [0.0125, 0.1347, 0.1898, 0.1986] },
            { raw_hand_side: 'left', decision: 'corrected_egocentric_side', verified_hand_side: 'right', bbox_norm: [0.7311, 0.5461, 0.9443, 0.7885] }
          ]
        }
      },
      audio: {
        title: 'Pipeline-Ready JSONL Record · Egocentric Speech + Acoustic Event Sync',
        desc: '<strong>Ego Speech + Acoustics:</strong> Domain- &amp; accent-normalized English narration (fixing ASR errors like <code>"rock" → "rack"</code>, <code>"wedge" → "wrench"</code>, <code>"echo bag" → "eco bag"</code>) synchronized to manipulation sounds (metal clinks, plastic rustling, drops).',
        brief: 'Interested in a 50-clip, 3-business-day Egocentric Audio-Visual pilot (domain-normalized ASR narration synced to manipulation acoustic events).',
        sample: {
          task_id: 'pilot-ego-av-001',
          workload: 'ego_audio_visual_alignment',
          time_range_sec: [0.2, 8.4],
          asr_raw_whisper: 'Okay, for our next task, we\'ll dismantle this rock using this glue on this wedge.',
          human_normalized_transcript: 'Okay, for our next task, we\'ll dismantle this rack using this screwdriver and this wrench.',
          asr_corrections: [
            { raw: 'rock', verified: 'rack' },
            { raw: 'glue', verified: 'screwdriver' },
            { raw: 'wedge', verified: 'wrench' }
          ],
          acoustic_events: [
            { start_sec: 8, end_sec: 10, event_type: 'object_impact_or_clink', max_db: -21.4 },
            { start_sec: 10, end_sec: 14, event_type: 'plastic_rustling_or_bag_handling', max_db: -24.1 }
          ]
        }
      },
      planning: {
        title: 'Pipeline-Ready JSONL Record · Long-Horizon Task & Object State Graph',
        desc: '<strong>Long-Horizon SOPs &amp; World Models:</strong> Hierarchical 20-minute workflow decomposition (19–20 tasks/episode) paired with persistent object trajectories (e.g., <code>fog_machine: shelf_4 → red_eco_bag → folding_rolling_crate</code>).',
        brief: 'Interested in a 50-episode, 3-business-day Long-Horizon Egocentric SOP / World-Model pilot (hierarchical task graphs and persistent object state tracking).',
        sample: {
          task_id: 'pilot-ego-world-009',
          workload: 'long_horizon_object_state_graph',
          episode_duration_sec: 1199.95,
          object_name: 'fog_machine',
          interaction_count: 9,
          active_span: ['06:06', '14:52'],
          initial_location: 'white_metal_rack_shelf_4',
          final_location: 'folding_rolling_crate',
          state_transitions: [
            { ts: '06:06', skill: 'pick_and_place', from: 'white_metal_rack_shelf_4', to: 'floor_center', note: 'Tested fit against S30 & Lotus boxes (too tight)' },
            { ts: '06:58', skill: 'bag_insert', from: 'floor_center', to: 'red_eco_bag', note: 'Temporarily packed with wired remote & cables' },
            { ts: '14:35', skill: 'pick_and_place', from: 'red_eco_bag', to: 'folding_rolling_crate', note: 'Seated flat inside locked rolling crate for transport' }
          ]
        }
      }
    };

    const videoEl = videoPanel.querySelector('[data-ego-video]');
    const svgEl = videoPanel.querySelector('[data-ego-svg]');
    const badgeEl = videoPanel.querySelector('[data-ego-badge]');
    const clockEl = videoPanel.querySelector('[data-ego-clock]');
    const skillEl = videoPanel.querySelector('[data-ego-skill]');
    const coordEl = videoPanel.querySelector('[data-ego-coord]');
    const muteBtn = videoPanel.querySelector('[data-ego-mute]');
    const qaPillEl = videoPanel.querySelector('[data-ego-qa-pill]');
    const actionEl = videoPanel.querySelector('[data-ego-action]');
    const lhVerbEl = videoPanel.querySelector('[data-ego-lh-verb]');
    const lhMetaEl = videoPanel.querySelector('[data-ego-lh-meta]');
    const rhVerbEl = videoPanel.querySelector('[data-ego-rh-verb]');
    const rhMetaEl = videoPanel.querySelector('[data-ego-rh-meta]');
    const flowEl = videoPanel.querySelector('[data-ego-flow]');
    const affEl = videoPanel.querySelector('[data-ego-affordances]');
    const narrEl = videoPanel.querySelector('[data-ego-narration]');
    const qaNoteEl = videoPanel.querySelector('[data-ego-qa-note]');
    const playheadEl = videoPanel.querySelector('[data-ego-playhead]');
    const tracksScope = videoPanel.querySelector('[data-ego-tracks]');
    const workloadDescEl = videoPanel.querySelector('[data-ego-workload-desc]');
    const jsonlTitleEl = videoPanel.querySelector('[data-ego-jsonl-title]');
    const jsonlCodeEl = videoPanel.querySelector('[data-jsonl-code]');

    let currentClipKey = 'packing';
    let currentOverlay = 'verified';

    const BOX_STYLES = {
      lhand: { stroke: '#38bdf8', fill: 'rgba(10,20,48,0.82)', text: '#7dd3fc', dash: '' },
      rhand: { stroke: '#fb923c', fill: 'rgba(10,20,48,0.82)', text: '#fdba74', dash: '' },
      cv: { stroke: '#34d399', fill: 'rgba(6,38,28,0.82)', text: '#6ee7b7', dash: '' },
      vlm: { stroke: '#fbbf24', fill: 'rgba(20,24,38,0.82)', text: '#fde68a', dash: '' },
      err: { stroke: '#ef4444', fill: 'rgba(127,29,29,0.88)', text: '#fecaca', dash: '10 6' }
    };

    function fmtClock(sec) {
      const s = Math.max(0, Math.min(12, Math.floor(sec)));
      return `00:${String(s).padStart(2, '0')} / 00:12`;
    }

    function renderSvgBoxes(step) {
      if (!svgEl) return;
      if (currentOverlay === 'clean') {
        svgEl.innerHTML = '';
        return;
      }
      const list = currentOverlay === 'ai_draft' ? step.draftBoxes : step.verifiedBoxes;
      svgEl.innerHTML = (list || []).map((item) => {
        const st = BOX_STYLES[item.kind] || BOX_STYLES.vlm;
        const [x1, y1, x2, y2] = item.b;
        const px = Math.round(x1 * 1280);
        const py = Math.round(y1 * 720);
        const pw = Math.max(24, Math.round((x2 - x1) * 1280));
        const ph = Math.max(24, Math.round((y2 - y1) * 720));
        const tw = Math.min(440, item.label.length * 10.5 + 22);
        const ty = py > 42 ? py - 30 : py + 6;
        return `<g>
          <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="6" fill="none" stroke="${st.stroke}" stroke-width="3.5" ${st.dash ? `stroke-dasharray="${st.dash}"` : ''}/>
          <rect x="${px}" y="${ty}" width="${tw}" height="28" rx="5" fill="${st.fill}"/>
          <text x="${px + 10}" y="${ty + 19}" fill="${st.text}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="16" font-weight="700">${item.label}</text>
        </g>`;
      }).join('');
    }

    function renderTracks(clip) {
      ['left', 'right', 'audio'].forEach((trackName) => {
        const container = videoPanel.querySelector(`[data-ego-track="${trackName}"]`);
        if (!container) return;
        container.innerHTML = (clip.tracks[trackName] || []).map((seg) => {
          const seekSec = ((seg.s / 100) * clip.duration).toFixed(2);
          return `<button type="button" class="seg ${seg.cls}" style="--s:${seg.s}%;--w:${seg.w}%" data-ego-seek="${seekSec}" title="Jump to ${fmtClock(Number(seekSec))}">${seg.label}</button>`;
        }).join('');
      });
      videoPanel.querySelectorAll('[data-ego-seek]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!videoEl) return;
          videoEl.currentTime = Number(btn.dataset.egoSeek);
          syncAtTime(videoEl.currentTime);
        });
      });
    }

    function syncAtTime(t) {
      const clip = EGO_CLIPS[currentClipKey];
      if (!clip) return;
      const step = clip.steps.find((s) => t >= s.start && t < s.end) || clip.steps[clip.steps.length - 1];
      if (clockEl) clockEl.textContent = fmtClock(t);
      if (skillEl) skillEl.textContent = step.skill;
      if (coordEl) coordEl.textContent = step.coord;
      if (actionEl) actionEl.textContent = step.action;
      if (lhVerbEl) lhVerbEl.textContent = step.lhVerb;
      if (lhMetaEl) lhMetaEl.textContent = step.lhMeta;
      if (rhVerbEl) rhVerbEl.textContent = step.rhVerb;
      if (rhMetaEl) rhMetaEl.textContent = step.rhMeta;
      if (flowEl) flowEl.textContent = step.flow;
      if (affEl) affEl.textContent = step.affordances;
      if (narrEl) narrEl.textContent = step.narration;

      const isDraft = currentOverlay === 'ai_draft';
      if (qaPillEl) {
        qaPillEl.textContent = isDraft ? 'AI Draft Errors' : 'QA Verified';
        qaPillEl.className = `pill ${isDraft ? 'fix' : 'ok'}`;
      }
      if (qaNoteEl) {
        qaNoteEl.classList.toggle('is-warn', isDraft);
        qaNoteEl.innerHTML = isDraft ? clip.qaDraftNote : clip.qaVerifiedNote;
      }

      if (playheadEl && tracksScope) {
        const firstTrack = tracksScope.querySelector('.tl-track');
        if (firstTrack) {
          const ratio = Math.max(0, Math.min(1, t / clip.duration));
          const leftPx = firstTrack.offsetLeft + ratio * firstTrack.offsetWidth;
          playheadEl.style.left = `${leftPx}px`;
        }
      }
      renderSvgBoxes(step);
    }

    function loadClip(clipKey) {
      if (!EGO_CLIPS[clipKey]) return;
      currentClipKey = clipKey;
      const clip = EGO_CLIPS[clipKey];
      videoPanel.querySelectorAll('[data-ego-clip]').forEach((btn) => {
        const active = btn.dataset.egoClip === clipKey;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (badgeEl) badgeEl.textContent = clip.badge;
      if (videoEl) {
        const wasPlaying = !videoEl.paused;
        videoEl.pause();
        videoEl.poster = clip.poster;
        videoEl.src = clip.src;
        videoEl.load();
        if (wasPlaying) videoEl.play().catch(() => {});
      }
      renderTracks(clip);
      syncAtTime(0);
    }

    function selectWorkload(wKey) {
      const wl = EGO_WORKLOADS[wKey];
      if (!wl) return;
      videoPanel.querySelectorAll('[data-ego-workload]').forEach((btn) => {
        const active = btn.dataset.egoWorkload === wKey;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (workloadDescEl) workloadDescEl.innerHTML = wl.desc;
      if (jsonlTitleEl) jsonlTitleEl.textContent = wl.title;
      JSONL_SAMPLES.video = wl.sample;
      videoPanel.dataset.jsonlSuffix = wKey;
      BRIEF_MAP.video = wl.brief;
      if (jsonlCodeEl) jsonlCodeEl.textContent = JSON.stringify(wl.sample, null, 2);
    }

    videoPanel.querySelectorAll('[data-ego-clip]').forEach((btn) => {
      btn.addEventListener('click', () => loadClip(btn.dataset.egoClip));
    });

    videoPanel.querySelectorAll('[data-ego-overlay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentOverlay = btn.dataset.egoOverlay;
        videoPanel.querySelectorAll('[data-ego-overlay]').forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        syncAtTime(videoEl ? videoEl.currentTime : 0);
      });
    });

    if (muteBtn && videoEl) {
      const syncMuteLabel = () => {
        muteBtn.textContent = videoEl.muted ? 'Unmute narration' : 'Mute narration';
        muteBtn.setAttribute('aria-pressed', String(videoEl.muted));
      };
      muteBtn.addEventListener('click', () => {
        videoEl.muted = !videoEl.muted;
        syncMuteLabel();
      });
      videoEl.addEventListener('volumechange', syncMuteLabel);
      videoEl.addEventListener('timeupdate', () => syncAtTime(videoEl.currentTime));
      videoEl.addEventListener('seeked', () => syncAtTime(videoEl.currentTime));
    }

    videoPanel.querySelectorAll('[data-ego-workload]').forEach((btn) => {
      btn.addEventListener('click', () => selectWorkload(btn.dataset.egoWorkload));
    });

    const openJsonlBtn = videoPanel.querySelector('[data-ego-open-jsonl]');
    if (openJsonlBtn) {
      openJsonlBtn.addEventListener('click', () => setPanelView(videoPanel, 'jsonl'));
    }

    loadClip('packing');
    selectWorkload('vla');
    window.addEventListener('resize', () => syncAtTime(videoEl ? videoEl.currentTime : 0));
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
