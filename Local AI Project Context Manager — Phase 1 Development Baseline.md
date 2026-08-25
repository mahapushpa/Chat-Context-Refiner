# Local AI Project Context Manager
## Phase 1 — Development Baseline
### Cleaned and Realigned Baseline for Development Planning (Historical Pre-Implementation Planning Baseline)

> **Document Status:** Historical Development Planning Baseline (Pre-Implementation)  
> **Authoritative Phase 1 Baseline:** See [`Local AI Project Context Manager — Phase 1 Master Baseline.md`](./Local%20AI%20Project%20Context%20Manager%20%E2%80%94%20Phase%201%20Master%20Baseline.md) for the development-locked baseline reflecting locked decisions across Milestones 1–11.

---

# 1. Product Definition

The **Local AI Project Context Manager** is a simple, single-user, same-machine, local-first application for preserving useful knowledge from AI conversations.

Its purpose is to maintain a compact, authoritative **Project Master** that can be used to continue work across multiple AI conversations.

The central principle is:

> **The conversation can be messy. The Project Master should remain clean.**

The application is primarily intended for technical work such as:

- embedded systems
- hardware
- firmware
- software
- research
- testing and validation
- technical documentation

It also supports **General Conversation Mode** for preserving useful information from non-project conversations.

The initial product is for personal/local use. It is not a collaboration or cloud project-management system.

---

# 2. Core Working Model

The system has two different roles.

## 2.1 AI Conversation — Working Space

The conversation is used for:

- discussion
- brainstorming
- questions
- experimentation
- reasoning
- testing alternatives
- corrections
- temporary ideas
- exploring approaches

The conversation may be long, repetitive, contradictory, or messy.

That is acceptable.

## 2.2 Project Master — Authoritative State

The local Markdown Project Master contains only useful accepted project knowledge, such as:

- requirements
- constraints
- current specifications
- accepted decisions
- open items
- useful references
- significant rejected approaches where future value exists

The Project Master is the authoritative current project state.

### Authority Rule

> **An AI statement is not automatically project truth.**
>
> **Only accepted information becomes project truth.**

---

# 3. Fundamental Principles

1. The local Project Master is authoritative.
2. AI conversation is a working space, not the permanent project memory.
3. AI may propose; the user decides what becomes accepted knowledge.
4. The master stores useful knowledge, not conversation history.
5. Normal conversation does not automatically modify the master.
6. Master refinement is explicitly initiated by the user.
7. No accepted master change occurs without user approval.
8. Prefer simple, reliable behaviour over sophisticated automation.
9. The master remains useful independently of a particular AI provider.
10. The master remains a normal editable Markdown file.
11. The system must not silently delete or alter accepted project data.
12. Prefer reliable **silver** capability over fragile **gold** capability.
13. Core local functions should remain useful even when an AI provider is unavailable.

---

# 4. Product Scope and Boundaries

## 4.1 Included

The product includes:

- local project management
- local Markdown masters
- multiple conversations per project
- technical and general content modes
- conversation import/paste
- AI-assisted master refinement
- proposed changes
- user review
- accept / modify / reject
- section-level updating
- stale proposal detection
- safe master commit
- previous valid version protection
- supporting-file references
- preparation of context for a new AI conversation

## 4.2 Explicitly Not Included

The initial product is not:

- a team collaboration system
- a multi-user knowledge base
- a cloud-storage service
- a cloud synchronization system
- a cross-machine synchronization system
- a project-management system
- a source-control replacement
- a backup application
- an autonomous AI agent
- a guaranteed factual-verification system
- a system that can determine user acceptance perfectly
- a security/privacy platform with independent organisational policies

The user's normal machine, filesystem, browser, and AI-service policies remain outside the application's scope.

---

# 5. Content Modes

The application supports two modes.

## 5.1 Technical Project Mode

Typical use:

- engineering projects
- hardware
- firmware
- embedded systems
- software
- medical-device engineering
- research
- testing
- technical documentation

Recommended master structure:

```text
1. Executive Summary
2. Requirements
3. Constraints
4. Current Technical Specifications
5. Accepted Decisions
6. Open Items
7. Implementation References
8. Discarded Significant Approaches
```

The exact sections may evolve with actual project use.

## 5.2 General Conversation Mode

Used for useful non-project conversations.

Recommended structure:

```text
1. Summary
2. Important Points
3. Decisions or Conclusions
4. Action Items
5. Open Questions
6. Useful References
```

