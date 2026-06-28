// Multi-source job discovery has moved to agent/discovery.ts.
// This file now re-exports for backward compatibility during transition.
// New provider adapters live under lib/ (e.g. fetchJobsFromAdzuna).
// Direct usage of this module will be removed after callers are updated.

export { discoverJobs } from "./discovery";
