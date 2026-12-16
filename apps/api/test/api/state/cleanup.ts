import { onTestFinished } from "vitest";

export interface CleanupStack {
  push(label: string, fn: () => Promise<void>): void;
  run(): Promise<void>;
}

/** LIFO undo stack: children are removed before the parents they reference. */
export function createCleanupStack(): CleanupStack {
  const steps: { label: string; fn: () => Promise<void> }[] = [];
  return {
    push(label, fn) {
      steps.push({ label, fn });
    },
    async run() {
      const errors: unknown[] = [];
      const failed: string[] = [];
      for (let step = steps.pop(); step; step = steps.pop()) {
        try {
          await step.fn();
        } catch (error) {
          failed.push(step.label);
          errors.push(error);
        }
      }
      if (errors.length) throw new AggregateError(errors, `Cleanup failed: ${failed.join(", ")}`);
    },
  };
}

let active: CleanupStack | undefined;

/**
 * Register an undo step for state the current test created. The first call in
 * a test opens the test's stack and hooks it to onTestFinished, so it runs even
 * when the test fails, and a failing step fails the test. Tests in one file run
 * sequentially (no describe.concurrent).
 */
export function registerCleanup(label: string, fn: () => Promise<void>): void {
  if (!active) {
    const stack = createCleanupStack();
    active = stack;
    onTestFinished(async () => {
      active = undefined;
      await stack.run();
    });
  }
  active.push(label, fn);
}
