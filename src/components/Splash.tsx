/**
 * The opening screen, like the first second of a film: a dark stage with a camera viewfinder, REC and a
 * running timecode (the production side) and a code tag (the dev side). The three blocks of the logo fly
 * in, a shutter flash, the name bounces in, then three curtains in the brand colours sweep over and lift
 * away to show the page. Shown when the website is opened or refreshed (not when clicking between pages); in the office and client portal only once per visit, so a refresh there is instant, never with "reduce motion", and it never
 * blocks clicks. Pure CSS plus a few lines of script, so it works before the app's JavaScript loads.
 */
export function Splash({ tagline }: { tagline: string }) {
  return (
    <>
      <script
        data-keep
        dangerouslySetInnerHTML={{
          __html: `var d=document.documentElement;d.classList.add('js');if('IntersectionObserver' in window)d.classList.add('io');var seen=window.name.indexOf('shoshi-splash')>-1;try{seen=seen||!!sessionStorage.getItem('shoshi-splash');sessionStorage.setItem('shoshi-splash','1')}catch(e){}try{if(!seen)window.name=(window.name+' shoshi-splash').trim()}catch(e){}try{var nv=performance.getEntriesByType('navigation')[0];var inside=document.referrer&&new URL(document.referrer).host===location.host;var app=/^\\/(admin|portal)(\\/|$)|\\/(admin|portal)[^\\/]*\\.html$/.test(location.pathname);if(!app&&((nv&&nv.type==='reload')||!inside))seen=false}catch(e){}if(seen||matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('nosplash');else{var t0=Date.now(),tc=setInterval(function(){var el=document.getElementById('sp-tc');if(!el)return;var f=Math.floor((Date.now()-t0)/40),p=function(n){return(n<10?'0':'')+n};el.textContent='00:00:'+p(Math.floor(f/25))+':'+p(f%25);var pc=document.getElementById('sp-pct');if(pc)pc.textContent=Math.min(100,Math.round((Date.now()-t0)/18))+'%'},40);setTimeout(function(){clearInterval(tc);d.classList.add('nosplash')},3100)}`,
        }}
      />
      <div id="splash" aria-hidden="true">
        <div className="sp-stage">
          <i className="sp-corner tl" /><i className="sp-corner tr" /><i className="sp-corner bl" /><i className="sp-corner br" />
          <div className="sp-rec"><b />REC</div>
          <div className="sp-tc" id="sp-tc" suppressHydrationWarning>00:00:00:00</div>
          <div className="sp-code">&lt;/&gt; shoshi.dev <span className="sp-build">build <b id="sp-pct" suppressHydrationWarning>0%</b></span></div>
          <div className="sp-meta">4K · 25FPS · ERBIL</div>
          <div className="sp-center">
            <div className="sp-logo">
              <i className="sp-glow" />
              <span className="sp-af"><i /><i /><i /><i /></span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-color.png" alt="" className="sp-part p1" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-color.png" alt="" className="sp-part p2" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-color.png" alt="" className="sp-part p3" />
              <i className="sp-flash" /><i className="sp-ring" />
            </div>
            <div className="sp-name">{"SHOSHI".split("").map((c, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{c}</span>)}</div>
            <div className="sp-tag">{tagline}</div>
            <div className="sp-bar"><i /><i /><i /></div>
          </div>
        </div>
        <i className="sp-shutter" />
        <i className="sp-panel a" /><i className="sp-panel b" /><i className="sp-panel c" />
      </div>
    </>
  );
}
