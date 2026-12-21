import { describe, it, expect } from "vitest";
import { PROGRESS_MILESTONES, nextMilestone, milestoneMessage } from "./uploadAnnouncements";

describe("PROGRESS_MILESTONES", () => {
  it("is the ascending set of milestones to announce", () => {
    expect(PROGRESS_MILESTONES).toEqual([25, 50, 75, 100]);
  });
});

describe("nextMilestone", () => {
  it("returns null when progress has not reached the first milestone", () => {
    expect(nextMilestone(10, 0)).toBeNull();
  });

  it("returns null when progress has not advanced past the last announced milestone", () => {
    expect(nextMilestone(40, 25)).toBeNull();
  });

  it("returns the first milestone once progress reaches it", () => {
    expect(nextMilestone(25, 0)).toBe(25);
  });

  it("returns the highest newly reached milestone, skipping any in between", () => {
    expect(nextMilestone(80, 0)).toBe(75);
  });

  it("returns 100 once upload completes", () => {
    expect(nextMilestone(100, 75)).toBe(100);
  });

  it("returns null once every milestone has already been announced", () => {
    expect(nextMilestone(100, 100)).toBeNull();
  });
});

describe("milestoneMessage", () => {
  it("formats an in-progress milestone with the percentage", () => {
    expect(milestoneMessage("track.mp3", 50)).toBe("Uploading track.mp3, 50%");
  });

  it("formats the completion milestone without a percentage", () => {
    expect(milestoneMessage("track.mp3", 100)).toBe("track.mp3 fully uploaded, finishing up");
  });
});
