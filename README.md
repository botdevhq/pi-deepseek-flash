# pi-deepseek-flash

Suffix-only thinking steering for **DeepSeek-V4.1-Flash** in [`pi`](https://github.com/earendil-works/pi) and **T3 Code** (when running via the `pi` provider).

## Install (`pi` / T3 Code)

```sh
pi install git:github.com/botdevhq/pi-deepseek-flash@v1.1.0
```

Reload `pi` after installing. No `pi` fork required.

## What Our Benchmarks Actually Showed (305 Real Coding Problems, 2,662 Runs)

We tested this plugin on 148 LiveCodeBench Hard problems (single-turn `strict` mode) and 157 gold-verified non-trivial SWE-bench Verified GitHub issues (multi-turn `agent` mode across 3 seeds, plus a head-to-head against DeepSeek's native `reasoning_effort: "medium"`). Full results live at [bot.dev/local/deepseek-prompting](https://bot.dev/local/deepseek-prompting).

- **One-shot hard coding (`strict` mode):** Bilingual held up with zero measured drop and edged out stock within noise (`87.2%` vs `83.8%`, `+3.4 pp`, `p = 0.18`, `0` wrong-answer losses, `1.32x` faster at a 24K cap; `93.2%` vs `91.2%`, `+2.0 pp`, `p = 0.45`, `1.18x` faster at a 65K cap) while cutting thinking tokens 24% to 27%.
- **Multi-turn repo debugging (`agent` mode):** Under a tight 25-turn cap, `agent` mode tied stock (`72.6%` vs `71.3%`) while running `1.63x` faster (`-45%` cost). With generous turns (50-turn cap, 314 paired runs across 2 seeds), cutting thinking sits on roughly the same tradeoff line whether you use this prompt (`76.8%` vs stock `82.5%`, `-5.7 pp`, `p = 0.0021`, `1.87x` faster, `-48%` cost) or DeepSeek's native `reasoning_effort: "medium"` with zero prompt changes (`79.0%` vs `82.5%`, `-3.5 pp`, `p = 0.043`, `1.43x` faster, `-29%` cost).
- **Practical rule:** Leave `agent` mode on for fast everyday sessions and tight turn budgets. Use `/ds-mode off` at `high` effort when digging into hard multi-hour bugs where every percentage point matters.
- **Zero Chinese leakage:** Across all 2,662 real-world coding runs (plus our earlier Cloud and local studies), zero prompt-induced Chinese characters appeared in generated code or patches.

## Not Using `pi`? Let Your Coding Agent Test and Port It

This plugin is ~160 lines of dependency-free TypeScript (`extensions/deepseek-steering.ts`). If you use Cursor, Cline, OpenCode, Codex, Claude Code, Continue, or Open WebUI, paste this prompt into your agent:

```text
Read https://bot.dev/local/deepseek-prompting.md and https://github.com/botdevhq/pi-deepseek-flash/blob/main/extensions/deepseek-steering.ts, inspect my current AI coding setup, and help me run a quick A/B test on 1 or 2 real tasks from my own repo (stock vs steered) before changing anything. If it helps, port the suffix-only steering cleanly with an easy off toggle and zero system-prompt changes. Preview all edits first and never ask for my API key in chat.
```

## What It Does

- Activates only when the active model ID matches DeepSeek-V4.1-Flash (`deepseek-flash`, `deepseek-v4-flash`, `deepseek-v4.1-flash`, or `ds1214`). Claude, GPT, Gemini, and other models are untouched.
- Appends the steering suffix to the latest user turn via `pi`'s `context` hook right before sending to the model, keeping saved chat history clean and leaving your system prompt unchanged in `agent`, `strict`, and `english` modes.
- Never reads, prints, stores, or transmits API keys or credentials.

## Modes (`/ds-mode`)

Switch modes live inside `pi` (or set `PI_DEEPSEEK_STEERING=<mode>`):

| Mode | System Prompt | Behavior | Best For |
|---|---|---|---|
| `agent` *(default)* | Unchanged | Bilingual thinking core, allows normal conversation and tool calls | Fast everyday `pi` and T3 Code sessions (`1.87x` faster, `-48%` cost) |
| `strict` | Unchanged | Canonical bilingual source-only suffix (`prompts/bilingual-strict.txt`) | One-shot hard coding (edged out stock on LiveCodeBench Hard, `-24%` to `-27%` thinking) |
| `english` | Unchanged | Pure-English "Reserve the answer" suffix, zero Chinese characters | Pure-English setups (`-21%` to `-30%` thinking on SWE-bench, milder tradeoff) |
| `3d` | Appended | Pure-English 10-line scene plan guard for giant WebGL/HTML builds | Giant procedural 3D scenes without Chinese |
| `off` | Unchanged | Completely disabled | Hard multi-hour bugs where max stock accuracy beats speed |

## Release Notes (v1.1.0)

- Upgraded `english` mode from the older system-prompt version to the suffix-only "Reserve the answer" prompt (zero system-prompt changes, zero Chinese characters).
- Added `deepseek-v4-flash` model ID matching.
- Renamed internal strict prompt file and export to `prompts/bilingual-strict.txt` and `STRICT_BILINGUAL_SUFFIX` (only affects custom code importing internal constants directly; normal `pi` plugin usage is unchanged).

## Disable or Remove

- Temporarily disable in session: `/ds-mode off`
- Uninstall permanently:
  ```sh
  pi remove git:github.com/botdevhq/pi-deepseek-flash@v1.1.0
  ```

## Test Locally

```sh
npm test
```

Full study, local M5 Ultra setup, and 3D Pagoda comparisons: [bot.dev/local/deepseek-prompting](https://bot.dev/local/deepseek-prompting) | [bot.dev/local](https://bot.dev/local)

Original token-minimization inspiration credit to `@CK2084`.
