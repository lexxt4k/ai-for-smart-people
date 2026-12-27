export const API='https://ai-for-smart-people-1.onrender.com';
export const MODES=[
 {name:'Smart Answers',id:'Smart Answers',hint:'Ask a question, explore a topic or get an explanation.',glyph:'◇'},
 {name:'Business AI',id:'Business AI',hint:'Plan your business or brainstorm a strategy.',glyph:'▤'},
 {name:'AI Writer',id:'AI Writer',hint:'Draft a message, story, post or professional email.',glyph:'✎'},
 {name:'Image Prompts',id:'Image Creator',hint:'Design a text prompt for an image. This does not generate images.',glyph:'▧'},
 {name:'Translator',id:'Translator',hint:'Enter your text and target language.',glyph:'文'},
 {name:'Voice Scripts',id:'Voice Assistant',hint:'Write a script or words to read aloud. Text only.',glyph:'≋'},
 {name:'Money Assistant',id:'Money Assistant',hint:'Explore a budget or financial concept. Educational only.',glyph:'$'},
 {name:'Productivity',id:'Productivity',hint:'Create a task list, plan or routine.',glyph:'✓'},
 {name:'Live Web Search',id:'Live Web Search',hint:'Find current news, weather, prices and facts with linked sources. Shared search allowance.',glyph:'⌕'},
 {name:'Image Search',id:'Image Search',hint:'Find actual openly licensed photos. Search Openverse.',glyph:'▣'}];
export async function askAI(mode,prompt,fetcher=fetch,context=[]){
 if(!MODES.some(m=>m.id===mode)||typeof prompt!=='string'||!prompt.trim()||prompt.length>4000)throw Error('Enter a message between 1 and 4,000 characters.');
 const res=await fetchWithDeadline(API+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,prompt:prompt.trim(),...(mode==='Smart Answers'&&Array.isArray(context)&&context.length?{context:context.slice(-4)}:{})})},65000,fetcher);
 const json=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(json.error||'Could not reach the AI service.');
 if(typeof json.text!=='string'||!json.text.trim())throw Error('No response was returned. Please try again.');
 const citations=Array.isArray(json.citations)?json.citations.filter(c=>{try{const u=new URL(c.url);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}):[];
 if(mode==='Live Web Search'&&(!json.searched||!citations.length))throw Error('Live search returned no verified sources.');
 return {text:json.text,citations,searched:!!json.searched};
}
export function reportEmailUrl(mode,reason,excerpt=''){
 if(!['Harmful content','Inaccurate or misleading','Other concern'].includes(reason))throw Error('Choose a reason for the report.');
 const safeMode=MODES.some(m=>m.id===mode)?mode:'Smart Answers';
 const body='Reason: '+reason+'\nTool: '+safeMode+(typeof excerpt==='string'&&excerpt.trim()?'\n\nOptional answer excerpt:\n'+excerpt.slice(0,1200):'')+'\n\nAdditional details (optional): ';
 return 'mailto:lexxt4k@gmail.com?subject='+encodeURIComponent('AI FOR SMART PEOPLE response report')+'&body='+encodeURIComponent(body);
}