The user selects the mode.

Automatic mode detection may be considered later, but it must remain advisory and must never establish project truth automatically.

The mode may be changed later.

---

# 6. Project and Master Model

A project has one current authoritative master.

A project may have multiple AI conversations:

```text
Project
├── Hardware Chat
├── Software Chat
├── Documentation Chat
└── Testing Chat
        │
        ▼
   One Project Master
```

Any relevant conversation may generate proposals against the same master.

Conflicting proposals are shown to the user; the system does not silently arbitrate semantic conflicts.

The chat/project name may be used as the human-readable master filename.

Example:

```text
MAPS NamingTool
        ↓
MAPS NamingTool.md
```

A separate project ID/UUID is not required merely for naming. A stable internal identifier may be introduced later if implementation needs justify it.

---

# 7. Project Master Format

The Project Master is a normal Markdown file.

Requirements:

- human-readable
- AI-readable
- editable outside the application
- lightweight
- filesystem-based
- no proprietary master format
- no database requirement for the core master

## 7.1 Optional Metadata

Lightweight YAML front matter may be used:

```yaml
---
project_name: Example
content_mode: technical
master_version: 1
tool_schema_version: 1
---
```

Metadata is optional and manually editable.

It must not make the Markdown unusable outside the application.

Stable IDs and timestamps may be added later if implementation needs justify them.

---

# 8. What Belongs in the Master

Keep information because it is useful for future project work.

Typical accepted content:

- new decisions
- corrected information
- materially changed information
- requirements
- constraints
- current specifications
- important open items
- significant improvements
- useful implementation references
- significant rejected approaches whose future rationale matters

The governing question is:

> **What from this discussion is worth remembering for future work?**

Not:

> **How much of this conversation can be saved?**

---

# 9. What Does Not Belong in the Master

Normally exclude:

- ordinary conversation
- brainstorming
- repeated explanations
- temporary ideas
- AI guesses
- unconfirmed assumptions
- obsolete information
- rejected alternatives with no future value
- duplicated source-file content
- complete conversation history

The master should become progressively cleaner, not progressively larger.

---

# 10. Information Lifecycle

```text
Discussion
    ↓
Candidate Information
    ↓
Proposal
    ↓
User Review
    ├── Accept
    ├── Modify
    ├── Reject
    └── Keep Open / Unconfirmed
    ↓
Accepted Master
```

## 10.1 Proposed

A suggestion from the user or AI is not yet project truth.

## 10.2 Accepted

Information explicitly accepted by the user becomes authoritative project knowledge.

## 10.3 Open / Unconfirmed

Useful information that is not confirmed remains outside accepted project facts.

## 10.4 Rejected

Rejected information does not enter the active master.

## 10.5 Obsolete

Previously accepted information that is no longer applicable is normally removed from the active master.

Only historically valuable information should be retained.

---

# 11. Conservative Acceptance Rules

The AI must distinguish explicit information from inference.

The following are **not automatically accepted**:

- a user question
- a tentative preference
- an example
- an AI suggestion
- an AI inference
- an unverified external fact

If acceptance is ambiguous, treat the information as proposed or open.

Only the user can accept a proposed change.

Where practical, accepted changes should retain a source/evidence reference.

---

# 12. Progressive Refinement

The system follows a **Compress-and-Replace** principle.

Compression does not simply mean summarising the conversation.

It means refining useful discussion into accepted project knowledge and updating the relevant master section.

```text
AI Discussion
      ↓
Useful Information
      ↓
Proposal
      ↓
User Review
      ↓
Accepted Knowledge
      ↓
Update Relevant Master Section
```

Do not continually append new versions of the same information.

The current accepted version should replace or update the relevant master section.

---

# 13. Change Classification

The user-facing review model is intentionally simple:

### No Change
Existing master information remains valid.

### Minor Change
Small correction or improvement.

### Major Change
Meaningful change affecting requirements, architecture, specifications, or important decisions.

### Reject
The proposal is not adopted.

### Add Better
A useful improvement is added without necessarily replacing existing information.

The AI may recommend a classification.

The user decides.

Internal implementation may later distinguish operations such as:

- add
- modify
- replace
- remove
- clarify
- supersede

These are implementation concepts, not additional user decisions.

---

# 14. Master Update Workflow

The primary workflow is explicitly initiated by the user:

> **Update Master**

