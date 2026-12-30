import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { handleJobs, parseCareersHtml } from '../lib/jobs.js';
import { handleSubmission } from '../lib/submissions.js';

const ORIGIN = 'https://careers.acesintelligence.xyz';

test('handleJobs rejects non-GET/HEAD methods', async () => {
  const res = await handleJobs(new Request('https://acesintelligence.xyz/api/jobs', { method: 'POST' }));
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET, HEAD');
});

test('handleJobs proxies and normalizes JSON from the j2work /api/jobs endpoint', async () => {
  let requestedUrl = '';
  const fetchImpl = async (url) => {
    requestedUrl = url;
    return Response.json({
      careersUrl: `${ORIGIN}/careers`,
      count: 2,
      jobs: [
        {
          id: 'multimodal-annotator',
          title: 'Multimodal Data Annotator',
          department: 'Data Annotation',
          roleType: 'Annotation',
          workSetting: 'Project-Basis',
          location: 'Philippines',
          remote: true,
          headerImageUrl: '/api/job-images/11111111-1111-1111-1111-111111111111.jpg',
          hourlyRatePhpCents: 25050,
          hourlyRateUsdCents: 500,
          summary: 'Review and annotate video, image, and audio content.',
          createdAt: '2026-11-20T00:00:00.000Z',
          url: `${ORIGIN}/careers/jobs/multimodal-annotator`,
        },
        {
          id: 'bad-url-role',
          title: 'AI Model Evaluator',
          department: 'Model Evaluation',
          roleType: 'Evaluation',
          workSetting: 'Part-Time',
          location: 'Philippines',
          remote: true,
          hourlyRatePhpCents: null,
          hourlyRateUsdCents: 800,
          summary: 'Assess AI responses.',
          url: 'https://evil.example/phish',
        },
      ],
    });
  };

  const res = await handleJobs(new Request('https://acesintelligence.xyz/api/jobs'), {
    env: {},
    fetchImpl,
  });
  assert.equal(res.status, 200);
  assert.equal(requestedUrl, `${ORIGIN}/api/jobs`);
  assert.match(res.headers.get('cache-control') || '', /s-maxage=60/);

  const body = await res.json();
  assert.equal(body.source, 'api');
  assert.equal(body.careersUrl, `${ORIGIN}/careers`);
  assert.equal(body.count, 2);
  assert.equal(
    body.jobs[0].headerImageUrl,
    `${ORIGIN}/api/job-images/11111111-1111-1111-1111-111111111111.jpg`,
  );
  assert.equal(body.jobs[0].hourlyRatePhpCents, 25050);
  assert.equal(body.jobs[0].url, `${ORIGIN}/careers/jobs/multimodal-annotator`);
  assert.equal(
    body.jobs[1].url,
    `${ORIGIN}/careers/jobs/bad-url-role`,
    'External job URLs are replaced with the canonical careers portal listing URL',
  );
});

test('handleJobs falls back to parsing j2work /careers HTML when /api/jobs is not yet deployed', async () => {
  const sampleHtml = `
    <ul class="role-list" role="list">
      <li class="role-row"><h2><a href="/careers/jobs/broken%zz">Malformed listing</a></h2></li>
      <li class="role-row">
        <div class="role-row-details">
          <h2><a href="/careers/jobs/multimodal-annotator">Multimodal Data &amp; Video Annotator</a></h2>
          <div class="job-meta">
            <span>Data annotation</span>
            <span>Philippines (Remote)</span>
            <span>Annotation</span>
            <span>Project-based</span>
          </div>
        </div>
        <div class="role-pay"><strong>₱250.50/hr</strong><span>$5/hr</span></div>
        <a href="/careers/jobs/multimodal-annotator">Apply</a>
      </li>
      <li class="role-row">
        <div class="role-row-details">
          <h2><a href="/careers/jobs/qa-specialist">Multimodal QA Specialist</a></h2>
          <div class="job-meta">
            <span>Quality &amp; operations</span>
            <span>Manila</span>
            <span>Full-time</span>
          </div>
        </div>
        <div class="role-pay"><span>Rate not listed</span></div>
      </li>
    </ul>
  `;

  const fetchImpl = async (url) => {
    if (url.endsWith('/api/jobs')) return new Response('Not Found', { status: 404 });
    return new Response(sampleHtml, { status: 200, headers: { 'Content-Type': 'text/html' } });
  };

  const res = await handleJobs(new Request('https://acesintelligence.xyz/api/jobs'), {
    env: {},
    fetchImpl,
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.source, 'html');
  assert.equal(body.count, 2);

  assert.deepEqual(body.jobs[0], {
    id: 'multimodal-annotator',
    title: 'Multimodal Data & Video Annotator',
    department: 'Data annotation',
    roleType: 'Annotation',
    workSetting: 'Project-based',
    location: 'Philippines',
    remote: true,
    headerImageUrl: null,
    hourlyRatePhpCents: 25050,
    hourlyRateUsdCents: 500,
    summary: '',
    createdAt: null,
    url: `${ORIGIN}/careers/jobs/multimodal-annotator`,
  });

  assert.equal(body.jobs[1].title, 'Multimodal QA Specialist');
  assert.equal(body.jobs[1].department, 'Quality & operations');
  assert.equal(body.jobs[1].remote, false);
  assert.equal(body.jobs[1].hourlyRatePhpCents, null);
  assert.equal(body.jobs[1].hourlyRateUsdCents, null);
  assert.equal(body.jobs[1].url, `${ORIGIN}/careers/jobs/qa-specialist`);
});

test('parseCareersHtml returns empty array when no roles are open', () => {
  const html = '<p class="empty-roles">No open roles right now.</p>';
  assert.deepEqual(parseCareersHtml(html, ORIGIN), []);
});

test('handleJobs can distinguish an empty board from an unavailable board', async () => {
  const request = new Request('https://acesintelligence.xyz/api/jobs');
  const fetchBoard = (html) => async (url) => url.endsWith('/api/jobs')
    ? new Response(null, { status: 503 })
    : new Response(html);
  const empty = await handleJobs(request, {
    env: {},
    fetchImpl: fetchBoard('<p class="empty-roles">No open roles right now.</p>'),
  });
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), {
    careersUrl: `${ORIGIN}/careers`,
    count: 0,
    jobs: [],
    source: 'html',
  });

  const unavailable = await handleJobs(request, { env: {}, fetchImpl: fetchBoard('<h1>Maintenance</h1>') });
  assert.equal(unavailable.status, 503);
});

