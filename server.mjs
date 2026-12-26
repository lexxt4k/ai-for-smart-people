import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const modes=['Smart Answers','Business AI','AI Writer','Image Creator','Translator','Voice Assistant','Money Assistant','Productivity'];
const instructions={
 'Smart Answers':'Explain clearly and accurately.',
 'Business AI':'Give practical business planning help.',
 'AI Writer':'Write and revise text for the user.',
 'Image Creator':'Help develop image ideas and prompts; do not claim to render images.',
 'Translator':'Translate text faithfully and preserve meaning.',
 'Voice Assistant':'Provide text assistance suitable for reading aloud; do not claim to generate audio.',
 'Money Assistant':'Give educational financial information, with limitations.',
 'Productivity':'Help organize tasks and create practical plans.'
};
export function createApp({env=process.env,fetchProvider=globalThis.fetch}={}){
 const key=(env.OPENAI_API_KEY||'').trim();
 const model=(env.OPENAI_MODEL||env.OPENAL_MODEL||'gpt-4o-mini').trim();
 let day='', daily=0, active=0, recent=[];
 const validKey=()=>key.startsWith('sk-')&&key.length>25;
 const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Cache-Control','no-store');
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  try{
   const path=new URL(req.url,'http://localhost').pathname;
   if((req.method==='GET'||req.method==='HEAD')&&['/','/index.html'].includes(path)){
    res.setHeader('Content-Type','text/html; charset=utf-8');
    return res.end(req.method==='HEAD'?undefined:await readFile(new URL('./public/index.html',import.meta.url)));
   }
   if(req.method==='GET'&&path==='/api/health')return reply(200,{status:'online',aiConfigured:validKey(),version:'1.0.0'});
   if(req.method!=='POST'||path!=='/api/chat')return reply(404,{error:'Not found'});
   if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'Expected JSON'});
   let body='';
   for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>16000)return reply(413,{error:'Request too large'});}
   let data;try{data=JSON.parse(body);}catch{return reply(400,{error:'Invalid JSON'});}
   const {mode,prompt}=data||{};
   if(!modes.includes(mode)||typeof prompt!=='string'||!prompt.trim()||prompt.length>4000)return reply(400,{error:'Enter a message of 1–4,000 characters.'});
   if(!validKey())return reply(503,{error:'AI is offline: the owner must configure a valid OpenAI API key.',code:'key_missing_or_invalid'});
   const today=new Date().toISOString().slice(0,10);
   if(day!==today){day=today;daily=0;}
   recent=recent.filter(t=>Date.now()-t<60000);
   // Conservative shared limits for the free, single-instance host. They reset on restart.
   if(daily>=12||recent.length>=4||active>=2)return reply(429,{error:'The shared AI usage limit has been reached. Please try again later.',code:'usage_limit'});
   daily++;recent.push(Date.now());active++;
   let upstream;
   try{
    upstream=await fetchProvider('https://api.openai.com/v1/chat/completions',{
      method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model,messages:[{role:'system',content:'You are AI FOR SMART PEOPLE. '+instructions[mode]+' Be useful and accurate. Do not claim capabilities not available. For high-stakes topics clarify limitations.'},{role:'user',content:prompt.trim()}],max_completion_tokens:700}),signal:AbortSignal.timeout(45000)
    });
    if(!upstream.ok){
      const e=await upstream.json().catch(()=>({}));const raw=e?.error?.code;const code=typeof raw==='string'&&/^[a-zA-Z0-9_]{1,80}$/.test(raw)?raw:'unknown';
      console.error('AI provider error',upstream.status,code);
      if(upstream.status===401||upstream.status===403)return reply(503,{error:'AI is offline: OpenAI rejected the configured credentials or access.',code:'provider_auth'});
      if(code==='insufficient_quota'||code==='billing_hard_limit_reached')return reply(503,{error:'AI is offline: OpenAI reports no available API quota or credit.',code:'provider_quota'});
      if(upstream.status===429)return reply(429,{error:'AI provider is busy. Please try again later.',code:'provider_rate_limit'});
      if(code==='model_not_found')return reply(503,{error:'The configured AI model is unavailable to this account.',code:'provider_model'});
      return reply(502,{error:'AI provider returned an error. Please try again later.',code:'provider_error'});
    }
    const out=await upstream.json();const answer=out.choices?.[0]?.message?.content;
    if(typeof answer!=='string'||!answer.trim())return reply(502,{error:'The AI returned an empty response. Try a shorter question.',code:'empty_response'});
    return reply(200,{text:answer});
   }catch(e){console.error('AI request unavailable',e?.name||'Error');return reply(502,{error:'The AI connection timed out or is unavailable. Try again shortly.',code:'connection_error'});}
   finally{active--;}
  }catch(e){console.error('App request failed',e?.name||'Error');if(!res.headersSent)return reply(500,{error:'Unable to process the request.'});res.end();}
 });
 server.requestTimeout=60000;return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 createApp().listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('AI FOR SMART PEOPLE online'));
}
