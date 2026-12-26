import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
async function withApp(env,provider,callback){
 const server=createApp({env,fetchProvider:provider});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{await callback(base)}finally{await new Promise(resolve=>server.close(resolve));}
}
const mockKey='sk-test-placeholder-no-real-credential';
const chat=(base,body)=>fetch(base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
test('public UI and actual provider result, no beta access field',async()=>{
 let sent;await withApp({OPENAI_API_KEY:mockKey,OPENAI_MODEL:'gpt-4o-mini'},async(url,opts)=>{sent=JSON.parse(opts.body);return Response.json({choices:[{message:{content:'Test provider answer'}}]});},async(base)=>{
 const html=await (await fetch(base)).text();assert.match(html,/AI FOR SMART PEOPLE/);assert.doesNotMatch(html,/Beta access code|id="access"/i);
 const response=await chat(base,{mode:'Smart Answers',prompt:'Tell me a joke'});assert.equal(response.status,200);assert.equal((await response.json()).text,'Test provider answer');assert.equal(sent.messages[1].content,'Tell me a joke');
 const bad=await chat(base,{mode:'bad',prompt:'hello'});assert.equal(bad.status,400);
 });
});
test('missing key is explicit and no provider request is made',async()=>withApp({},()=>{throw Error('Unexpected provider')},async(base)=>{const r=await chat(base,{mode:'Smart Answers',prompt:'hello'});assert.equal(r.status,503);assert.equal((await r.json()).code,'key_missing_or_invalid');}));
test('invalid provider credential is truthfully reported',async()=>withApp({OPENAI_API_KEY:mockKey},async()=>Response.json({error:{code:'invalid_api_key'}},{status:401}),async(base)=>{const r=await chat(base,{mode:'Smart Answers',prompt:'hello'});assert.equal(r.status,503);assert.equal((await r.json()).code,'provider_auth');}));
test('shared rate limit',async()=>withApp({OPENAI_API_KEY:mockKey},async()=>Response.json({choices:[{message:{content:'ok'}}]}),async(base)=>{for(let i=0;i<4;i++)assert.equal((await chat(base,{mode:'Translator',prompt:'hello'})).status,200);assert.equal((await chat(base,{mode:'Translator',prompt:'hello'})).status,429);}));
