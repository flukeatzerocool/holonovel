// Checkpoint state encoding — gzip-base64 for on-disk checkpoint state
// (REQ-241d). Pure module: no State/manager imports and no filesystem access,
// so state.ts, novel-archive.ts, diagnostics.ts, and the harnesses share one
// contract.

import * as zlib from "node:zlib";

export const CHECKPOINT_STATE_ENCODING = "gzip-base64";

function fail(pointer: string, detail: string): never {
  throw new Error(`${pointer}: ${detail}`);
}

function decodeStrictBase64(value: string, pointer: string): Buffer {
  if (value.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    fail(pointer, "encoded state is not valid base64");
  }
  const buf = Buffer.from(value, "base64");
  if (buf.toString("base64") !== value) {
    fail(pointer, "encoded state is not valid base64");
  }
  return buf;
}

/** Encode one checkpoint state deterministically as gzip-base64. */
export function encodeCheckpointState(state: unknown): string {
  return zlib.gzipSync(Buffer.from(JSON.stringify(state), "utf-8")).toString("base64");
}

/**
 * Decode one checkpoint entry to its in-memory state object. Absent/null
 * `state_encoding` is a legacy raw object and returns unchanged. Any failure
 * names `pointer`.
 */
export function decodeCheckpointState(entry: any, pointer = "checkpoint.state"): any {
  const encoding = entry?.state_encoding;
  if (encoding === undefined || encoding === null) return entry?.state;
  if (encoding !== CHECKPOINT_STATE_ENCODING) {
    fail(pointer, `unsupported state_encoding '${String(encoding)}'`);
  }
  const raw = entry?.state;
  if (typeof raw !== "string") fail(pointer, "encoded state is not a string");
  const buf = decodeStrictBase64(raw, pointer);
  let json: string;
  try {
    json = zlib.gunzipSync(buf).toString("utf-8");
  } catch (error) {
    fail(pointer, `corrupt gzip payload (${(error as Error).message})`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    fail(pointer, "corrupt JSON payload");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    fail(pointer, "decoded checkpoint state is not an object");
  }
  return parsed;
}

/** Validate one checkpoint entry, returning the failure text or null. */
export function validateCheckpointEntry(entry: any, pointer = "checkpoint.state"): string | null {
  try {
    decodeCheckpointState(entry, pointer);
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

/** Map in-memory checkpoints to their on-disk encoded shape, preserving metadata. */
export function encodeCheckpointsForDisk(checkpoints: any[]): any[] {
  return (checkpoints ?? []).map((checkpoint) => ({
    ...checkpoint,
    state: encodeCheckpointState(checkpoint?.state ?? {}),
    state_encoding: CHECKPOINT_STATE_ENCODING,
  }));
}

/**
 * Decode every checkpoint from a load or import payload. The returned entries
 * carry decoded object states and no `state_encoding` key. Failures are loud,
 * naming `checkpoints[<i>].state` and the save path (or import payload).
 */
export function decodeCheckpointsForLoad(
  checkpoints: any[],
  basePointer = "checkpoints",
  savePath?: string,
  slug?: string,
): any[] {
  return (checkpoints ?? []).map((entry, index) => {
    const pointer = `${basePointer}[${index}].state`;
    const encoding = entry?.state_encoding;
    let decoded: any;
    try {
      decoded = decodeCheckpointState(entry, pointer);
    } catch (error) {
      const rawDetail = (error as Error).message;
      const detail = rawDetail.startsWith(`${pointer}: `) ? rawDetail.slice(pointer.length + 2) : rawDetail;
      const novelLabel = slug ?? "(unknown)";
      const location = savePath
        ? `Novel '${novelLabel}' checkpoint ${pointer} (${detail}); save path: ${savePath}`
        : `Novel '${novelLabel}' import payload ${pointer} (${detail})`;
      throw new Error(`[ERROR] [STATE_CONFLICT] ${location}`);
    }
    if (encoding === undefined || encoding === null) return { ...entry };
    const { state_encoding: _discard, ...rest } = entry;
    return { ...rest, state: decoded };
  });
}

/** UTF-8 byte length of the encoded checkpoint array as stored in the save. */
export function checkpointStorageBytes(checkpoints: any[]): number {
  return Buffer.byteLength(JSON.stringify(encodeCheckpointsForDisk(checkpoints ?? [])), "utf-8");
}
