/**
 * Astro Content Collection Implementation for Blog Post Repository
 *
 * Concrete implementation of BlogPostRepository using Astro's getCollection API.
 * Serves as adapter between domain repository interface and Astro's content system.
 * Maintains backward compatibility while enabling testing and future CMS integration.
 */

import { getCollection, getEntry } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import type { BlogPostRepository, BlogPostSearchCriteria, BlogPostSearchResult, Language } from '@domain/blog/BlogPostRepository';
import type { BlogPost } from '@domain/blog/BlogPost';

/**
 * Repository implementation using Astro content collections
 * Provides clean separation between domain logic and data access
 */
export class AstroContentBlogPostRepository implements BlogPostRepository {
  private cache: Map<string, BlogPost[]> = new Map();
  private readonly cacheTimeoutMs = 5 * 60 * 1000; // 5 minutes

  /**
   * Find a blog post by slug and language
   */
  async findBySlug(slug: string, language: Language = 'en'): Promise<BlogPost | null> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      const entry = await getEntry(collectionName, slug);
      
      if (!entry) {
        return null;
      }

      return new BlogPost(entry);
    } catch (error) {
      console.warn(`Failed to find blog post ${slug} in ${language}:`, error);
      return null;
    }
  }

  /**
   * Get all blog posts with optional filtering and pagination
   */
  async findAll(
    criteria: BlogPostSearchCriteria = {},
    language: Language = 'en'
  ): Promise<BlogPostSearchResult> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      let entries = await getCollection(collectionName);
      
      // Filter by criteria
      entries = this.applyFilters(entries, criteria);

      // Sort by publication date (newest first)
      entries.sort((a, b) => new Date(b.data.pubDate).getTime() - new Date(a.data.pubDate).getTime());

      // Apply pagination
      const offset = criteria.offset || 0;
      const limit = criteria.limit || 10;
      const total = entries.length;
      const paginatedEntries = entries.slice(offset, offset + limit);
      
      const posts = paginatedEntries.map(entry => new BlogPost(entry));

      return {
        posts,
        total,
        hasMore: offset + limit < total
      };
    } catch (error) {
      console.error('Failed to fetch blog posts:', error);
      return { posts: [], total: 0, hasMore: false };
    }
  }

  /**
   * Get featured blog posts
   */
  async findFeatured(language: Language = 'en', limit: number = 5): Promise<BlogPost[]> {
    const result = await this.findAll({ featured: true, limit }, language);
    return result.posts;
  }

  /**
   * Get blog posts by tag
   */
  async findByTag(tag: string, language: Language = 'en'): Promise<BlogPost[]> {
    const result = await this.findAll({ tags: [tag] }, language);
    return result.posts;
  }

  /**
   * Get blog posts by category
   */
  async findByCategory(category: string, language: Language = 'en'): Promise<BlogPost[]> {
    const result = await this.findAll({ category }, language);
    return result.posts;
  }

  /**
   * Get related blog posts based on tags and category
   */
  async findRelated(blogPost: BlogPost, limit: number = 3): Promise<BlogPost[]> {
    const tags = blogPost.getTags();
    const category = blogPost.getCategory();
    
    // Find posts with matching tags or category
    const tagPromises = tags.map(tag => this.findByTag(tag, blogPost.getLanguage() as Language));
    const categoryPosts = category ? await this.findByCategory(category, blogPost.getLanguage() as Language) : [];
    
    const allRelated = await Promise.all(tagPromises);
    const flatRelated = allRelated.flat().concat(categoryPosts);
    
    // Remove current post and duplicates
    const uniqueRelated = flatRelated
      .filter(post => post.getId() !== blogPost.getId())
      .filter((post, index, array) => array.findIndex(p => p.getId() === post.getId()) === index);
    
    // Sort by relevance (more matching tags first) and return limited results
    const sortedRelated = uniqueRelated
      .sort((a, b) => {
        const aMatches = a.getTags().filter(tag => tags.includes(tag)).length;
        const bMatches = b.getTags().filter(tag => tags.includes(tag)).length;
        return bMatches - aMatches;
      })
      .slice(0, limit);

    return sortedRelated;
  }

  /**
   * Get recent blog posts
   */
  async findRecent(language: Language = 'en', limit: number = 10): Promise<BlogPost[]> {
    const result = await this.findAll({ limit }, language);
    return result.posts;
  }

  /**
   * Search blog posts by query string
   */
  async search(query: string, language: Language = 'en'): Promise<BlogPost[]> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      const entries = await getCollection(collectionName);
      
      const searchTerm = query.toLowerCase();
      const matchingEntries = entries.filter(entry => {
        const title = entry.data.title.toLowerCase();
        const description = entry.data.description.toLowerCase();
        const tags = entry.data.tags.map(tag => tag.toLowerCase());
        
        return title.includes(searchTerm) || 
               description.includes(searchTerm) || 
               tags.some(tag => tag.includes(searchTerm));
      });

      return matchingEntries.map(entry => new BlogPost(entry));
    } catch (error) {
      console.error('Failed to search blog posts:', error);
      return [];
    }
  }

  /**
   * Get all unique categories
   */
  async getAllCategories(language: Language = 'en'): Promise<string[]> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      const entries = await getCollection(collectionName);
      
      const categories = entries
        .map(entry => entry.data.category)
        .filter(category => category && category.trim() !== '');
      
      return Array.from(new Set(categories)).sort();
    } catch (error) {
      console.error('Failed to get categories:', error);
      return [];
    }
  }

  /**
   * Get all unique tags
   */
  async getAllTags(language: Language = 'en'): Promise<string[]> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      const entries = await getCollection(collectionName);
      
      const allTags = entries
        .flatMap(entry => entry.data.tags)
        .filter(tag => tag && tag.trim() !== '');
      
      return Array.from(new Set(allTags)).sort();
    } catch (error) {
      console.error('Failed to get tags:', error);
      return [];
    }
  }

  /**
   * Check if blog post exists
   */
  async exists(slug: string, language: Language = 'en'): Promise<boolean> {
    const post = await this.findBySlug(slug, language);
    return post !== null;
  }

  /**
   * Get blog post count with optional filtering
   */
  async count(criteria: BlogPostSearchCriteria = {}, language: Language = 'en'): Promise<number> {
    try {
      const collectionName = language === 'en' ? 'blog-en' : 'blog-id';
      let entries = await getCollection(collectionName);
      
      entries = this.applyFilters(entries, criteria);
      return entries.length;
    } catch (error) {
      console.error('Failed to count blog posts:', error);
      return 0;
    }
  }

  /**
   * Save a blog post (placeholder for future CMS integration)
   */
  async save(blogPost: BlogPost): Promise<void> {
    // Placeholder implementation
    // In a real CMS integration, this would persist the blog post
    console.log(`Blog post ${blogPost.getId()} saved (placeholder implementation)`);
  }

  /**
   * Delete a blog post (placeholder for future CMS integration)
   */
  async delete(slug: string, language: Language): Promise<void> {
    // Placeholder implementation
    // In a real CMS integration, this would delete the blog post
    console.log(`Blog post ${slug} deleted (placeholder implementation)`);
  }

  /**
   * Apply filtering criteria to blog entries
   */
  private applyFilters(
    entries: CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>[],
    criteria: BlogPostSearchCriteria
  ): (CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>)[] {
    let filteredEntries = [...entries];

    // Filter by tags
    if (criteria.tags && criteria.tags.length > 0) {
      filteredEntries = filteredEntries.filter(entry => 
        criteria.tags!.some(tag => entry.data.tags.includes(tag))
      );
    }

    // Filter by category
    if (criteria.category) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.category === criteria.category
      );
    }

    // Filter by difficulty
    if (criteria.difficulty) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.difficulty === criteria.difficulty
      );
    }

    // Filter by featured status
    if (criteria.featured !== undefined) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.featured === criteria.featured
      );
    }

    // Filter by math content
    if (criteria.hasMath !== undefined) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.hasMath === criteria.hasMath
      );
    }

    // Filter by code content
    if (criteria.hasCode !== undefined) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.hasCode === criteria.hasCode
      );
    }

    // Filter by author
    if (criteria.author) {
      filteredEntries = filteredEntries.filter(entry => 
        entry.data.author === criteria.author
      );
    }

    // Filter by publication date range
    if (criteria.publishedAfter) {
      const afterDate = new Date(criteria.publishedAfter);
      filteredEntries = filteredEntries.filter(entry => 
        new Date(entry.data.pubDate) >= afterDate
      );
    }

    if (criteria.publishedBefore) {
      const beforeDate = new Date(criteria.publishedBefore);
      filteredEntries = filteredEntries.filter(entry => 
        new Date(entry.data.pubDate) <= beforeDate
      );
    }

    return filteredEntries;
  }
}
