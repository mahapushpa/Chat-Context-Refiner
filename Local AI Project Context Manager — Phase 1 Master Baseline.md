# AI Chat Context Refiner
## (Formerly: Local AI Project Context Manager)
### Phase 1 — Master Baseline
#### Product, Architecture and Development Planning Baseline

> **Status:** Phase 1 Authoritative Baseline (Development-Locked & Accepted)  
> **Product Identity:** **AI Chat Context Refiner** by **MAPS Technologies** *(formerly designated: Local AI Project Context Manager)*  
> **Purpose:** Canonical product, architecture, safety, and implementation baseline reflecting locked development decisions through Milestones 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, and 11.  
> **Primary V1 form:** Firefox WebExtension (MV3) + Node.js Native Messaging Host for use with the current open ChatGPT conversation and local Markdown Project Master.

---

# 1. Product Definition

The **AI Chat Context Refiner** (formerly designated *Local AI Project Context Manager*, developed by **MAPS Technologies**) is a simple, single-user, same-machine Firefox extension for preserving useful knowledge from AI conversations.

Its purpose is to maintain a compact, authoritative local **Project Master** while the AI conversation remains a working space.

The central principle is:

> **The conversation can be messy. The Project Master should remain clean.**

The extension is primarily intended for technical work such as:

- embedded systems
- hardware
- firmware
- software
- research
- testing and validation
- technical documentation

It can also support a compact summary for general conversations.

The product is local-first and personal. It is not intended to become a collaboration, cloud-storage, project-management, or autonomous-agent system.

---

# 2. The Problem Being Solved

Long AI conversations naturally accumulate:

- obsolete decisions
- repeated explanations
- discarded alternatives
- temporary experiments
- contradictory statements
- old assumptions
- irrelevant discussion

The problem is not that the conversation contains these things. The problem occurs when old information is carried forward as if it were still current.

The practical objective is:

> **Keep the current useful project state while removing superseded information from the active Master.**

This is a progressive **Compress-and-Replace** process, not a conversation archive.

No fixed token-saving percentage is promised.

---

# 3. Core Working Model

There are two complementary environments.

## 3.1 ChatGPT Conversation — Working Space

The current open ChatGPT conversation is used for:

- discussion
- brainstorming
- questions
- experimentation
- reasoning
- testing alternatives
- corrections
- temporary ideas
- deciding between options

The conversation may be long or messy. That is acceptable.

## 3.2 Project Master — Authoritative State

The local Markdown Master contains only useful, accepted, current project knowledge:

- requirements
- constraints
- current specifications
- accepted decisions
- open items
- useful references
- significant historical decisions where future value exists

The Master is the authoritative current project state.

### Authority Rule

> **An AI statement is not automatically project truth.**
>
> **Only accepted information becomes project truth.**

---

# 4. Fundamental Principles

1. The local Project Master is authoritative.
2. The current ChatGPT conversation is a working space, not permanent project memory.
3. AI may propose; the user decides what becomes accepted knowledge.
4. The Master stores useful knowledge, not conversation history.
5. Normal conversation does not automatically modify the Master.
6. Updating is explicitly initiated by the user.
7. No accepted Master change occurs without user approval.
8. The current Master should contain the latest accepted state only.
9. Superseded information should normally be removed from the active Master.
10. Significant historical decisions may be retained in a History section at the end.
11. Prefer simple, reliable behaviour over sophisticated automation.
12. Prefer reliable **silver** capability over fragile **gold** capability.
13. The Master remains a normal editable Markdown file.
14. The tool must not silently delete or alter accepted project data.
15. The design must not depend on capabilities that the AI/browser environment cannot reliably provide.

---

# 5. V1 Application Form

## 5.1 Primary Platform

V1 is a **Firefox Desktop WebExtension**.

The extension is used while working in ChatGPT.

Chrome, Google, Edge, Safari, and other browsers are outside the current V1 scope.

The architecture should remain reasonably portable where this costs little, but cross-browser implementation is not a V1 requirement.

## 5.2 Why Firefox Extension

The extension is useful because the user already works in the browser-based AI conversation.

It can provide:

- a direct user action such as **Update Master**
- access to the current open conversation where Firefox permits it
- a simple project/master interface alongside the conversation
- preparation of current Master context for a new chat
- a local-file workflow without requiring a separate desktop application

The extension should not attempt to become a second AI chat application.

## 5.3 Authentication

The primary workflow assumes the user is already logged in to ChatGPT in Firefox.

V1 should not require the user to enter or store their ChatGPT password.

A separate user-managed OpenAI API key is not a prerequisite for the browser workflow.

The extension must not attempt to extract browser credentials, session cookies, or authentication secrets.

The exact technical mechanism for communicating with ChatGPT remains a development-stage decision and must respect the capabilities and restrictions of Firefox and the ChatGPT web application.

## 5.4 Locked Extension & Native Host Architecture

Development through Milestone 1 established the locked communication and execution stack:

1. **Firefox WebExtension (Manifest V3)**:
   - Strict minimum browser version: Firefox 109.0.
   - Gecko Add-on ID: `local-ai-project-context-manager@local.dev`.
   - Implementation: Plain modern JavaScript (ES6+), HTML5, and CSS3 without build tools, TypeScript, or frontend frameworks.
