/**
 * Mock Blog Post Repository
 *
 * In-memory implementation for testing and development.
 * Provides fast, predictable data access without external dependencies.
 * Used for:
 * - Unit testing of services and pages
 * - Development without full content setup
 * - Storybook documentation
 * - CI/CD pipeline testing
 */

import type { BlogPostRepository, BlogPostSearchCriteria, BlogPostSearchResult, Language } from '@domain/blog/BlogPostRepository';
import type { BlogPost } from '@domain/blog/BlogPost';
import type { CollectionEntry } from 'astro:content';

/**
 * Mock blog post data for testing
 */
const mockBlogPosts: { [key: string]: CollectionEntry<'blog-en'> } = {
  'gradient-descent-linear-regression': {
    id: 'gradient-descent-linear-regression',
    slug: 'gradient-descent-linear-regression',
    collection: 'blog-en',
    data: {
      title: 'Gradient Descent and Linear Regression: A Complete Guide',
      description: 'Learn gradient descent optimization and linear regression from scratch with practical examples and Python implementation.',
      pubDate: new Date('2024-10-28'),
      author: 'QuiverLearn',
      tags: ['machine-learning', 'optimization', 'python', 'mathematics'],
      category: 'Data Science',
      difficulty: 'intermediate',
      hasMath: true,
      hasCode: true,
      estimatedReadingTime: 25,
      featured: true,
      draft: false,
      language: 'en'
    }
  },
  'causal-inference-101': {
    id: 'causal-inference-101',
    slug: 'causal-inference-101',
    collection: 'blog-en',
    data: {
      title: 'Causal Inference 101: Understanding Cause and Effect in Data',
      description: 'Introduction to causal inference concepts, methods, and practical applications in data science and machine learning.',
      pubDate: new Date('2024-11-08'),
      author: 'QuiverLearn',
      tags: ['causal-inference', 'statistics', 'data-science', 'research-methods'],
      category: 'Data Science',
      difficulty: 'advanced',
      hasMath: true,
      hasCode: true,
      estimatedReadingTime: 30,
      featured: false,
      draft: false,
      language: 'en'
    }
  },
  'how-computers-represent-information': {
    id: 'how-computers-represent-information',
    slug: 'how-computers-represent-information',
    collection: 'blog-en',
    data: {
      title: 'How Computers Represent Information: From Bits to Reality',
      description: 'Explore the fundamental concepts of how computers store, process, and represent digital information.',
      pubDate: new Date('2024-10-23'),
      author: 'QuiverLearn',
      tags: ['computer-science', 'binary', 'data-representation', 'digital-systems'],
      category: 'Computer Science',
      difficulty: 'beginner',
      hasMath: true,
      hasCode: false,
      estimatedReadingTime: 15,
      featured: false,
      draft: false,
      language: 'en'
    }
  }
};

/**
 * Mock Indonesian blog posts
 */
const mockBlogPostsId: { [key: string]: CollectionEntry<'blog-id'> } = {
  'regresi-linear-gradian-desen': {
    id: 'regresi-linear-gradian-desen',
    slug: 'regresi-linear-gradian-desen',
    collection: 'blog-id',
    data: {
      title: 'Regresi Linear dan Gradian Desen: Panduan Lengkap',
      description: 'Pelajari optimasi gradian desen dan regresi linear dari awal dengan contoh praktis dan implementasi Python.',
      pubDate: new Date('2024-10-28'),
      author: 'QuiverLearn',
      tags: ['machine-learning', 'optimasi', 'python', 'matematika'],
      category: 'Sains Data',
      difficulty: 'menengah',
      hasMath: true,
      hasCode: true,
      estimatedReadingTime: 25,
      featured: true,
      draft: false,
      language: 'id'
    }
  }
};

/**
 * Mock repository implementation using in-memory data
 */
export class MockBlogPostRepository implements BlogPostRepository {
  private readonly enPosts: BlogPost[] = [];
  private readonly idPosts: BlogPost[] = [];

  constructor() {
    // Initialize with mock data
    Object.values(mockBlogPosts).forEach(entry => {
      this.enPosts.push(new BlogPost(entry));
    });

    Object.values(mockBlogPostsId).forEach(entry => {
      this.idPosts.push(new BlogPost(entry));
    });
  }

  /**
   * Find a blog post by slug and language
   */
  async findBySlug(slug: string, language: Language = 'en'): Promise<BlogPost | null> {
    const posts = language === 'en' ? this.enPosts : this.idPosts;
    const post = posts.find(p => p.getId() === slug);
    
    // Simulate async behavior
    await new Promise(resolve => setTimeout(resolve, Math.random() * 50));
    
    return post || null;
  }

