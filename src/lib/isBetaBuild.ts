// Beta build detection based on deploy hostname.
// Beta hosts start with `nexus-drift-beta`, production hosts with `nexus-drift.`.
// `import.meta.env.DEV` also counts so `npm run dev` still shows the marker.
export function isBetaBuild(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window === "undefined") return false;
  return window.location.hostname.startsWith("nexus-drift-beta");
}
