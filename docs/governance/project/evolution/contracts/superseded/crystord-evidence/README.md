# Backend Reference (vendored)

> **Moved here from `docs/backend/` on 2026-12-14** ([EPIC-260011](../../../epics/EPIC-260011.md)), beside the withdrawn contracts that cite it. Paths such as `docs/backend/schema.graphql` in older records mean this folder.

> **Historical since 2026-12-09.** Liftrack no longer consumes Crystord Engine ([ADR-260009](../../../adr/ADR-260009.md)). These files are kept as evidence for the withdrawn `crystord-graphql-contract`; nothing in Liftrack depends on them.

Liftrack consumes the **Crystord Engine** GraphQL API. This folder is a *vendored copy* of the
backend's own published contract material, taken so that Liftrack stays self-contained: the
`crystord_engine/` symlink at the repository root is temporary and must not be a build- or
review-time dependency.

| File | Source | Taken from schema |
| --- | --- | --- |
| `backend-user-guide.md` | `crystord_engine/docs/user-guide.md` | `9.3.0` |
| `schema.graphql` | `crystord_engine/crystord_server/schema.graphql` | `9.3.0` |

**These files are read-only here.** They are evidence, not authority: the authority is the running
backend, confirmed with the `schemaInfo` query. Never edit them to reflect a wanted behavior —
refresh them from the backend repository when Liftrack adopts a newer schema version, and record
the adoption per `docs/governance/project/evolution/contracts/crystord-graphql-contract.md`.
