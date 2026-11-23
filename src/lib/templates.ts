import type { Role } from "@prisma/client";
import { k } from "./admin-dict";

/** The usual steps for each kind of project. `at` is how far along the timeline the step is due (0 = start, 1 = due date). */
type Step = { title: string; role: Role; at: number; checklist?: string[] };

export const PROJECT_PLANS: Record<string, Step[]> = {
  video: [
    { title: k("Brief call and shot list"), role: "MANAGER", at: 0.05 },
    { title: k("Shoot day"), role: "VIDEOGRAPHER", at: 0.3, checklist: [k("Batteries charged"), k("Memory cards empty"), k("Gear booked"), k("Client sent the get-ready list")] },
    { title: k("First cut"), role: "EDITOR", at: 0.6 },
    { title: k("Colour and sound"), role: "EDITOR", at: 0.75 },
    { title: k("Send to the client for review"), role: "MANAGER", at: 0.85 },
    { title: k("Final export and delivery"), role: "EDITOR", at: 1 },
  ],
  montage: [
    { title: k("Collect footage and music"), role: "EDITOR", at: 0.1 },
    { title: k("First cut"), role: "EDITOR", at: 0.45 },
    { title: k("Send to the client for review"), role: "MANAGER", at: 0.7 },
    { title: k("Final export and delivery"), role: "EDITOR", at: 1 },
  ],
  design: [
    { title: k("Brief and mood board"), role: "DESIGNER", at: 0.1 },
    { title: k("First ideas"), role: "DESIGNER", at: 0.45 },
    { title: k("Send to the client for review"), role: "MANAGER", at: 0.65 },
    { title: k("Final files and brand kit"), role: "DESIGNER", at: 1, checklist: [k("PNG and PDF"), k("Social sizes"), k("Fonts and colours in the brand kit")] },
  ],
  web: [
    { title: k("Plan pages and content"), role: "MANAGER", at: 0.05 },
    { title: k("Design the pages"), role: "DESIGNER", at: 0.25 },
    { title: k("Build the website"), role: "DEVELOPER", at: 0.65 },
    { title: k("Test on phones"), role: "DEVELOPER", at: 0.85, checklist: [k("iPhone"), k("Android"), k("Kurdish and Arabic right-to-left"), k("Speed check")] },
    { title: k("Go live"), role: "DEVELOPER", at: 1 },
  ],
  app: [
    { title: k("Plan the screens"), role: "MANAGER", at: 0.05 },
    { title: k("Design the screens"), role: "DESIGNER", at: 0.25 },
    { title: k("Build the app"), role: "DEVELOPER", at: 0.65 },
    { title: k("Test on phones"), role: "DEVELOPER", at: 0.85, checklist: [k("iPhone"), k("Android"), k("Kurdish and Arabic right-to-left"), k("Speed check")] },
    { title: k("Publish to the app stores"), role: "DEVELOPER", at: 1 },
  ],
  system: [
    { title: k("Write down what the client needs"), role: "MANAGER", at: 0.05 },
    { title: k("Database and screens"), role: "DEVELOPER", at: 0.35 },
    { title: k("Build the system"), role: "DEVELOPER", at: 0.7 },
    { title: k("Train the client's staff"), role: "DEVELOPER", at: 0.9 },
    { title: k("Go live"), role: "DEVELOPER", at: 1 },
  ],
  hardware: [
    { title: k("Site visit and parts list"), role: "DEVELOPER", at: 0.05 },
    { title: k("Order the parts"), role: "MANAGER", at: 0.15 },
    { title: k("Build and program"), role: "DEVELOPER", at: 0.6 },
    { title: k("Install on site"), role: "DEVELOPER", at: 0.9 },
    { title: k("Handover and training"), role: "MANAGER", at: 1 },
  ],
};

/**
 * Dated tasks for a new project. Due dates are spread between the start and the due date (two weeks if
 * none), at 5 PM, and a step that lands on a Friday moves to Thursday.
 */
export function planTasks(service: string, start: Date, due?: Date | null) {
  const steps = PROJECT_PLANS[service] ?? PROJECT_PLANS.video;
  const end = due && due > start ? due : new Date(start.getTime() + 14 * 864e5);
  const span = end.getTime() - start.getTime();
  return steps.map((s) => {
    const d = new Date(start.getTime() + span * s.at);
    d.setHours(17, 0, 0, 0);
    if (d.getDay() === 5) d.setDate(d.getDate() - 1);
    if (d < start) d.setTime(start.getTime());
    return { title: s.title, role: s.role, dueAt: d, checklist: s.checklist ?? null };
  });
}
