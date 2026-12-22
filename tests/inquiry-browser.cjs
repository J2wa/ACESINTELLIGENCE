// Run after building acesspaces with all four sites checked out side by side.
// Requires Playwright and Chromium. Requests are intercepted, including analytics.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join, resolve } = require('node:path');
const { existsSync } = require('node:fs');
const root = resolve(__dirname, '../..');
const sites = {
  'acesintelligence.xyz': 'ACESINTELLIGENCE/public',
  'business.acesintelligence.xyz': 'acesbusiness',
  'agents.acesintelligence.xyz': 'acesagents',
  'spaces.acesintelligence.xyz': 'acesspaces/public',
};
const env = { ACES_LEADS_WEBHOOK_URL: 'https://leads.example.test', ACES_INBOUND_LEAD_SECRET: 'test' };
const requests = [];
const leads = [];
async function send(url, options) {
  assert.equal(url, env.ACES_LEADS_WEBHOOK_URL);
  const body = JSON.parse(options.body);
  leads.push(body);
  if (leads.length === 1) return Response.json({}, {status:500});
  return Response.json({ok:true, submissionId:body.submissionId, opportunityId:'opp', emailQueued:true});
}

async function verify(browser) {
  const handlers = {
    'business.acesintelligence.xyz': (await import('../../acesbusiness/api/inquiry.mjs')).handleBusinessInquiry,
    'agents.acesintelligence.xyz': (await import('../../acesagents/api/inquiry.mjs')).handleAgentInquiry,
    'acesintelligence.xyz': (await import('../lib/submissions.js')).handleSubmission,
  };
  const page = await browser.newPage({ viewport:{width:375,height:812}, isMobile:true, hasTouch:true, reducedMotion:'reduce' });
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => {
    window.events = [];
    window.gtag = (_,name,data) => window.events.push({name,data});
    window.va = (_,event) => window.events.push(event);
  });
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'POST') {
      requests.push(req.url());
      if (requests.length === 2) return route.fulfill({status:502,json:{error:'Retry'}});
      const response = await handlers[url.host](new Request(url, {
        method:'POST', headers:req.headers(), body:req.postDataBuffer(),
      }), { env, send });
      return route.fulfill({status:response.status,json:await response.json()});
    }
    if (!sites[url.host] || !['document','script','stylesheet'].includes(req.resourceType())) return route.abort();
    const path = join(root,sites[url.host],url.pathname === '/' ? 'index.html' : url.pathname);
    if (existsSync(path)) return route.fulfill({path});
    if (existsSync(path+'.html')) return route.fulfill({path:path+'.html'});
    return route.abort();
  });
  const field = name => page.locator('form[action^="/api/"] [name="'+name+'"]').first();
  async function exercise(code, note, selectName, selection) {
    assert.equal(requests.length,0);
    assert.equal(await field(selectName).inputValue(),selection);
    const main = selectName === 'service';
    const text = field(main?'message':code==='booking'?'workflow':'problem');
    if (code==='virtual-tours') assert.match(await text.inputValue(), /QA Villa in Bohol/);
    else await text.fill(note);
    const original = await text.inputValue();
    await field('name').fill('Private Visitor');
    await field('email').fill('private@example.test');
    if (!main) await field('business').fill('Private Company');
    const submit = page.locator('form[action^="/api/"] button[type="submit"]').first();
    await submit.click();
    assert.equal(requests.length,0,'must require consent');
    await field('consent').check();
    for (const status of [503,502,200]) {
      const result = page.waitForResponse(r => r.request().method()==='POST');
      await submit.click();
      assert.equal((await result).status(),status);
      await page.waitForFunction(() => !document.querySelector('form[action^="/api/"] button[type="submit"]').disabled);
      if (status!==200) {
        assert.equal(await field(selectName).inputValue(),selection);
        assert.equal(await text.inputValue(),original);
        assert.equal(await field('email').inputValue(),'private@example.test');
        assert.ok(await field('consent').isChecked());
        await page.setViewportSize({width:status===503?360:390,height:812});
      }
    }
    assert.equal(leads.length,2);
    assert.ok(leads[0].submissionId);
    assert.deepEqual(leads[0],leads[1]);
    assert.equal(leads[0].serviceCode,code);
    assert.equal(leads[0].consent,true);
    assert.equal(leads[0].notifyEmail,true);
    if (main) {
      const events = await page.evaluate(() => [...window.events,...window.dataLayer.map(({event,...data})=>({name:event,data}))]);
      assert.ok(events.some(e=>e.name==='generate_lead'));
      assert.ok(events.some(e=>e.name==='pilot_request_error'));
      for (const {data} of events) {
        for (const key of Object.keys(data)) assert.ok(['workflow','service','source_page','campaign','submission_id','leads_synced'].includes(key));
        assert.doesNotMatch(JSON.stringify(data), /private|visitor|brief|@|example|sensitive/i);
      }
    } else await page.locator('#inquiryConfirmation.is-visible').waitFor();
    console.log(code,'mobile consent, 503, 502, stable replay and success passed');
    requests.length = leads.length = 0;
  }
  await page.goto('https://acesintelligence.xyz/inquiry?workflow=music&utm_campaign=Sensitive&source=Visitor#private');
  await page.waitForTimeout(2050);
  await exercise('music','Private project brief','service','Music AI Evaluation and Audio Annotation');
  await page.goto('https://agents.acesintelligence.xyz/agent1');
  await page.locator('#a1RunPrompt').click();
  const next = await page.locator('a[href*="?agent=Booking"]').first().evaluate(a=>a.href);
  await page.goto(next);
  await exercise('booking','Private workflow brief','agentType','Booking Concierge');
  await page.goto('https://spaces.acesintelligence.xyz/');
  await page.locator('#listings').click();
  await page.locator('#add').click();
  await page.fill('#property','QA Villa');
  await page.fill('#city','Bohol');
  await page.click('#editor button[type="submit"]');
  await page.click('#details');
  const href=await page.locator('dialog a.request').evaluate(a=>a.href);
  assert.match(href,/solution=virtual-tours&listing=/);
  await page.goto(href);
  await exercise('virtual-tours',null,'solution','ACES Spaces — Virtual Property Tours');
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox']});
  try { await verify(browser); } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
