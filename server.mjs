import http from 'node:http';
import {readFile} from 'node:fs/promises';
const modes=['Smart Answers','Business AI','AI Writer','Image Creator','Translator','Voice Assistant','Money Assistant','Productivity'];
const limits=new Map();
const server=http.createServer(async(req,res)=>{
const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
try{
const path=new URL(req.url,'http://localhost').pathname;
if((req.method==='GET'||req.method==='HEAD')&&['/','/index.html'].includes(path)){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(await readFile(new URL('./public/index.html',import.meta.url)));}
if(req.method!=='POST'||path!=='/api/chat')return reply(404,{error:'Not found'});
if(!process.env.OPENAI_API_KEY||!process.env.OPENAI_MODEL||!process.env.BETA_ACCESS_CODE)return reply(503,{error:'AI service has not been configured by the owner.'});
let body='';for await(const chunk of req){body+=chunk;if(body.length>16000)return reply(413,{error:'Request too large'});}
const {mode,prompt,accessCode}=JSON.parse(body);
if(accessCode!==process.env.BETA_ACCESS_CODE)return reply(401,{error:'Invalid beta access code'});
if(!modes.includes(mode)||typeof prompt!=='string'||!prompt.trim()||prompt.length>4000)return reply(400,{error:'Invalid request'});
const day=new Date().toISOString().slice(0,10);if(!limits.has(day)){limits.clear();limits.set(day,0);}if(limits.get(day)>=30)return reply(429,{error:'Daily beta limit reached'});limits.set(day,limits.get(day)+1);
const upstream=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY.trim()}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL.trim(),messages:[{role:'system',content:`You are AI FOR SMART PEOPLE. Mode: ${mode}. Be useful and accurate. Do not claim to generate images or audio; offer text assistance only. For financial topics provide educational information and clarify limitations.`},{role:'user',content:prompt}],max_completion_tokens:700}),signal:AbortSignal.timeout(30000)});
if(!upstream.ok){const err=await upstream.json().catch(()=>({}));const raw=err?.error?.code;const code=typeof raw==='string'&&/^[a-zA-Z0-9_]{1,80}$/.test(raw)?raw:'unknown';console.error('OpenAI request failed',upstream.status,code);return reply(502,{error:'AI provider error: '+upstream.status+' ('+code+')'});}const data=await upstream.json();return reply(200,{text:data.choices?.[0]?.message?.content||'No response returned.'});
}catch{return reply(400,{error:'Unable to process request'});}});server.listen(process.env.PORT||3000);
