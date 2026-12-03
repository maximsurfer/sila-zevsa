import {models,money,marking,powerResult,fuelResult,baseConfigurationKey} from './data.mjs';
const $=s=>document.querySelector(s);
const menu=$('#menuButton');menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));$('#navigation').classList.toggle('open',open);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){menu.click();menu.focus();}});
$('#backgroundMotion')?.addEventListener('click',e=>{const pause=document.body.classList.toggle('background-paused');e.currentTarget.setAttribute('aria-pressed',String(pause));e.currentTarget.textContent=pause?'Продолжить анимацию фона':'Приостановить анимацию фона';});
function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function fillLead(text,role){const form=$('#leadForm');if(!form)return;form.elements.message.value=text;if(role)form.elements.role.value=role;}
$('#leadForm')?.addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const data=new FormData(f);download('СИЛА-ЗЕВСА-запрос.txt',`СИЛА ЗЕВСА — запрос\nИнтерес: ${data.get('role')}\nИмя / компания: ${data.get('name')}\nКонтакт: ${data.get('contact')}\nЗадача: ${data.get('message')}\nИсточник: ${location.href}\n\nЗапрос сохранён локально. Передайте его вашему менеджеру. Автоматическая отправка не выполнялась.`);$('#leadStatus').textContent='Запрос сохранён в файл. Передайте его вашему менеджеру. Данные не отправлялись на сервер.';});
if(location.pathname.includes('/partners/'))fillLead('',location.pathname.includes('dealers')?'Дилерство':location.pathname.includes('installers')?'Монтажное партнёрство':'Сервисное партнёрство');
if(location.pathname.includes('/solutions/business'))fillLead('','Решение для бизнеса');
if(location.pathname==='/contacts/'){
 const requested=new URLSearchParams(location.search).get('generator');
 const messages={petrol:'Прошу подобрать бензиновый генератор. Объект, необходимая мощность и условия эксплуатации: ',diesel:'Прошу подобрать дизельный генератор. Объект, необходимая мощность и условия эксплуатации: '};
 if(messages[requested])fillLead(messages[requested]);
 const query=new URLSearchParams(location.search),dieselModel=query.get('diesel_model');
 if(requested==='diesel'&&/^SZG-D(3500|5500|6500|7500|8500|10000|11000|13000)$/.test(dieselModel||''))fillLead(`Прошу подготовить предложение на дизельный генератор ${dieselModel}${query.get('diesel_body')==='open'?' в открытом исполнении.':query.get('diesel_phase')==='3'?' в исполнении 380+220 В.':' — 220 В, 1 фаза, кожух и АВР.'} Объект, необходимая мощность и условия эксплуатации: `);
}

