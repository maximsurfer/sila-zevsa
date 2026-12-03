export const models = [
 {id:'5500',power:5.5,nominal:5,gas:1.70,petrol:2.633,openGas:1.20,openPetrol:1.859,weight:130},
 {id:'6500',power:6.5,nominal:6,gas:1.98,petrol:3.160,openGas:1.44,openPetrol:2.298,weight:134},
 {id:'7500',power:7.5,nominal:7,gas:2.31,petrol:3.687,openGas:1.68,openPetrol:2.681,weight:137},
 {id:'8500',power:8.5,nominal:8,gas:2.72,petrol:4.213,openGas:1.92,openPetrol:2.974,weight:140},
 {id:'10000',power:10,nominal:9,gas:3.06,petrol:4.740,openGas:2.16,openPetrol:3.346,weight:143}
];
export const money = n => Math.round(n).toLocaleString('ru-RU')+' ₽';
export const baseConfiguration={model:'10000',body:'silent',phase:3,ats:true,ip:'IP32',heat:false,color:'dark',price:180000};
export const baseConfigurationKey='10000:silent:3:1:IP32:0';
export const baseConfigurationUrl='/configurator/?model=10000&body=silent&phase=3&ats=1&ip=IP32&heat=0&color=dark';
// Approved retail anchor, 26.11.2026. Keep workbook inputs unchanged.
// Apply the workbook's price differences to the 10 kW enclosed family only.
export function applyRetailPrices(source){
 const anchor=source.variants[baseConfigurationKey];
 if(!Number.isFinite(anchor))throw new Error('Missing base price in source workbook');
 const adjustment=baseConfiguration.price-anchor;
 return {variants:Object.fromEntries(Object.entries(source.variants).map(([key,value])=>[key.replace(':IP53:',':IP54:'),key.startsWith('10000:silent:')?value+adjustment:value])),retailAnchor:{key:baseConfigurationKey,price:baseConfiguration.price,approvedOn:'2026-11-26'}};
}
export function marking(c) {return `SZG${c.model}/${c.phase}${c.ats?'A':''}${c.body!=='open'?'S':''}`;}
export function powerResult(loads,reserve=25,phase=1) {
 if(!Number.isFinite(reserve)||reserve<0||reserve>100) throw new Error('Некорректный запас');
 const checked=loads.filter(l=>l.count>0);
 if(checked.some(l=>![l.watts,l.count,l.start].every(Number.isFinite)||l.watts<0||l.count<0||l.start<1))throw new Error('Некорректная нагрузка');
 const running=checked.reduce((s,l)=>s+l.watts*l.count,0)/1000;
 const surge=checked.reduce((s,l)=>s+l.watts*l.count*l.start,0)/1000;
 const required=surge*(1+reserve/100);
 const match=models.find(m=>m.nominal/(Number(phase)===3?3:1)>=required);
 return {running,surge,required,model:match||null};
}
export function fuelResult({hours,gasPrice,gasUse,petrolPrice,petrolUse}) {
 if(![hours,gasPrice,gasUse,petrolPrice,petrolUse].every(Number.isFinite)||hours<0||hours>744||Math.min(gasPrice,gasUse,petrolPrice,petrolUse)<0)throw new Error('Проверьте значения: часы от 0 до 744, остальные числа неотрицательные');
 const gas=hours*gasPrice*gasUse,petrol=hours*petrolPrice*petrolUse;
 return {gas,petrol,difference:petrol-gas,percent:petrol?(petrol-gas)/petrol*100:0};
}
