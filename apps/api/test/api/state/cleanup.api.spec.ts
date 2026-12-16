import { describe, expect, onTestFinished, test } from "vitest";
import { createCleanupStack, registerCleanup } from "@test/api/state/cleanup";

// Source of truth for docs/test-cases/platform/cleanup.md
describe("cleanup stack", () => {
  test("CLN-01: runs the undo steps last-in, first-out", async () => {
    const ran: string[] = [];
    const stack = createCleanupStack();
    for (const label of ["parent", "child", "grandchild"]) {
      stack.push(label, async () => {
        ran.push(label);
      });
    }

    await stack.run();

    expect(ran).toEqual(["grandchild", "child", "parent"]);
  });

  test("CLN-02: a failing step fails the run, is named, and the other steps still run", async () => {
    const ran: string[] = [];
    const stack = createCleanupStack();
    stack.push("first", async () => {
      ran.push("first");
    });
    stack.push("broken", async () => {
      throw new Error("boom");
    });
    stack.push("last", async () => {
      ran.push("last");
    });

    await expect(stack.run()).rejects.toThrow("Cleanup failed: broken");
    expect(ran).toEqual(["last", "first"]);
  });

  test("CLN-03: registerCleanup runs its steps after the test body", async () => {
    const ran: string[] = [];
    // onTestFinished hooks run in reverse order of registration, so this one,
    // registered before the cleanup stack opens, runs after it.
    onTestFinished(() => {
      expect(ran).toEqual(["body", "undo"]);
    });
    registerCleanup("undo", async () => {
      ran.push("undo");
    });

    ran.push("body");
  });
});
