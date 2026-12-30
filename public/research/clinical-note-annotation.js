// Enhance the published answer key. No visitor record or network request is needed.
(() => {
  const byId = id => document.getElementById(id);
  const review = byId('cn-review');
  const key = Array.from(document.querySelectorAll('#cn-key > li'), li => ({
    item: li.querySelector('strong').textContent,
    verdict: li.querySelector('b').textContent,
    severity: li.querySelector('span').textContent,
    evidence: li.querySelector('cite').textContent,
    lines: li.dataset.lines.split(' '),
    reason: li.querySelector('p').textContent
  }));
  const steps = byId('cn-steps');
  const title = byId('cn-item');
  const choices = byId('cn-choices');
  const feedback = byId('cn-feedback');
  const action = byId('cn-action');
  const error = byId('cn-error');
  const answers = new Map();
  let current = 0;
  const buttons = key.map((row, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.addEventListener('click', () => show(i));
    steps.append(btn);
    return btn;
  });

  function focusInView(el) {
    el.focus({preventScroll:true});
    const rect = el.getBoundingClientRect();
    if (rect.top < 100 || rect.bottom > window.innerHeight - 64) {
      el.scrollIntoView({block:'center', behavior:'instant'});
    }
  }

  function paragraph(message, heading = false) {
    const p = document.createElement('p');
    if (heading) p.className = 'cn-result';
    p.textContent = message;
    feedback.append(p);
  }

  function show(index, focus = true) {
    current = index;
    const entry = key[index];
    const answer = answers.get(index);
    const done = answers.size === key.length;
    error.textContent = '';
    byId('cn-count').textContent = answers.size + ' of ' + key.length + ' reviewed';
    buttons.forEach((btn, i) => {
      const prior = answers.get(i);
      btn.textContent = String(i + 1);
      btn.dataset.state = !prior ? 'open' : prior.match ? 'match' : 'different';
      btn.setAttribute('aria-current', i === index ? 'step' : 'false');
      btn.setAttribute('aria-label', 'Item ' + (i + 1) + (prior ? (prior.match ? ', matched' : ', differed') : ', unanswered'));
    });
    document.querySelectorAll('[data-claim]').forEach(span => {
      span.classList.toggle('cn-mark', Number(span.dataset.claim) === index + 1);
    });
    document.querySelectorAll('.cn-notes li').forEach(li => {
      li.classList.toggle('cn-evidence', !!answer && entry.lines.includes(li.id.slice(5)));
    });
    title.textContent = (index + 1) + '. ' + (entry.item === 'Walker missing' ? 'Does the summary cover the walking aid?' : '“' + entry.item + '”');
    byId('cn-context').textContent = entry.lines.map(id => {
      const line = byId('line-' + id);
      return id + ' · ' + line.lastChild.textContent;
    }).join(' ');
    choices.querySelectorAll('input').forEach(input => { input.checked = false; });
    choices.hidden = !!answer;
    feedback.hidden = !answer;
    feedback.replaceChildren();
    if (answer) {
      feedback.dataset.state = answer.match ? 'match' : 'different';
      paragraph(answer.match ? 'Matches the reference' : 'Different from the reference', true);
      if (!answer.match) paragraph('Your choice · ' + answer.verdict + ' / ' + answer.severity);
      paragraph('Reference · ' + entry.verdict + ' / ' + entry.severity);
      paragraph(entry.evidence + ' — ' + entry.reason);
      if (done) {
        const matches = [...answers.values()].filter(a => a.match).length;
        paragraph('Review complete · ' + matches + ' of ' + key.length + ' matched on both labels.', true);
      }
    }
    action.textContent = !answer ? 'Check annotation' : done ? 'See corrected summary →' : 'Next item →';
    if (focus) focusInView(answer ? feedback : title);
  }

  action.addEventListener('click', () => {
    if (!answers.has(current)) {
      const verdict = choices.querySelector('input[name="verdict"]:checked')?.value;
      const severity = choices.querySelector('input[name="severity"]:checked')?.value;
      if (!verdict || !severity) {
        error.textContent = 'Select a verdict and a severity to continue.';
        focusInView(choices.querySelector(!verdict ? '[name="verdict"]' : '[name="severity"]'));
        return;
      }
      const expected = key[current];
      answers.set(current, {verdict, severity, match: verdict === expected.verdict && severity === expected.severity});
      show(current);
    } else if (answers.size === key.length) {
      byId('reference').open = true;
      const heading = document.querySelector('.cn-correction h3');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      heading.scrollIntoView({block:'start'});
    } else {
      let next = (current + 1) % key.length;
      while (answers.has(next)) next = (next + 1) % key.length;
      show(next);
    }
  });
  choices.addEventListener('change', () => { error.textContent = ''; });
  byId('cn-reset').addEventListener('click', () => {
    answers.clear();
    byId('reference').open = false;
    choices.querySelector('details').open = false;
    show(0);
  });
  show(0, false);
  review.hidden = false;
})();
