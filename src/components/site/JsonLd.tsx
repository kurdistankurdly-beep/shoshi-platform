/** Structured data for Google (business details, questions and answers, prices). */
export function JsonLd({ data }: { data: object }) {
  // "<" is escaped so text from the database can never close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
