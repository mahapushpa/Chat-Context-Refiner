# Local AI Project Context Manager

## Phase 1 — Concept & Architecture Baseline

### Draft

---

## 1. Purpose

This project defines a simple local tool for maintaining a compact, authoritative project context while using AI conversations as a working space.

The basic principle is:

> **The conversation can be messy. The project master should remain clean.**

The tool helps carry useful project knowledge from one AI conversation to another without requiring the user to repeatedly reconstruct the project context.

The original concept proposed a local Markdown file as the durable project source of truth and the AI conversation as a temporary working environment. This principle is retained.

---

## 2. Core Concept

The system has two complementary environments:

### AI Conversation

Used for:

* discussion
* brainstorming
* experimentation
* questions
* testing alternatives
* corrections
* reasoning
* temporary ideas

The conversation does not need to remain perfectly structured.

### Local Project Master

Used for:

* current requirements
* constraints
* accepted decisions
* current specifications
* important open items
* useful implementation references

The master contains only information worth retaining for future project work.

It is the **authoritative current project state**.

---

## 3. Fundamental Principles

1. **Local project master is authoritative.**
2. **AI conversation is a working space, not the project memory.**
3. **AI may propose; only accepted information becomes project truth.**
4. **The master should contain useful knowledge, not conversation history.**
5. **Normal discussion should not require synchronization.**
6. **User controls when the master is refined and updated.**
7. **No master change occurs without user approval.**
8. **Prefer simple, reliable behaviour over sophisticated automation.**
9. **The master remains useful independently of the tool or a particular AI provider.**
10. **The system must not unnecessarily delete or expose project data.**

---

## 4. What Problem It Solves

Long AI conversations accumulate:

* obsolete decisions
* repeated explanations
* discarded alternatives
* temporary experiments
* contradictory statements
* irrelevant discussion

Keeping all of this as active context can make continuation less efficient and less reliable.

The proposed approach is progressive refinement:

```text
AI discussion
     ↓
Useful project information
     ↓
Review
     ↓
Accepted project knowledge
     ↓
Local Master
```

The objective is **not a promised percentage of token reduction**.

The practical objective is:

> **Reduce irrelevant historical context while preserving useful project knowledge.**

---

## 5. Information Lifecycle

Project information follows a simple lifecycle:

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

Information that is useful but not yet confirmed remains outside accepted project facts.

### Rejected

Rejected information does not enter the active master.

### Obsolete

Previously accepted information that is no longer applicable is normally removed from the active master.

Only specially valuable historical/engineering information needs to be retained.

---

## 6. Change Classification

A proposed change may be classified as:

* **No Change**
* **Minor Change**
* **Major Change**
* **Reject**
* **Add Better**

These are **change decisions**, not permanent information states.

### No Change

Existing master information remains valid.

### Minor Change

A small correction or improvement that does not materially alter the project structure.

### Major Change

A meaningful change affecting requirements, architecture, specifications, or important decisions.

### Reject

The proposed change should not be adopted.

### Add Better

A useful improvement can be added without necessarily replacing the existing information.

The AI may recommend a classification, but the user decides.

---

## 7. Master File Content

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

Important decisions that define the current project direction.

### Open Items

Genuine unresolved matters.

### Implementation References

References to source files, drawings, code, documents, etc.

### Discarded Significant Approaches

Only important rejected approaches whose reasons may be useful later.

Normal rejected ideas do not need to be retained.

---

## 8. What Does Not Belong in the Master

Normally exclude:

* normal conversation
* brainstorming
* repeated explanations
* temporary ideas
* AI guesses
* unconfirmed assumptions
* obsolete information
* rejected alternatives
* large duplicated source files
* complete conversation history

The governing question is:

> **Is this worth remembering for future project work?**

If not, it remains in the conversation.

---

## 9. Master File Format

**Markdown is the initial master format.**

Reasons:

* simple
* human-readable
* editable outside the tool
* AI-readable
* lightweight
* filesystem based
* no database required

The master remains a normal Markdown file.

No proprietary master format is required.

---

