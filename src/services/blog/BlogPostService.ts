/**
 * Blog Post Service
 *
 * Application service that coordinates blog post operations using repository pattern.
 * Provides high-level business operations and maintains separation of concerns.
 */

import type { BlogPostRepository, BlogPostSearchCriteria, Language } from '@domain/blog/BlogPostRepository';
import type { BlogPost } from '@domain/blog/BlogPost';
import { AstroContentBlogPostRepository } from '@infrastructure/blog/AstroContentBlogPostRepository';
import { MockBlogPostRepository } from '@infrastructure/blog/MockBlogPostRepository';

/**
 * Blog Post Service with repository abstraction
 * 
 * This service provides high-level blog post operations while:
 * - Decoupling from data sources (Astro, CMS, database)
 * - Enabling testing through repository injection
 * - Maintaining clean architecture boundaries
 * - Supporting both production and mock implementations
 */
export class BlogPostService {
  private readonly repository: BlogPostRepository;

  constructor(repository?: BlogPostRepository) {
    // Dependency injection for testing
    // Default to Astro implementation for production
    this.repository = repository || new AstroContentBlogPostRepository();
  }

  /**
   * Find a blog post by slug and language
   */
  async findBySlug(slug: string, language: Language = 'en'): Promise<BlogPost | null> {
    return this.repository.findBySlug(slug, language);
  }

  /**
   * Get all blog posts with optional filtering and pagination
   */
  async findAll(
    criteria: BlogPostSearchCriteria = {},
    language: Language = 'en'
  ): Promise<{ posts: BlogPost[]; total: number; hasMore: boolean }> {
    return this.repository.findAll(criteria, language);
  }

  /**
   * Get featured blog posts
   */
  async findFeatured(
    language: Language = 'en',
    limit: number = 5
  ): Promise<BlogPost[]> {
    return this.repository.findFeatured(language, limit);
  }

  /**
   * Get blog posts by tag
   */
  async findByTag(
    tag: string,
    language: Language = 'en'
  ): Promise<BlogPost[]> {
    return this.repository.findByTag(tag, language);
  }

  /**
   * Get blog posts by category
   */
  async findByCategory(
    category: string,
    language: Language = 'en'
  ): Promise<BlogPost[]> {
    return this.repository.findByCategory(category, language);
  }

  /**
   * Get related blog posts based on tags and category
   * 
   * This method implements sophisticated related post logic:
   * 1. Find posts with matching tags
   * 2. Find posts in the same category
   * 3. Prioritize posts with more matching tags
   * 4. Exclude the current post
   * 5. Return limited number of results
   */
  async findRelated(
    blogPost: BlogPost,
    limit: number = 3
  ): Promise<BlogPost[]> {
    return this.repository.findRelated(blogPost, limit);
  }

  /**
   * Get recent blog posts
   */
  async findRecent(
    language: Language = 'en',
    limit: number = 10
  ): Promise<BlogPost[]> {
    return this.repository.findRecent(language, limit);
  }

  /**
   * Search blog posts by query string
   * 
   * Search logic matches:
   * - Blog post titles
   * - Blog post descriptions
   * - Blog post tags
   * - Case-insensitive matching
   */
  async search(
    query: string,
    language: Language = 'en'
  ): Promise<BlogPost[]> {
    if (!query || query.trim().length === 0) {
      return [];
    }

    return this.repository.search(query, language);
  }

  /**
   * Get all unique categories
   */
  async getAllCategories(language: Language = 'en'): Promise<string[]> {
    return this.repository.getAllCategories(language);
  }

  /**
   * Get all unique tags
   */
  async getAllTags(language: Language = 'en'): Promise<string[]> {
    return this.repository.getAllTags(language);
  }

  /**
   * Check if blog post exists
   */
  async exists(
    slug: string,
    language: Language = 'en'
  ): Promise<boolean> {
    return this.repository.exists(slug, language);
  }

  /**
   * Get blog post statistics
   */
  async getStatistics(language: Language = 'en'): Promise<{
    total: number;
    categories: number;
    tags: number;
    featured: number;
    recent: number;
  }> {
    const [total, categories, tags, featured, recent] = await Promise.all([
      this.repository.count({}, language),
      this.repository.getAllCategories(language).then(cats => cats.length),
      this.repository.getAllTags(language).then(t => t.length),
      this.repository.findFeatured(language, 5).then(posts => posts.length),
      this.repository.findRecent(language, 10).then(posts => posts.length)
    ]);

    return {
      total,
      categories,
      tags,
      featured,
      recent
    };
  }

  /**
   * Get blog posts for sitemap generation
   */
  async getSitemapPosts(language: Language = 'en'): Promise<{
    slug: string;
    lastModified: Date;
    priority: '0.1' | '0.5' | '0.8' | '1.0';
  }[]> {
    const { posts } = await this.repository.findAll({
      featured: false,
      draft: false
    }, language);

    return posts.map(post => ({
      slug: post.getId(),
      lastModified: post.getUpdatedAt(),
      priority: this.calculateSitemapPriority(post)
    }));
  }

  /**
   * Get blog posts for RSS feed
   */
  async getRssFeed(
    language: Language = 'en',
    limit: number = 20
  ): Promise<{
    title: string;
    description: string;
    link: string;
    pubDate: Date;
    guid: string;
  }[]> {
    const { posts } = await this.repository.findAll({
      featured: false,
      draft: false
    }, language);

    return posts.slice(0, limit).map(post => ({
      title: post.getTitle(),
      description: post.getDescription(),
      link: `/${language}/blog/${post.getId()}`,
      pubDate: post.getPublicationDate(),
      guid: `${language}-blog-${post.getId()}`
    }));
  }

  /**
   * Calculate sitemap priority based on blog post characteristics
   */
  private calculateSitemapPriority(post: BlogPost): '0.1' | '0.5' | '0.8' | '1.0' {
    // Featured posts get highest priority
    if (post.isFeatured()) {
      return '1.0';
    }

    // Recent posts (within 30 days) get high priority
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    if (post.getPublicationDate() >= thirtyDaysAgo) {
      return '0.8';
    }

    // Posts with math content get medium priority
    if (post.hasMath()) {
      return '0.5';
    }

    // Default priority for other posts
    return '0.1';
  }

  /**
   * Factory method to create mock instance for testing
   */
  static createMockInstance(): BlogPostService {
    return new BlogPostService(new MockBlogPostRepository());
  }

  /**
   * Factory method to create instance with custom repository
   */
  static createWithRepository(repository: BlogPostRepository): BlogPostService {
    return new BlogPostService(repository);
  }
}