```text
Current Conversation
        +
Current Master
        ↓
Identify Useful Changes
        ↓
Generate Proposal
        ↓
Validate Proposal Context
        ↓
User Review
        ↓
Accept / Modify / Reject
        ↓
Safe Commit
        ↓
Updated Master
```

If no meaningful change exists:

> **No Master Update Required.**

Normal conversation does not automatically modify the master.

---

# 15. Proposal Model

A proposal must not directly modify the master.

Conceptually, a proposal contains:

```text
Proposal ID
Project / Master identity
Base master version or content hash
Source provider, where known
Source conversation/import, where known
Target section or block
Change classification
Current information
Proposed information
Reason
Evidence/source reference, where practical
Confidence/certainty, where useful
Affected sections
Dependencies
Review status
```

The exact serialization is deliberately deferred.

The design must not depend on elaborate hidden AI commands.

---

# 16. Section and Block Updating

Markdown heading paths are the normal section-identification mechanism.

Example:

```text
## Current Technical Specifications
```

Optional stable block IDs may be introduced where repeated reliable updating requires them.

Example:

```markdown
<!-- ctx:block=id:technical-specifications -->
## Current Technical Specifications
...
<!-- ctx:end -->
```

Rules:

- duplicate IDs are not allowed
- ambiguous targets require user review
- renamed sections require review
- the system must never silently replace an uncertain target

Complex block markup is not required everywhere.

---

# 17. Proposal Review

The user reviews proposed changes before they become project knowledge.

Show only relevant changes.

Conceptually:

```text
CURRENT
   ↓
PROPOSED
```

A side-by-side or visual diff is desirable.

Unchanged sections should normally not be displayed.

The user can:

- accept all
- accept selected changes
- modify a proposal
- reject selected changes
- reject all

The AI proposal is never final by itself.

---

# 18. Dependencies and Conflicts

If a proposed change affects other master sections, the affected sections should be identified.

Example:

```text
Requirement changed
      ↓
Specification affected
      ↓
Decision affected
```

The system should show the impact for review.

It must not silently cascade changes.

If new information conflicts with accepted information:

```text
Conflict detected
      ↓
User resolves
```

The system must not silently choose between contradictory project facts.

For multiple local chats:

- non-overlapping additions may be combined for review
- overlapping modifications require review
- contradictory values require explicit resolution
- removal of a section modified elsewhere must be flagged

---

# 19. Stale Proposal Protection

Every proposal must be tied to the master version or content hash from which it was generated.

Before commit:

```text
Proposal base hash == Current Master hash?
        │
   ┌────┴────┐
  Yes        No
   │          │
Continue    Stale
              ↓
       Recalculate / Review
```

A stale proposal must never be blindly applied over a newer master.

---

# 20. External Manual Editing

The user may edit the Markdown master outside the application.

The file remains authoritative.

The application should detect external modification using a content hash or equivalent reliable mechanism, rather than relying only on timestamps.

If the master changes after a proposal was generated:

- mark the proposal stale
- do not apply it blindly
- recalculate or request fresh review

---

# 21. Safe Commit and Validation

The master must not be destroyed during an update.

Conceptual commit sequence:

1. Read current master.
2. Verify proposal base version/hash.
3. Generate complete proposed master.
4. Validate proposed master.
5. Write temporary file in the same directory.
6. Flush and close temporary file.
7. Preserve previous valid version.
8. Atomically replace current master.
9. Report result and new version.

At minimum, validate:

- non-empty file
- valid UTF-8
- valid front matter, if used
- required sections for selected mode
- no duplicate stable block IDs, if used
- no unresolved internal proposal markers

At least the immediately previous valid version must remain recoverable.

Exact backup count, naming, and storage are implementation decisions.

---

# 22. Recovery Philosophy

Do not build a large recovery architecture for V1.

The required safety principle is:

> **Never lose the last accepted master because of an incomplete update.**

Not required for Phase 1:

- millisecond recovery
- browser-cache reconstruction
- cloud-history reconstruction
- forensic recovery
- complex transaction infrastructure

A simple previous-valid-version mechanism is sufficient.

---

# 23. Initial Master Creation

A project may begin from an existing AI conversation.

```text
Existing Conversation
        ↓
Extract Useful Information
        ↓
Generate Initial Proposal
        ↓
User Review
        ↓
Initial Accepted Master
```

The extracted information is still a proposal until reviewed.

Do not create the initial master as a compressed copy of the entire conversation.

