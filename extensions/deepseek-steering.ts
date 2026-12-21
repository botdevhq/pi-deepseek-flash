// pi-deepseek-flash: Suffix-only thinking steering extension for DeepSeek-V4.1-Flash
// Works in standalone pi CLI and T3 Code (when using the pi provider).
// Leaves your system prompt untouched in `agent`, `strict`, and `english` modes.
// Commands: /ds-mode agent (default) | strict | english | 3d | off

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type SteeringMode = "agent" | "strict" | "english" | "3d" | "off";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Canonical byte-for-byte tested bilingual one-shot source-only suffix.
export const STRICT_BILINGUAL_SUFFIX = readFileSync(
  join(__dirname, "..", "prompts", "bilingual-strict.txt"),
  "utf-8",
).trim();

// Interactive-safe default for pi and T3 Code agent sessions:
// Keeps the tested bilingual thinking core without forcing "return only the requested source",
// so normal chat, explanations, and tool calls work cleanly.
export const AGENT_SAFE_SUFFIX =
  "Thinking rules for this reply, which override any earlier guidance on reasoning depth: " +
  "keep internal thinking under 1500 tokens whatever the size of the output, decide each point once, " +
  "and start acting or writing as soon as the plan is workable. " +
  "极简思考，禁止循环和重复验证，确定方案后立即执行或输出干净完整的结果。" +
  "Keep all responses, code, and comments in English.";

// Suffix-only pure-English alternative ("Reserve the answer", zero system-prompt changes, zero Chinese characters).
export const ENGLISH_RESERVE_SUFFIX =
  "Protect the answer budget. Treat the first viable approach meeting the requirements as a deadline " +
  "to start writing or acting. In private, resolve only the single riskiest invariant and test one counterexample. " +
  "If you catch yourself restating a decision, stop thinking immediately. Reserve most of the remaining " +
  "completion for the full implementation. Prefer a complete compact solution over further optimization.";

export const PROFILES: Record<Exclude<SteeringMode, "off">, { system: string | null; suffix: string }> = {
  agent: {
    system: null,
    suffix: AGENT_SAFE_SUFFIX,
  },
  strict: {
    system: null,
    suffix: STRICT_BILINGUAL_SUFFIX,
  },
  english: {
    system: null,
    suffix: ENGLISH_RESERVE_SUFFIX,
  },
  "3d": {
    system:
      "Minimize thinking tokens. Reason only as much as necessary. " +
      "Do not loop, re-evaluate correct ideas, or generate long theoretical discussions. " +
      "Prefer action and verification over endless deliberation. " +
      "Be concise in both thinking and final response. Keep internal thinking under 1500 tokens. " +
      "For large procedural 3D/HTML scenes, NEVER pre-compute coordinates, geometry math, shaders, " +
      "or code lines in thinking: write at most a 10-line scene outline in thinking, then immediately " +
      "write the complete HTML/JS code.",
    suffix:
      "Keep reasoning to a brief 10-line scene plan without geometry math or draft code. " +
      "Start outputting the complete file immediately.",
  },
};

export function isSupportedDeepSeekModel(ctx: any): boolean {
  // pi 1.10 ExtensionContext exposes `ctx.model`; fall back to `ctx.getModel?.()` for compatibility.
  const model = ctx?.model ?? ctx?.getModel?.();
  if (!model) return false;
  const id = String(model.id ?? "").toLowerCase();
  const name = String(model.name ?? "").toLowerCase();
  const hay = `${id} ${name}`;
  return (
    hay.includes("deepseek-flash") ||
    hay.includes("deepseek-v4-flash") ||
    hay.includes("deepseek_v4_flash") ||
    hay.includes("deepseek-v4.1-flash") ||
    hay.includes("deepseek_v4.1_flash") ||
    hay.includes("ds1214")
  );
}

export function appendSuffixToUserMessage(msg: any, suffix: string): any {
  if (!msg || msg.role !== "user") return msg;
  if (typeof msg.content === "string") {
    if (msg.content.includes(suffix)) return msg;
    return { ...msg, content: `${msg.content.trimEnd()}\n\n${suffix}` };
  }
  if (Array.isArray(msg.content)) {
    const already = msg.content.some(
      (b: any) => b?.type === "text" && typeof b.text === "string" && b.text.includes(suffix),
    );
    if (already) return msg;
    const nextContent = msg.content.slice();
    let lastTextIdx = -1;
    for (let i = nextContent.length - 1; i >= 0; i -= 1) {
      if (nextContent[i]?.type === "text") {
        lastTextIdx = i;
        break;
      }
    }
    if (lastTextIdx >= 0) {
      nextContent[lastTextIdx] = {
        ...nextContent[lastTextIdx],
        text: `${String(nextContent[lastTextIdx].text).trimEnd()}\n\n${suffix}`,
      };
    } else {
      nextContent.push({ type: "text", text: suffix });
    }
    return { ...msg, content: nextContent };
  }
  return msg;
}

function parseMode(raw: string | undefined): SteeringMode {
  const val = (raw ?? "").trim().toLowerCase();
  if (val === "agent" || val === "strict" || val === "english" || val === "3d" || val === "off") {
    return val;
  }
  return "agent";
}

export default function deepseekSteeringExtension(pi: any): void {
  let mode: SteeringMode = parseMode(process.env.PI_DEEPSEEK_STEERING);

  pi.registerCommand("ds-mode", {
    description: "Switch DeepSeek-V4.1-Flash steering: agent (default) | strict | english | 3d | off",
    handler: (args: string, ctx: any) => {
      const next = (args || "").trim().toLowerCase();
      if (next === "agent" || next === "strict" || next === "english" || next === "3d" || next === "off") {
        mode = next;
        ctx?.ui?.notify?.(`DeepSeek steering mode set to: ${mode}`, "info");
      } else {
        ctx?.ui?.notify?.(
          `DeepSeek steering mode is '${mode}'. Use: /ds-mode agent | strict | english | 3d | off`,
          "info",
        );
      }
    },
  });

  // 1. Optional system prompt append (skipped in `agent`, `strict`, and `english` modes so system prompt stays unchanged).
  pi.on("before_agent_start", (event: any, ctx: any) => {
    if (mode === "off" || !isSupportedDeepSeekModel(ctx)) return;
    const profile = PROFILES[mode];
    if (!profile.system) return;
    if (typeof event?.systemPrompt !== "string" || event.systemPrompt.includes(profile.system)) return;
    return {
      systemPrompt: `${event.systemPrompt.trimEnd()}\n\n${profile.system}`,
    };
  });

  // 2. Append steering suffix to the latest user turn right before sending to DeepSeek.
  //    Using `context` modifies the outbound LLM payload without cluttering saved chat history.
  pi.on("context", (event: any, ctx: any) => {
    if (mode === "off" || !isSupportedDeepSeekModel(ctx)) return;
    const msgs = Array.isArray(event?.messages) ? event.messages.slice() : null;
    if (!msgs || msgs.length === 0) return;

    const profile = PROFILES[mode];
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i]?.role === "user") {
        msgs[i] = appendSuffixToUserMessage(msgs[i], profile.suffix);
        return { messages: msgs };
      }
    }
  });
}
