import { createHash } from 'node:crypto';

const GIB = 2 ** 30;
export const HEAVY_POLL_MS = 5000;

/** Estimates are reservations, never a process memory limit or permission to kill a job. */
export function commandProfile(argv) {
  const words = argv.map(String);
  if (/^(?:git|git\.exe)$/i.test(words[0] ?? '')) return { key: 'git', needBytes: GIB / 2 };
  if (words.some((word) => /structure-audit|working-docs-audit/.test(word))) return { key: 'audit', needBytes: GIB };
  if (words.some((word) => /^(?:build|dev)$/.test(word))) return { key: 'build', needBytes: 2.5 * GIB };
  if (words.some((word) => /^(?:check|typecheck)$/.test(word))) return { key: 'types', needBytes: 2 * GIB };
  if (words.some((word) => /vitest|^--test$|^test$/.test(word))) return { key: 'tests', needBytes: 1.5 * GIB };
  return { key: 'unknown', needBytes: 2.5 * GIB };
}

/** Which command a job is, in which directory. A digest, because command lines are never written to gate state. */
export function commandIdentity(argv, cwd) {
  return createHash('sha256').update(JSON.stringify([cwd, ...argv.map(String)])).digest('hex').slice(0, 24);
}

const TYPICAL_WINDOW_MS = 7 * 24 * 60 * 60_000;
const TYPICAL_MIN_COMMANDS = 5;
const GROWTH = 1.2;

/** The 90th percentile of the peaks of distinct recent commands of one category, or undefined with too few keyed ones. */
function typicalPeak(history, key, now) {
  const peaks = Object.values(history?.commands ?? {})
    .filter((entry) => entry?.key === key && entry.peakBytes > 0 && now - entry.seenAt <= TYPICAL_WINDOW_MS)
    .map((entry) => entry.peakBytes)
    .sort((a, b) => a - b);
  if (peaks.length < TYPICAL_MIN_COMMANDS) return undefined;
  return peaks[Math.ceil(0.9 * peaks.length) - 1];
}

/**
 * What this same command used before is known and stands first. Otherwise a declared need stands. A command never seen
 * is estimated from its category's typical command (90th percentile of recent distinct commands), never the category's
 * maximum: one outlier must not reserve the whole machine for every new command. Admission charges a holder that
 * outgrows its estimate at its live peak, so an underestimate cannot hide.
 */
export function estimateNeed(profile, history, declaredBytes, now = Date.now()) {
  if (declaredBytes !== undefined && (!Number.isFinite(declaredBytes) || declaredBytes <= 0)) throw new Error('need-gb must be a positive finite number');
  const own = history?.commands?.[profile.command]?.peakBytes;
  const observed = own ?? (declaredBytes === undefined ? typicalPeak(history, profile.key, now) ?? 0 : 0);
  return Math.max(declaredBytes ?? profile.needBytes, observed * GROWTH);
}

/** The oldest live ticket is the only candidate, even when two slots are empty. */
export function admission({ ticket, queue, holders, memory, needBytes, reserveBytes = GIB, maxSlots = 2, now = Date.now() }) {
  if (queue[0]?.id !== ticket.id) return { allowed: false, reason: 'waiting for an earlier ticket' };
  if (holders.length >= maxSlots) return { allowed: false, reason: 'all heavy slots are occupied' };
  if (![needBytes, reserveBytes, memory?.physicalAvailableBytes, memory?.commitAvailableBytes, memory?.sampledAt, now].every((value) => Number.isFinite(value) && value >= 0)) {
    return { allowed: false, reason: 'memory telemetry is unavailable' };
  }
  if (memory.sampledAt > now || now - memory.sampledAt > HEAVY_POLL_MS) return { allowed: false, reason: 'memory telemetry is stale or has a future timestamp' };
  if (holders.some((holder) => !Number.isFinite(holder.needBytes) || holder.needBytes <= 0)) return { allowed: false, reason: 'a holder has invalid reservation metadata' };
  // Private allocations are backed by the system commit limit (RAM plus pagefiles),
  // not necessarily resident RAM. Keep an immediate physical floor for responsiveness,
  // but reserve job peaks against commit so configured pagefile capacity is usable.
  // Retain full active reservations: sampled footprints cannot credit capacity.
  // A holder that outgrew its reservation is charged at its observed peak; reservations never shrink below needBytes.
  const commitPending = holders.reduce((total, holder) => total + Math.max(holder.needBytes, (holder.peakBytes ?? 0) * GROWTH), 0);
  if (memory.physicalAvailableBytes < reserveBytes) return { allowed: false, reason: 'insufficient physical headroom for the system reserve' };
  if (memory.commitAvailableBytes < reserveBytes + commitPending + needBytes) return { allowed: false, reason: 'insufficient system commit headroom for the reserved peak' };
  return { allowed: true, reason: 'peak reservation fits commit headroom and physical reserve is available' };
}
