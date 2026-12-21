import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import deepseekSteeringExtension, {
  AGENT_SAFE_SUFFIX,
  ENGLISH_RESERVE_SUFFIX,
  STRICT_BILINGUAL_SUFFIX,
  isSupportedDeepSeekModel,
} from "../extensions/deepseek-steering.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));

function makeFakePi() {
  const handlers = new Map();
  const commands = new Map();
  const pi = {
    on(event, fn) {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event).push(fn);
    },
    registerCommand(name, opts) {
      commands.set(name, opts);
    },
  };
  deepseekSteeringExtension(pi);
  return { handlers, commands };
}

test("strict bilingual suffix matches canonical prompts/bilingual-strict.txt byte-for-byte", () => {
  const expected = readFileSync(join(__dirname, "..", "prompts", "bilingual-strict.txt"), "utf-8").trim();
  assert.equal(STRICT_BILINGUAL_SUFFIX, expected);
  assert.ok(STRICT_BILINGUAL_SUFFIX.includes("极简思考，禁止循环和重复验证，确定方案后立即输出干净完整的代码。"));
});

test("detects supported DeepSeek-V4.1-Flash models via pi 1.10 ctx.model", () => {
  assert.equal(isSupportedDeepSeekModel({ model: { id: "deepseek-flash", provider: "deepseek" } }), true);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "deepseek-v4-flash", provider: "deepseek" } }), true);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "botdev-ds1214-256gb-v3", provider: "botdev-local" } }), true);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "/models/botdev-ds1214-256gb-v3", provider: "local" } }), true);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "DeepSeek-V4.1-Flash-1214" } }), true);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "claude-sonnet-4-5", provider: "anthropic" } }), false);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "gpt-5", provider: "openai" } }), false);
  assert.equal(isSupportedDeepSeekModel({ model: { id: "deepseek-chat", provider: "deepseek" } }), false);
});

test("default agent mode appends to latest user message without modifying system prompt", () => {
  const { handlers } = makeFakePi();
  const ctx = { model: { id: "deepseek-flash", provider: "deepseek" } };

  const beforeRes = handlers.get("before_agent_start")[0]({ systemPrompt: "You are pi." }, ctx);
  assert.equal(beforeRes, undefined, "agent mode must leave system prompt untouched");

  const msgs = [
    { role: "user", content: "First question" },
    { role: "assistant", content: "First answer" },
    { role: "user", content: [{ type: "text", text: "Fix the bug in auth.rs" }] },
  ];
  const ctxRes = handlers.get("context")[0]({ messages: msgs }, ctx);
  assert.ok(ctxRes && Array.isArray(ctxRes.messages));
  assert.equal(ctxRes.messages[0].content, "First question", "earlier user turns stay untouched");
  assert.ok(ctxRes.messages[2].content[0].text.endsWith(AGENT_SAFE_SUFFIX));

  // Idempotent on second pass
  const ctxRes2 = handlers.get("context")[0]({ messages: ctxRes.messages }, ctx);
  const count = ctxRes2.messages[2].content[0].text.split(AGENT_SAFE_SUFFIX).length - 1;
  assert.equal(count, 1, "must not duplicate suffix");
});

test("english mode uses suffix-only Reserve prompt with zero Chinese characters and zero system prompt changes", () => {
  const { handlers, commands } = makeFakePi();
  const ctx = { model: { id: "deepseek-v4.1-flash-1214" }, ui: { notify: () => {} } };

  commands.get("ds-mode").handler("english", ctx);
  assert.equal(handlers.get("before_agent_start")[0]({ systemPrompt: "You are pi." }, ctx), undefined);
  const res = handlers.get("context")[0]({ messages: [{ role: "user", content: "Fix parser bug" }] }, ctx);
  assert.ok(res.messages[0].content.endsWith(ENGLISH_RESERVE_SUFFIX));
  assert.equal(/[\u3400-\u9fff]/.test(ENGLISH_RESERVE_SUFFIX), false);
});

test("leaves non-DeepSeek models untouched", () => {
  const { handlers } = makeFakePi();
  const ctx = { model: { id: "claude-sonnet-4", provider: "anthropic" } };
  const msgs = [{ role: "user", content: "Hello" }];
  assert.equal(handlers.get("context")[0]({ messages: msgs }, ctx), undefined);
});

test("/ds-mode switches between strict and off cleanly", () => {
  const { handlers, commands } = makeFakePi();
  const notes = [];
  const ctx = {
    model: { id: "deepseek-flash" },
    ui: { notify: (msg) => notes.push(msg) },
  };

  commands.get("ds-mode").handler("strict", ctx);
  const strictRes = handlers.get("context")[0]({ messages: [{ role: "user", content: "Build WAL" }] }, ctx);
  assert.ok(strictRes.messages[0].content.endsWith(STRICT_BILINGUAL_SUFFIX));
  assert.equal(handlers.get("before_agent_start")[0]({ systemPrompt: "You are pi." }, ctx), undefined);

  commands.get("ds-mode").handler("off", ctx);
  assert.equal(handlers.get("context")[0]({ messages: [{ role: "user", content: "Build WAL" }] }, ctx), undefined);
  assert.equal(notes.length, 2);
});