2. **Node.js Native Messaging Host**:
   - Host Identifier: `local_ai_context_manager`.
   - Communication: Stdio transport with standard 32-bit little-endian binary length prefix framing.
   - Windows Launcher: Batch script wrapper `host.bat` (with `@echo off` to prevent stdout corruption) registered in Windows Registry at `HKCU\Software\Mozilla\NativeMessagingHosts\local_ai_context_manager`.
   - Purpose: Perform controlled, application-specific filesystem operations (`ping`, `master.read`, and future safe writes) without exposing generic shell/filesystem execution to the browser.

---

# 6. V1 Working Scope

The core V1 workflow is:

```text
Current Open Chat
       +
Current Project Master
       ↓
Update Master
       ↓
Identify meaningful changes
       ↓
Generate proposed changes
       ↓
User Review
       ↓
Accept / Modify / Reject
       ↓
Safe Commit
       ↓
Updated Project Master
```

If nothing meaningful changed:

> **No Master Update Required.**

The extension should not continuously analyse every message.

The user decides when reconciliation is needed.

---

# 7. The Most Important Operation — Update Master

The main purpose of the extension is not merely to store a file.

It is to reconcile:

> **What has changed in the current conversation since the last useful Master update?**

The normal update should therefore use:

- the current Master
- the current open ChatGPT conversation
- the last known update checkpoint, where reliably available

The goal is to process the **new discussion since the last sync**, rather than repeatedly treating the entire conversation as new.

## 7.1 Update Checkpoint

Where technically possible, the extension should remember a lightweight checkpoint such as:

- message identifier
- selected message range
- conversation position
- timestamp
- or another reliable marker

The checkpoint is an implementation aid, not project truth.

## 7.2 Full Reconciliation Fallback

If the checkpoint is unavailable, unreliable, or the user requests it, the extension may perform a broader reconciliation using the current conversation and Master.

The user should be able to request a fresh/full reconciliation when needed.

The system must not silently assume that a missing checkpoint means that all old content is new.

---

# 8. Information Lifecycle

```text
Conversation
     ↓
Candidate Information
     ↓
Proposed Change
     ↓
User Review
     ├── No Change
     ├── Minor Change
     ├── Major Change
     ├── Reject
     └── Add Better
     ↓
Accepted Master
```

## Proposed

A suggestion from the user or AI is not yet project truth.

## Accepted

Information explicitly accepted by the user becomes current project knowledge.

## Open / Unconfirmed

Useful information that is not confirmed remains outside accepted project facts.

## Rejected

Rejected information does not enter the active Master.

## Obsolete / Superseded

Previously accepted information that is no longer applicable is normally removed or replaced in the active Master.

Only historically valuable information should remain in History.

---

# 9. Change Classification

The user-facing review model is intentionally simple.

### No Change

The current Master is already correct.

### Minor Change

A small correction or improvement.

### Major Change

A meaningful change affecting requirements, architecture, specifications, or important decisions.

### Reject

The proposed change is not adopted.

### Add Better

A useful improvement is added without replacing valid existing information.

The AI may recommend a classification.

**The user decides.**

Internal implementation may use operations such as add, modify, replace, remove, clarify, or supersede. These are implementation details, not additional user decisions.

---

# 10. Master Content

The Master should remain compact and practical.

Recommended technical structure:

```text
Project Name

1. Executive Summary
2. Requirements
3. Constraints
4. Current Technical Specifications
5. Accepted Decisions
6. Open Items
7. Implementation References
8. History
9. Uncategorized / Other
```

## 10.1 Executive Summary

Short description of the project, objective, major constraints, and current state.

## 10.2 Requirements

What the project must do.

## 10.3 Constraints

What the project must respect.

## 10.4 Current Technical Specifications

Current accepted technical details.

## 10.5 Accepted Decisions

Important decisions defining the current direction.

## 10.6 Open Items

Genuine unresolved matters.

## 10.7 Implementation References

References to source files, drawings, code, documents, and other supporting material.

## 10.8 History

Only meaningful historical changes whose context may matter later.

Routine edits, rejected ideas, obsolete details, and ordinary discussion do not belong here.

## 10.9 Uncategorized / Other

Meaningful project information, operational notes, or general notices that do not fit into the existing structured sections. This section is intentionally a catch-all and must not be used to bypass appropriate classification when an existing section is applicable.

---

# 11. General Conversation Mode

For non-project conversations, the extension may use a simpler summary structure:

```text
1. Summary
2. Important Points
3. Decisions or Conclusions
4. Action Items
5. Open Questions
6. Useful References
7. History
```

The user selects the mode.

Automatic mode detection is not required for V1.

---

# 12. What Belongs in the Master

Keep information because it is useful for future work.

Typical examples:

- new decisions
- corrected information
- materially changed information
- requirements
- constraints
- current specifications
- important open items
- significant improvements
- useful implementation references
- meaningful historical decisions

The governing question is:

> **What from this discussion is worth remembering for future work?**

Not:

> **How much of this conversation can be saved?**

---

# 13. What Does Not Belong in the Active Master

Normally exclude:

- ordinary conversation
- brainstorming
- repeated explanations
- temporary ideas
- AI guesses
- unconfirmed assumptions
- superseded information
- rejected alternatives with no future value
- duplicated source-file content
- complete conversation history

