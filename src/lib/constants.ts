import type { Role, Side, TaskStatus, LeadStage, InvoiceStatus, Priority, GoalStatus, ProjectStatus, PostStatus } from "@prisma/client";

export const ROLE_LABEL: Record<Role, string> = {
  OWNER: "Owner",
  MANAGER: "Manager",
  VIDEOGRAPHER: "Videographer",
  EDITOR: "Montage editor",
  DESIGNER: "Graphic designer",
  DEVELOPER: "Developer",
  CLIENT: "Client",
};

export const SIDE_LABEL: Record<Side, string> = { PRODUCTION: "Production", DEV: "Dev", BOTH: "Production + Dev" };

/** Project stages the client sees on their tracker. */
export const STAGES: Record<Side, string[]> = {
  PRODUCTION: ["Brief", "Shooting", "Editing", "Your review", "Delivered"],
  DEV: ["Plan", "Design", "Build", "Test", "Live"],
  BOTH: ["Brief", "Production", "Development", "Your review", "Delivered"],
};

export const SERVICES: { key: string; side: Side; label: string }[] = [
  { key: "video", side: "PRODUCTION", label: "Video shooting" },
  { key: "montage", side: "PRODUCTION", label: "Montage and editing" },
  { key: "design", side: "PRODUCTION", label: "Graphic design" },
  { key: "web", side: "DEV", label: "Website" },
  { key: "app", side: "DEV", label: "Mobile app" },
  { key: "system", side: "DEV", label: "Business system" },
  { key: "hardware", side: "DEV", label: "Hardware and IoT" },
];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = { BRIEF: "Brief", IN_PROGRESS: "In progress", REVIEW: "Client review", DELIVERED: "Delivered", CANCELLED: "Cancelled" };
export const POST_STATUS_LABEL: Record<PostStatus, string> = { PLANNED: "Planned", IN_DESIGN: "Being made", CLIENT_REVIEW: "Waiting for client", APPROVED: "Approved", PUBLISHED: "Published" };
export const POST_STATUS_PILL: Record<PostStatus, string> = { PLANNED: "pill-k", IN_DESIGN: "pill-t", CLIENT_REVIEW: "pill-y", APPROVED: "pill-g", PUBLISHED: "pill-o" };
export const PLATFORMS = ["instagram", "tiktok", "facebook", "youtube", "snapchat", "linkedin"];
export const POST_FORMATS = ["reel", "post", "carousel", "story", "video"];
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = { TODO: "To do", IN_PROGRESS: "In progress", DONE: "Done" };
export const PRIORITY_LABEL: Record<Priority, string> = { LOW: "Low", NORMAL: "Normal", HIGH: "High", URGENT: "Urgent" };
export const LEAD_STAGE_LABEL: Record<LeadStage, string> = {
  NEW: "New lead",
  QUOTE_SENT: "Quote sent",
  NEGOTIATING: "Negotiating",
  WON: "Won",
  LOST: "Lost",
};
export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: "Draft",
  SENT: "Sent",
  PAID: "Paid",
  OVERDUE: "Overdue",
  CANCELLED: "Cancelled",
};
export const GOAL_STATUS_LABEL: Record<GoalStatus, string> = {
  ON_TRACK: "On track",
  AT_RISK: "At risk",
  BEHIND: "Behind",
  DONE: "Done",
};

export const EXPENSE_CATEGORIES = ["salaries", "freelancers", "equipment", "rent", "software", "marketing", "transport", "other"] as const;
export const INCOME_CATEGORIES = ["package", "project", "other"] as const;
export const PAYMENT_METHODS = ["Cash", "FIB", "Qi Card", "ZainCash", "Bank transfer"] as const;

/** Daily checklist per role, shown on each person's board. */
export const DAILY_CHECKLIST: Partial<Record<Role, string[]>> = {
  VIDEOGRAPHER: ["Charge batteries and clear memory cards", "Check gear out in Equipment", "Upload footage before 8 PM", "Log hours on each shoot"],
  EDITOR: ["Back up project files", "Answer client review comments", "Export in every social size", "Log hours on each edit"],
  DESIGNER: ["Open the client's brand kit first", "Send drafts for internal review", "Upload finals to the client's Files", "Log hours on each design"],
  DEVELOPER: ["Pull latest code and run tests", "Update task status", "Deploy to staging and check", "Log hours on each task"],
  MANAGER: ["Check late tasks", "Assign new client ideas", "Send quotes", "Review today's deliveries"],
  OWNER: ["Check money to collect", "Approve quotes", "Review profit alerts", "Check team load"],
};
