/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { match } from 'pinyin-pro';

/**
 * Checks if a target string matches a query string using exact match,
 * space-separated multi-keyword match, pinyin, and pinyin initials.
 * 
 * @param text The target text to search in
 * @param query The user's input search query
 */
export function checkPinyinMatch(text: string | null | undefined, query: string): boolean {
  if (!text) return false;
  if (!query) return true;

  const target = text.toLowerCase().trim();
  const searchTerms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);

  if (searchTerms.length === 0) return true;

  // For multi-keyword search, all terms must match (AND relationship)
  return searchTerms.every(term => {
    // 1. Plain text includes check (fast)
    if (target.includes(term)) {
      return true;
    }

    // 2. Pinyin and Pinyin initials check via pinyin-pro
    try {
      const indices = match(text, term, {
        precision: 'start', // Match start or fuzzy match
      });
      if (indices && indices.length > 0) {
        return true;
      }
    } catch (e) {
      // Graceful fallback
    }

    // 3. Simple character-by-character fuzzy matcher for fallback/initials
    // (e.g. "bj" matching "北京" even if the library had any edge case)
    let textIdx = 0;
    let queryIdx = 0;
    while (textIdx < target.length && queryIdx < term.length) {
      if (target[textIdx] === term[queryIdx]) {
        queryIdx++;
      }
      textIdx++;
    }
    if (queryIdx === term.length) {
      return true;
    }

    return false;
  });
}

/**
 * Checks if any of the target strings match the query string.
 * Excellent for searching objects with multiple fields.
 * 
 * @param targets Array of fields to search across
 * @param query The user's input search query
 */
export function matchFields(targets: (string | null | undefined)[], query: string): boolean {
  if (!query) return true;
  const searchTerms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (searchTerms.length === 0) return true;

  // Every space-separated term must match at least one of the fields
  return searchTerms.every(term => {
    return targets.some(target => {
      if (!target) return false;
      const cleanTarget = target.toLowerCase();
      
      // Plain text check
      if (cleanTarget.includes(term)) return true;

      // Pinyin match
      try {
        const indices = match(target, term);
        if (indices && indices.length > 0) return true;
      } catch (e) {}

      // Fuzzy check
      let tIdx = 0;
      let qIdx = 0;
      while (tIdx < cleanTarget.length && qIdx < term.length) {
        if (cleanTarget[tIdx] === term[qIdx]) {
          qIdx++;
        }
        tIdx++;
      }
      if (qIdx === term.length) return true;

      return false;
    });
  });
}