## 10. Project and Master Naming

The **chat/project name** can be used as the master filename.

Example:

```text
MAPS NamingTool
        ↓
MAPS NamingTool.md
```

A separate project-ID or UUID system is not required.

One project should have one authoritative current master.

Multiple AI chats may work on the same project.

---

## 11. Multiple Chats

A project may contain multiple conversations:

```text
Project
├── Hardware Chat
├── Software Chat
├── Documentation Chat
└── Testing Chat
        │
        ▼
   One Master.md
```

Any relevant project chat may propose changes to the same master.

If two chats produce conflicting proposals, the conflict is presented to the user.

The system does not attempt sophisticated automatic arbitration.

---

## 12. Creating the Initial Master

A project may begin from an existing AI conversation.

The initial process is:

```text
Existing discussion
       ↓
Extract useful project knowledge
       ↓
User review
       ↓
Initial accepted Master
```

The initial extracted information is itself a proposal until reviewed.

The initial master should contain only useful project knowledge, not a compressed copy of the entire conversation.

---

## 13. Updating the Master

The primary V1 workflow is explicit:

> **Update Master**

When requested:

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

## 14. What Should Be Detected During Update

The refinement process should look for:

* new decisions
* corrected information
* materially changed information
* new requirements
* new constraints
* changed specifications
* important open items
* significant improvements

Repeated or unchanged information should normally be ignored.

---

## 15. Proposed Change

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

The original proposal for special update markers such as `[UPDATE_BLOCK: Target Name]` is therefore treated as an implementation possibility, not a Phase 1 requirement.

---

## 16. User Review

The user reviews the proposed changes before they become project knowledge.

The review should show only relevant changes:

```text
CURRENT
   ↓
PROPOSED
```

Unchanged sections do not need to be displayed.

For meaningful changes, a short reason should be shown.

The user may:

* accept all
* accept selected changes
* modify a proposal
* reject selected changes
* reject all

---

## 17. Dependency and Conflict Handling

If a proposed change affects other master sections, those affected sections should be identified.

Example:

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

## 18. Master Update Safety

The master should not be directly destroyed during an update.

Conceptually:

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

A large recovery architecture is not required for Phase 1.

---

## 19. Recovery Scope

The original concept proposed a three-tier recovery system involving browser storage, the physical Markdown file, and cloud-history reconstruction.

Phase 1 intentionally simplifies this.

Required principle:

> **Never lose the last accepted master because of an incomplete update.**

Not required at this stage:

* millisecond recovery
* elaborate browser cache recovery
* cloud-history recovery architecture
* automatic forensic reconstruction
* complex transaction infrastructure

Cloud/chat reconstruction may remain a future emergency facility if actual use demonstrates a need.

---

## 20. Manual Editing of the Master

The user may edit the Markdown master outside the tool.

The file remains authoritative.

When the tool next uses the master, it should use the current file contents.

If a pending proposal was created from an older version and the file changes before approval:

> Do not blindly apply the old proposal.

Recalculate or request review.

---

## 21. Supporting Files

Supporting files may come from:

* files already associated with the chat/project
* files explicitly provided by the user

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

A missing referenced file should be reported, not silently removed from the master.

If a referenced file changes, the master should not automatically change.

---

## 22. Context Hydration

A new AI session can be started using the current accepted master.

Conceptually:

```text
Current Master
      ↓
Prepare project context
      ↓
New AI Chat
      ↓
Continue project
```

The new session should understand that the supplied material represents the **current accepted project state**.

It should not be falsely described as a system message or guaranteed to be "100% accurate."

The original proposal's stronger wording is therefore replaced by the simpler authoritative-state principle.

---

## 23. Hydration Scope

For V1, the simplest reliable approach is to provide the current master.

Selective section hydration may be added later if actual context size becomes a practical problem.

The system should not promise a specific token reduction percentage.

---

## 24. New Chat

Starting a new chat is optional.

The user may:

* continue the current chat
* start a new chat with the project master
* start an ordinary unrelated chat

The tool should not force a new-chat workflow.

The old chat remains untouched.

