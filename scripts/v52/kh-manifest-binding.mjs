import { createHash } from "node:crypto";

/** SHA-256 of the authorized manifest file bytes. A copied string is not this check. */
export const KH_MANIFEST_SHA256 = "3e2416858b7c80a20e4a879d9caf7125e5103a808bf31eb3bbfbb659dac56964";
export const KH_PIN_COUNT = 228;

const BIND_FIELDS = [
  "route",
  "field",
  "selector",
  "expectedCount",
  "before",
  "oldHash",
  "literal",
  "newHash",
  "runtime_baseline_id",
  "historical_selection_baseline_id_not_authority",
];

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Compare a pin document to the authorized manifest bytes.
 * A self-consistent literal and newHash are refused when they differ from the
 * manifest entry, even if the document still claims KH_MANIFEST_SHA256.
 * manifestBytes null means the manifest file is missing.
 */
export function manifestBindingFailures(pinDoc, manifestBytes) {
  if (manifestBytes == null) return ["kh authorized manifest missing"];
  const bytes = Buffer.isBuffer(manifestBytes) ? manifestBytes : Buffer.from(manifestBytes);
  if (sha256(bytes) !== KH_MANIFEST_SHA256) return ["kh authorized manifest bytes mismatch"];
  let manifest;
  try {
    manifest = JSON.parse(bytes.toString("utf8"));
  } catch {
    return ["kh authorized manifest is not JSON"];
  }
  const sourceEntries = Array.isArray(manifest.entries) ? manifest.entries : [];
  const failures = [];
  if (sourceEntries.length !== KH_PIN_COUNT) failures.push(`kh authorized manifest count ${sourceEntries.length} != ${KH_PIN_COUNT}`);
  const byId = new Map();
  for (const entry of sourceEntries) {
    if (!entry.target_id || byId.has(entry.target_id)) failures.push(`kh authorized manifest duplicate ${entry.target_id || "?"}`);
    byId.set(entry.target_id, entry);
  }
  const pins = Array.isArray(pinDoc?.entries) ? pinDoc.entries : [];
  if (pins.length !== KH_PIN_COUNT) failures.push(`kh metadata override count ${pins.length} != ${KH_PIN_COUNT}`);
  const seen = new Set();
  for (const pin of pins) {
    const src = byId.get(pin.target_id);
    if (!src) {
      failures.push(`unauthorized manifest target ${pin.target_id || "?"}`);
      continue;
    }
    if (seen.has(pin.target_id)) failures.push(`duplicate manifest target ${pin.target_id}`);
    seen.add(pin.target_id);
    for (const field of BIND_FIELDS) {
      if (pin[field] !== src[field]) failures.push(`unauthorized manifest ${field} ${pin.target_id}`);
    }
    if (pin.source_record !== src.source_identity?.record) failures.push(`unauthorized manifest source_record ${pin.target_id}`);
  }
  for (const entry of sourceEntries) {
    if (!seen.has(entry.target_id)) failures.push(`missing manifest target ${entry.target_id}`);
  }
  return failures;
}

/** Throw on the first binding failure. The returned map is the authorized pin set. */
export function authorizedPinMap(pinDoc, manifestBytes) {
  const failures = manifestBindingFailures(pinDoc, manifestBytes);
  if (failures.length) throw new Error(failures[0]);
  const map = new Map();
  for (const entry of pinDoc.entries) map.set(`${entry.route}\t${entry.field}`, entry);
  return map;
}
