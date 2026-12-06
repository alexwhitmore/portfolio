(function(){
var all=[],list=[],dlg,big,count,prevB,nextB,cur=-1,back=null;
var motion=function(){return !!document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches};
/* Only pictures on screen count: a light or dark only copy that the theme hides isn't one more picture */
var shown=function(){return all.filter(function(im){return im.isConnected&&im.getClientRects().length&&worth(im)}).sort(function(a,b){return a.compareDocumentPosition(b)&4?-1:1})};
/* The biggest file the page offers for a picture (its srcset), and its width in pixels: the page may show a smaller one */
var best=function(im){var top=null;(im.getAttribute('srcset')||'').split(',').forEach(function(c){var m=c.trim().match(/^(\S+)\s+(\d+)w$/);if(m&&(!top||+m[2]>top.w))top={src:new URL(m[1],document.baseURI).href,w:+m[2]}});
var nw=im.naturalWidth,nh=im.naturalHeight;if(top&&nw&&top.w>nw)return {src:top.src,w:top.w,h:top.w*nh/nw};return {src:im.currentSrc||im.src,w:nw,h:nh}};
var src=function(im){return best(im).src};
[].forEach.call(document.querySelectorAll("article.doc img, article.note .prose img, .docs-home.is-html img"),function(im){
if(im.closest('a,button,.hb-cards,.hb-demo'))return;
var set=function(){if(all.indexOf(im)<0)add(im)};
if(im.complete)set();else im.addEventListener('load',set,{once:true})});
/*
 * A picture opens only when the viewer would show it clearly bigger than the page does (1.2 times, wide or tall), never smaller.
 * A wide screenshot on a phone already fills the width, so there it stays a plain picture. Checked again when the window changes size or turns
 */
function worth(im){var b=best(im),w=b.w,h=b.h,r=im.getBoundingClientRect();if(!w||!h||!r.width||!r.height)return false;
/* The room inside the viewer's padding (CSS below: 56px top, 48px bottom, 24px each side) */
var s=Math.min((innerWidth-48)/w,(innerHeight-104)/h,1);
return w*s>=r.width*1.2||h*s>=r.height*1.2}
function mark(im){var on=worth(im);im.classList.toggle('zoomable',on);
if(on){im.tabIndex=0;im.setAttribute('role','button');im.setAttribute('aria-label',(im.alt||'Picture')+', open full screen')}
else if(im.getAttribute('role')==='button'){im.removeAttribute('tabindex');im.removeAttribute('role');im.removeAttribute('aria-label')}}
var later=0;addEventListener('resize',function(){if(!later)later=requestAnimationFrame(function(){later=0;if(!dlg||!dlg.open)all.forEach(mark)})});
function add(im){all.push(im);mark(im);
im.addEventListener('click',function(){if(im.classList.contains('zoomable'))open(im)});
im.addEventListener('keydown',function(e){if((e.key==='Enter'||e.key===' ')&&im.classList.contains('zoomable')){e.preventDefault();open(im)}})}
function build(){
dlg=document.createElement('dialog');dlg.className='img-zoom';dlg.setAttribute('aria-label','Picture');
dlg.innerHTML='<button type="button" class="img-zoom-close" aria-label="Close">'+"<svg class=\"i\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M4 4l8 8M12 4l-8 8\"/></svg>"+'</button><img alt=""><button type="button" class="img-zoom-step img-zoom-prev" aria-label="Previous picture">'+"<svg class=\"i\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M10 3.5 5.5 8l4.5 4.5\"/></svg>"+'</button><button type="button" class="img-zoom-step img-zoom-next" aria-label="Next picture">'+"<svg class=\"i\" viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M6 3.5 10.5 8 6 12.5\"/></svg>"+'</button><p class="img-zoom-count" aria-live="polite"></p>';
big=dlg.querySelector('img');count=dlg.querySelector('.img-zoom-count');prevB=dlg.querySelector('.img-zoom-prev');nextB=dlg.querySelector('.img-zoom-next');
var swiped=false,sx=0,sy=0,touch=false;
dlg.addEventListener('click',function(e){if(swiped){swiped=false;return}var b=e.target.closest&&e.target.closest('.img-zoom-step');if(b)step(b===prevB?-1:1);else shut()});
dlg.addEventListener('cancel',function(e){e.preventDefault();shut()});
dlg.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:e.key==='Home'?-cur:e.key==='End'?list.length-1-cur:0;if(!d||list.length<2)return;e.preventDefault();if(document.documentElement.dir==='rtl'&&(e.key==='ArrowRight'||e.key==='ArrowLeft'))d=-d;step(d)});
dlg.addEventListener('pointerdown',function(e){touch=e.pointerType!=='mouse';sx=e.clientX;sy=e.clientY});
dlg.addEventListener('pointerup',function(e){if(!touch||list.length<2)return;var dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.5){swiped=true;step(dx<0?1:-1);setTimeout(function(){swiped=false},400)}});
document.body.appendChild(dlg)}
function show(i){cur=i;var im=list[i];big.src=src(im);big.alt=im.alt;dlg.setAttribute('aria-label',im.alt||'Picture');
var many=list.length>1;prevB.hidden=nextB.hidden=count.hidden=!many;prevB.disabled=i===0;nextB.disabled=i===list.length-1;count.textContent=many?(i+1)+' of '+list.length:'';
[i-1,i+1].forEach(function(j){if(list[j])(new Image()).src=src(list[j])})}
/* One picture carries the shared name at a time, so the browser morphs it into the other */
function morph(from,update,to){if(!motion()||!from||!from.isConnected||!from.getClientRects().length){update();return}
from.style.viewTransitionName='hb-picture';
var t=document.startViewTransition(function(){from.style.viewTransitionName='';update();var el=to();if(el)el.style.viewTransitionName='hb-picture'});
t.finished.finally(function(){var el=to();if(el)el.style.viewTransitionName=''})}
/* The bigger file gets a moment (a fifth of a second at most) to arrive, so the picture doesn't open empty */
var opening=false;
function open(im){if(!dlg)build();if(dlg.open||opening)return;list=shown();back=im;var i=list.indexOf(im);if(i<0)return;opening=true;
var pre=new Image();pre.src=src(im);var go=function(){if(!opening)return;opening=false;morph(im,function(){show(i);dlg.showModal();dlg.querySelector('.img-zoom-close').focus()},function(){return big})};
if(pre.decode)pre.decode().then(go,go);setTimeout(go,200)}
function step(d){var i=Math.max(0,Math.min(list.length-1,cur+d));if(i===cur)return;
var next=new Image();next.src=src(list[i]);var go=function(){show(i);var b=d<0?prevB:nextB;if(b.disabled)(d<0?nextB:prevB).focus()};
if(next.decode)next.decode().then(go,go);else go()}
function shut(){if(!dlg.open)return;var im=list[cur];
/* Land on the picture you ended on, scrolled into view the way a photos app does */
if(im&&im!==back)im.scrollIntoView({block:'nearest'});
/* Focus after close, or the dialog hands it back to the picture it opened from */
morph(big,function(){dlg.close();var f=im&&im.isConnected?im:back;if(f)f.focus({preventScroll:true})},function(){return im})}
})();
