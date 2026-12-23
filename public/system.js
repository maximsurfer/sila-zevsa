const films = {
 '15s':['15 секунд','/media/szg-r7-15s.mp4'],
 '30s':['30 секунд','/media/szg-r7-30s.mp4'],
 '60s':['1 минуту','/media/szg-r7-60s.mp4'],
 '120s':['2 минуты','/media/120s/index.m3u8'],
 film:['6 минут 12 секунд','/media/film/index.m3u8'],
};
const video=document.querySelector('#system-film');
if(video){
 const fullOnly=video.dataset?.filmMode==='full';
 let selected=fullOnly?null:'60s',hls=null,request=0;
 const buttons=[...document.querySelectorAll('[data-system-film]')];
 const caption=document.querySelector('#system-film-caption');
 const select=async key=>{
  if(!films[key]||key===selected||(fullOnly&&key!=='film'))return;
  const current=++request;
  video.pause();if(hls){hls.destroy();hls=null;}
  selected=key;
  const stream=films[key][1].endsWith('.m3u8');
  const link=stream?`/rezervnoe-elektrosnabzhenie/?film=${key}#films`:films[key][1];
  document.querySelector('#system-film-link').href=link;
  const source=video.querySelector('source');
  source.src=films[key][1];source.type=stream?'application/vnd.apple.mpegurl':'video/mp4';
  video.querySelector('a').href=link;
  caption.textContent=fullOnly?'Полный фильм · 6:12. Нажмите воспроизведение.':`Выбран ролик на ${films[key][0]}. Нажмите воспроизведение.`;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.systemFilm===key)));
  if(stream&&!video.canPlayType('application/vnd.apple.mpegurl')){
   try{
    const {default:Hls}=await import('/vendor/hls.light.min.mjs');
    if(current!==request)return;
    if(!Hls.isSupported())throw new Error('Unsupported streaming');
    hls=new Hls({autoStartLoad:false});
    hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal)caption.textContent='Не удалось загрузить видео. Напишите нам в удобном мессенджере.';});
    hls.loadSource(films[key][1]);hls.attachMedia(video);
   }catch{if(current===request)caption.textContent='Не удалось открыть фильм. Напишите нам в удобном мессенджере.';}
  }else{video.removeAttribute('src');video.load();}
 };
 buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.systemFilm)));
 video.addEventListener('play',()=>{if(hls)hls.startLoad();document.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause();});});
 const initial=fullOnly?'film':new URLSearchParams(location.search).get('film');
 if(initial&&films[initial])select(initial);
}
