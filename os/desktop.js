'use strict';
const $=(q,root=document)=>root.querySelector(q);
const $$=(q,root=document)=>Array.from(root.querySelectorAll(q));
const icon=(id)=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
const escapeHTML=(v='')=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const windowRoot=$('#windows'),desk=$('#desktop'),popoverRoot=$('#popover-layer');
let launchRect=null;
const APPS={finder:'Finder',about:'Обо мне',services:'Услуги',contact:'Сообщения',viewer:'Просмотр',apps:'Программы',music:'Музыка',notes:'Заметки',calculator:'Калькулятор',calendar:'Календарь',photos:'Фото',cyberpunk:'Cyberpunk 2077',minecraft:'Minecraft'};
const LABELS={all:'Все проекты',featured:'Избранное',brand:'Айдентика',web:'Веб-дизайн',merch:'Мерч',print:'Полиграфия'};
const FILTERS=[['all','folder'],['featured','star'],['brand','pen'],['web','globe'],['merch','shirt'],['print','print']];
const state={projects:[],windows:new Map(),active:null,z:10,filter:'all',layout:'grid',search:'',selected:null,menu:null,theme:'light',wall:'live-gold',glass:45,initialized:false};
const fallbackRows=[['SHER','sher','tsher','Айдентика · сайт · приложение','brand web'],['Bento Lab','bentolab','tbentolab','Айдентика · упаковка · сайт','brand web'],['TYNCH','tynch','ttynch','Самостоятельный концепт · айдентика · сайт','brand web'],['BIVOL','bv','tb1','Мерч · принты','merch'],['SUB312','sub312','tsub312','Айдентика · маскот · упаковка','brand print'],['РАУНД','round','tround','Айдентика · мерч','brand merch'],['CHAMELION','cha','tchamilion','Ресторан · айдентика','brand print'],['SYNERGY','mz','tps','Айдентика · полиграфия','brand print'],['VESTA','vesta','tvesta','Айдентика · мебель','brand'],['VISSON','visson','tvisson','Айдентика · одежда','brand merch'],['OBMEN KG','ob','tobmen','Айдентика · полиграфия','brand print'],['ASAP KAIL','asap','tasap','Айдентика · графика','brand'],['Чёрная пятница','mail','tmail','Рекламная графика','print']];
const touch=()=>matchMedia('(max-width:950px)').matches;
const compact=()=>matchMedia('(max-width:560px)').matches;
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const area=()=>({w:desk.clientWidth,h:desk.clientHeight});
const margin=()=>touch()?8:13;
const dockSpace=()=>touch()?77:96;
const minSize=()=>({w: Math.min(compact()?280:340,area().w-2*margin()),h:Math.min(260,Math.max(150,area().h-dockSpace()-2*margin()))});
function clamp(n,min,max){return Math.min(Math.max(n,min),Math.max(min,max))}
function getPrefs(){try{state.theme=localStorage.getItem('veziron-theme')==='dark'?'dark':'light';if(localStorage.getItem('veziron-v10-defaults')!=='applied'){localStorage.setItem('veziron-v10-defaults','applied');localStorage.setItem('veziron-wall','live-gold');localStorage.setItem('veziron-glass','45')}else{const wall=localStorage.getItem('veziron-wall');if(['default','night','warm','live-gold','live-aurora'].includes(wall))state.wall=wall;const g=Number(localStorage.getItem('veziron-glass'));if(g>=45&&g<=95)state.glass=g}state.layout=localStorage.getItem('veziron-layout')==='list'?'list':'grid'}catch{}}
function persist(k,v){try{localStorage.setItem('veziron-'+k,v)}catch{}}
function applyTheme(){document.body.dataset.theme=state.theme;document.body.dataset.wallpaper=state.wall;document.documentElement.style.setProperty('--glass-alpha',String(state.glass/100))}
function setTheme(v){state.theme=v;persist('theme',v);applyTheme();if(state.menu==='settings')showSettings()}
let userWallpaperURL=null;
function clearCustomWallpaper(){const vid=$('#user-wallpaper'),img=$('#user-image-wallpaper');vid.pause();vid.hidden=true;vid.removeAttribute('src');vid.load();img.hidden=true;img.style.backgroundImage='';if(userWallpaperURL){URL.revokeObjectURL(userWallpaperURL);userWallpaperURL=null}}
function setWallpaper(v){clearCustomWallpaper();state.wall=v;persist('wall',v);applyTheme();if(state.menu==='settings')showSettings()}
function setGlass(v){state.glass=clamp(Number(v),45,95);persist('glass',state.glass);applyTheme()}
function setOwnWallpaper(file){if(!file)return;if(!file.type.startsWith('image/')){toast('Выберите изображение или анимированный GIF.');return}clearCustomWallpaper();userWallpaperURL=URL.createObjectURL(file);state.wall='custom';const img=$('#user-image-wallpaper');img.style.backgroundImage='url("'+userWallpaperURL+'")';img.hidden=false;applyTheme();toast('Ваши обои установлены до перезагрузки страницы.');if(state.menu==='settings')showSettings()}
document.addEventListener('visibilitychange',()=>document.body.classList.toggle('wall-paused',document.hidden));
// Browsers require an explicit gesture for fullscreen. Occupy the viewport immediately,
 // then request real fullscreen on the first compatible trusted click, just once per visit.
let initialFullscreenPending=true;
const fullscreenActive=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
function canFullscreen(){return Boolean(document.fullscreenEnabled&&document.documentElement.requestFullscreen||document.webkitFullscreenEnabled&&document.documentElement.webkitRequestFullscreen)}
async function enterFullscreen(){if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){await document.documentElement.requestFullscreen();return}if(document.webkitFullscreenEnabled&&document.documentElement.webkitRequestFullscreen){await document.documentElement.webkitRequestFullscreen();return}}
async function fullscreen(){initialFullscreenPending=false;try{if(fullscreenActive()){if(document.exitFullscreen)await document.exitFullscreen();else if(document.webkitExitFullscreen)await document.webkitExitFullscreen()}else if(canFullscreen()){await enterFullscreen()}else toast('Полноэкранный режим недоступен в этом браузере')}catch{toast('Браузер не разрешил полноэкранный режим')}}
document.addEventListener('click',e=>{
 if(!initialFullscreenPending||!e.isTrusted||e.button!==0)return;
 const target=e.target;
 if(!(target instanceof Element))return;
 if(target.closest('[data-action="fullscreen"],[data-command="fullscreen"]')){initialFullscreenPending=false;return}
 if(target.closest('a[href],input,textarea,select,[data-command="live"]'))return;
 initialFullscreenPending=false;
 if(!fullscreenActive()&&canFullscreen())enterFullscreen().catch(()=>{});
},{capture:true});

