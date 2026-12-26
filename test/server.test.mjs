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

const searchOutput=(answer,annotations)=>({output:[{type:'web_search_call',action:{type:'search'}},{type:'message',content:[{type:'output_text',text:answer,annotations}]}]});
test('live mode uses Responses web-search tool and validates citation links',async()=>withApp({OPENAI_API_KEY:mockKey,OPENAI_MODEL:'gpt-4o-mini'},async(url,opts)=>{const sent=JSON.parse(opts.body);assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(sent.model,'gpt-6.1-terra');assert.equal(sent.tools[0].type,'web_search');assert.equal(sent.max_tool_calls,1);assert.equal(sent.store,false);return Response.json(searchOutput('Current result. Source',[{type:'url_citation',url:'https://example.com/fact',title:'Example source',start_index:16,end_index:22},{type:'url_citation',url:'javascript:alert(1)',title:'invalid'}]));},async(base)=>{const r=await chat(base,{mode:'Live Web Search',prompt:'Current fact?'});assert.equal(r.status,200);const data=await r.json();assert.equal(data.searched,true);assert.equal(data.citations.length,1);assert.equal(data.citations[0].url,'https://example.com/fact');const html=await(await fetch(base)).text();assert.match(html,/Live Web Search/);assert.match(html,/noopener noreferrer/);}));
test('missing source citations cannot masquerade as a live result',async()=>withApp({OPENAI_API_KEY:mockKey},async()=>Response.json(searchOutput('Unsourced',[])),async(base)=>{const r=await chat(base,{mode:'Live Web Search',prompt:'current fact'});assert.equal(r.status,502);assert.equal((await r.json()).code,'search_no_sources');}));
test('three live searches allowed before shared search limit',async()=>withApp({OPENAI_API_KEY:mockKey},async()=>Response.json(searchOutput('Result',[{type:'url_citation',url:'https://example.com',title:'Source',start_index:0,end_index:6}])),async(base)=>{for(let i=0;i<3;i++)assert.equal((await chat(base,{mode:'Live Web Search',prompt:'current'})).status,200);const r=await chat(base,{mode:'Live Web Search',prompt:'current'});assert.equal(r.status,429);assert.equal((await r.json()).code,'search_limit');}));
test('regular chat still uses original configured Chat Completions model',async()=>withApp({OPENAI_API_KEY:mockKey,OPENAI_MODEL:'gpt-4o-mini'},async(url,opts)=>{assert.equal(url,'https://api.openai.com/v1/chat/completions');assert.equal(JSON.parse(opts.body).model,'gpt-4o-mini');return Response.json({choices:[{message:{content:'Normal answer'}}]})},async base=>{let r=await chat(base,{mode:'Smart Answers',prompt:'hi'});assert.equal(r.status,200);assert.equal((await r.json()).text,'Normal answer');}));
