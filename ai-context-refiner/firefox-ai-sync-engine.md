# Project Blueprint: Local AI Context Refiner & Hydration Engine
## 1. Executive Summary & Core Constraints
*   **Target Platform:** Firefox Desktop Web Browser Add-on (Manifest V3).
*   **Core Objective:** Eliminate cloud context bloat, reduce token consumption by up to 80%, and give the user 100% control over AI chat data using a localized, progressive "Compress-and-Replace" loop.
*   **Operating Philosophy:** The cloud chat window is a temporary sandbox. The local hard drive file is the single, uncorrupted master source of truth.

---

## 2. System Architecture & Lifecycle Model

```mermaid
graph TD
    A[1. Initialize File Handle] --> B[2. Inject Hydration Engine]
    B --> C[3. Active Dual-Track Sync Loop]
    C -->|Machine Crash / Network Drop| D[4. Failover Recovery Matrix]
    C --> E[5. Graceful Purge & Swapping]
```

### Phase 1: Local File Sandboxing (Cold Start)
*   **Initialization:** The user launches a blank chat window and clicks the Firefox toolbar extension macro.
*   **Binding:** Using the browser’s **File System Access API** (`showSaveFilePicker`), the extension maps a direct read/write link to a local folder or file named dynamically after the active thread title.
*   **No Cloud Memory Reliance:** Long-term memory features on the AI server are bypassed, preventing old hallucinations from cloud logs from corrupting active processing.

### Phase 2: The Local Hydration Prompt
On session launch, the extension automatically injects an explicit system header block as Prompt #1 to anchor the AI's processing boundaries:
```text
[LOCAL MEMORY ENGINE INITIALIZED]
The following text is the absolute, 100% accurate state of our project. Treat this as your primary system context memory. Do not assume anything outside of this text.

Project State Data:
{INJECTED_LOCAL_MARKDOWN_DATA}

Acknowledge this state with a single sentence summary of the active objective, then wait for my instructions. Do not recall any past cloud conversations.
```

---

## 3. Core Functional Requirements

### Requirement A: The Dual-Track Layout
*   **The Left Track (Browser Chat DOM):** Acts as the raw, messy workspace where the user can brainstorm, test broken code scripts, reframe parameters, and clear out misunderstandings.
*   **The Right Track (Local System File):** A pristine, structured, zero-waste Markdown document tracking only validated logic, structural specs, and functional code blocks.

### Requirement B: Block-Based Overwriting & Cross-Dependency Syncing
*   **The Problem:** Changes in the active workspace might alter or overwrite data established 30 messages prior (e.g., changing a requirement from "Pending" to "Completed").
*   **The Execution:** Every time the user executes a progressive sync macro, the extension forces the AI to output structure tags: `[UPDATE_BLOCK: Target Name]`. 
*   **The In-Memory Audit:** The extension intercepts the response using a DOM `MutationObserver`. It scans the physical `.md` file, targets the specific block array, and completely overwrites or cleanses the references inline rather than appending garbage data to the bottom of the file.

### Requirement C: User Verification Panel (The Visual Diff)
*   **Control over Agent Deletions:** The AI cannot modify files or execute thread switches natively without user confirmation to prevent race conditions or mistaken file overwrites.
*   **The UI Component:** The extension displays a side-by-side **Visual Diff View Panel** powered by the open-source **Monaco Editor Engine** or Google's `diff-match-patch`. 
*   **The Lock:** The user must explicitly approve structural block shifts to write updates to disk storage.

---

## 4. The Three-Tier Failover Recovery Matrix
To defend against hardware failures, dead network packets, and out-of-memory browser tab crashes, the extension implements an atomic transaction cascade:

| Recovery Level | Trigger Condition | Technical Data Recovery Source |
| :--- | :--- | :--- |
| **Tier 1: Instant Cache** | Quick tab crash or system reboot. | **Firefox IndexedDB Storage:** Restores state right up to the last millisecond block transaction before the browser window dropped. |
| **Tier 2: Physical Disk** | Extended browser or OS memory freeze. | **Physical `.md` File Handle:** Rolls back cleanly to the last explicitly confirmed, uncorrupted local sync sequence block. |
| **Tier 3: DOM Scraping** | Catastrophic local hard drive corruption. | **Cloud History Parser:** Scrapes the raw webpage layout from top to bottom, strips out styling wrappers, and dynamically builds an emergency `.md` structure. |

### Network Loss Protocol (Optimistic Locking)
The extension maintains a strict "Pending Verification" yellow indicator during streaming. If connection drops before capturing the terminal `[REFINED_END]` token wrapper, the current block transaction is entirely discarded, preserving the previous clean state of the hard drive file safely.

---

## 5. Master Markdown Output Template
The local file generated and continuously polished by this extension must systematically enforce the following format for optimal consumption by downstream tools (like compiler extensions, local scripts, or developer-focused IDE environments):

```markdown
# Project Name: [Dynamic Chat Title]

## 1. Executive Summary & Core Constraints
<!-- High-level non-negotiable architectures, tech stacks, and rules -->

## 2. Active Technical Specifications
<!-- Structural blocks that undergo dynamic overwriting (JSON-indexed blocks) -->

## 3. Production Code Blocks
<!-- Systematically organized, executable code modules mapped to file directories, e.g., ```python:src/main.py -->

## 4. Discarded Approaches (The Architectural 'Why')
<!-- Chronological graveyard tracking what *not* to do, ensuring subsequent AI threads do not repeat failed paths -->
```

---

## 6. Verification and Exit Sequence
*   **Tab Protection:** The add-on registers a passive `beforeunload` listener. An un-synced state halts tab closure with a system dialog prompting a manual sync confirmation.
*   **The Purge:** Upon clicking the user-controlled "Finalize and Purge" tool button, the tool copies the optimized Markdown structure to clipboard, spins up a fresh chat tab with the initialization context, and guides the user to permanently delete the cluttered cloud conversation thread.