function clock(){let d=new Date(),date=new Intl.DateTimeFormat('ru-RU',{weekday:'short',day:'numeric',month:'short'}).format(d),time=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',hour12:false}).format(d);$('#clock').textContent=date.charAt(0).toUpperCase()+date.slice(1)+' '+time;const mon=new Intl.DateTimeFormat('ru-RU',{month:'long'}).format(d);$('#desk-month').textContent=mon;$('#desk-date').textContent=String(d.getDate());$('#desk-weekday').textContent=new Intl.DateTimeFormat('ru-RU',{weekday:'long'}).format(d);$('#dock-month').textContent=mon.slice(0,3).toUpperCase();$('#dock-date').textContent=String(d.getDate());renderMiniCalendar(d)}
function renderMiniCalendar(d){const el=$('#mini-calendar');if(!el)return;const key=d.toDateString();if(el.dataset.date===key)return;el.dataset.date=key;el.replaceChildren();['П','В','С','Ч','П','С','В'].forEach(v=>{const x=document.createElement('span');x.className='m-week';x.textContent=v;el.append(x)});const y=d.getFullYear(),m=d.getMonth(),offset=(new Date(y,m,1).getDay()+6)%7;for(let i=0;i<42;i++){const date=new Date(y,m,i-offset+1),x=document.createElement('span');x.textContent=String(date.getDate());if(date.getMonth()!==m)x.classList.add('m-other');if(date.toDateString()===key)x.classList.add('m-today');el.append(x)}}
function updateOnline(){const n=$('#network-indicator');n.classList.toggle('offline',!navigator.onLine);n.setAttribute('aria-label',navigator.onLine?'Браузер подключён к сети':'Браузер не в сети')}
window.addEventListener('online',updateOnline);window.addEventListener('offline',updateOnline);updateOnline();
clock();setInterval(clock,20000);getPrefs();applyTheme();
const toast=(message)=>{const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2300)};
function refreshDock(){
 const viewer=state.windows.get('viewer'),dock=$('#dock'),existing=$('#preview-dock');
 if(viewer&&!existing){const b=document.createElement('button');b.id='preview-dock';b.className='dock-item';b.dataset.open='viewer';b.setAttribute('aria-label','Просмотр кейса');b.innerHTML='<span class="dock-art preview-icon"><svg viewBox="0 0 64 64"><rect x="9" y="13" width="43" height="41" rx="5" fill="#f8fbff"/><rect x="13" y="17" width="35" height="32" rx="2.5" fill="#8cb6d8"/><circle cx="38" cy="25" r="5" fill="#fff0b4"/><path d="m13 43 12-14 10 11 5-7 8 12v4H13z" fill="#37698b"/><circle cx="46" cy="43" r="9.5" fill="#dce9f3" fill-opacity=".85" stroke="#435a72" stroke-width="3"/><path d="m53 51 7 7" stroke="#435a72" stroke-width="5" stroke-linecap="round"/></svg></span><span class="dock-tip">Просмотр</span><i></i>';dock.insertBefore(b,$('.dock-divider',dock));}
 if(!viewer&&existing)existing.remove();
 for(const id of ['calculator','photos','cyberpunk','minecraft']){const w=state.windows.get(id),b=$('#dock-dynamic-'+id);if(w&&!b){const btn=document.createElement('button');btn.id='dock-dynamic-'+id;btn.className='dock-item dynamic-dock';btn.dataset.open=id;btn.setAttribute('aria-label',APPS[id]);btn.innerHTML=appArt(id)+'<span class="dock-tip">'+APPS[id]+'</span><i></i>';dock.insertBefore(btn,$('.dock-divider',dock));}else if(!w&&b)b.remove()}

 for(const b of $$('[data-open]', $('#dock'))){let id=b.dataset.open;let w=state.windows.get(id);if(id==='finder'&&state.windows.has('viewer'))w=w||state.windows.get('viewer');b.classList.toggle('is-open',id==='finder'||!!w&&!w.closed)}
 $('#active-app').textContent=APPS[state.active]||'Finder';document.body.dataset.hasWindows=String([...state.windows.values()].some(w=>!w.closed&&!w.minimized));
}
function focusWindow(id){const w=state.windows.get(id);if(!w||w.closed||w.minimized)return;if(state.active===id){if(id==='viewer')observeViewer(w);return}if(state.active==='viewer'&&id!=='viewer')stopViewer(state.windows.get('viewer'));state.active=id;w.el.style.zIndex=++state.z;for(const [key,x] of state.windows)x.el.classList.toggle('inactive',key!==id);refreshDock();if(id==='viewer')observeViewer(w)}
function focusNext(){const open=[...state.windows.values()].filter(x=>!x.closed&&!x.minimized).sort((a,b)=>Number(b.el.style.zIndex)-Number(a.el.style.zIndex));state.active=null;if(open[0])focusWindow(open[0].id);else refreshDock()}
function defaultBounds(id){
 const {w,h}=area(),m=margin(),bottom=dockSpace(),availH=h-bottom-m,availW=w-2*m;
 if(compact()){
  const bw=Math.min(availW,Math.max(minSize().w,Math.round(availW*.94)));
  const bh=Math.min(availH,Math.max(minSize().h,Math.round(availH*(id==='viewer'?.83:.75))));
  return {x:Math.round((w-bw)/2),y:Math.max(m,Math.round((h-bottom-bh)/2)),w:bw,h:bh}
 }
 const specs={finder:[1030,760],viewer:[920,760],services:[680,625],about:[610,610],contact:[610,610],apps:[630,535],music:[760,600],calendar:[492,495],calculator:[350,505],notes:[545,540],photos:[750,650],cyberpunk:[570,410],minecraft:[570,410]};
 const [sw,sh]=specs[id]||[610,610];
 const bw=Math.min(sw, id==='finder'?(touch()?w*.90:Math.max(670,w*.64)):availW,availW);
 const bh=Math.min(sh,id==='finder'&&touch()?availH*.88:availH,availH);
 const offset=id==='finder'&&!touch()?Math.min(100,w*.083):Math.min(24,(state.windows.size-1)*9);
 return {x:clamp(Math.round((w-bw)/2+offset),m,w-bw-m),y:clamp(Math.round((h-bottom-bh)/2)+8,m,h-bottom-bh),w:bw,h:Math.max(minSize().h,bh)}
}
function normalizeBounds(b){
 const {w,h}=area(),m=margin(),bottom=dockSpace(),min=minSize();
 let bw=clamp(b.w,min.w,w-2*m),bh=clamp(b.h,min.h,h-bottom-m);
 return {x:clamp(b.x,m,w-bw-m),y:clamp(b.y,m,h-bh-bottom),w:bw,h:bh}
}
function applyBounds(win,bounds){win.bounds=normalizeBounds(bounds);let b=win.bounds;Object.assign(win.el.style,{left:b.x+'px',top:b.y+'px',width:b.w+'px',height:b.h+'px'})}
function boundsFor(kind){const {w,h}=area(),m=margin(),hh=h-dockSpace()-m;let half=(w-3*m)/2;
 if(kind==='left'&&!compact())return normalizeBounds({x:m,y:m,w:half,h:hh});
 if(kind==='right'&&!compact())return normalizeBounds({x:w-m-half,y:m,w:half,h:hh});
 return normalizeBounds({x:m,y:m,w:w-2*m,h:hh});
}
function tileWindow(win,kind){
 if(!win)return;if(!win.maximized&&!win.tile)win.restore={...win.bounds};win.maximized=kind==='full';win.tile=kind==='full'?null:kind;win.el.classList.toggle('maximized',win.maximized);applyBounds(win,boundsFor(kind));
}
function maximize(win){
 if(!win)return;
 if(win.maximized||win.tile){win.maximized=false;win.tile=null;win.el.classList.remove('maximized');applyBounds(win,win.restore||defaultBounds(win.id))}
 else tileWindow(win,'full');
}
function frameMotion(fig,play){const media=$('[data-case-media]',fig),btn=$('.play',fig);if(!media)return;const next=play?'1':'0';if(media.dataset.play===next)return;media.dataset.play=next;
 if(media.tagName==='VIDEO'){if(play){if(!media.src){media.src=media.dataset.video;media.load()}media.play().catch(()=>{media.dataset.play='0';if(btn){btn.textContent='Включить анимацию';btn.setAttribute('aria-pressed','false')}})}else{media.pause()}}
 else media.src=play?media.dataset.animation:media.dataset.still;
 if(btn){btn.textContent=play?'Приостановить':'Включить анимацию';btn.setAttribute('aria-pressed',String(play))}
}
function stopViewer(win){if(!win||win.id!=='viewer')return;win.motionObserver?.disconnect();win.motionObserver=null;for(const fig of $$('[data-case-motion]',win.el))frameMotion(fig,false)}
function observeViewer(win){if(!win||win.id!=='viewer'||win.minimized||state.active!=='viewer'||document.hidden)return;if(win.motionObserver)return;
 const figs=$$('[data-case-motion]',win.el);
 if(!figs.length||reduce()||!('IntersectionObserver'in window))return;
 win.motionObserver=new IntersectionObserver(entries=>{for(const {target:fig,isIntersecting,intersectionRatio} of entries){if(state.active!=='viewer'||win.minimized||document.hidden){frameMotion(fig,false);continue}if(isIntersecting&&intersectionRatio>.12){if(fig.dataset.manual!=='paused')frameMotion(fig,true)}else{frameMotion(fig,false);if(fig.dataset.manual==='paused')delete fig.dataset.manual}}},{root:win.body,threshold:[0,.12,.35]});figs.forEach(f=>win.motionObserver.observe(f));
}
document.addEventListener('visibilitychange',()=>{const w=state.windows.get('viewer');if(document.hidden)stopViewer(w);else observeViewer(w)});

