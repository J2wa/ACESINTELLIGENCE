const form = document.getElementById('aces-form');
const status = document.getElementById('form-status');
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

if (form && status) {
  const button = form.querySelector('button[type=submit]');
  const originalButton = button.innerHTML;
  const params = new URLSearchParams(location.search);
  let submissionId = crypto.randomUUID();
  let startedAt = Date.now();

  const SERVICE_ALIASES = {
    'speech-collection': 'Philippine Speech Data Collection',
    'rlhf': 'RLHF Preference Data and Response Ranking',
    'llm': 'Human LLM Evaluation and Benchmarking',
    'annotation': 'AI Data Annotation in the Philippines',
    'safety': 'AI Red Teaming and Safety Evaluation',
    'music': 'Music AI Evaluation and Audio Annotation',
    'robotics': 'Robotics Data Collection and First-Person Video',

    'data-collection': 'Data Collection',
    speech: 'Speech & Voice AI Evaluation',
    voice: 'Speech & Voice AI Evaluation',
    vlm: 'VLM & Multimodal Data Annotation',
    ocr: 'VLM & Multimodal Data Annotation',
    multimodal: 'VLM & Multimodal Data Annotation',
    video: 'Egocentric Video & Robotics (VLA)',
    ego: 'Egocentric Video & Robotics (VLA)',
    vla: 'Egocentric Video & Robotics (VLA)',
    image: 'VLM & Multimodal Data Annotation',
    eval: 'RLHF / Preference & Reasoning Data',
    medical: 'Medical AI Evaluation',
    legal: 'Legal AI Evaluation',
    multilingual: 'Multilingual & Code-Switching Evaluation',
    taglish: 'Multilingual & Code-Switching Evaluation',
    tagalog: 'Multilingual & Code-Switching Evaluation',
    retainer: 'Managed Pre-Release Eval Retainer (<24h SLA)'
  };

  function getCampaign() {
    const parts = [
      params.get('utm_source'),
      params.get('utm_medium'),
      params.get('utm_campaign') || params.get('campaign')
    ].filter(Boolean);
    return parts.join(' / ').slice(0, 150);
  }

  const campaignInput = form.elements.campaign;
  const workflowInput = form.elements.workflow;
  const sourcePageInput = form.elements.sourcePage;
  const initialSourcePage = (sourcePageInput?.value || `${location.pathname}${location.hash}`).slice(0, 150);
  const detectedCampaign = window.acesEntry?.campaign ?? getCampaign();
  if (campaignInput && detectedCampaign && !campaignInput.value) {
    campaignInput.value = detectedCampaign;
  }
  if (sourcePageInput && !sourcePageInput.value) {
    sourcePageInput.value = initialSourcePage;
  }

  const requestedKey = (params.get('workflow') || params.get('service') || '').toLowerCase();
  if (form.elements.service && SERVICE_ALIASES[requestedKey]) {
    form.elements.service.value = SERVICE_ALIASES[requestedKey];
  }
  if (workflowInput && requestedKey && !workflowInput.value) {
    workflowInput.value = requestedKey;
  }

  function emitEvent(name, detail) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name, ...detail });
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, detail);
    }
    try {
      if (typeof window.va === 'function') window.va('event', { name, data: detail });
    } catch (_) {}
  }

  // Accessible focusable error summary + aria-invalid on failed submit (progressive enhancement)
  form.setAttribute('novalidate', '');
  const errorSummary = document.createElement('div');
  errorSummary.className = 'form-error-summary';
  errorSummary.setAttribute('role', 'alert');
  errorSummary.setAttribute('tabindex', '-1');
  errorSummary.hidden = true;
  form.prepend(errorSummary);

  const clearFieldError = (el) => {
    if (!el || !el.removeAttribute) return;
    el.removeAttribute('aria-invalid');
  };

  form.addEventListener('input', (e) => {
    submissionId = crypto.randomUUID();
    clearFieldError(e.target);
    if (!errorSummary.hidden && [...form.elements].every((el) => !el.checkValidity || el.checkValidity())) {
      errorSummary.hidden = true;
    }
  });
  form.addEventListener('change', (e) => clearFieldError(e.target));

  function show(message, type) {
    status.textContent = message;
    status.className = `status ${type}`;
    status.focus();
  }

  function validateWithSummary() {
    const invalid = [...form.elements].filter((el) => el.willValidate && !el.checkValidity());
    [...form.elements].forEach((el) => clearFieldError(el));
    if (!invalid.length) {
      errorSummary.hidden = true;
      errorSummary.innerHTML = '';
      return true;
    }
    const items = invalid.map((el) => {
      el.setAttribute('aria-invalid', 'true');
      const labelEl = el.id ? form.querySelector(`label[for="${el.id}"]`) : null;
      const labelText = (labelEl?.textContent || el.getAttribute('aria-label') || el.name || 'Field').replace(/\s*\(optional\)\s*/i, '').trim();
      const msg = el.validationMessage || 'Please complete this field.';
      if (el.id) {
        return `<li><a href="#${el.id}" data-focus-field="${el.id}">${labelText}:</a> ${msg}</li>`;
      }
      return `<li><strong>${labelText}:</strong> ${msg}</li>`;
    });
    errorSummary.innerHTML = `<strong>Please check ${invalid.length} required ${invalid.length === 1 ? 'field' : 'fields'}:</strong><ul>${items.join('')}</ul>`;
    errorSummary.hidden = false;
    errorSummary.querySelectorAll('[data-focus-field]').forEach((a) => {
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        const target = document.getElementById(a.getAttribute('data-focus-field'));
        if (target) target.focus();
      });
    });
    emitEvent('pilot_form_validation_error', {
      source_page: sourcePageInput?.value || initialSourcePage || location.pathname,
      service: form.elements.service?.value || 'unset',
      invalid_count: invalid.length,
      invalid_fields: invalid.map((el) => el.name || el.id || 'field').slice(0, 8).join(',')
    });
    errorSummary.focus();
    return false;
  }

  function trackSubmission(detail) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'aces_pilot_submitted', ...detail });
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'generate_lead', detail);
    }
    emitEvent('pilot_request_accepted', detail);
    window.dispatchEvent(new CustomEvent('aces:submission_success', { detail }));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!validateWithSummary()) return;
    const file = form.elements.resume?.files[0];
    if (file && (!/\.pdf$/i.test(file.name) || file.size > 3 * 1024 * 1024 || !file.size)) {
      emitEvent('pilot_form_validation_error', {
        source_page: sourcePageInput?.value || initialSourcePage || location.pathname,
        service: form.elements.service?.value || 'unset',
        invalid_count: 1,
        invalid_fields: 'resume'
      });
      show('Please upload a PDF résumé no larger than 3 MB.', 'error');
      return;
    }
    const data = new FormData(form);
    // Preserve project interest in the existing application details email field.
    if (form.dataset.kind === 'application' && data.getAll('projects').includes('Multimodal data annotation')) {
      const expertise = String(data.get('specialty') || '').trim();
      data.set('specialty', 'Project: Multimodal data annotation' + (expertise ? '; Expertise: ' + expertise : ''));
    }
    if (form.dataset.kind === 'inquiry') {
      const workflow = String(data.get('workflow') || form.dataset.workflow || '').trim();
      const campaign = String(data.get('campaign') || detectedCampaign || '').trim();
      const sourcePage = String(data.get('sourcePage') || initialSourcePage).trim().slice(0, 150);
      if (workflow) data.set('workflow', workflow);
      if (campaign) data.set('campaign', campaign);
      if (window.acesEntry?.page) data.set('landingPage', window.acesEntry.page);
      if (sourcePage) data.set('sourcePage', sourcePage);
    }
    data.set('submissionId', submissionId);
    data.set('startedAt', String(startedAt));
    button.disabled = true;
    button.textContent = 'Sending…';
    status.textContent = 'Sending your details securely…';
    status.className = 'status';
    try {
      const response = await fetch('/api/submit', { method: 'POST', body: data });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'We couldn’t send your submission. Please try again shortly.');
      show(form.dataset.kind === 'application' ? 'Thank you. Your application and résumé have been sent to ACES Careers. The team will contact you if there’s a suitable opportunity.' : 'Thank you. Your pilot request has been sent to ACES Partnerships (partners@acesintelligence.xyz). Our team will reply to your work email shortly.', 'success');
      trackSubmission({
        kind: form.dataset.kind || 'inquiry',
        workflow: String(data.get('workflow') || 'general'),
        service: String(data.get('service') || ''),
        campaign: String(data.get('campaign') || 'direct'),
        source_page: String(data.get('sourcePage') || initialSourcePage || location.pathname),
        landing_page: window.acesEntry?.page || location.pathname,
        submission_id: result.submissionId || submissionId,
        leads_synced: result.leadsSynced ?? null
      });
      const preservedSourcePage = sourcePageInput?.value || initialSourcePage;
      form.reset();
      if (campaignInput && detectedCampaign) campaignInput.value = detectedCampaign;
      if (sourcePageInput) sourcePageInput.value = preservedSourcePage;
      submissionId = crypto.randomUUID();
      startedAt = Date.now();
    } catch (error) {
      emitEvent('pilot_request_error', {
        source_page: sourcePageInput?.value || initialSourcePage || location.pathname,
        service: form.elements.service?.value || 'unset',
        error_type: error.message === 'Failed to fetch' ? 'network_error' : 'submit_rejected'
      });
      show(error.message === 'Failed to fetch' ? 'Connection interrupted. Your entries are still here. Please retry; duplicate sends are prevented.' : error.message, 'error');
    } finally {
      button.disabled = false;
      button.innerHTML = button.dataset.label || originalButton;
    }
  });
}
