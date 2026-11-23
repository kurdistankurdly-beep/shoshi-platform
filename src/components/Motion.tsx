/**
 * Small motion helper for the whole site and app (no library): things with the class "reveal" slide in
 * when they scroll into view (a "--d" style sets a delay for a staggered row), and the header gets a
 * shadow once the page scrolls. Content stays visible if this script does not run.
 */
export function Motion() {
  return (
    <script
      data-keep
      dangerouslySetInnerHTML={{
        __html: `(function(){try{var d=document.documentElement;if(!('IntersectionObserver' in window))return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px',threshold:0.06});
function scan(){var n=document.querySelectorAll('.reveal:not(.in):not([data-io])');for(var i=0;i<n.length;i++){n[i].setAttribute('data-io','');io.observe(n[i])}}
scan();d.classList.add('io-ok');new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('.menu a');if(a){var m=a.closest('details');if(m)m.removeAttribute('open')}});
function sc(){d.classList.toggle('scrolled',window.scrollY>8)}sc();addEventListener('scroll',sc,{passive:true});
}catch(e){}})();`,
      }}
    />
  );
}