function closeWindow(id){const w=state.windows.get(id);if(!w)return;w.finishDrag?.(false);if(id==='music')musicAudio.pause();if(w.gameTimer)clearTimeout(w.gameTimer);stopViewer(w);w.closed=true;w.el.remove();state.windows.delete(id);if(id==='viewer')state.selected=null;focusNext();refreshDock()}
function animateFrom(win,origin){
 if(!origin||reduce()||touch())return;
 const r=win.el.getBoundingClientRect();if(!r.width||!r.height)return;
 const x=origin.x+origin.width/2-(r.x+r.width/2),y=origin.y+origin.height/2-(r.y+r.height/2);
 win.el.animate([{opacity:.3,transform:'translate('+x+'px,'+y+'px) scale('+Math.max(.12,origin.width/r.width*.85)+')'},{opacity:1,transform:'none'}],{duration:315,easing:'cubic-bezier(.16,1,.3,1)'});
}
function minimizeWindow(id){const w=state.windows.get(id);if(!w||w.minimized)return;w.finishDrag?.(false);stopViewer(w);w.minimized=true;
 const r=w.el.getBoundingClientRect(),target=$('#dock [data-open="'+id+'"]');let duration=reduce()?0:220;
 if(target&&!reduce()){const t=target.getBoundingClientRect(),dx=t.x+t.width/2-(r.x+r.width/2),dy=t.y+t.height/2-(r.y+r.height/2);w.motion=w.el.animate([{opacity:1,transform:'none'},{opacity:.15,transform:'translate('+dx+'px,'+dy+'px) scale(.08)'}],{duration,easing:'cubic-bezier(.4,0,.8,.4)'});}else w.el.classList.add('minimizing');
 setTimeout(()=>{if(w.minimized){w.el.hidden=true;w.el.classList.remove('minimizing')}},duration);focusNext();refreshDock()}
