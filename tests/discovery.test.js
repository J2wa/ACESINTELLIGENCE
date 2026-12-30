import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { handleSubmission } from '../lib/submissions.js';

const root = 'https://acesintelligence.xyz';
const asset = path => new URL('../public' + path, import.meta.url);
const read = path => readFileSync(asset(path),'utf8');
const page = path => read(existsSync(asset(path + '.html')) ? path + '.html' :
  path.replace(/\/$/, '') + '/index.html');
const urls = [...read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
const decode = text => text.replaceAll('&amp;', '&').replaceAll('&quot;', '"')
  .replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');

test('canonical documents, previews, FAQ text and inbound links agree with the sitemap', () => {
  assert.ok(urls.length >= 28);
  assert.equal(new Set(urls).size, urls.length);
  const previews = new Set(), inbound = new Set(), titles = new Set(), summaries = new Set();
  for (const url of urls) {
    const path = new URL(url).pathname;
    assert.equal(url, root + path);
    const html = page(path);
    const body = decode(html.split(/<body[^>]*>/)[1].replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ');
    for (const [, href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      const to = new URL(href,url);
      if (to.origin === root && to.pathname !== path) inbound.add(root + to.pathname);
    }
    assert.equal(html.match(/<h1\b/g)?.length,1,path);
    assert.ok(html.includes('rel="canonical" href="' + url + '"'), path);
    assert.doesNotMatch(html,/name="robots"[^>]+noindex/i);
    const preview = html.match(/property="og:image" content="([^"]+)"/)[1];
    assert.ok(existsSync(asset(new URL(preview).pathname)), path);
    previews.add(preview);
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
    summaries.add(html.match(/name="description" content="([^"]+)"/)[1]);
    for (const [,data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/g)) {
      const schema = JSON.parse(data);
      if (schema['@type'] === 'Service') assert.equal(schema.provider['@id'],root+'/#organization');
      if (schema['@type'] === 'FAQPage') for (const q of schema.mainEntity) {
        assert.ok(body.includes(q.name) && body.includes(q.acceptedAnswer.text), q.name);
      }
    }
  }
  for (const set of [titles, summaries, previews]) assert.equal(set.size, urls.length);
  for (const url of urls) assert.ok(inbound.has(url),url);
});

test('Taglish preview is the first pair in the published sample', () => {
  const text = page('/services/multilingual-sea-data').match(/data-source="taglish"><code>([\s\S]+?)<\/code>/)[1];
  const rows = read('/datasets/taglish-eval-sample-v1.jsonl').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,27);
  assert.ok(rows.every(r=>r.illustrative_sample));
  assert.deepEqual(decode(text).split('\n').map(JSON.parse), rows.slice(0,2));
});

test('C/D comparison is supported by the published WAV measurements', () => {
  for (const [key,length] of [['c',88800],['d',75600]]) {
    const wav = readFileSync(asset('/audio/speech-clip-'+key+'.wav'));
    const start = wav.indexOf('data') + 8;
    assert.equal(wav.readUInt32LE(24),24000);
    assert.equal(wav.readUInt32LE(start-4),length*2);
    assert.equal(wav.subarray(start+43200*2,start+56400*2).every(n=>!n), key==='c');
  }
  assert.doesNotMatch(page('/'),/4\.4 vs 3\.8/);
});

test('session attribution retains landing page and excludes arbitrary URL parameters', () => {
  const store = new Map();
  function visit(pathname,search) {
    const window = {};
    runInNewContext(read('/discovery.js'), {window,location:{pathname,search}, URLSearchParams,
      sessionStorage:{getItem:k=>store.get(k), setItem:(k,v)=>store.set(k,v)},
      document:{addEventListener(){}}});
    return window.acesEntry;
  }
  visit('/research','?utm_source=example&unrelated=private');
  const entry = visit('/inquiry','?workflow=music');
  assert.equal(entry.page,'/research');
  assert.equal(entry.campaign,'example');
  assert.ok(![...store.values()].join('').includes('private'));
});

test('inquiry includes the governing law and original page without contacting a provider', async () => {
  const data = new FormData();
  for (const [key,val] of Object.entries({kind:'inquiry',name:'QA Example',email:'qa@example.org',consent:'yes',
    startedAt:String(Date.now()-5000), submissionId:'11111111-2222-4333-8444-555555555555',
    service:'Legal AI Evaluation',message:'Review the sample clauses.',landingPage:'/research',governingLaw:'Philippines'})) data.set(key,val);
  let mail;
  const res=await handleSubmission(new Request(root+'/api/submit',{method:'POST',headers:{origin:root},body:data}),
    {env:{ACES_LEADS_WEBHOOK_URL:'https://example.test',ACES_INBOUND_LEAD_SECRET:'test'},send:async(_,opts)=>{
      mail=JSON.parse(opts.body);return Response.json({ok:true,submissionId:mail.submissionId,opportunityId:'opp',emailQueued:true});
    }});
  assert.equal(res.status,200);
  assert.equal(mail.metadata.landingPage,'/research');
  assert.match(mail.message,/Governing law: Philippines/);
});

test('the service-only text sitemap covers the directory and every canonical offer', () => {
  const list = read('/sitemap-services.txt').trim().split('\n');
  const services = urls.filter(url => /^\/services(\/|$)/.test(new URL(url).pathname));
  assert.deepEqual(list, services.sort());
  assert.ok(list.includes(root+'/services'));
});

test('the two text sitemaps partition the XML entries once and are advertised', () => {
  const files = ['/sitemap-services.txt','/sitemap-pages.txt'];
  const paths = files.flatMap(file=>read(file).trim().split('\n'));
  assert.deepEqual(paths.sort(), [...urls].sort());
  const sitemapLines=read('/robots.txt').split('\n').filter(s=>s.startsWith('Sitemap: '));
  assert.deepEqual(sitemapLines.sort(),[...files,'/sitemap.xml'].map(f=>'Sitemap: '+root+f).sort());
});

test('homepage links directly to all 15 canonical services and pilots links to matching offers', () => {
  const home = page('/');
  const homeLinks = new Set([...home.matchAll(/<a\b[^>]*href="([^"]+)"/g)]
    .map(([, href]) => new URL(href, root + '/').pathname));
  const servicePaths = urls
    .map((u) => new URL(u).pathname)
    .filter((p) => p.startsWith('/services/'));
  assert.equal(servicePaths.length, 15);
  for (const sp of servicePaths) {
    assert.ok(homeLinks.has(sp), `Homepage missing direct link to ${sp}`);
  }
  const pilots = page('/pilots');
  assert.ok(pilots.includes('href="/services/music-ai-evaluation"'));
  assert.ok(pilots.includes('href="/services/llm-evaluation"'));
  assert.ok(page('/services/llm-evaluation').includes('href="/services/ai-red-teaming"'));
  assert.ok(page('/services/ai-red-teaming').includes('href="/services/llm-evaluation"'));
});

test('annotation FAQ, standardized timing copy, and page schemas are consistent', () => {
  const annotation = page('/services/ai-data-annotation');
  assert.ok(annotation.includes('How do I compare two annotation quotes?'));
  assert.ok(annotation.includes('Ask both vendors to quote the same sample and define what counts as one accepted unit.'));

  const home = page('/');
  const inquiry = page('/inquiry');
  assert.ok(home.includes('three business days after input and rubric acceptance'));
  assert.ok(inquiry.includes('three business days after input and rubric acceptance'));
  assert.doesNotMatch(home, /in 3 days/i);
  assert.doesNotMatch(home, /<strong>3 days<\/strong>/i);

  const ecosystem = page('/ecosystem');
  assert.match(ecosystem, /"@type":"CollectionPage"/);
  assert.match(inquiry, /"@type":"ContactPage"/);
});

test('services pages set aria-current on Services rather than Research', () => {
  const servicePages = urls
    .map((u) => new URL(u).pathname)
    .filter((p) => p === '/services' || p.startsWith('/services/'));
  for (const sp of servicePages) {
    const html = page(sp);
    assert.doesNotMatch(html, /href="\/research"\s+aria-current="page"/, `${sp} marks Research as current`);
    assert.match(html, /class="aces-nav-trigger"[^>]*aria-current="page"/, `${sp} marks Services trigger as current`);
  }
});

test('forms alias, discovery event queue, landingPage response, and vercel.app noindex rule are wired', async () => {
  const formsJs = read('/forms.js');
  assert.equal((formsJs.match(/['"]?music['"]?\s*:/g) || []).length, 1);
  assert.match(formsJs, /['"]?music['"]?:\s*'Music AI Evaluation and Audio Annotation'/);

  const listeners = {};
  const window = {};
  runInNewContext(read('/discovery.js'), {
    window,
    location: { pathname: '/research', search: '', origin: root },
    URLSearchParams,
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: { addEventListener: (name, fn) => { listeners[name] = fn; } },
  });
  listeners.click({
    target: {
      closest: () => ({
        origin: root,
        protocol: 'https:',
        pathname: '/datasets/taglish-eval-sample-v1.jsonl',
        hasAttribute: () => false, matches: selector => selector.includes('jsonl'),
      }),
    },
  });
  assert.equal(window.vaq.length, 1);
  assert.equal(window.vaq[0][0], 'event');
  assert.equal(window.vaq[0][1].name, 'sample_download_clicked');

  const data = new FormData();
  for (const [key, val] of Object.entries({
    kind: 'inquiry', name: 'QA Example', email: 'qa@example.org', consent: 'yes',
    startedAt: String(Date.now() - 5000), submissionId: '77777777-2222-4333-8444-555555555555',
    service: 'Legal AI Evaluation', message: 'Review the sample clauses.', landingPage: '/research',
  })) data.set(key, val);
  const res = await handleSubmission(
    new Request(root + '/api/submit', { method: 'POST', headers: { origin: root }, body: data }),
    { env: { ACES_LEADS_WEBHOOK_URL: 'https://example.test', ACES_INBOUND_LEAD_SECRET: 'test' }, send: async () => Response.json({ ok:true, submissionId:data.get('submissionId'), opportunityId:'opp', emailQueued:true }) }
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.landingPage, '/research');

  const vercelJson = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const noindexRule = vercelJson.headers.find((rule) =>
    rule.has?.some((h) => h.type === 'host' && h.value === '.*\\.vercel\\.app') &&
    rule.headers?.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex, nofollow')
  );
  assert.ok(noindexRule, 'vercel.json should set X-Robots-Tag noindex, nofollow on *.vercel.app');
});


test('quote and scheduling events distinguish intent from acceptance and exclude sensitive fields', () => {
  const window = {};
  let click;
  runInNewContext(read('/discovery.js'), {
    window, location:{pathname:'/services/speech-ai-evaluation',search:'?utm_source=referrer&email=secret',origin:root},
    URLSearchParams, document:{addEventListener:(_,fn)=>{click=fn;}}
  });
  for (const attr of ['data-quote','data-booking-cta','other']) {
    click({target:{closest:()=>({hasAttribute:key=>key===attr,origin:'https://calendar.google.com',href:'private'})}});
  }
  assert.deepEqual(Array.from(window.vaq, args=>args[1].name), ['quote_link_clicked','booking_link_clicked']);
  assert.equal(window.vaq[0][1].data.campaign,'tagged');
  assert.doesNotMatch(JSON.stringify(window.vaq), /secret|private|referrer|calendar/);
});

test('priority search and social summaries agree with service markup and lead to real samples', () => {
  for (const slug of ['speech-ai-evaluation','multilingual-sea-data','ai-data-annotation','llm-evaluation',
    'ai-training-data-outsourcing','human-in-the-loop-ai']) {
    const html = page('/services/' + slug);
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    for (const platform of ['og','twitter']) {
      assert.ok(html.includes(platform + ':description" content="' + description + '"'), slug);
      assert.ok(html.includes(platform + ':title" content="' + title + '"'), slug);
    }
    const service = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(m=>JSON.parse(m[1])).find(s=>s['@type']==='Service');
    assert.equal(service.description,decode(description));
    assert.match(html,/data-quote/);
    assert.ok(page('/pilots').includes('href="/services/' + slug + '"'));
  }
  assert.match(page('/services/speech-ai-evaluation'), /<option selected>Speech &amp; Voice AI Evaluation/);
  assert.match(page('/research/speech-pause-measurement'),/speech-ai-evaluation#speech-pilot/);
  assert.match(page('/research/taglish-code-switching-eval'),/multilingual-sea-data#svc-pilot/);
  assert.doesNotMatch(page('/'),/15-min/);
  assert.match(page('/'),/Book a 30-minute project call/);
  const keys=new Set([...page('/pilots').matchAll(/class="mtab"[^>]*data-key="([^"]+)"/g)].map(m=>m[1]));
  for (const url of urls) {
    for (const [,key] of page(new URL(url).pathname).matchAll(/href="\/pilots#([^"]+)"/g)) {
      assert.ok(keys.has(key) || page('/pilots').includes('id="' + key + '"'), url + ' links to missing pilot ' + key);
    }
  }
});

test('the service directory lists each canonical offer once and links to audio annotation', () => {
  const directory = page('/services');
  const list = [...directory.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json).mainEntity)
    .find(entity => entity?.['@type'] === 'ItemList');
  const services = urls.filter(url => url.startsWith(root + '/services/'));
  assert.equal(list.numberOfItems, services.length);
  assert.deepEqual(list.itemListElement.map(item => item.url).sort(), services.sort());
  list.itemListElement.forEach((item, i) => assert.equal(item.position, i + 1));
  assert.ok(directory.includes('href="/services/ai-data-annotation#audio-annotation"'));
  assert.ok(page('/services/ai-data-annotation').includes('id="audio-annotation"'));
});
