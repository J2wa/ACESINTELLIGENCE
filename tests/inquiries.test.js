import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { handleSubmission } from '../lib/submissions.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
function selection(page, query) {
  const markup = read(page+'.html').match(/<select[^>]+name="service"[^>]*>([\s\S]+?)<\/select>/)[1];
  const options = [...markup.matchAll(/<option(?: value="([^"]*)")?>([^<]+)<\/option>/g)]
    .map(([,value,label]) => ({ value: value ?? label.replaceAll('&amp;', '&').replaceAll('&lt;', '<') }));
  const service = { value:'', options };
  const form = {
    elements:{ service, workflow:{value:''} }, querySelector:()=>({}), setAttribute(){}, prepend(){}, addEventListener(){},
  };
  runInNewContext(read('forms.js'), {
    crypto, URLSearchParams, location:{search:query,pathname:'/'+page,hash:''}, window:{},
    document:{ getElementById: id => id==='aces-form'?form:{}, createElement:()=>({setAttribute(){}}) },
  });
  return service.value;
}
for (const [code, inquiry, home = inquiry] of [
  ['speech-collection','Philippine Speech Data Collection'],
  ['rlhf','RLHF Preference Data and Response Ranking','RLHF / Preference & SFT Rewrites'],
  ['llm','Human LLM Evaluation and Benchmarking'],
  ['annotation','AI Data Annotation in the Philippines'],
  ['audio-annotation','Audio Annotation Outsourcing'],
  ['outsourcing','AI Training Data Outsourcing'],
  ['hitl','Human-in-the-Loop AI Services'],
  ['safety','AI Red Teaming and Safety Evaluation'],
  ['music','Music AI Evaluation and Audio Annotation','Music & Audio Annotation'],
  ['robotics','Robotics Data Collection and First-Person Video','Egocentric Video & Robotics (VLA)'],
]) test('selects the exact focus for /inquiry?workflow='+code,()=>{
  assert.equal(selection('inquiry','?workflow='+code),inquiry);
  assert.equal(selection('index','?workflow='+code),home);
});
test('legacy aliases and missing options',()=>{
  assert.equal(selection('inquiry','?service=voice'),'Speech & Voice AI Evaluation');
  for (const key of ['ocr','image','multimodal','vlm']) {
    assert.equal(selection('index','?workflow='+key),'Image, Vision & Document OCR');
  }
  assert.equal(selection('index','?workflow=taglish'),'Multilingual & Code-Switching Evaluation');
  assert.equal(selection('index','?service=constructor'),'');
});

const origin='https://acesintelligence.xyz';
const id=crypto.randomUUID();
function request(kind='inquiry') {
  const data=new FormData();
  for(const [k,v] of Object.entries({kind,consent:'yes',email:'test@example.test',name:'QA Visitor',
    service:'Music & Audio Annotation',serviceCode:'music',message:'Project brief for QA',
    submissionId:id,startedAt:Date.now()-3000, phone:'1234567890'})) data.set(k,v);
  if(kind==='application') data.set('resume',new Blob(['%PDF-1.4\n%%EOF']),'resume.pdf');
  return new Request(origin+'/api/submit',{method:'POST',headers:{origin},body:data});
}
test('missing config, outage and invalid receipts keep the form retriable',async()=>{
  const env={ACES_LEADS_WEBHOOK_URL:'https://example.test',ACES_INBOUND_LEAD_SECRET:'test'};
  assert.equal((await handleSubmission(request(),{env:{}})).status,503);
  for(const send of [async()=>{throw new Error('timeout')}, async()=>new Response(null,{status:500}),
    async()=>Response.json({ok:true}),async()=>Response.json({ok:true,submissionId:'other',opportunityId:'opp',emailQueued:true})]) {
    assert.equal((await handleSubmission(request(),{env,send})).status,503);
  }
});
test('career applications still send one email with a PDF and never call Leads', async()=>{
  const calls=[];
  const result=await handleSubmission(request('application'),{env:{RESEND_API_KEY:'test',RESEND_EMAIL_DOMAIN:'example.test'},
    send:async(url,options)=>{calls.push(url);assert.equal(JSON.parse(options.body).attachments.length,1);return Response.json({id:'ok'})}});
  assert.equal(result.status,200);
  assert.deepEqual(calls,['https://api.resend.com/emails']);
});
