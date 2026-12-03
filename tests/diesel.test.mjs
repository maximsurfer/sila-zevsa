import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {dieselModels,dieselPath} from '../diesel-content.mjs';

test('all eight diesel retail prices match the supplied rounded sale column',()=>{
 const expected=[111330,117320,119370,125440,126970,172430,179190,231400];
 assert.deepEqual(dieselModels.map(m=>m.price),expected);
 assert.deepEqual(dieselModels.map(m=>m.maxKva),[3.5,5.5,6.5,7.5,8.5,10,11,13]);
 assert.deepEqual(dieselModels.map(m=>m.nominalKva),[3,5,6,7,8,9,10,12]);
 for(const m of dieselModels){assert.equal(m.phase,1);assert.equal(m.voltage,220);assert.equal(m.ats,true);assert.equal(m.enclosure,true);assert.equal(m.frequency,50);assert.equal(m.rpm,3000);assert.equal(m.cosPhi,1);assert.ok(m.variants.includes(m.legacyModel));}
 assert.equal(dieselModels[0].threePhase,false);assert.deepEqual(dieselModels.map(m=>m.openAvailable),[true,true,true,true,true,false,false,false]);for(const m of dieselModels)assert.equal(m.model,'SZG-D'+m.id);
});

test('diesel details show the correct units, matched specification, and request without hybrid imagery or procurement data',async()=>{
 for(const m of dieselModels){
  const html=await fs.readFile(new URL(`../dist${dieselPath(m)}index.html`,import.meta.url),'utf8');
  const main=html.split('<main id="main">')[1].split('</main>')[0];
  assert.match(main,new RegExp(m.model));assert.ok(main.includes(m.weight+' кг'));assert.ok(main.includes(m.noise+' дБ(А)'));
  assert.ok(main.includes('кВА'));assert.ok(main.includes('data-diesel-request='));
  assert.doesNotMatch(main,/front_gas|front_exhaust|IP32|IP54|passport.pdf|курс юаня|наценка|M1|TPDA.*кВт номинально/);
 }
 const catalog=await fs.readFile(new URL('../dist/catalog/index.html',import.meta.url),'utf8');
 assert.equal((catalog.match(/class="product-card diesel-card"/g)||[]).length,8);
 assert.equal((catalog.match(/class="product-card" data-power/g)||[]).length,5);
 assert.match(catalog,/id="hybridGrid"/);assert.match(catalog,/id="dieselGrid"/);
 const home=await fs.readFile(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.ok(home.includes('href="/catalog/diesel/">Выбрать дизельный генератор'));
 assert.doesNotMatch(home,/₽/);
});

test('diesel photos match the family and open-frame photos are limited to supported models',async()=>{
 for(const m of dieselModels){
  const html=await fs.readFile(new URL(`../dist${dieselPath(m)}index.html`,import.meta.url),'utf8');
  assert.ok(html.includes(m.openAvailable?'diesel-small-mountains-v1.png':'diesel-large-mountains-v1.png'));
  assert.equal(html.includes('class="section wrap diesel-open-preview"'),m.openAvailable);
  assert.ok(html.includes('Изображения демонстрируют фирменное оформление серии'));
 }
 const html=await fs.readFile(new URL('../dist/gallery/index.html',import.meta.url),'utf8');
 for(const type of ['small','open','large'])assert.ok(html.includes(`diesel-${type}-mountains-v1.png`));
});

test('open hybrid imagery is available in every hybrid card, model page and gallery',async()=>{
 const catalog=await fs.readFile(new URL('../dist/catalog/index.html',import.meta.url),'utf8');
 assert.equal((catalog.match(/class="hybrid-open-thumb"/g)||[]).length,5);
 for(const id of ['5500','6500','7500','8500','10000']){
  const html=await fs.readFile(new URL(`../dist/catalog/szg${id}/index.html`,import.meta.url),'utf8');
  assert.match(html,/hybrid-open-mountains-v1.png/);
 }
 const app=await fs.readFile(new URL('../dist/app.js',import.meta.url),'utf8');
 assert.doesNotMatch(app,/подтверждённой фотографии открытой модели/);
 assert.match(app,/image.hidden=false/);
});

test('every gallery thumbnail and enlarged link uses a mountain background image',async()=>{
 const html=await fs.readFile(new URL('../dist/gallery/index.html',import.meta.url),'utf8');
 const items=[...html.matchAll(/class="gallery-item" href="([^"]+)"/g)];
 assert.equal(items.length,10);for(const [,url]of items)assert.ok(url.includes('mountains-v1.png'),url);
});
