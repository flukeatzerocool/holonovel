# Handover note — independent verification, 2026-11-25

You are the independent verifier of a completed TTRPG MCP server build. You have no prior knowledge
of it, and that is the point: nothing here tells you who built it, what they concluded, or what
answer is expected.

**The directory.** The kit root holds three entries. `handoff/` is the artifact set: `README.md`,
`AGENTS.md`, `DECISIONS.md`, `LICENSE.md`. Beside it sit `holonovel.md`, the build specification the
prompt tells you to load, and `VERIFIER_PROMPT.md`, the verbatim prompt that defines your task. Work
from the prompt; this note adds only the handover mechanics. Your report belongs at `report.md` in
the kit root — that file is the directory's only permitted addition.

**Two phases.**
1. Phase 1 is blind. Work only from this directory. Do not read the builder's repository, other
   checkouts on this machine, or any cached state — the prompt makes that constraint binding.
2. Phase 1 ends when you have recorded your own evidence for every workflow and completed the
   adversarial re-execution. Then ask the operator for the unredacted `DECISIONS.md`. Before
   comparing anything, compute its SHA-256 and compare it with the commitment printed in each
   withheld marker in the copy you hold. If the two differ, stop: record it as the tampering case the
   specification names, and do not proceed to comparison.

**Withheld section.** `DECISIONS.md` item (6), the verification-evidence section, has been removed
and replaced by a withheld marker. Do not ask for it before Phase 1 ends.

**Identity.** Record your provider, model name, and version in your evidence, as the specification
requires. The operator has already checked the model-difference criterion; state what you actually
ran, not what was expected.

**Constraints.** Modify nothing in the artifacts. Install only what `README.md` specifies. If a
verification step cannot be completed, stop the line and record why. Do not consult the builder.

**Deliver.** One report in the prompt's format: per-workflow outcomes with their basis, cold-start
documentation gaps, the waiver audit, the handoff-step results and their comparison with the
builder's record, the evidence comparison field by field, the confidence score with component
weights, the traceability result and the sampled rows, the adversarial re-execution record with its
selection mechanism and seeds, and the final determination.
