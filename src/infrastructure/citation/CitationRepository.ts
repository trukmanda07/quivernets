/**
 * Citation Repository Interface
 *
 * Defines the contract for citation data access.
 * Abstracts the data source (frontmatter, database, API, etc.)
 */

import type { Citation } from '@domain/citation/Citation';

export type Language = 'en' | 'id';

export interface CitationRepository {
  /**
   * Get citations for a blog post
   * @param slug - The blog post slug
   * @param language - The content language
   * @returns Promise resolving to array of Citation domain models
   */
  getCitationsForBlogPost(slug: string, language: Language): Promise<Citation[]>;

  /**
   * Get citations for a presentation
   * @param slug - The presentation slug
   * @param language - The content language
   * @returns Promise resolving to array of Citation domain models
   */
  getCitationsForPresentation(slug: string, language: Language): Promise<Citation[]>;

  /**
   * Clear the repository cache
   * Useful for testing or when content is updated
   */
  clearCache(): void;
}
