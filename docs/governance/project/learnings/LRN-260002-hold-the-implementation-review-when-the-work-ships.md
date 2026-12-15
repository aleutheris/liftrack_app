# Learning Record: LRN-260002 `Hold the implementation review when the work ships`

## 1. Context

- Date discovered: `2026-12-10`
- Discovered by: an independent review of EPIC-260007, requested by the repository owner
- Area: epic lifecycle (the implementation-review gate) and delivery
- Trigger: review

## 2. What Happened

EPIC-260007's page shipped on 2026-09-24 and has been used since. The implementation review that closes an epic was never held, so
the epic stayed `Ready` with all 13 tasks `In Review` for about 11 weeks, at the top of the epic index. Meanwhile:

- its record went stale: it kept calling committed work "uncommitted", said "ICRs: n/a" after two ICRs were approved against it,
  and still described three workouts while the plan grew to 48, built by a generator that no task covers;
- every change went straight to `main` with no pull request and no recorded review of each task;
- changes to the content format took two routes: amendments to ADR-260008 (the groups file, the picture credits) and, later, ICRs
  (the sets guide, the light label).

The owner closed the epic on 2026-12-10, on the evidence of the checks passing on `main`.

## 3. Why It Happened

- One owner works alone and uses the page weekly, so the review felt optional once the page worked.
- Later work (new exercises, the generator, the rebuilt plans) was done as content commits and never added to an epic.
- The task table doubles as a commit log, and nothing prompts an update when a commit lands.

## 4. Impact

- User impact: none; the page worked throughout.
- Delivery impact: the index named replaced work as the top priority, and closing the epic cost a review round.
- Quality impact: the record could not be trusted to say what was committed or which ICRs applied.

## 5. Prevention and Guardrails

- Preventive action 1: when a task's commit lands, set its commit reference in the same change.
- Preventive action 2: when an epic's work is live, hold the implementation review within the week, or close it with a note saying
  the owner chose not to review.
- Preventive action 3: work that goes beyond an epic's tasks gets a task or a new epic before it starts.
- Verification signal: no `Ready` epic in the index has every task `In Review` for more than two weeks.

## 6. What To Do Next Time

At the end of each working session, compare the epic's task table with `git log`. When the last task lands, ask the owner for the
closing decision straight away.

## 7. Cross-References

- Related epics / requirements: [EPIC-260007](../evolution/epics/EPIC-260007.md), [EPIC-260011](../evolution/epics/EPIC-260011.md)
- Related ADRs: [ADR-260008](../evolution/adr/superseded/ADR-260008.md)
- Related ICRs / contracts: [ICR-260005](../evolution/icr/ICR-260005.md), [ICR-260006](../evolution/icr/ICR-260006.md)

## 8. Status

- Status: `Active`
- Superseded by: N/A