The Master should become progressively cleaner, not progressively larger.

---

# 14. Progressive Refinement — Compress and Replace

The Master is not an append-only log.

The intended behaviour is:

```text
Discussion
    ↓
Useful Information
    ↓
Proposal
    ↓
Review
    ↓
Accepted Knowledge
    ↓
Replace / Update Relevant Master Section
```

Example:

If an earlier decision says:

> Feature X is planned.

and the current discussion establishes:

> Feature X is no longer required.

the active Master should contain the current accepted decision, not both statements.

If the reason for the change is important for future work, a short History entry may be retained.

---

# 15. Proposal Model

A proposal must not directly modify the Master.

Conceptually it contains:

```text
Target Section
Change Type
Current Information
Proposed Information
Reason
Affected Sections
Source / Evidence, where practical
Review Status
```

The exact machine-readable proposal format is deliberately deferred.

The design should not depend on elaborate hidden AI commands.

---

# 16. Section-Oriented Updating

The extension should update the relevant Master section rather than continually appending new versions of the same information.

Normal targeting should use Markdown heading paths.

Example:

```markdown
## Current Technical Specifications
```

Optional stable block identifiers may be introduced only if actual implementation experience shows that headings are insufficient.

If a target is ambiguous, renamed, duplicated, or uncertain:

> **Do not silently replace it.**

Require review.

---

# 17. User Review

The user reviews proposed changes before they become project knowledge.

Show only relevant changes.

Conceptually:

```text
CURRENT
   ↓
PROPOSED
```

A visual/side-by-side diff is desirable.

The user can:

- accept all
- accept selected changes
- modify a proposal
- reject selected changes
- reject all

The AI proposal is never final by itself.

---

# 18. Dependencies and Conflicts

A change may affect more than one Master section.

Example:

```text
Requirement changed
       ↓
Specification affected
       ↓
Decision affected
```

The extension should identify affected sections for review.

It must not silently cascade semantic changes.

If current conversation information conflicts with accepted Master information:

```text
Conflict detected
       ↓
User decides
```

The extension must not silently choose which project fact is correct.

---

# 19. Master Version and Stale Proposal Protection

A proposal should be tied to the Master state from which it was generated.

A practical mechanism is:

```text
Proposal base hash
        =
Current Master hash?
```

If yes, continue.

If no:

```text
Proposal is stale
       ↓
Recalculate / Review
```

A proposal created from an older Master must never be blindly applied over a newer Master.

This is especially important if the user manually edits the Master before approving a proposal.

---

# 20. Manual Editing

The Master remains an ordinary Markdown file.

The user may edit it outside the extension.

The file remains authoritative.

The extension should detect relevant external modification using a content hash or equivalent reliable mechanism rather than relying only on file timestamps.

If a pending proposal was created from an older version:

> **Do not blindly apply it.**

Recalculate or request fresh review.

---

# 21. Local Master Storage

The primary project data model is intentionally simple:

> **Markdown + filesystem.**

No database is required for the Master.

### 21.1 Master Location Model (Option C — Explicit User Selection)

Development through Milestone 2 established the locked Master location model:

1. **Explicit User Selection**:
   - The user explicitly selects/specifies the exact local filesystem path to their Markdown Master file (e.g. `E:\path\to\project_master.md`).
   - There is no fixed global project root directory, and no automatic filesystem scanning or inference.
2. **Persistent Path Storage**:
   - The user-selected path is stored locally in `browser.storage.local` (`selectedMasterPath`) for convenience across popup re-opens.
3. **Controlled Native Host Access (`master.read`)**:
   - The native host validates that the target path ends with `.md`, exists as a regular file, and can be read safely.
   - Target files that do not exist return a structured `FILE_NOT_FOUND` error.
   - Non-Markdown files return a structured `INVALID_TARGET` error.

### 21.2 Master File Limits and Safety Boundaries

1. **Strict File Size Cap**:
   - Master files are strictly capped at **1MB (1,048,576 bytes)**.
   - Files exceeding 1MB are rejected with a controlled `FILE_TOO_LARGE` error.
2. **No Arbitrary Code/File Execution**:
   - The native host provides application-specific actions only (`ping`, `master.read`, and future safe writes). Generic filesystem execution or arbitrary command running is strictly prohibited.

### SQLite

Not required for V1.

It should only be introduced if actual implementation demonstrates a clear need that cannot be handled simply with files.

### JSON

Not required as the project-data store.

Small internal transient data may use JSON if technically convenient, but JSON is not part of the Master architecture.

### TOML

Not required as the project-data store or mandatory configuration layer.

### Metadata

If useful, lightweight Markdown front matter may contain simple metadata such as:

```yaml
---
project_name: Example
content_mode: technical
master_version: 1
---
```

Metadata must remain optional and must not make the Markdown unusable outside the extension.

---

# 22. Supporting Files

Supporting files may be explicitly selected by the user or otherwise reliably associated with the project workflow.

Examples:

- source code
- drawings
- specifications
- documents
- images
- data files

The Master should reference supporting files rather than unnecessarily copying their contents.

Example:

```markdown
- `hardware/schematic/rev_b.pdf` — Main interface schematic
```

