# Test infrastructure: cleanup stack

Source of truth: `apps/api/test/api/state/cleanup.api.spec.ts`

| ID | Scenario | Expected |
|---|---|---|
| CLN-01 | Three undo steps | They run last-in, first-out |
| CLN-02 | The middle of three steps throws | The run fails naming that step; the other two still run |
| CLN-03 | A test registers an undo step | It runs after the test body has finished |
