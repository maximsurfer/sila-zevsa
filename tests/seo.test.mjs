import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {dieselModels,dieselPath} from '../diesel-content.mjs';

const read = p => fs.readFile(new URL(`../dist/${p}`,import.meta.url),'utf8');
test('indexing policy covers every route, canonical duplicate and sitemap entry',async()=>{
  const production=process.env.ENABLE_INDEXING==='1'&&process.env.PUBLIC_SITE_URL==='https://silazevsa.ru';
  const routes=JSON.parse(await fs.readFile(new URL('../routes.json',import.meta.url),'utf8'));
  const robots=await read('robots.txt');
  const expectedUrls=[];
  for(const {path} of routes){
    const html=await read(`${path.slice(1)}index.html`);
    const alias=dieselModels.find(m=>path===`/catalog/diesel/${m.legacyModel.toLowerCase()}/`);
    assert.ok(html.includes(`<meta name="robots" content="${production&&!alias?'index,follow':'noindex,nofollow'}">`),path);
    const canonical=`https://silazevsa.ru${alias?dieselPath(alias):path}`;
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}">`),path);
    if(!alias)expectedUrls.push(canonical);
  }
  const notFound=await read('404.html');
  assert.match(notFound,/<meta name="robots" content="noindex,nofollow">/);
  assert.doesNotMatch(notFound,/rel="canonical"/);
  if(production){
    assert.doesNotMatch(robots,/Disallow:\s*\//);
    assert.match(robots,/Sitemap: https:\/\/silazevsa.ru\/sitemap.xml/);
    const sitemap=await read('sitemap.xml');
    assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort(),expectedUrls.sort());
  }else{
    assert.match(robots,/Disallow: \//);
    await assert.rejects(read('sitemap.xml'),{code:'ENOENT'});
  }
});
test('guides and regional service page are linked, distinct and usable without scripts',async()=>{
  const hub=await read('guides/index.html');
  const paths=['kak-vybrat-generator-dlya-doma','kak-rabotaet-avr-generatora','gaz-ili-benzin-dlya-generatora','komplektaciya-gibridnogo-generatora','dokumenty-dlya-podklyucheniya-generatora'];
  for(const slug of paths){
    assert.ok(hub.includes(`/guides/${slug}/`));
    const page=await read(`guides/${slug}/index.html`);
    assert.match(page,/"@type":"Article"/);
    assert.match(page,/href="\/catalog\/"/);
    assert.match(page,/data-b24-form="inline\/38\/ovqkqb"/);
  }
  const service=await read('services/montazh-generatora-moskva-mo/index.html');
  assert.match(service,/Москв/);assert.match(service,/Московск/);
  assert.match(service,/href="\/documentation\/"/);
});
