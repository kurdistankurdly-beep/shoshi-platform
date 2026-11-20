import { requireStaff } from "@/lib/auth";
import { PageHead } from "@/components/app/Shell";
import { Studio } from "@/components/studio/Studio";

export default async function StaffStudio() {
  await requireStaff();
  return (
    <>
      <PageHead title="Shoshi Studio" sub="Quick edits for the team. Download the result and upload it to a project." />
      <Studio brandColors={["#4bb8d0", "#e8622c", "#f5c842"]} />
    </>
  );
}
