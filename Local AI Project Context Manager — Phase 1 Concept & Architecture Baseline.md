# Local AI Project Context Manager
## Phase 1 — Concept & Architecture Baseline
### Consolidated Draft (Historical Conceptual Baseline)

> **Document Status:** Historical Concept Draft (Pre-Implementation)  
> **Authoritative Phase 1 Baseline:** See [`Local AI Project Context Manager — Phase 1 Master Baseline.md`](./Local%20AI%20Project%20Context%20Manager%20%E2%80%94%20Phase%201%20Master%20Baseline.md) for the development-locked baseline reflecting locked decisions across Milestones 1–11.

---

## 1. Purpose

This project defines a simple local tool for maintaining a compact, authoritative project context while using AI conversations as a working space.

> **The conversation can be messy. The project master should remain clean.**

The tool carries useful project knowledge from one AI conversation to another without requiring the user to repeatedly reconstruct the project context.

The local Markdown file is the durable project source of truth; the AI conversation is the temporary working environment.

---

## 2. Core Concept

The system has two complementary environments.

### AI Conversation

Used for:

- discussion
- brainstorming
- experimentation
- questions
- testing alternatives
- corrections
- reasoning
- temporary ideas

The conversation does not need to remain perfectly structured.

### Local Project Master

Used for:

- current requirements
- constraints
- accepted decisions
- current specifications
- important open items
- useful implementation references

The master contains only information worth retaining for future project work.

It is the **authoritative current project state**.

---

## 3. Dual-Track Working Model

The original concept's useful dual-track model is retained:

```text
AI CHAT                         LOCAL MASTER
Working space                   Authoritative project state
------------                    ---------------------------
Explore                         Current requirements
Discuss                         Current constraints
Test                            Accepted decisions
Make mistakes                   Current specifications
Try alternatives                Open items
Correct                          Useful references
```

The two tracks are related, but they do not have equal authority.

> **Latest AI statement is not automatically project truth.**
>
> **Latest accepted project decision is project truth.**

---

## 4. Fundamental Principles

1. Local project master is authoritative.
2. AI conversation is a working space, not the project memory.
3. AI may propose; only accepted information becomes project truth.
4. The master contains useful knowledge, not conversation history.
5. Normal discussion does not require synchronization.
6. The user controls when the master is refined and updated.
7. No master change occurs without user approval.
8. Prefer simple, reliable behaviour over sophisticated automation.
9. The master remains useful independently of the tool or a particular AI provider.
10. The system must not unnecessarily delete or expose project data.
11. A simple reliable capability is preferred over a sophisticated fragile capability.

---

## 5. Problem Being Solved

Long AI conversations accumulate:

- obsolete decisions
- repeated explanations
- discarded alternatives
- temporary experiments
- contradictory statements
- irrelevant discussion

Keeping all of this as active context can make continuation less efficient and less reliable.

The practical objective is:

> **Reduce irrelevant historical context while preserving useful project knowledge.**

No fixed token-reduction percentage is assumed.

---

## 6. Progressive Refinement / Compress-and-Replace

The original **Compress-and-Replace** idea is retained, with a clearer meaning.

Compression does not mean merely summarising the conversation.

It means refining discussion into useful project knowledge:

```text
AI discussion
     ↓
Useful information
     ↓
Review
     ↓
Accepted project knowledge
     ↓
Replace/update relevant master section
```

The master should become progressively cleaner, not progressively larger.

---

## 7. Information Lifecycle

```text
Discussion
    ↓
Proposal
    ↓
Review
    ↓
Accepted / Rejected / Open
    ↓
Master
```

### Proposed

A suggestion from the user or AI is not yet project truth.

### Accepted

Information explicitly accepted by the user becomes authoritative project knowledge.

### Open / Unconfirmed

Useful information that is not yet confirmed remains outside accepted project facts.

### Rejected

Rejected information does not enter the active master.

### Obsolete

Previously accepted information that is no longer applicable is normally removed from the active master.

Only specially valuable historical/engineering information needs to be retained.

---

## 8. Change Classification

A proposed change may be classified as:

- **No Change**
- **Minor Change**
- **Major Change**
- **Reject**
- **Add Better**

