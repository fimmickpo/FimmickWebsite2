/**
 * Long Animation Frame blocking: the sum of blockingDuration of long-animation-frame entries that start
 * at or after FCP (and before `end`, when given). Unlike Long Tasks, LoAF includes rendering-update work
 * such as a font-swap relayout, so it does not depend on which task the relayout happens to land in.
 */
export function loafBlockingAfter(entries, fcp, end = Infinity) {
  return entries.filter((e) => e.startTime >= fcp && e.startTime < end).reduce((t, e) => t + e.blockingDuration, 0);
}