  /**
   * Get all blog posts with optional filtering and pagination
   */
  async findAll(
    criteria: BlogPostSearchCriteria = {},
    language: Language = 'en'
  ): Promise<BlogPostSearchResult> {
    let posts = language === 'en' ? [...this.enPosts] : [...this.idPosts];

    // Apply filters
    posts = this.applyFilters(posts, criteria);

    // Sort by publication date (newest first)
    posts.sort((a, b) => b.getPublicationDate().getTime() - a.getPublicationDate().getTime());

    // Apply pagination
    const offset = criteria.offset || 0;
    const limit = criteria.limit || 10;
    const total = posts.length;
    const paginatedPosts = posts.slice(offset, offset + limit);

    // Simulate async behavior
    await new Promise(resolve => setTimeout(resolve, Math.random() * 100));

    return {
      posts: paginatedPosts,
      total,
      hasMore: offset + limit < total
    };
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
    const language = blogPost.getLanguage() as Language;

    // Find posts with matching tags or category
    const tagPromises = tags.map(tag => this.findByTag(tag, language));
    const categoryPosts = category ? await this.findByCategory(category, language) : [];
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
    const posts = language === 'en' ? this.enPosts : this.idPosts;
    const searchTerm = query.toLowerCase();

    const matchingPosts = posts.filter(post => {
      const title = post.getTitle().toLowerCase();
      const description = post.getDescription().toLowerCase();
      const tags = post.getTags().map(tag => tag.toLowerCase());

      return title.includes(searchTerm) ||
             description.includes(searchTerm) ||
             tags.some(tag => tag.includes(searchTerm));
    });

    // Simulate async behavior
    await new Promise(resolve => setTimeout(resolve, Math.random() * 75));

    return matchingPosts;
  }

  /**
   * Get all unique categories
   */
  async getAllCategories(language: Language = 'en'): Promise<string[]> {
    const posts = language === 'en' ? this.enPosts : this.idPosts;

    const categories = posts
      .map(post => post.getCategory())
      .filter(category => category && category.trim() !== '');

    return Array.from(new Set(categories)).sort();
  }

  /**
   * Get all unique tags
   */
  async getAllTags(language: Language = 'en'): Promise<string[]> {
    const posts = language === 'en' ? this.enPosts : this.idPosts;

    const allTags = posts
      .flatMap(post => post.getTags())
      .filter(tag => tag && tag.trim() !== '');

    return Array.from(new Set(allTags)).sort();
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
    const result = await this.findAll(criteria, language);
    return result.total;
  }

  /**
   * Save a blog post (placeholder implementation)
   */
  async save(blogPost: BlogPost): Promise<void> {
    // Placeholder implementation
    console.log(`Blog post ${blogPost.getId()} saved to mock repository`);
  }

  /**
   * Delete a blog post (placeholder implementation)
   */
  async delete(slug: string, language: Language): Promise<void> {
    // Placeholder implementation
    console.log(`Blog post ${slug} deleted from mock repository`);
  }

  /**
   * Apply filtering criteria to blog posts
   */
  private applyFilters(posts: BlogPost[], criteria: BlogPostSearchCriteria): BlogPost[] {
    let filteredPosts = [...posts];

    // Filter by tags
    if (criteria.tags && criteria.tags.length > 0) {
      filteredPosts = filteredPosts.filter(post => 
        criteria.tags!.some(tag => post.hasTag(tag))
      );
    }

    // Filter by category
    if (criteria.category) {
      filteredPosts = filteredPosts.filter(post => 
        post.getCategory() === criteria.category
      );
    }

    // Filter by difficulty
    if (criteria.difficulty) {
      filteredPosts = filteredPosts.filter(post => 
        post.getDifficulty() === criteria.difficulty
      );
    }

    // Filter by featured status
    if (criteria.featured !== undefined) {
      filteredPosts = filteredPosts.filter(post => 
        post.isFeatured() === criteria.featured
      );
    }

    // Filter by math content
    if (criteria.hasMath !== undefined) {
      filteredPosts = filteredPosts.filter(post => 
        post.hasMath() === criteria.hasMath
      );
    }

    // Filter by code content
    if (criteria.hasCode !== undefined) {
      filteredPosts = filteredPosts.filter(post => 
        post.hasCode() === criteria.hasCode
      );
    }

    // Filter by author
    if (criteria.author) {
      filteredPosts = filteredPosts.filter(post => 
        post.getAuthor() === criteria.author
      );
    }

    // Filter by publication date range
    if (criteria.publishedAfter) {
      const afterDate = new Date(criteria.publishedAfter);
      filteredPosts = filteredPosts.filter(post => 
        post.getPublicationDate() >= afterDate
      );
    }

    if (criteria.publishedBefore) {
      const beforeDate = new Date(criteria.publishedBefore);
      filteredPosts = filteredPosts.filter(post => 
        post.getPublicationDate() <= beforeDate
      );
    }

    return filteredPosts;
  }
}
