export const API='https://ai-for-smart-people-1.onrender.com';
export const MODES=[
 {name:'Smart Answers',id:'Smart Answers',hint:'Ask a question, explore a topic or get an explanation.',glyph:'◇'},
 {name:'Business AI',id:'Business AI',hint:'Plan your business or brainstorm a strategy.',glyph:'▤'},
 {name:'AI Writer',id:'AI Writer',hint:'Draft a message, story, post or professional email.',glyph:'✎'},
 {name:'Image Prompts',id:'Image Creator',hint:'Design a text prompt for an image. This does not generate images.',glyph:'▧'},
 {name:'Translator',id:'Translator',hint:'Enter your text and target language.',glyph:'文'},
 {name:'Voice Scripts',id:'Voice Assistant',hint:'Write a script or words to read aloud. Text only.',glyph:'≋'},
 {name:'Money Assistant',id:'Money Assistant',hint:'Explore a budget or financial concept. Educational only.',glyph:'$'},
 {name:'Productivity',id:'Productivity',hint:'Create a task list, plan or routine.',glyph:'✓'}];
export async function askAI(mode,prompt,fetcher=fetch){
 if(!MODES.some(m=>m.id===mode)||typeof prompt!=='string'||!prompt.trim()||prompt.length>4000)throw Error('Enter a message between 1 and 4,000 characters.');
 const res=await fetcher(API+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,prompt:prompt.trim()})});
 const json=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(json.error||'Could not reach the AI service.');
 if(typeof json.text!=='string'||!json.text.trim())throw Error('No response was returned. Please try again.');
 return json.text;
}
export async function reportAI(mode,reason,excerpt,fetcher=fetch){
 if(!['Harmful content','Inaccurate or misleading','Other concern'].includes(reason))throw Error('Choose a reason for the report.');
 const response=await fetcher(API+'/api/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,reason,excerpt:excerpt.slice(0,2000)})});
 if(!response.ok)throw Error('Your report was not sent. Please try again later.');
 return (await response.json()).reportId;
}
