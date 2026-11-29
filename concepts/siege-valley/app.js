(()=>{'use strict';
 const $=id=>document.getElementById(id);
 const names={deck:'С верхнего помоста',river:'У старой переправы'};
 const descriptions={deck:'Вид с деревянного помоста за пушкой: зелёная долина, мост через реку и светлый замок на скальном плато.',river:'Низкая позиция у реки: пушка на деревянном настиле, вода и камни на первом плане, мост слева и замок над светлым обрывом справа.'};
 const state={view:'deck',distance:'far',compare:false,atmosphere:true,clean:false,wipe:50};
 const image=$('main-art'),near=$('near-art'),scene=$('scene'),handle=$('wipe-handle');
 let sequence=0,dragging=false,swipe=null;
 const source=(view,distance)=>`assets/${view}-${distance}.webp`;
 const cached=new Map();
 function preload(src){if(!cached.has(src)){const img=new Image();img.src=src;cached.set(src,img.decode?img.decode().then(()=>img):new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=reject;}));}return cached.get(src);}
 function announce(message){$('announcement').textContent=message;}
 function setWipe(value){state.wipe=Math.max(5,Math.min(95,Number(value)));document.documentElement.style.setProperty('--wipe',`${state.wipe}%`);handle.setAttribute('aria-valuenow',Math.round(state.wipe));handle.setAttribute('aria-valuetext',`Ближняя позиция занимает ${Math.round(state.wipe)} процентов кадра`);}
 async function render(write=true,message){
  const serial=++sequence;
  document.body.dataset.view=state.view;document.body.dataset.distance=state.distance;document.body.dataset.compare=state.compare;document.body.dataset.atmosphere=state.atmosphere;document.body.dataset.clean=state.clean;
  document.querySelectorAll('button[data-view]').forEach(b=>{const on=b.dataset.view===state.view;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});
  document.querySelectorAll('button[data-distance]').forEach(b=>{const on=!state.compare&&b.dataset.distance===state.distance;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);});
  for(const [id,property] of [['compare','compare'],['atmosphere','atmosphere']]){$(id).classList.toggle('selected',state[property]);$(id).setAttribute('aria-pressed',state[property]);}
  $('restore').hidden=!state.clean;handle.tabIndex=state.compare?0:-1;$('divider').setAttribute('aria-hidden',!state.compare);
  document.querySelectorAll('.ui').forEach(el=>{el.inert=state.clean;el.setAttribute('aria-hidden',state.clean);});
  $('view-counter').textContent=state.view==='deck'?'01 / 02':'02 / 02';document.querySelector('.scene-number>span').textContent=state.view==='deck'?'01':'02';
  $('position-caption').textContent=`${names[state.view]} · ${state.compare?'сравнение дистанций':state.distance==='near'?'ближняя позиция':'дальняя позиция'}`;
  $('control-note').textContent=state.compare?'Потяните границу. Слева — 100 м, справа — 180 м. Масштаб условный.':'Дистанции условные. Переключайте вид или смахните кадр.';
  const src=source(state.view,state.compare?'far':state.distance),nearSrc=source(state.view,'near');
  scene.classList.add('is-loading');
  try{
   await Promise.all([preload(src),...(state.compare?[preload(nearSrc)]:[])]);
   if(serial!==sequence)return;
   image.src=src;if(state.compare)near.src=nearSrc;scene.style.setProperty('--backdrop',`url("${src}")`);image.alt=descriptions[state.view]+(state.compare?' Сравнение ближней и дальней позиций.':state.distance==='near'?' Ближняя позиция, условно 100 метров.':' Дальняя позиция, условно 180 метров.');
   $('load-error').hidden=true;scene.classList.remove('is-loading');
   if(write)announce(message||`${names[state.view]}. ${state.compare?'Сравнение дистанций.':state.distance==='near'?'Ближняя позиция.':'Дальняя позиция.'}`);
  }catch(error){if(serial===sequence){$('load-error').hidden=false;scene.classList.remove('is-loading');}}
  if(write){const hash=new URLSearchParams({view:state.view,distance:state.distance});if(state.compare)hash.set('compare','1');try{history.replaceState(null,'',`#${hash}`);}catch{}}
 }
 function update(patch,message){Object.assign(state,patch);render(true,message);}
 document.querySelectorAll('button[data-view]').forEach(b=>b.addEventListener('click',()=>update({view:b.dataset.view})));
 document.querySelectorAll('button[data-distance]').forEach(b=>b.addEventListener('click',()=>update({distance:b.dataset.distance,compare:false})));
 $('compare').addEventListener('click',()=>update({compare:!state.compare}));
 $('atmosphere').addEventListener('click',()=>update({atmosphere:!state.atmosphere},state.atmosphere?'Лёгкая дымка выключена.':'Лёгкая дымка включена.'));
 $('clean').addEventListener('click',()=>{update({clean:true,compare:false},'Панель скрыта. Кнопка «Панель» вернёт управление.');$('restore').focus({preventScroll:true});});
 $('restore').addEventListener('click',()=>{update({clean:false},'Панель показана.');$('clean').focus({preventScroll:true});});
 const fromPointer=e=>{const r=scene.getBoundingClientRect();setWipe((e.clientX-r.left)/r.width*100);};
 handle.addEventListener('pointerdown',e=>{dragging=true;handle.setPointerCapture(e.pointerId);e.preventDefault();});
 handle.addEventListener('pointermove',e=>{if(dragging)fromPointer(e);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,()=>{dragging=false;});
 handle.addEventListener('keydown',e=>{let value=state.wipe;if(e.key==='ArrowLeft')value-=e.shiftKey?10:2;else if(e.key==='ArrowRight')value+=e.shiftKey?10:2;else if(e.key==='Home')value=5;else if(e.key==='End')value=95;else return;e.preventDefault();e.stopPropagation();setWipe(value);});
 scene.addEventListener('pointerdown',e=>{if(state.compare||e.target.closest('[role=slider]'))return;swipe={x:e.clientX,y:e.clientY};});
 scene.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)update({view:state.view==='deck'?'river':'deck'});});
 scene.addEventListener('pointercancel',()=>{swipe=null;});
 document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('[role=slider]'))return;let patch;if(e.key==='1')patch={view:'deck'};else if(e.key==='2')patch={view:'river'};else if(e.key==='ArrowLeft')patch={distance:'near',compare:false};else if(e.key==='ArrowRight')patch={distance:'far',compare:false};else if(e.key.toLowerCase()==='c'||e.key.toLowerCase()==='с')patch={compare:!state.compare};else if(e.key.toLowerCase()==='a')patch={atmosphere:!state.atmosphere};else if(e.key.toLowerCase()==='h')patch={clean:!state.clean};else if(e.key==='Escape'&&state.clean)patch={clean:false};else return;e.preventDefault();update(patch);});
 const params=new URLSearchParams(location.hash.slice(1));if(params.get('view')==='river')state.view='river';if(params.get('distance')==='near')state.distance='near';if(params.get('compare')==='1')state.compare=true;
 setWipe(50);const firstFrame=render(false);
 const warm=()=>{for(const view of ['deck','river'])for(const distance of ['near','far'])preload(source(view,distance)).catch(()=>{});};
 firstFrame.then(()=>setTimeout(()=>{if('requestIdleCallback'in window)requestIdleCallback(warm,{timeout:1800});else warm();},1200));
})();