These are change decisions, not permanent information states.

### No Change

Existing master information remains valid.

### Minor Change

Small correction or improvement.

### Major Change

Meaningful change affecting requirements, architecture, specifications, or important decisions.

### Reject

The proposed change is not adopted.

### Add Better

A useful improvement can be added without necessarily replacing the existing information.

The AI may recommend a classification; the user decides.

---

## 9. Master File Content

The master should remain compact and practical.

Recommended structure:

```text
Project Name

1. Executive Summary
2. Requirements
3. Constraints
4. Current Technical Specifications
5. Accepted Decisions
6. Open Items
7. Implementation References
8. Discarded Significant Approaches
```

### Executive Summary
Short description of the project, objective, major constraints, and current state.

### Requirements
What the project must do.

### Constraints
What the project must respect.

### Current Technical Specifications
Current accepted technical details.

### Accepted Decisions
Important decisions defining the current project direction.

### Open Items
Genuine unresolved matters.

### Implementation References
References to source files, drawings, code, documents, etc.

### Discarded Significant Approaches
Only important rejected approaches whose reasons may be useful later.

Normal rejected ideas do not need to be retained.

---

## 10. What Does Not Belong in the Master

Normally exclude:

- normal conversation
- brainstorming
- repeated explanations
- temporary ideas
- AI guesses
- unconfirmed assumptions
- obsolete information
- rejected alternatives
- large duplicated source files
- complete conversation history

The governing question is:

> **Is this worth remembering for future project work?**

If not, it remains in the conversation.

---

## 11. Master File Format

**Markdown is the initial master format.**

Reasons:

- simple
- human-readable
- editable outside the tool
- AI-readable
- lightweight
- filesystem based
- no database required

The master remains a normal Markdown file.

No proprietary master format is required.

---

## 12. Project and Master Naming

The **chat/project name** can be used as the master filename.

Example:

```text
MAPS NamingTool
      ↓
MAPS NamingTool.md
```

A separate project-ID or UUID system is not required.

One project should have one authoritative current master.

---

## 13. Multiple Chats for One Project

A project may have multiple conversations:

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

Any relevant project chat may propose changes to the same master.

If two chats produce conflicting proposals, the conflict is presented to the user.

The system does not attempt sophisticated automatic arbitration.

---

## 14. Creating the Initial Master

A project may begin from an existing AI conversation.

```text
Existing discussion
       ↓
Extract useful project knowledge
       ↓
User review
       ↓
Initial accepted Master
```

The extracted information is itself a proposal until reviewed.

The initial master should contain useful project knowledge, not a compressed copy of the entire conversation.

---

## 15. Updating the Master

The primary V1 workflow is explicit:

> **Update Master**

```text
Current Chat
     +
Current Master
     ↓
Identify useful changes
     ↓
Generate proposed changes
     ↓
User Review
     ↓
Accept / Modify / Reject
     ↓
Update Master
```

If nothing meaningful changed:

> **No Master Update Required.**

Normal conversation does not automatically modify the master.

---

## 16. What Should Be Detected During Update

Look for:

- new decisions
- corrected information
- materially changed information
- new requirements
- new constraints
- changed specifications
- important open items
- significant improvements

Repeated or unchanged information should normally be ignored.

The key question is:

> **What from this discussion is worth remembering for future work?**

Not:

> **How much of this conversation can be saved?**

---

## 17. Proposed Change

An AI response should not directly modify the master.

Conceptually, a proposal contains:

```text
Target
Change Type
Current Information
Proposed Information
Reason
Affected Sections
```

The exact machine-readable syntax is intentionally not fixed at Phase 1.

The system should not depend on elaborate AI-generated commands or hidden/system-level capabilities.

The original `[UPDATE_BLOCK: Target Name]` concept remains a possible future implementation mechanism, not a Phase 1 requirement.

---

## 18. Block-Based Updating

The useful part of the original block-update concept is retained:

> Update the relevant master section rather than continually appending new versions of the same information.

For example:

```text
Current:
## Technical Specifications
...

Proposed:
## Technical Specifications
...
```

The exact block-identification mechanism is not yet fixed.

Plain Markdown headings are sufficient as the initial conceptual basis.