---

# 24. Conversation Acquisition

The initial implementation must have at least one reliable method that does not depend on browser integration:

- import conversation text/export; or
- paste selected conversation text

Direct ChatGPT/OpenAI conversation acquisition may be added later.

Where practical, the application should track an update checkpoint such as:

- imported transcript identifier
- selected message range
- message identifier
- timestamp

The purpose is to avoid repeatedly processing the same content.

If conversation content cannot be reliably acquired, ask the user to import or paste it rather than silently guessing.

---

# 25. Context Hydration

Hydration means preparing accepted master content for use in a new AI session.

```text
Current Accepted Master
        ↓
Prepare Project Context
        ↓
New AI Session
        ↓
Continue Work
```

The supplied master represents the current accepted project state.

It must not be falsely described as a system message or guaranteed to be perfectly accurate.

For V1, the simplest reliable hydration method is to provide the current master.

Selective section hydration may be considered later if actual context size becomes a practical problem.

No fixed token-reduction percentage is promised.

---

# 26. New Chat Behaviour

Starting a new chat is optional.

The user may:

- continue the current conversation
- start a new conversation using the project master
- start an unrelated conversation

The application should not force a new-chat workflow.

The previous conversation remains untouched.

---

# 27. Supporting Files

Supporting files may be:

- already associated with the project/chat
- explicitly selected by the user

Examples:

- source code
- drawings
- specifications
- documents
- images
- data files

The master should reference files rather than duplicate their contents.

Where practical, a reference may include:

- relative path
- short description
- optional file hash
- optional version/revision

Example:

```markdown
- `hardware/schematic/rev_b.pdf` — Main interface schematic
```

A missing referenced file must be reported.

A changed supporting file must not automatically change accepted master content.

---

# 28. Data Ownership and Privacy

The master is local by default.

The application does not require an independent cloud ownership or privacy-policy architecture.

Practical requirements:

- send only the context required for the requested AI operation
- avoid transmitting the complete master unnecessarily
- do not upload supporting files unless explicitly selected
- make the selected AI provider and intended context clear before an AI operation where practical and technically possible
- avoid insecure API credential storage
- avoid logging sensitive conversation/project content by default
- do not silently delete project data
- do not silently modify accepted project information

Local storage does not guarantee confidentiality when content is sent to an AI provider.

---

# 29. User Interface Scope

Keep V1 simple.

Primary actions:

- **Open Project**
- **Create Project or Summary**
- **Import/Paste Conversation**
- **Update Master / Summary**
- **Review Changes**
- **Start New Chat Context**

Useful status states:

- No project selected
- No master created
- Master current
- Master modified externally
- Proposal ready for review
- Proposal stale
- Conflict requires review
- Validation failed
- Update failed
- Update committed
- AI provider unavailable
- Referenced file missing

Avoid relying only on an ambiguous "Changes pending" state.

No large dashboard is required.

---

# 30. User Authority and Destructive Actions

The user controls:

- project creation
- master creation
- mode selection
- master update
- proposal acceptance
- proposal modification
- proposal rejection
- new chat creation
- archive/deletion decisions

The application must not automatically:

- delete the master
- delete accepted information
- delete supporting files
- delete conversations

The earlier "Finalize and Purge" concept is not part of Phase 1.

---

# 31. AI Provider and Application Architecture

The first supported AI provider is:

> **ChatGPT / OpenAI**

The core architecture should remain provider-independent.

Provider-specific functionality should be isolated behind an integration boundary.

Provider-independent core responsibilities include:

- project organization
- Markdown master handling
- proposal/review workflow
- diff process
- version handling
- stale detection
- safe commit
- backup
- context preparation

Do not claim support for additional providers until tested.

---

# 32. Preferred Initial Application Form

The first implementation should prefer a **simple self-contained local/desktop application**.

The exact framework is not yet fixed.

A browser extension is not the foundation of the product.

A browser extension may later be added as a convenience integration for ChatGPT if the core workflow proves useful.

Phase 1 does not lock:

- Firefox
- Manifest V3
- a particular browser
- DOM scraping/interception
- a particular AI website structure
- a proprietary database
- a particular diff/editor library

The conceptual architecture must remain valid independently of these choices.

---

# 33. AI Capability Boundary

The design must not depend on capabilities that the AI/chat environment may not reliably expose.

Do not assume:

