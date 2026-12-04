import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

test('contact sections use the Bitrix24 form exactly once per page',async()=>{
 const routes=JSON.parse(await fs.readFile(new URL('../routes.json',import.meta.url),'utf8'));
 let count=0;
 for(const {path} of routes){
  const html=await fs.readFile(new URL(`../dist${path}index.html`,import.meta.url),'utf8');
  assert.doesNotMatch(html,/id="leadForm"|заявки сохраняются на устройстве/);
  if(!html.includes('id="contact"'))continue;
  count++;
  assert.equal((html.match(/data-b24-form="inline\/38\/ovqkqb"/g)||[]).length,1,path);
  assert.match(html,/https:\/\/cdn-ru\.bitrix24\.ru\/b18390534\/crm\/form\/loader_38\.js/);
  assert.doesNotMatch(html,/id="leadContext"|id="copyLeadContext"/);
  assert.ok(html.indexOf('src="/bitrix-context.js"')>=0);
  assert.ok(html.indexOf('src="/bitrix-context.js"')<html.indexOf('data-b24-form='));
 }
 assert.ok(count>0);
 const app=await fs.readFile(new URL('../dist/app.js',import.meta.url),'utf8');
 assert.doesNotMatch(app,/leadForm|leadStatus|СИЛА-ЗЕВСА-запрос\.txt/);
 assert.match(app,/\$\('#saveConfig'\)\.addEventListener/);
 assert.match(app,/window\.bitrixLeadContext\?\.set\(configUrl\.href\)/);
 assert.doesNotMatch(app,/copyLeadContext|leadContextStatus/);
});

async function bridge(){
 const events=[], listeners={}, queues=[];
 let fields=[], observer;
 class Field {
  constructor(label, value='', tagName='INPUT', type='text') {this.label=label;this._value=value;this.tagName=tagName;this.type=type;this.readOnly=false;this.placeholder='';this.labels=[];}
  get value(){return this._value;} set value(value){this._value=value;}
  getAttribute(){return null;}
  closest(){return {querySelectorAll:()=>[{textContent:this.label}],textContent:this.label};}
  dispatchEvent(event){events.push([this.label,event.type]);}
 }
 class Textarea extends Field {get value(){return super.value;} set value(v){super.value=v;}}
 const container={querySelectorAll:()=>fields,closest:()=>container};
 const window={addEventListener:(type,fn)=>{listeners[type]=fn;}};
 const document={querySelectorAll:()=>[container],documentElement:{},addEventListener:()=>{}};
 const source=await fs.readFile(new URL('../dist/bitrix-context.js',import.meta.url),'utf8');
 vm.runInNewContext(source,{window,document,Event,HTMLInputElement:Field,HTMLTextAreaElement:Textarea,queueMicrotask:fn=>queues.push(fn),MutationObserver:class{constructor(fn){observer=fn;}observe(){}}});
 function flush(){while(queues.length)queues.shift()();}
 function mount(...items){fields=items;observer([{target:container,addedNodes:[]}]);flush();}
 return {window,events,flush,mount,Field,Textarea,init:()=>{listeners['b24:form:init']();flush();}};
}
const first='https://example.com/configurator/?model=5500&ats=0';
const second='https://example.com/configurator/?model=10000&ats=1';

test('visible configuration field updates immediately without touching comments',async()=>{
 const b=await bridge();const field=new b.Field('Конфигурация генератора *'), comment=new b.Textarea('Комментарий','Нужна доставка','TEXTAREA');
 b.mount(field,comment);b.window.bitrixLeadContext.set(first);b.flush();
 assert.equal(field.value,first);assert.equal(field.readOnly,true);assert.equal(comment.value,'Нужна доставка');
 b.window.bitrixLeadContext.set(second);b.flush();assert.equal(field.value,second);assert.equal(comment.value,'Нужна доставка');
 assert.deepEqual(b.events.map(e=>e[1]),['input','change','input','change']);
});

test('late loading and replacement populate latest configuration without duplicate events',async()=>{
 const b=await bridge();b.window.bitrixLeadContext.set(first);b.window.bitrixLeadContext.set(second);b.init();
 const field=new b.Textarea('Конфигурация генератора','','TEXTAREA');b.mount(field);
 assert.equal(field.value,second);b.init();assert.equal(b.events.length,2);
 const replacement=new b.Field('Конфигурация генератора');b.mount(replacement);assert.equal(replacement.value,second);
});

test('non-configurator pages, missing and ambiguous fields leave all other data intact',async()=>{
 const b=await bridge();const field=new b.Field('Конфигурация генератора','existing'), comment=new b.Textarea('Комментарий','text','TEXTAREA');
 b.mount(field,comment);assert.equal(field.value,'existing');assert.equal(field.readOnly,false);
 b.mount(comment);b.window.bitrixLeadContext.set(first);assert.equal(comment.value,'text');
 const other=new b.Field('Конфигурация генератора');b.mount(field,other,comment);assert.equal(field.value,'existing');assert.equal(other.value,'');
 b.mount(field,comment);b.window.bitrixLeadContext.set('');b.flush();assert.equal(field.value,'');assert.equal(field.readOnly,false);assert.equal(comment.value,'text');
});


test('Bitrix24 site widget is loaded asynchronously exactly once on every page',async()=>{
 const routes=JSON.parse(await fs.readFile(new URL('../routes.json',import.meta.url),'utf8'));
 for(const {path} of routes){
  const html=await fs.readFile(new URL(`../dist${path}index.html`,import.meta.url),'utf8');
  assert.equal((html.match(/https:\/\/cdn-ru\.bitrix24\.ru\/b18390534\/crm\/site_button\/loader_4_d8dzq0\.js/g)||[]).length,1,path);
  assert.match(html,/<script>\s*\(function\(w,d,u\)\{\s*var s=d\.createElement\('script'\);s\.async=true;s\.src=u\+'\?'\+\(Date\.now\(\)\/60000\|0\);/);
 }
});
