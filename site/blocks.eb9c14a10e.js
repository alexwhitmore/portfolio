(()=>{const tabsOf=b=>[...b.querySelectorAll(':scope>.hb-tablist>[role=tab]')];const pick=t=>{const b=t.closest('[data-hb-tabs]');tabsOf(b).forEach(x=>{const on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;const p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on});toc()};const toc=()=>{if(typeof CSS==='undefined')return;document.querySelectorAll('[role=tabpanel] :is(h2,h3,h4)[id]').forEach(h=>{const off=!!h.closest('[role=tabpanel][hidden]');document.querySelectorAll('a[href="#'+CSS.escape(h.id)+'"]').forEach(a=>{if(!a.closest('[role=tabpanel]')){const li=a.closest('li');if(li)li.hidden=off}})})};const saved=s=>{try{return localStorage.getItem('hb-tab:'+s)}catch(e){return null}};const demo=b=>!!b.closest('.hb-preview-stage');const choose=t=>{pick(t);const b=t.closest('[data-hb-tabs]'),s=b.getAttribute('data-hb-sync');if(!s||demo(b))return;const name=t.textContent;document.querySelectorAll('[data-hb-tabs][data-hb-sync]').forEach(o=>{if(o.getAttribute('data-hb-sync')!==s||demo(o))return;const m=tabsOf(o).find(x=>x.textContent===name);if(m)pick(m)});try{localStorage.setItem('hb-tab:'+s,name)}catch(e){}};document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-hb-tabs] [role=tab]');if(t)choose(t)});document.addEventListener('keydown',e=>{const t=e.target.closest&&e.target.closest('[data-hb-tabs] [role=tab]');if(!t||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const a=[...t.parentElement.querySelectorAll('[role=tab]')],i=a.indexOf(t),k=e.key;const n=a[k==='Home'?0:k==='End'?a.length-1:(i+(k==='ArrowRight'?1:-1)+a.length)%a.length];e.preventDefault();choose(n);n.focus()});document.querySelectorAll('[data-hb-tabs]').forEach(b=>{const a=tabsOf(b),s=b.getAttribute('data-hb-sync'),w=s&&!demo(b)&&saved(s);const t=a.find(x=>w&&x.textContent===w)||a.find(x=>x.getAttribute('aria-selected')==='true')||a[0];if(t)pick(t)});const reveal=()=>{let id='';try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}const el=id&&document.getElementById(id);if(!el)return;let moved=false;for(let p=el.closest('[role=tabpanel]');p;p=p.parentElement&&p.parentElement.closest('[role=tabpanel]')){if(p.hidden){const t=document.querySelector('[role=tab][aria-controls="'+p.id+'"]');if(t){choose(t);moved=true}}}if(moved)el.scrollIntoView()};if(typeof location!=='undefined'&&typeof addEventListener==='function'){addEventListener('hashchange',reveal);reveal()}})();
(function(){
var tip=null;
function hide(){if(tip&&tip.parentNode)tip.parentNode.removeChild(tip);tip=null}
function make(tag,cls,text){var e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;return e}
function fmt(v){return typeof v!=='number'?'':Number.isInteger(v)?v.toLocaleString():v.toLocaleString(undefined,{maximumFractionDigits:2})}
function color(k){return 'var(--hb-c'+((k%8)+1)+')'}
function row(c,name,value){var r=make('div','hb-tip-row');var sw=make('span','hb-tip-swatch');sw.style.background=c;r.appendChild(sw);r.appendChild(make('span','hb-tip-name',name==null?'':String(name)));r.appendChild(make('span','hb-tip-value',fmt(value==null?0:value)));return r}
document.addEventListener('pointermove',function(e){
var t=e.target;var hit=t&&t.closest?t.closest('[data-hb-i]'):null;var fig=hit?hit.closest('[data-hb-chart]'):null;
if(!hit||!fig)return hide();
var data;try{data=JSON.parse(fig.getAttribute('data-hb-chart'))}catch(err){return hide()}
if(!data||!Array.isArray(data.labels)||!Array.isArray(data.series))return hide();
var i=Number(hit.getAttribute('data-hb-i'));
if(!tip||tip.parentNode!==fig){hide();tip=make('div','hb-tip');tip.setAttribute('aria-hidden','true');fig.appendChild(tip)}
while(tip.firstChild)tip.removeChild(tip.firstChild);
tip.appendChild(make('div','hb-tip-head',data.labels[i]==null?'':String(data.labels[i])));
if(data.type==='pie'){var s0=data.series[0]||{};tip.appendChild(row(color(i),s0.title,(s0.data||[])[i]))}
else data.series.forEach(function(s,k){tip.appendChild(row(color(k),s.title,(s.data||[])[i]))});
var box=fig.getBoundingClientRect();var x=e.clientX-box.left;var y=e.clientY-box.top;var w=tip.offsetWidth;var h=tip.offsetHeight;
var left=x+14+w>box.width?x-14-w:x+14;
tip.style.left=Math.max(0,left)+'px';
tip.style.top=Math.max(0,Math.min(box.height-h,y-h/2))+'px'});
document.addEventListener('pointerleave',function(e){var t=e.target;if(t&&t.matches&&t.matches('[data-hb-chart]'))hide()},true);
})();
(function(){
function legacy(text){return new Promise(function(ok,fail){
var f=document.createElement('textarea');f.value=text;f.setAttribute('readonly','');f.setAttribute('aria-hidden','true');
f.style.cssText='position:fixed;top:0;left:-9999px;opacity:0';
document.body.appendChild(f);f.select();
var done=false;try{done=document.execCommand('copy')}catch(err){done=false}
document.body.removeChild(f);
if(done)ok();else fail(new Error('Copy is not available'))})}
function copy(text){
if(typeof navigator!=='undefined'&&navigator.clipboard&&typeof navigator.clipboard.writeText==='function')return navigator.clipboard.writeText(text).catch(function(){return legacy(text)});
return legacy(text)}
var blocks=document.querySelectorAll('pre > code');
for(var n=0;n<blocks.length;n++)(function(code){
var pre=code.parentNode;if(!pre||pre.querySelector('.hb-copy')||(pre.parentNode&&pre.parentNode.querySelector&&pre.parentNode.querySelector(':scope>.hb-copy')))return;
var b=document.createElement('button');b.type='button';b.className='hb-copy';b.setAttribute('aria-label','Copy code');b.textContent='Copy';
function say(label){b.textContent=label;setTimeout(function(){b.textContent='Copy'},1500)}
b.addEventListener('click',function(){copy(code.textContent||'').then(function(){say('Copied')},function(){say('Could not copy')});if(b.focus)b.focus()});
var host=pre.parentNode;if((host&&host.matches&&host.matches('figure.code, .hb-pre'))||(pre.closest&&pre.closest('.hb-codegroup')))pre.appendChild(b);else{var fr=document.createElement('div');fr.className='hb-pre';pre.parentNode.insertBefore(fr,pre);fr.appendChild(pre);fr.appendChild(b)}})(blocks[n]);
})();
(function(){
function trackOf(el){var box=el.closest('[data-hb-custom]');return box?box.querySelector('[data-hb-track]'):null}
function sync(track){var box=track.closest('[data-hb-custom]');if(!box)return;var end=track.scrollWidth-track.clientWidth-1;var ready=track.clientWidth>0;
var bs=box.querySelectorAll('button[data-hb-scroll]');for(var i=0;i<bs.length;i++){var b=bs[i];b.disabled=ready&&(b.getAttribute('data-hb-scroll')==='prev'?track.scrollLeft<=0:track.scrollLeft>=end)}}
document.addEventListener('click',function(e){var t=e.target;var b=t&&t.closest?t.closest('button[data-hb-scroll]'):null;var track=b?trackOf(b):null;if(!track)return;
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
track.scrollBy({left:(b.getAttribute('data-hb-scroll')==='prev'?-1:1)*track.clientWidth,behavior:reduce?'auto':'smooth'})});
document.addEventListener('scroll',function(e){var t=e.target;if(t&&t.matches&&t.matches('[data-hb-track]'))sync(t)},true);
var all=document.querySelectorAll('[data-hb-custom] [data-hb-track]');for(var n=0;n<all.length;n++)sync(all[n]);
})();
(function(){document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.hb-fold-toggle');if(!b)return;var f=b.parentElement,open=f.hasAttribute('data-folded');if(open)f.removeAttribute('data-folded');else f.setAttribute('data-folded','');b.setAttribute('aria-expanded',String(open));b.textContent=open?'Hide code':'View code'})})();
