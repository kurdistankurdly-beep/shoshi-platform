import { getDict } from "@/lib/i18n";
import { ContactForm } from "./ContactForm";

export const metadata = { title: "Contact", description: "Call, WhatsApp or write to Shoshi in Erbil. We answer within one working day." };

export default async function Contact() {
  const { t } = await getDict();
  const m = t.more;
  return (
    <div className="grid gap-8 py-8 md:grid-cols-[1.3fr_1fr]">
      <div>
        <h1 className="text-4xl font-black">{m.contactTitle}</h1>
        <p className="mb-6 mt-2 text-ink-2">{m.contactP}</p>
        <ContactForm m={m} prod={t.nav.production} dev={t.nav.dev} />
      </div>
      <aside className="flex flex-col gap-4">
        <div className="card">
          <h2 className="card-title">WhatsApp</h2>
          <a className="btn-o w-full justify-center" href="https://wa.me/9647500000000" dir="ltr">+964 750 000 0000</a>
        </div>
        <div className="card">
          <h2 className="card-title">{m.visit}</h2>
          <p>Erbil, Kurdistan Region</p>
          <p className="text-ink-2">{m.hours}</p>
          <p className="mt-2" dir="ltr"><a className="font-semibold text-teal-d" href="mailto:hello@shoshi.iq">hello@shoshi.iq</a></p>
        </div>
      </aside>
    </div>
  );
}