---

## 25. User Interface Scope

V1 should remain simple.

Primary actions:

* **Open Project**
* **Update Master**
* **Review Changes**
* **Start New Chat**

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

## 26. Explicit User Control

The user remains in control of:

* master creation
* master update
* proposed changes
* acceptance
* modification
* rejection
* project selection
* new chat creation
* deletion/archive decisions

The AI can assist with analysis and proposals but does not become the autonomous project authority.

---

## 27. Data Ownership and Privacy

The master is local to the user's machine.

The tool does not need an independent ownership, account, cloud-storage, or privacy-policy architecture for Phase 1.

The practical requirements are:

* do not unnecessarily transmit the complete master
* provide only required project context to an AI session
* do not silently delete project data
* do not silently modify accepted project information

The user's normal machine, filesystem, browser, and AI-service policies remain outside the tool's scope.

---

## 28. Destructive Operations

The tool must not automatically:

* delete the master
* delete accepted information
* delete supporting files
* delete conversations

Archiving or deletion remains a user decision.

The original "Finalize and Purge" concept is therefore not part of the Phase 1 architecture.

---

## 29. Tool Boundaries

This tool is **not** intended to become:

* a project-management system
* a source-control replacement
* a backup application
* a cloud-storage service
* a security platform
* a collaboration/user-management system
* an autonomous AI agent
* a database-driven knowledge-management platform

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

## 30. AI Capability Boundary

The design must not depend on capabilities that the AI/chat environment may not reliably expose.

In particular, Phase 1 does not assume:

* true system-message injection by a browser extension
* hidden AI APIs
* guaranteed DOM structures
* perfect automatic conversation understanding
* perfect automatic change detection
* automatic conflict resolution
* autonomous file modification by the AI

The tool should work with reliable capabilities available through the actual environment.

> **Prefer reliable "silver" capability over fragile "gold" capability.**

---

## 31. Browser / Platform Implementation

The original document proposed a Firefox Desktop Web Extension using Manifest V3 and browser-side mechanisms such as the File System Access API, DOM observation, IndexedDB, and a visual diff engine.

These are **implementation candidates only** at this stage.

Phase 1 does not lock:

* Firefox
* Manifest V3
* a particular AI website
* DOM interception
* a particular editor/diff library
* a particular browser storage mechanism

The conceptual architecture must remain valid independently of these choices.

---

## 32. Architectural Simplicity Rule

The system should not become complicated merely because a more sophisticated mechanism is technically possible.

If a simple user action provides a reliable solution, prefer it.

Examples:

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

## 33. Current Master Quality Rule

The master should be:

> **Current, accepted, useful, compact, and understandable.**

It should not become another long-term dump of AI conversation history.

---

## 34. Core Working Model

The complete Phase 1 model is:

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
             ┌───────┴────────┐
             ▼                ▼
          REJECT            ACCEPT
                              │
                              ▼
                     ┌────────────────┐
                     │ LOCAL MASTER   │
                     │   .md          │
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

## 35. Phase 1 Acceptance Boundary

At the end of Phase 1, the following are conceptually accepted:

### Accepted

* Local Markdown project master
* Chat as working space
* Explicit Update Master operation
* AI-generated proposals
* User review and approval
* Simple change classification
* Compact master content
* Open/unconfirmed information
* Simple previous-version protection
* Multiple chats per project
* Supporting-file references
* New-chat hydration
* User-controlled destructive actions
* AI/platform implementation independence
* Simple-first architecture

### Not Yet Defined

The following belong to later development/design phases:

* exact browser/platform
* exact AI interaction mechanism
* exact proposal syntax
* exact Markdown parser
* exact diff implementation
* file-writing implementation
* chat hydration implementation
* UI details
* browser permissions
* technical testing strategy

---

## 36. Phase 1 Milestone Statement

**Phase 1 establishes the conceptual architecture, scope, boundaries, and operating principles of the Local AI Project Context Manager.**

It deliberately does **not** define the development implementation.

The next phase should begin only after this document is reviewed and accepted as the conceptual baseline.
