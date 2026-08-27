# AI Chat Context Refiner
*(Formerly: Local AI Project Context Manager)*

> **Company:** MAPS Technologies  
> **Status:** Phase 1 Development & Live Acceptance Complete (Milestones 1–11 & LT0–LT11 Verified & Accepted)  
> **Application Form:** Firefox WebExtension (Manifest V3) + Node.js Native Messaging Host  
> **Primary Data Model:** Authoritative Local Markdown (`.md`) File + Pure Local Filesystem

---

## 1. Product Overview

The **AI Chat Context Refiner** (developed under the project identity *Local AI Project Context Manager* by **MAPS Technologies**) is a single-user, same-machine, local-first Firefox extension designed to preserve durable, accepted technical project knowledge across multiple AI conversations while treating the conversation as a flexible working space.

### Core Principle
> **The conversation can be messy. The Project Master should remain clean.**

---

## 2. Architecture & Component Structure

```text
Local-Hydration-Engine/
├── Local AI Project Context Manager — Phase 1 Master Baseline.md   (Authoritative Baseline)
├── extension/                                                      (Firefox MV3 Extension)
│   ├── manifest.json                                               (Gecko ID, MV3, permissions)
│   ├── background/
│   │   └── background.js                                           (Extension lifecycle, Native Host bridge)
│   ├── content/
│   │   └── extractor.js                                            (ChatGPT DOM acquisition, M11 resilience)
│   ├── hydration/
│   │   └── hydration-engine.js                                     (Prompt-safe Context Hydration, M7)
│   ├── pages/
│   │   ├── master-picker.html                                      (Native Windows file dialog helper, M6)
│   │   └── master-picker.js
│   ├── popup/
│   │   ├── popup.html                                              (Main user interface)
│   │   ├── popup.css                                               (Visual styling)
│   │   └── popup.js                                                (Controller, state management, M1–M11 UI)
│   └── reconciliation/
│       ├── assembler.js                                            (Deterministic heading-path assembler, M6, M9)
│       ├── checkpoint-manager.js                                   (Root & anchor signature slicing, M8)
│       ├── preparation.js                                          (Reconciliation input payload builder, M4, M8)
│       ├── provider-boundary.js                                    (Pluggable AI provider contracts & mock rules, M4)
│       └── reconciler.js                                           (Candidate change reasoning engine, M5, M8)
├── host/                                                           (Node.js Native Messaging Host)
│   ├── index.js                                                    (32-bit LE stdio framing, atomic writes, M10 3-gen backup)
│   ├── host.bat                                                    (Windows execution wrapper with @echo off)
│   ├── manifest.json                                               (Native messaging host manifest)
│   └── register_host.bat                                           (Windows Registry registration script)
└── tests/                                                          (Automated Test Suites M1–M11)
    ├── test-extractor.js                                           (M3 extractor & normalization tests)
    ├── test-host-framing.js                                        (M1 stdio framing & ping tests)
    ├── test-milestone2.js                                          (M2 controlled master.read tests)
    ├── test-reconciliation.js                                      (M4 hybrid reconciliation tests)
    ├── test-real-provider.js                                       (M4 real-provider boundary tests)
    ├── test-milestone5.js                                          (M5 proposal persistence & stale hash tests)
    ├── test-milestone6.js                                          (M6 master.create & atomic write tests)
    ├── test-tab-resolution.js                                      (M3 multi-tab window resolution tests)
    ├── test-hydration-engine.js                                    (M7 context hydration engine tests)
    ├── test-milestone8.js                                          (M8 checkpoint & incremental slicing tests)
    ├── test-milestone9.js                                          (M9 heading-path targeting tests)
    ├── test-milestone10.js                                         (M10 3-generation backup rotation tests)
    └── test-milestone11.js                                         (M11 ChatGPT DOM resilience & streaming tests)
```

---

## 3. Milestone Implementation Status (Milestones 1–11)

| Milestone | Scope & Functional Capability | Implementation State | Verification Status |
| :--- | :--- | :---: | :---: |
| **M1** | Native Host stdio 32-bit LE binary length framing & diagnostic ping | **Locked** | Passed (`test-host-framing.js`) |
| **M2** | Controlled `master.read` with 1MB size limit & `.md` extension safety | **Locked** | Passed (`test-milestone2.js`) |
| **M3** | ChatGPT conversation DOM acquisition, Markdown normalization, & tab resolution | **Locked** | Passed (`test-extractor.js`, `test-tab-resolution.js`) |
| **M4** | Hybrid reconciliation preparation & pluggable AI provider abstraction boundary | **Locked** | Passed (`test-reconciliation.js`, `test-real-provider.js`) |
| **M5** | Candidate change identification, proposal persistence, & live stale hash protection | **Locked** | Passed (`test-milestone5.js`) |
| **M6** | Safe `master.create` with template, deterministic section assembly, & atomic writes | **Locked** | Passed (`test-milestone6.js`) |
| **M7** | Context Hydration Engine: verbatim Master preservation, prompt framing, clipboard delivery | **Locked** | Passed (`test-hydration-engine.js`) |
| **M8** | Checkpoint persistence, root & anchor signature verification, and incremental turn slicing | **Locked** | Passed (`test-milestone8.js`) |
| **M9** | Stable Section/Block Identity: Heading-path targeting confirmed; synthetic block IDs closed as NOT REQUIRED | **Locked** | Passed (`test-milestone9.js`) |
| **M10** | Bounded 3-generation Master backup rotation (`.bak.1`, `.bak.2`, `.bak.3`) & recovery safety | **Locked** | Passed (`test-milestone10.js`) |
| **M11** | ChatGPT DOM resilience, multi-signal active streaming protection, & thought block filtering | **Locked** | Passed (`test-milestone11.js`) |

---

## 4. Status of Previously Deferred Decisions

All Phase 1 deferred decisions have been formally investigated, resolved, and locked:
- **Context Hydration (M7)**: Implemented as prompt-safe, read-only verbatim context builder with clipboard delivery.
- **Incremental Reconciliation & Checkpoint Persistence (M8)**: Implemented using conversation root signatures (turn 0) and candidate anchor signatures (role + content hash).
- **Synthetic Block IDs (M9)**: Investigated and **formally closed as NOT REQUIRED**. Pure Markdown heading-path targeting retained.
- **Multi-Generation Backup Rotation (M10)**: Implemented as bounded 3-generation descending copy rotation (`.bak.1`, `.bak.2`, `.bak.3`).
- **ChatGPT UI/DOM Resilience (M11)**: Implemented with 3-tier fallback selectors, multi-signal streaming detection, and narrow thought-block filtering.

**Conclusion:** No unresolved Phase 1 implementation decisions remain.

---

## 5. Running the Complete Automated Test Suite

To run all automated test suites across Milestones 1–11:

```bash
node tests/test-extractor.js
node tests/test-host-framing.js
node tests/test-milestone2.js
node tests/test-reconciliation.js
node tests/test-real-provider.js
node tests/test-milestone5.js
node tests/test-milestone6.js
node tests/test-tab-resolution.js
node tests/test-hydration-engine.js
node tests/test-milestone8.js
node tests/test-milestone9.js
node tests/test-milestone10.js
node tests/test-milestone11.js
```

All 13 standard test suites execute offline and pass with a 100% pass rate.

