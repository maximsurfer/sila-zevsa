import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const read=p=>fs.readFile(new URL('../'+p,import.meta.url),'utf8');
test('system pages retain one CRM form, real messenger destinations and lazy native video',async()=>{
 for(const path of ['dist/index.html','dist/rezervnoe-elektrosnabzhenie/index.html']){
  const html=await read(path);
  assert.match(html,/https:\/\/t.me\/silazevsa_bot/);
  assert.match(html,/https:\/\/max.ru\/id1102051768_bot/);
  assert.equal((html.match(/data-b24-form="inline\/38\/ovqkqb"/g)||[]).length,1);
  const video=html.match(/<video[^>]*>[\s\S]*?<\/video>/)[0];
  assert.match(video,/controls playsinline preload="none"/);
  assert.doesNotMatch(video,/autoplay|szg-r7-film\.mp4/);
  assert.match(html,/ИБП/);assert.match(html,/согласования/);assert.match(html,/обслуживание/);
  assert.doesNotMatch(html,/₽/);
 }
 const home=await read('dist/index.html');
 const landing=await read('dist/rezervnoe-elektrosnabzhenie/index.html');
 assert.equal((home.match(/<video\b/g)||[]).length,1);
 assert.ok(home.indexOf('<video')<home.indexOf('id="automatic"'));
 assert.match(home,/data-film-mode="full"/);assert.match(home,/src="\/media\/film\/index.m3u8"/);
 assert.doesNotMatch(home,/data-system-film=|system-video-choices|src="\/assets\/dark-01_front_gas.png"/);
 for(const html of [home,landing]){
  assert.doesNotMatch(html,/10 кВт и мощнее|Начинаем с 10 кВт|data-system-film=|system-video-choices/);
  assert.equal((html.match(/<video\b/g)||[]).length,1);
  assert.ok(html.indexOf('<video')<html.indexOf('id="automatic"'));
  assert.match(html,/data-film-mode="full"/);
 }
 assert.match(home,/class="section wrap system-audience"/);
 assert.doesNotMatch(landing,/class="section wrap system-audience"/);
 assert.match(landing,/Получите расчёт системы для дома/);
 const manifest=JSON.parse(await read('public/media/manifest.json'));
 assert.equal(manifest.length,11);
 for(const m of manifest){
  const stat=await fs.stat(new URL('../public'+m.url,import.meta.url));
  if(m.stream){assert.ok(m.webBytes>stat.size);assert.match(await read('public'+m.url),/#EXT-X-ENDLIST/);}else assert.equal(stat.size,m.webBytes);assert.ok(m.webBytes<m.bytes);assert.ok(m.duration>0);
 }
});
test('selecting a film pauses the current film and updates source, link and selection without autoplay',async()=>{
 const handlers=new Map(),buttons=['15s','30s','60s','120s','film'].map(key=>({dataset:{systemFilm:key},attributes:{},addEventListener:(event,fn)=>handlers.set(key,fn),setAttribute(k,v){this.attributes[k]=v;}}));
 const source={src:'/media/szg-r7-60s.mp4'},fallback={href:source.src},link={href:source.src},caption={textContent:''};
 let pauses=0,loads=0;
 const video={pause(){pauses++;},load(){loads++;},addEventListener(){},canPlayType:()=>true,removeAttribute(){},querySelector:s=>s==='source'?source:fallback};
 const nodes={'#system-film':video,'#system-film-link':link,'#system-film-caption':caption};
 const document={querySelector:s=>nodes[s],querySelectorAll:s=>s==='video'?[video]:buttons};
 vm.runInNewContext(await read('public/system.js'),{document,URLSearchParams,location:{search:''}});
 await handlers.get('film')();
 assert.equal(pauses,1);assert.equal(loads,1);assert.equal(source.src,'/media/film/index.m3u8');assert.equal(link.href,'/rezervnoe-elektrosnabzhenie/?film=film#films');assert.equal(fallback.href,link.href);assert.match(caption.textContent,/6 минут 12 секунд/);assert.equal(buttons[4].attributes['aria-pressed'],'true');
 await handlers.get('film')();assert.equal(loads,1);
 await handlers.get('15s')();assert.equal(loads,2);assert.equal(source.src,'/media/szg-r7-15s.mp4');assert.equal(buttons[4].attributes['aria-pressed'],'false');
});
