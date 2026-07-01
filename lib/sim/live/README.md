# /lib/sim/live — resumable live-match simulator (milestone 6)

Deliberately empty for now (REPO_CHECKLIST.md "explicitly deferred").

This is where the stateful, pause/resume simulator and Server-Sent Events
transport for Maverick FC's own matches will live (GDD Section 6.4). The
batch engine in `../engine.ts` was written event-by-event so this module can
reuse it minute-by-minute: run N minutes, persist `Fixture.liveState`, apply
a substitution/tactic change, recompute team strength, continue.
