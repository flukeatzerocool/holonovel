#!/usr/bin/env npx tsx
/**
 * briefing.ts — shared badge-briefing reader for the spawn-based harnesses.
 *
 * Purpose: one implementation of the `prompts/get badge_briefing` round trip so
 * the narrative and graph harnesses cannot drift. [informational]
 *
 * Exit codes: none — pure helper; the harnesses own the exit contract.
 */

type Send = (proc: any, msg: any) => Promise<any>;

export async function readBriefing(send: Send, proc: any): Promise<string> {
  const response = await send(proc, { method: "prompts/get", params: { name: "badge_briefing", arguments: {} } });
  if (response.error) throw new Error(`RPC error: ${JSON.stringify(response.error)}`);
  const messages = response.result?.messages ?? [];
  return messages.map((message: any) => message?.content?.text ?? "").join("\n");
}
