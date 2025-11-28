/**
 * Blog Post Repository Interface
 *
 * Repository abstraction that decouples blog data access from Astro content collections.
 * Enables:
 * - Testing with mock repositories
 * - Swapping data sources (CMS, API, database)
 * - Centralized data access logic
 * - Backward compatibility with existing code
 */

import type { CollectionEntry } from 'astro:content';
import type { BlogPost } from './BlogPost';

export type Language = 'en' | 'id';

export interface BlogPostSearchCriteria {
  tags?: string[];
  category?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  featured?: boolean;
  hasMath?: boolean;
  hasCode?: boolean;
  author?: string;
  publishedAfter?: Date;
  publishedBefore?: Date;
  limit?: number;
  offset?: number;
}

export interface BlogPostSearchResult {
  posts: BlogPost[];
  total: number;
  hasMore: boolean;
}

/**
 * Repository interface for blog post data access
 * Follows Repository Pattern from Domain-Driven Design
 */
export interface BlogPostRepository {
  /**
   * Find a blog post by slug
   */
  findBySlug(slug: string, language: Language): Promise<BlogPost | null>;

  /**
   * Get all blog posts with optional filtering
   */
  findAll(criteria?: BlogPostSearchCriteria, language?: Language): Promise<BlogPostSearchResult>;

  /**
   * Get featured blog posts
   */
  findFeatured(language?: Language, limit?: number): Promise<BlogPost[]>;

  /**
   * Get blog posts by tag
   */
  findByTag(tag: string, language?: Language): Promise<BlogPost[]>;

  /**
   * Get blog posts by category
   */
  findByCategory(category: string, language?: Language): Promise<BlogPost[]>;

  /**
   * Get related blog posts based on tags and category
   */
  findRelated(blogPost: BlogPost, limit?: number): Promise<BlogPost[]>;

  /**
   * Get recent blog posts
   */
  findRecent(language?: Language, limit?: number): Promise<BlogPost[]>;

  /**
   * Search blog posts by query string
   */
  search(query: string, language?: Language): Promise<BlogPost[]>;

  /**
   * Get all unique categories
   */
  getAllCategories(language?: Language): Promise<string[]>;

  /**
   * Get all unique tags
   */
  getAllTags(language?: Language): Promise<string[]>;

  /**
   * Check if blog post exists
   */
  exists(slug: string, language: Language): Promise<boolean>;

  /**
   * Get blog post count with optional filtering
   */
  count(criteria?: BlogPostSearchCriteria, language?: Language): Promise<number>;

  /**
   * Save a blog post (for future CMS integration)
   */
  save(blogPost: BlogPost): Promise<void>;

  /**
   * Delete a blog post (for future CMS integration)
   */
  delete(slug: string, language: Language): Promise<void>;
}