---

## 19. User Review and Visual Diff

The user reviews proposed changes before they become project knowledge.

The review should show only relevant changes:

```text
CURRENT
   ↓
PROPOSED
```

Unchanged sections do not need to be displayed.

A visual/side-by-side diff is a useful candidate for the interface.

Possible technologies may be evaluated later, but no particular editor or diff library is required by Phase 1.

The user may:

- accept all
- accept selected changes
- modify a proposal
- reject selected changes
- reject all

The AI's proposal is not final.

---

## 20. Dependency and Conflict Handling

If a proposed change affects other master sections, those affected sections should be identified.

```text
Requirement changed
      ↓
Specification affected
      ↓
Decision affected
```

The system should show the impact for review.

It should not silently cascade changes.

If new information conflicts with accepted master information:

```text
Conflict detected
      ↓
User decides
```

The AI should not automatically decide which information is correct.

---

## 21. Master Update Safety

The master should not be directly destroyed during an update.

```text
Current Master
      ↓
Prepare Proposed Version
      ↓
Validate
      ↓
User Approval
      ↓
Commit New Master
```

An incomplete or failed update must not replace the last valid accepted master.

A simple previous-version or backup mechanism is sufficient.

---

## 22. Recovery Scope

The original three-tier recovery matrix is intentionally dropped for Phase 1.

Not required:

- millisecond recovery
- elaborate browser cache recovery
- cloud-history recovery architecture
- automatic forensic reconstruction
- complex transaction infrastructure

Required principle:

> **Never lose the last accepted master because of an incomplete update.**

Cloud/chat reconstruction may remain a future emergency facility only if actual use demonstrates a need.

---

## 23. Manual Editing of the Master

The user may edit the Markdown master outside the tool.

The file remains authoritative.

When the tool next uses the master, it should use the current file contents.

If a pending proposal was created from an older version and the file changes before approval:

> **Do not blindly apply the old proposal.**

Recalculate or request review.

---

## 24. Supporting Files

Supporting files may come from:

- files already associated with the chat/project
- files explicitly provided by the user

Examples:

```text
Source code
Drawings
Specifications
Documents
Images
Data files
```

The master should reference relevant supporting files rather than unnecessarily copying their contents.

A missing referenced file should be reported, not silently removed.

If a referenced file changes, the master should not automatically change.

---

## 25. Context Hydration

A new AI session can be started using the current accepted master.

```text
Current Master
      ↓
Prepare project context
      ↓
New AI Chat
      ↓
Continue project
```

The supplied material represents the **current accepted project state**.

It must not be falsely described as a system message or guaranteed to be "100% accurate."

The original "absolute, 100% accurate state" wording is therefore not retained.

---

## 26. Hydration Scope

For V1, the simplest reliable approach is to provide the current master.

Selective section hydration may be added later if actual context size becomes a practical problem.

The system should not promise a specific token-reduction percentage.

---

## 27. New Chat

Starting a new chat is optional.

The user may:

- continue the current chat
- start a new chat with the project master
- start an ordinary unrelated chat

The tool should not force a new-chat workflow.

The old chat remains untouched.

---

## 28. Normal Working Session

The tool should stay out of the way during normal discussion.

```text
Open / continue project
        ↓
Load project context when needed
        ↓
Discuss / work with AI
        ↓
Update Master when user chooses
```

No constant automatic analysis or forced synchronization is required.

---

## 29. User Interface Scope

V1 should remain simple.

Primary actions:

- **Open Project**
- **Update Master**
- **Review Changes**
- **Start New Chat**

A small status indicator is sufficient:

```text
Master: Up to date
```

or

```text
Master: Changes pending
```

No large dashboard is required.

---

## 30. Explicit User Control

The user remains in control of:

- master creation
- master update
- proposed changes
- acceptance
- modification
- rejection
- project selection
- new chat creation
- deletion/archive decisions

The AI can assist with analysis and proposals but does not become the autonomous project authority.

---

## 31. Data Ownership and Privacy

The master is local to the user's machine.

The tool does not need an independent ownership, account, cloud-storage, or privacy-policy architecture for Phase 1.

Practical requirements:

- do not unnecessarily transmit the complete master
- provide only required project context to an AI session
- do not silently delete project data
- do not silently modify accepted project information

The user's normal machine, filesystem, browser, and AI-service policies remain outside the tool's scope.

---

## 32. Destructive Operations

The tool must not automatically:

- delete the master
- delete accepted information
- delete supporting files
- delete conversations

Archiving or deletion remains a user decision.

The original "Finalize and Purge" concept is not part of Phase 1.

---

## 33. Tool Boundaries

This tool is not intended to become:

- a project-management system
- a source-control replacement
- a backup application
- a cloud-storage service
- a security platform
- a collaboration/user-management system
- an autonomous AI agent
- a database-driven knowledge-management platform

Its core responsibility is:

```text
Project Chat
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

## 34. AI Capability Boundary

The design must not depend on capabilities that the AI/chat environment may not reliably expose.

Phase 1 does not assume:

- true system-message injection by a browser extension
- hidden AI APIs
- guaranteed DOM structures
- perfect automatic conversation understanding
- perfect automatic change detection
- automatic conflict resolution
- autonomous file modification by the AI

The tool should work with reliable capabilities available through the actual environment.

> **Prefer reliable "silver" capability over fragile "gold" capability.**

---

## 35. Browser / Platform Implementation

The original concept proposed a Firefox Desktop Web Extension using Manifest V3 and mechanisms such as the File System Access API, DOM observation, IndexedDB, and a visual diff engine.

These are **implementation candidates only**.

Phase 1 does not lock:

- Firefox
- Manifest V3
- a particular AI website
- DOM interception
- a particular editor/diff library
- a particular browser storage mechanism

The conceptual architecture must remain valid independently of these choices.

---

## 36. Architectural Simplicity Rule

The system should not become complicated merely because a more sophisticated mechanism is technically possible.

If a simple user action provides a reliable solution, prefer it.

```text
User clicks "Update Master"
```

is preferable to trying to automatically understand every message.

Likewise:

```text
Safe file update + previous valid version
```

is preferable to a complex recovery matrix.

---

## 37. Current Master Quality Rule

The master should be:

> **Current, accepted, useful, compact, and understandable.**

It should not become another long-term dump of AI conversation history.

---

## 38. Core Working Model

```text
                    USER
                     │
                     ▼
              ┌─────────────┐
              │  AI CHAT    │
              │             │
              │ Discuss     │
              │ Explore     │
              │ Test        │
              │ Correct     │
              └──────┬──────┘
                     │
                Update Master
                     │
                     ▼
              ┌─────────────┐
              │  PROPOSAL   │
              │             │
              │ New         │
              │ Changed     │
              │ Corrected   │
              │ Better      │
              └──────┬──────┘
                     │
                   REVIEW
                     │
              ┌──────┴──────┐
              ▼             ▼
           REJECT         ACCEPT
                            │
                            ▼
                    ┌────────────────┐
                    │ LOCAL MASTER   │
                    │     .md        │
                    │                │
                    │ Current        │
                    │ Authoritative  │
                    │ Project State  │
                    └───────┬────────┘
                            │
                       Start New Chat
                            │
                            ▼
                         AI SESSION