function restoreWindow(w){w.minimized=false;w.motion?.cancel();w.el.hidden=false;w.el.classList.remove('minimizing');w.el.animate?.([{opacity:.1,transform:'translateY(17px) scale(.98)'},{opacity:1,transform:'none'}],{duration:reduce()?0:200,easing:'ease-out'});focusWindow(w.id)}
let activeDrag=null;
function dragStart(ev,win,dir=''){
 if(ev.isPrimary===false||(ev.pointerType!=='touch'&&ev.button!==0))return;
 if(win.maximized&&dir)return;
 if(!dir&&ev.target.closest('button,a,input,select,textarea,label,[role=button]'))return;
 if(activeDrag)activeDrag(false);
 ev.preventDefault();focusWindow(win.id);
 // The entry animation must never own transform once a pointer grabs the window.
 win.el.getAnimations?.().forEach(animation=>animation.cancel());
 win.el.style.animation='none';
 win.el.classList.add('is-dragging');
 document.body.classList.add('motion-active');
 const pointer=ev.pointerId,target=ev.currentTarget,preview=$('#snap-preview'),deskTop=desk.getBoundingClientRect().top;
 const coarse=ev.pointerType==='touch'||ev.pointerType==='pen'||compact();
 let b={...win.bounds},startX=ev.clientX,startY=ev.clientY,restoreOnMove=!dir&&(win.maximized||win.tile);
 let pending={...b},snap=null,raf=0,moved=false,finished=false;
 try{target.setPointerCapture(pointer)}catch{}
 function paint(){
  raf=0;if(finished)return;
  if(dir)applyBounds(win,pending);
  else win.el.style.transform='translate3d('+(pending.x-b.x)+'px,'+(pending.y-b.y)+'px,0)';
  if(snap){
   const a=boundsFor(snap);
   Object.assign(preview.style,{left:a.x+'px',top:a.y+'px',width:a.w+'px',height:a.h+'px'});
   preview.hidden=false;
  }else preview.hidden=true;
 }
 function move(e){
  if(finished||e.pointerId!==pointer)return;
  let dx=e.clientX-startX,dy=e.clientY-startY;
  if(!moved&&Math.abs(dx)+Math.abs(dy)<2)return;
  moved=true;
  if(restoreOnMove){
   const restore=win.restore||defaultBounds(win.id),ratio=clamp((startX-b.x)/b.w,.15,.85);
   win.maximized=false;win.tile=null;win.el.classList.remove('maximized');
   applyBounds(win,{...restore,x:e.clientX-ratio*restore.w,y:e.clientY-deskTop-24});
   b={...win.bounds};pending={...b};startX=e.clientX;startY=e.clientY;dx=0;dy=0;restoreOnMove=false;
  }
  const {w,h}=area(),m=margin(),mn=minSize(),bottom=dockSpace();
  if(dir){
   let x=b.x,y=b.y,ww=b.w,hh=b.h;
   if(dir.includes('e'))ww=clamp(b.w+dx,mn.w,w-b.x-m);
   if(dir.includes('s'))hh=clamp(b.h+dy,mn.h,h-bottom-b.y);
   if(dir.includes('w')){x=clamp(b.x+dx,m,b.x+b.w-mn.w);ww=b.w+(b.x-x)}
   if(dir.includes('n')){y=clamp(b.y+dy,m,b.y+b.h-mn.h);hh=b.h+(b.y-y)}
   pending=normalizeBounds({x,y,w:ww,h:hh});
  }else{
   pending=normalizeBounds({...b,x:b.x+dx,y:b.y+dy});
   snap=!coarse&&(Math.abs(dx)+Math.abs(dy)>30)?(e.clientY<deskTop+15?'full':(e.clientX<16?'left':(e.clientX>w-16?'right':null))):null;
  }
  if(!raf)raf=requestAnimationFrame(paint);
 }
 function finish(allowSnap){
  if(finished)return;finished=true;
  if(raf){cancelAnimationFrame(raf);raf=0}
  target.removeEventListener('pointermove',move);
  target.removeEventListener('pointerup',up);
  target.removeEventListener('pointercancel',cancel);
  target.removeEventListener('lostpointercapture',cancel);
  // Commit exactly the same visual coordinates before dropping the GPU transform.
  if(moved)applyBounds(win,pending);
  win.el.style.transform='';win.el.classList.remove('is-dragging');
  preview.hidden=true;document.body.classList.remove('motion-active');
  if(allowSnap&&snap&&!dir&&moved)tileWindow(win,snap);
  if(activeDrag===finish)activeDrag=null;
  win.finishDrag=null;
  try{if(target.hasPointerCapture(pointer))target.releasePointerCapture(pointer)}catch{}
 }
 function up(e){if(e.pointerId===pointer)finish(true)}
 function cancel(e){if(e.pointerId===pointer)finish(false)}
 activeDrag=finish;win.finishDrag=finish;
 target.addEventListener('pointermove',move);
 target.addEventListener('pointerup',up);
 target.addEventListener('pointercancel',cancel);
 target.addEventListener('lostpointercapture',cancel);
}
function createWindow(id){
 const el=document.createElement('section');el.className='app-window';el.dataset.app=id;el.setAttribute('aria-label',APPS[id]);
 el.innerHTML='<div class="titlebar"><div class="traffic"><button aria-label="Закрыть окно" data-win-action="close" data-symbol="×"></button><button aria-label="Свернуть окно" data-win-action="min" data-symbol="−"></button><button aria-label="Развернуть окно" data-win-action="max" data-symbol="⌃"></button></div><div class="window-title">'+escapeHTML(APPS[id])+'</div><div class="title-tools"></div></div><div class="window-content"></div>'+['n','s','e','w','ne','nw','se','sw'].map(d=>'<div class="resize-edge" data-dir="'+d+'" aria-hidden="true"></div>').join('');
 const w={id,el,body:$('.window-content',el),title:$('.window-title',el),tools:$('.title-tools',el),closed:false,minimized:false,maximized:false};
 windowRoot.append(el);state.windows.set(id,w);applyBounds(w,defaultBounds(id));el.addEventListener('pointerdown',e=>{if(!e.target.closest('.traffic'))focusWindow(id)});$('.titlebar',el).addEventListener('pointerdown',e=>dragStart(e,w));$('.titlebar',el).addEventListener('dblclick',e=>{if(!e.target.closest('button,a,input,select,textarea,label'))maximize(w)});$$('.resize-edge',el).forEach(edge=>edge.addEventListener('pointerdown',e=>{e.stopPropagation();dragStart(e,w,edge.dataset.dir)}));$$('[data-win-action]',el).forEach(b=>b.onclick=()=>{const a=b.dataset.winAction;if(a==='close')closeWindow(id);if(a==='min')minimizeWindow(id);if(a==='max')maximize(w)});
 return w
}
function openApp(id,options={}){
 closePopover();
 if(id==='viewer'&&!options.project&&!state.selected)return;
 let w=state.windows.get(id);if(!w){w=createWindow(id);if(id==='finder')renderFinder(w);else if(id==='about')renderAbout(w);else if(id==='services')renderServices(w);else if(id==='contact')renderContact(w,options.service);else if(id==='viewer')renderViewer(w,options.project||state.selected);else if(id==='apps')renderApps(w);else if(id==='music')renderMusic(w);else if(id==='notes')renderNotes(w);else if(id==='calculator')renderCalc(w);else if(id==='calendar')renderCalendar(w);else if(id==='photos')renderPhotos(w);else if(GAMES[id])renderGame(w,id)}
 else{if(w.minimized)restoreWindow(w);if(id==='contact'&&options.service)renderContact(w,options.service);if(id==='viewer'&&options.project&&options.project.id!==state.selected?.id)renderViewer(w,options.project)}
 focusWindow(id);if(launchRect){animateFrom(w,launchRect);launchRect=null}return w
}
function filtered(){
 let s=state.search.trim().toLowerCase();
 return state.projects.filter(p=>(state.filter==='all'||(state.filter==='featured'?['sher','bentolab','tynch'].includes(p.id):p.tags.includes(state.filter)))&&(!s||(p.name+' '+p.category+' '+p.description).toLowerCase().includes(s)))
}
function sideFilter([id,ic]){let count=id==='all'?state.projects.length:id==='featured'?state.projects.filter(p=>['sher','bentolab','tynch'].includes(p.id)).length:state.projects.filter(p=>p.tags.includes(id)).length;return '<button class="side-btn" data-filter="'+id+'">'+icon(ic)+'<span>'+LABELS[id]+'</span><span class="side-count">'+count+'</span></button>'}
function finderControls(kind){return '<button class="icon-button finder-back" aria-label="Вернуться ко всем проектам">'+icon('chevron')+'</button><div class="crumb">'+icon('folder')+'<span>Проекты</span></div><div class="view-switch" role="group" aria-label="Вид проектов"><button data-layout="grid" aria-label="Плитки">'+icon('grid')+'</button><button data-layout="list" aria-label="Список">'+icon('list')+'</button></div><label class="search-box">'+icon('search')+'<input id="finder-search-'+kind+'" class="finder-search" placeholder="Поиск" aria-label="Поиск проектов" type="search" autocomplete="off"></label>'}
function renderFinder(w){
 w.tools.innerHTML='<div class="finder-toolbar">'+finderControls('title')+'</div>';
 w.body.innerHTML='<div class="finder-layout"><aside class="sidebar"><div><h3>Избранное</h3>'+FILTERS.slice(0,2).map(sideFilter).join('')+'</div><div><h3>Категории</h3>'+FILTERS.slice(2).map(sideFilter).join('')+'</div><div class="side-footer"><h3>VEZIRON</h3><button class="side-btn" data-open="about">'+icon('person')+'<span>О дизайнере</span></button><button class="side-btn" data-open="services">'+icon('tools')+'<span>Услуги</span></button><button class="side-btn" data-open="contact">'+icon('msg')+'<span>Связаться</span></button></div></aside><div class="finder-panel"><div class="finder-tools">'+finderControls('body')+'</div><div class="mobile-filters">'+FILTERS.map(([id])=>'<button data-filter="'+id+'">'+LABELS[id]+'</button>').join('')+'</div><div class="file-area"><div class="file-area-heading"><div><h2>Проекты</h2><p>Айдентика, веб-дизайн и графика</p></div></div><div class="project-grid"></div><div class="empty" hidden>По запросу ничего не найдено.</div></div><div class="statusbar"></div></div></div>';
 const inputs=$$('.finder-search',w.el);inputs.forEach(input=>{input.value=state.search;input.oninput=()=>{state.search=input.value;inputs.forEach(other=>{if(other!==input)other.value=state.search});updateFinder(w)}});
 $$('.finder-back',w.el).forEach(b=>b.onclick=()=>{state.filter='all';state.search='';inputs.forEach(i=>i.value='');updateFinder(w,true)});
 $$('[data-filter]',w.el).forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;updateFinder(w,true)});$$('[data-layout]',w.el).forEach(b=>b.onclick=()=>{state.layout=b.dataset.layout;persist('layout',state.layout);updateFinder(w)});updateFinder(w)
}
function setFilter(filter){state.filter=filter;const w=openApp('finder');updateFinder(w,true)}
function updateFinder(w,reset=false){
 if(!w)return;const list=filtered(),area=$('.file-area',w.el),grid=$('.project-grid',w.el);if(!grid)return;
 area.dataset.layout=state.layout;$$('[data-filter]',w.el).forEach(b=>{b.classList.toggle('active',b.dataset.filter===state.filter);b.setAttribute('aria-pressed',String(b.dataset.filter===state.filter))});$$('[data-layout]',w.el).forEach(b=>{b.classList.toggle('active',b.dataset.layout===state.layout);b.setAttribute('aria-pressed',String(b.dataset.layout===state.layout))});
 $$('.crumb span',w.el).forEach(x=>x.textContent=state.filter==='all'?'Проекты':LABELS[state.filter]);$$('.finder-back',w.el).forEach(b=>b.disabled=state.filter==='all'&&!state.search);$('.file-area-heading h2',w.el).textContent=state.filter==='all'?'Проекты':LABELS[state.filter];
 grid.replaceChildren();for(let i=0;i<list.length;i++){const p=list[i],b=document.createElement('button');b.className='project-card';b.type='button';b.setAttribute('aria-label','Открыть кейс '+p.name);b.innerHTML='<span class="thumb"><img src="'+escapeHTML(p.thumb)+'" alt="'+escapeHTML(p.name)+'" '+(i>=6?'loading="lazy"':'')+' decoding="async"></span><span class="name">'+escapeHTML(p.name)+'</span><span class="category">'+escapeHTML(p.category)+'</span>';b.onclick=()=>{launchRect=b.getBoundingClientRect();openApp('viewer',{project:p})};grid.append(b)}
 $('.empty',w.el).hidden=list.length!==0;$('.statusbar',w.el).textContent=list.length+' '+(list.length===1?'проект':list.length>1&&list.length<5?'проекта':'проектов')+'  ·  '+(state.layout==='grid'?'Плитки':'Список');if(reset)area.scrollTop=0
}
function renderViewer(w,p){
 if(!p)return;stopViewer(w);state.selected=p;w.title.textContent=p.name+' — Просмотр';
 w.tools.innerHTML='<button class="icon-button" aria-label="Вернуться к проектам" data-open="finder">'+icon('folder')+'</button><a class="icon-button" aria-label="Открыть оригинальный кейс" href="'+escapeHTML(p.url)+'" target="_blank" rel="noopener">'+icon('external')+'</a>';
 w.body.replaceChildren();const v=document.createElement('div');v.className='viewer';
 v.innerHTML='<section class="viewer-intro"><div class="eyebrow">'+escapeHTML(p.category)+'</div><h2>'+escapeHTML(p.name)+'</h2><p>'+escapeHTML(p.description||'Проект из портфолио VEZIRON.')+'</p><div class="viewer-actions"><button class="primary discuss">'+icon('msg')+'Обсудить похожий проект</button><a class="secondary" href="'+escapeHTML(p.url)+'" target="_blank" rel="noopener">Оригинал кейса '+icon('external')+'</a></div></section><div class="case-frames"></div><footer class="viewer-footer"><button class="secondary" data-open="finder">'+icon('folder')+'Все проекты</button><button class="secondary next-project">Следующий проект</button></footer>';
 w.body.append(v);const frames=$('.case-frames',v);
 if(p.id==='vesta'||p.id==='visson'||p.id==='bv'||p.id==='ob'||p.id==='sub312'||p.id==='mz'){
  const merch=p.id==='bv';
  const page=document.createElement('iframe');
  page.title=p.id==='vesta'?'VESTA — мебельное бюро':p.id==='mz'?'SYNERGY — кабинет психолога':p.id==='sub312'?'SUB312 — айдентика и упаковка':p.id==='ob'?'OBMEN KG — фирменный стиль':merch?'BIVOL — графика для мерча':'VISSON — айдентика уличной одежды';
  page.style.cssText='display:block;width:100%;border:0;height:80vh';
  page.onload=()=>{
   const doc=page.contentDocument;
   if(!doc||!doc.querySelector('.stage'))return;
   const sync=()=>{page.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+'px'};
   new ResizeObserver(sync).observe(doc.body);
   sync();
   doc.querySelector('.end a').onclick=e=>{e.preventDefault();openApp('contact',{service:merch?'Графический дизайн':'Айдентика'})};
  };
  page.src=p.id==='vesta'?'vesta.html?v=39':p.id==='mz'?'mz.html?v=33':p.id==='sub312'?'sub312.html?v=31':p.id==='ob'?'ob.html?v=30':merch?'bv.html?v=29':'visson.html?v=36';
  $('.viewer-intro',v).hidden=true;
  $('.viewer-intro',v).style.display='none';
  frames.append(page);
 }else (p.frames.length?p.frames:[{src:p.thumb,alt:p.name}]).forEach((f,i)=>{
  const fig=document.createElement('figure');fig.className='frame';
  let media;
  if(f.video){media=document.createElement('video');media.preload='none';media.poster=f.src;media.muted=true;media.playsInline=true;media.loop=true;media.setAttribute('aria-label',f.alt||p.name);media.dataset.video=f.video;media.dataset.caseMedia='';media.dataset.play='0';if(f.width&&f.height){media.width=f.width;media.height=f.height;media.style.aspectRatio=f.width+'/'+f.height}}
  else{media=document.createElement('img');media.alt=f.alt||p.name;media.decoding='async';if(i>0)media.loading='lazy';if(f.width&&f.height){media.width=f.width;media.height=f.height}media.src=f.src;media.onerror=()=>{if(media.dataset.failed)return;media.dataset.failed='1';media.alt='Кадр недоступен — откройте оригинал кейса';media.style.minHeight='80px'};if(f.anim){media.dataset.animation=f.anim;media.dataset.still=f.src;media.dataset.caseMedia='';media.dataset.play='0'}}
  fig.append(media);
  if(f.anim||f.video){fig.dataset.caseMotion='';const b=document.createElement('button');b.className='play';b.textContent='Включить анимацию';b.setAttribute('aria-pressed','false');b.onclick=()=>{const play=media.dataset.play!=='1';fig.dataset.manual=play?'played':'paused';frameMotion(fig,play)};fig.append(b)}
  else if(f.originalMotion){const a=document.createElement('a');a.className='play';a.href=p.url;a.target='_blank';a.rel='noopener';a.textContent='Анимация в оригинале кейса';fig.append(a)}
  frames.append(fig)
 });
 $('.discuss',v).onclick=()=>openApp('contact',{service:p.tags.includes('web')?'Сайт':p.tags.includes('brand')?'Айдентика':'Графический дизайн'});
 $('.next-project',v).onclick=()=>{const next=state.projects[(state.projects.findIndex(x=>x.id===p.id)+1)%state.projects.length];if(next)renderViewer(w,next)};
 w.body.scrollTop=0;observeViewer(w);
}
function renderAbout(w){
 w.body.innerHTML='<article class="app-pad"><div class="about-hero"><div class="avatar-mark"><img class="original-mark" src="os/veziron-mark.png" alt="Логотип VEZIRON"></div><div><h2>Данил Покида</h2><p>Графический и веб-дизайнер<br>VEZIRON · Бишкек</p></div></div><p>Разрабатываю визуальные системы: от фирменного стиля и упаковки до сайтов, рекламной графики и мерча.</p><p>В работе продумываю не только внешний вид, но и то, как дизайн будет жить на реальных носителях: в цифровой среде, на полках, в печати и коммуникациях бренда.</p><div class="section-label">Направления</div><div class="app-list"><div class="app-list-row"><div class="tile">'+icon('pen')+'</div><div class="row-body"><h3>Фирменный стиль</h3><p>Логотип, визуальная система и носители.</p></div></div><div class="app-list-row"><div class="tile">'+icon('globe')+'</div><div class="row-body"><h3>Веб-дизайн</h3><p>Интерактивные сайты и цифровые продукты.</p></div><button class="secondary" data-action="browse-web">Смотреть</button></div><div class="app-list-row"><div class="tile">'+icon('shirt')+'</div><div class="row-body"><h3>Графика и мерч</h3><p>Упаковка, принты и рекламные материалы.</p></div></div></div><div class="buttons-row"><button class="primary" data-open="contact">'+icon('msg')+'Связаться</button><a class="secondary" href="https://www.behance.net/designer_danil" target="_blank" rel="noopener">Behance '+icon('external')+'</a></div></article>';
}
function renderServices(w){
 const services=[['Айдентика','Логотип, фирменный стиль, визуальная система, гайдлайн и носители.','pen'],['Сайт','Структура сайта, UX/UI, дизайн для компьютеров и телефонов, интерактив.','globe'],['Упаковка','Упаковка, этикетки, каталоги и полиграфия.','print'],['Графический дизайн','Принты, мерч, баннеры и рекламные материалы.','shirt']];
 w.body.innerHTML='<article class="app-pad"><h2>Чем могу помочь</h2><p>Давайте обсудим вашу задачу: от отдельного макета до комплексной визуальной системы.</p><div class="app-list">'+services.map(([n,d,ic])=>'<div class="app-list-row"><div class="tile">'+icon(ic)+'</div><div class="row-body"><h3>'+n+'</h3><p>'+d+'</p></div><button class="secondary" data-service="'+n+'">Обсудить</button></div>').join('')+'</div><div class="section-label">Как проходит работа</div><p>Сначала согласуем задачу, сроки и объём. Затем разработаем визуальное направление, согласуем дизайн и подготовим итоговые материалы.</p><button class="primary" data-open="contact">'+icon('msg')+'Написать Данилу</button></article>';
 $$('[data-service]',w.el).forEach(b=>b.onclick=()=>openApp('contact',{service:b.dataset.service}))
}
function renderContact(w,service='Айдентика'){
 w.body.innerHTML='<article class="app-pad"><h2>Давайте обсудим проект</h2><p>Расскажите, что нужно сделать. Обсудим задачу, сроки и стоимость.</p><div class="contact-links"><a class="contact-link" href="https://wa.me/message/PZAAQFRA4DV6F1" target="_blank" rel="noopener">'+icon('msg')+'WhatsApp <span class="detail">Написать</span></a><a class="contact-link" href="https://t.me/REV_LOS" target="_blank" rel="noopener">'+icon('msg')+'Telegram <span class="detail">@REV_LOS</span></a><a class="contact-link" href="mailto:revlos.dx@gmail.com">'+icon('mail')+'Email <span class="detail">revlos.dx@gmail.com</span></a></div><div class="section-label">Короткий бриф</div><label for="service-select" class="form-label">Что нужно сделать?</label><select id="service-select"><option>Айдентика</option><option>Сайт</option><option>Упаковка</option><option>Графический дизайн</option><option>Другая задача</option></select><label class="form-label" for="contact-message">Расскажите о проекте</label><textarea id="contact-message" placeholder="Ваша задача, сроки, пожелания…"></textarea><div class="form-buttons"><button class="primary send-wa">Открыть WhatsApp '+icon('msg')+'</button><button class="secondary copy-text">'+icon('copy')+'Скопировать</button></div></article>';
 const select=$('#service-select',w.el),msg=$('#contact-message',w.el);select.value=service;const text=()=>('Здравствуйте, Данил! Хочу обсудить проект: '+select.value+'.\n\n'+(msg.value.trim()||'Моя задача: '));
 $('.send-wa',w.el).onclick=()=>window.open('https://wa.me/996703996806?text='+encodeURIComponent(text()),'_blank','noopener');
 $('.copy-text',w.el).onclick=async()=>{try{await navigator.clipboard.writeText(text());toast('Сообщение скопировано')}catch{toast('Скопируйте текст вручную');msg.focus();msg.select()}}
}
const GAMES={cyberpunk:{title:'Cyberpunk 2077',kicker:'NIGHT CITY / ЗАПУСК',label:'Инициализация системы…'},minecraft:{title:'Minecraft',kicker:'MINECRAFT / ЗАПУСК',label:'Подготовка мира…'}};
function gameArt(id){return '<span class="game-art"><img src="os/games/'+id+'.svg" alt=""></span>'}
function renderGame(w,id){
 const game=GAMES[id];
 w.body.innerHTML='<div class="game-loading '+id+'" data-game-state="loading"><div class="game-grid"></div><div class="game-splash"><div class="game-kicker">'+game.kicker+'</div>'+gameArt(id)+'<h2>'+game.title+'</h2><div class="game-progress-label"><span class="game-status">'+game.label+'</span><span class="game-percent">0%</span></div><div class="game-progress" role="progressbar" aria-label="Загрузка" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div></div><div class="game-error" hidden role="alertdialog" aria-label="Ошибка запуска"><div class="game-error-icon" aria-hidden="true">!</div><h3>Не удалось запустить игру</h3><p>Сначала дела, потом игры.</p><p class="game-error-code">Код ошибки: 010 · Рабочий режим</p><div class="game-error-buttons"><button class="secondary game-dismiss">OK</button><button class="primary game-work">К проектам</button></div></div></div>';
 const root=$('.game-loading',w.el),bar=$('.game-progress',root),percent=$('.game-percent',root),error=$('.game-error',root);
 $('.game-dismiss',root).onclick=()=>closeWindow(id);
 $('.game-work',root).onclick=()=>{closeWindow(id);setFilter('all')};
 let n=0;
 function tick(){
  if(w.closed)return;
  n=Math.min(n+2,10);
  bar.setAttribute('aria-valuenow',String(n));bar.firstElementChild.style.width=n+'%';percent.textContent=n+'%';
  if(n===10){w.gameTimer=setTimeout(()=>{if(w.closed)return;root.dataset.gameState='error';$('.game-status',root).textContent='Запуск прерван';error.hidden=false;if(!w.minimized&&state.active===id)$('.game-dismiss',error).focus({preventScroll:true})},320);return}
  w.gameTimer=setTimeout(tick,230)
 }
 w.gameTimer=setTimeout(tick,280)
}
function appArt(id){
 if(GAMES[id])return '<span class="dock-art game-dock">'+gameArt(id)+'</span>';
 const map={finder:['finder-icon','folder'],about:['about-icon','person'],services:['services-icon','tools'],contact:['contact-icon','msg'],music:['music-icon','music'],notes:['notes-icon','tools'],calculator:['calculator-icon','calculator'],calendar:['calendar-icon','calendar'],photos:['photos-icon','photos'],settings:['settings-icon','settings'],apps:['launcher-icon','launch'],portfolio:['search-icon','globe']};
 if(id==='calendar'){let d=new Date();return '<span class="dock-art calendar-icon"><small>'+new Intl.DateTimeFormat('ru-RU',{month:'short'}).format(d).slice(0,3).toUpperCase()+'</small><strong>'+d.getDate()+'</strong></span>'}
 if(id==='notes')return '<span class="dock-art notes-icon"><span></span></span>';
 const [css,ic]=map[id]||['search-icon','window'];return '<span class="dock-art '+css+'">'+icon(ic)+'</span>'
}
function renderApps(w){
 const items=[['finder','Проекты'],['about','Обо мне'],['services','Услуги'],['contact','Сообщения'],['music','Музыка'],['notes','Заметки'],['calculator','Калькулятор'],['calendar','Календарь'],['photos','Фото'],['settings','Настройки'],['portfolio','Обычное портфолио'],['cyberpunk','Cyberpunk 2077'],['minecraft','Minecraft']];
 w.body.innerHTML='<div class="app-launcher"><h2>Программы</h2><p>Рабочее пространство VEZIRON</p><div class="app-grid">'+items.map(([id,n])=>'<button class="launch-app" data-launch="'+id+'">'+appArt(id)+'<span>'+n+'</span></button>').join('')+'</div></div>';
 $$('[data-launch]',w.el).forEach(b=>b.onclick=()=>{const id=b.dataset.launch;if(id==='settings'){showSettings();return}if(id==='portfolio'){window.open('https://veziron.github.io/classic.html','_blank','noopener');return}launchRect=b.getBoundingClientRect();openApp(id)})
}
function renderNotes(w){
 let saved='';try{saved=localStorage.getItem('veziron-note')||''}catch{}
 w.body.innerHTML='<div class="notes-app"><div class="note-meta"><span>Личная заметка · хранится в этом браузере</span><button class="secondary" id="note-new">Очистить</button></div><textarea aria-label="Текст заметки" placeholder="Напишите заметку о проекте…"></textarea><span id="note-status" class="note-meta">Готово к редактированию</span></div>';
 const field=$('textarea',w.el),status=$('#note-status',w.el);field.value=saved;
 function save(){try{localStorage.setItem('veziron-note',field.value);status.textContent='Сохранено на устройстве'}catch{status.textContent='Не удалось сохранить в браузере'}}
 field.addEventListener('input',save);$('#note-new',w.el).onclick=()=>{if(field.value.trim()&&!window.confirm('Очистить локальную заметку?'))return;field.value='';save();field.focus()}
}
function renderCalc(w){
 w.body.innerHTML='<div class="calc-app"><div class="calc-screen" role="status" aria-live="polite">0</div><div class="calc-keys"></div></div>';
 const screen=$('.calc-screen',w.el),keys=$('.calc-keys',w.el);let value='0',acc=null,op=null,newNum=false;
 const order=['AC','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0',',','='];
 function calc(a,b,o){if(o==='+')return a+b;if(o==='−')return a-b;if(o==='×')return a*b;if(o==='÷')return b===0?NaN:a/b;return b}
 function form(n){return Number.isFinite(n)?String(Number(n.toPrecision(11))):'Ошибка'}
 function press(k){
  if(k==='AC'){value='0';acc=null;op=null;newNum=false}
  else if(k==='±'){if(value!=='Ошибка')value=form(-Number(value));}
  else if(k==='%'){if(value!=='Ошибка')value=form(Number(value)/100)}
  else if(k==='='){if(op&&acc!==null){value=form(calc(acc,Number(value),op));acc=null;op=null;newNum=true}}
  else if(['÷','×','−','+'].includes(k)){if(acc!==null&&op&&!newNum)value=form(calc(acc,Number(value),op));acc=Number(value);op=k;newNum=true}
  else{if(value==='Ошибка'||newNum){value='0';newNum=false}if(k===','){if(!value.includes('.'))value+='.'}else if(value==='0')value=k;else if(value.length<13)value+=k}
  screen.textContent=value.replace('.',',');w.el.setAttribute('data-calc-value',value);
 }
 for(const key of order){const b=document.createElement('button');b.textContent=key;b.setAttribute('aria-label',key);b.dataset.key=key;if(['÷','×','−','+','='].includes(key))b.classList.add('operator');if(key==='0')b.classList.add('zero');b.onclick=()=>press(key);keys.append(b)}
}
function renderCalendar(w){
 const d=new Date();let year=d.getFullYear(),month=d.getMonth();
 w.body.innerHTML='<div class="calendar-app"><div class="calendar-head"><h2></h2><div class="calendar-nav"><button class="prev" aria-label="Предыдущий месяц">'+icon('chevron')+'</button><button class="today-btn">Сегодня</button><button class="next" aria-label="Следующий месяц">'+icon('chevron')+'</button></div></div><div class="calendar-days"></div><div class="calendar-foot">Локальное время и календарь вашего устройства</div></div>';
 function draw(){const title=$('h2',w.el),grid=$('.calendar-days',w.el),now=new Date();title.textContent=new Intl.DateTimeFormat('ru-RU',{month:'long',year:'numeric'}).format(new Date(year,month,1)).replace(' г.','');grid.replaceChildren();for(const v of ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']){const cell=document.createElement('div');cell.className='weekday';cell.textContent=v;grid.append(cell)}
 let offset=(new Date(year,month,1).getDay()+6)%7;for(let i=0;i<42;i++){let date=new Date(year,month,i-offset+1),cell=document.createElement('div');cell.className='day';if(date.getMonth()!==month)cell.classList.add('other');if(date.toDateString()===now.toDateString())cell.classList.add('today');let span=document.createElement('span');span.textContent=String(date.getDate());cell.append(span);grid.append(cell)}}
 function shift(n){let next=new Date(year,month+n,1);year=next.getFullYear();month=next.getMonth();draw()}
 $('.prev',w.el).onclick=()=>shift(-1);$('.next',w.el).onclick=()=>shift(1);$('.today-btn',w.el).onclick=()=>{let now=new Date();year=now.getFullYear();month=now.getMonth();draw()};draw()
}
const musicAudio=new Audio();musicAudio.preload='none';musicAudio.volume=.45;
const musicState={tracks:[
 {name:'Above The Clouds',artist:'John Bartmann',album:'Straylight Drones',url:'os/music/above-the-clouds.mp3',length:244,builtIn:true,source:'https://commons.wikimedia.org/wiki/File:John_Bartmann_-_above-the-clouds-master.ogg'},
 {name:'Cendence',artist:'John Bartmann',album:'Straylight Drones',url:'os/music/cendence.mp3',length:244,builtIn:true,source:'https://commons.wikimedia.org/wiki/File:John_Bartmann_-_cendence-master.ogg'}
],index:0};
function fmt(sec){if(!Number.isFinite(sec))return '0:00';let n=Math.max(0,Math.floor(sec));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function currentMusic(){return musicState.tracks[musicState.index]}
function updateMusicPlayer(){const w=state.windows.get('music');if(!w)return;const name=$('.now-name',w.el),toggle=$('.music-toggle',w.el),seek=$('.music-seek',w.el);if(!name||!toggle||!seek)return;const track=currentMusic();name.textContent=track?track.name:'Нет выбранной композиции';$('.now-artist',w.el).textContent=track?.artist||'Медиатека';toggle.innerHTML=icon(musicAudio.paused?'play':'pause');toggle.setAttribute('aria-label',musicAudio.paused?'Воспроизвести':'Пауза');const duration=Number.isFinite(musicAudio.duration)?musicAudio.duration:track?.length||0;seek.max=String(duration);seek.value=String(musicAudio.currentTime||0);$('.music-time',w.el).textContent=fmt(musicAudio.currentTime);$('.music-duration',w.el).textContent=fmt(duration);$$('.music-track',w.el).forEach((b,i)=>b.classList.toggle('current',i===musicState.index));toggle.disabled=!track;seek.disabled=!track}
function playMusic(i,play=true){if(i<0||i>=musicState.tracks.length)return;const track=musicState.tracks[i];if(musicState.index!==i||musicAudio.getAttribute('src')!==track.url){musicState.index=i;musicAudio.src=track.url;musicAudio.load()}if(play)musicAudio.play().catch(()=>toast('Не удалось воспроизвести файл'));updateMusicPlayer()}
function musicNext(delta){if(!musicState.tracks.length)return;playMusic((musicState.index+delta+musicState.tracks.length)%musicState.tracks.length)}
for(const ev of ['timeupdate','loadedmetadata','play','pause','durationchange'])musicAudio.addEventListener(ev,updateMusicPlayer);
musicAudio.addEventListener('ended',()=>musicNext(1));
function renderMusic(w){
 w.body.innerHTML='<div class="music-app"><div class="music-bar"><strong>Музыка</strong><input type="file" id="local-music" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac" multiple hidden><button class="secondary" id="add-music">'+icon('music')+'Добавить файлы</button></div><div class="music-layout"><aside class="music-sidebar"><h3>Медиатека</h3><button class="music-side active" data-section="all">'+icon('music')+'Песни</button><button class="music-side" data-section="focus">'+icon('star')+'VEZIRON Focus</button><button class="music-side" data-section="local">'+icon('folder')+'Мои файлы</button><h3>О музыке</h3><a href="os/music/credits.txt" target="_blank" rel="noopener">Лицензии CC0</a></aside><div class="music-body"><div class="album-hero"><div class="album-art"><span>VEZIRON<br>AMBIENT</span></div><div><div class="album-kicker">ПЛЕЙЛИСТ</div><h2>VEZIRON Focus</h2><p>John Bartmann · Ambient · 2 композиции</p><button class="album-play" aria-label="Воспроизвести плейлист">'+icon('play')+'Воспроизвести</button></div></div><div class="music-tracks"></div><div class="music-empty" hidden><p>Добавьте свои файлы с устройства.</p><button class="primary" id="music-import">Выбрать файлы</button></div><p class="music-credit">Подборка разрешена автором для свободного использования: <a href="https://johnbartmann.bandcamp.com/album/100-ambient-atmospheric-audio-drama-soundtracks-straylight-drones" target="_blank" rel="noopener">John Bartmann</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0 1.0</a>. Музыка запускается только по нажатию.</p></div></div><div class="music-player"><div class="music-now"><div><strong class="now-name"></strong><small class="now-artist"></small></div><span class="music-time">0:00</span></div><div class="music-slider"><input type="range" min="0" max="244" step=".1" value="0" class="music-seek" aria-label="Позиция воспроизведения"><span class="music-duration">4:04</span></div><div class="music-controls"><button class="back" aria-label="Предыдущий трек">'+icon('play')+'</button><button class="music-toggle" aria-label="Воспроизвести">'+icon('play')+'</button><button class="next" aria-label="Следующий трек">'+icon('play')+'</button>'+icon('volume')+'<input class="music-volume" type="range" min="0" max="1" step=".05" aria-label="Громкость"></div></div></div>';
 const file=$('#local-music',w.el);let section='all';const draw=()=>{const list=$('.music-tracks',w.el);list.replaceChildren();let n=0;musicState.tracks.forEach((t,i)=>{const visible=section==='all'||section==='focus'&&t.builtIn||section==='local'&&!t.builtIn;const b=document.createElement('button');b.className='music-track';b.hidden=!visible;if(visible)n++;b.innerHTML='<span class="track-art">'+icon('music')+'</span><span class="track-details"><b>'+escapeHTML(t.name)+'</b><small>'+escapeHTML(t.artist||'Локальный файл')+'</small></span><span class="track-time">'+(t.length?fmt(t.length):'—')+'</span>';b.onclick=()=>playMusic(i);list.append(b)});$('.music-empty',w.el).hidden=n!==0;$('.album-hero',w.el).hidden=section==='local';$$('.music-side',w.el).forEach(b=>b.classList.toggle('active',b.dataset.section===section));updateMusicPlayer()};
 $$('[data-section]',w.el).forEach(b=>b.onclick=()=>{section=b.dataset.section;draw()});$('.album-play',w.el).onclick=()=>playMusic(0,true);
 $('#add-music',w.el).onclick=()=>file.click();$('#music-import',w.el).onclick=()=>file.click();file.onchange=()=>{for(const f of file.files||[]){if(!f.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(f.name))continue;musicState.tracks.push({name:f.name.replace(/\.[^.]+$/,''),url:URL.createObjectURL(f),artist:'Локальный файл'})}draw();file.value=''};
 $('.music-toggle',w.el).onclick=()=>{if(!currentMusic())return;if(musicAudio.paused)playMusic(musicState.index,true);else musicAudio.pause()};$('.back',w.el).onclick=()=>musicNext(-1);$('.next',w.el).onclick=()=>musicNext(1);
 const seek=$('.music-seek',w.el),vol=$('.music-volume',w.el);seek.oninput=()=>{if(Number.isFinite(musicAudio.duration))musicAudio.currentTime=Number(seek.value)};vol.value=String(musicAudio.volume);vol.oninput=()=>musicAudio.volume=Number(vol.value);draw()
}
function renderPhotos(w){
 w.body.innerHTML='<div class="photos-app"><h2>Фото</h2><p>Избранные изображения из проектов VEZIRON</p><div class="photos-grid">'+state.projects.map(p=>'<button data-photo="'+p.id+'" aria-label="'+escapeHTML(p.name)+'"><img src="'+escapeHTML(p.thumb)+'" alt="'+escapeHTML(p.name)+'" loading="lazy"></button>').join('')+'</div></div>';
 $$('[data-photo]',w.el).forEach(b=>b.onclick=()=>{const p=state.projects.find(p=>p.id===b.dataset.photo);launchRect=b.getBoundingClientRect();openApp('viewer',{project:p})})
}

let popAnchor=null;
function closePopover(){popoverRoot.replaceChildren();if(popAnchor)popAnchor.removeAttribute('aria-expanded');popAnchor=null;state.menu=null}
function showMenu(name,anchor){
 if(state.menu===name){closePopover();return}closePopover();state.menu=name;popAnchor=anchor;anchor.setAttribute('aria-expanded','true');
 const menu=document.createElement('div');menu.className='popover';menu.setAttribute('role','menu');const entries={
  system:[['О VEZIRON','open:about'],['Все проекты','open:finder'],['Программы','open:apps'],['Связаться','open:contact'],['Обычное портфолио','live'],['—',''],['Настройки','settings'],['Полноэкранный режим','fullscreen']],
  app:[['Открыть проекты','open:finder'],['Услуги','open:services'],['Связаться','open:contact'],['—',''],['Обычное портфолио','live']],
  go:[['Все проекты','filter:all'],['Айдентика','filter:brand'],['Веб-дизайн','filter:web'],['Мерч','filter:merch'],['—',''],['Программы','open:apps']],
  help:[['Как управлять окнами','help'],['Обычное портфолио','live']],
  edit:[['Копировать ссылку на портфолио','copy-site'],['Поиск','spotlight']],
  file:[['Все проекты','filter:all'],['Избранные проекты','filter:featured'],['Поиск','spotlight','⌘ K'],['—',''],['Закрыть окно','close','⌘ W']],
  view:[['Плитки','layout:grid'],['Список','layout:list'],['—',''],['Светлая тема','theme:light'],['Тёмная тема','theme:dark']],
  window:[['Свернуть окно','min'],['Развернуть / восстановить','max'],['Слева','tile:left'],['Справа','tile:right'],['Свернуть все','hideall'],['—',''],['Вернуть Finder','open:finder']]
 }[name]||[];
 entries.forEach(([label,action,key])=>{if(label==='—'){menu.append(document.createElement('hr'));return}const b=document.createElement('button');b.className='menu-item';b.setAttribute('role','menuitem');b.dataset.command=action;b.innerHTML='<span>'+escapeHTML(label)+'</span>'+(key?'<small>'+escapeHTML(key)+'</small>':'');menu.append(b)});
 popoverRoot.append(menu);const r=anchor.getBoundingClientRect();menu.style.top=(r.bottom+4)+'px';menu.style.left=clamp(r.left,5,innerWidth-menu.offsetWidth-5)+'px'
}
function showSettings(){
 closePopover();state.menu='settings';const p=document.createElement('section');p.className='popover settings-popover';
 const walls=[['default','Golden'],['night','Ночь'],['warm','Ocean'],['live-gold','Golden Live'],['live-aurora','Aurora Live']];
 p.innerHTML='<h3>Пункт управления</h3><div class="setting-label">Оформление</div><div class="setting-group"><button data-theme="light" class="'+(state.theme==='light'?'active':'')+'">'+icon('sun')+'Светлое</button><button data-theme="dark" class="'+(state.theme==='dark'?'active':'')+'">'+icon('moon')+'Тёмное</button></div><div class="setting-label">Liquid Glass</div><label class="glass-slider"><span>Прозрачно</span><input type="range" min="45" max="95" value="'+state.glass+'" aria-label="Прозрачность стекла"><span>Плотно</span></label><div class="setting-label">Обои и динамические обои</div><div class="setting-wallpapers">'+walls.map(([id,n])=>'<button class="wall-choice" data-wall="'+id+'"><span class="wall-btn '+(state.wall===id?'active':'')+'" data-wall="'+id+'"></span><span>'+n+'</span></button>').join('')+'</div><input id="user-wall-file" type="file" accept="image/*" hidden><div class="settings-actions"><button class="secondary" id="choose-wall">Свои обои</button><button class="secondary" data-action="fullscreen">'+icon('fullscreen')+'На весь экран</button></div><p style="font-size:11px;color:var(--muted);margin:12px 0 0">Живые обои и прозрачность регулируются. Пользовательские изображения не отправляются на сервер.</p>';
 popoverRoot.append(p);$('input[type=range]',p).oninput=e=>setGlass(e.target.value);$('#choose-wall',p).onclick=()=>$('#user-wall-file',p).click();$('#user-wall-file',p).onchange=e=>setOwnWallpaper(e.target.files[0]);
}
function showSpotlight(){
 closePopover();state.menu='spotlight';const p=document.createElement('section');p.className='popover spotlight';p.innerHTML='<label class="spot-search">'+icon('search')+'<input type="search" placeholder="Поиск проектов" aria-label="Поиск проектов и приложений" autocomplete="off"></label><div class="spot-results"></div>';popoverRoot.append(p);
 const input=$('input',p),results=$('.spot-results',p);
 const update=()=>{let q=input.value.trim().toLowerCase();results.replaceChildren();const match=state.projects.filter(x=>!q||(x.name+' '+x.category).toLowerCase().includes(q)).slice(0,8);
 for(const x of match){const b=document.createElement('button');b.innerHTML='<img src="'+escapeHTML(x.thumb)+'" alt=""><span><strong>'+escapeHTML(x.name)+'</strong><small>'+escapeHTML(x.category)+'</small></span>';b.onclick=()=>openApp('viewer',{project:x});results.append(b)}
 if(!match.length){const empty=document.createElement('p');empty.className='empty';empty.textContent='Ничего не найдено';results.append(empty)}};
 input.addEventListener('input',update);input.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('button',results);if(b)b.click()}});update();input.focus({preventScroll:true})
}
function execute(command){
 closePopover();const [action,arg]=command.split(':');
 if(action==='open')openApp(arg);
 if(action==='filter')setFilter(arg);
 if(action==='layout'){state.layout=arg;persist('layout',arg);updateFinder(openApp('finder'))}
 if(action==='theme')setTheme(arg);
 if(action==='settings')showSettings();
 if(action==='fullscreen')fullscreen();
 if(action==='copy-site')navigator.clipboard.writeText('https://veziron.github.io/').then(()=>toast('Ссылка скопирована')).catch(()=>toast('Портфолио: veziron.github.io'));
 if(action==='help')toast('Перетаскивайте окно за верхнюю панель и меняйте размер за края. Зелёная кнопка разворачивает, жёлтая сворачивает.');
 if(action==='tile'&&state.active)tileWindow(state.windows.get(state.active),arg);
 if(action==='spotlight')showSpotlight();
 if(action==='live')window.open('https://veziron.github.io/classic.html','_blank','noopener');
 if(action==='close'&&state.active)closeWindow(state.active);
 if(action==='min'&&state.active)minimizeWindow(state.active);
 if(action==='max'&&state.active)maximize(state.windows.get(state.active));
 if(action==='hideall')for(const id of state.windows.keys())minimizeWindow(id)
}
function showDesktop(){for(const id of [...state.windows.keys()])minimizeWindow(id)}
function desktopContext(e){if(e.target.closest('.app-window,.desktop-widgets,.desktop-files,.desktop-games'))return;e.preventDefault();closePopover();state.menu='desktop';const m=document.createElement('div');m.className='popover';m.setAttribute('role','menu');m.innerHTML='<button class="menu-item" data-command="open:finder">Открыть Finder</button><button class="menu-item" data-command="open:apps">Программы</button><hr><button class="menu-item" data-command="settings">Изменить обои</button><button class="menu-item" data-command="hideall">Показать рабочий стол</button><button class="menu-item" data-command="fullscreen">На весь экран</button>';popoverRoot.append(m);m.style.left=clamp(e.clientX,4,innerWidth-m.offsetWidth-4)+'px';m.style.top=clamp(e.clientY,29,innerHeight-m.offsetHeight-10)+'px'}
desk.addEventListener('contextmenu',desktopContext);
document.addEventListener('click',e=>{
 const desktopFilter=e.target.closest('[data-filter-desktop]');if(desktopFilter){launchRect=desktopFilter.getBoundingClientRect();state.search='';setFilter(desktopFilter.dataset.filterDesktop);$$('.finder-search',state.windows.get('finder')?.el||document).forEach(i=>i.value='');return}
 const desktopCase=e.target.closest('[data-case]');if(desktopCase){const p=state.projects.find(x=>x.id===desktopCase.dataset.case);if(p){launchRect=desktopCase.getBoundingClientRect();openApp('viewer',{project:p})}return}
 const menu=e.target.closest('[data-menu]');if(menu){showMenu(menu.dataset.menu,menu);return}
 const cmd=e.target.closest('[data-command]');if(cmd){execute(cmd.dataset.command);return}
 const theme=e.target.closest('[data-theme]');if(theme&&theme.tagName==='BUTTON'){setTheme(theme.dataset.theme);return}
 const wall=e.target.closest('[data-wall]');if(wall){setWallpaper(wall.dataset.wall);return}
 const action=e.target.closest('[data-action]');if(action){const a=action.dataset.action;if(a==='spotlight'){state.menu==='spotlight'?closePopover():showSpotlight();return}if(a==='settings'){state.menu==='settings'?closePopover():showSettings();return}if(a==='browse-web'){setFilter('web');return}if(a==='fullscreen'){fullscreen();return}}
 const open=e.target.closest('[data-open]');if(open){if(!state.windows.has(open.dataset.open))launchRect=open.getBoundingClientRect();openApp(open.dataset.open);return}
 if(state.menu&&!e.target.closest('.popover'))closePopover();else if(e.target===desk||e.target===windowRoot)showDesktop()
});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSpotlight()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='w'&&state.active){e.preventDefault();closeWindow(state.active)}if(e.key==='Escape'&&state.menu)closePopover()});
const dockEl=$('#dock');let dockRaf=0,dockX=0;
function resetDock(){for(const b of $$('.dock-item',dockEl)){b.style.removeProperty('--dock-scale');b.style.removeProperty('--dock-lift')}}
dockEl.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||touch()||reduce())return;dockX=e.clientX;if(!dockRaf)dockRaf=requestAnimationFrame(()=>{dockRaf=0;for(const b of $$('.dock-item',dockEl)){const r=b.getBoundingClientRect(),d=Math.abs(dockX-(r.left+r.width/2)),v=Math.max(0,1-d/125);b.style.setProperty('--dock-scale',String(1+v*v*.20));b.style.setProperty('--dock-lift',(-v*8)+'px')}})});
dockEl.addEventListener('pointerleave',()=>{if(dockRaf){cancelAnimationFrame(dockRaf);dockRaf=0}resetDock()});
let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{for(const w of state.windows.values()){if(w.finishDrag)continue;if(w.maximized||w.tile)applyBounds(w,boundsFor(w.maximized?'full':w.tile));else applyBounds(w,w.bounds)}},60)});
function init(){
 const raw=window.VEZIRON_PROJECTS;
 state.projects=Array.isArray(raw)&&raw.length===13?raw:fallbackRows.map(([name,id,thumb,category,tags])=>({name,id,thumb:'assets/'+thumb+'.webp',category,tags:tags.split(' '),url:'https://veziron.github.io/'+id+'.html',description:'',frames:[]}));
 refreshDock();const deepLink=()=>{const hash=location.hash.toLowerCase();if(hash==='#projects')setFilter('all');else if(hash==='#services')openApp('services');else if(hash==='#contact')openApp('contact');else if(hash==='#faq')location.replace('classic.html#faq');else if(new URLSearchParams(location.search).get('open')==='finder')openApp('finder')};deepLink();window.addEventListener('hashchange',deepLink);state.initialized=true;
}
init();
