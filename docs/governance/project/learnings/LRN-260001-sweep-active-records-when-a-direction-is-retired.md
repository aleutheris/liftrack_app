# Learning Record: LRN-260001 `Sweep every active record when a direction is retired`

## 1. Context

- Date discovered: `2026-12-10`
- Discovered by: an independent review of EPIC-260009, requested by the repository owner
- Area: governance records (requirements, ADRs, ICRs, epics, the root README)
- Trigger: review

## 2. What Happened

EPIC-260009 retired the Crystord direction ([ADR-260009](../evolution/adr/ADR-260009.md)). Its success metric was "no active record
contradicts ADR-260009". The first pass put dated notes on REQ-FR-260001 to REQ-FR-260005 only. The review found active records that
still described Crystord with no note:

- five `Proposed` requirements: REQ-QR-260001, REQ-QR-260002, REQ-OR-260001, REQ-OR-260002 and REQ-CR-260002;
- ADR-260007, ICR-260005, ICR-260006 and EPIC-260007;
- the root `README.md`.

The archive task in EPIC-260011 could also never run, because nothing was assigned to clear the references those records hold.

## 3. Why It Happened

- The sweep followed the records ADR-260009 names, not a search of every active record.
- The coverage task checked links and indexes. Nothing checked the success metric itself.
- Files outside `docs/governance/` (the root README) were out of the sweep's sight.

## 4. Impact

- User impact: none; nothing was committed or built from the stale records.
- Delivery impact: one extra review round before EPIC-260009 could close.
- Quality impact: a later agent reading REQ-CR-260002 or the README would have been told Liftrack talks to Crystord Engine.

## 5. Prevention and Guardrails

- Preventive action 1: when a record is superseded or withdrawn, search every active record and the root README for its ID and for
  the names of what it retires, and note or re-point every hit.
- Preventive action 2: give each success metric of an epic a task that checks it.
- Verification signal: the coverage task lists the search it ran and its hits, each with a dated note.

## 6. What To Do Next Time

Search first, then edit. Run the search again after the edits, and have someone who did not make the change review it.

## 7. Cross-References

- Related epics / requirements: [EPIC-260009](../evolution/epics/EPIC-260009.md), [EPIC-260011](../evolution/epics/EPIC-260011.md)
- Related ADRs: [ADR-260009](../evolution/adr/ADR-260009.md)
- Related ICRs / contracts: N/A

## 8. Status

- Status: `Active`
- Superseded by: N/A