```

---

## 39. Phase 1 Acceptance Boundary

### Conceptually Accepted

- Local Markdown project master
- Chat as working space
- Dual-track working model
- Progressive refinement / Compress-and-Replace concept
- Explicit Update Master operation
- AI-generated proposals
- User review and approval
- Simple change classification
- Compact master content
- Open/unconfirmed information
- Block/section-based updating as a concept
- Visual diff as a useful review mechanism
- Simple previous-version protection
- Multiple chats per project
- Supporting-file references
- New-chat hydration
- User-controlled destructive actions
- AI/platform implementation independence
- Simple-first architecture

### Not Yet Defined

The following belong to later development/design phases:

- exact browser/platform
- exact AI interaction mechanism
- exact proposal syntax
- exact Markdown parser
- exact block-identification mechanism
- exact diff implementation
- file-writing implementation
- chat hydration implementation
- UI details
- browser permissions
- technical testing strategy

---

## 40. Phase 1 Milestone Statement

**Phase 1 establishes the conceptual architecture, scope, boundaries, and operating principles of the Local AI Project Context Manager.**

It deliberately does **not** define the development implementation.

The next phase should begin only after this document is reviewed and accepted as the conceptual baseline.

---

## Source Consolidation Note

This document consolidates the mature Phase 1 concept with the useful ideas from the earlier **Local AI Context Refiner & Hydration Engine** blueprint.

The earlier blueprint contained valuable concepts such as:

- local master vs temporary chat workspace
- progressive Compress-and-Replace
- dual-track operation
- block-oriented updating
- user-approved visual diff
- local-first context management

Its over-specific or over-engineered implementation assumptions are intentionally not carried forward as Phase 1 requirements.

The two previous copies of the Phase 1 baseline were substantively identical; their differences were formatting only. The separate earlier blueprint is therefore the only additional source being merged into this consolidated document.


---

# Phase 1 Revision Addendum — Integrated Improvements

## A. Revised Product Definition

The product is a **simple single-user, same-machine, local-first application** for preserving useful knowledge from AI conversations.

It primarily supports technical projects such as embedded systems, hardware, firmware, software, research, testing, and documentation, while also supporting compact summaries of general conversations.

The initial product is intended for personal use by technically capable users who may use AI for engineering, research, writing, learning, planning, and general discussions.

The initial version does not provide:

- team collaboration
- multiple users or user accounts
- shared workspaces
- cloud synchronization
- cross-machine synchronization
- cloud project storage
- multi-user permissions
- autonomous project authority

The local Markdown master remains the authoritative project state.

## B. Technical and General Conversation Modes

### Technical Project Mode

Used mainly for:

- Embedded systems
- Firmware and software
- Hardware design
- Medical-device engineering
- Research
- Testing and validation
- Technical documentation

Recommended sections remain:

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

### General Conversation Mode

Used for non-project or general AI conversations.

Recommended sections:

```text
1. Summary
2. Important Points
3. Decisions or Conclusions
4. Action Items
5. Open Questions
6. Useful References
```

The user selects the mode when creating a project or summary. Automatic mode detection may be considered later, but remains advisory and must never establish project truth automatically.

The user may change the mode later.

## C. Initial AI Provider and Application Form

The first supported AI provider is **ChatGPT/OpenAI**.

The following remain provider-independent:

- local Markdown master
- project organization
- proposal/review workflow
- diff process
- version handling
- backup and safe-commit logic
- context hydration format

Provider-specific conversation acquisition and AI calls should be isolated behind an integration boundary so additional providers can be supported later.

No additional AI provider should be claimed as supported until tested.

The first implementation should prefer a simple self-contained desktop or local application that is easy to install and use on the user's machine. The exact framework remains undecided.

A browser extension may later be added as an optional convenience integration for ChatGPT if the core workflow proves useful.

Phase 1 does not lock the design to Firefox, Manifest V3, a particular browser, a particular AI website DOM, DOM scraping, a proprietary database, or a particular editor/diff library.

## D. Glossary

- **Master:** The authoritative local Markdown file containing accepted current project knowledge.
- **Proposal:** Candidate changes derived from conversation content and the current master, not yet committed.
- **Commit:** The validated replacement of the master after user approval.
- **Hydration:** Preparing accepted master content for use in a new AI session.
- **Stale proposal:** A proposal created from an older master version or content hash.
- **Technical mode:** Structured project-context mode.
- **General mode:** Compact conversation-summary mode.

These terms should be used consistently.

## E. Lightweight Master Metadata

A human-readable Markdown front matter block may be used for simple project metadata.

Example:

```yaml
---
project_name: Example
content_mode: technical
master_version: 1
tool_schema_version: 1
---
```

Metadata remains optional and manually editable. It must not make the Markdown unusable outside the tool.

A stable project ID and timestamps may be added later if actual implementation needs justify them. The filename remains human-readable.

## F. Section and Block Identity

Use Markdown heading paths for ordinary sections.

Optional stable block IDs may be used only where reliable repeated updates need them.

Rules:

- duplicate block IDs are not allowed
- renamed or ambiguous sections require user review
- the system must never silently replace a section when the target is uncertain

Example:

```markdown
<!-- ctx:block=id:technical-specifications -->
## Current Technical Specifications
...
<!-- ctx:end -->
```

Complex markup is not required for every section in V1.

## G. Proposal Structure

A proposal should conceptually contain:

```text
Proposal ID
Project / Master identity
Base master version or content hash
Source provider, where known
Source conversation or imported transcript, where known
Target section or block
Change Type
Current Information
Proposed Information
Reason
Evidence / source reference, where practical
Confidence / certainty, where useful
Affected Sections
Dependencies
Review Status
```

The exact serialization remains undecided.

The user-facing change model remains:

- No Change
- Minor Change
- Major Change
- Reject
- Add Better

Internal implementation may later distinguish operations such as add, modify, replace, remove, clarify, or supersede. These are not additional user decisions.

## H. Conservative Acceptance Rules

The information lifecycle is strengthened by these rules:

- explicit user acceptance may become accepted project knowledge
- a user question is not acceptance
- a tentative preference is not acceptance
- an example is not acceptance
- an AI suggestion is not acceptance
- an unverified external fact is not automatically accepted
- if acceptance is ambiguous, classify the information as proposed or open
- the AI must distinguish explicit statements from inferences
- accepted changes should retain a source/evidence reference where practical

Only the user can accept a proposed change.

## I. Conversation Acquisition and Checkpoints

The initial version should support at least one reliable provider-independent method:

- import conversation text/export; or
- paste selected conversation text into the application

Direct ChatGPT/OpenAI conversation acquisition may be added later.

Where practical, the tool should track an update checkpoint such as an imported transcript identifier, selected message range, message identifier, or timestamp.

The purpose is to avoid repeatedly processing the same conversation content and generating duplicate proposals.

If conversation content cannot be reliably acquired, the tool should ask the user to import or paste the relevant content rather than silently guessing.

## J. Stale Proposal and Conflict Safety

Every proposal must be tied to the master version or content hash from which it was generated.

Before commit:

```text
Proposal base hash == current master hash?
    Yes → continue
    No  → mark proposal stale and require recalculation or review
