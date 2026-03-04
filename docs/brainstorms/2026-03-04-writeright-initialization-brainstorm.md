---
date: 2026-03-04
topic: writeright-initialization
---

# WriteRight Initialization Brainstorm

## What We're Building
An initial, testable foundation for a writing-first editor where non-technical users can collaborate with AI at project scope, not single-chat scope. This first slice focuses on the MVP path from the spec: project-as-folder, markdown editing experience, style-rule config, and AI-assisted paragraph diffs with accept/reject.

This sprint is intentionally foundation-heavy: establish clean core modules and a minimal desktop-ready UI shell that proves the interaction model without introducing advanced agent orchestration, memory learning systems, MCP federation, or full Git UX.

## Why This Approach
We compared three options:

1. Full Tauri + full UI from day one.
Pro: high fidelity to final product.
Con: high setup risk and slower iteration in an empty repo.

2. Core-domain-first with a thin UI shell (recommended).
Pro: fastest path to validated behavior and automated tests; easiest to evolve into Tauri UI.
Con: UI polish is intentionally limited in initialization.

3. Pure prototype UI with mocked logic.
Pro: quick demo.
Con: weak foundation, poor confidence, easy rewrite trap.

We choose option 2 to maximize learning velocity while keeping architecture aligned with the product vision.

## Key Decisions
- Build an editor foundation around project files, style rules, and paragraph-level diff operations: these are the highest-leverage MVP primitives.
- Keep content in plain markdown on disk with explicit project config files: zero lock-in is a core product principle.
- Start with single-agent workflow in UI, but design core APIs so multi-role agents can be added without breaking data structures.
- Use paragraph as the primary review unit for AI edits, matching writing workflows rather than code line-by-line workflows.
- Defer Git-branch UX, persistent memory learning, and MCP ecosystem integration until usage proves necessity.

## Open Questions
- None blocking initialization scope.

## Next Steps
`/prompts:workflows-plan` with this brainstorm as primary context, then execute the plan with tests.
