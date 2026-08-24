# Sample Project Master

## 1. Executive Summary
This is a sample Project Master file used to test controlled filesystem reading in Milestone 2.

## 2. Requirements
- Requirement 1: User explicitly selects the project master file.
- Requirement 2: Native host securely validates and reads the selected markdown file.
- Requirement 3: WebExtension displays file metadata and content preview.

## 3. Accepted Decisions
- 2026-08-24: Host exposes application-specific action `master.read`.
- 2026-08-24: Only `.md` markdown files are permitted targets.