A missing referenced file should be reported.

A changed supporting file must not automatically change accepted Master content.

The extension should not upload supporting files to an AI service unless the user explicitly requests or selects them for an operation.

---

# 23. History

History is deliberately small.

It exists to preserve meaningful context when an accepted decision changes.

Example:

```markdown
## History

### 2026-08-23 — Application platform changed
Initial desktop/Python direction was replaced by a Firefox WebExtension for V1.
Reason: the application is intended to be used directly with the browser-based AI conversation.
```

History should not become a second Master.

Use it only when the historical reason may prevent confusion later.

---

# 24. Safe Commit and Recovery

The application must protect the last accepted Master.

A simple mechanism is sufficient:

```text
Current Master
     ↓
Generate Proposed Master
     ↓
Validate
     ↓
User Approval
     ↓
Preserve Previous Valid Master
     ↓
Replace Current Master
```

At minimum, the immediately previous valid Master must remain recoverable.

V1 does not require:

- complex recovery architecture
- cloud recovery
- forensic recovery
- browser-cache reconstruction
- multiple automatic backup generations

Git may later provide deeper project history.

The core safety rule is:

> **Never lose the last accepted Master because of an incomplete or failed update.**

---

# 25. Data Ownership and Privacy

The project data is local to the user's machine.

Privacy and ownership are not intended to become an independent enterprise-policy architecture for this tool.

The user's normal policies for the machine, filesystem, Firefox, ChatGPT account, and AI service remain applicable.

Practical requirements:

- do not silently delete project data
- do not silently modify accepted project information
- send only the context required for the requested AI operation
- do not unnecessarily transmit the complete Master
- do not upload supporting files without user selection
- do not log sensitive project/conversation content by default
- do not store ChatGPT passwords or authentication secrets

Local storage does not mean that information sent to an AI provider remains local.

---

# 26. Destructive Operations

The extension must not automatically:

- delete the Master
- delete accepted information
- delete supporting files
- delete conversations

Deletion or archive decisions remain with the user.

The earlier **Finalize and Purge** concept is not part of V1.

---

# 27. Firefox Integration Boundary

The extension is intended to work with the current open ChatGPT page.

However, the design must distinguish the product objective from browser implementation details.

The extension must not assume:

- unrestricted access to ChatGPT internals
- a permanent or stable ChatGPT DOM
- hidden/private ChatGPT APIs
- system-message injection
- permission to modify ChatGPT behaviour in unsupported ways
- perfect conversation extraction
- perfect automatic message classification

If Firefox or ChatGPT prevents a desired operation, the extension should use a simpler reliable fallback.

Examples of acceptable fallback:

- user selects/copies conversation content
- user pastes/imports content
- extension generates a prompt/context package for the user
- user confirms an operation explicitly

> **The product must not depend on a capability that the environment cannot reliably provide.**

## 27.1 Conversation Acquisition (Option A — Content Script DOM Extraction)

Development through Milestone 3 established the locked conversation acquisition architecture:

1. **Direct In-Browser Acquisition**:
   - Extraction is performed directly from the visible ChatGPT page DOM using a content script (`content/extractor.js`).
   - No external OpenAI/ChatGPT API keys or cloud API access are required for conversation reading.
