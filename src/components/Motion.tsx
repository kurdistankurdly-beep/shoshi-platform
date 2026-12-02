/**
 * Small motion helper for the whole site and app (no library): things with the class "reveal" slide in
 * when they scroll into view (a "--d" style sets a delay for a staggered row). It works both ways: a
 * section that leaves the screen is reset, so it comes in again from below when scrolling down and from
 * above when scrolling back up. The header gets a shadow once the page scrolls, and the back-to-top
 * button shows how far down the page you are. Office tables with 3 or more columns are labelled so that
 * on a phone each row shows as a small card (see table[data-cards] in globals.css). Also: the thin progress bar at the top, the slow parallax of the hero
 * shapes, the running camera timecode, and the 3D tilt of cards under the mouse. Content stays visible
 * and usable if this script does not run, and "reduce motion" turns the extras off.
 */
export function Motion() {
  return (
    <script
      data-keep
      dangerouslySetInnerHTML={{
        __html: `(function(){try{var tq=0;function lab(){tq=0;var ts=document.querySelectorAll('table.tbl');for(var i=0;i<ts.length;i++){var t=ts[i];if(t.hasAttribute('data-flat'))continue;var hs=t.querySelectorAll('thead th'),L=[];for(var j=0;j<hs.length;j++){for(var k=0;k<(hs[j].colSpan||1);k++)L.push(hs[j].textContent.trim())}if(L.length<3)continue;if(!t.hasAttribute('data-cards'))t.setAttribute('data-cards','');var rs=t.querySelectorAll('tbody tr,tfoot tr');for(var r=0;r<rs.length;r++){var x=0,cs=rs[r].children;for(var q=0;q<cs.length;q++){var c=cs[q];if(L[x]&&c.getAttribute('data-label')!==L[x])c.setAttribute('data-label',L[x]);x+=c.colSpan||1}}}}lab();new MutationObserver(function(){if(!tq)tq=requestAnimationFrame(lab)}).observe(document.body,{childList:true,subtree:true})}catch(e){}})();
(function(){try{var d=document.documentElement;if(!('IntersectionObserver' in window))return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){var t=e.target;if(e.isIntersecting){t.classList.add('in')}else{if(e.boundingClientRect.top<0)t.setAttribute('data-up','');else t.removeAttribute('data-up');t.classList.remove('in')}})},{rootMargin:'0px 0px -6% 0px',threshold:0});
function scan(){var n=document.querySelectorAll('.reveal:not(.in):not([data-io])');for(var i=0;i<n.length;i++){n[i].setAttribute('data-io','');io.observe(n[i])}}
scan();d.classList.add('io-ok');new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('.menu a');if(a){var m=a.closest('details');if(m)m.removeAttribute('open')}var tt=e.target&&e.target.closest&&e.target.closest('#to-top');if(tt){e.preventDefault();scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}});
var calm=matchMedia('(prefers-reduced-motion: reduce)').matches,tk=0,ly=window.scrollY;
function sc(){tk=0;var y=window.scrollY,h=document.documentElement.scrollHeight-innerHeight;d.classList.toggle('scrolled',y>8);
var mo=document.querySelector('details.menu[open]');if(Math.abs(y-ly)>6){d.classList.toggle('head-up',y>ly&&y>240&&!mo);ly=y}
var pr=h>0?Math.min(1,y/h).toFixed(4):'0',bar=document.getElementById('sprog'),up=document.getElementById('to-top');if(bar)bar.style.setProperty('--p',pr);if(up)up.style.setProperty('--p',pr);d.classList.toggle('past',y>innerHeight*.9);
if(!calm){var px=document.querySelectorAll('[data-parallax]');for(var i=0;i<px.length;i++)px[i].style.setProperty('--sy',Math.min(y,1200))}}
sc();addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(sc)},{passive:true});addEventListener('resize',sc);
if(!calm){var cio=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var el=e.target,n=+el.getAttribute('data-count'),s0=performance.now();if(!(n>0))return;el.textContent='0';(function st(t){var k=Math.min(1,(t-s0)/1100);el.textContent=String(Math.round(n*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(st)})(s0)})},{threshold:.4});
function cs(){var c=document.querySelectorAll('[data-count]:not([data-cio])');for(var i=0;i<c.length;i++){c[i].setAttribute('data-cio','');cio.observe(c[i])}}cs();new MutationObserver(cs).observe(document.body,{childList:true,subtree:true});
var t0=Date.now(),pd=function(n){return(n<10?'0':'')+n};setInterval(function(){var n=document.querySelectorAll('[data-timecode]');if(!n.length||document.hidden)return;var f=Math.floor((Date.now()-t0)/40),s=Math.floor(f/25),v=pd(Math.floor(s/3600))+':'+pd(Math.floor(s/60)%60)+':'+pd(s%60)+':'+pd(f%25);for(var i=0;i<n.length;i++)if(n[i].getBoundingClientRect().bottom>0)n[i].textContent=v},40);
if(matchMedia('(hover: hover) and (pointer: fine)').matches)document.addEventListener('pointermove',function(e){var c=e.target&&e.target.closest&&e.target.closest('.tilt3d');if(!c)return;var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');c.style.setProperty('--rx',((.5-y)*9).toFixed(2)+'deg');c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%')},{passive:true})}
}catch(e){}})();`,
      }}
    />
  );
}
