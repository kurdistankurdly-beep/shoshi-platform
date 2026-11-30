/*
  A small note for English visitors whose phone is set to Kurdish or Arabic, offering the site
  in their language. It is plain markup plus a tiny script, so it also works on the static copy.
  Choosing presses the matching language button in the header; closing it hides it for good.
*/
const TEXT = {
  ku: { msg: "ئەم ماڵپەڕە بە کوردیش هەیە.", go: "بە کوردی ببینە", label: "کوردی" },
  ar: { msg: "الموقع متوفر بالعربية أيضاً.", go: "اعرضه بالعربية", label: "عربي" },
} as const;

export function LangHint({ locale }: { locale: string }) {
  if (locale !== "en") return null;
  return (
    <>
      <div id="lang-hint" hidden suppressHydrationWarning role="dialog" aria-live="polite" className="lang-hint fixed bottom-5 left-5 z-40 max-w-[calc(100vw-110px)] rounded-2xl border-2 border-ink bg-white p-3 ps-4 text-sm shadow-sm" dir="rtl">
        {(Object.keys(TEXT) as (keyof typeof TEXT)[]).map((k) => (
          <div key={k} data-l={k} hidden suppressHydrationWarning className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="font-semibold">{TEXT[k].msg}</span>
            <button type="button" data-go={TEXT[k].label} className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange">{TEXT[k].go}</button>
            <button type="button" data-x aria-label="Close" className="grid h-7 w-7 place-items-center rounded-full text-lg leading-none text-ink-2 hover:bg-panel">×</button>
          </div>
        ))}
      </div>
      <script
        data-keep
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var K='shoshi-lh';if(localStorage.getItem(K)||/(^|; )lang=/.test(document.cookie))return;var ls=navigator.languages||[navigator.language||''],l='';for(var i=0;i<ls.length&&!l;i++){var v=String(ls[i]).toLowerCase();if(/^en/.test(v))return;if(/^(ckb|ku|kmr|sdh)/.test(v))l='ku';else if(/^ar/.test(v))l='ar'}if(!l)return;var d=document.documentElement;setTimeout(function(){var b=document.getElementById('lang-hint');if(!b)return;var p=b.querySelector('[data-l="'+l+'"]');if(!p)return;p.hidden=false;b.hidden=false;b.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button');if(!t)return;try{localStorage.setItem(K,'1')}catch(x){}b.classList.add('out');setTimeout(function(){b.hidden=true},250);var g=t.getAttribute('data-go');if(!g)return;var s=document.querySelectorAll('[aria-label="Language"] > *');for(var j=0;j<s.length;j++)if(s[j].textContent.trim()===g){s[j].click();break}})},d.classList.contains('nosplash')?1400:3800)}catch(e){}})();`,
        }}
      />
    </>
  );
}
