import { z } from "zod";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.").refine((v) => {
  const parsed = new Date(`${v}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v;
}, "Use a real calendar date.");
export const lifecycleSchema = z.object({
  title: z.string().trim().min(1, "Contract name is required.").max(160),
  status: z.enum(["Draft", "In negotiation", "Awaiting approval", "Awaiting signature", "Active", "Expired", "Terminated"]),
  startDate: date,
  endDate: date,
  renewal: z.enum(["Automatic", "Manual", "None", "Unknown"]),
  noticeDays: z.number().int().min(0).max(730),
  renewalMonths: z.number().int().min(0).max(120),
  noticeSent: z.enum(["Not sent", "Sent", "Unknown"]),
  decision: z.enum(["Undecided", "Renew", "Renegotiate", "Exit"]),
  owner: z.string().trim().max(120),
  notes: z.string().trim().max(2000),
}).strict().refine((v) => v.endDate >= v.startDate, { message: "End date must be on or after start date.", path: ["endDate"] });
export type LifecycleInput = z.infer<typeof lifecycleSchema>;
export function lifecycleFacts(input: LifecycleInput, asOf: string) {
  const end = new Date(`${input.endDate}T00:00:00Z`);
  const deadline = new Date(end.getTime() - input.noticeDays * 86400000).toISOString().slice(0, 10);
  return {
    asOf,
    noticeDeadline: deadline,
    daysToExpiry: Math.round((end.getTime() - new Date(`${asOf}T00:00:00Z`).getTime()) / 86400000),
    daysToNoticeDeadline: Math.round((new Date(`${deadline}T00:00:00Z`).getTime() - new Date(`${asOf}T00:00:00Z`).getTime()) / 86400000),
    noticeAssumption: "Calendar days before end date; confirm against executed notice clause.",
  };
}