- true system-message injection
- hidden AI APIs
- guaranteed website DOM structures
- perfect automatic conversation understanding
- perfect automatic change detection
- automatic conflict resolution
- autonomous file modification by the AI

The application should use reliable capabilities actually available in the selected environment.

> **Prefer reliable silver capability over fragile gold capability.**

---

# 34. Glossary

**Master**  
The authoritative local Markdown file containing accepted current project knowledge.

**Proposal**  
Candidate changes derived from conversation content and the current master, not yet committed.

**Commit**  
The validated replacement of the master after user approval.

**Hydration**  
Preparing accepted master content for use in a new AI session.

**Stale Proposal**  
A proposal created from an older master version or content hash.

**Technical Mode**  
Structured project-context mode.

**General Mode**  
Compact conversation-summary mode.

---

# 35. Phase 1 Acceptance Boundary

## Accepted

- single-user, same-machine, local-first operation
- technical project mode
- general conversation mode
- multiple conversations per project
- one authoritative local Markdown master per project
- ChatGPT/OpenAI as first provider
- provider-independent core architecture
- optional lightweight metadata
- explicit proposals
- conservative acceptance rules
- section-oriented updating
- optional block identity
- proposal version/hash checking
- stale proposal detection
- conflict visibility and user resolution
- safe commit
- previous valid version protection
- manual master editing
- conversation import/paste fallback
- supporting-file references
- local/desktop application as preferred initial form
- browser integration only as a possible later convenience
- simple-first architecture

## Deferred

- exact desktop framework
- exact OpenAI API implementation
- direct ChatGPT conversation acquisition
- browser-extension implementation
- exact proposal serialization
- exact Markdown parser
- exact block-ID syntax
- exact diff library
- exact backup retention policy
- local indexing/database, if later justified
- additional AI providers
- local AI models
- automatic mode detection
- cross-machine synchronization
- collaboration
- advanced recovery

---

# 36. Phase 1 Acceptance Criteria

The Phase 1 concept is sufficiently defined when the future implementation can satisfy these conditions:

1. A user can create a technical project master locally.
2. A user can create a general conversation summary locally.
3. Multiple conversations can contribute to one project master.
4. Conversation content can be imported or pasted without browser integration.
5. The system can generate proposals without directly changing the master.
6. The user can accept, modify, or reject proposals.
7. Rejection leaves the master unchanged.
8. A failed update leaves the previous valid master intact.
9. An outdated proposal is detected as stale.
10. The master remains ordinary readable/editable Markdown.
11. A new AI session can be prepared from the accepted master.
12. Core local functions remain usable when the AI provider is unavailable.
13. The system does not require team accounts, cloud storage, or special infrastructure.
14. The system never silently converts AI inference into accepted project knowledge.
15. External modification of the master cannot silently overwrite or invalidate an accepted update.

---

# 37. Phase 2 Development Direction

Phase 1 should not directly become a large implementation.

The recommended first prototype is:

```text
Local Application
      │
      ├── master.md
      │
      ├── imported/pasted conversation
      │
      ▼
Generate Proposal
      │
      ▼
Validate Base Version
      │
      ▼
Show Section-Level Diff
      │
      ▼
Accept / Modify / Reject
      │
      ▼
Safe Commit
      │
      ├── updated master.md
      └── previous valid version
```

The prototype should first validate:

- master creation
- technical/general modes
- conversation import/paste
- proposal generation
- evidence/source display
- user review
- stale detection
- safe commit
- backup

Browser-specific ChatGPT integration should come later.

---

# 38. Development Prompt Preparation Boundary

This document is now intended to serve as the **product and architecture baseline for preparing a coding-AI development prompt**.

The future coding prompt should be derived from this baseline, but should not silently invent missing implementation decisions.

Where Phase 1 intentionally leaves an implementation decision open, the development prompt should either:

1. make a clearly stated engineering choice and record it; or
2. ask for the user's decision before coding.

The coding AI should not reinterpret product boundaries as optional features.

---

# 39. Final Design Principle

> **Keep the product small enough to build, but the master reliable enough to trust.**




SQLite: not required in the current baseline; deferred.

JSON: not required as a project-data store.

TOML: not required as a project-data store or mandatory configuration layer.

Markdown + filesystem remain the primary data model.

Lightweight metadata can stay inside Markdown front matter.

Phase 1 establishes the product's purpose, working model, information lifecycle, user authority, safety requirements, integration boundary, and development scope.

It does not attempt to solve every future capability.