function creativeRequest(prompt){return /^(?:please\s+)?(?:can you\s+|could you\s+)?(?:write|draft|compose|invent|imagine|create|generate|draw|design|edit|translate|make up|tell me a joke)\b/i.test(prompt.trim());}
function wantsLiveSearch(prompt){
 const q=prompt.trim();if(creativeRequest(q))return false;
 return /\b(?:search (?:the )?(?:web|internet)|look up|real[- ]time|up[- ]to[- ]date|breaking news|going for|spot price|market price|exchange rates?|stock price|live scores?|flight fares?|cheap flights?|cheapest flights?|open now|near me|nearby|where (?:can|could) i (?:buy|get|find))\b/i.test(q)
 ||/\b(?:today'?s?|latest|current|right now|this week|this month|as of now|tomorrow|tonight|yesterday)\b/i.test(q)
 ||/\b(?:how much (?:is|are|does|do|would|will|for)|what(?:'s| is| are) (?:the )?(?:price|cost|value)|what (?:is|are) .{1,100} (?:worth|selling for)|how much (?:does|do) .{1,100} cost)\b[\s\S]*\b(?:gold|silver|platinum|palladium|bitcoin|crypto(?:currency)?|ethereum|stock|shares?|oil|gas|flight|flights|ticket|tickets|hotel|rent|price|prices|cost|dollars?|ounce|once|gram|karat|pound|barrel|gallon|phone|iphone|laptop|car)\b/i.test(q)
 ||/\b(?:how much|what(?:'s| is| are))\b[\s\S]*\b(?:cost|worth|selling for|going for|price|prices)\b/i.test(q)
 ||/\b(?:weather|forecast|news|headlines|score|scores|schedule|flight status|stock quotes?)\b/i.test(q)&&!/^(?:what (?:is|are)|explain|define|teach)\b.*\b(?:concept|definition|meaning|how .*work|in general)\b/i.test(q)
 ||/\bwho (?:is|are) (?:the )?(?:president|prime minister|governor|mayor|ceo|champion|winner)\b/i.test(q)
 ||/\b(?:find|search|check|compare|show me|book)\b[\s\S]*\b(?:restaurants?|hotels?|flights?|tickets?|jobs?|deals?|coupons?|prices?|events?|businesses|stores?|hours)\b/i.test(q);
}
function autoLiveMode(mode){return ['Smart Answers','Money Assistant','Business AI','Voice Assistant','Productivity'].includes(mode);}
function searchQuery(prompt){return prompt.trim().replace(/\b(?:a|an)\s+once\s+of\s+(?=(?:gold|silver|platinum)\b)/ig,'an ounce of ');}
function normalizeDictation(prompt){
 return String(prompt).trim().replace(/\b(show|find|give|get|let|tell)\s*[.,!?;:]+\s*(?=me\b)/gi,'$1 ').replace(/\b(me|to)\s*[.,!?;:]+\s*(?=\w)/gi,'$1 ').replace(/\bwhat\s*[.,!?;:]+\s*(?=does\b)/gi,'what ');
}
function visualSubject(prompt){
 const q=normalizeDictation(prompt);
 const request=q.match(/^(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:show\s+me|let\s+me\s+see|display|can\s+i\s+see|i\s+(?:want|would\s+like)\s+to\s+see)\s+(.+?)\s*[.!?]*$/i);
 const looks=q.match(/^(?:please\s+)?what\s+(?:does|do)\s+(.+?)\s+look\s+like\s*[.!?]*$/i);
 return (request?.[1]||looks?.[1]||'').trim();
}
function wantsImageSearch(prompt){
 const q=normalizeDictation(prompt);
 if(/\b(?:generate|create|draw|design|edit|modify|enhance|prompt for|describe|explain|analyze|analyse)\b/i.test(q))return false;
 if(/\b(?:show|find|look up|search for|get|give|display)(?:\s+me)?\s+(?:(?:some|a|an|the)\s+)?(?:pics?|photos?|photographs?|pictures?|images?)\s+(?:of\s+)?\S+/i.test(q)||/\b(?:pics?|photos?|photographs?|pictures?|images?)\s+of\s+\S+/i.test(q)||/\S+\s+(?:pics?|photos?|photographs?|pictures?|images?)\s*(?:please)?[.!?]?$/i.test(q))return true;
 const subject=visualSubject(q);
 if(!subject||subject.length>160||wantsLiveSearch(q)||/\b(?:code\s+examples?|programming\s+examples?|javascript|typescript|python\s+code|example\s+code|examples?|tutorials?|recipes?|equations?|calculations?|instructions?)\b/i.test(subject))return false;
 // Implicit "show me" requests for visible subjects; keep requests for instructions, text, data, or personal records in the normal answer/search path.
 return !/^(?:(?:a|an|the|some|my|your)\s+)*(?:how|what|why|when|where|whether|if|ways?\b|steps?\b|instructions?\b|tutorial\b|examples?\b|sample\b|list\b|table\b|chart\b|graph\b|report\b|summary\b|recipe\b|plan\b|guide\b|code\b|script\b|program\b|formula\b|calculation\b|equation\b|math\b|proof\b|answer\b|definition\b|meaning\b|translation\b|story\b|poem\b|joke\b|message\b|email\b|letter\b|document\b|contract\b|resume\b|résumé\b|budget\b|schedule\b|itinerary\b|directions?\b|map\b|account\b|balance\b|password\b|data\b|statistics\b|number\b|search results?\b|information\b|details?\b|difference\b|comparison\b|options?\b|ideas?\b|weather\b|news\b|prices?\b|scores?\b|settings\b|history\b|conversation\b|receipt\b|ticket\b|invoice\b|workout\b|routine\b)/i.test(subject);
}
function normalizeImageQuery(prompt){
 let q=normalizeDictation(prompt);
 const subject=visualSubject(q);
 if(subject)q=subject;
 q=q.replace(/^(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:(?:i\s+(?:need|want|would like|am looking for|['’]m looking for))|(?:show|find|look up|search for|get|give|bring up|pull up|display))(?:\s+me)?\s+/i,'').replace(/^(?:some|a|an|the)\s+/i,'').replace(/^(?:pics?|photos?|photographs?|pictures?|images?)\s+(?:of\s+|for\s+)?/i,'').replace(/^(?:a|an|the)\s+/i,'').replace(/\s+(?:pics?|photos?|photographs?|pictures?|images?)\s*(?:please)?[.!?]?$/i,'').replace(/\s+please[.!?]?$/i,'').replace(/[.!?]+$/,'').trim();
 return q||String(prompt).trim();
}
function unsafeImageQuery(q){return /\b(?:porn(?:ography|ographic)?|explicit|naked|nudes?|nudity|sexual exploitation|sex(?:ual)?\s+acts?|nsfw|xxx|gore)\b/i.test(q);}
export function fetchWithDeadline(url,options={},ms=15000,fetcher=fetch){
 const controller=new AbortController();let timer;
 const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('Provider timed out. Please try again.'));},ms);});
 return Promise.race([Promise.resolve().then(()=>fetcher(url,{...options,signal:controller.signal})),timeout]).finally(()=>clearTimeout(timer));
}
function imageSourceLink(value){try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}}
function matchesOpenLicense(value,license){try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='creativecommons.org'||u.username||u.password)return false;const parts=u.pathname.split('/').filter(Boolean);if(license==='cc0'||license==='pdm')return parts.length===3&&parts[0]==='publicdomain'&&parts[1]===(license==='cc0'?'zero':'mark')&&parts[2]==='1.0';return parts[0]==='licenses'&&parts[1]===license&&/^[0-9]+[.][0-9]+$/.test(parts[2]||'')&&(parts.length===3||parts.length===4&&/^[a-z0-9-]+$/i.test(parts[3]));}catch{return false;}}
async function webImageFallback(query, fetcher=fetch){try{
 const response=await fetchWithDeadline(API+'/api/web-images',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:query})},20000,fetcher);
 const data=await response.json();if(!response.ok)return {error:data.error||'Web image search is temporarily unavailable.',query};
 // Unverified third-party media may be located through links only; never display its image file in-app.
 const seen=new Set(),citations=[];
 for(const item of (Array.isArray(data.citations)?data.citations:[])){const url=imageSourceLink(item?.url),title=String(item?.title||'Original website').slice(0,200);if(!url||seen.has(url)||unsafeImageQuery(title+' '+url))continue;seen.add(url);citations.push({url,title});if(citations.length>=8)break;}
 return {images:[],citations,provider:'Tavily',query,rightsVerified:false};
 }catch{return {error:'Web image search is temporarily unavailable.',query};}}
