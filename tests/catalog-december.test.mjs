import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {inverters,openPrices,inverterPath,openModels,openPath} from '../catalog-additions.mjs';
const read=path=>fs.readFile(new URL('../dist'+path+'index.html',import.meta.url),'utf8');
test('December retail prices and true inverter ratings match approved source rows',async()=>{
 assert.deepEqual(inverters.map(m=>m.price),[37500,39000,49500,51500,102500]);
 assert.deepEqual(inverters.map(m=>m.nominal),[2,2.5,3,4,5]);
 assert.deepEqual(inverters.map(m=>m.power),[2.5,3,3.5,4.5,5.5]);
 assert.deepEqual(openModels.map(m=>openPrices.variants[`${m.id}:1:0:0`]),[39500,73500,76000,81000,84000,93000]);
 assert.equal(openPrices.variants['3500:3:0:0'],undefined);
 for(const [key,price] of Object.entries(openPrices.variants)){const [,phase,ats,electric]=key.split(':');assert.ok(price>0&&price%500===0);if(ats==='1')assert.equal(electric,'1');assert.ok(['1','3'].includes(phase));}
 const retail=JSON.parse(await fs.readFile(new URL('../dist/pricing.json',import.meta.url)));
 assert.equal(retail.variants['10000:open:1:0:open:0'],93000);
 assert.equal(retail.variants['10000:silent:3:1:IP32:0'],180000);
});
test('new categories expose each model, approved i marking and working inquiry destinations',async()=>{
 const catalog=await read('/catalog/');
 assert.equal((catalog.match(/class="product-card inverter-card"/g)||[]).length,5);
 for(const m of inverters){const html=await read(inverterPath(m));assert.ok(html.includes('SZG-GPD'+m.id+'i'));assert.ok(html.includes('230 В'));assert.ok(html.includes(`/assets/szg-gpd${m.id}i-mountains-v1.png`));assert.ok(html.includes('THD &lt; 3%'));assert.ok(html.includes('возможность'.replace('в','В')+' подключения автоматического резерва'));assert.doesNotMatch(html,/CNY|юан|HRM|Курс|наценка/);}
 for(const m of openModels){const html=await read(openPath(m));assert.match(html,/ручной запуск, без АВР/);if(m.id==='3500')assert.doesNotMatch(html,/3 фазы 220/);}
 const config=await read('/configurator/');assert.match(config,/name="electric"/);
});
