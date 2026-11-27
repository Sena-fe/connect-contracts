import { describe, it, expect } from "vitest";
import { journeyProgress, journeyStatus, type JourneyStep } from "@/lib/contract-journey";
const s = (states: JourneyStep["state"][]): JourneyStep[] => (["request","draft","legal","negotiation","approval","signature","obligations","closed"] as const).map((key, i) => ({ key, label: key, state: states[i] ?? "todo", detail: "" }));
describe("journey progress", () => {
  it("counts skipped steps as done", () => {
    expect(journeyProgress(s(["skipped","skipped","skipped","skipped","skipped","done","current","todo"]))).toEqual({ done: 6, total: 8, pct: 75 });
  });
  it("starts at 0% and names the current step", () => {
    const steps = s(["current"]);
    expect(journeyProgress(steps).pct).toBe(0);
    expect(journeyStatus(s(["done","done","current"]))).toBe("In Legal");
  });
  it("reports Closed when close-out is done", () => {
    expect(journeyStatus(s(["done","done","done","done","done","done","done","done"]))).toBe("Closed");
  });
});
