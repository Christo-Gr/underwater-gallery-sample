'use strict';
const track = document.querySelector('#track');
const tabs = [...document.querySelectorAll('[role="tab"]')];
const viewer = document.querySelector('#viewer');
const pauseIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h3v12H5zM12 4h3v12h-3z"/></svg>';
const playIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 3 11 7-11 7z"/></svg>';
let type = 'photos', active = 0, raf = 0, drag = null, suppressClickUntil = 0, userPaused = new Set();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const escapeHtml = value => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function renderGallery(nextType) {
 track.querySelectorAll('video').forEach(video => video.pause());
 type = nextType; active = 0; userPaused = new Set();
 tabs.forEach(tab => {const selected = tab.dataset.type === type;tab.setAttribute('aria-selected',selected);tab.tabIndex = selected ? 0 : -1;});
 document.querySelector('#gallery-panel').setAttribute('aria-labelledby',`tab-${type}`);
 track.innerHTML = collection[type].map((item,index) => `<article class="slide" data-index="${index}" aria-label="${escapeHtml(item.title)}"><div class="card"><div class="media">${type === 'photos' ? `<img src="${item.src}" alt="${escapeHtml(item.alt)}" draggable="false" decoding="async" ${index === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>` : `<video data-src="${item.src}" poster="${item.poster}" muted loop playsinline preload="none" aria-label="${escapeHtml(item.alt)}"></video><button class="play-pause" data-pause="${index}" aria-label="Lire la vidéo">${playIcon}</button><span class="time-tag">${item.duration}</span>`}<button class="open-media" data-open="${index}" aria-label="Ouvrir ${escapeHtml(item.title)} en grand"></button><span class="media-tag">${type === 'photos' ? 'PHOTO' : 'VIDÉO'}</span></div><div class="card-caption"><p>${escapeHtml(item.title)}</p><button class="expand" data-open="${index}" aria-label="Agrandir ${escapeHtml(item.title)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3H3v4M13 3h4v4M17 13v4h-4M7 17H3v-4"/></svg></button></div></div></article>`).join('');
 track.querySelectorAll('video').forEach(video => {video.muted=true;video.addEventListener('play',()=>updatePlayButton(video));video.addEventListener('pause',()=>updatePlayButton(video));});
 track.classList.remove('switching');
 void track.offsetWidth;
 track.classList.add('switching');
 track.scrollTo({left:0,behavior:'instant'});
 requestAnimationFrame(() => {paint();syncActive(true);});
}
function updatePlayButton(video) {const button=video.closest('.media').querySelector('.play-pause');button.innerHTML=video.paused?playIcon:pauseIcon;button.setAttribute('aria-label',video.paused?'Lire la vidéo':'Mettre la vidéo en pause');}
function paint() {
 const center=track.scrollLeft+track.clientWidth/2;
 let nearest=0,distance=Infinity;
 [...track.children].forEach((slide,index)=>{
  const delta=(slide.offsetLeft+slide.offsetWidth/2-center)/(slide.offsetWidth+48);
  const extent=Math.min(1,Math.abs(delta));
  const turn=Math.max(-1.4,Math.min(1.4,delta));
  if(Math.abs(delta)<distance){distance=Math.abs(delta);nearest=index;}
  if(!reducedMotion)slide.style.transform=`translateY(${extent*18}px) rotateY(${turn*-7}deg) rotateZ(${turn*.65}deg) scale(${1-extent*.07})`;
  slide.style.opacity=String(1-extent*.18);
 });
 if(nearest!==active){active=nearest;syncActive();}
 raf=0;
}
function syncActive(force=false) {
 const item=collection[type][active];
 document.querySelector('#current-title').textContent=item.title;
 document.querySelector('#media-kind').textContent=item.label;
 document.querySelector('#position').textContent=`${active+1} / ${collection[type].length}`;
 document.querySelector('#prev').disabled=active===0;
 document.querySelector('#next').disabled=active===collection[type].length-1;
 track.querySelectorAll('video').forEach((video,index)=>{
  if(index===active&&!video.hasAttribute('src')){video.src=video.dataset.src;video.load();}
  if(index===active&&!userPaused.has(index)&&!reducedMotion&&!viewer.open&&!document.hidden){video.play().catch(()=>updatePlayButton(video));}else{video.pause();}
  if(Math.abs(index-active)>1&&video.hasAttribute('src')){video.removeAttribute('src');video.load();}
 });
}
function goTo(index) {
 index=Math.max(0,Math.min(collection[type].length-1,index));
 const slide=track.children[index];
 track.scrollTo({left:slide.offsetLeft-(track.clientWidth-slide.offsetWidth)/2,behavior:reducedMotion?'instant':'smooth'});
 if(viewer.open){active=index;showViewerContent();syncActive();}
}
function showViewerContent(){
 const item=collection[type][active];
 const container=document.querySelector('#viewer-media');
 container.querySelector('video')?.pause();
 container.innerHTML=type==='photos'?`<img src="${item.src}" alt="${escapeHtml(item.alt)}">`:`<video src="${item.src}" poster="${item.poster}" controls autoplay muted loop playsinline aria-label="${escapeHtml(item.alt)}"></video>`;
 document.querySelector('#viewer-title').textContent=item.title;
 document.querySelector('#viewer-prev').disabled=active===0;
 document.querySelector('#viewer-next').disabled=active===collection[type].length-1;
}
function openViewer(index){
 if(Date.now()<suppressClickUntil)return;
 active=index;track.querySelectorAll('video').forEach(video=>video.pause());
 showViewerContent();viewer.showModal();document.body.style.overflow='hidden';
}
function closeViewer(){viewer.close();}
viewer.addEventListener('close',()=>{document.querySelector('#viewer-media video')?.pause();document.querySelector('#viewer-media').innerHTML='';document.body.style.overflow='';syncActive();});
viewer.addEventListener('click',event=>{if(event.target===viewer)closeViewer();});
document.querySelector('#close-viewer').addEventListener('click',closeViewer);
document.querySelector('#viewer-prev').addEventListener('click',()=>goTo(active-1));
document.querySelector('#viewer-next').addEventListener('click',()=>goTo(active+1));
document.querySelector('#prev').addEventListener('click',()=>goTo(active-1));
document.querySelector('#next').addEventListener('click',()=>goTo(active+1));
tabs.forEach((tab,index)=>{
 tab.querySelector('span').textContent=collection[tab.dataset.type].length;
 tab.addEventListener('click',()=>renderGallery(tab.dataset.type));
 tab.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();const next=tabs[(index+1)%tabs.length];next.focus();renderGallery(next.dataset.type);}});
});
track.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(paint);},{passive:true});
track.addEventListener('click',event=>{
 const opener=event.target.closest('[data-open]');if(opener){openViewer(Number(opener.dataset.open));return;}
 const button=event.target.closest('[data-pause]');if(button){const index=Number(button.dataset.pause),video=track.children[index].querySelector('video');if(video.paused){userPaused.delete(index);if(!video.hasAttribute('src')){video.src=video.dataset.src;video.load();}goTo(index);video.play().catch(()=>updatePlayButton(video));}else{userPaused.add(index);video.pause();}}
});
track.addEventListener('wheel',event=>{if(Math.abs(event.deltaY)>Math.abs(event.deltaX)){event.preventDefault();track.scrollLeft+=event.deltaY;}},{passive:false});
track.addEventListener('pointerdown',event=>{
 if(event.pointerType!=='mouse'||event.button!==0||event.target.closest('.play-pause,.expand'))return;
 drag={x:event.clientX,start:track.scrollLeft,moved:false};
});
window.addEventListener('pointermove',event=>{
 if(!drag)return;const delta=event.clientX-drag.x;
 if(Math.abs(delta)>5){drag.moved=true;track.classList.add('dragging');track.scrollLeft=drag.start-delta;event.preventDefault();}
},{passive:false});
window.addEventListener('pointerup',()=>{
 if(!drag)return;const moved=drag.moved;drag=null;track.classList.remove('dragging');
 if(moved){suppressClickUntil=Date.now()+350;paint();goTo(active);}
});
window.addEventListener('pointercancel',()=>{drag=null;track.classList.remove('dragging');});
document.addEventListener('keydown',event=>{
 if(event.target.closest('[role="tab"],input,textarea,video')||event.altKey||event.metaKey||event.ctrlKey)return;
 if(event.key==='ArrowRight'){event.preventDefault();goTo(active+1);}
 if(event.key==='ArrowLeft'){event.preventDefault();goTo(active-1);}
});
window.addEventListener('resize',()=>{goTo(active);paint();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)track.querySelectorAll('video').forEach(video=>video.pause());else syncActive();});
renderGallery('photos');