const filter=$('#catalogPower');filter?.addEventListener('change',()=>{let count=0;document.querySelectorAll('#hybridGrid .product-card').forEach(c=>{const p=Number(c.dataset.power),v=Number(filter.value);c.hidden=!(v===0||(v===6&&p<=6)||(v===8&&p>6&&p<10)||(v===10&&p===10));if(!c.hidden)count++;});$('#catalogCount').textContent=`Моделей: ${count}`;});
document.querySelectorAll('[data-copy-text]').forEach(button=>button.addEventListener('click',async()=>{const status=$('#copyStatus');try{await navigator.clipboard.writeText(button.dataset.copyText);if(status)status.textContent='Номер скопирован.';}catch{if(status)status.textContent='Номер для копирования: '+button.dataset.copyText;}}));
const galleryDialog=$('#galleryDialog');
if(galleryDialog){
 const items=[...document.querySelectorAll('[data-gallery-item]')];let active=0,opener;
 function showPhoto(index){active=(index+items.length)%items.length;const item=items[active];$('#galleryImage').src=item.href;$('#galleryImage').alt=item.dataset.caption;$('#galleryCaption').textContent=item.dataset.caption;$('#galleryPosition').textContent=`${active+1} из ${items.length}`;}
 items.forEach((item,index)=>item.addEventListener('click',event=>{event.preventDefault();opener=item;showPhoto(index);galleryDialog.showModal();}));
 $('#galleryPrevious').addEventListener('click',()=>showPhoto(active-1));$('#galleryNext').addEventListener('click',()=>showPhoto(active+1));$('#galleryClose').addEventListener('click',()=>galleryDialog.close());
 galleryDialog.addEventListener('keydown',event=>{if(event.key==='ArrowRight'){event.preventDefault();showPhoto(active+1);}if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(active-1);}});
 galleryDialog.addEventListener('click',event=>{if(event.target===galleryDialog)galleryDialog.close();});galleryDialog.addEventListener('close',()=>opener?.focus());
}
const configForm=$('#configForm');
if(configForm){
 const priceData=await fetch('/pricing.json').then(r=>{if(!r.ok)throw Error('Нет прайса');return r.json();}).catch(()=>null);
 const form=configForm.elements,params=new URLSearchParams(location.search);
 for(const key of ['model','body','phase','color'])if(params.has(key)&&[...form[key].options].some(o=>o.value===params.get(key)))form[key].value=params.get(key);
 for(const key of ['ats','heat'])if(params.has(key))form[key].checked=params.get(key)==='1';
 if(form.body.value!=='open'&&['IP53','IP54'].includes(params.get('ip')))form.body.value='weatherproof';
 let current,view='01_front_gas';
 function update(){
  const silent=form.body.value!=='open',weatherproof=form.body.value==='weatherproof';form.ip.value=silent?(weatherproof?'IP54':'IP32'):'open';$('#silentOptions').hidden=!silent;for(const key of ['ip','heat','color'])form[key].disabled=!silent;
  current={model:form.model.value,body:form.body.value,phase:Number(form.phase.value),ats:form.ats.checked,ip:silent?form.ip.value:'open',heat:silent&&form.heat.checked,color:form.color.value};
  const m=models.find(m=>m.id===current.model),key=`${current.model}:${silent?'silent':'open'}:${current.phase}:${+current.ats}:${current.ip}:${+current.heat}`;
  current.price=priceData?.variants[key];current.mark=marking(current);current.priceSource=key===baseConfigurationKey?'Согласованная цена базовой комплектации':'Стоимость выбранной комплектации';$('#configPriceSource').textContent=current.priceSource;
  current.summary=`${m.power} кВт максимум / ${m.nominal} кВт номинально; ${weatherproof?'влагозащитный кожух':silent?'шумозащитный кожух':'открытая рама'}; ${current.phase===3?'220+380 В, 3 фазы':'220 В, 1 фаза'}; ${current.ats?'с АВР':'без АВР'}${silent?`; ${current.ip}; ${current.heat?'с подогревом':'без подогрева'}; ${current.color==='light'?'светлое':'тёмное'} оформление`:''}`;
  $('#configMark').textContent=current.mark;$('#configSummary').textContent=current.summary;$('#configPrice').textContent=current.price?money(current.price):'Прайс недоступен';
  $('#saveConfig').disabled=!current.price;
  const image=$('#configImage');image.hidden=false;document.querySelector('.view-buttons').hidden=!silent;
  if(!silent){image.src='/assets/hybrid-open-mountains-v1.png';image.alt='СИЛА ЗЕВСА, гибридная серия в открытой раме на горном фоне';}
  if(silent){image.src=`/assets/${current.color}-${view}.png`;image.alt=`СИЛА ЗЕВСА, ${current.color==='light'?'светлое':'тёмное'} оформление, ${view}`;}
  $('#imageNote').textContent=silent?'Оригинальные изображения показывают оформление серии, а не отдельную фотографию каждой мощности.':'Открытая рама: визуализация фирменного оформления гибридной серии. Параметры определяются выбранной моделью.';
  const url=new URL(location.href);for(const [k,v]of Object.entries(current))if(['model','body','phase','ats','ip','heat','color'].includes(k))url.searchParams.set(k,typeof v==='boolean'?String(+v):v);history.replaceState(null,'',url);
  fillLead(`${current.mark}\n${current.summary}\nРасчётная цена: ${current.price?money(current.price):'уточнить'}. Доставка на объект и монтаж отдельно.\n${url.href}`);
 }
 configForm.addEventListener('submit',e=>e.preventDefault());configForm.addEventListener('change',update);
 document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));update();}));
 $('#saveConfig').addEventListener('click',()=>download(`${current.mark.replace('/','-')}.txt`,`СИЛА ЗЕВСА\n${current.mark}\n${current.summary}\nЦена: ${money(current.price)}\n${current.priceSource}.\nМонтаж и доставка до объекта отдельно. Наличие и итоговое предложение подтверждает менеджер.\n${location.href}`));
 $('#shareConfig').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('#configStatus').textContent='Ссылка скопирована.';}catch{$('#configStatus').textContent='Скопируйте ссылку из адресной строки браузера.';}});update();
}
const powerForm=$('#powerForm');
if(powerForm){
 const initial=[['Котёл и автоматика',200,1,1],['Холодильник',200,1,3],['Скважинный насос',1000,1,3],['Освещение и интернет',300,1,1]];
 let nextId=0;
 function addRow(values=['Новый прибор',100,1,1]){const id=++nextId,row=document.createElement('div');row.className='load-row';row.innerHTML=`<label>Прибор<input class="load-name" id="load-name-${id}" maxlength="80" required></label><label>Мощность, Вт<input class="load-watts" type="number" min="0" max="1000000" step="1" required></label><label>Кол-во<input class="load-count" type="number" min="0" max="1000" step="1" required></label><label>Пуск ×<input class="load-start" type="number" min="1" max="20" step="0.1" required></label><button type="button" aria-label="Удалить потребитель">×</button>`;[...row.querySelectorAll('input')].forEach((input,i)=>input.value=values[i]);row.querySelector('button').addEventListener('click',()=>{row.remove();calc();});$('#loadRows').append(row);}
 function calc(){const result=$('#powerResult');if(!powerForm.checkValidity()){result.innerHTML='<h2>Проверьте значения</h2><p>Заполните мощность, количество и пусковой коэффициент каждого прибора. Значения должны попадать в указанные пределы.</p>';return;}
 const loads=[...document.querySelectorAll('.load-row')].map(row=>({watts:Number(row.querySelector('.load-watts').value),count:Number(row.querySelector('.load-count').value),start:Number(row.querySelector('.load-start').value)}));
 const r=powerResult(loads,Number(powerForm.elements.reserve.value),Number(powerForm.elements.phase.value));
 result.innerHTML=`<span class="eyebrow">ПРЕДВАРИТЕЛЬНЫЙ ПОДБОР</span><div class="result-row"><span>Рабочая нагрузка</span><b>${r.running.toFixed(2)} кВт</b></div><div class="result-row"><span>При одновременном запуске</span><b>${r.surge.toFixed(2)} кВт</b></div><span class="big">${r.required.toFixed(2)} кВт</span><p>Требуется с выбранным запасом</p>${r.required===0?'<h2>Добавьте нагрузку</h2>':r.model?`<h2 style="margin-top:24px">SZG${r.model.id}</h2><p>${r.model.nominal} кВт номинально${Number(powerForm.elements.phase.value)===3?`, ориентир на одну фазу: ${(r.model.nominal/3).toFixed(2)} кВт`:''}</p><a class="button primary" href="/configurator/?model=${r.model.id}&phase=${powerForm.elements.phase.value}">Настроить эту модель</a>`:'<h2 style="margin-top:24px">Нужен индивидуальный подбор</h2><p>Нагрузка выходит за пределы моделей, представленных в калькуляторе. Подберём генератор большей мощности индивидуально.</p><a href="#contact" class="button primary">Обсудить нагрузку</a>'}<p>Окончательный подбор требует проверки пусковых токов, характера нагрузки и фазности.</p>`;
 fillLead(`Подбор мощности: рабочая нагрузка ${r.running.toFixed(2)} кВт, с запуском и запасом ${r.required.toFixed(2)} кВт. ${r.model?'Предварительная модель SZG'+r.model.id:'Нужен индивидуальный подбор'}.`);
 }
 initial.forEach(addRow);$('#addLoad').addEventListener('click',()=>{addRow();calc();});powerForm.addEventListener('input',calc);powerForm.addEventListener('change',calc);powerForm.addEventListener('submit',e=>e.preventDefault());calc();
}
const fuelForm=$('#fuelForm');
if(fuelForm){const f=fuelForm.elements;const params=new URLSearchParams(location.search);if(models.some(m=>m.id===params.get('model')))f.model.value=params.get('model');
 function presets(resetPrice=false){const m=models.find(m=>m.id===f.model.value),silent=f.body.value==='silent',lpg=f.fuel.value==='lpg';f.gasUse.value=lpg?(silent?(1.10*m.gas/3.06).toFixed(3):(m.nominal*.30).toFixed(3)):(silent?m.gas:m.openGas).toFixed(3);f.petrolUse.value=(silent?m.petrol:m.openPetrol).toFixed(3);$('#gasPriceLabel').firstChild.textContent=lpg?'Цена СУГ, ₽/кг':'Цена газа, ₽/м³';$('#gasUseLabel').firstChild.textContent=lpg?'Расход СУГ, кг/ч':'Расход газа, м³/ч';if(resetPrice)f.gasPrice.value=lpg?'35':'9';}
 function calc(){const el=$('#fuelResult');if(!fuelForm.checkValidity()){el.innerHTML='<h2>Проверьте значения</h2><p>Укажите время от 0 до 744 часов и неотрицательные цены и расходы.</p>';return;}const vals=Object.fromEntries(['hours','gasPrice','gasUse','petrolPrice','petrolUse'].map(k=>[k,Number(f[k].value)]));const r=fuelResult(vals),positive=r.difference>=0;el.innerHTML=`<span class="eyebrow">ЗАТРАТЫ НА ТОПЛИВО В МЕСЯЦ</span><div class="result-row"><span>${f.fuel.value==='lpg'?'СУГ':'Природный газ'}</span><b>${money(r.gas)}</b></div><div class="result-row"><span>Бензин</span><b>${money(r.petrol)}</b></div><span class="big ${positive?'positive':'negative'}">${money(Math.abs(r.difference))}</span><h2 style="font-size:1.5rem;margin-top:18px">${r.difference===0?'Затраты одинаковы':positive?'Газ дешевле':'Газ дороже'}${r.difference===0?'':' при этих параметрах'}</h2><p>${r.petrol?'Разница: '+Math.abs(r.percent).toFixed(1)+'% относительно бензина.':'Процент не рассчитывается при нулевой стоимости бензина.'}</p><p>Сравнение при одинаковом числе часов. Тарифы и расходы можно заменить своими.</p><a class="button primary" href="/configurator/?model=${f.model.value}&body=${f.body.value}">Собрать комплектацию</a>`;}
 fuelForm.addEventListener('input',calc);fuelForm.addEventListener('change',e=>{if(['model','body','fuel'].includes(e.target.name))presets(e.target.name==='fuel');calc();});fuelForm.addEventListener('submit',e=>e.preventDefault());presets();calc();
}

const dieselRequest=$('[data-diesel-request]');if(dieselRequest)fillLead(dieselRequest.dataset.dieselRequest);
const dieselFilter=$('#dieselPower');dieselFilter?.addEventListener('change',()=>{let count=0;document.querySelectorAll('#dieselGrid .diesel-card').forEach(card=>{const p=Number(card.dataset.kva),v=dieselFilter.value;card.hidden=!(v==='all'||(v==='small'&&p<=6)||(v==='medium'&&p>6&&p<10)||(v==='large'&&p>=10));if(!card.hidden)count++;});$('#dieselCount').textContent=`Моделей: ${count}`;});
