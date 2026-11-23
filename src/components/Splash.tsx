/**
 * The opening screen: the three blocks of the logo (teal S, orange H, yellow O/I) drop in one by one,
 * the name appears, then the screen lifts away. Shown once per visit (per browser tab), never with
 * "reduce motion", and it never blocks clicks. Pure CSS plus two lines of script, so it also works
 * before the app's JavaScript loads.
 */
export function Splash({ tagline }: { tagline: string }) {
  return (
    <>
      <script
        data-keep
        dangerouslySetInnerHTML={{
          __html: `var d=document.documentElement;d.classList.add('js');if('IntersectionObserver' in window)d.classList.add('io');var seen=window.name.indexOf('shoshi-splash')>-1;try{seen=seen||!!sessionStorage.getItem('shoshi-splash');sessionStorage.setItem('shoshi-splash','1')}catch(e){}try{if(!seen)window.name=(window.name+' shoshi-splash').trim()}catch(e){}if(seen||matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('nosplash');else setTimeout(function(){d.classList.add('nosplash')},2700);`,
        }}
      />
      <div id="splash" aria-hidden="true">
        <div className="splash-rail splash-rail-t" />
        <div className="splash-rail splash-rail-o" />
        <div className="splash-center">
          <div className="splash-logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-color.png" alt="" className="splash-part p1" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-color.png" alt="" className="splash-part p2" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-color.png" alt="" className="splash-part p3" />
          </div>
          <div className="splash-name">SHOSHI</div>
          <div className="splash-tag">{tagline}</div>
          <div className="splash-bar"><i /><i /><i /></div>
        </div>
      </div>
    </>
  );
}