export async function findImages(prompt,fetcher=fetch){let query=normalizeImageQuery(prompt);if(!query||query.length>200)return {error:'Enter an image search of 1–200 characters.'};if(unsafeImageQuery(query))return {error:'Image Search is limited to general-audience images.'};const u=new URL('https://api.openverse.org/v1/images/');u.search=new URLSearchParams({q:query,page_size:'8',mature:'false',license:'cc0,pdm,by,by-sa'}).toString();try{const res=await fetchWithDeadline(u.href,{headers:{Accept:'application/json'}},7500,fetcher);if(!res.ok)return await webImageFallback(query,fetcher);const json=await res.json();const safeUrl=value=>{try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:null;}catch{return null;}};const images=[];for(const i of (Array.isArray(json.results)?json.results:[])){if(i.mature!==false||!['cc0','pdm','by','by-sa'].includes(i.license)||/\b(?:porn|sexual|naked|nude|explicit)\b/i.test(i.title||''))continue;const thumbnail=safeUrl(i.thumbnail),source=safeUrl(i.foreign_landing_url),licenseUrl=safeUrl(i.license_url);if(!thumbnail||new URL(thumbnail).hostname!=='api.openverse.org'||!source||!licenseUrl||!matchesOpenLicense(licenseUrl,i.license))continue;images.push({thumbnail,source,licenseUrl,title:String(i.title||'Image').slice(0,200),creator:String(i.creator||'Creator not listed').slice(0,200),license:i.license.toUpperCase()+' '+(i.license_version||''),attribution:String(i.attribution||'').slice(0,500)});if(images.length>=6)break;}return images.length?{images,provider:'Openverse',query}:await webImageFallback(query,fetcher);}catch{return await webImageFallback(query,fetcher);}}
export function routePrompt(mode,prompt){return MODES.find(m=>m.id===(mode.id==='Smart Answers'&&wantsImageSearch(prompt)?'Image Search':autoLiveMode(mode.id)&&wantsLiveSearch(prompt)?'Live Web Search':mode.id))||mode;}