test('handleJobs returns 503 with careersUrl fallback when upstream is unreachable', async () => {
  const res = await handleJobs(new Request('https://acesintelligence.xyz/api/jobs'), {
    env: {},
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.equal(body.careersUrl, `${ORIGIN}/careers`);
  assert.deepEqual(body.jobs, []);
});

test('all ACES Intelligence HTML pages use the new vector logo, favicon, and Ecosystem navigation', () => {
  const pages = [
    'index.html',
    'pilots.html',
    'services/speech-ai-evaluation.html',
    'services/vlm-evaluation.html',
    'services/egocentric-video-vla.html',
    'services/multilingual-sea-data.html',
    'services/medical-ai-evaluation.html',
    'services/legal-ai-evaluation.html',
    'ecosystem.html',
    'careers.html',
    'inquiry.html',
  ];
  for (const page of pages) {
    const html = readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    assert.match(html, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/, `${page} includes favicon.svg`);
    assert.match(html, /<script src="\/aces-logo\.js" defer><\/script>/, `${page} loads aces-logo.js`);
    assert.match(html, /<aces-logo\b[^>]*class="aces-logo-mark"/, `${page} uses interactive header logo`);
    assert.match(html, /<aces-logo\b[^>]*class="aces-logo-footer"/, `${page} uses interactive footer logo`);
    assert.doesNotMatch(html, /class="aces-mark"/, `${page} no longer uses placeholder A. mark`);
    assert.doesNotMatch(html, /aces-eco-tab__badge/, `${page} does not render redundant HOME badge`);
    assert.doesNotMatch(html, /class="aces-eco-bar/, `${page} does not render the sub-site top ecosystem bar`);
    assert.match(html, /\/ecosystem/, `${page} links to the dedicated Ecosystem page`);
    assert.match(html, /https:\/\/business\.acesintelligence\.xyz/, `${page} links to ACES Business`);
    assert.match(html, /https:\/\/agents\.acesintelligence\.xyz/, `${page} links to ACES Agents`);
    assert.match(html, /https:\/\/news\.acesintelligence\.xyz/, `${page} links to ACES News`);
  }
  const ecosystemHtml = readFileSync(new URL('../public/ecosystem.html', import.meta.url), 'utf8');
  assert.match(ecosystemHtml, /ACES Business/, 'ecosystem.html showcases ACES Business');
  assert.match(ecosystemHtml, /ACES Agents/, 'ecosystem.html showcases ACES Agents');
  assert.match(ecosystemHtml, /ACES Careers/, 'ecosystem.html showcases ACES Careers');
  assert.match(ecosystemHtml, /ACES News/, 'ecosystem.html showcases ACES News');
  assert.match(ecosystemHtml, /https:\/\/careers\.acesintelligence\.xyz/, 'ecosystem.html links to careers.acesintelligence.xyz');
  assert.match(ecosystemHtml, /https:\/\/news\.acesintelligence\.xyz/, 'ecosystem.html links to news.acesintelligence.xyz');
  assert.match(ecosystemHtml, /Main Homepage/i, 'ecosystem.html clearly presents ACES Intelligence as the main homepage');
  const careersHtml = readFileSync(new URL('../public/careers.html', import.meta.url), 'utf8');
  const careersCss = readFileSync(new URL('../public/careers.css', import.meta.url), 'utf8');
  assert.doesNotMatch(careersHtml, /careers-outbound/, 'careers.html footer links match shared chrome styling');
  assert.doesNotMatch(careersCss, /careers-outbound/, 'careers.css does not override shared footer link styling');
});

test('speech demo uses consistent -1 CMOS convention, Clip C vs Clip D label, and playable audio assets', () => {
  const pilotsHtml = readFileSync(new URL('../public/pilots.html', import.meta.url), 'utf8');
  const speechHtml = readFileSync(new URL('../public/services/speech-ai-evaluation.html', import.meta.url), 'utf8');
  const pilotsJs = readFileSync(new URL('../public/pilots.js', import.meta.url), 'utf8');

  for (const [name, html] of [['pilots.html', pilotsHtml], ['services/speech-ai-evaluation.html', speechHtml]]) {
    assert.match(html, /Clip C vs Clip D/, `${name} labels pair as Clip C vs Clip D`);
    assert.match(html, /−1 CMOS/, `${name} displays -1 CMOS when Clip D is preferred`);
    assert.doesNotMatch(html, /\+1 CMOS/, `${name} does not invert CMOS sign`);
    assert.match(html, /\/audio\/speech-clip-c\.wav/, `${name} embeds playable Clip C audio`);
    assert.match(html, /\/audio\/speech-clip-d\.wav/, `${name} embeds playable Clip D audio`);
    assert.match(html, /Speech &amp; Voice AI Evaluation/, `${name} includes Speech & Voice AI Evaluation focus area`);
  }
  assert.match(pilotsJs, /cmos:\s*-1/, 'pilots.js JSONL records cmos: -1');
  assert.match(pilotsJs, /speech:\s*'Speech & Voice AI Evaluation'/, 'pilots.js maps speech CTA to Speech & Voice AI Evaluation');
  assert.equal(existsSync(new URL('../public/audio/speech-clip-c.wav', import.meta.url)), true, 'speech-clip-c.wav exists');
  assert.equal(existsSync(new URL('../public/audio/speech-clip-d.wav', import.meta.url)), true, 'speech-clip-d.wav exists');
});

test('dedicated VLM service page includes grounding workbench, JSONL sample, sitemap entry, and cross-links', () => {
  const vlmHtml = readFileSync(new URL('../public/services/vlm-evaluation.html', import.meta.url), 'utf8');
  const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const pilotsHtml = readFileSync(new URL('../public/pilots.html', import.meta.url), 'utf8');
  const pilotsJs = readFileSync(new URL('../public/pilots.js', import.meta.url), 'utf8');

  assert.match(vlmHtml, /<link rel="canonical" href="https:\/\/acesintelligence\.xyz\/services\/vlm-evaluation">/, 'canonical URL set');
  assert.match(vlmHtml, /data-box-scope/, 'interactive bounding-box scope present');
  assert.match(vlmHtml, /data-jsonl-key="vlm"/, 'VLM JSONL export bound');
  assert.match(vlmHtml, /<option selected>VLM &amp; Multimodal Data Annotation<\/option>/, 'VLM focus area preselected');
  assert.match(vlmHtml, /name="sourcePage" value="\/services\/vlm-evaluation"/, 'sourcePage tracked');
  assert.match(pilotsJs, /task_id:\s*'pilot-vlm-038'/, 'pilots.js defines VLM JSONL sample');
  assert.match(sitemapXml, /https:\/\/acesintelligence\.xyz\/services\/vlm-evaluation/, 'sitemap includes VLM service page');
  assert.match(indexHtml, /href="\/services\/vlm-evaluation"/, 'homepage links to VLM service page');
  assert.match(pilotsHtml, /href="\/services\/vlm-evaluation"/, 'pilots page links to VLM service page');
});

test('handleSubmission preserves selected workflow, campaign, and sourcePage in the durable inquiry', async () => {
  const formData = new FormData();
  formData.set('kind', 'inquiry');
  formData.set('name', 'Alex Rivera');
  formData.set('email', 'alex@voicelab.ai');
  formData.set('service', 'Speech & Voice AI Evaluation');
  formData.set('workflow', 'Speech & Voice AI Evaluation');
  formData.set('campaign', 'linkedin / social / speech-q4');
  formData.set('sourcePage', '/services/speech-ai-evaluation');
  formData.set('message', 'We need MOS and CMOS scoring for 50 English TTS clips.');
  formData.set('consent', 'yes');
  formData.set('submissionId', '11111111-2222-4333-8444-555555555555');
  formData.set('startedAt', String(Date.now() - 5000));

  let sentPayload = null;
  const req = new Request('https://acesintelligence.xyz/api/submit', {
    method: 'POST',
    headers: { origin: 'https://acesintelligence.xyz' },
    body: formData,
  });

  const res = await handleSubmission(req, {
    env: { ACES_LEADS_WEBHOOK_URL: 'https://leads.example.test', ACES_INBOUND_LEAD_SECRET: 'test' },
    send: async (_url, opts) => {
      sentPayload = JSON.parse(opts.body);
      return Response.json({ ok:true, opportunityId:'opp', submissionId:sentPayload.submissionId, emailQueued:true });
    },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.workflow, 'Speech & Voice AI Evaluation');
  assert.equal(body.campaign, 'linkedin / social / speech-q4');
  assert.equal(sentPayload.serviceFocus, 'Speech & Voice AI Evaluation');
  assert.equal(sentPayload.metadata.workflow, body.workflow);
  assert.equal(sentPayload.campaign, body.campaign);
  assert.equal(sentPayload.sourcePage, '/services/speech-ai-evaluation');
});

test('handleSubmission forwards inquiry leads to ACES Leads webhook with a durable notification request', async () => {
  const formData = new FormData();
  formData.set('kind', 'inquiry');
  formData.set('name', 'Maya Santos');
  formData.set('company', 'Horizon Labs');
  formData.set('email', 'maya@horizonlabs.ai');
  formData.set('service', 'VLM & Multimodal Data Annotation');
  formData.set('sourcePage', '/services/vlm-evaluation');
  formData.set('message', 'Looking for a 50-sample VLM grounding pilot with rubric feedback.');
  formData.set('consent', 'yes');
  formData.set('submissionId', '22222222-3333-4444-8555-666666666666');
  formData.set('startedAt', String(Date.now() - 5000));

  let crmCall = null;
  const req = new Request('https://acesintelligence.xyz/api/submit', {
    method: 'POST',
    headers: { origin: 'https://acesintelligence.xyz' },
    body: formData,
  });

  const res = await handleSubmission(req, {
    env: {
      RESEND_API_KEY: 're_test_key',
      RESEND_EMAIL_DOMAIN: 'acesintelligence.xyz',
      ACES_LEADS_WEBHOOK_URL: 'https://leads.acesintelligence.xyz/api/inbound-lead',
      ACES_INBOUND_LEAD_SECRET: 'test-webhook-secret',
    },
    send: async (url, opts) => {
      if (url.includes('api.resend.com')) {
        return Response.json({ id: 'email_456' }, { status: 200 });
      }
      crmCall = { url, headers: opts.headers, body: JSON.parse(opts.body) };
      return Response.json({ ok: true, companyId: 'comp_1', opportunityId:'opp', submissionId:crmCall.body.submissionId, emailQueued:true }, { status: 201 });
    },
  });

  assert.equal(res.status, 200);
  assert.ok(crmCall, 'CRM webhook was called');
  assert.equal(crmCall.body.consent, true);
  assert.equal(crmCall.body.notifyEmail, true);
  assert.equal(crmCall.url, 'https://leads.acesintelligence.xyz/api/inbound-lead');
  assert.equal(crmCall.headers.Authorization, 'Bearer test-webhook-secret');
  assert.equal(crmCall.body.sourceSite, 'acesintelligence.xyz');
  assert.equal(crmCall.body.companyName, 'Horizon Labs');
  assert.equal(crmCall.body.email, 'maya@horizonlabs.ai');
});

test('egocentric VLA glimpse workbench includes 12s clips, QA overlay toggles, 5 workloads, and lightweight assets', () => {
  const pilotsHtml = readFileSync(new URL('../public/pilots.html', import.meta.url), 'utf8');
  const pilotsJs = readFileSync(new URL('../public/pilots.js', import.meta.url), 'utf8');
  const pilotsCss = readFileSync(new URL('../public/pilots.css', import.meta.url), 'utf8');

  assert.match(pilotsHtml, /Video &amp; Ego VLA/, 'Tab 02 updated to Video & Ego VLA');
  assert.match(pilotsHtml, /data-ego-clip="packing"/, 'includes Clip A packing glimpse');
  assert.match(pilotsHtml, /data-ego-clip="disassembly"/, 'includes Clip B disassembly glimpse');
  assert.match(pilotsHtml, /data-ego-overlay="verified"/, 'includes ACES Verified overlay toggle');
  assert.match(pilotsHtml, /data-ego-overlay="ai_draft"/, 'includes AI Draft Catch overlay toggle');
  assert.match(pilotsHtml, /data-ego-overlay="clean"/, 'includes Clean Video overlay toggle');
  for (const w of ['vla', 'vlm', 'qa', 'audio', 'planning']) {
    assert.match(pilotsHtml, new RegExp(`data-ego-workload="${w}"`), `includes egocentric workload card: ${w}`);
  }
  assert.match(pilotsHtml, /<option>Egocentric Video &amp; Robotics \(VLA\)<\/option>/, 'includes Ego VLA option in pilot form');
  assert.match(pilotsJs, /EGO_CLIPS/, 'pilots.js defines EGO_CLIPS');
  assert.match(pilotsJs, /EGO_WORKLOADS/, 'pilots.js defines EGO_WORKLOADS');
  assert.match(pilotsJs, /video:\s*'Egocentric Video & Robotics \(VLA\)'/, 'pilots.js routes video CTA to Egocentric Video & Robotics (VLA)');
  assert.match(pilotsCss, /\.ego-video-shell/, 'pilots.css defines egocentric video styles');

  for (const asset of ['ego-packing-glimpse.mp4', 'ego-packing-poster.webp', 'ego-disassembly-glimpse.mp4', 'ego-disassembly-poster.webp']) {
    const assetUrl = new URL(`../public/video/${asset}`, import.meta.url);
    assert.equal(existsSync(assetUrl), true, `public/video/${asset} exists`);
    const bytes = readFileSync(assetUrl).byteLength;
    assert.ok(bytes > 1000 && bytes < 3 * 1024 * 1024, `public/video/${asset} is web-optimized (< 3 MB, got ${bytes})`);
  }
});

test('strict brand separation removes For Business and AI Agents from all top headers while preserving them in footers and Ecosystem studio grouping', () => {
  const pages = [
    'index.html',
    'pilots.html',
    'ecosystem.html',
    'careers.html',
    'inquiry.html',
    'services/vlm-evaluation.html',
    'services/speech-ai-evaluation.html',
    'services/egocentric-video-vla.html',
    'services/multilingual-sea-data.html',
    'services/medical-ai-evaluation.html',
    'services/legal-ai-evaluation.html',
  ];

  for (const page of pages) {
    const html = readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    const headerMatch = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i);
    const footerMatch = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i);

    assert.ok(headerMatch, `${page} has a <header>`);
    assert.ok(footerMatch, `${page} has a <footer>`);

    const header = headerMatch[0];
    const footer = footerMatch[0];

    assert.doesNotMatch(header, /business\.acesintelligence\.xyz/i, `${page} header omits ACES Business URL`);
    assert.doesNotMatch(header, /agents\.acesintelligence\.xyz/i, `${page} header omits ACES Agents URL`);
    assert.doesNotMatch(header, />For Business</i, `${page} header omits For Business link`);
    assert.doesNotMatch(header, />AI Agents</i, `${page} header omits AI Agents link`);

    const ecoNavMatch = footer.match(/<nav\b[^>]*class="aces-footer-ecosystem"[^>]*>[\s\S]*?<\/nav>/i);
    assert.ok(ecoNavMatch, `${page} footer includes aces-footer-ecosystem nav`);
    assert.match(ecoNavMatch[0], /https:\/\/business\.acesintelligence\.xyz/, `${page} footer retains ACES Business`);
    assert.match(ecoNavMatch[0], /https:\/\/agents\.acesintelligence\.xyz/, `${page} footer retains ACES Agents`);
  }

  const ecosystemHtml = readFileSync(new URL('../public/ecosystem.html', import.meta.url), 'utf8');
  assert.match(ecosystemHtml, /Business Software &amp; Agents Studio/, 'ecosystem.html groups Business & Agents under Business Software & Agents Studio');
  assert.match(ecosystemHtml, /data-eco-group="studio"/, 'ecosystem.html has dedicated studio group container');
  assert.match(ecosystemHtml, /data-eco-group="core"/, 'ecosystem.html has dedicated core AI group container');
});

test('homepage showcases all 4 AI Pillars, Outcome Engagement Models / SLAs, updated dual-path inquiry form, and llms.txt alignment', () => {
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const homeJs = readFileSync(new URL('../public/home.js', import.meta.url), 'utf8');
  const llmsTxt = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');

  // 4 AI Pillars
  for (const pillar of [
    'Data Collection',
    'AI-Assisted Annotation',
    'Managed Model Evaluation',
    'Credentialed Domain Expert Pods',
  ]) {
    assert.match(indexHtml, new RegExp(`<h3>${pillar}</h3>`), `index.html services section includes pillar: ${pillar}`);
    assert.match(llmsTxt, new RegExp(pillar), `llms.txt includes pillar: ${pillar}`);
  }
  assert.doesNotMatch(indexHtml, /<h3>AI Systems for Business<\/h3>/, 'index.html removes AI Systems for Business card from services');

  // Outcome Engagement Models / SLAs
  assert.match(indexHtml, /id="engagement-models"/, 'index.html includes engagement-models SLA band');
  for (const model of [
    '50-Sample Proof Before Scale',
    'Gold Dataset &amp; Collection Packs',
    'Managed Pre-Release Eval Retainer',
    'Dedicated Regulated Specialist Pod',
  ]) {
    assert.match(indexHtml, new RegExp(model), `index.html includes Outcome SLA model: ${model}`);
  }
  assert.match(indexHtml, /&lt;24h Manila overnight/, 'index.html highlights <24h Manila overnight SLA');
  assert.match(llmsTxt, /book a 30-minute project call/i, 'llms.txt directs buyers to the correct meeting duration');
  assert.match(llmsTxt, /Business Software & Agents Studio/, 'llms.txt separates Business Software & Agents Studio');

  // Dual-path inquiry switcher (50-Sample Pilot / Dataset Sprint vs Managed Eval Retainer / Expert Pod)
  assert.match(indexHtml, /data-inquiry-path="pilot"[^>]*>50-Sample Pilot \/ Dataset Sprint</, 'index.html includes 50-Sample Pilot / Dataset Sprint tab');
  assert.match(indexHtml, /data-inquiry-path="retainer"[^>]*>Managed Eval Retainer \/ Expert Pod</, 'index.html includes Managed Eval Retainer / Expert Pod tab');
  assert.doesNotMatch(indexHtml, /data-inquiry-path="business"/, 'index.html removes old business inquiry tab');
  assert.match(homeJs, /workflow:\s*'50-Sample Pilot \/ Dataset Sprint'/, 'home.js configures pilot workflow');
  assert.match(homeJs, /workflow:\s*'Managed Eval Retainer \/ Expert Pod'/, 'home.js configures retainer workflow');
  assert.doesNotMatch(homeJs, /AI Systems for Business/, 'home.js removes old AI Systems for Business form path');
});

test('handleSubmission accepts new Managed Eval Retainer / Expert Pod inquiry workflow cleanly', async () => {
  const formData = new FormData();
  formData.set('kind', 'inquiry');
  formData.set('name', 'Jordan Lee');
  formData.set('email', 'jordan@frontierlab.ai');
  formData.set('service', 'Managed Pre-Release Eval Retainer (<24h SLA)');
  formData.set('workflow', 'Managed Eval Retainer / Expert Pod');
  formData.set('sourcePage', '/');
  formData.set('message', 'We push nightly VLM and speech checkpoints and need <24h Manila overnight regression scorecards.');
  formData.set('consent', 'yes');
  formData.set('submissionId', '33333333-4444-4555-8666-777777777777');
  formData.set('startedAt', String(Date.now() - 5000));

  let sentPayload = null;
  const req = new Request('https://acesintelligence.xyz/api/submit', {
    method: 'POST',
    headers: { origin: 'https://acesintelligence.xyz' },
    body: formData,
  });

  const res = await handleSubmission(req, {
    env: { ACES_LEADS_WEBHOOK_URL: 'https://leads.example.test', ACES_INBOUND_LEAD_SECRET: 'test' },
    send: async (_url, opts) => {
      sentPayload = JSON.parse(opts.body);
      return Response.json({ ok:true, opportunityId:'opp', submissionId:sentPayload.submissionId, emailQueued:true });
    },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.workflow, 'Managed Eval Retainer / Expert Pod');
  assert.equal(sentPayload.metadata.workflow, body.workflow);
  assert.equal(sentPayload.serviceFocus, 'Managed Pre-Release Eval Retainer (<24h SLA)');
});

test('all HTML pages have valid document structure and zero broken internal anchor links', () => {
  const pages = [
    'index.html',
    'pilots.html',
    'ecosystem.html',
    'careers.html',
    'inquiry.html',
    'services/vlm-evaluation.html',
    'services/speech-ai-evaluation.html',
    'services/egocentric-video-vla.html',
    'services/multilingual-sea-data.html',
    'services/medical-ai-evaluation.html',
    'services/legal-ai-evaluation.html',
  ];

  const extractIds = (html) => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const indexIds = extractIds(readFileSync(new URL('../public/index.html', import.meta.url), 'utf8'));

  for (const page of pages) {
    const html = readFileSync(new URL(`../public/${page}`, import.meta.url), 'utf8');
    assert.match(html, /^<!doctype html>/i, `${page} starts with <!doctype html>`);
    assert.match(html, /<\/html>\s*$/i, `${page} closes </html>`);
    assert.match(html, /<main\b[^>]*>[\s\S]*<\/main>/i, `${page} has balanced <main>`);

    const pageIds = extractIds(html);
    for (const match of html.matchAll(/\bhref="(#[^"]+|\/#[^"]+)"/g)) {
      const href = match[1];
      if (href.startsWith('/#')) {
        const target = href.slice(2);
        assert.ok(indexIds.has(target), `${page} link "${href}" resolves to id="${target}" on index.html`);
      } else {
        const target = href.slice(1);
        assert.ok(pageIds.has(target), `${page} link "${href}" resolves to id="${target}" on ${page}`);
      }
    }
  }
});

test('new high-moat service pages include canonical URLs, Service + FAQPage JSON-LD, analytics, sitemap, llms.txt, and homepage links', () => {
  const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const llmsTxt = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

  const slugs = [
    'egocentric-video-vla',
    'multilingual-sea-data',
    'medical-ai-evaluation',
    'legal-ai-evaluation',
  ];

  for (const slug of slugs) {
    const html = readFileSync(new URL(`../public/services/${slug}.html`, import.meta.url), 'utf8');
    const url = `https://acesintelligence.xyz/services/${slug}`;
    assert.match(html, new RegExp(`<link rel="canonical" href="${url}">`), `${slug} canonical URL set`);
    assert.match(html, /"@type":\s*"Service"/, `${slug} has Service JSON-LD`);
    assert.match(html, /"@type":\s*"FAQPage"/, `${slug} has FAQPage JSON-LD`);
    assert.match(html, /https:\/\/cdn\.vercel-insights\.com\/v1\/script\.js/, `${slug} loads Vercel Web Analytics`);
    assert.match(html, /https:\/\/github\.com\/J2wa\/aces-eval-rubrics/, `${slug} links to open-source rubrics repo`);
    assert.match(html, new RegExp(`name="sourcePage" value="/services/${slug}"`), `${slug} tracks sourcePage`);
    assert.match(sitemapXml, new RegExp(url), `sitemap.xml includes ${slug}`);
    assert.match(llmsTxt, new RegExp(url), `llms.txt includes ${slug}`);
    assert.match(indexHtml, new RegExp(`href="/services/${slug}"`), `index.html cross-links ${slug}`);
  }
  assert.match(llmsTxt, /https:\/\/github\.com\/J2wa\/aces-eval-rubrics/, 'llms.txt references open-source eval rubrics repo');
});

test('ACES Lens Method is showcased on homepage, all 6 service pages, and llms.txt', () => {
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const llmsTxt = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');

  assert.match(indexHtml, /id="lens-method"/, 'index.html includes #lens-method panel');
  assert.match(indexHtml, /Lens Receipts/, 'index.html explains Lens Receipts');
  assert.match(indexHtml, /Decisive Detail Pairs/, 'index.html explains Decisive Detail Pairs');
  assert.match(indexHtml, /Decisive Detail Accuracy \(DDA\)/, 'index.html mentions DDA metric');
  assert.match(indexHtml, /https:\/\/github\.com\/J2wa\/aces-eval-rubrics\/blob\/main\/METHOD\.md/, 'index.html links to METHOD.md');

  assert.match(llmsTxt, /ACES Lens Method/, 'llms.txt documents ACES Lens Method');
  assert.match(llmsTxt, /Lens Receipts/, 'llms.txt documents Lens Receipts');
  assert.match(llmsTxt, /Decisive Detail Accuracy \(DDA\)/, 'llms.txt documents DDA');

  const expectedLenses = [
    ['vlm-evaluation', 'Analyst Lens'],
    ['speech-ai-evaluation', 'Native Ear Lens'],
    ['egocentric-video-vla', 'Operator Lens'],
    ['multilingual-sea-data', 'Native Ear Lens'],
    ['medical-ai-evaluation', 'Clinician Lens'],
    ['legal-ai-evaluation', 'Counsel Lens'],
  ];
  for (const [slug, lensName] of expectedLenses) {
    const html = readFileSync(new URL(`../public/services/${slug}.html`, import.meta.url), 'utf8');
    assert.match(html, new RegExp(lensName), `${slug} names its ${lensName}`);
    assert.match(html, /Lens Receipt/, `${slug} explains Lens Receipt`);
    assert.match(html, /Decisive Detail Pair/, `${slug} explains Decisive Detail Pair`);
    assert.match(html, /https:\/\/github\.com\/J2wa\/aces-eval-rubrics\/blob\/main\/METHOD\.md/, `${slug} links to METHOD.md`);
  }
});

test('homepage 4-tab Hero Switcher, compact Pilot Lab teaser, WebP/MP3 media, featured SLA 01, and Pilot Lab Music fix work cleanly', () => {
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const homeJs = readFileSync(new URL('../public/home.js', import.meta.url), 'utf8');
  const pilotsHtml = readFileSync(new URL('../public/pilots.html', import.meta.url), 'utf8');
  const pilotsJs = readFileSync(new URL('../public/pilots.js', import.meta.url), 'utf8');

  // 4-tab manual Hero Switcher + VLA bounding boxes + dedicated Invoice OCR + collapsible JSONL drawers
  for (const tab of ['speech', 'video', 'image', 'finance']) {
    assert.match(indexHtml, new RegExp(`data-hero-tab="${tab}"`), `hero includes ${tab} tab`);
    assert.match(indexHtml, new RegExp(`data-receipt-toggle[^>]*data-sample="${tab}"`), `hero ${tab} includes collapsible Lens Receipt toggle`);
    assert.match(indexHtml, new RegExp(`data-copy-jsonl="receipt-hero-${tab}-code"`), `hero ${tab} includes Copy JSONL button`);
  }
  assert.match(indexHtml, /0:01\.8/, 'hero speech sample cites 0:01.8 pause timestamp');
  assert.match(indexHtml, /data-reveal-verdict="hero-speech"/, 'hero speech includes reveal verdict control');
  assert.match(indexHtml, /data-hero-vla-box="verified"/, 'hero Video & VLA tab includes verified bounding boxes');
  assert.match(indexHtml, /data-hero-vla-box="draft"/, 'hero Video & VLA tab includes AI draft error bounding boxes');
  const heroVideoPanel = indexHtml.match(/id="hpanel-video"[\s\S]*?<\/div>\s*<!-- Hero Tab 3/)?.[0] || '';
  assert.match(heroVideoPanel, /<img src="\/video\/ego-packing-poster\.webp"/, 'hero Video & VLA tab renders static keyframe snapshot');
  assert.doesNotMatch(heroVideoPanel, /<video\b/i, 'hero Video & VLA tab does not embed a playable video under static boxes');
  assert.match(indexHtml, /\/images\/ocr-invoice-sample\.webp/, 'homepage Image & OCR includes WebP source');
  assert.match(indexHtml, /\/images\/ocr-invoice-sample\.png/, 'homepage Image & OCR keeps PNG fallback');
  assert.doesNotMatch(indexHtml, /ego-packing-ocr-frame\.jpg/, 'homepage Image & OCR does not reuse egocentric video frame');

  // Explicit width/height and async decoding on all 4 remaining lazy content images (5th was in removed Section 02 panel)
  const lazyImgs = indexHtml.match(/<img\b[^>]*loading="lazy"[^>]*>/g) || [];
  assert.equal(lazyImgs.length, 4, `homepage has 4 lazy-loaded content images (got ${lazyImgs.length})`);
  for (const img of lazyImgs) {
    assert.match(img, /width="1280"/, `lazy image includes width="1280": ${img}`);
    assert.match(img, /height="720"/, `lazy image includes height="720": ${img}`);
    assert.match(img, /decoding="async"/, `lazy image includes decoding="async": ${img}`);
  }

  // MP3 precedes WAV inside homepage speech audio players
  for (const clip of ['speech-clip-c', 'speech-clip-d']) {
    const mp3Idx = indexHtml.indexOf(`/audio/${clip}.mp3`);
    const wavIdx = indexHtml.indexOf(`/audio/${clip}.wav`);
    assert.ok(mp3Idx > 0 && wavIdx > mp3Idx, `${clip}.mp3 source precedes ${clip}.wav fallback on homepage`);
  }

  // Compact Section 02 Pilot Lab teaser replaces repeated 8-tab wall
  assert.doesNotMatch(indexHtml, /data-stage-panel=/, 'homepage removes duplicated Section 02 8-tab panel wall');
  assert.match(indexHtml, /Every label ships with an <span class="serif">inspectable Lens Receipt\.<\/span>/, 'homepage renders compact Pilot Lab teaser heading');
  assert.match(indexHtml, /Explore all 7 pilot samples/, 'homepage describes the seven interactive pilot tabs');
  for (const label of ['Speech', 'Image &amp; Document OCR', 'Egocentric VLA', 'Music', 'Legal', 'Medical', 'Finance', 'LLM evaluation']) {
    assert.match(indexHtml, new RegExp(`<span>${label}</span>`), `Pilot Lab teaser lists ${label}`);
  }
  assert.match(indexHtml, /name="selectedSample"/, 'homepage inquiry form carries selectedSample hidden field');

  // Featured SLA 01, scoping call card, email copy pill, and sticky pilot bar
  assert.match(indexHtml, /sla-card--featured/, 'SLA 01 uses featured card styling');
  assert.match(indexHtml, /Recommended first step/, 'SLA 01 includes Recommended first step pill');
  assert.match(indexHtml, /id="pilot-scoping-call"/, 'homepage includes 30-minute project call card');
  const bookingUrl = 'https://calendar.google.com/calendar/u/0/appointments/schedules/AcZssZ39rJnosvLEn5CUX9hbbPNNNKXtuRm7TxWxfOU-b6rAs4NLelC5IKiKNGNAFYBSoMgYnYaYWkOp';
  const bookingLinks = indexHtml.match(/<a\b[^>]*data-booking-cta[^>]*>/g) || [];
  assert.equal(bookingLinks.length, 2, 'homepage includes two booking CTA links');
  for (const link of bookingLinks) {
    assert.ok(link.includes(`href="${bookingUrl}"`), `booking CTA uses Google Calendar URL: ${link}`);
    assert.match(link, /target="_blank"/, `booking CTA opens in new tab: ${link}`);
    assert.match(link, /rel="noopener"/, `booking CTA includes rel="noopener": ${link}`);
  }
  const vercelJson = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const bookRedirect = vercelJson.redirects.find((r) => r.source === '/book');
  assert.ok(bookRedirect, 'vercel.json defines /book redirect');
  assert.equal(bookRedirect.destination, bookingUrl, '/book redirects to Google Calendar URL');
  assert.equal(bookRedirect.permanent, false, '/book redirect is temporary');
  assert.match(indexHtml, /data-copy-email="partners@acesintelligence\.xyz"/, 'homepage includes click-to-copy partners email pill');
  assert.match(indexHtml, /class="sticky-pilot-bar"/, 'homepage includes upgraded sticky pilot bar');
  assert.match(indexHtml, /data-sticky-dismiss/, 'sticky pilot bar supports session dismissal');
  assert.match(homeJs, /data-receipt-toggle/, 'home.js wires collapsible Lens Receipt drawer');
  assert.match(homeJs, /data-copy-jsonl/, 'home.js wires Copy JSONL button');
  assert.match(homeJs, /data-copy-email/, 'home.js wires click-to-copy email pill');
  assert.match(homeJs, /aces_sticky_dismissed/, 'home.js persists sticky bar dismissal');

  // Media assets (both optimized and original fallbacks) exist on disk
  for (const rel of [
    '../public/audio/speech-clip-c.mp3',
    '../public/audio/speech-clip-c.wav',
    '../public/audio/speech-clip-d.mp3',
    '../public/audio/speech-clip-d.wav',
    '../public/audio/music-bridge-excerpt.mp3',
    '../public/audio/music-bridge-excerpt.wav',
    '../public/images/ocr-invoice-sample.webp',
    '../public/images/ocr-invoice-sample.png',
  ]) {
    assert.equal(existsSync(new URL(rel, import.meta.url)), true, `${rel} exists`);
  }

  // Pilot Lab Music bug fix + Lens Receipts in JSONL_SAMPLES
  assert.match(pilotsJs, /music:\s*'Music & Audio Annotation'/, 'pilots.js maps Music CTA to Music & Audio Annotation (not VLM)');
  assert.match(pilotsJs, /image:\s*'Image, Vision & Document OCR'/, 'pilots.js maps Image CTA to Image, Vision & Document OCR');
  assert.match(pilotsJs, /lens_receipt:\s*\{/, 'pilots.js includes lens_receipt in JSONL_SAMPLES');
  assert.match(pilotsHtml, /<option>Music &amp; Audio Annotation<\/option>/, 'pilots.html select includes Music & Audio Annotation');
  assert.match(pilotsHtml, /name="selectedSample"/, 'pilots.html form includes selectedSample hidden field');
});

test('/lens-method page and handleSubmission selectedSample forwarding pass all checks', async () => {
  const lmHtml = readFileSync(new URL('../public/lens-method.html', import.meta.url), 'utf8');
  const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const llmsTxt = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');

  assert.match(lmHtml, /^<!doctype html>/i, 'lens-method.html starts with doctype');
  assert.match(lmHtml, /<link rel="canonical" href="https:\/\/acesintelligence\.xyz\/lens-method">/, 'canonical URL set');
  assert.match(lmHtml, /"@type":\s*"TechArticle"/, 'lens-method.html has TechArticle JSON-LD');
  assert.match(lmHtml, /https:\/\/cdn\.vercel-insights\.com\/v1\/script\.js/, 'lens-method.html loads Vercel Web Analytics');
  for (const lens of ['Analyst Lens', 'Native Ear Lens', 'Operator Lens', 'Listener Lens', 'Clinician Lens', 'Counsel Lens', 'Engineer Lens']) {
    assert.match(lmHtml, new RegExp(lens), `lens-method.html lists published ${lens}`);
  }
  assert.doesNotMatch(lmHtml.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)[0], /business\.acesintelligence\.xyz|agents\.acesintelligence\.xyz/i, 'lens-method header preserves brand separation');
  assert.match(sitemapXml, /https:\/\/acesintelligence\.xyz\/lens-method/, 'sitemap includes /lens-method');
  assert.match(llmsTxt, /https:\/\/acesintelligence\.xyz\/lens-method/, 'llms.txt includes /lens-method');

  // Verify selectedSample propagates to ACES Leads metadata
  const formData = new FormData();
  formData.set('kind', 'inquiry');
  formData.set('name', 'Sam Reyes');
  formData.set('company', 'Metric Labs');
  formData.set('email', 'sam@metriclabs.ai');
  formData.set('service', 'Music & Audio Annotation');
  formData.set('workflow', '50-Sample Pilot / Dataset Sprint');
  formData.set('selectedSample', 'music');
  formData.set('sourcePage', '/');
  formData.set('message', 'Scoping a 50-track Music structure QA & Listener Lens pilot.');
  formData.set('consent', 'yes');
  formData.set('submissionId', '44444444-5555-4666-8777-888888888888');
  formData.set('startedAt', String(Date.now() - 5000));

  let sentEmail = null;
  let crmBody = null;
  const req = new Request('https://acesintelligence.xyz/api/submit', {
    method: 'POST',
    headers: { origin: 'https://acesintelligence.xyz' },
    body: formData,
  });
  const res = await handleSubmission(req, {
    env: {
      RESEND_API_KEY: 're_test_key',
      RESEND_EMAIL_DOMAIN: 'acesintelligence.xyz',
      ACES_LEADS_WEBHOOK_URL: 'https://leads.acesintelligence.xyz/api/inbound-lead',
      ACES_INBOUND_LEAD_SECRET: 'test-webhook-secret',
    },
    send: async (url, opts) => {
      if (url.includes('api.resend.com')) {
        sentEmail = JSON.parse(opts.body);
        return Response.json({ id: 'email_999' }, { status: 200 });
      }
      crmBody = JSON.parse(opts.body);
      return Response.json({ ok: true, submissionId:crmBody.submissionId, opportunityId:'opp', emailQueued:true }, { status: 201 });
    },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.selectedSample, 'music');
  assert.ok(!sentEmail);
  assert.equal(crmBody.metadata.selectedSample, 'music');
  assert.equal(crmBody.serviceFocus, 'Music & Audio Annotation');
});

test('trust/legal/security/about/research pages, disambiguated titles, Organization+Person schema, Taglish+Batayan dataset, and sitemap lastmod pass all checks', () => {
  const allPages = [
    'index.html',
    'about.html',
    'security.html',
    'legal.html',
    'research/index.html',
    'research/taglish-code-switching-eval.html',
    'pilots.html',
    'lens-method.html',
    'inquiry.html',
    'careers.html',
    'ecosystem.html',
    'services/vlm-evaluation.html',
    'services/speech-ai-evaluation.html',
    'services/egocentric-video-vla.html',
    'services/multilingual-sea-data.html',
    'services/medical-ai-evaluation.html',
    'services/legal-ai-evaluation.html',
  ];

  for (const rel of allPages) {
    const html = readFileSync(new URL(`../public/${rel}`, import.meta.url), 'utf8');
    assert.match(html, /^<!doctype html>/i, `${rel} starts with doctype`);
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    assert.ok(titleMatch, `${rel} has <title>`);
    const decodedTitle = titleMatch[1].replace(/&amp;/g, '&').trim();
    assert.ok(decodedTitle.length <= 60, `${rel} title <= 60 chars (got ${decodedTitle.length}: "${decodedTitle}")`);
    assert.match(html, /https:\/\/cdn\.vercel-insights\.com\/v1\/script\.js/, `${rel} loads Vercel Web Analytics`);
    const header = html.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0] || '';
    const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0] || '';
    assert.doesNotMatch(header, /business\.acesintelligence\.xyz|agents\.acesintelligence\.xyz/i, `${rel} header keeps brand separation`);
    for (const href of ['/legal', '/security', '/about', '/research', 'https://x.com/acesintelHQ']) {
      assert.match(footer, new RegExp(`href="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`), `${rel} footer links to ${href}`);
    }
    assert.match(html, /<meta name="twitter:site" content="@acesintelHQ">/, `${rel} declares twitter:site @acesintelHQ`);
    assert.doesNotMatch(html, /\bByteDance\b|\bRWS\b/i, `${rel} keeps enterprise references anonymized`);
  }

  // Homepage Organization + Person JSON-LD (Quezon City HQ, Joshua Dela Cruz, foundingDate 2025, X sameAs)
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(indexHtml, /"foundingDate":"2025"/, 'index.html Organization has foundingDate 2025');
  assert.match(indexHtml, /"addressLocality":"Quezon City"/, 'index.html Organization has Quezon City');
  assert.match(indexHtml, /"addressRegion":"Metro Manila"/, 'index.html Organization has Metro Manila');
  assert.match(indexHtml, /"addressCountry":"PH"/, 'index.html Organization has PH country');
  assert.match(indexHtml, /"name":"Joshua Dela Cruz"/, 'index.html Organization has founder Person');
  assert.match(indexHtml, /https:\/\/www\.linkedin\.com\/in\/j2wa\//, 'index.html founder sameAs links LinkedIn');
  assert.match(indexHtml, /https:\/\/x\.com\/acesintelHQ/, 'index.html Organization sameAs links X (@acesintelHQ)');
  assert.match(indexHtml, /"disambiguatingDescription"/, 'index.html includes name-collision disambiguatingDescription');

  // All 6 service pages have both Service and FAQPage JSON-LD + Quezon City provider HQ
  for (const slug of ['vlm-evaluation', 'speech-ai-evaluation', 'egocentric-video-vla', 'multilingual-sea-data', 'medical-ai-evaluation', 'legal-ai-evaluation']) {
    const html = readFileSync(new URL(`../public/services/${slug}.html`, import.meta.url), 'utf8');
    assert.match(html, /"@type"\s*:\s*"Service"/, `${slug} has Service JSON-LD`);
    assert.match(html, /"@type"\s*:\s*"FAQPage"/, `${slug} has FAQPage JSON-LD`);
    assert.match(html, /Quezon City/, `${slug} provider includes Quezon City HQ`);
  }

  // Unified /legal, /security (HIPAA-trained), /services/medical-ai-evaluation, /about & Taglish benchmark checks
  const legalHtml = readFileSync(new URL('../public/legal.html', import.meta.url), 'utf8');
  const securityHtml = readFileSync(new URL('../public/security.html', import.meta.url), 'utf8');
  const medicalHtml = readFileSync(new URL('../public/services/medical-ai-evaluation.html', import.meta.url), 'utf8');
  const aboutHtml = readFileSync(new URL('../public/about.html', import.meta.url), 'utf8');
  const taglishHtml = readFileSync(new URL('../public/research/taglish-code-switching-eval.html', import.meta.url), 'utf8');
  const vercelJson = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.match(legalHtml, /id="privacy"/, 'legal.html contains Privacy Policy section');
  assert.match(legalHtml, /id="terms"/, 'legal.html contains Terms of Use section');
  assert.match(legalHtml, /Republic Act No\. 10173/, 'legal.html references RA 10173');
  assert.ok(vercelJson.redirects.some((r) => r.source === '/privacy' && r.destination === '/legal#privacy'), 'vercel.json redirects /privacy to /legal#privacy');
  assert.ok(vercelJson.redirects.some((r) => r.source === '/terms' && r.destination === '/legal#terms'), 'vercel.json redirects /terms to /legal#terms');
  assert.match(securityHtml, /does <strong>not<\/strong> currently claim ISO 27001/, 'security.html makes honest non-certification statement');
  assert.match(securityHtml, /HIPAA-trained clinical/i, 'security.html highlights HIPAA-trained clinical staff');
  assert.match(medicalHtml, /HIPAA-trained/i, 'medical-ai-evaluation.html highlights HIPAA-trained clinicians');
  assert.match(aboutHtml, /nearly 10,000 rows of human evaluation/, 'about.html includes verified founder quote');
  assert.match(aboutHtml, /Joshua Dela Cruz/, 'about.html names Joshua Dela Cruz');
  assert.match(taglishHtml, /https:\/\/arxiv\.org\/html\/2502\.14911v2/, 'Taglish benchmark note links to Batayan');
  assert.match(taglishHtml, /\/datasets\/taglish-eval-sample-v1\.jsonl/, 'Taglish benchmark note links free JSONL download');

  // Free Taglish JSONL dataset exists and parses cleanly (27 rows)
  const datasetPath = new URL('../public/datasets/taglish-eval-sample-v1.jsonl', import.meta.url);
  assert.equal(existsSync(datasetPath), true, 'taglish-eval-sample-v1.jsonl exists in public/datasets');
  const datasetLines = readFileSync(datasetPath, 'utf8').trim().split('\n');
  assert.equal(datasetLines.length, 27, 'taglish-eval-sample-v1.jsonl has 27 rows');
  for (const line of datasetLines) {
    const obj = JSON.parse(line);
    assert.equal(obj.lens_receipt.lens, 'native_ear');
  }

  // Sitemap includes lastmod on every <url> and lists all new pages
  const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const urls = sitemapXml.match(/<url>[\s\S]*?<\/url>/g) || [];
  assert.ok(urls.length >= 16, `sitemap has >= 16 URLs (got ${urls.length})`);
  for (const u of urls) {
    assert.match(u, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/, `sitemap entry has ISO lastmod: ${u}`);
  }
  for (const pathUrl of ['/about', '/security', '/legal', '/research', '/research/taglish-code-switching-eval']) {
    assert.match(sitemapXml, new RegExp(`https://acesintelligence\\.xyz${pathUrl}<`), `sitemap includes ${pathUrl}`);
  }
});

test('ui-ux-pro-max accessibility and conversion upgrades (roving tabindex, error summary, contrast, Trust Proof Bar, SVG menu) are wired', () => {
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const homeCss = readFileSync(new URL('../public/home.css', import.meta.url), 'utf8');
  const homeJs = readFileSync(new URL('../public/home.js', import.meta.url), 'utf8');
  const formsJs = readFileSync(new URL('../public/forms.js', import.meta.url), 'utf8');
  const lensHtml = readFileSync(new URL('../public/lens-method.html', import.meta.url), 'utf8');
  const lensJs = readFileSync(new URL('../public/lens-method.js', import.meta.url), 'utf8');

  assert.match(indexHtml, /class="trust-bar"/, 'index.html includes compact Trust Proof Bar');
  assert.doesNotMatch(indexHtml, /☰/, 'index.html replaces Unicode hamburger with inline SVG');
  assert.match(homeCss, /--muted:#475569;--muted-2:#52607a/, 'home.css enforces >=4.5:1 WCAG AA muted contrast');
  assert.match(homeCss, /\.hero-tab:focus-visible/, 'home.css styles focus-visible on custom tabs and pills');
  assert.match(homeJs, /ArrowRight/, 'home.js supports ArrowRight/ArrowLeft keyboard tablist navigation');
  assert.match(homeJs, /aria-live/, 'home.js announces sample/hero tab changes via polite live region');
  assert.match(lensHtml, /<script src="\/lens-method\.js" defer><\/script>/, 'lens-method.html loads external lens-method.js');
  assert.match(lensJs, /ArrowRight/, 'lens-method.js supports keyboard tablist navigation');
  assert.match(formsJs, /form-error-summary/, 'forms.js renders focusable error summary');
  assert.match(formsJs, /aria-invalid/, 'forms.js marks invalid fields with aria-invalid');
});

test('30-day visibility plan changes, internal links, tuned service pages, selective sitemap lastmod, and clean tracking pass all checks', async () => {
  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const homeCss = readFileSync(new URL('../public/home.css', import.meta.url), 'utf8');
  const pilotsHtml = readFileSync(new URL('../public/pilots.html', import.meta.url), 'utf8');
  const researchHtml = readFileSync(new URL('../public/research/index.html', import.meta.url), 'utf8');
  const taglishHtml = readFileSync(new URL('../public/research/taglish-code-switching-eval.html', import.meta.url), 'utf8');
  const aboutHtml = readFileSync(new URL('../public/about.html', import.meta.url), 'utf8');
  const sitemapXml = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  const formsJs = readFileSync(new URL('../public/forms.js', import.meta.url), 'utf8');
  const homeJs = readFileSync(new URL('../public/home.js', import.meta.url), 'utf8');

  const serviceSlugs = [
    'speech-ai-evaluation',
    'multilingual-sea-data',
    'vlm-evaluation',
    'egocentric-video-vla',
    'medical-ai-evaluation',
    'legal-ai-evaluation',
  ];

  // Shared plain-HTML Services dropdown across header nav + clean internal links (zero UTMs)
  const htmlFiles = [
    'index.html', 'pilots.html', 'lens-method.html', 'research/index.html',
    'research/taglish-code-switching-eval.html', 'about.html', 'security.html',
    'legal.html', 'ecosystem.html', 'inquiry.html', 'careers.html',
    ...serviceSlugs.map((s) => `services/${s}.html`),
  ];
  for (const rel of htmlFiles) {
    const html = readFileSync(new URL(`../public/${rel}`, import.meta.url), 'utf8');
    if (rel !== 'inquiry.html') {
      assert.match(html, /data-services-menu/, `${rel} includes plain-HTML Services dropdown`);
      for (const slug of serviceSlugs) {
        assert.match(html, new RegExp(`href="/services/${slug}"`), `${rel} links to /services/${slug}`);
      }
    }
    assert.doesNotMatch(html, /utm_source=|utm_medium=|utm_campaign=/, `${rel} keeps internal links free of UTM query params`);
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    assert.ok(titleMatch, `${rel} has a title`);
    const decodedTitle = titleMatch[1].replace(/&amp;/g, '&').replace(/&mdash;/g, '—');
    assert.ok(decodedTitle.length <= 60, `${rel} title length <= 60 (got ${decodedTitle.length}: ${decodedTitle})`);
  }

  // Homepage copy, section order, mobile form-first placement, and moved secondary sections
  assert.match(indexHtml, /<title>AI Data Annotation &amp; Model Evaluation \| ACES Intelligence<\/title>/);
  assert.match(indexHtml, /Human expertise,\s*<span class="serif">built into AI<\/span>/);
  assert.doesNotMatch(indexHtml, /id="ecosystem"/, 'homepage removes separate ecosystem band');
  assert.doesNotMatch(indexHtml, /id="news-dispatches"/, 'homepage removes news dispatches band');
  assert.ok(indexHtml.indexOf('id="services"') < indexHtml.indexOf('id="samples"'), 'services directory precedes samples');
  assert.ok(indexHtml.indexOf('class="pilot-form-card"') < indexHtml.indexOf('class="contact-details"'), 'pilot form precedes contact details in DOM/mobile');
  assert.match(homeCss, /grid-template-areas:\s*"head"\s*"form"\s*"details"/, 'home.css places form above details on mobile');

  // Impression-receiving pages link cleanly to services
  assert.match(pilotsHtml, /id="services-directory"/, 'pilots.html includes static Services Directory outside tabs');
  assert.match(pilotsHtml, /href="\/services\/egocentric-video-vla"/);
  assert.match(pilotsHtml, /href="\/services\/medical-ai-evaluation"/);
  assert.match(pilotsHtml, /href="\/services\/legal-ai-evaluation"/);
  assert.doesNotMatch(pilotsHtml, /CMU Flite/i, 'pilots.html removes stale CMU Flite reference');
  assert.match(researchHtml, /href="\/services\/multilingual-sea-data"/);
  assert.match(researchHtml, /href="\/services\/speech-ai-evaluation"/);
  assert.match(researchHtml, /50 Validated Receipts/, 'research hub reflects 50 validated receipts');
  assert.match(aboutHtml, /About ACES Intelligence and\s*<em>our evaluation team\.<\/em>/);
  assert.match(aboutHtml, /id="specialist-bench"/, 'about.html hosts specialist bench profiles');
  assert.match(taglishHtml, /Illustrative starter data vs\. measured model results/, 'Taglish note distinguishes illustrative sample from model results');
  assert.match(taglishHtml, /href="\/services\/speech-ai-evaluation"/);

  // Tuned 6 service pages + VLA sample JSONL
  const speechHtml = readFileSync(new URL('../public/services/speech-ai-evaluation.html', import.meta.url), 'utf8');
  assert.match(speechHtml, /When to Use MOS/i);
  assert.match(speechHtml, /When to Use CMOS/i);
  assert.match(speechHtml, /Same routine for this side/);
  assert.doesNotMatch(speechHtml, /CMU Flite|Friday morning/i, 'speech page removes stale CMU Flite / Friday copy');

  const multiHtml = readFileSync(new URL('../public/services/multilingual-sea-data.html', import.meta.url), 'utf8');
  assert.match(multiHtml, /negation_inversion/, 'multilingual page names Rubric 09 negation_inversion');
  assert.match(multiHtml, /taglish-eval-sample-v1\.jsonl/);

  const vlmHtml = readFileSync(new URL('../public/services/vlm-evaluation.html', import.meta.url), 'utf8');
  assert.match(vlmHtml, /\/images\/ocr-invoice-sample\.png/, 'VLM page shows real commercial invoice crop');
  assert.match(vlmHtml, /bbox_xyxy/, 'VLM page lists pixel bbox_xyxy coordinates');
  assert.match(vlmHtml, /What the Export Includes/i);

  const egoHtml = readFileSync(new URL('../public/services/egocentric-video-vla.html', import.meta.url), 'utf8');
  assert.match(egoHtml, /frame 46/i);
  assert.match(egoHtml, /frame 89/i);
  assert.match(egoHtml, /\/datasets\/egocentric-vla-sample-v1\.jsonl/);
  const vlaDatasetPath = new URL('../public/datasets/egocentric-vla-sample-v1.jsonl', import.meta.url);
  assert.equal(existsSync(vlaDatasetPath), true, 'egocentric-vla-sample-v1.jsonl exists');
  assert.equal(readFileSync(vlaDatasetPath, 'utf8').trim().split('\n').length, 3, 'egocentric-vla-sample-v1.jsonl contains 3 sample records');

  const medHtml = readFileSync(new URL('../public/services/medical-ai-evaluation.html', import.meta.url), 'utf8');
  assert.match(medHtml, /Synthetic Clinical Note Example/i);
  assert.match(medHtml, /Reviewer Verification/i);
  assert.match(medHtml, /Review Scope/i);
  assert.doesNotMatch(medHtml, /Business AI Systems &amp; Agents/);

  const legalHtml = readFileSync(new URL('../public/services/legal-ai-evaluation.html', import.meta.url), 'utf8');
  assert.match(legalHtml, /Fictional Commercial Clause Example/i);
  assert.match(legalHtml, /Example Jurisdiction/i);
  assert.match(legalHtml, /Reviewer Scope/i);
  assert.doesNotMatch(legalHtml, /Business AI Systems &amp; Agents/);

  // Preserve the date for unchanged substantive copy, and update changed pages.
  assert.ok(sitemapXml.includes('/security</loc><lastmod>2026-12-07</lastmod>'));
  for (const slug of serviceSlugs) {
    const modified = ['speech-ai-evaluation', 'multilingual-sea-data'].includes(slug) ? '2026-12-31' : '2026-12-18';
    assert.ok(sitemapXml.includes('/services/' + slug + '</loc><lastmod>' + modified + '</lastmod>'));
  }


  // Tracking separation & server handleSubmission fields
  assert.match(formsJs, /pilot_form_validation_error/);
  assert.match(formsJs, /pilot_request_accepted/);
  assert.doesNotMatch(homeJs, /track\('inquiry_submitted'/);

  const validForm = new FormData();
  validForm.set('kind', 'inquiry');
  validForm.set('name', 'Dana Cruz');
  validForm.set('email', 'dana@acme.ai');
  validForm.set('service', 'Multilingual & Code-Switching Evaluation');
  validForm.set('sourcePage', '/services/multilingual-sea-data');
  validForm.set('message', 'Need Taglish evaluation across 50 support transcripts.');
  validForm.set('consent', 'yes');
  validForm.set('submissionId', '55555555-6666-4777-8888-999999999999');
  validForm.set('startedAt', String(Date.now() - 4000));
  const acceptedRes = await handleSubmission(
    new Request('https://acesintelligence.xyz/api/submit', { method: 'POST', headers: { origin: 'https://acesintelligence.xyz' }, body: validForm }),
    {
      env: {
        RESEND_API_KEY: 're_test_key',
        RESEND_EMAIL_DOMAIN: 'acesintelligence.xyz',
        ACES_LEADS_WEBHOOK_URL: 'https://leads.acesintelligence.xyz/api/inbound-lead',
        ACES_INBOUND_LEAD_SECRET: 'secret',
      },
      send: async (url) => (url.includes('resend.com')
        ? Response.json({ id: 'em_789' }, { status: 200 })
        : Response.json({ ok: true, duplicate: false, submissionId:validForm.get('submissionId'), opportunityId:'opp', emailQueued:true }, { status: 201 })),
    }
  );
  assert.equal(acceptedRes.status, 200);
  const acceptedBody = await acceptedRes.json();
  assert.equal(acceptedBody.submissionId, '55555555-6666-4777-8888-999999999999');
  assert.equal(acceptedBody.sourcePage, '/services/multilingual-sea-data');
  assert.equal(acceptedBody.service, 'Multilingual & Code-Switching Evaluation');
  assert.equal(acceptedBody.leadsSynced, true);

  const badForm = new FormData();
  badForm.set('kind', 'inquiry');
  badForm.set('name', 'Dana Cruz');
  badForm.set('email', 'not-an-email');
  badForm.set('consent', 'yes');
  badForm.set('submissionId', '66666666-7777-4888-8999-000000000000');
  badForm.set('startedAt', String(Date.now() - 4000));
  const invalidRes = await handleSubmission(
    new Request('https://acesintelligence.xyz/api/submit', { method: 'POST', headers: { origin: 'https://acesintelligence.xyz' }, body: badForm }),
    { env: { ACES_LEADS_WEBHOOK_URL: 'https://leads.example.test', ACES_INBOUND_LEAD_SECRET: 'test' } }
  );
  assert.equal(invalidRes.status, 400);

  const pagesCss = readFileSync(new URL('../public/pages.css', import.meta.url), 'utf8');
  assert.match(pagesCss, /\.pg-prose a:not\(\.pg-btn\)/, 'pages.css prevents prose links from overriding .pg-btn button styles');
  assert.match(pagesCss, /\.pg-btn-primary:hover\{[^}]*color:#fff/, 'pages.css keeps white text on .pg-btn-primary:hover');
});

test('scoped FAQ grid, subpage skip-link/error styles, lens-method links, Satoshi frame font, and 404.html are wired', () => {
  const homeCss = readFileSync(new URL('../public/home.css', import.meta.url), 'utf8');
  assert.match(homeCss, /\.faq-shell #buyer-questions\{/, 'home.css scopes #buyer-questions under .faq-shell');
  assert.doesNotMatch(homeCss, /(^|\n)\s*#buyer-questions\{/, 'home.css no longer leaks bare #buyer-questions grid rules');

  const siteCss = readFileSync(new URL('../public/site.css', import.meta.url), 'utf8');
  assert.doesNotMatch(siteCss, /@import\s+url\(/, 'site.css drops render-blocking font @import rules');
  assert.match(siteCss, /\.skip-link\{/, 'site.css styles .skip-link for subpages');
  assert.match(siteCss, /\.form-error-summary\{/, 'site.css styles .form-error-summary for subpages');

  const frameCss = readFileSync(new URL('../public/ecosystem-frame.css', import.meta.url), 'utf8');
  assert.match(frameCss, /--aces-ui-font:\s*'Satoshi'/, 'ecosystem-frame.css uses Satoshi as the UI font');

  const lensHtml = readFileSync(new URL('../public/lens-method.html', import.meta.url), 'utf8');
  assert.match(lensHtml, /<td><a href="\/services\/vlm-evaluation">VLM &amp; OCR<\/a> · <a href="\/services">Compare services<\/a> · <a href="\/datasets">Open datasets<\/a><\/td>/, 'lens-method.html separates table cell links');

  const notFoundHtml = readFileSync(new URL('../public/404.html', import.meta.url), 'utf8');
  assert.match(notFoundHtml, /class="aces-header"/, '404.html includes shared header chrome');
  assert.match(notFoundHtml, /class="aces-footer"/, '404.html includes shared footer chrome');
  assert.match(notFoundHtml, /name="robots" content="noindex,follow"/, '404.html sets noindex');
});

test('site audit fixes: security/cache headers, standardized titles, 150-char meta description, trimmed homepage, and zero inline scripts', () => {
  const vercelJson = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const globalRule = vercelJson.headers.find((r) => r.source === '/(.*)' && !r.has);
  assert.ok(globalRule, 'vercel.json has global header rule');
  const headerMap = new Map(globalRule.headers.map((h) => [h.key, h.value]));
  assert.equal(headerMap.get('Strict-Transport-Security'), 'max-age=63072000; includeSubDomains; preload');
  assert.equal(headerMap.get('X-Frame-Options'), 'DENY');
  assert.equal(headerMap.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(headerMap.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
  assert.equal(headerMap.get('Permissions-Policy'), 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  assert.match(headerMap.get('Content-Security-Policy-Report-Only') || '', /default-src 'self'/);
  assert.match(headerMap.get('Content-Security-Policy-Report-Only') || '', /https:\/\/cdn\.vercel-insights\.com/);

  const cacheRule = vercelJson.headers.find((r) => r.source.includes('webp') && r.source.includes('mp3'));
  assert.ok(cacheRule, 'vercel.json has static asset caching rule');
  assert.equal(cacheRule.headers[0].key, 'Cache-Control');
  assert.equal(cacheRule.headers[0].value, 'public, max-age=86400, stale-while-revalidate=604800');

  const noindexRule = vercelJson.headers.find((r) => r.has?.some((h) => h.value === '.*\\.vercel\\.app'));
  assert.ok(noindexRule, 'vercel.json preserves *.vercel.app noindex rule');
  assert.ok(vercelJson.redirects.some((r) => r.source === '/privacy'), 'vercel.json preserves redirects');

  const expectedTitles = {
    'index.html': 'AI Data Annotation & Model Evaluation | ACES Intelligence',
    'services/index.html': 'AI Data & Evaluation Services | ACES Intelligence',
    'pilots.html': 'Interactive AI Pilot Samples | ACES Intelligence',
    'research/index.html': 'AI Eval Research & Benchmarks | ACES Intelligence',
    'lens-method.html': 'The ACES Lens Method: Open Eval Standard | ACES Intelligence',
    'about.html': 'About Our Team & Specialist Bench | ACES Intelligence',
    'security.html': 'Security, NDA & Data Handling | ACES Intelligence',
  };
  for (const [rel, expected] of Object.entries(expectedTitles)) {
    const html = readFileSync(new URL(`../public/${rel}`, import.meta.url), 'utf8');
    const actual = html.match(/<title>(.*?)<\/title>/i)[1].replaceAll('&amp;', '&');
    assert.equal(actual, expected, `${rel} uses standardized title`);
    assert.ok(actual.length <= 60, `${rel} title <= 60 chars (${actual.length})`);
  }

  const indexHtml = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const metaDesc = indexHtml.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.equal(metaDesc.length, 150, `homepage meta description is 150 chars (got ${metaDesc.length})`);

  const visibleText = indexHtml
    .split(/<body[^>]*>/)[1]
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = visibleText.split(' ').length;
  assert.ok(wordCount < 3200, `homepage visible word count reduced substantially (got ${wordCount})`);

  const publicDir = new URL('../public/', import.meta.url);
  const walkHtml = (dirUrl, prefix = '') => {
    const results = [];
    for (const entry of readdirSync(dirUrl, { withFileTypes: true })) {
      if (entry.isDirectory()) results.push(...walkHtml(new URL(`${entry.name}/`, dirUrl), `${prefix}${entry.name}/`));
      else if (entry.name.endsWith('.html')) results.push(`${prefix}${entry.name}`);
    }
    return results;
  };
  for (const rel of walkHtml(publicDir)) {
    const html = readFileSync(new URL(rel, publicDir), 'utf8');
    for (const match of html.matchAll(/<script\b([^>]*)>/gi)) {
      const attrs = match[1];
      const isJsonLd = /type=["']application\/ld\+json["']/i.test(attrs);
      const hasSrc = /\bsrc=/i.test(attrs);
      assert.ok(isJsonLd || hasSrc, `${rel} has unexpected inline <script ${attrs}>`);
    }
  }
});