```

The tool must never apply a proposal generated from an older master over a newer master without user review.

For multiple local chats:

- non-overlapping additions may be presented for combined acceptance
- overlapping modifications require review
- contradictory values require explicit user resolution
- removal of a section modified elsewhere must be flagged
- the system must not silently arbitrate semantic conflicts

## K. Safe Commit and Validation

Use an implementation-neutral safe update sequence:

1. Read the current master.
2. Verify the proposal base version or hash.
3. Generate the complete proposed master.
4. Validate the proposed file.
5. Write a temporary file in the same directory.
6. Flush and close the temporary file.
7. Preserve the previous valid version.
8. Atomically replace the current master.
9. Report the new version and commit result.

The previous valid master must remain recoverable if proposal generation, validation, writing, or replacement fails.

At minimum, validate:

- non-empty file
- valid UTF-8
- valid front matter, if used
- required sections for the selected mode
- no duplicate stable block IDs, if IDs are used
- no unresolved internal proposal markers

Exact backup count and naming remain implementation decisions, but V1 must preserve at least the immediately previous valid version.

## L. External Manual Editing

The user may edit the Markdown master outside the tool.

The file remains authoritative.

The tool should detect external modification using a content hash or equivalent reliable mechanism, not only a file timestamp.

If the master changed after a proposal was generated:

- mark the proposal stale
- do not blindly apply it
- recalculate or request a fresh review

## M. Supporting File References

Where practical, a supporting-file reference may include:

- relative path
- short description
- optional file hash
- optional version/revision identifier

Example:

```markdown
- `hardware/schematic/rev_b.pdf` — Main interface schematic
```

A missing referenced file must be reported, not silently removed.

A changed supporting file must not automatically change accepted master content.

## N. Privacy and Data Transmission

The master remains local by default.

The tool should:

- send only the context required for the requested operation
- avoid transmitting the complete master unnecessarily
- avoid uploading supporting files unless explicitly selected by the user
- make the selected AI provider and intended context clear to the user before an AI operation where practical and technically possible
- avoid insecure storage of API credentials
- avoid logging sensitive conversation or project content by default
- not silently delete project data
- not silently modify accepted project information

The tool must not imply that local storage alone guarantees confidentiality when content is sent to an AI provider.

## O. UI and State Definitions

Retain the simple primary actions:

- **Open Project**
- **Create Project or Summary**
- **Import/Paste Conversation**
- **Update Master or Summary**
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

## P. Product Boundaries

The first version is not:

- a team collaboration system
- a multi-user knowledge base
- a cloud-storage service
- a source-control replacement
- a backup application
- a project-management system
- an autonomous AI agent
- a guaranteed factual-verification system
- a system that can determine user acceptance perfectly

The tool assists with context refinement and summaries; the user remains the authority.

## Q. Revised Phase 1 Acceptance Boundary

### Accepted in the conceptual baseline

- single-user, same-machine, local-first operation
- technical project mode
- general conversation-summary mode
- multiple chats per local project
- ChatGPT/OpenAI as the first AI provider
- provider-independent local master and review model
- Markdown master files
- optional lightweight metadata
- explicit user-approved proposals
- conservative acceptance rules
- section-oriented updates
- optional block identity
- proposal base version/hash checking
- stale proposal detection
- conflict visibility and user resolution
- atomic safe-commit principle
- previous valid version protection
- manual editing outside the tool
- imported/pasted conversation fallback
- supporting-file references
- simple local application as the preferred initial form
- browser extension as a possible later integration
- simple-first architecture

### Deferred implementation decisions

- exact desktop framework
- exact OpenAI API integration
- direct ChatGPT conversation acquisition
- browser-extension implementation
- exact proposal serialization
- exact Markdown parser
- exact block-ID syntax
- exact diff library
- exact backup retention policy
- exact local database or index, if later needed
- additional AI providers
- local-model support
- automatic mode detection
- cross-machine synchronization
- collaboration features

## R. Phase 1 Acceptance Criteria

1. A user can create a technical project master locally.
2. A user can create a general conversation summary locally.
3. A user can associate multiple conversations with one local project.
4. A user can import or paste conversation content without direct browser integration.
5. The system can generate a proposal without directly changing the master.
6. The user can accept, modify, or reject proposed changes.
7. A rejected proposal leaves the master unchanged.
8. A failed update leaves the previous valid master intact.
9. A proposal based on an outdated master is detected as stale.
10. The master remains readable and editable as ordinary Markdown.
11. A new AI session can be prepared from the accepted master.
12. Core local functions remain usable when the AI provider is unavailable.
13. The system does not require team accounts, cloud storage, or special infrastructure.

## S. Phase 2 Prototype Direction

The first implementation prototype should be a local proposal-review-commit workflow using a Markdown master and imported or pasted conversation text.

It should validate:

- master creation
- technical/general modes
- proposal generation
- evidence/source display
- user review
- stale detection
- safe commit
- backup

before implementing browser-specific ChatGPT integration.

Prototype flow:

```text
Input:
- master.md
- imported conversation text or pasted transcript

Process:
- generate proposal
- validate proposal
- verify base version/hash
- display section-level diff
- accept, modify, or reject changes

Output:
- updated master.md
- previous valid version
- optional proposal/audit record
```

## T. Revision Notes

This revision incorporates the reviewed update instructions while preserving the earlier Phase 1 baseline.

Major changes:

- clarified single-user, same-machine, local-first product definition
- added Technical Project and General Conversation modes
- identified ChatGPT/OpenAI as the first provider without locking the architecture to it
- changed the preferred initial application direction to a simple local/desktop application
- retained browser integration only as a possible later convenience layer
- added lightweight optional master metadata
- added glossary and consistent terminology
- strengthened conservative acceptance rules
- added provider-independent import/paste fallback
- added proposal version/hash and stale-proposal safety
- strengthened safe commit and validation principles
- clarified section/block identity without requiring complex markup
- improved supporting-file references
- clarified privacy and transmission boundaries
- expanded useful UI/status states
- added measurable Phase 1 acceptance criteria
- moved implementation-oriented prototype planning into a Phase 2 direction
- deliberately excluded team, cloud, collaboration, autonomous-agent, and over-engineered recovery architecture

