# Shop build — RUNBOOK for Claude Code

You are building the Clozzet Shop step by step. Instructions:

1. Read `/CLAUDE.md`, then `docs/shop/SPEC.md` (fully), then `docs/shop/PROGRESS.md`.
2. Pick the first prompt in PROGRESS.md whose status is `TODO`. Open its file in `docs/shop/prompts/` and execute it completely.
3. Before starting it, set its status to `IN PROGRESS` with the start time in PROGRESS.md.
4. When it is finished and verified (SPEC §11 Definition of done):
   - set the status to `DONE` with the finish time,
   - under it write: a 2–4 line summary, the list of changed files (or the commit hash), and the manual test steps,
   - commit with message `shop(NN): <title>`.
5. Then immediately continue with the next `TODO` prompt. Do not wait for confirmation between prompts.
6. STOP and set the status to `BLOCKED: <reason>` (and wait for the user) when:
   - a data write to an existing database needs approval (CLAUDE.md "Data changes"),
   - you need secrets or external information you don't have (bank credentials, Apple keys, etc.) — in that case finish everything that doesn't need it, mark the missing part clearly, then mark BLOCKED,
   - a build or verification fails and you cannot fix it within the prompt's scope.
7. Never skip a prompt, never change SPEC.md. If the spec is wrong or unclear, write the question under the prompt in PROGRESS.md (`QUESTION:`), choose the most reasonable option, and continue.
8. Keep PROGRESS.md always accurate — it is read by a monitor every 10 minutes.

Branch: work on `feat/shop`, created from `feat/ssr` (after the SSR work is merged or finished).
