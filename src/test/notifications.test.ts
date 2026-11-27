import { describe, expect, it } from "vitest";
import {
  DEMO_NOTIFICATIONS,
  NOTIFICATION_KINDS,
  NOTIFICATION_PREFERENCES,
  NOTIFICATION_TARGETS,
  bellNotifications,
  filterNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationSummary,
  notificationTime,
  unreadCount,
} from "@/lib/notifications";

describe("Notification inbox", () => {
  it("derives seeded alerts from the same lifecycle records the modules show", () => {
    expect(DEMO_NOTIFICATIONS.length).toBeGreaterThan(3);
    expect(DEMO_NOTIFICATIONS.every((n) => NOTIFICATION_KINDS.includes(n.kind))).toBe(true);
    expect(DEMO_NOTIFICATIONS.every((n) => NOTIFICATION_TARGETS.includes(n.target))).toBe(true);
    expect(DEMO_NOTIFICATIONS.filter((n) => n.kind === "Obligation").every((n) => Boolean(n.contractId))).toBe(true);
    expect(new Set(DEMO_NOTIFICATIONS.map((n) => n.id)).size).toBe(DEMO_NOTIFICATIONS.length);
  });

  it("marks one notification without touching the others", () => {
    const [target, next] = DEMO_NOTIFICATIONS;
    if (!target || !next) throw new Error("Seed needs at least two notifications");
    const updated = markNotificationRead(DEMO_NOTIFICATIONS, target.id);
    expect(updated.find((n) => n.id === target.id)?.read).toBe(true);
    expect(updated.find((n) => n.id === next.id)?.read).toBe(next.read);
    expect(updated.length).toBe(DEMO_NOTIFICATIONS.length);
  });

  it("clears the badge only when every channel is marked read", () => {
    expect(unreadCount(DEMO_NOTIFICATIONS)).toBeGreaterThan(0);
    expect(unreadCount(markAllNotificationsRead(DEMO_NOTIFICATIONS))).toBe(0);
  });

  it("hides a channel from the bell when the buyer mutes it", () => {
    const prefs = NOTIFICATION_KINDS.filter((k) => k !== "Renewal");
    const muted = bellNotifications(DEMO_NOTIFICATIONS, prefs);
    expect(muted.some((n) => n.kind === "Renewal")).toBe(false);
    expect(muted.length).toBe(DEMO_NOTIFICATIONS.filter((n) => n.kind !== "Renewal").length);
    expect(bellNotifications(DEMO_NOTIFICATIONS, [...NOTIFICATION_KINDS]).length).toBe(DEMO_NOTIFICATIONS.length);
  });

  it("filters the inbox by channel, unread state and search text", () => {
    const overdue = filterNotifications(DEMO_NOTIFICATIONS, { kind: "Obligation", unreadOnly: false, query: "" });
    expect(overdue.length).toBeGreaterThan(0);
    expect(overdue.every((n) => n.kind === "Obligation")).toBe(true);
    expect(filterNotifications(DEMO_NOTIFICATIONS, { kind: "All", unreadOnly: true, query: "" }).every((n) => !n.read)).toBe(true);
    const sample = overdue[0];
    if (!sample) throw new Error("No obligation notification seeded");
    const searched = filterNotifications(DEMO_NOTIFICATIONS, { kind: "All", unreadOnly: false, query: sample.contractId ?? "" });
    expect(searched.some((n) => n.id === sample.id)).toBe(true);
    expect(filterNotifications(DEMO_NOTIFICATIONS, { kind: "All", unreadOnly: false, query: "zzz-no-such-record" }).length).toBe(0);
  });

  it("reports unread, needs-action and weekly counts from one read model", () => {
    const summary = notificationSummary(DEMO_NOTIFICATIONS);
    expect(summary.total).toBe(DEMO_NOTIFICATIONS.length);
    expect(summary.unread).toBe(unreadCount(DEMO_NOTIFICATIONS));
    expect(summary.needsAction).toBe(DEMO_NOTIFICATIONS.filter((n) => !n.read && n.tone === "unfavorable").length);
    expect(summary.thisWeek).toBeLessThanOrEqual(summary.total);
  });

  it("labels ages against the fixed demo clock so server and browser agree", () => {
    const now = Date.parse("2026-10-19T09:00:00Z");
    expect(notificationTime("2026-10-19T08:59:00Z", now)).toBe("just now");
    expect(notificationTime("2026-10-19T08:30:00Z", now)).toBe("30m ago");
    expect(notificationTime("2026-10-19T08:00:00Z", now)).toBe("1h ago");
    expect(notificationTime("2026-10-16T09:00:00Z", now)).toBe("3d ago");
  });

  it("offers a preference for every channel so nothing is unmutable", () => {
    expect(NOTIFICATION_PREFERENCES.map((p) => p.kind).sort()).toEqual([...NOTIFICATION_KINDS].sort());
  });
});
