/**
 * Frontmatter Citation Repository
 *
 * Concrete implementation that loads citations from content frontmatter/metadata.
 * Supports both blog posts (MDX frontmatter) and presentations (JSON metadata).
 */

import { Citation, CitationData } from '@domain/citation/Citation';
import type { CitationRepository, Language } from './CitationRepository';
import { getCollection } from 'astro:content';

export class FrontmatterCitationRepository implements CitationRepository {
  private cache: Map<string, Citation[]> = new Map();

  /**
   * Get citations for a blog post from frontmatter
   */
  async getCitationsForBlogPost(slug: string, language: Language): Promise<Citation[]> {
    const cacheKey = `blog-${language}-${slug}`;

    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      // Determine collection based on language
      const collection = language === 'en' ? 'blog-en' : 'blog-id';

      // Get all posts from collection
      const posts = await getCollection(collection);

      // Find the specific post
      const post = posts.find(p => p.id === slug || p.slug === slug);

      if (!post) {
        // Post not found, return empty array
        return [];
      }

      // Extract citations from frontmatter
      const citationData = post.data.citations as CitationData[] | undefined;

      if (!citationData || citationData.length === 0) {
        this.cache.set(cacheKey, []);
        return [];
      }

      // Convert to Citation domain models
      const citations = Citation.createMany(citationData);

      // Cache the results
      this.cache.set(cacheKey, citations);

      return citations;
    } catch (error) {
      console.error(`Error loading citations for blog post ${slug}:`, error);
      return [];
    }
  }

  /**
   * Get citations for a presentation from metadata
   */
  async getCitationsForPresentation(slug: string, language: Language): Promise<Citation[]> {
    const cacheKey = `presentation-${language}-${slug}`;

    // Check cache first
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      // Determine collection based on language
      const collection = language === 'en' ? 'presentations-en' : 'presentations-id';

      // Get all presentations from collection
      const presentations = await getCollection(collection);

      // Find the specific presentation
      const presentation = presentations.find(p => {
        // The ID in presentations collection includes the directory structure
        // e.g., "fundamental-theorem-calculus/metadata"
        // We need to match against the slug part
        const presentationSlug = p.id.split('/')[0];
        return presentationSlug === slug;
      });

      if (!presentation) {
        // Presentation not found, return empty array
        return [];
      }

      // Extract citations from metadata
      const citationData = presentation.data.citations as CitationData[] | undefined;

      if (!citationData || citationData.length === 0) {
        this.cache.set(cacheKey, []);
        return [];
      }

      // Convert to Citation domain models
      const citations = Citation.createMany(citationData);

      // Cache the results
      this.cache.set(cacheKey, citations);

      return citations;
    } catch (error) {
      console.error(`Error loading citations for presentation ${slug}:`, error);
      return [];
    }
  }

  /**
   * Clear the cache
   * Useful for testing or when content is updated
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache size (for debugging)
   */
  getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Check if a specific item is cached
   */
  isCached(slug: string, language: Language, type: 'blog' | 'presentation'): boolean {
    const cacheKey = `${type}-${language}-${slug}`;
    return this.cache.has(cacheKey);
  }
}

// Singleton instance for default usage
let defaultRepository: FrontmatterCitationRepository | null = null;

/**
 * Get the default citation repository instance
 * Uses singleton pattern for consistent caching
 */
export function getDefaultCitationRepository(): FrontmatterCitationRepository {
  if (!defaultRepository) {
    defaultRepository = new FrontmatterCitationRepository();
  }
  return defaultRepository;
}

/**
 * Reset the default repository (useful for testing)
 */
export function resetDefaultCitationRepository(): void {
  if (defaultRepository) {
    defaultRepository.clearCache();
  }
  defaultRepository = null;
}
