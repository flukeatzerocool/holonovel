# REQ Coverage Register


Bucket legend: A = certain gap (no source citation) · B = needs review (cited, no exercised test) · C = evidenced (cited + exercised) · D = spec-side (no `Check:` citation) · E = intended gap (builder/verifier-side, exempt from strict).

| REQ | Title | Section | Bucket | Exercised tests | §5.12 disposition |
|-----|-------|---------|--------|-----------------|-------------------|
| REQ-001 | Response contract (4 sub-parts) | 5.1 Output and Error Contracts | C | T90, T91, T261 | — |
| REQ-002 | Error taxonomy (6 sub-parts) | 5.1 Output and Error Contracts | C | T18, T39a, T177, S22, T179 | — |
| REQ-003 | Roll transparency (Part a) (3 sub-parts) | 5.1 Output and Error Contracts | C | T39a, T47, T210, T131 | — |
| REQ-004 | Truncation (1 sub-part) | 5.1 Output and Error Contracts | C | T13 | — |
| REQ-010 | Traceability | 5.2 Extraction and Confidence | E | T15 | — |
| REQ-011 | Confidence (Part a) (3 sub-parts) | 5.2 Extraction and Confidence | E | T15, T93 | — |
| REQ-012 | Graceful fallback | 5.2 Extraction and Confidence | C | T4, T91 | — |
| REQ-013 | No assumed mechanics | 5.2 Extraction and Confidence | E | T32 | — |
| REQ-014 | Source immutability | 5.2 Extraction and Confidence | E | T224 | — |
| REQ-015 | Action classification | 5.2 Extraction and Confidence | E | T15 | — |
| REQ-016 | Guidance extraction | 5.2 Extraction and Confidence | E | T26 | — |
| REQ-017 | Badge stories | 5.2 Extraction and Confidence | E | — | — |
| REQ-018 | Extraction evidence | 5.2 Extraction and Confidence | E | — | — |
| REQ-020 | Tools (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T5, T32, T259 | — |
| REQ-021 | Tool-surface economy | 5.3 Tools, Resources, and Lookups | E | T35 | — |
| REQ-022 | Resources (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T16 | — |
| REQ-023 | Prompts (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T22, T26, T49, T50, T155, T480 | — |
| REQ-024 | Tool documentation (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T35, T39, T49, T509, T488, T642 | — |
| REQ-025 | spec_health (Part a) (4 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T15, T480, T93, T195, T204, T171, T488 | — |
| REQ-030 | Single-user connection | 5.5 Badges and Access | C | T785, S6, S17 | — |
| REQ-031 | Badge activation (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T9, T150, S6, S22 | — |
| REQ-032 | Server-side gating (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T9, T13, T15, T18, T26, T44, T50, T53, T57, T59, T62, T63, T64, T65, T66, T67, T68, T70, T71, T75, T76, T79, T80, T81, T82, T90, T91, T100, T101, T104, T109, T110, T112, T118, T119, T127, T128, T129, T133, T134, T135, T139, T142, T148, T151, T221, T261, T284, T285, T286, T326, S6, T16, T349 | — |
| REQ-040 | Audit log (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T8, T70, T100, T203, T147, T800, T786 | — |
| REQ-041 | Snapshots and undo (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T10, T76, T79, T90, T91, T103, T121, T138, T261, S22 | — |
| REQ-042 | Workflow decisions (Part a) (8 sub-parts) | 5.4 Decision workflows | C | T32, T138, T157, T261, T801 | — |
| REQ-043 | Conflict lifecycle (Part a) (7 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T47, T56, T90, T91, T110, T131, T161, T162, T287 | — |
| REQ-044 | Ruleset hash recording | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T17, S17 | — |
| REQ-050 | Determinism (Part a) (3 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T27, T90, T111 | — |
| REQ-051 | No runtime network access | 5.7 Determinism, Safety, and Performance | C | T41 | — |
| REQ-052 | Path containment | 5.7 Determinism, Safety, and Performance | C | T739 | — |
| REQ-054 | Input safety | 5.7 Determinism, Safety, and Performance | C | T20, T42, T487 | — |
| REQ-055 | Durability (2 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T9, T31, T61, T98, T261, S17, T108 | — |
| REQ-056 | Advancement workflow | 5.4 Decision workflows | E | T32 | — |
| REQ-057 | Canonical lookup tools (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T39 | — |
| REQ-058 | Tool-result fidelity | 5.3 Tools, Resources, and Lookups | C | T41, T42, T44 | — |
| REQ-059 | Parameter canon validation (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T39a | — |
| REQ-060 | Verbose output (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T47, T478 | — |
| REQ-061 | Source quoting | 5.1 Output and Error Contracts | C | T48 | — |
| REQ-062 | Badge foundations | 5.1 Output and Error Contracts | C | T26 | — |
| REQ-063 | Connection introduction (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T49, T50, T124, T259 | — |
| REQ-064 | Badge behavioral boundaries (Part a) (6 sub-parts) | 5.1 Output and Error Contracts | C | T461 | — |
| REQ-065 | Build fingerprint (Part a) (6 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T224, T77, T125, S17 | — |
| REQ-066 | set_badge tool (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T9, T138, S6, T785 | — |
| REQ-067 | Help and tool discovery (Part a) (4 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T62, T118, T636 | — |
| REQ-069 | Player feedback signal (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T211, T142, T313, T314, T450 | — |
| REQ-070 | Anti-slop guidance (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T223 | — |
| REQ-071 | Narrative tone samples (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T26, T791 | — |
| REQ-072 | Session recap (Part a1) (11 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T53, T90, T212, T213, T214, T215, T261, T272, T518, T699 | — |
| REQ-073 | Countdowns (Part c1) (5 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T54, T90, T136, T139, T261, T271, T312, T404, T406, T409, T410, T411 | — |
| REQ-074 | Multi-entity support (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T55, T73, T216, T218, T220, S17 | — |
| REQ-075 | Named-NPC state (Part a) (11 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T56, T129, T409, T797, T513, T722, T723, T724, T725, T782, T809 | — |
| REQ-076 | Scene-state ledger (Part b1) (9 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T57, T112, T132, T137, T331, S17 | — |
| REQ-077 | Entity personality fields (Part a) (6 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T58, T63, T65, T200, T140, T260, T412 | — |
| REQ-078 | Session zero prompt (Part a) (7 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T124, T141 | — |
| REQ-079 | Adventure modules (Part a) (11 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T59, T60, T61, T206, T207, T209, T146, T285, T287, T368 | — |
| REQ-080 | Synthesis boundaries (Part a) (9 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T63, T82, T94, T95, T97, T102, T125, T194, T144, T288, T695 | — |
| REQ-081 | Narrative directive (Part a) (4 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T64, T134, T450 | — |
| REQ-082 | Prompt section ordering (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T66, T205, T225 | — |
| REQ-083 | Dynamic lore (Part a) (8 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T67, T79, T81, T82, T83, T342, T400, T407, T411, T813 | — |
| REQ-084 | Action suggestions (Part b1) (7 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T68, T96, T119, T120, T359 | — |
| REQ-085 | Macro system (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T69 | — |
| REQ-086 | Audit compression (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T70 | — |
| REQ-087 | Scene type tagging (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T476, T71, T135 | — |
| REQ-088 | Novel lifecycle (Part a) (9 sub-parts) | 5.9 Novel Persistence and Transport | C | T72, T73, T98, T122, T159, T379, T402, T796 | — |
| REQ-089 | Novel setup (Part a) (6 sub-parts) | 5.9 Novel Persistence and Transport | C | T74, T74a, T219 | — |
| REQ-090 | Adventure generation (Part a) (5 sub-parts) | 5.9 Novel Persistence and Transport | C | T73, T75, T146, T367 | — |
| REQ-091 | Enhanced encounter generation (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T76 | — |
| REQ-092 | Novel persistence (Part a) (9 sub-parts) | 5.9 Novel Persistence and Transport | C | T475, T72, T77, T88, T125, T138, T156, T261 | — |
| REQ-093 | Novel listing and metadata (Part a) (3 sub-parts) | 5.9 Novel Persistence and Transport | C | T78, T99, T110 | — |
| REQ-094 | Lorebook interchange (Part a) (3 sub-parts) | 5.9 Novel Persistence and Transport | C | T80 | — |
| REQ-095 | Novel switching (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T98 | — |
| REQ-096 | Novel interchange (Part a) (16 sub-parts) | 5.9 Novel Persistence and Transport | C | T100, T281, T693, T691, T694, T692, T740 | — |
| REQ-097 | Novel health (Part a1) (4 sub-parts) | 5.9 Novel Persistence and Transport | C | T101, T160, T384 | — |
| REQ-098 | Spec-driven update workflow | 6.7 Spec-driven updates | E | T84b, T106 | — |
| REQ-099 | Confidence-floor acknowledgment | 5.2 Extraction and Confidence | E | — | — |
| REQ-100 | Performance benchmark (Part a) (4 sub-parts) | 5.7 Determinism, Safety, and Performance | E | T479 | — |
| REQ-101 | Assumption audit trail (Part a) (3 sub-parts) | 5.1 Output and Error Contracts | E | — | — |
| REQ-102 | Source conversion contract (Part a) (3 sub-parts) | 5.2 Extraction and Confidence | E | T93 | — |
| REQ-103 | Synthesis reversion (Part a) (4 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T94, T125, T144, T321, T324 | — |
| REQ-104 | Character creation workflow (Part a) (3 sub-parts) | 5.4 Decision workflows | C | T32, T468, T103, T141 | — |
| REQ-105 | Spec resource | 5.3 Tools, Resources, and Lookups | C | T104 | — |
| REQ-106 | Spec repository URL | 5.3 Tools, Resources, and Lookups | C | T105 | — |
| REQ-107 | Version coordination (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T106, T493 | — |
| REQ-108 | Pattern Buffer traceability (Part a) (3 sub-parts) | 6.6 The Pattern Buffer | E | T538 | — |
| REQ-109 | Badge briefing composition (Part a) (8 sub-parts) | 5.5 Badges and Access | C | T109, T110, T201, T205, T140, T149, T359 | — |
| REQ-110 | Tool surface consolidation | 5.3 Tools, Resources, and Lookups | E | — | — |
| REQ-111 | Search result quality (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | — | — |
| REQ-112 | Cross-reference discovery | 5.3 Tools, Resources, and Lookups | C | T115 | — |
| REQ-113 | Result count reporting | 5.1 Output and Error Contracts | C | T116 | — |
| REQ-114 | Suggestion coverage (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | T637 | — |
| REQ-115 | Action pattern activation (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T119 | — |
| REQ-116 | Redo | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T121, S22 | — |
| REQ-117 | Novel retention period | 5.9 Novel Persistence and Transport | C | T122 | — |
| REQ-118 | Prompt length budget (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T479, T123 | — |
| REQ-119 | NPC stat block reference (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T126 | — |
| REQ-120 | NPC rendering | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T127 | — |
| REQ-121 | NPC resource URIs | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T128 | — |
| REQ-122 | NPC narrative fields (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T129 | — |
| REQ-123 | Builder-defined NPC stat fields | 5.6 State, Lifecycle, Entities, and Adventure Content | E | — | — |
| REQ-124 | NPC damage resolution (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T131 | — |
| REQ-125 | Scene transition hook (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T474, T136, T284, T312, T404 | — |
| REQ-126 | Voice examples rendering (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T202, T140 | — |
| REQ-127 | Ruleset-native personality mapping (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T141 | — |
| REQ-128 | Signal briefing surface (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T211, T142, T314 | — |
| REQ-129 | Property group cardinality (Part a) (5 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T218, T143, T790 | — |
| REQ-130 | Synthesis rebuild contract (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | T144 | — |
| REQ-131 | Novel initialization order (Part a) (3 sub-parts) | 5.9 Novel Persistence and Transport | E | — | — |
| REQ-132 | Adventure generation lifecycle (Part a) (5 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T146 | — |
| REQ-133 | Forbidden-call audit (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T203, T147, S6 | — |
| REQ-134 | Minimum Player tool surface | 5.5 Badges and Access | C | T148, S6 | — |
| REQ-135 | Badge briefing size budget (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T461, T469, T470, T476, T149 | — |
| REQ-136 | Editor-badge briefing (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T150 | — |
| REQ-137 | Gate classification auditability (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T151, S6 | — |
| REQ-138 | Prompt health reporting (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T152, T167 | — |
| REQ-139 | Resource URI completeness reporting | 5.3 Tools, Resources, and Lookups | C | T153 | — |
| REQ-140 | End-Novel confirmation dispatch | 5.4 Decision workflows | C | T158 | — |
| REQ-141 | Input-validation convergence metric (Part a) (13 sub-parts) | 6.6 The Pattern Buffer | E | T627 | — |
| REQ-142 | Blocking classification principle (Part a) (3 sub-parts) | 6.6 The Pattern Buffer | E | T540 | — |
| REQ-146 | Reconciliation authority (Part a) (4 sub-parts) | 5.2 Extraction and Confidence | E | — | — |
| REQ-147 | Confidence aggregation (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | T181 | — |
| REQ-148 | Structural integrity gate | 5.5 Badges and Access | E | S6 | — |
| REQ-149 | MCP conformance gate | 5.5 Badges and Access | E | T184, S6 | — |
| REQ-150 | Golden transcript coverage completeness (Part a) (2 sub-parts) | 5.5 Badges and Access | E | S6 | — |
| REQ-151 | Creation step enumeration (Part a) (2 sub-parts) | 5.4 Decision workflows | C | T32, T468 | — |
| REQ-152 | Starting equipment assignment (Part a) (2 sub-parts) | 5.4 Decision workflows | C | T32, T468 | — |
| REQ-153 | AGENTS.md troubleshooting | 5.2 Extraction and Confidence | E | T186, T291 | — |
| REQ-154 | README.md handoff content (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | T187 | — |
| REQ-155 | Sticky counter decay (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T299 | — |
| REQ-156 | NPC description field | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T191 | — |
| REQ-157 | Combat determinism (Part a) (2 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T192 | — |
| REQ-158 | Independent verification obligation (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | — | — |
| REQ-159 | Synthesis briefing integration (Part a) (4 sub-parts) | 5.5 Badges and Access | C | T194 | — |
| REQ-160 | Synthesis health reporting (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T195, T790 | — |
| REQ-161 | Intake workflow contract (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T196 | — |
| REQ-162 | Build-mode profiles (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | E | — | — |
| REQ-163 | Client config verification (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T198 | — |
| REQ-164 | Viability pre-check (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T199 | — |
| REQ-165 | Entity ownership for personality gating (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T200 | — |
| REQ-166 | Personality briefing rendering (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T201 | — |
| REQ-167 | Personality resource URIs (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T202 | — |
| REQ-168 | Audit resource (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T100, T203 | — |
| REQ-169 | Audit chain integrity reporting (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T204 | — |
| REQ-170 | Adventure discovery surface | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T207 | — |
| REQ-171 | Adventure content validation (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T208, T283 | — |
| REQ-172 | Adventure content drift detection | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T209 | — |
| REQ-173 | Connection counter (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T211, T142, S22 | — |
| REQ-174 | Significant-roll criterion for recap (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T473, T53, T213 | — |
| REQ-175 | Confrontation summary derivation (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T53, T214 | — |
| REQ-176 | Entity removal (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T216, S17 | — |
| REQ-177 | Roster entity removal | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T217, S17 | — |
| REQ-178 | Roster listing (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T219, S17 | — |
| REQ-179 | Output pointer resource template (Part a) (3 sub-parts) | 5.1 Output and Error Contracts | C | T221, T13 | — |
| REQ-180 | Truncation budget unit (Part a) (3 sub-parts) | 5.5 Badges and Access | E | T222, S22, T13 | — |
| REQ-181 | Character creation output surface (Part a) (2 sub-parts) | 5.4 Decision workflows | C | T47, T468 | — |
| REQ-182 | Bounded-domain parameter documentation (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T39a | — |
| REQ-183 | Live-index-derived error enumerations (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T39b | — |
| REQ-184 | Anti-slop resource rendering (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T223 | — |
| REQ-185 | Section token vocabulary (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T94, T300 | — |
| REQ-186 | Section token discoverability (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T225, T813 | — |
| REQ-187 | Spec content hash computation (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | E | T226 | — |
| REQ-190 | Respond drain result | 5.4 Decision workflows | C | T138 | — |
| REQ-191 | Option display-label pairs | 5.4 Decision workflows | C | T32 | — |
| REQ-192 | Batch-respond collision | 5.4 Decision workflows | C | S22 | — |
| REQ-193 | Pending workflow staleness detection (Part a) (2 sub-parts) | 5.4 Decision workflows | C | T494 | — |
| REQ-194 | Anchor derivation (Part a) (2 sub-parts) | 5.1 Output and Error Contracts | C | T236 | — |
| REQ-195 | World-model state tier (Part a) (2 sub-parts) | 5.10 World-Model Layer | C | T238, T414, T415 | — |
| REQ-196 | Parser command dispatch (Part a) (9 sub-parts) | 5.10 World-Model Layer | C | T239, T261, T313, T643, T799, T802, T806 | — |
| REQ-197 | Room description generation (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T240 | — |
| REQ-198 | World-model CRUD (1 sub-part) | 5.10 World-Model Layer | C | T241, T261, T820 | — |
| REQ-199 | Property state tracking | 5.10 World-Model Layer | C | T242, T261 | — |
| REQ-200 | Kind mechanical contracts | 5.10 World-Model Layer | C | T243 | — |
| REQ-201 | Hybrid source conversion | 5.10 World-Model Layer | C | T244, T261 | — |
| REQ-202 | World-model resources (Part a) (2 sub-parts) | 5.10 World-Model Layer | C | T245 | — |
| REQ-203 | Combat-init guard | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T246 | — |
| REQ-204 | Combat participant validation (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T247 | — |
| REQ-205 | Mid-combat participant changes (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T248, S17 | — |
| REQ-206 | Combat-round condition expiry (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T249 | — |
| REQ-207 | Core-mechanic identification (Part a) (3 sub-parts) | 5.2 Extraction and Confidence | E | — | — |
| REQ-208 | Pattern Buffer convergence metric mapping (Part a) (2 sub-parts) | 6.6 The Pattern Buffer | E | — | — |
| REQ-209 | Cross-format consistency | 5.2 Extraction and Confidence | E | — | — |
| REQ-210 | Extraction categories (Part a) (4 sub-parts) | 5.2 Extraction and Confidence | E | T179, T784 | — |
| REQ-211 | Evidence record field contract (Part a) (3 sub-parts) | 5.5 Badges and Access | E | T253, S22 | — |
| REQ-212 | Generation table rolling (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | — | — |
| REQ-213 | Weighted table result mapping (Part a) (3 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T254 | — |
| REQ-214 | Table classification (Part a) (3 sub-parts) | 5.2 Extraction and Confidence | E | T255 | — |
| REQ-215 | Table content extraction (Part a) (3 sub-parts) | 5.2 Extraction and Confidence | E | T256 | — |
| REQ-216 | Generation table badge filtering (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T257 | — |
| REQ-217 | Condition tools (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T258 | — |
| REQ-218 | Ruleset-free build (Part a) (3 sub-parts) | 5.11 Ruleset-Free Build Mode | C | T259 | — |
| REQ-219 | Ruleset-free entity creation (Part a1) (3 sub-parts) | 5.11 Ruleset-Free Build Mode | C | T468, T260 | — |
| REQ-220 | Narrative point of view (Part a) (4 sub-parts) | 5.5 Badges and Access | C | T262 | — |
| REQ-221 | Combat-navigation interaction (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T263 | — |
| REQ-222 | Parser command vocabulary extension (Part a) (7 sub-parts) | 5.10 World-Model Layer | C | T264, T803, T804, T805, T806 | — |
| REQ-223 | POV mode control (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T265 | — |
| REQ-224 | Workflow staleness detection (Part a) (3 sub-parts) | 5.4 Decision workflows | C | T266 | — |
| REQ-225 | Ruleset Wisdom extraction (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | — | — |
| REQ-226 | Narrative voice profiles (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T302 | — |
| REQ-227 | Synthesis model (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T303 | — |
| REQ-228 | Synthesis consistency during spec-driven updates (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | — | — |
| REQ-229 | Adventure synthesis linkage (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T288, T305 | — |
| REQ-230 | Synthesis status dashboard (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T327, T306 | — |
| REQ-231 | Per-module synthesis toggle (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T307 | — |
| REQ-232 | Pause/resume context (Part a) (5 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T268, T823 | — |
| REQ-233 | Factions (Part b1) (6 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T269, T358, T408, T413, T415 | — |
| REQ-234 | Secrets and knowledge (Part a) (5 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T274, T406, T414 | — |
| REQ-235 | Structured player choices (Part a) (3 sub-parts) | 5.4 Decision workflows | C | T273 | — |
| REQ-236 | Entity relationships (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T270, T410 | — |
| REQ-237 | Session segmentation (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T471, T275 | — |
| REQ-238 | Backup rotation (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T276 | — |
| REQ-239 | Audit log compaction (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T277 | — |
| REQ-240 | Clone Novel (Part a) (3 sub-parts) | 5.9 Novel Persistence and Transport | C | T278 | — |
| REQ-241 | Checkpoints (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T279, T824 | — |
| REQ-242 | Notes (Part a) (5 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T280, T821 | — |
| REQ-243 | Synthesis population during spec-driven updates (Part a) (4 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | — | — |
| REQ-244 | Convergence cache key (Part a) (5 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | T309 | — |
| REQ-245 | Pre-computed synthesis manifest (Part a) (5 sub-parts) | 5.8 Synthesis, Lore, and Macros | E | — | — |
| REQ-246 | Story journal (Part b1) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T474, T282, T408 | — |
| REQ-247 | Adventure structure extraction (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T283, T287 | — |
| REQ-248 | Adventure overview resource (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T285 | — |
| REQ-249 | Adventure navigation resource (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T286 | — |
| REQ-250 | Adventure scene waypoint (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T284, T286 | — |
| REQ-251 | Generation intent guard (Part a) (4 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T311 | — |
| REQ-252 | Narrative fast-forward (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T312 | — |
| REQ-253 | Tool-output verbosity control (Part a) (3 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T478, T313 | — |
| REQ-255 | Boundary signal propagation (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T314 | — |
| REQ-256 | Rename Novel (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T315 | — |
| REQ-257 | List Novels (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T316 | — |
| REQ-258 | Novel info (Part a) (2 sub-parts) | 5.9 Novel Persistence and Transport | C | T317, T384 | — |
| REQ-259 | Update Novel description | 5.9 Novel Persistence and Transport | C | T318 | — |
| REQ-260 | Granular synthesis activation (Part a) (5 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T319, T321, T326 | — |
| REQ-261 | Player synthesis (Part a) (5 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T320 | — |
| REQ-262 | Synthesis tool (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T321, T789 | — |
| REQ-263 | Synthesis auto-trigger (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T322 | — |
| REQ-264 | Synthesis confidence model (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T323, T789 | — |
| REQ-265 | Synthesis in badge_briefing (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T321, T324, T326 | — |
| REQ-266 | Synthesis in dashboard (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T325, T327 | — |
| REQ-269 | Safety protocol status | 5.3 Tools, Resources, and Lookups | C | T289 | — |
| REQ-270 | Artifact version identification | 5.2 Extraction and Confidence | E | — | — |
| REQ-271 | AGENTS.md structure contract | 5.2 Extraction and Confidence | E | T291 | — |
| REQ-272 | Stock elements catalog | 5.2 Extraction and Confidence | E | — | — |
| REQ-273 | Independent verification reproducibility tolerance (Part a) (2 sub-parts) | 5.7 Determinism, Safety, and Performance | E | — | — |
| REQ-274 | Independent verifier confidence score | 5.7 Determinism, Safety, and Performance | E | — | — |
| REQ-275 | Evidence hash commitment | 5.5 Badges and Access | E | — | — |
| REQ-276 | Independent verifier model criteria | 5.5 Badges and Access | E | T296 | — |
| REQ-277 | Fixture evolution contract | 5.1 Output and Error Contracts | E | T297 | — |
| REQ-278 | Build-phase-map staleness detection | 5.3 Tools, Resources, and Lookups | E | T298 | — |
| REQ-279 | Narrative orientation (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T328 | — |
| REQ-280 | Source-anchor citation (Part a) (3 sub-parts) | 5.1 Output and Error Contracts | C | T329 | — |
| REQ-281 | Narrative-threads section token (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T330 | — |
| REQ-282 | NPC voice directive (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T332 | — |
| REQ-283 | Verb coverage tiers (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T333, T807 | — |
| REQ-284 | Implicit action hints (Part a) (6 sub-parts) | 5.10 World-Model Layer | C | T354, T553 | — |
| REQ-285 | Server notes (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T334, T416 | — |
| REQ-286 | Knowledge-state section token (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T336, T399 | — |
| REQ-289 | Vow tracking (Part a) (6 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T335, T407, T412, T413, T822 | — |
| REQ-291 | Oracle tool (Part a) (4 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T481, T337 | — |
| REQ-292 | Adventure catalog (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T338 | — |
| REQ-294 | Genre declaration | 5.9 Novel Persistence and Transport | C | T339 | — |
| REQ-295 | Genre-filtered generation (Part a) (3 sub-parts) | 5.9 Novel Persistence and Transport | C | T340 | — |
| REQ-296 | Knowledge-graph resource (Part a) (3 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T341, T516 | — |
| REQ-299 | Cross-model audit sufficiency | 6.5 Verification and convergence | E | — | — |
| REQ-300 | Structured failure diagnostics | 6.6 The Pattern Buffer | E | — | — |
| REQ-301 | Convergence loop audit trail | 6.6 The Pattern Buffer | E | — | — |
| REQ-302 | Per-section content hashing (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | — | — |
| REQ-303 | Scoped re-verification | 6.6 The Pattern Buffer | E | — | — |
| REQ-304 | Counterpart AI role (Part a) (3 sub-parts) | 5.5 Badges and Access | C | T482, T348 | — |
| REQ-305 | Observer mode (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T349, T417, S6 | — |
| REQ-306 | Adjustable autonomy (Part a) (7 sub-parts) | 5.5 Badges and Access | C | T483, T484, T485, T350, S22 | — |
| REQ-307 | Entity presence (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T351, T342, T356, S17 | — |
| REQ-308 | Knowledge gating by presence (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T352, T356, T690 | — |
| REQ-309 | World and narrative surface prominence (Part a) (8 sub-parts) | 5.10 World-Model Layer | C | T353, T643 | — |
| REQ-310 | Campaign Memory (Part a) (7 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T355, T358 | — |
| REQ-311 | NPC memory model (Part a) (7 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T356 | — |
| REQ-312 | Pre-narration validation gate (Part d1) (6 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T357, T641 | — |
| REQ-313 | Server implementation fingerprinting (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T497 | — |
| REQ-314 | Fingerprint-driven partial rebuild (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | E | T497 | — |
| REQ-315 | Full-text ruleset indexing (Part a) (2 sub-parts) | 5.2 Extraction and Confidence | E | T360 | — |
| REQ-316 | Device kind (Part a) (2 sub-parts) | 5.10 World-Model Layer | C | T361 | — |
| REQ-317 | Vehicle kind (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T362 | — |
| REQ-318 | Extended property contracts (Part a) (2 sub-parts) | 5.10 World-Model Layer | C | T363 | — |
| REQ-319 | Extended parser command vocabulary (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T364 | — |
| REQ-320 | Narrative-intent parser verbs (Part a) (3 sub-parts) | 5.10 World-Model Layer | C | T365 | — |
| REQ-321 | Codex (Part a) (18 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T366, T379, T382, T383, T397, T402, S17, T792 | — |
| REQ-322 | Vow-countdown coupling (Part a) (4 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T369 | — |
| REQ-323 | command resolve action (Part a) (2 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T370 | — |
| REQ-324 | Constraint override extraction | 5.2 Extraction and Confidence | E | — | — |
| REQ-325 | Constraint override catalog (Part a) (3 sub-parts) | 5.10 World-Model Layer | C | T370, T372 | — |
| REQ-326 | Scene-world coupling (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T373 | — |
| REQ-327 | NPC-world coupling (Part a) (3 sub-parts) | 5.10 World-Model Layer | C | T374 | — |
| REQ-328 | Lore-world coupling (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T375 | — |
| REQ-329 | Countdown-world coupling (Part a) (2 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T376 | — |
| REQ-330 | Knowledge-world coupling (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T377 | — |
| REQ-331 | Story journal-world coupling (Part a) (2 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T378 | — |
| REQ-332 | Codex provenance (Part a) (3 sub-parts) | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T383, T384 | — |
| REQ-333 | Story journal to lore promotion (Part a) (3 sub-parts) | 5.8 Synthesis, Lore, and Macros | C | T380 | — |
| REQ-334 | Novel archive (Part a) (4 sub-parts) | 5.9 Novel Persistence and Transport | C | T381 | — |
| REQ-335 | Scene beat taxonomy (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T385, T404 | implemented |
| REQ-336 | Dramatic pacing signal (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T386, T401 | implemented |
| REQ-337 | Narrative arc visibility (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T387, T402 | implemented |
| REQ-338 | Faction autonomous advancement (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T388, T401 | implemented |
| REQ-339 | NPC goal pursuit (Part a) (5 sub-parts) | 5.12 Narrative Architecture | C | T389, T401, T514, T726 | implemented |
| REQ-340 | Discovered consequences (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T390, T399, T690 | implemented |
| REQ-341 | Player-facing spatial surface (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T391 | implemented |
| REQ-342 | Scene description from world-model state (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T392 | implemented |
| REQ-343 | Unified intent resolution (Part a) (4 sub-parts) | 5.12 Narrative Architecture | C | T393 | implemented |
| REQ-344 | Voice example feedback (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T394 | implemented |
| REQ-345 | Background-derived knowledge (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T395, T400 | implemented |
| REQ-346 | Narrative coherence attestation (Part a1) (3 sub-parts) | 5.12 Narrative Architecture | C | T396, T403 | implemented |
| REQ-347 | Voice feedback codex capture (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T397 | implemented |
| REQ-348 | Faction-NPC goal coordination (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T398 | implemented |
| REQ-349 | Consequence-to-knowledge coupling (Part a) (4 sub-parts) | 5.12 Narrative Architecture | C | T399, T690 | implemented |
| REQ-350 | Background lore triggering (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T400 | implemented |
| REQ-351 | Pacing-triggered autonomy (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T401 | implemented |
| REQ-352 | Codex adventure beat sequences (Part a) (4 sub-parts) | 5.12 Narrative Architecture | C | T402 | implemented |
| REQ-353 | Beat-accelerated countdown advancement | 5.12 Narrative Architecture | C | T404 | implemented |
| REQ-354 | Extended narrative extraction | 5.2 Extraction and Confidence | E | — | — |
| REQ-355 | Secret-countdown coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T406 | implemented |
| REQ-356 | Vow-lore coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T407 | implemented |
| REQ-357 | Story journal-faction coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T408 | implemented |
| REQ-358 | Countdown-NPC disposition coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T409 | implemented |
| REQ-359 | Relationship-countdown coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T410 | implemented |
| REQ-360 | Lore-countdown coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T411 | implemented |
| REQ-361 | NPC-vow coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T412 | implemented |
| REQ-362 | Faction-vow coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T413 | implemented |
| REQ-363 | Secret-world coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T414 | implemented |
| REQ-364 | Faction-world coupling (Part a) (2 sub-parts) | 5.12 Narrative Architecture | C | T415 | implemented |
| REQ-365 | Server notes narrative coupling (Part a) (3 sub-parts) | 5.12 Narrative Architecture | C | T416 | implemented |
| REQ-366 | Observer narrative surface (Part a) (4 sub-parts) | 5.12 Narrative Architecture | C | T417, T643 | implemented |
| REQ-367 | Property propagation across containment (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T418 | — |
| REQ-368 | Countdown-world effect coupling (Part a) (5 sub-parts) | 5.10 World-Model Layer | C | T419 | — |
| REQ-369 | Holodeck archetype taxonomy (Part a) (2 sub-parts) | 5.13 Holodeck Coupling Model | E | T420, T439, T814 | — |
| REQ-370 | Coupling derivation (Part a) (3 sub-parts) | 5.13 Holodeck Coupling Model | E | T421, T434, T435, T815, T816 | — |
| REQ-371 | Ruleset Wisdom as rendered reality (Part a) (2 sub-parts) | 5.13 Holodeck Coupling Model | E | — | — |
| REQ-372 | Supplementary ruleset import (Part a) (5 sub-parts) | 5.14 Content Sources | C | T423 | — |
| REQ-373 | Dynamic tool registration (Part a1) (2 sub-parts) | 5.14 Content Sources | E | T424 | — |
| REQ-374 | Archetype coverage (Part a) (2 sub-parts) | 5.13 Holodeck Coupling Model | E | T425, T439 | — |
| REQ-375 | Wisdom mechanical coupling rate (Part a) (2 sub-parts) | 5.13 Holodeck Coupling Model | E | — | — |
| REQ-376 | Holonovel Pattern Buffer traceability (Part a1) (5 sub-parts) | 5.13 Holodeck Coupling Model | E | — | — |
| REQ-377 | Mechanical coupling extraction (Part a) (4 sub-parts) | 5.15 Mechanical Coupling | E | — | — |
| REQ-378 | Mechanical coupling verification (Part a) (2 sub-parts) | 5.15 Mechanical Coupling | E | — | — |
| REQ-379 | Tool namespacing (Part a) (3 sub-parts) | 5.16 Multi-Ruleset Build | E | T440 | — |
| REQ-380 | Novel ruleset binding (Part a) (3 sub-parts) | 5.16 Multi-Ruleset Build | C | T441, T451 | — |
| REQ-381 | Ruleset-scoped tool gating (Part a) (3 sub-parts) | 5.16 Multi-Ruleset Build | C | T442, T456 | — |
| REQ-382 | Per-ruleset extraction isolation (Part a) (3 sub-parts) | 5.16 Multi-Ruleset Build | E | T443 | — |
| REQ-383 | Host ruleset health (Part a) (2 sub-parts) | 5.16 Multi-Ruleset Build | C | T444 | — |
| REQ-384 | Cross-ruleset Novel switching (Part a) (3 sub-parts) | 5.16 Multi-Ruleset Build | C | T445 | — |
| REQ-385 | command suggest cross-ruleset scoping (Part a) (2 sub-parts) | 5.16 Multi-Ruleset Build | C | T446 | — |
| REQ-386 | Cross-ruleset import rejection (Part a) (2 sub-parts) | 5.16 Multi-Ruleset Build | C | T447 | — |
| REQ-387 | Codex ruleset annotation (Part a) (2 sub-parts) | 5.16 Multi-Ruleset Build | C | T448 | — |
| REQ-388 | Holodeck config discovery (Part a) (4 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T450 | — |
| REQ-389 | Ruleset package format (Part a) (3 sub-parts) | 5.17 Ruleset Packages | C | T452, T453 | — |
| REQ-390 | Lazy ruleset hydration (Part a) (2 sub-parts) | 5.17 Ruleset Packages | C | T454, T455 | — |
| REQ-391 | Scoped tool listing (Part a) (3 sub-parts) | 5.17 Ruleset Packages | C | T456, T457, T458 | — |
| REQ-392 | Tool-description budget | 5.17 Ruleset Packages | C | T479, T459 | — |
| REQ-393 | Update preservation | 5.17 Ruleset Packages | C | T460, T498 | — |
| REQ-394 | Spec publication integrity (1 sub-part) | 5.17 Ruleset Packages | E | T462, T492, T84e | — |
| REQ-395 | Ruleset-build entry point (Part a) (3 sub-parts) | 5.18 Workflow Entry Points | E | T463, T650, T464, T689 | — |
| REQ-396 | Deploy preservation | 5.18 Workflow Entry Points | E | T465 | — |
| REQ-397 | Untracked state location | 5.18 Workflow Entry Points | C | T466 | — |
| REQ-398 | Deploy-model scope | 5.18 Workflow Entry Points | E | T462, T467, T491 | — |
| REQ-399 | Character-creation package data (Part a) (3 sub-parts) | 5.4 Decision workflows | C | T468 | — |
| REQ-400 | State-Persistence Directive | 5.19 State Persistence Guardrails | C | T469 | — |
| REQ-401 | State ledger briefing token | 5.19 State Persistence Guardrails | C | T470 | — |
| REQ-402 | Session no-mutation detection | 5.19 State Persistence Guardrails | C | T471 | — |
| REQ-403 | State-drift detection (Part a) (2 sub-parts) | 5.19 State Persistence Guardrails | C | T472 | — |
| REQ-404 | Roll-to-commit coupling | 5.19 State Persistence Guardrails | C | T473 | — |
| REQ-405 | Auto-moment on transitions | 5.19 State Persistence Guardrails | C | T474 | — |
| REQ-406 | Backup-restore regression visibility | 5.19 State Persistence Guardrails | C | T475 | — |
| REQ-407 | Persist-tools never truncated | 5.19 State Persistence Guardrails | C | T476 | — |
| REQ-408 | Tool parameter ceiling | 5.3 Tools, Resources, and Lookups | C | T477, T488 | — |
| REQ-409 | Response-lean enumeration reads | 5.7 Determinism, Safety, and Performance | C | T478 | — |
| REQ-410 | Token footprint in performance record | 5.7 Determinism, Safety, and Performance | C | T479 | — |
| REQ-411 | Stable-metadata caching | 5.3 Tools, Resources, and Lookups | C | T480 | — |
| REQ-412 | Turn-handoff directive (1 sub-part) | 5.20 Narrative Turn Conventions | C | T482, T640 | — |
| REQ-413 | Action-discriminator tool surface | 5.3 Tools, Resources, and Lookups | C | T486, T675 | — |
| REQ-414 | Schema-surface economy | 5.3 Tools, Resources, and Lookups | C | T487 | — |
| REQ-415 | Summary-first tool catalog | 5.3 Tools, Resources, and Lookups | C | T488 | — |
| REQ-416 | Config default inheritance | 5.7 Determinism, Safety, and Performance | E | — | — |
| REQ-417 | Non-blocking startup probes | 5.7 Determinism, Safety, and Performance | C | T490 | — |
| REQ-418 | Deployment verification | 5.18 Workflow Entry Points | E | T491 | — |
| REQ-419 | Editorial delta classification | 5.17 Ruleset Packages | E | T492 | — |
| REQ-420 | Ruleset package-format fingerprint | 5.18 Workflow Entry Points | C | T498, T503 | — |
| REQ-421 | Ruleset source registry | 5.18 Workflow Entry Points | E | T499 | — |
| REQ-422 | Ruleset update entry point | 5.18 Workflow Entry Points | E | T500 | — |
| REQ-423 | User-data format fingerprint | 5.18 Workflow Entry Points | C | T501, T503 | — |
| REQ-424 | User-data migration entry point | 5.18 Workflow Entry Points | C | T502, T504 | — |
| REQ-425 | Output format catalog (Part a) (4 sub-parts) | 5.1 Output and Error Contracts | C | T505, T506 | — |
| REQ-426 | MCP Apps UI resource surface (Part a) (4 sub-parts) | 5.3 Tools, Resources, and Lookups | C | T507, T508 | — |
| REQ-427 | Tool parameter semantics | 5.3 Tools, Resources, and Lookups | C | T509 | — |
| REQ-428 | Registry-published distribution | 5.18 Workflow Entry Points | E | T510 | — |
| REQ-429 | Server-wide action-discriminator surface | 5.18 Workflow Entry Points | C | T511 | — |
| REQ-430 | Ruleset tool-quality conformance | 5.17 Ruleset Packages | C | T512, T648 | — |
| REQ-431 | Procedural world generation (Part a) (4 sub-parts) | 5.10 World-Model Layer | C | T515, T706 | — |
| REQ-432 | Vendor ruleset package certification (Part a) (2 sub-parts) | 5.17 Ruleset Packages | C | T517 | — |
| REQ-433 | Event notification surface (Part a) (2 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T519 | — |
| REQ-434 | Fudge dice | 5.21 Fate Base Capabilities | C | T520 | — |
| REQ-435 | Fate aspects | 5.21 Fate Base Capabilities | C | T521 | — |
| REQ-436 | Fate points | 5.21 Fate Base Capabilities | C | T522 | — |
| REQ-437 | Stress and consequences | 5.21 Fate Base Capabilities | C | T523 | — |
| REQ-438 | Ironsworn momentum | 5.22 Ironsworn Base Capabilities | C | T524 | — |
| REQ-439 | Ironsworn move framework | 5.22 Ironsworn Base Capabilities | C | T525 | — |
| REQ-440 | Ironsworn progress tracks | 5.22 Ironsworn Base Capabilities | C | T526 | — |
| REQ-441 | Action roll with position and effect | 5.23 Forged in the Dark Base Capabilities | C | T527 | — |
| REQ-442 | Stress, trauma, and resistance | 5.23 Forged in the Dark Base Capabilities | C | T528 | — |
| REQ-443 | Downtime | 5.23 Forged in the Dark Base Capabilities | C | T529 | — |
| REQ-444 | Import-channel inertness | 5.7 Determinism, Safety, and Performance | C | T530 | — |
| REQ-445 | Error-value disclosure control | 5.7 Determinism, Safety, and Performance | C | T531, S6 | — |
| REQ-446 | Ruleset package provenance | 5.7 Determinism, Safety, and Performance | C | T532 | — |
| REQ-447 | Audit-log growth cap | 5.7 Determinism, Safety, and Performance | C | T533, T786 | — |
| REQ-448 | Security-event audit completeness | 5.7 Determinism, Safety, and Performance | C | T534, S6 | — |
| REQ-449 | Excessive-agency mutation ceiling | 5.7 Determinism, Safety, and Performance | C | T535, S22 | — |
| REQ-450 | TDQS-conformant tool definitions | 5.3 Tools, Resources, and Lookups | C | T536 | — |
| REQ-451 | Vendor manifest verification (1 sub-part) | 11.4 Ruleset Wisdom (vendor content) | E | T541 | — |
| REQ-452 | Conversion evidence verification | 5.2 Extraction and Confidence | E | T542 | — |
| REQ-453 | Extraction evidence-map parity | 5.2 Extraction and Confidence | E | T543 | — |
| REQ-454 | Intended-gap whitelist discipline | 5.2 Extraction and Confidence | E | T544 | — |
| REQ-455 | Event log append | 5.24 Temporal Event Log and Branching | C | T545 | — |
| REQ-456 | Non-semantic record | 5.24 Temporal Event Log and Branching | C | T546 | — |
| REQ-457 | Alternative events | 5.24 Temporal Event Log and Branching | C | T547 | — |
| REQ-458 | Novel branching | 5.24 Temporal Event Log and Branching | C | T548 | — |
| REQ-459 | Branch lineage and isolation | 5.24 Temporal Event Log and Branching | C | T549 | — |
| REQ-460 | Event provenance lookup | 5.24 Temporal Event Log and Branching | C | T550 | — |
| REQ-461 | Evidence acquisition record | 5.25 Belief and Evidence | C | T551 | — |
| REQ-462 | Evidence provenance | 5.25 Belief and Evidence | C | T552 | — |
| REQ-463 | Polarity-independent question identity | 5.25 Belief and Evidence | C | T793 | — |
| REQ-464 | Evidence admission states | 5.25 Belief and Evidence | C | T554 | — |
| REQ-465 | Belief stance materialization | 5.25 Belief and Evidence | C | T555, T629 | — |
| REQ-466 | Independent corroboration | 5.25 Belief and Evidence | C | T556 | — |
| REQ-467 | Contradiction preservation | 5.25 Belief and Evidence | C | T557 | — |
| REQ-468 | Belief refresh | 5.25 Belief and Evidence | C | T558, T629 | — |
| REQ-469 | Belief family policies | 5.25 Belief and Evidence | C | T559 | — |
| REQ-470 | Single-value predicates | 5.25 Belief and Evidence | C | T560 | — |
| REQ-471 | Belief branch inheritance | 5.25 Belief and Evidence | C | T561 | — |
| REQ-472 | Belief visibility and badge gating | 5.25 Belief and Evidence | C | T562 | — |
| REQ-473 | Identity candidate staging | 5.26 Character Identity | C | T563, T631, T771 | — |
| REQ-474 | Identity stability classes | 5.26 Character Identity | C | T564 | — |
| REQ-475 | Identity perspective | 5.26 Character Identity | C | T565 | — |
| REQ-476 | Compiled identity kernel | 5.26 Character Identity | C | T566 | — |
| REQ-477 | Identity write-authority isolation | 5.26 Character Identity | C | T567 | — |
| REQ-478 | Identity revision | 5.26 Character Identity | C | T568 | — |
| REQ-479 | Character-card bootstrap exclusions | 5.26 Character Identity | C | T569, T631 | — |
| REQ-480 | Identity kernel exposure | 5.26 Character Identity | C | T570, T771 | — |
| REQ-481 | Identity visibility and badge gating | 5.26 Character Identity | C | T571 | — |
| REQ-482 | Developmental proposal-only | 5.26 Character Identity | C | T572 | — |
| REQ-483 | Identity source provenance | 5.26 Character Identity | C | T573 | — |
| REQ-484 | Transition proposal | 5.27 Causal Transition Validation | C | T574 | — |
| REQ-485 | Admission decision | 5.27 Causal Transition Validation | C | T575 | — |
| REQ-486 | Location exclusivity | 5.27 Causal Transition Validation | C | T576 | — |
| REQ-487 | Ordered scalar transitions | 5.27 Causal Transition Validation | C | T577 | — |
| REQ-488 | Scope-coordinate validation | 5.27 Causal Transition Validation | C | T578 | — |
| REQ-489 | Transition idempotency and version | 5.27 Causal Transition Validation | C | T579 | — |
| REQ-490 | Latent transition handling | 5.27 Causal Transition Validation | C | T580 | — |
| REQ-491 | Rejected-transition evidence | 5.27 Causal Transition Validation | C | T581 | — |
| REQ-492 | Causal-epistemic firewall | 5.27 Causal Transition Validation | C | T582 | — |
| REQ-493 | Deterministic machine ingress | 5.27 Causal Transition Validation | C | T583 | — |
| REQ-494 | Causal state exposure | 5.27 Causal Transition Validation | C | T584 | — |
| REQ-495 | Causal visibility and badge gating | 5.27 Causal Transition Validation | C | T585 | — |
| REQ-496 | Corpus document registration | 5.28 Knowledge Corpus | C | T586 | — |
| REQ-497 | Source-profile routing | 5.28 Knowledge Corpus | C | T587 | — |
| REQ-498 | Corpus access predicate | 5.28 Knowledge Corpus | C | T588 | — |
| REQ-499 | Consumption modes | 5.28 Knowledge Corpus | C | T589 | — |
| REQ-500 | Acquisition ledger | 5.28 Knowledge Corpus | C | T590 | — |
| REQ-501 | Cold until consumed | 5.28 Knowledge Corpus | C | T591 | — |
| REQ-502 | Reference deixis | 5.28 Knowledge Corpus | C | T592 | — |
| REQ-503 | Corpus visibility and badge gating | 5.28 Knowledge Corpus | C | T593 | — |
| REQ-504 | Offline index construction | 5.29 Build-time Semantic Index | C | T594 | — |
| REQ-505 | Index staleness and rebuild | 5.29 Build-time Semantic Index | C | T595 | — |
| REQ-506 | Advisory candidate ranking | 5.29 Build-time Semantic Index | C | T596 | — |
| REQ-507 | Advisory relation metadata | 5.29 Build-time Semantic Index | C | T597 | — |
| REQ-508 | Authority boundary | 5.29 Build-time Semantic Index | C | T598 | — |
| REQ-509 | Index scope filtering | 5.29 Build-time Semantic Index | C | T599 | — |
| REQ-510 | Derived projection | 5.30 Knowledge-Graph Projection | C | T600 | — |
| REQ-511 | Node typing | 5.30 Knowledge-Graph Projection | C | T601 | — |
| REQ-512 | Edge derivation | 5.30 Knowledge-Graph Projection | C | T602 | — |
| REQ-513 | Rebuild idempotency and staleness | 5.30 Knowledge-Graph Projection | C | T603 | — |
| REQ-514 | Read-only scope-filtered exposure | 5.30 Knowledge-Graph Projection | C | T604 | — |
| REQ-515 | Readiness cursor | 5.33 Briefing Consistency | C | T620 | — |
| REQ-516 | Consistency declaration | 5.33 Briefing Consistency | C | T621 | — |
| REQ-517 | Derived-surface freshness | 5.33 Briefing Consistency | C | T622 | — |
| REQ-518 | Consistency determinism | 5.33 Briefing Consistency | C | T623 | — |
| REQ-519 | Consistency read-only | 5.33 Briefing Consistency | C | T624 | — |
| REQ-520 | Consistency visibility | 5.33 Briefing Consistency | C | T625 | — |
| REQ-521 | Staleness advisory | 5.33 Briefing Consistency | C | T626 | — |
| REQ-522 | Task creation | 5.31 Durable Agent Tasks | C | T605 | — |
| REQ-523 | Task lifecycle | 5.31 Durable Agent Tasks | C | T606 | — |
| REQ-524 | Admitted transitions | 5.31 Durable Agent Tasks | C | T607 | — |
| REQ-525 | Action log | 5.31 Durable Agent Tasks | C | T608 | — |
| REQ-526 | Autonomy policy | 5.31 Durable Agent Tasks | C | T609 | — |
| REQ-527 | Task subject | 5.31 Durable Agent Tasks | C | T610 | — |
| REQ-528 | Terminal immutability | 5.31 Durable Agent Tasks | C | T611 | — |
| REQ-529 | Goal-suggestion origin | 5.31 Durable Agent Tasks | C | T612 | — |
| REQ-530 | Agent badge gating | 5.31 Durable Agent Tasks | C | T613 | — |
| REQ-540 | Perception record | 5.32 Perception Ledger | C | T614 | — |
| REQ-541 | Observed, not believed | 5.32 Perception Ledger | C | T615 | — |
| REQ-542 | Per-entity query | 5.32 Perception Ledger | C | T616, T704 | — |
| REQ-543 | Event provenance | 5.32 Perception Ledger | C | T617 | — |
| REQ-544 | Persistence | 5.32 Perception Ledger | C | T618 | — |
| REQ-545 | Perception badge gating | 5.32 Perception Ledger | C | T619, T704 | — |
| REQ-546 | Corpus retention bound | 5.28 Knowledge Corpus | C | T628 | — |
| REQ-547 | Identity candidate retention bound | 5.26 Character Identity | C | T630 | — |
| REQ-548 | Structured tool-result payload (4 sub-parts) | 5.1 Output and Error Contracts | C | T632, T633, T642, T677, T634, T635 | — |
| REQ-551 | Extraction structural verification (1 sub-part) | 5.2 Extraction and Confidence | E | T638, T639 | — |
| REQ-552 | TDQS conformance contract | 5.3 Tools, Resources, and Lookups | C | T644, T679, T680, T730 | — |
| REQ-553 | Tool-definition hard gates | 5.3 Tools, Resources, and Lookups | C | T645 | — |
| REQ-554 | Server tool-surface coherence | 5.3 Tools, Resources, and Lookups | C | T646 | — |
| REQ-555 | Shadowing-risk report | 5.3 Tools, Resources, and Lookups | C | T647 | — |
| REQ-556 | Update-workflow user-data reconciliation | 5.18 Workflow Entry Points | E | T649 | — |
| REQ-557 | Supplement-build provenance | 5.18 Workflow Entry Points | E | T650 | — |
| REQ-558 | Host-level ruleset content access | 5.18 Workflow Entry Points | C | T651 | — |
| REQ-559 | Package model contract (1 sub-part) | 5.2 Extraction and Confidence | E | T652, T653 | — |
| REQ-560 | Build-time package replay | 5.18 Workflow Entry Points | E | T653 | — |
| REQ-561 | Deterministic package emission | 5.18 Workflow Entry Points | E | T654 | — |
| REQ-562 | Convert front-matter exclusion | 5.2 Extraction and Confidence | E | T655 | — |
| REQ-563 | Ruleset package emitter | 5.18 Workflow Entry Points | E | T656 | — |
| REQ-564 | Update-workflow tool-quality remediation | 5.18 Workflow Entry Points | E | T657 | — |
| REQ-565 | Bundled starter Novel | 5.9 Novel Persistence and Transport | C | T658 | — |
| REQ-566 | Starter freshness and provenance | 5.9 Novel Persistence and Transport | C | T659 | — |
| REQ-567 | Tool surface declaration | 5.3 Tools, Resources, and Lookups | C | T660 | — |
| REQ-568 | Surface conformance report | 5.3 Tools, Resources, and Lookups | C | T661, T678 | — |
| REQ-569 | Surface baseline evaluation | 5.3 Tools, Resources, and Lookups | C | T662, T682 | — |
| REQ-570 | Projected catalog | 5.3 Tools, Resources, and Lookups | C | T663, T676, T677 | — |
| REQ-571 | Catalog budgets | 5.3 Tools, Resources, and Lookups | C | T664, T678 | — |
| REQ-572 | Group directory | 5.3 Tools, Resources, and Lookups | C | T665 | — |
| REQ-573 | Precondition enforcement | 5.3 Tools, Resources, and Lookups | C | T666 | — |
| REQ-574 | Turn handles | 5.3 Tools, Resources, and Lookups | C | T667 | — |
| REQ-575 | Cross-group edges | 5.3 Tools, Resources, and Lookups | C | T668, T676 | — |
| REQ-576 | Audited override | 5.3 Tools, Resources, and Lookups | C | T669 | — |
| REQ-577 | Composite session and turn actions | 5.3 Tools, Resources, and Lookups | C | T670 | — |
| REQ-578 | Generated surface conformance | 5.3 Tools, Resources, and Lookups | C | T671, T681 | — |
| REQ-579 | Legacy package rebuild (1 sub-part) | 5.3 Tools, Resources, and Lookups | C | T672 | — |
| REQ-580 | Surface profile precedence | 5.3 Tools, Resources, and Lookups | C | T673, T676, T677 | — |
| REQ-581 | Split-tool compatibility | 5.3 Tools, Resources, and Lookups | C | T674, T675 | — |
| REQ-582 | Action user-goal classification | 5.2 Extraction and Confidence | E | T681 | — |
| REQ-583 | Selection telemetry | 5.3 Tools, Resources, and Lookups | C | T683 | — |
| REQ-584 | Derived routing text | 5.3 Tools, Resources, and Lookups | E | T684 | — |
| REQ-585 | Converted-table tool fidelity | 5.2 Extraction and Confidence | E | T685 | — |
| REQ-586 | Pipeline performance record | 5.7 Determinism, Safety, and Performance | C | T686 | — |
| REQ-587 | Stable catalog prefix | 5.3 Tools, Resources, and Lookups | C | T687 | — |
| REQ-588 | Search result budget | 5.3 Tools, Resources, and Lookups | C | T688 | — |
| REQ-589 | Ruling ledger | 5.8 Synthesis, Lore, and Macros | C | T696 | — |
| REQ-590 | Compression ladder tiers | 5.34 Compression Ladder and Recall | C | T697 | — |
| REQ-591 | Source pointers and traversal | 5.34 Compression Ladder and Recall | C | T698 | — |
| REQ-592 | Budgeted tier assembly | 5.34 Compression Ladder and Recall | C | T699 | — |
| REQ-593 | Recall probes | 5.34 Compression Ladder and Recall | E | T700 | — |
| REQ-594 | Witness provenance | 5.32 Perception Ledger | C | T705 | — |
| REQ-595 | Derived witness attribution | 5.32 Perception Ledger | C | T704 | — |
| REQ-596 | Visibility query | 5.10 World-Model Layer | C | T701, T702 | — |
| REQ-597 | Audibility query | 5.10 World-Model Layer | C | T703 | — |
| REQ-598 | Narrator clearance (1 sub-part) | 5.5 Badges and Access | C | T707, T708, T729, T788 | — |
| REQ-599 | Draft visibility scan (Part a) (2 sub-parts) | 5.5 Badges and Access | C | T709, T710, T757 | — |
| REQ-600 | Visibility audit | 5.5 Badges and Access | C | T711 | — |
| REQ-601 | Canonical state hash | 5.24 Temporal Event Log and Branching | C | T712 | — |
| REQ-602 | Per-event state hash | 5.24 Temporal Event Log and Branching | C | T713 | — |
| REQ-603 | Divergence verification | 5.24 Temporal Event Log and Branching | C | T714 | — |
| REQ-604 | Replay inspection | 5.24 Temporal Event Log and Branching | C | T715 | — |
| REQ-605 | Verification read-only and gated | 5.24 Temporal Event Log and Branching | C | T716 | — |
| REQ-606 | Context ledger sections | 5.3 Tools, Resources, and Lookups | C | T717 | — |
| REQ-607 | Cacheable-prefix hash and ratio | 5.3 Tools, Resources, and Lookups | C | T718 | — |
| REQ-608 | Recall-at-budget probe | 5.3 Tools, Resources, and Lookups | C | T719 | — |
| REQ-609 | On-demand schema disclosure | 5.3 Tools, Resources, and Lookups | C | T720 | — |
| REQ-610 | Per-turn budget allocator | 5.3 Tools, Resources, and Lookups | C | T721 | — |
| REQ-611 | Social-scene cast strategy | 5.20 Narrative Turn Conventions | C | T727 | — |
| REQ-612 | Social-scene speaker selection | 5.20 Narrative Turn Conventions | C | T728 | — |
| REQ-613 | Portable data directory | 5.9 Novel Persistence and Transport | C | T731 | — |
| REQ-614 | Published package integrity | 5.9 Novel Persistence and Transport | C | T732, T776 | — |
| REQ-615 | Novel provenance record | 5.7 Determinism, Safety, and Performance | C | T733, S6 | — |
| REQ-616 | Adventure module provenance (2 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T734 | — |
| REQ-617 | Adventure provenance verification | 5.7 Determinism, Safety, and Performance | C | T735 | — |
| REQ-618 | Ruleset package creator attribution | 5.7 Determinism, Safety, and Performance | C | T736 | — |
| REQ-619 | Reference package provenance emission | 5.7 Determinism, Safety, and Performance | E | T737 | — |
| REQ-620 | Local artifact registry | 5.7 Determinism, Safety, and Performance | C | T738, S6 | — |
| REQ-621 | Artifact admission (4 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T739 | — |
| REQ-622 | Room hazard annotations (3 sub-parts) | 5.10 World-Model Layer | C | T741, T742 | — |
| REQ-623 | Subjective memory record | 5.35 Subjective Memory | C | T743, T753 | — |
| REQ-624 | Subjective memory recording | 5.35 Subjective Memory | C | T743, T744, T753 | — |
| REQ-625 | Subjective memory read and gating | 5.35 Subjective Memory | C | T744, T754 | — |
| REQ-626 | Deterministic briefing selection | 5.35 Subjective Memory | C | T745, T755 | — |
| REQ-627 | Persistence and retention | 5.35 Subjective Memory | C | T746, T757 | — |
| REQ-628 | Separation from recorded state | 5.35 Subjective Memory | C | T747 | — |
| REQ-629 | Recorded-state truth projection | 5.35 Subjective Memory | C | T748 | — |
| REQ-630 | Divergence verdicts | 5.35 Subjective Memory | C | T749 | — |
| REQ-631 | Game Master truth view | 5.35 Subjective Memory | C | T750 | — |
| REQ-632 | Divergence marker in the briefing | 5.35 Subjective Memory | C | T751 | — |
| REQ-633 | Subjective divergence probes | 5.35 Subjective Memory | C | T752 | — |
| REQ-634 | Player-badge memory exposure | 5.35 Subjective Memory | C | T755 | — |
| REQ-635 | Memory reclassification | 5.35 Subjective Memory | C | T756 | — |
| REQ-636 | Facet kinds | 5.26 Character Identity | C | T758 | — |
| REQ-637 | Facet self-awareness | 5.26 Character Identity | C | T759 | — |
| REQ-638 | False but held belief | 5.26 Character Identity | C | T760 | — |
| REQ-639 | Facet valence | 5.26 Character Identity | C | T761 | — |
| REQ-640 | Facet temporal bounds | 5.26 Character Identity | C | T762 | — |
| REQ-641 | Owned contradiction | 5.26 Character Identity | C | T763 | — |
| REQ-642 | Who-they-are renderer | 5.26 Character Identity | C | T764 | — |
| REQ-643 | Identity Player projection | 5.26 Character Identity | C | T765, T771 | — |
| REQ-644 | Deterministic recall score | 5.35 Subjective Memory | C | T766 | — |
| REQ-645 | Budgeted section assembly | 5.35 Subjective Memory | C | T767 | — |
| REQ-646 | Evicted-source reporting | 5.35 Subjective Memory | C | T768 | — |
| REQ-647 | Per-entity retention and consolidation | 5.35 Subjective Memory | C | T769 | — |
| REQ-648 | Subjective recall probes | 5.35 Subjective Memory | C | T770 | — |
| REQ-649 | NPC identity summary | 5.26 Character Identity | C | T772 | — |
| REQ-650 | Shipped update command | 5.18 Workflow Entry Points | C | T773, T776 | — |
| REQ-651 | Startup reconciliation of stale artifacts | 5.18 Workflow Entry Points | C | T774 | — |
| REQ-652 | Stale-artifact health and notice | 5.18 Workflow Entry Points | C | T775 | — |
| REQ-653 | Event-indexed decay | 5.35 Subjective Memory | C | T777 | — |
| REQ-654 | Reinforcement ledger | 5.35 Subjective Memory | C | T778 | — |
| REQ-655 | Derived validity windows | 5.35 Subjective Memory | C | T779 | — |
| REQ-656 | Window-aware displaced verdict | 5.35 Subjective Memory | C | T780 | — |
| REQ-658 | Comparable recall benchmark | 5.35 Subjective Memory | E | T781 | — |
| REQ-659 | Slug derivation | 5.1 Output and Error Contracts | C | T787 | — |
| REQ-660 | Preparation parity | 5.6 State, Lifecycle, Entities, and Adventure Content | C | T792, S17 | — |
| REQ-661 | Context resolution | 5.9 Novel Persistence and Transport | C | T794, T795, T798 | — |
| REQ-662 | Artifact refusal corpus | 5.7 Determinism, Safety, and Performance | C | T808 | — |
| REQ-663 | World clock (Part a) | 5.36 Time and the World Clock | C | T810, T811 | — |
| REQ-664 | World clock (Part b) | 5.36 Time and the World Clock | C | T810 | — |
| REQ-665 | Derived time of day | 5.36 Time and the World Clock | C | T810 | — |
| REQ-666 | Dated countdowns | 5.36 Time and the World Clock | C | T812 | — |
| REQ-667 | Backup inventory (2 sub-parts) | 5.7 Determinism, Safety, and Performance | C | T817 | — |
| REQ-668 | Empty-result reason | 5.1 Output and Error Contracts | C | T818 | — |
| REQ-669 | Output language | 5.3 Tools, Resources, and Lookups | C | T819 | — |
| REQ-670 | Source conversion tooling | 5.2 Extraction and Confidence | E | T825 | — |
| REQ-671 | Durable-parts package emission and build record | 5.18 Workflow Entry Points | E | T826 | — |
| REQ-672 | Ruleset reload operation | 5.18 Workflow Entry Points | C | T827 | — |
| REQ-673 | Package surface declarations | 5.3 Tools, Resources, and Lookups | C | T828 | — |
| REQ-674 | Ruleset index search ranking | 5.3 Tools, Resources, and Lookups | C | T829 | — |
| REQ-675 | Extraction coverage accounting | 5.2 Extraction and Confidence | E | T830 | — |
| REQ-676 | Web source conversion and Build intake | 5.2 Extraction and Confidence | E | T831 | — |

