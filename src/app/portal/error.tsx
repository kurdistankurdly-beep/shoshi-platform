"use client";

const T = {
  en: { title: "Something went wrong", body: "Nothing was lost. Try again, and if it keeps happening tell the office.", retry: "Try again" },
  ku: { title: "هەڵەیەک ڕوویدا", body: "هیچ شتێک لەدەست نەچوو. دووبارە هەوڵ بدەرەوە، ئەگەر بەردەوام بوو بە نووسینگە بڵێ.", retry: "دووبارە هەوڵ بدە" },
  ar: { title: "حدث خطأ ما", body: "لم يضِع شيء. حاول مرة أخرى، وإذا تكرر الأمر أخبر المكتب.", retry: "حاول مرة أخرى" },
};

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = (typeof document !== "undefined" && document.cookie.match(/(?:^|; )lang=(en|ku|ar)/)?.[1]) || "en";
  const t = T[lang as keyof typeof T];
  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl border-[3px] border-dashed border-orange bg-white p-8 text-center">
      <h1 className="text-2xl font-black">{t.title}</h1>
      <p className="mt-2 text-ink-2">{t.body}{error.digest ? ` (${error.digest})` : ""}</p>
      <button onClick={reset} className="btn-o mt-5">{t.retry}</button>
    </div>
  );
}
