import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const voiceCode=html.slice(html.indexOf("const companion=document.querySelector"),html.indexOf("document.querySelector('#new-chat').onclick=reset;"));
function harness(recognition=true){
 let mic=null, spoken=null, cancellations=0, focused=false;
 const el=Object.fromEntries(['companion','voice-toggle','voice-status','voice-mic','voice-read','voice-stop','auto-speak'].map(k=>[k,{hidden:k==='companion',dataset:{},textContent:'',disabled:false,checked:true,setAttribute(k,v){this[k]=v;}}]));
 class SpeechRecognition{constructor(){mic=this;}start(){this.onstart?.()}stop(){this.onend?.()}abort(){this.onend?.()}}
 class SpeechSynthesisUtterance{constructor(text){this.text=text;}}
 const window={SpeechSynthesisUtterance,speechSynthesis:{speak(msg){spoken=msg;msg.onstart?.()},cancel(){cancellations++}},addEventListener(){}};
 if(recognition)window.SpeechRecognition=SpeechRecognition;
 const p={value:'',focus(){focused=true},dispatchEvent(){}};
 const context=vm.createContext({document:{querySelector(s){return el[s.slice(1)]},addEventListener(){}},window,SpeechSynthesisUtterance,navigator:{language:'en-US'},p,busy:false,lastAnswer:'**Hello**',Event:class{}});
 vm.runInContext(voiceCode,context);
 return {el,p,get mic(){return mic},get spoken(){return spoken},get cancellations(){return cancellations},get focused(){return focused}};
}
test('voice companion is opt-in, transcribes into editable prompt, never sends automatically',()=>{
 const x=harness();assert.equal(x.mic,null);x.el['voice-toggle'].onclick();assert.equal(x.el.companion.hidden,false);assert.equal(x.mic,null);x.el['voice-mic'].onclick();assert.equal(x.el.companion.dataset.state,'listening');x.mic.onresult({results:[[{transcript:'hello there'}]]});assert.equal(x.p.value,'hello there');x.mic.onend();assert.match(x.el['voice-status'].textContent,/Review your words/);assert.equal(x.el.companion.dataset.state,'ready');
});
test('read answer animates speaking, Stop cancels and hiding stops microphone',()=>{
 const x=harness();x.el['voice-toggle'].onclick();x.el['voice-read'].onclick();assert.equal(x.spoken.text,'Hello');assert.equal(x.el.companion.dataset.state,'speaking');x.el['voice-stop'].onclick();assert.equal(x.el.companion.dataset.state,'ready');x.el['voice-mic'].onclick();const last=x.mic;x.el['voice-toggle'].onclick();assert.equal(x.el.companion.hidden,true);last.onresult({results:[[{transcript:'ignored'}]]});assert.equal(x.p.value,'');
});
test('unsupported recognition switches to keyboard dictation without fake listening',()=>{const x=harness(false);x.el['voice-toggle'].onclick();x.el['voice-mic'].onclick();assert.equal(x.focused,true);assert.equal(x.mic,null);assert.match(x.el['voice-status'].textContent,/keyboard/);});
