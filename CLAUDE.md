# CLAUDE.md — liftrack_app

This bay is liftrack's app: the web page the lifter opens on the phone, a thin client of the
engine's GraphQL API (`../liftrack_engine`). liftrack's crew builds it (`../liftrack_crew`, a copy
of `crew_guide`): the crew's rules govern every change here, and no work starts inside this bay.

What stays here is the app's own: its code, its tests, and its records in `docs/governance/project/`
(requirements, ADRs, contracts, interface changes, epics, learnings), each type with its index, in
the app's own format. Where each part is and how its checks run is in
`../liftrack_product/components.toml`.
