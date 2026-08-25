/**
 * Local AI Project Context Manager - Deterministic Master Assembler
 * Milestone 6: Safe Master Assembly & Section Updating
 */

'use strict';

(function () {
  /**
   * Standard Canonical 8-Section Technical Master Template.
   */
  const STANDARD_TECHNICAL_TEMPLATE = `# Project Master

## 1. Executive Summary
Brief project summary, core objective, and current status.

## 2. Requirements
- Requirement 1: User explicitly selects and manages the project master file.

## 3. Constraints
- Constraint 1: Must operate locally on the user machine.

## 4. Current Technical Specifications
- Specification 1: Stdio transport with 32-bit LE binary framing.

## 5. Accepted Decisions
- Initial standard technical project master created.

## 6. Open Items
- None currently.

## 7. Implementation References
- None currently.

## 8. History
- Project initialized with standard 8-section technical baseline.
`;

  /**
   * Helper: Escape string for use in RegExp.
   */
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Helper: Clean and normalize section heading names for matching.
   * e.g. "## 2. Requirements" -> "requirements", "2. Requirements" -> "requirements"
   */
  function normalizeHeadingName(heading) {
    return heading
      .replace(/^#+\s*/, '')
      .replace(/^\d+[\.\)]\s*/, '')
      .trim()
      .toLowerCase();
  }

  /**
   * Deterministically applies accepted proposals to the current Master Markdown text.
   * Enforces Compress-and-Replace and section-targeted updates.
   * 
   * @param {string} masterText - Raw current Master Markdown
   * @param {Array<Object>} proposals - Array of proposal objects
   * @returns {{ success: boolean, assembledText: string, modified: boolean, proposalCount: number, sizeBytes: number }}
   */
  function applyProposalsToMaster(masterText, proposals) {
    if (typeof masterText !== 'string') {
      throw new Error('Assembler error: masterText must be a string.');
    }

    if (!Array.isArray(proposals) || proposals.length === 0) {
      return {
        success: true,
        assembledText: masterText,
        modified: false,
        proposalCount: 0,
        sizeBytes: typeof Buffer !== 'undefined' ? Buffer.byteLength(masterText, 'utf8') : masterText.length
      };
    }

    // Filter to accepted proposals (or all if reviewState is not explicitly set)
    const accepted = proposals.filter(p => p.reviewState === 'accepted' || !p.reviewState);
    if (accepted.length === 0) {
      return {
        success: true,
        assembledText: masterText,
        modified: false,
        proposalCount: 0,
        sizeBytes: typeof Buffer !== 'undefined' ? Buffer.byteLength(masterText, 'utf8') : masterText.length
      };
    }

    let updatedText = masterText.replace(/\r\n/g, '\n');
    let appliedCount = 0;

    for (const prop of accepted) {
      const op = (prop.operation || 'MODIFY').toUpperCase();
      const targetSection = prop.targetSection || '## General';
      const currentContent = (prop.currentContent || '').trim();
      const proposedContent = (prop.proposedContent || '').trim();

      const targetNorm = normalizeHeadingName(targetSection);

      // Locate all Markdown headings in the document: lines starting with #
      const headingRegex = /^(#{1,6}\s+[^\n]+)$/gm;
      const headings = [];
      let match;
      while ((match = headingRegex.exec(updatedText)) !== null) {
        headings.push({
          fullHeading: match[1],
          normName: normalizeHeadingName(match[1]),
          index: match.index,
          level: match[1].match(/^#+/)[0].length
        });
      }

      // Find the heading that best matches targetSection
      let targetHeading = headings.find(h => h.normName === targetNorm);
      if (!targetHeading) {
        // Fallback search: check if heading contains section name
        targetHeading = headings.find(h => h.normName.includes(targetNorm) || targetNorm.includes(h.normName));
      }

      if (targetHeading) {
        // Find boundaries of this section block
        const headingLineEnd = updatedText.indexOf('\n', targetHeading.index);
        const sectionBodyStart = headingLineEnd === -1 ? updatedText.length : headingLineEnd + 1;

        // Find next heading at same or higher level (<= level)
        const nextHeading = headings.find(h => h.index > targetHeading.index && h.level <= targetHeading.level);
        const sectionBodyEnd = nextHeading ? nextHeading.index : updatedText.length;

        const sectionBody = updatedText.slice(sectionBodyStart, sectionBodyEnd);
        let newSectionBody = sectionBody;

        if (op === 'MODIFY') {
          if (currentContent && newSectionBody.includes(currentContent)) {
            newSectionBody = newSectionBody.replace(currentContent, proposedContent);
          } else {
            // Append proposed content if exact current content is not matched
            newSectionBody = newSectionBody.trimEnd() + '\n' + proposedContent + '\n\n';
          }
          appliedCount++;
        } else if (op === 'ADD') {
          // Avoid duplicate additions
          if (!newSectionBody.includes(proposedContent)) {
            newSectionBody = newSectionBody.trimEnd() + '\n' + proposedContent + '\n\n';
            appliedCount++;
          }
        } else if (op === 'REMOVE') {
          if (currentContent && newSectionBody.includes(currentContent)) {
            newSectionBody = newSectionBody.replace(currentContent, '');
            // Clean up possible leftover empty bullet lines
            newSectionBody = newSectionBody.replace(/\n\s*-\s*\n/g, '\n');
            appliedCount++;
          }
        }

        updatedText = updatedText.slice(0, sectionBodyStart) + newSectionBody + updatedText.slice(sectionBodyEnd);
      } else {
        // Target section does not exist: append new section at document end
        if (op === 'ADD' || op === 'MODIFY') {
          const headingPrefix = targetSection.startsWith('#') ? targetSection : `## ${targetSection}`;
          updatedText = updatedText.trimEnd() + '\n\n' + headingPrefix + '\n' + proposedContent + '\n';
          appliedCount++;
        }
      }
    }

    // Normalize final spacing
    updatedText = updatedText.replace(/\n{3,}/g, '\n\n').trim() + '\n';

    const sizeBytes = typeof Buffer !== 'undefined'
      ? Buffer.byteLength(updatedText, 'utf8')
      : new Blob([updatedText]).size;

    // Safety check: 1MB limit
    if (sizeBytes > 1024 * 1024) {
      throw new Error(`Assembler safety error: Assembled master content exceeds 1MB limit (${sizeBytes} bytes).`);
    }

    return {
      success: true,
      assembledText: updatedText,
      modified: appliedCount > 0,
      proposalCount: appliedCount,
      sizeBytes: sizeBytes
    };
  }

  const exportsObj = {
    STANDARD_TECHNICAL_TEMPLATE,
    applyProposalsToMaster,
    normalizeHeadingName
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else if (typeof window !== 'undefined') {
    window.LocalAIAssembler = exportsObj;
  }
})();