2. **Structured Content Preservation**:
   - Meaningful conversation formatting is preserved: headings (`#`, `##`, `###`), ordered/unordered lists, code fences with language tags (e.g. ` ```javascript `), blockquotes, and bold/italic text.
   - Raw conversation text is not flattened or duplicated.
   - UI artifacts (copy buttons, feedback widgets, SVG icons, action bars) are stripped cleanly.
3. **Transient In-Memory Transport Representation**:
   - The extracted conversation turns are held in a transient in-memory array: `[ { role: 'user' | 'assistant', content: string } ]`.
   - The raw conversation is not saved to the Master, and is not stored in an intermediate JSON or SQLite database.

## 27.2 Multi-ChatGPT-Tab Selection Rule

The extension handles multiple browser tabs safely without guessing:

1. **Tab Querying**: Queries open tabs targeting the user's active window (`lastFocusedWindow`).
2. **Rule 1 — Single ChatGPT Tab**: If exactly one ChatGPT tab is open in the window, it is targeted directly.
3. **Rule 2 — Multiple ChatGPT Tabs (Active Focus)**: If multiple ChatGPT tabs are open and the currently active tab is a supported ChatGPT conversation, the active tab is used directly.
4. **Rule 3 — Multiple ChatGPT Tabs (Non-ChatGPT Focus)**: If multiple ChatGPT tabs are open and the user opens the popup from a non-ChatGPT tab (e.g. `about:debugging`), the extension renders an in-place dropdown selector listing page titles and URL paths. The user explicitly selects the target conversation (`userSelectedTabId`).
5. **Rule 4 — Zero ChatGPT Tabs**: If no ChatGPT tabs exist, a controlled `[NO_CHATGPT_TAB]` notice is displayed reporting the active non-ChatGPT URL.

## 27.3 Zero-F5 Reload Fallback

1. **Declarative Messaging Primary Path**: Content script communicates directly via `browser.tabs.sendMessage()`.
2. **Dynamic Injection Fallback**: If the extension is reloaded in `about:debugging` while a ChatGPT tab is already open (causing previous message ports to disconnect), the fallback executes `browser.scripting.executeScript()`, directly evaluating and returning the extracted conversation without requiring an F5 page refresh.
3. **Zero Global Dependencies**: The extraction mechanism does not rely on `window.LocalAIContextExtractor` or cross-execution global state.

---

# 28. DOM Dependency

The browser page's DOM is the HTML structure used to display the ChatGPT conversation.

If the extension reads visible conversation content from the page, it may depend on that structure.

This is a technical integration dependency, not part of the Project Master model.

Therefore:

- keep DOM-specific code isolated
- do not spread DOM assumptions through the core
- expect selectors/structure to require maintenance
- provide a manual import/paste fallback
- do not make the Master architecture dependent on DOM scraping

This keeps a ChatGPT UI change from becoming a redesign of the whole application.

---

# 29. No Multiple-Chat Management in V1

V1 works with the **current open ChatGPT conversation**.

The extension does not need to:

- search all ChatGPT history
- manage multiple ChatGPT conversations
- synchronize several open chats
- merge independent chat histories automatically

The Project Master may eventually be useful across many chats, but the extension does not need a multi-chat management system to achieve the core objective.

When starting a new chat, the current Master can be used as the project context.

---

# 30. Context Hydration

Hydration means preparing the current accepted Master for a new AI session.

```text
Current Master
     ↓
Prepare Project Context
     ↓
New ChatGPT Session
     ↓
Continue Work
```

The Master represents the current accepted project state.

It must not be falsely described as:

- a guaranteed system message
- absolute truth
- 100% accurate AI memory

For V1, the simplest reliable method is to provide the current Master as project context.

The extension should not assume that it can inject a true system message into ChatGPT.

---

# 31. New Chat Behaviour

Starting a new chat is optional.

The user may:

- continue the current conversation
- start a new ChatGPT conversation using the current Master
- start an unrelated conversation

The extension should not force a new-chat workflow.

The old conversation remains untouched.

---

# 32. User Interface Scope

Keep V1 small.

Primary actions:

- **Open Project**
- **Create Project / Master**
- **Update Master**
- **Review Changes**
- **Start New Chat Context**
- **Open Master**

Useful status states:

- No project selected
- No Master created
- Master current
- Master modified externally
- Proposal ready for review
- Proposal stale
- Conflict requires review
- Validation failed
- Update failed
- Update committed
- AI integration unavailable
- Referenced file missing

Avoid a large dashboard.

The extension should feel like a small engineering utility, not a project-management application.

---

# 33. User Authority

The user controls:

- project creation
- Master creation
- project/mode selection
- Update Master
- proposal acceptance
- proposal modification
- proposal rejection
- History retention
- new-chat context preparation
- deletion/archive decisions

The AI assists with analysis and proposals.

The AI does not become the autonomous project authority.

---

# 34. Provider Boundary

V1 is designed primarily around ChatGPT/OpenAI because that is the intended working environment.

Provider-specific browser integration should remain isolated from the core logic.

Provider-independent responsibilities include:

- Markdown Master handling
- project organization
- proposal/review workflow
- diff/review
- version handling
- stale detection
- safe commit
- backup/recovery
- context preparation

Additional AI providers are outside V1 scope.

---

# 35. What V1 Is Not

The extension is not intended to become:

- a team collaboration system
- a multi-user knowledge base
- a cloud-storage service
- a cloud synchronization system
- a cross-machine synchronization system
- a source-control replacement
- a backup application
- a project-management system
- an autonomous AI agent
- a guaranteed factual-verification system
- a security/privacy platform
- a database-driven knowledge-management platform

Its core responsibility is:

```text
Current AI Conversation
        ↓
Context Refinement
        ↓
Proposed Changes
        ↓
User Approval
        ↓
Local Project Master
        ↓
Future AI Context
```

---

# 36. Architecture Direction for Development

The implementation separates the system into simple, decoupled responsibilities across the browser extension and the native host.

Implemented Architecture:

```text
Firefox WebExtension (MV3)
│
├── Content Script Extractor (content/extractor.js) [M3]
│     ├── DOM acquisition from visible ChatGPT page
│     ├── Markdown normalization (headings, code fences with lang, lists, quotes)
│     ├── UI noise stripping (copy widgets, SVGs, action bars)
│     └── Direct Promise-based messaging listener (runtime.onMessage)
│
├── Reconciliation Engine (reconciliation/) [M4, M5, M6, M8, M9]
│     ├── Deterministic Preparation (preparation.js: bounded payload, turn index offsetting)
│     ├── Checkpoint Manager (checkpoint-manager.js: root & anchor signatures, incremental slicing, fast-path) [M8]
│     ├── AI Provider Abstraction Boundary (provider-boundary.js: AIProvider contract, GenericAPIProvider, GeminiAPIProvider, MockAIProvider)
│     ├── Semantic Reconciler (reconciler.js: Compress-and-Replace, SHA-256 base hashing, stale validation, persistence, range tracking)
│     └── Deterministic Assembler (assembler.js: heading-path targeting, boundary resolution, section-targeted patching, 1MB safety) [M6, M9]
│
├── Context Hydration Engine (hydration/hydration-engine.js) [M7]
│     ├── Live disk read via native host (master.read)
│     ├── Exact Master Markdown preservation (line-ending normalization only)
│     ├── Prompt-safe transparent context framing (# Local Project Context)
│     ├── Informational stats calculation (characters, words, estimated tokens)
│     └── User-controlled clipboard delivery & read-only preview
│
├── Popup Interface (popup/popup.html, popup.js, popup.css)
│     ├── Multi-Tab Resolution Engine (lastFocusedWindow, in-place dropdown)
│     ├── Master Path Selector & Persistence (browser.storage.local)
│     ├── Master Creation & Lifecycle Controls (Create Standard Master, Apply Accepted Changes)
│     ├── Master Reconciliation & Review View (Accept/Reject, Stale Warning, Incremental Slice Badge, Full Scan Override, Backup Confirmation)
│     ├── Context Hydration Controls (Copy Context for New Chat, Read-Only Preview, Open New AI Chat Shortcut)
│     ├── Chronological Transcript & Extraction Stats Viewer
│     └── Native Host Diagnostics (Ping / Latency / Stdio Verification)
│
├── Native Dialog Helper Window (pages/master-picker.html, master-picker.js) [M6]
│     └── Persistent helper window for native Windows Open/Save file dialogs
│
└── Native Messaging Host (host/index.js & host.bat) [M1, M2, M6, M10]
      ├── Stdio transport with 32-bit LE binary length framing
      ├── master.read (1MB file size cap, .md extension check, normalized SHA-256 hash)
      ├── master.create (standard 8-section technical baseline, FILE_ALREADY_EXISTS guard)
      ├── master.write (baseMasterHash validation, 3-generation .bak.1/.bak.2/.bak.3 backup rotation, .tmp staging, atomic replace) [M6, M10]
      └── ping / diagnostic action
```

---

# 37. Development Priority

The first development target should prove the essential loop:

```text
Open Chat
   ↓
Load Master
   ↓
Update Master
   ↓
Detect useful changes
   ↓
Review proposal
   ↓
Accept / Modify / Reject
   ↓
Safely update Master
```

Then verify:

1. current-chat acquisition
2. incremental reconciliation/checkpointing
3. full reconciliation fallback
4. section-level replacement
5. obsolete-information removal
6. History handling
7. visual diff/review
8. stale proposal protection
9. previous-version recovery
10. new-chat context preparation

Only after these work should convenience features be expanded.

---

# 38. Phase 1 Acceptance Boundary

## Accepted Product Decisions

- Firefox WebExtension as V1 application form
- ChatGPT as the initial AI environment
- current open chat as the working conversation
- one authoritative local Markdown Master
- local-first, single-user, same-machine operation
- technical project mode
- general conversation summary mode
- explicit Update Master operation
- reconciliation with the current Master
- incremental update from the last checkpoint where possible
- broader/full reconciliation fallback
- Compress-and-Replace principle
- user-approved proposals
- No Change / Minor / Major / Reject / Add Better review model
- section-oriented updating
- obsolete-information removal from active Master
- limited History section
- visual diff/review concept
- stale proposal protection
- safe commit
- one previous valid Master recovery copy
- manual editing of Markdown
- supporting-file references
- new-chat context preparation
- no silent deletion or modification
- simple-first architecture
- silver-over-gold principle
- Markdown + filesystem as the primary data model
- no required SQLite
- no required JSON project-data store
- no required TOML configuration layer

## Locked Implementation Decisions (Milestones 1–11)

- **Extension Framework**: Firefox Desktop Manifest V3 (strict minimum Firefox 109.0, Gecko ID: `local-ai-project-context-manager@local.dev`).
- **Frontend Stack**: Plain modern JavaScript (ES6+), HTML5, and CSS3 without build tools, TypeScript, or frontend frameworks.
- **Native Host Transport**: Node.js stdio with 32-bit little-endian binary length framing (`host/index.js` + `host.bat` with `@echo off` registered in Windows Registry).
- **Master Location**: Option C (explicit user-selected local Markdown Master path saved in `browser.storage.local`).
- **Master Safety Limits**: Strictly enforced `.md` file extension and 1MB (1,048,576 bytes) file size cap with `FILE_TOO_LARGE` rejection.
- **Conversation Acquisition**: Option A (in-browser DOM extraction via `content/extractor.js` without external API keys).
- **Markdown Normalization**: Structured normalization preserving headings, code blocks with language tags, lists, blockquotes, and bold/italics while stripping UI noise and copy widgets.
- **Transport Representation**: In-memory transient array `[ { role, content } ]` without intermediate database persistence.
- **Target Tab Resolution**: Strict 4-rule multi-tab resolution (`lastFocusedWindow`, direct active-tab focus, in-place dropdown for non-active focus, `[NO_CHATGPT_TAB]` error).
- **Zero-F5 Reload Fallback**: Top-level script evaluation returning direct extraction results from `browser.scripting.executeScript()` without global variable dependencies.
- **Hybrid Reconciliation Architecture**: Deterministic input preparation (normalization, bounded payload generation) combined with AI semantic reasoning for candidate change identification (Compress-and-Replace).
- **Pluggable AI Provider Abstraction Boundary**: Isolated `AIProvider` base contract, test `MockAIProvider`, `GenericAPIProvider`, and `GeminiAPIProvider` preventing hard-coding to any specific vendor or model.
- **Candidate Change Operations**: Structured candidate operations `ADD`, `MODIFY`, `REMOVE` with target section, current content, proposed content, rationale, and evidence quote.
- **Proposal Persistence & Stale Protection (Milestone 5)**: Proposals stored in `browser.storage.local` with normalized SHA-256 `baseMasterHash`. Live verification flags stale proposals (`isStale: true`) and blocks acceptance if the Master file has diverged.
- **Controlled Master Creation & Checkpoint Reset (Milestone 6)**: `master.create` initializes standard 9-section technical baseline (`STANDARD_TECHNICAL_TEMPLATE`), invalidates any prior checkpoint for that path, and rejects existing target files with `FILE_ALREADY_EXISTS` to prevent accidental overwrites.
- **Deterministic Master Assembler (Milestone 6)**: `applyProposalsToMaster` parses heading blocks, applies accepted changes to targeted sections, and validates assembled content $\le$ 1MB.
- **Safe Master Write & Atomic Replacement (Milestone 6, Milestone 10)**: `master.write` verifies live disk `baseMasterHash`, rotates a bounded 3-generation backup (`<path>.bak.1`, `<path>.bak.2`, `<path>.bak.3`), stages new content to `<path>.<timestamp>.tmp`, and performs atomic replacement via `fs.renameSync` / `fs.promises.rename`.
- **No Autonomous File Writing**: Physical filesystem creation and modification occur strictly upon explicit user interaction (`Create Standard Master` / `Apply Accepted Changes to Master`).
- **Authoritative Live Read for Hydration (Milestone 7)**: Context Hydration executes a live `master.read` to ensure on-disk authoritative state is used rather than in-memory cache.
- **Exact Master Content Preservation (Milestone 7)**: Master content is preserved verbatim in the hydration payload, normalizing only CRLF line endings (`\r\n` $\to$ `\n`).
- **Prompt-Safe Context Framing (Milestone 7)**: Framed with a clean, transparent Markdown header (`# Local Project Context: <Title>`) without artificial conversational prompt instructions or false system-injection claims.
- **Read-Only Context Preview & User-Controlled Clipboard Delivery (Milestone 7)**: Delivers packaged context directly to the clipboard (`navigator.clipboard.writeText`) alongside a strictly read-only preview container. Convenience button opens `https://chatgpt.com/` without autonomous DOM injection, simulated typing, or automated message submission.
- **Informational Metric Calculation (Milestone 7)**: Computes and displays character count, word count, and estimated tokens for user inspection without imposing artificial limits or blocking hydration.
- **Conversation Identity via Root Turn Signature (Milestone 8)**: Checkpoints verify conversation identity using turn 0 role and content hash (`rootSignature`), avoiding fragile dependence on mutable page URLs.
- **Anchor Candidate Verification (Milestone 8)**: Candidate turn index is treated only as a candidate position; role and SHA-256 content hash (`lastTurnSignature`) must match before incremental slicing is allowed.
- **Safe Fallback to Full Reconciliation (Milestone 8)**: Any divergence in earlier turns, conversation truncation, mismatched root signature, or Master hash divergence (`checkpoint.baseMasterHash` differs from live disk Master hash) automatically falls back to full reconciliation without guessing.
- **Strict Checkpoint Advancement Rules (Milestone 8)**: Checkpoint advances only after successful atomic Master commit (`master.write`) or after `noChangeRequired` when the complete supplied range was verified fully evaluated (`evaluatedFully: true`). Rejection, stale proposals, or failed writes retain the prior checkpoint.
- **Zero-New-Turns Fast-Path (Milestone 8)**: When an unchanged conversation is evaluated against an up-to-date checkpoint, the engine detects 0 new turns and reports up to date immediately without invoking AI provider APIs.
- **Manual Full Scan Fallback (Milestone 8)**: Provides an explicit `Full Scan` action allowing the user to bypass the checkpoint on demand.
- **Fresh Acquisition on Reconciliation**: `Update Master` and `Full Scan` automatically acquire the live conversation from the active ChatGPT tab and read the current Master from disk immediately prior to reconciliation, decoupling fresh source acquisition from checkpoint evaluation.
- **Pure Markdown Heading-Path Targeting (Milestone 9)**: Preserves pure Markdown without synthetic HTML comments or proprietary block IDs. Section targets are resolved via normalized heading names (`normalizeHeadingName`) with substring fallback and EOF append for non-existent sections.
- **Update Protection Invariants (Milestone 9)**: Protected by `baseMasterHash` validation, previous-version backup (`.bak.1`), and atomic replacement.
- **Deterministic Duplicate Heading Limitation (Milestone 9)**: Duplicate matching headings target the first occurrence. This is deterministic, but ambiguous custom Masters may require future review if such use becomes significant.
- **Bounded Multi-Generation Backup Rotation (Milestone 10)**: Maintains exactly `.bak.1`, `.bak.2`, and `.bak.3` via descending copy rotation before atomic replacement. Legacy unnumbered `.bak` is treated as migration input only and is not maintained. Pre-write validation failures (stale hash, size cap) abort before rotating backups.
- **ChatGPT UI/DOM Resilience & Streaming Protection (Milestone 11)**: Extractor implements multi-tier turn discovery (article/test IDs, data-message-author-role, semantic turn classes), multi-signal active streaming detection (rejecting in-flight extractions with `STREAMING_IN_PROGRESS` to prevent truncated turns), narrow evidence-based thought block filtering, and exact sequential turn preservation without arbitrary deduplication.

## Deferred / Next Milestone Decisions

- *(All Phase 1 deferred decisions have been formally investigated, resolved, and development-locked through Milestones 1–11).*

---

# 39. Phase 1 Acceptance Criteria

The Phase 1 baseline is considered implementation-ready when the future development can satisfy these conditions:

1. The user can create a local Markdown Master.
2. The extension works with the current open ChatGPT conversation.
3. The user can explicitly request **Update Master**.
4. The system can identify meaningful changes rather than simply append conversation text.
5. Existing accepted information can be replaced by newer accepted information.
6. Superseded information can be removed from the active Master.
7. The system can distinguish proposed information from accepted information.
8. The user can accept, modify, or reject proposed changes.
9. Rejection leaves the Master unchanged.
10. A failed update leaves the previous valid Master recoverable.
11. An outdated proposal is detected as stale.
12. The Master remains ordinary readable/editable Markdown.
13. Manual Master edits are respected.
14. A full reconciliation fallback exists when incremental acquisition is unavailable.
15. A new AI session can be prepared from the current accepted Master.
16. The extension does not require a separate ChatGPT password or stored browser credentials.
17. The system does not silently delete project data.
18. Core functionality remains understandable and useful without sophisticated infrastructure.

---

# 40. Development Prompt Preparation Boundary

This document is the **single Phase 1 product and architecture baseline** for preparing the coding-AI development prompt.

The future development prompt should derive requirements from this document.

The coding AI must not silently:

- reintroduce desktop/Python architecture
- add SQLite merely because it is familiar
- add JSON/TOML as a project database
- expand V1 to Chrome or other browsers
- create multi-chat management
- invent cloud synchronization
- require an API key when the browser workflow does not require one
- depend on hidden ChatGPT capabilities
- create complex recovery infrastructure
- turn the tool into a project-management system

Where this baseline intentionally leaves an implementation decision open, the coding prompt should either make a clearly stated engineering choice or ask for a decision before coding.

---

# 41. Final Design Principle

> **Keep the extension small enough to build, but the Master reliable enough to trust.**

---

# Appendix A — Useful Concepts Retained from the Earlier Firefox Blueprint

The earlier Firefox-oriented blueprint contained several useful ideas that are retained here as concepts, while its over-specific assumptions are not treated as requirements.

## A.1 Dual-Track Model

```text
CHAT / WORKING SPACE          LOCAL MASTER
--------------------          ----------------------
Explore                       Current requirements
Discuss                       Current constraints
Test                          Accepted decisions
Make mistakes                 Current specifications
Try alternatives              Open items
Correct                       Useful references
```

The two tracks are related but do not have equal authority.

## A.2 Block-Oriented Updating

The earlier `[UPDATE_BLOCK: Target Name]` idea captures a useful principle:

> Update the intended Master section instead of continually appending another version.

The exact command/tag mechanism is not adopted as a V1 requirement.

## A.3 Visual Diff

The earlier proposal for a side-by-side review panel is useful and retained as a UI direction.

The specific Monaco or diff-match-patch choice is not fixed.

## A.4 Local File as Durable State

The earlier blueprint correctly identified the local Markdown file as the durable project state.

The V1 design retains this principle without requiring a particular browser file API.

## A.5 Browser Integration

The earlier blueprint proposed direct browser mechanisms such as DOM observation and File System Access APIs.

These remain possible implementation techniques only.

The core architecture must not depend on any one of them.

---

# Appendix B — Earlier Ideas Explicitly Not Carried Forward

The following ideas from earlier material are intentionally not V1 requirements:

- guaranteed 80% token reduction
- "absolute, 100% accurate" project state
- automatic system-message injection
- bypassing or reconstructing cloud memory
- complex failover/recovery matrices
- automatic purge/swapping
- continuous synchronization of every message
- multi-chat synchronization
- IndexedDB as a required project-data store
- SQLite as a required database
- elaborate API/key architecture
- Chrome/other-browser support in V1
- autonomous conflict arbitration
- autonomous file modification

These are either unreliable, unnecessary, or outside the simple V1 objective.

---

# Appendix C — Practical V1 Working Example

A typical session should look like this:

```text
1. User opens ChatGPT in Firefox.
2. User opens/selects the project Master.
3. User discusses the project normally.
4. Earlier decisions may be corrected or replaced.
5. User clicks "Update Master".
6. Extension considers the new discussion since the last checkpoint.
7. Extension compares it with the current Master.
8. It proposes only meaningful changes.
9. User reviews the changes.
10. User accepts, modifies, or rejects them.
11. Accepted changes update the Master.
12. Superseded active information is removed/replaced.
13. A meaningful historical change may be added to History.
14. The previous valid Master remains recoverable.
15. User can later start a new ChatGPT conversation using the current Master.
```

This is the core product.

Everything else is secondary.
