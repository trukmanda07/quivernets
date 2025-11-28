# Phase 2: Blog Repository Abstraction - Detailed Architecture Plan

**Date**: November 4, 2025
**Estimated Duration**: 3 developer-weeks
**Risk Level**: MEDIUM
**Priority**: HIGH

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Current State Analysis](#current-state-analysis)
3. [Architecture Options](#architecture-options)
4. [Trade-offs Analysis](#trade-offs-analysis)
5. [Recommended Approach](#recommended-approach)
6. [Detailed Implementation Plan](#detailed-implementation-plan)
7. [Testing Strategy](#testing-strategy)
8. [Success Metrics](#success-metrics)
9. [Risk Mitigation](#risk-mitigation)

---

## Executive Summary

Phase 2 introduces a repository abstraction layer to decouple blog data access from Astro's content collections. This enables:

- **Testability**: Mock data sources for unit testing
- **Flexibility**: Swap content sources (CMS, API, database) without changing pages
- **Maintainability**: Centralized data access logic
- **Migration Path**: Foundation for Phase 3 service layer

**Current Pain Points:**
- 15+ direct `getCollection()` calls across pages/layouts
- Impossible to unit test pages (hard dependency on Astro runtime)
- Content source tightly coupled to Astro content collections
- No abstraction for future CMS integration

**Phase 2 Goals:**
- Zero direct `getCollection()` calls in presentation layer
- Repository interface with multiple implementations
- Full test coverage for repository layer
- Backward compatible migration (no breaking changes)

---

## Current State Analysis

### Data Flow Mapping

**Current Architecture:**
```
Pages/Layouts
    ↓ (direct call)
getCollection() → Astro Content Collections → File System
    ↓
CollectionEntry<T>
```

**Issues:**
1. **Tight Coupling**: Pages directly import and call `getCollection()`
2. **No Abstraction**: Cannot swap data sources
3. **Testing Difficulty**: Requires Astro runtime environment
4. **Duplication**: Filtering/querying logic repeated across files
5. **Build Cache Integration**: Currently wrapped at call site, should be internal

### Current Usage Patterns

**Analysis of `getCollection()` Usage:**

| File | Usage Pattern | Complexity |
|------|--------------|------------|
| `blog/index.astro` | `getCachedBlogPosts(lang)` → filter by category/difficulty/tags | Medium |
| `blog/[...slug].astro` | `getCachedBlogPosts(lang)` → build explorer tree | Low |
| `tags/[tag].astro` | `getCachedBlogPosts(lang)` → filter by tag | Low |
| `categories/[category].astro` | `getCachedBlogPosts(lang)` → filter by category | Low |
| `BlogPost.astro` | `getCachedBlogPosts(lang)` → calculate tag counts | Low |
| `RelatedPosts.astro` | `getCachedBlogPosts(lang)` → scoring algorithm | High |

**Key Observations:**
- ✅ Phase 1 already abstracted direct `getCollection()` to `getCachedBlogPosts()`
- ⚠️ Filtering logic is duplicated (category, tag, difficulty)
- ⚠️ RelatedPosts has complex scoring logic (70+ lines)
- ✅ Build caching is working (good foundation)

### Dependencies

**Phase 2 depends on Phase 1:**
- ✅ `buildCache.ts` - Caching infrastructure
- ✅ `tagService.ts` - Service pattern example
- ✅ Test infrastructure (Vitest configured)

**Phase 3 will depend on Phase 2:**
- Repository interface for services to consume
- Domain types defined
- Test doubles (mocks) available

---

## Architecture Options

### Option A: Full Repository Pattern (DDD-Inspired)

**Overview:**
Implement a complete Domain-Driven Design repository pattern with domain entities, repository interfaces, and infrastructure adapters.

**Architecture:**
```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│  (Pages, Layouts, Components - Astro files)             │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│                    Service Layer                         │
│            (Business Logic - Phase 3)                    │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│                  Domain Layer                            │
│  ┌──────────────────────────────────────────────┐       │
│  │  BlogPostRepository (Interface)              │       │
│  │  - findAll(lang): Promise<BlogPost[]>        │       │
│  │  - findBySlug(slug, lang): Promise<BlogPost> │       │
│  │  - findByTag(tag, lang): Promise<BlogPost[]> │       │
│  │  - findByCategory(cat, lang): Promise<...>   │       │
│  │  - findRecent(limit, lang): Promise<...>     │       │
│  └──────────────────────────────────────────────┘       │
│  ┌──────────────────────────────────────────────┐       │
│  │  Domain Types                                 │       │
│  │  - BlogPost (entity)                          │       │
│  │  - Language (value object)                    │       │
│  │  - Difficulty (enum)                          │       │
│  └──────────────────────────────────────────────┘       │
└───────────────────┬─────────────────────────────────────┘
                    │ implements
┌───────────────────▼─────────────────────────────────────┐
│              Infrastructure Layer                        │
│  ┌──────────────────────────────────────────────┐       │
│  │  AstroContentBlogRepository                   │       │
│  │  (Implements BlogPostRepository)              │       │
│  │  - Uses getCollection() internally            │       │
│  │  - Integrates buildCache                      │       │
│  │  - Maps Astro types → Domain types            │       │
│  └──────────────────────────────────────────────┘       │
│  ┌──────────────────────────────────────────────┐       │
│  │  MockBlogPostRepository (Testing)             │       │
│  │  (Implements BlogPostRepository)              │       │
│  │  - In-memory data store                       │       │
│  │  - Deterministic test data                    │       │
│  └──────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────┘
```

**Directory Structure:**
```
src/
├── domain/
│   └── blog/
│       ├── BlogPostRepository.ts      # Interface
│       ├── types.ts                   # Domain types (lightweight)
│       └── errors.ts                  # Custom errors
├── infrastructure/
│   └── blog/
│       ├── AstroContentBlogRepository.ts    # Production impl
│       └── MockBlogPostRepository.ts        # Test impl
└── pages/
    └── [lang]/
        └── blog/
            ├── index.astro            # Uses repository
            └── [...slug].astro        # Uses repository
```

**Code Example:**

```typescript
// src/domain/blog/types.ts
export type Language = 'en' | 'id';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

export interface BlogPostData {
  id: string;
  slug: string;
  title: string;
  description: string;
  content: string;
  pubDate: Date;
  updatedDate?: Date;
  heroImage?: string;
  tags?: string[];
  category?: string;
  difficulty?: Difficulty;
  language: Language;
  presentationSlug?: string;
  translationId?: string;
  translatedVersions?: Record<Language, string>;
}

// Lightweight - not full domain entity yet (Phase 4)
export type BlogPost = BlogPostData;
```

```typescript
// src/domain/blog/BlogPostRepository.ts
import type { BlogPost, Language } from './types';

/**
 * Repository interface for blog post data access.
 *
 * Follows repository pattern - abstracts data source details.
 * All methods return Promises to support async data sources.
 */
export interface BlogPostRepository {
  /**
   * Find all blog posts for a language, sorted by publication date (newest first).
   */
  findAll(language: Language): Promise<BlogPost[]>;

  /**
   * Find a single blog post by its slug.
   * Returns null if not found.
   */
  findBySlug(slug: string, language: Language): Promise<BlogPost | null>;

  /**
   * Find all posts with a specific tag.
   */
  findByTag(tag: string, language: Language): Promise<BlogPost[]>;

  /**
   * Find all posts in a specific category.
   */
  findByCategory(category: string, language: Language): Promise<BlogPost[]>;

  /**
   * Find recent posts (newest first).
   * @param limit - Maximum number of posts to return
   */
  findRecent(limit: number, language: Language): Promise<BlogPost[]>;

  /**
   * Find posts by difficulty level.
   */
  findByDifficulty(difficulty: string, language: Language): Promise<BlogPost[]>;

  /**
   * Find posts matching multiple tags (AND logic).
   */
  findByTags(tags: string[], language: Language): Promise<BlogPost[]>;
}
```

```typescript
// src/infrastructure/blog/AstroContentBlogRepository.ts
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { buildCache } from '../../utils/buildCache';
import type { BlogPostRepository } from '../../domain/blog/BlogPostRepository';
import type { BlogPost, Language } from '../../domain/blog/types';

/**
 * Astro Content Collections implementation of BlogPostRepository.
 *
 * Responsibilities:
 * - Fetch data from Astro content collections
 * - Map Astro types to domain types
 * - Integrate build cache for performance
 * - Handle errors gracefully
 */
export class AstroContentBlogRepository implements BlogPostRepository {
  /**
   * Get collection name for language.
   */
  private getCollectionName(language: Language): 'blog-en' | 'blog-id' {
    return `blog-${language}` as 'blog-en' | 'blog-id';
  }

  /**
   * Map Astro CollectionEntry to domain BlogPost.
   */
  private mapToDomain(entry: CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>): BlogPost {
    return {
      id: entry.id,
      slug: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      content: '', // Not loaded here - use render() separately
      pubDate: entry.data.pubDate,
      updatedDate: entry.data.updatedDate,
      heroImage: entry.data.heroImage,
      tags: entry.data.tags,
      category: entry.data.category,
      difficulty: entry.data.difficulty,
      language: entry.data.language,
      presentationSlug: entry.data.presentationSlug,
      translationId: entry.data.translationId,
      translatedVersions: entry.data.translatedVersions,
    };
  }

  /**
   * Get all posts for language (cached).
   */
  private async getAllCached(language: Language): Promise<BlogPost[]> {
    const collectionName = this.getCollectionName(language);

    return buildCache.getOrSet(`blog-posts-${language}`, async () => {
      try {
        const entries = await getCollection(collectionName);
        return entries
          .map(entry => this.mapToDomain(entry))
          .sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());
      } catch (error) {
        console.error(`[AstroContentBlogRepository] Failed to load ${collectionName}:`, error);
        return [];
      }
    });
  }

  async findAll(language: Language): Promise<BlogPost[]> {
    return this.getAllCached(language);
  }

  async findBySlug(slug: string, language: Language): Promise<BlogPost | null> {
    const posts = await this.getAllCached(language);
    return posts.find(post => post.slug === slug) || null;
  }

  async findByTag(tag: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    const normalizedTag = tag.toLowerCase().replace(/\s+/g, '-');

    return posts.filter(post =>
      post.tags?.some(t => t.toLowerCase().replace(/\s+/g, '-') === normalizedTag)
    );
  }

  async findByCategory(category: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.filter(post => post.category === category);
  }

  async findRecent(limit: number, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.slice(0, limit);
  }

  async findByDifficulty(difficulty: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.filter(post => post.difficulty === difficulty);
  }

  async findByTags(tags: string[], language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    const normalizedTags = tags.map(t => t.toLowerCase().replace(/\s+/g, '-'));

    return posts.filter(post => {
      const postTags = (post.tags || []).map(t => t.toLowerCase().replace(/\s+/g, '-'));
      return normalizedTags.every(tag => postTags.includes(tag));
    });
  }
}

// Singleton instance for use in Astro pages
export const blogPostRepository = new AstroContentBlogRepository();
```

**Pros:**
- ✅ **Full Abstraction**: Complete decoupling from Astro
- ✅ **Testability**: Easy to mock repository in tests
- ✅ **Flexibility**: Simple to add new data sources (CMS, API, DB)
- ✅ **Clear Contracts**: Interface defines all operations
- ✅ **Future-Proof**: Sets up Phase 3 service layer perfectly
- ✅ **Type Safety**: Domain types separate from infrastructure types
- ✅ **Single Responsibility**: Repository only handles data access

**Cons:**
- ⚠️ **Complexity**: More layers and files to maintain
- ⚠️ **Boilerplate**: Mapping logic between Astro and domain types
- ⚠️ **Learning Curve**: Team needs to understand repository pattern
- ⚠️ **Initial Effort**: 20-24 hours to implement fully
- ⚠️ **Over-engineering Risk**: May be overkill for static site

**Effort Estimation:**
- Interface design: 4 hours
- AstroContentBlogRepository: 8 hours
- MockBlogPostRepository: 4 hours
- Update 6-8 pages: 6 hours
- Testing: 8 hours
- Documentation: 2 hours
- **Total: 32 hours (4 days)**

---

### Option B: Thin Adapter Layer (Pragmatic)

**Overview:**
Create a lightweight adapter module that wraps Astro's `getCollection()` with convenience methods. Minimal abstraction, focuses on DRY principle.

**Architecture:**
```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│  (Pages, Layouts, Components)                           │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│                BlogPostAdapter                           │
│         (Thin wrapper around getCollection)              │
│  ┌──────────────────────────────────────────────┐       │
│  │  export async function getAllPosts(lang)     │       │
│  │  export async function getPostBySlug(...)    │       │
│  │  export async function getPostsByTag(...)    │       │
│  │  export async function getPostsByCategory... │       │
│  └──────────────────────────────────────────────┘       │
└───────────────────┬─────────────────────────────────────┘
                    │ wraps
┌───────────────────▼─────────────────────────────────────┐
│          Astro Content Collections                       │
│              (getCollection)                             │
└─────────────────────────────────────────────────────────┘
```

**Directory Structure:**
```
src/
├── adapters/
│   └── blogPostAdapter.ts          # All blog data access functions
├── pages/
│   └── [lang]/
│       └── blog/
│           ├── index.astro         # Uses adapter functions
│           └── [...slug].astro     # Uses adapter functions
└── tests/
    └── adapters/
        └── blogPostAdapter.test.ts
```

**Code Example:**

```typescript
// src/adapters/blogPostAdapter.ts
import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { buildCache } from '../utils/buildCache';

export type Language = 'en' | 'id';
export type BlogPost = CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>;

/**
 * Get collection name for language.
 */
function getCollectionName(language: Language): 'blog-en' | 'blog-id' {
  return `blog-${language}` as const;
}

/**
 * Get all blog posts for a language (cached).
 * Posts are sorted by publication date (newest first).
 */
export async function getAllPosts(language: Language): Promise<BlogPost[]> {
  const collectionName = getCollectionName(language);

  return buildCache.getOrSet(`blog-${language}`, async () => {
    try {
      const posts = await getCollection(collectionName);
      return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
    } catch (error) {
      console.error(`[BlogPostAdapter] Failed to load ${collectionName}:`, error);
      return [];
    }
  });
}

/**
 * Get a single post by slug.
 */
export async function getPostBySlug(
  slug: string,
  language: Language
): Promise<BlogPost | null> {
  const posts = await getAllPosts(language);
  return posts.find(post => post.id === slug) || null;
}

/**
 * Get posts by tag.
 */
export async function getPostsByTag(
  tag: string,
  language: Language
): Promise<BlogPost[]> {
  const posts = await getAllPosts(language);
  const normalizedTag = tag.toLowerCase().replace(/\s+/g, '-');

  return posts.filter(post =>
    post.data.tags?.some(t => t.toLowerCase().replace(/\s+/g, '-') === normalizedTag)
  );
}

/**
 * Get posts by category.
 */
export async function getPostsByCategory(
  category: string,
  language: Language
): Promise<BlogPost[]> {
  const posts = await getAllPosts(language);
  return posts.filter(post => post.data.category === category);
}

/**
 * Get posts by difficulty.
 */
export async function getPostsByDifficulty(
  difficulty: string,
  language: Language
): Promise<BlogPost[]> {
  const posts = await getAllPosts(language);
  return posts.filter(post => post.data.difficulty === difficulty);
}

/**
 * Get posts by multiple tags (AND logic).
 */
export async function getPostsByTags(
  tags: string[],
  language: Language
): Promise<BlogPost[]> {
  const posts = await getAllPosts(language);
  const normalizedTags = tags.map(t => t.toLowerCase().replace(/\s+/g, '-'));

  return posts.filter(post => {
    const postTags = (post.data.tags || []).map(t => t.toLowerCase().replace(/\s+/g, '-'));
    return normalizedTags.every(tag => postTags.includes(tag));
  });
}

/**
 * Get recent posts.
 */
export async function getRecentPosts(
  limit: number,
  language: Language
): Promise<BlogPost[]> {
  const posts = await getAllPosts(language);
  return posts.slice(0, limit);
}
```

**Usage in Pages:**

```astro
---
// src/pages/[lang]/blog/index.astro
import { getAllPosts, getPostsByCategory } from '../../../adapters/blogPostAdapter';

const { lang } = Astro.params;
const currentLang = lang || 'en';

// Get all posts (cached)
let allPosts = await getAllPosts(currentLang);

// Apply filters
const categoryFilter = Astro.url.searchParams.get('category');
if (categoryFilter && categoryFilter !== 'all') {
  allPosts = await getPostsByCategory(categoryFilter, currentLang);
}
---
```

**Pros:**
- ✅ **Simple**: Minimal abstraction, easy to understand
- ✅ **Quick Implementation**: 12-16 hours vs 32 hours
- ✅ **Low Risk**: Small changes, less can go wrong
- ✅ **DRY**: Eliminates code duplication
- ✅ **Familiar**: Similar to current `getCachedBlogPosts()` pattern
- ✅ **Pragmatic**: Good enough for static site use case
- ✅ **Easy Testing**: Can mock at module level with Vitest

**Cons:**
- ⚠️ **Still Coupled**: Functions still return Astro types (`CollectionEntry`)
- ⚠️ **No Interface**: Harder to swap implementations
- ⚠️ **Function-Based**: Not object-oriented (harder to extend)
- ⚠️ **Testing**: Module mocking less elegant than repository mocking
- ⚠️ **Phase 3 Risk**: May need refactoring for service layer
- ⚠️ **No Clear Boundary**: Not a true architectural layer

**Effort Estimation:**
- Adapter module: 4 hours
- Update 6-8 pages: 4 hours
- Testing: 4 hours
- Documentation: 1 hour
- **Total: 13 hours (1.5 days)**

---

### Option C: Hybrid Approach (Progressive Enhancement)

**Overview:**
Start with thin adapter (Option B), but design it with repository pattern in mind. Use class-based adapter that implements an implicit interface, allowing future refactoring to full repository pattern.

**Architecture:**
```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│              BlogPostAdapter (Class)                     │
│  ┌──────────────────────────────────────────────┐       │
│  │  class BlogPostAdapter {                      │       │
│  │    async findAll(lang): Promise<BlogPost[]>  │       │
│  │    async findBySlug(...): Promise<...>       │       │
│  │    async findByTag(...): Promise<...>        │       │
│  │  }                                            │       │
│  │  // Singleton instance                        │       │
│  │  export const blogPosts = new BlogPostAdapter│       │
│  └──────────────────────────────────────────────┘       │
└───────────────────┬─────────────────────────────────────┘
                    │ wraps
┌───────────────────▼─────────────────────────────────────┐
│          Astro Content Collections                       │
└─────────────────────────────────────────────────────────┘

Phase 3 Evolution:
┌─────────────────────────────────────────────────────────┐
│  Extract interface → BlogPostRepository (interface)      │
│  BlogPostAdapter implements BlogPostRepository           │
│  Easy to add MockBlogPostRepository                      │
└─────────────────────────────────────────────────────────┘
```

**Directory Structure:**
```
src/
├── data/
│   └── blog/
│       ├── BlogPostAdapter.ts           # Class-based adapter
│       └── types.ts                     # Shared types
└── pages/
    └── [lang]/
        └── blog/
            ├── index.astro              # Uses blogPosts singleton
            └── [...slug].astro          # Uses blogPosts singleton
```

**Code Example:**

```typescript
// src/data/blog/types.ts
export type Language = 'en' | 'id';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

// For now, just re-export Astro type (can evolve to domain type later)
import type { CollectionEntry } from 'astro:content';
export type BlogPost = CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>;
```

```typescript
// src/data/blog/BlogPostAdapter.ts
import { getCollection } from 'astro:content';
import { buildCache } from '../../utils/buildCache';
import type { BlogPost, Language } from './types';

/**
 * Adapter for blog post data access.
 *
 * This class wraps Astro content collections and provides a clean API.
 * Method names follow repository pattern (findAll, findBySlug, etc.)
 * to make future refactoring to full repository pattern straightforward.
 *
 * Usage:
 *   import { blogPosts } from '@/data/blog/BlogPostAdapter';
 *   const posts = await blogPosts.findAll('en');
 */
export class BlogPostAdapter {
  /**
   * Get collection name for language.
   */
  private getCollectionName(language: Language): 'blog-en' | 'blog-id' {
    return `blog-${language}` as const;
  }

  /**
   * Get all posts for language (cached).
   */
  private async getAllCached(language: Language): Promise<BlogPost[]> {
    const collectionName = this.getCollectionName(language);

    return buildCache.getOrSet(`blog-${language}`, async () => {
      try {
        const posts = await getCollection(collectionName);
        return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
      } catch (error) {
        console.error(`[BlogPostAdapter] Failed to load ${collectionName}:`, error);
        return [];
      }
    });
  }

  /**
   * Find all blog posts for a language.
   * Posts are sorted by publication date (newest first).
   */
  async findAll(language: Language): Promise<BlogPost[]> {
    return this.getAllCached(language);
  }

  /**
   * Find a single post by slug.
   * Returns null if not found.
   */
  async findBySlug(slug: string, language: Language): Promise<BlogPost | null> {
    const posts = await this.getAllCached(language);
    return posts.find(post => post.id === slug) || null;
  }

  /**
   * Find posts by tag.
   */
  async findByTag(tag: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    const normalizedTag = tag.toLowerCase().replace(/\s+/g, '-');

    return posts.filter(post =>
      post.data.tags?.some(t => t.toLowerCase().replace(/\s+/g, '-') === normalizedTag)
    );
  }

  /**
   * Find posts by category.
   */
  async findByCategory(category: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.filter(post => post.data.category === category);
  }

  /**
   * Find posts by difficulty level.
   */
  async findByDifficulty(difficulty: string, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.filter(post => post.data.difficulty === difficulty);
  }

  /**
   * Find posts matching multiple tags (AND logic).
   */
  async findByTags(tags: string[], language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    const normalizedTags = tags.map(t => t.toLowerCase().replace(/\s+/g, '-'));

    return posts.filter(post => {
      const postTags = (post.data.tags || []).map(t => t.toLowerCase().replace(/\s+/g, '-'));
      return normalizedTags.every(tag => postTags.includes(tag));
    });
  }

  /**
   * Find recent posts.
   */
  async findRecent(limit: number, language: Language): Promise<BlogPost[]> {
    const posts = await this.getAllCached(language);
    return posts.slice(0, limit);
  }
}

/**
 * Singleton instance for use throughout the application.
 */
export const blogPosts = new BlogPostAdapter();
```

**Mock for Testing:**

```typescript
// src/data/blog/MockBlogPostAdapter.ts
import type { BlogPost, Language } from './types';
import { BlogPostAdapter } from './BlogPostAdapter';

/**
 * Mock implementation for testing.
 * Same API as BlogPostAdapter but uses in-memory data.
 */
export class MockBlogPostAdapter extends BlogPostAdapter {
  private mockData: Map<Language, BlogPost[]> = new Map();

  constructor(initialData?: Map<Language, BlogPost[]>) {
    super();
    if (initialData) {
      this.mockData = initialData;
    }
  }

  /**
   * Set mock data for a language.
   */
  setMockData(language: Language, posts: BlogPost[]): void {
    this.mockData.set(language, posts);
  }

  /**
   * Override private method to return mock data.
   */
  private async getAllCached(language: Language): Promise<BlogPost[]> {
    return this.mockData.get(language) || [];
  }

  // All other methods inherited from BlogPostAdapter
  // will automatically use getAllCached() and thus work with mock data
}
```

**Usage in Pages:**

```astro
---
// src/pages/[lang]/blog/index.astro
import { blogPosts } from '../../../data/blog/BlogPostAdapter';

const { lang } = Astro.params;
const currentLang = lang || 'en';

// Get all posts
const allPosts = await blogPosts.findAll(currentLang);

// Or filter by category
const categoryFilter = Astro.url.searchParams.get('category');
const posts = categoryFilter
  ? await blogPosts.findByCategory(categoryFilter, currentLang)
  : allPosts;
---
```

**Pros:**
- ✅ **Best of Both Worlds**: Simple now, evolvable later
- ✅ **Class-Based**: Easier to mock and extend than functions
- ✅ **Repository-Like API**: Uses `findAll()`, `findBySlug()` naming
- ✅ **Singleton Pattern**: Consistent usage across app
- ✅ **Low Risk**: Similar complexity to Option B
- ✅ **Phase 3 Ready**: Easy to extract interface later
- ✅ **Type Safety**: TypeScript class ensures consistency
- ✅ **Testability**: Can override methods in mock subclass

**Cons:**
- ⚠️ **Not True Repository**: Still tightly coupled to Astro types
- ⚠️ **Future Refactoring**: Phase 3 will require some changes
- ⚠️ **Inheritance**: Mock uses inheritance (not ideal, but pragmatic)
- ⚠️ **No Interface Yet**: Benefits of explicit contract delayed

**Effort Estimation:**
- Class-based adapter: 5 hours
- Mock adapter: 3 hours
- Update 6-8 pages: 4 hours
- Testing: 5 hours
- Documentation: 1 hour
- **Total: 18 hours (2.5 days)**

---

### Option D: Service-First Approach (Skip Repository)

**Overview:**
Skip repository layer entirely. Move directly to service layer (Phase 3) with `getCachedBlogPosts()` as the data access method. Services handle all business logic and filtering.

**Architecture:**
```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│                  Service Layer                           │
│  ┌──────────────────────────────────────────────┐       │
│  │  BlogPostService                              │       │
│  │  - getAllPosts(lang, filters)                 │       │
│  │  - getPostBySlug(slug, lang)                  │       │
│  │  - getPostsForPage(lang, pagination)          │       │
│  └──────────────────────────────────────────────┘       │
│  ┌──────────────────────────────────────────────┐       │
│  │  PostFilterService                            │       │
│  │  - filterByCategory(posts, category)          │       │
│  │  - filterByTags(posts, tags)                  │       │
│  │  - sortPosts(posts, order)                    │       │
│  └──────────────────────────────────────────────┘       │
└───────────────────┬─────────────────────────────────────┘
                    │ uses
┌───────────────────▼─────────────────────────────────────┐
│      getCachedBlogPosts() - buildCache.ts                │
└───────────────────┬─────────────────────────────────────┘
                    │ wraps
┌───────────────────▼─────────────────────────────────────┐
│          Astro Content Collections                       │
└─────────────────────────────────────────────────────────┘
```

**Rationale:**
- Repository pattern is mainly useful when you need to swap data sources
- For a static site, Astro content collections are unlikely to change
- Services provide better abstraction for business logic
- Combine Phase 2 and Phase 3 into single refactoring

**Code Example:**

```typescript
// src/services/blog/BlogPostService.ts
import { getCachedBlogPosts } from '../../utils/buildCache';
import type { CollectionEntry } from 'astro:content';

export type Language = 'en' | 'id';
export type BlogPost = CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>;

export interface PostFilters {
  category?: string;
  difficulty?: string;
  tags?: string[];
  search?: string;
}

export interface PostOptions {
  filters?: PostFilters;
  sortBy?: 'latest' | 'oldest' | 'title';
  limit?: number;
  offset?: number;
}

/**
 * Service for blog post operations.
 * Handles data fetching, filtering, and sorting.
 */
export class BlogPostService {
  /**
   * Get all posts with optional filtering and sorting.
   */
  async getAllPosts(
    language: Language,
    options: PostOptions = {}
  ): Promise<BlogPost[]> {
    let posts = await getCachedBlogPosts(language);

    // Apply filters
    if (options.filters) {
      posts = this.applyFilters(posts, options.filters);
    }

    // Apply sorting
    if (options.sortBy) {
      posts = this.sortPosts(posts, options.sortBy);
    }

    // Apply pagination
    if (options.limit) {
      const offset = options.offset || 0;
      posts = posts.slice(offset, offset + options.limit);
    }

    return posts;
  }

  /**
   * Get single post by slug.
   */
  async getPostBySlug(slug: string, language: Language): Promise<BlogPost | null> {
    const posts = await getCachedBlogPosts(language);
    return posts.find(post => post.id === slug) || null;
  }

  /**
   * Apply filters to posts.
   */
  private applyFilters(posts: BlogPost[], filters: PostFilters): BlogPost[] {
    let filtered = [...posts];

    if (filters.category) {
      filtered = filtered.filter(p => p.data.category === filters.category);
    }

    if (filters.difficulty) {
      filtered = filtered.filter(p => p.data.difficulty === filters.difficulty);
    }

    if (filters.tags && filters.tags.length > 0) {
      const normalizedTags = filters.tags.map(t => t.toLowerCase().replace(/\s+/g, '-'));
      filtered = filtered.filter(post => {
        const postTags = (post.data.tags || []).map(t => t.toLowerCase().replace(/\s+/g, '-'));
        return normalizedTags.every(tag => postTags.includes(tag));
      });
    }

    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(p =>
        p.data.title.toLowerCase().includes(searchLower) ||
        p.data.description.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }

  /**
   * Sort posts.
   */
  private sortPosts(posts: BlogPost[], sortBy: string): BlogPost[] {
    const sorted = [...posts];

    switch (sortBy) {
      case 'oldest':
        return sorted.sort((a, b) => a.data.pubDate.valueOf() - b.data.pubDate.valueOf());
      case 'title':
        return sorted.sort((a, b) => a.data.title.localeCompare(b.data.title));
      case 'latest':
      default:
        return sorted.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
    }
  }
}

export const blogPostService = new BlogPostService();
```

**Pros:**
- ✅ **High-Level Abstraction**: Services provide better API for pages
- ✅ **Business Logic Focus**: Filtering, sorting centralized
- ✅ **Testability**: Services easy to test with mock data
- ✅ **Skip Layer**: No need for repository layer
- ✅ **Real Value**: Services actually improve page code
- ✅ **Phase 2+3 Combined**: Faster overall delivery

**Cons:**
- ⚠️ **No Data Source Abstraction**: Still coupled to Astro
- ⚠️ **Future CMS Migration**: Would require refactoring services
- ⚠️ **Larger Scope**: Combining two phases increases risk
- ⚠️ **Testing Complexity**: Services need more comprehensive tests
- ⚠️ **Deviation from Plan**: Not following original roadmap

**Effort Estimation:**
- BlogPostService: 8 hours
- PostFilterService: 6 hours
- Update 6-8 pages: 6 hours
- Testing: 10 hours
- Documentation: 2 hours
- **Total: 32 hours (4 days)** - same as Option A, but delivers more value

---

## Trade-offs Analysis

### Complexity vs Flexibility Matrix

```
High Flexibility
     │
     │  Option A (Full Repository)
     │    • Complete abstraction
     │    • Easy to swap data sources
     │    • Most future-proof
     │
     │  Option C (Hybrid)
     │    • Balanced approach
     │    • Good enough flexibility
     │    • Evolvable
     │
     │  Option D (Service-First)
     │    • High-level abstraction
     │    • Business logic focused
     │    • Less data source flexibility
     │
     │  Option B (Thin Adapter)
     │    • Minimal abstraction
     │    • Still coupled to Astro
     │    • Limited flexibility
     │
Low Flexibility
     └──────────────────────────────────► High Complexity
       Low Complexity

Option B (13h) < Option C (18h) < Option A/D (32h)
```

### Comparison Table

| Criteria | Option A (Full Repo) | Option B (Adapter) | Option C (Hybrid) | Option D (Service) |
|----------|---------------------|-------------------|-------------------|-------------------|
| **Abstraction Level** | ★★★★★ | ★★☆☆☆ | ★★★☆☆ | ★★★★☆ |
| **Testability** | ★★★★★ | ★★★☆☆ | ★★★★☆ | ★★★★★ |
| **Flexibility** | ★★★★★ | ★★☆☆☆ | ★★★☆☆ | ★★★☆☆ |
| **Simplicity** | ★★☆☆☆ | ★★★★★ | ★★★★☆ | ★★★☆☆ |
| **Implementation Time** | 32h | 13h | 18h | 32h |
| **Future-Proof** | ★★★★★ | ★★☆☆☆ | ★★★★☆ | ★★★☆☆ |
| **Phase 3 Setup** | ★★★★★ | ★★★☆☆ | ★★★★☆ | ★★★★★ |
| **Learning Curve** | ★★★☆☆ | ★★★★★ | ★★★★☆ | ★★★★☆ |
| **Risk Level** | MEDIUM | LOW | LOW | MEDIUM |

### Short-term vs Long-term Value

**Short-term Value (Phase 2 completion):**
1. **Option B (Adapter)** - ★★★★★ - Quick wins, eliminates duplication
2. **Option C (Hybrid)** - ★★★★☆ - Good balance
3. **Option A (Full Repo)** - ★★★☆☆ - Overhead for static site
4. **Option D (Service)** - ★★★☆☆ - Larger scope, but immediate business value

**Long-term Value (Phase 3-6 and beyond):**
1. **Option A (Full Repo)** - ★★★★★ - Perfect foundation for DDD
2. **Option D (Service)** - ★★★★★ - Services provide real value
3. **Option C (Hybrid)** - ★★★★☆ - Easy to evolve
4. **Option B (Adapter)** - ★★☆☆☆ - May need refactoring

### Testing Coverage vs Implementation Time

```
High Test Coverage
     │
     │  Option A (32h)
     │    • Repository unit tests
     │    • Mock repository tests
     │    • Integration tests
     │    • 90%+ coverage
     │
     │  Option D (32h)
     │    • Service unit tests
     │    • Filter logic tests
     │    • Integration tests
     │    • 90%+ coverage
     │
     │  Option C (18h)
     │    • Adapter tests
     │    • Mock adapter tests
     │    • 80%+ coverage
     │
     │  Option B (13h)
     │    • Function tests
     │    • Module mock tests
     │    • 70%+ coverage
     │
Low Test Coverage
     └──────────────────────────────────► Long Implementation
       Short Implementation
```

### Coupling to Astro vs Abstraction Overhead

**Coupling to Astro (Higher = More Coupled):**
- Option B: 90% coupled - Returns `CollectionEntry` types
- Option C: 70% coupled - Uses Astro types but hides `getCollection()`
- Option D: 60% coupled - Services abstract, but still use Astro types
- Option A: 20% coupled - Domain types separate from Astro

**Abstraction Overhead (Higher = More Layers):**
- Option B: 10% overhead - Single function module
- Option C: 30% overhead - Class + singleton
- Option A: 80% overhead - Interface + impl + domain types
- Option D: 70% overhead - Services + filters + data access

**Recommendation:** Sweet spot is Option C (30% overhead, 70% coupled) or Option D (70% overhead, 60% coupled) depending on priorities.

---

## Recommended Approach

### Decision: **Option C - Hybrid Approach (Progressive Enhancement)**

**Rationale:**

After analyzing all options, **Option C (Hybrid)** provides the best balance for this project:

1. **Right-Sized for Current Needs**
   - Not over-engineered (like Option A's full DDD)
   - Not too simplistic (like Option B's functions)
   - Provides clear structure without excessive layers

2. **Enables Phase 3 Success**
   - Class-based design easy to extract interface from
   - Repository-like naming (`findAll`, `findBySlug`) sets pattern
   - Mock implementation strategy already established
   - Services can consume adapter cleanly

3. **Risk-Appropriate**
   - 18 hours is achievable in Phase 2 timeline
   - Low risk - similar to existing `buildCache` pattern
   - Familiar singleton pattern (team already uses it)
   - Easy to test with class-based mocking

4. **Pragmatic Evolution Path**
   ```
   Phase 2: BlogPostAdapter (class)
        ↓ (Phase 3)
   Extract: BlogPostRepository (interface)
        ↓
   Implement: AstroContentBlogRepository (adapter becomes impl)
        ↓
   Add: MockBlogPostRepository (for testing)
   ```

5. **Team Familiarity**
   - Similar to `TagService` pattern from Phase 1
   - Uses singleton like `buildCache`
   - TypeScript class is familiar pattern
   - No new architectural concepts to learn

**When NOT to Choose Option C:**

Choose **Option A (Full Repository)** if:
- You know you'll migrate to headless CMS within 6 months
- Team is experienced with DDD patterns
- You have extra 2 weeks in schedule

Choose **Option B (Thin Adapter)** if:
- Time is extremely constrained (need done in 1.5 days)
- Team prefers functional programming
- Static site will never need CMS

Choose **Option D (Service-First)** if:
- You want to combine Phase 2 and 3
- Business logic extraction is more important than data abstraction
- You're willing to refactor for CMS migration later

---

## Detailed Implementation Plan

### Week 3: Foundation & Core Implementation

#### Task 2.1: Design Domain Types (3 hours)

**Objective:** Define lightweight types for blog data.

**Implementation:**

```typescript
// src/data/blog/types.ts

/**
 * Supported languages in the blog.
 */
export type Language = 'en' | 'id';

/**
 * Blog post difficulty levels.
 */
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/**
 * Blog post type.
 *
 * For Phase 2, this is just an alias for CollectionEntry.
 * In Phase 4, this will become a rich domain entity with behavior.
 */
import type { CollectionEntry } from 'astro:content';
export type BlogPost = CollectionEntry<'blog-en'> | CollectionEntry<'blog-id'>;

/**
 * Type guard to check if a value is a valid Language.
 */
export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'id';
}

/**
 * Type guard to check if a value is a valid Difficulty.
 */
export function isDifficulty(value: unknown): value is Difficulty {
  return value === 'beginner' || value === 'intermediate' || value === 'advanced';
}
```

**Deliverable:**
- `src/data/blog/types.ts` with type definitions
- Type guards for validation
- Documentation comments

---

#### Task 2.2: Implement BlogPostAdapter (8 hours)

**Objective:** Create class-based adapter for blog data access.

**File:** `src/data/blog/BlogPostAdapter.ts`

**Implementation:** (See Option C code example above)

**Key Features:**
- Private `getAllCached()` method integrates with `buildCache`
- Public `findAll()`, `findBySlug()`, `findByTag()`, etc.
- Singleton instance exported as `blogPosts`
- Error handling for missing collections
- Tag normalization (lowercase, hyphenated)
- Sorted by date (newest first) by default

**Testing Checkpoints:**
- [ ] `getAllCached()` returns posts sorted by date
- [ ] `findBySlug()` returns correct post or null
- [ ] `findByTag()` handles tag normalization
- [ ] `findByTags()` applies AND logic correctly
- [ ] Cache integration works (no duplicate fetches)
- [ ] Error handling graceful (returns empty array)

**Deliverable:**
- `src/data/blog/BlogPostAdapter.ts` (150-200 lines)
- Singleton instance `blogPosts`
- Full JSDoc documentation

---

#### Task 2.3: Create Mock Adapter for Testing (4 hours)

**Objective:** Build mock implementation for testing.

**File:** `src/data/blog/MockBlogPostAdapter.ts`

**Implementation:**

```typescript
// src/data/blog/MockBlogPostAdapter.ts
import type { BlogPost, Language } from './types';

/**
 * Mock implementation of blog post adapter for testing.
 *
 * Provides in-memory data storage that mimics the real adapter's API.
 * Use this in tests instead of mocking at the module level.
 *
 * Usage:
 *   const mock = new MockBlogPostAdapter();
 *   mock.setMockData('en', [mockPost1, mockPost2]);
 *   const posts = await mock.findAll('en'); // Returns mock data
 */
export class MockBlogPostAdapter {
  private mockData: Map<Language, BlogPost[]> = new Map();

  constructor(initialData?: Partial<Record<Language, BlogPost[]>>) {
    if (initialData) {
      Object.entries(initialData).forEach(([lang, posts]) => {
        this.mockData.set(lang as Language, posts || []);
      });
    }
  }

  /**
   * Set mock data for a language.
   */
  setMockData(language: Language, posts: BlogPost[]): void {
    this.mockData.set(language, posts);
  }

  /**
   * Clear all mock data.
   */
  clearMockData(): void {
    this.mockData.clear();
  }

  /**
   * Get mock data for a language.
   */
  private getMockData(language: Language): BlogPost[] {
    return this.mockData.get(language) || [];
  }

  // Implement same API as BlogPostAdapter

  async findAll(language: Language): Promise<BlogPost[]> {
    return this.getMockData(language);
  }

  async findBySlug(slug: string, language: Language): Promise<BlogPost | null> {
    const posts = this.getMockData(language);
    return posts.find(post => post.id === slug) || null;
  }

  async findByTag(tag: string, language: Language): Promise<BlogPost[]> {
    const posts = this.getMockData(language);
    const normalizedTag = tag.toLowerCase().replace(/\s+/g, '-');

    return posts.filter(post =>
      post.data.tags?.some(t => t.toLowerCase().replace(/\s+/g, '-') === normalizedTag)
    );
  }

  async findByCategory(category: string, language: Language): Promise<BlogPost[]> {
    const posts = this.getMockData(language);
    return posts.filter(post => post.data.category === category);
  }

  async findByDifficulty(difficulty: string, language: Language): Promise<BlogPost[]> {
    const posts = this.getMockData(language);
    return posts.filter(post => post.data.difficulty === difficulty);
  }

  async findByTags(tags: string[], language: Language): Promise<BlogPost[]> {
    const posts = this.getMockData(language);
    const normalizedTags = tags.map(t => t.toLowerCase().replace(/\s+/g, '-'));

    return posts.filter(post => {
      const postTags = (post.data.tags || []).map(t => t.toLowerCase().replace(/\s+/g, '-'));
      return normalizedTags.every(tag => postTags.includes(tag));
    });
  }

  async findRecent(limit: number, language: Language): Promise<BlogPost[]> {
    const posts = this.getMockData(language);
    return posts.slice(0, limit);
  }
}
```

**Test Helper:**

```typescript
// src/data/blog/testHelpers.ts
import type { BlogPost } from './types';

/**
 * Create a mock blog post for testing.
 */
export function createMockBlogPost(overrides?: Partial<BlogPost>): BlogPost {
  const defaultPost: any = {
    id: 'test-post',
    slug: 'test-post',
    body: '# Test Content',
    collection: 'blog-en',
    data: {
      title: 'Test Post',
      description: 'A test post',
      pubDate: new Date('2025-01-01'),
      language: 'en' as const,
      tags: ['test'],
      category: 'Test',
      difficulty: 'beginner' as const,
    },
  };

  return {
    ...defaultPost,
    ...overrides,
    data: {
      ...defaultPost.data,
      ...overrides?.data,
    },
  } as BlogPost;
}

/**
 * Create multiple mock blog posts.
 */
export function createMockBlogPosts(count: number): BlogPost[] {
  return Array.from({ length: count }, (_, i) =>
    createMockBlogPost({
      id: `post-${i + 1}`,
      data: {
        title: `Post ${i + 1}`,
        description: `Description ${i + 1}`,
        pubDate: new Date(2025, 0, i + 1),
        language: 'en',
      },
    })
  );
}
```

**Deliverable:**
- `src/data/blog/MockBlogPostAdapter.ts` (100-150 lines)
- `src/data/blog/testHelpers.ts` (50-80 lines)
- Factory functions for test data

---

### Week 4: Migration & Integration

#### Task 2.4: Update Blog Index Page (2 hours)

**File:** `src/pages/[lang]/blog/index.astro`

**Before:**
```astro
---
import { getCachedBlogPosts } from '../../../utils/buildCache';

let allPosts = [];
try {
  allPosts = (await getCachedBlogPosts(currentLang as 'en' | 'id')).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
} catch (error) {
  console.error(`Error loading collection blog-${currentLang}:`, error);
}

// Apply category filter
if (categoryFilter && categoryFilter !== 'all') {
  posts = posts.filter(p => p.data.category === categoryFilter);
}

// Apply difficulty filter
if (difficultyFilter && difficultyFilter !== 'all') {
  posts = posts.filter(p => p.data.difficulty === difficultyFilter);
}

// Apply tags filter
if (selectedTags.length > 0) {
  posts = posts.filter(p => {
    const postTags = (p.data.tags || []).map((t: string) => t.toLowerCase().replace(/\s+/g, '-'));
    return selectedTags.every(selectedTag => postTags.includes(selectedTag));
  });
}
---
```

**After:**
```astro
---
import { blogPosts } from '../../../data/blog/BlogPostAdapter';

// Get all posts (cached via adapter)
const allPosts = await blogPosts.findAll(currentLang);

// Apply filters (simplified - filtering logic in adapter)
let posts = allPosts;

if (categoryFilter && categoryFilter !== 'all') {
  posts = await blogPosts.findByCategory(categoryFilter, currentLang);
}

if (difficultyFilter && difficultyFilter !== 'all') {
  posts = await blogPosts.findByDifficulty(difficultyFilter, currentLang);
}

if (selectedTags.length > 0) {
  posts = await blogPosts.findByTags(selectedTags, currentLang);
}

// Note: Multiple filters require combination (handle in Phase 3 service layer)
// For now, filters are applied sequentially (last one wins)
---
```

**Testing:**
- [ ] Page renders with posts
- [ ] Category filter works
- [ ] Difficulty filter works
- [ ] Tags filter works
- [ ] No console errors
- [ ] Build succeeds

---

#### Task 2.5: Update Blog Post Page (2 hours)

**File:** `src/pages/[lang]/blog/[...slug].astro`

**Before:**
```astro
---
import { getCachedBlogPosts } from '../../../utils/buildCache';

let allPosts = [];
try {
  allPosts = await getCachedBlogPosts(lang as 'en' | 'id');
} catch (error) {
  console.warn(`Collection blog-${lang} is empty or doesn't exist yet`);
}
---
```

**After:**
```astro
---
import { blogPosts } from '../../../data/blog/BlogPostAdapter';

// Get all posts for explorer tree
const allPosts = await blogPosts.findAll(lang);
---
```

**Testing:**
- [ ] Individual post pages render
- [ ] Explorer tree shows all posts
- [ ] Related posts work
- [ ] No console errors

---

#### Task 2.6: Update BlogPost Layout (2 hours)

**File:** `src/layouts/BlogPost.astro`

**Before:**
```astro
---
import { getCachedBlogPosts } from '../utils/buildCache';

let allTags = [];
try {
  const allPosts = await getCachedBlogPosts(currentLang as 'en' | 'id');
  allTags = TagService.calculateTagCounts(allPosts, {
    sortBy: 'count-desc',
  });
} catch (error) {
  console.error(`Error loading tags for ${currentLang}:`, error);
}
---
```

**After:**
```astro
---
import { blogPosts } from '../data/blog/BlogPostAdapter';

// Get all posts for tag calculation
const allPosts = await blogPosts.findAll(currentLang);
const allTags = TagService.calculateTagCounts(allPosts, {
  sortBy: 'count-desc',
});
---
```

**Testing:**
- [ ] Layout renders correctly
- [ ] Tag sidebar shows counts
- [ ] Related posts work
- [ ] No console errors

---

#### Task 2.7: Update Tag and Category Pages (3 hours)

**Files:**
- `src/pages/[lang]/tags/[tag].astro`
- `src/pages/[lang]/tags/index.astro`
- `src/pages/[lang]/categories/[category].astro`

**Example - Tag Page:**

**Before:**
```astro
---
import { getCachedBlogPosts } from '../../../utils/buildCache';

try {
  const allPosts = await getCachedBlogPosts(currentLang as 'en' | 'id');
  posts = allPosts
    .filter((post) =>
      post.data.tags?.some(
        (tag) => tag.toLowerCase().replace(/\s+/g, '-') === tagSlug
      )
    )
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
} catch (error) {
  console.error(`Error loading posts for tag ${tagSlug}:`, error);
}
---
```

**After:**
```astro
---
import { blogPosts } from '../../../data/blog/BlogPostAdapter';

// Get posts by tag (adapter handles normalization and sorting)
const posts = await blogPosts.findByTag(tagSlug, currentLang);
---
```

**Testing:**
- [ ] Tag pages render
- [ ] Category pages render
- [ ] Tags index page renders
- [ ] Filtering works correctly
- [ ] No console errors

---

#### Task 2.8: Update RelatedPosts Component (2 hours)

**File:** `src/components/RelatedPosts.astro`

**Before:**
```astro
---
import { getCollection } from 'astro:content';
import { getCollectionName } from '../utils/i18n';

const collectionName = getCollectionName(language);
let allPosts = [];
try {
  allPosts = await getCollection(collectionName);
} catch (error) {
  console.error(`Error loading collection ${collectionName}:`, error);
}
---
```

**After:**
```astro
---
import { blogPosts } from '../data/blog/BlogPostAdapter';

// Get all posts (cached)
const allPosts = await blogPosts.findAll(language);
---
```

**Note:** Related posts scoring logic will be extracted to `RelatedPostsService` in Phase 3.

**Testing:**
- [ ] Related posts show correctly
- [ ] Scoring algorithm unchanged
- [ ] No console errors

---

### Week 5: Testing & Documentation

#### Task 2.9: Write Adapter Unit Tests (8 hours)

**File:** `src/data/blog/BlogPostAdapter.test.ts`

**Test Coverage:**

```typescript
// src/data/blog/BlogPostAdapter.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { MockBlogPostAdapter } from './MockBlogPostAdapter';
import { createMockBlogPost, createMockBlogPosts } from './testHelpers';

describe('BlogPostAdapter', () => {
  let adapter: MockBlogPostAdapter;

  beforeEach(() => {
    adapter = new MockBlogPostAdapter();
  });

  describe('findAll', () => {
    it('should return all posts for a language', async () => {
      const mockPosts = createMockBlogPosts(5);
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findAll('en');

      expect(posts).toHaveLength(5);
      expect(posts).toEqual(mockPosts);
    });

    it('should return empty array for language with no posts', async () => {
      const posts = await adapter.findAll('en');

      expect(posts).toHaveLength(0);
      expect(posts).toEqual([]);
    });

    it('should return posts sorted by date (newest first)', async () => {
      const mockPosts = [
        createMockBlogPost({
          id: 'old',
          data: { pubDate: new Date('2024-01-01'), title: 'Old' }
        }),
        createMockBlogPost({
          id: 'new',
          data: { pubDate: new Date('2025-01-01'), title: 'New' }
        }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findAll('en');

      expect(posts[0].id).toBe('new');
      expect(posts[1].id).toBe('old');
    });
  });

  describe('findBySlug', () => {
    it('should find post by slug', async () => {
      const mockPosts = createMockBlogPosts(3);
      adapter.setMockData('en', mockPosts);

      const post = await adapter.findBySlug('post-2', 'en');

      expect(post).not.toBeNull();
      expect(post?.id).toBe('post-2');
    });

    it('should return null if post not found', async () => {
      const mockPosts = createMockBlogPosts(3);
      adapter.setMockData('en', mockPosts);

      const post = await adapter.findBySlug('non-existent', 'en');

      expect(post).toBeNull();
    });
  });

  describe('findByTag', () => {
    it('should find posts by tag', async () => {
      const mockPosts = [
        createMockBlogPost({
          id: 'post1',
          data: { tags: ['typescript', 'testing'] }
        }),
        createMockBlogPost({
          id: 'post2',
          data: { tags: ['javascript'] }
        }),
        createMockBlogPost({
          id: 'post3',
          data: { tags: ['typescript'] }
        }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByTag('typescript', 'en');

      expect(posts).toHaveLength(2);
      expect(posts.map(p => p.id)).toEqual(['post1', 'post3']);
    });

    it('should normalize tag for matching', async () => {
      const mockPosts = [
        createMockBlogPost({
          data: { tags: ['TypeScript Testing'] }
        }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByTag('typescript-testing', 'en');

      expect(posts).toHaveLength(1);
    });

    it('should return empty array if no posts match tag', async () => {
      const mockPosts = createMockBlogPosts(3);
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByTag('nonexistent', 'en');

      expect(posts).toHaveLength(0);
    });
  });

  describe('findByCategory', () => {
    it('should find posts by category', async () => {
      const mockPosts = [
        createMockBlogPost({ id: 'post1', data: { category: 'Tutorial' } }),
        createMockBlogPost({ id: 'post2', data: { category: 'Guide' } }),
        createMockBlogPost({ id: 'post3', data: { category: 'Tutorial' } }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByCategory('Tutorial', 'en');

      expect(posts).toHaveLength(2);
      expect(posts.map(p => p.id)).toEqual(['post1', 'post3']);
    });

    it('should be case-sensitive', async () => {
      const mockPosts = [
        createMockBlogPost({ data: { category: 'Tutorial' } }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByCategory('tutorial', 'en');

      expect(posts).toHaveLength(0);
    });
  });

  describe('findByDifficulty', () => {
    it('should find posts by difficulty', async () => {
      const mockPosts = [
        createMockBlogPost({ id: 'post1', data: { difficulty: 'beginner' } }),
        createMockBlogPost({ id: 'post2', data: { difficulty: 'advanced' } }),
        createMockBlogPost({ id: 'post3', data: { difficulty: 'beginner' } }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByDifficulty('beginner', 'en');

      expect(posts).toHaveLength(2);
    });
  });

  describe('findByTags (multiple tags)', () => {
    it('should find posts with all specified tags (AND logic)', async () => {
      const mockPosts = [
        createMockBlogPost({
          id: 'post1',
          data: { tags: ['typescript', 'testing', 'vitest'] }
        }),
        createMockBlogPost({
          id: 'post2',
          data: { tags: ['typescript', 'testing'] }
        }),
        createMockBlogPost({
          id: 'post3',
          data: { tags: ['typescript'] }
        }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByTags(['typescript', 'testing'], 'en');

      expect(posts).toHaveLength(2);
      expect(posts.map(p => p.id)).toEqual(['post1', 'post2']);
    });

    it('should return empty array if no posts have all tags', async () => {
      const mockPosts = [
        createMockBlogPost({ data: { tags: ['typescript'] } }),
      ];
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findByTags(['typescript', 'nonexistent'], 'en');

      expect(posts).toHaveLength(0);
    });
  });

  describe('findRecent', () => {
    it('should return limited number of recent posts', async () => {
      const mockPosts = createMockBlogPosts(10);
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findRecent(3, 'en');

      expect(posts).toHaveLength(3);
    });

    it('should return all posts if limit exceeds total', async () => {
      const mockPosts = createMockBlogPosts(5);
      adapter.setMockData('en', mockPosts);

      const posts = await adapter.findRecent(10, 'en');

      expect(posts).toHaveLength(5);
    });
  });
});
```

**Test Metrics:**
- [ ] 90%+ code coverage for adapter
- [ ] All public methods tested
- [ ] Edge cases covered (empty, not found, etc.)
- [ ] Tag normalization tested
- [ ] No flaky tests
- [ ] All tests pass in <500ms

---

#### Task 2.10: Integration Testing (4 hours)

**File:** `tests/integration/blog-adapter.integration.test.ts`

**Test Scenarios:**

```typescript
// tests/integration/blog-adapter.integration.test.ts
import { describe, it, expect } from 'vitest';
import { blogPosts } from '../../src/data/blog/BlogPostAdapter';

/**
 * Integration tests for BlogPostAdapter with real Astro collections.
 *
 * These tests verify that the adapter correctly integrates with
 * Astro's getCollection() and buildCache.
 *
 * Note: These require actual content in src/content/blog-en and blog-id
 */
describe('BlogPostAdapter Integration', () => {
  it('should load real English blog posts', async () => {
    const posts = await blogPosts.findAll('en');

    // Should have at least some posts (adjust based on your content)
    expect(posts.length).toBeGreaterThan(0);

    // Posts should have required fields
    posts.forEach(post => {
      expect(post.id).toBeDefined();
      expect(post.data.title).toBeDefined();
      expect(post.data.description).toBeDefined();
      expect(post.data.language).toBe('en');
    });
  });

  it('should cache posts correctly', async () => {
    // First call
    const start1 = Date.now();
    const posts1 = await blogPosts.findAll('en');
    const duration1 = Date.now() - start1;

    // Second call (should be cached)
    const start2 = Date.now();
    const posts2 = await blogPosts.findAll('en');
    const duration2 = Date.now() - start2;

    // Results should be identical
    expect(posts1).toEqual(posts2);

    // Second call should be faster (cached)
    expect(duration2).toBeLessThan(duration1);
  });

  it('should filter by real tags', async () => {
    // Get first post's first tag
    const allPosts = await blogPosts.findAll('en');
    if (allPosts.length === 0) return; // Skip if no posts

    const firstPostTags = allPosts[0].data.tags || [];
    if (firstPostTags.length === 0) return; // Skip if no tags

    const tag = firstPostTags[0];
    const filteredPosts = await blogPosts.findByTag(tag, 'en');

    // Should include first post
    expect(filteredPosts.length).toBeGreaterThan(0);
    expect(filteredPosts.some(p => p.id === allPosts[0].id)).toBe(true);
  });
});
```

**E2E Testing:**

```typescript
// tests/e2e/blog-pages.spec.ts (Playwright)
import { test, expect } from '@playwright/test';

test.describe('Blog Pages with Adapter', () => {
  test('blog index page loads', async ({ page }) => {
    await page.goto('/en/blog');

    // Should show posts
    const posts = page.locator('.post-card');
    await expect(posts.first()).toBeVisible();

    // Should have no console errors
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
  });

  test('individual blog post loads', async ({ page }) => {
    // Go to blog index
    await page.goto('/en/blog');

    // Click first post
    await page.locator('.post-card').first().click();

    // Should load post page
    await expect(page.locator('article')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
  });

  test('tag filtering works', async ({ page }) => {
    await page.goto('/en/blog');

    // Click a tag
    await page.locator('.tag').first().click();

    // Should navigate to tag page
    await expect(page).toHaveURL(/\/tags\//);

    // Should show filtered posts
    const posts = page.locator('.post-card');
    await expect(posts.first()).toBeVisible();
  });
});
```

**Deliverable:**
- 30+ unit tests for adapter
- 5+ integration tests with real data
- 3+ E2E tests for user flows
- All tests passing
- 90%+ coverage for adapter code

---

#### Task 2.11: Documentation (2 hours)

**File:** `docs/architecture/blog-repository-pattern.md`

**Content:**

```markdown
# Blog Repository Pattern

**Phase**: Phase 2
**Status**: Implemented
**Date**: November 2025

## Overview

The Blog Repository Pattern provides a clean abstraction for accessing blog post data. It decouples the presentation layer from Astro's content collections, enabling testability and future flexibility.

## Architecture

### BlogPostAdapter (Class)

The `BlogPostAdapter` is a class-based adapter that wraps Astro's `getCollection()` with a repository-like API.

**Location**: `src/data/blog/BlogPostAdapter.ts`

**Singleton Instance**: `blogPosts`

### API Methods

- `findAll(language)` - Get all posts for a language
- `findBySlug(slug, language)` - Get single post by slug
- `findByTag(tag, language)` - Filter posts by tag
- `findByCategory(category, language)` - Filter posts by category
- `findByDifficulty(difficulty, language)` - Filter posts by difficulty
- `findByTags(tags, language)` - Filter by multiple tags (AND logic)
- `findRecent(limit, language)` - Get N most recent posts

### Caching Integration

The adapter integrates with Phase 1's `buildCache` for performance:

```typescript
private async getAllCached(language: Language): Promise<BlogPost[]> {
  return buildCache.getOrSet(`blog-${language}`, async () => {
    const posts = await getCollection(collectionName);
    return posts.sort((a, b) => b.data.pubDate - a.data.pubDate);
  });
}
```

All `find*()` methods use `getAllCached()` internally, ensuring single fetch per language per build.

## Usage

### In Astro Pages

```astro
---
import { blogPosts } from '@/data/blog/BlogPostAdapter';

const { lang } = Astro.params;

// Get all posts
const allPosts = await blogPosts.findAll(lang);

// Get posts by category
const tutorials = await blogPosts.findByCategory('Tutorial', lang);

// Get single post
const post = await blogPosts.findBySlug('my-post', lang);
---
```

### In Services (Phase 3)

```typescript
import { blogPosts } from '@/data/blog/BlogPostAdapter';

export class BlogPostService {
  async getFilteredPosts(lang: Language, filters: Filters) {
    const allPosts = await blogPosts.findAll(lang);
    // Apply complex filtering logic
    return filteredPosts;
  }
}
```

## Testing

### Unit Tests

Use `MockBlogPostAdapter` for testing:

```typescript
import { MockBlogPostAdapter } from '@/data/blog/MockBlogPostAdapter';
import { createMockBlogPost } from '@/data/blog/testHelpers';

const adapter = new MockBlogPostAdapter();
adapter.setMockData('en', [
  createMockBlogPost({ id: 'post1', data: { title: 'Test' } }),
]);

const posts = await adapter.findAll('en');
expect(posts).toHaveLength(1);
```

### Integration Tests

Test with real Astro collections:

```typescript
import { blogPosts } from '@/data/blog/BlogPostAdapter';

const posts = await blogPosts.findAll('en');
expect(posts.length).toBeGreaterThan(0);
```

## Evolution Path

The adapter is designed to evolve into a full repository pattern in Phase 3:

**Phase 2 (Current)**:
```
blogPosts (singleton) → BlogPostAdapter (class) → getCollection()
```

**Phase 3 (Future)**:
```
blogPosts (singleton) → BlogPostRepository (interface)
                              ↑ implements
                        AstroContentBlogRepository (class)
                              ↓ uses
                        getCollection()
```

This evolution requires:
1. Extract `BlogPostRepository` interface
2. Rename `BlogPostAdapter` to `AstroContentBlogRepository`
3. Implement `MockBlogPostRepository` for testing
4. Update imports (singleton name stays `blogPosts`)

## Benefits

1. **Testability**: Mock adapter enables unit testing
2. **Centralized Logic**: Filtering, sorting in one place
3. **Performance**: Integrated with buildCache
4. **Consistency**: Same API across all pages
5. **Evolvable**: Easy to refactor to full repository pattern

## Migration Guide

### From getCachedBlogPosts()

**Before**:
```astro
---
import { getCachedBlogPosts } from '@/utils/buildCache';

const posts = await getCachedBlogPosts(lang);
const filtered = posts.filter(p => p.data.category === 'Tutorial');
---
```

**After**:
```astro
---
import { blogPosts } from '@/data/blog/BlogPostAdapter';

const filtered = await blogPosts.findByCategory('Tutorial', lang);
---
```

### From Direct getCollection()

**Before**:
```astro
---
import { getCollection } from 'astro:content';

const posts = await getCollection('blog-en');
---
```

**After**:
```astro
---
import { blogPosts } from '@/data/blog/BlogPostAdapter';

const posts = await blogPosts.findAll('en');
---
```

## Performance

- **Cache Hit**: ~1ms (in-memory cache)
- **Cache Miss**: ~50-100ms (Astro collection fetch)
- **Build Time Impact**: None (caching maintains Phase 1 gains)

## Limitations

- **Filter Combination**: Cannot combine multiple filters in single call (e.g., category AND difficulty)
  - **Workaround**: Call filter methods sequentially or use service layer (Phase 3)
- **Sorting**: Only date-based sorting (newest first)
  - **Workaround**: Add custom sort after fetching or use service layer
- **Pagination**: Not built-in
  - **Workaround**: Use `findRecent()` or slice results

These limitations will be addressed in Phase 3 service layer.

## Related Documentation

- [Phase 1: Build Caching](./phase-1-quick-wins.md)
- [Phase 3: Service Layer](./phase-3-service-layer.md) (pending)
- [Testing Guide](../testing/unit-testing-guide.md)
```

**Deliverable:**
- Comprehensive documentation (1500+ words)
- Usage examples for all methods
- Migration guide from old pattern
- Evolution path explained
- Limitations documented

---

## Testing Strategy

### Test Pyramid

```
        /\
       /E2E\          3-5 tests (Playwright)
      /------\        - Full user flows
     /        \       - Real browser
    / Integration \   5-10 tests (Vitest)
   /--------------\  - Real Astro collections
  /                \ - Cache integration
 /   Unit Tests     \ 30-40 tests (Vitest)
/--------------------\ - Mock data
                       - Fast feedback
                       - Edge cases
```

### Test Categories

**1. Unit Tests (30-40 tests)**

**Coverage:**
- All adapter methods (`findAll`, `findBySlug`, etc.)
- Tag normalization logic
- Empty result handling
- Null/undefined handling
- Edge cases (empty arrays, missing fields)

**Tools:**
- Vitest
- MockBlogPostAdapter
- Test helpers (createMockBlogPost)

**Execution Time:** <500ms total

---

**2. Integration Tests (5-10 tests)**

**Coverage:**
- Real Astro collection loading
- Cache integration with buildCache
- Tag filtering with real data
- Category filtering with real data
- Performance validation (caching works)

**Tools:**
- Vitest
- Real content from `src/content/blog-en` and `blog-id`
- Real buildCache instance

**Execution Time:** <2s total

---

**3. E2E Tests (3-5 tests)**

**Coverage:**
- Blog index page loads
- Individual post pages load
- Tag filtering navigation
- Category filtering navigation
- No console errors in production

**Tools:**
- Playwright
- Real Astro build
- Browser automation

**Execution Time:** <30s total

---

### CI/CD Integration

```yaml
# .github/workflows/test.yml (excerpt)

name: Test Phase 2

on: [push, pull_request]

jobs:
  unit-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test -- --coverage
      - name: Upload coverage
        uses: codecov/codecov-action@v3

  integration-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run test:integration

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      - run: npx playwright install
      - run: npm run test:e2e
```

---

## Success Metrics

### Quantitative Metrics

**Code Metrics:**
- [ ] Zero direct `getCollection()` calls in pages/layouts (target: 0, current: 6+)
- [ ] Adapter test coverage >90% (target: 90%+)
- [ ] Build time unchanged or improved (target: ≤baseline)
- [ ] Lines of duplicated code eliminated (target: 50+ lines)

**Test Metrics:**
- [ ] Unit tests: 30+ (target: 30-40)
- [ ] Integration tests: 5+ (target: 5-10)
- [ ] E2E tests: 3+ (target: 3-5)
- [ ] All tests passing (target: 100%)
- [ ] Test execution time <3s (unit + integration)

**Quality Metrics:**
- [ ] No TypeScript errors (target: 0)
- [ ] No ESLint warnings in new code (target: 0)
- [ ] JSDoc coverage 100% for public API (target: 100%)
- [ ] No `any` types used (target: 0)

---

### Qualitative Metrics

**Developer Experience:**
- [ ] Easier to test pages (can mock adapter)
- [ ] Clearer data access API (repository-like methods)
- [ ] Less boilerplate in pages (no manual filtering)
- [ ] Better error messages (centralized error handling)

**Code Quality:**
- [ ] Single Responsibility: Adapter only handles data access
- [ ] DRY: No duplicated filtering logic
- [ ] Type Safety: Strong TypeScript types throughout
- [ ] Documentation: All public methods documented

**Architecture:**
- [ ] Clear separation of concerns
- [ ] Testable at each layer
- [ ] Evolvable to full repository pattern
- [ ] Backward compatible (no breaking changes)

---

### Success Criteria Checklist

**Must Have (Required for Phase 2 completion):**
- [ ] `BlogPostAdapter` class implemented with all methods
- [ ] `MockBlogPostAdapter` for testing
- [ ] All 6-8 pages updated to use adapter
- [ ] Zero direct `getCollection()` calls in updated files
- [ ] 30+ unit tests, all passing
- [ ] Build succeeds without errors
- [ ] All existing functionality preserved

**Should Have (High priority):**
- [ ] Integration tests with real data
- [ ] E2E tests for critical flows
- [ ] Documentation complete
- [ ] 90%+ test coverage
- [ ] No performance regression

**Could Have (Nice to have):**
- [ ] Additional adapter methods (e.g., `findByAuthor`)
- [ ] Advanced filtering (combine multiple filters)
- [ ] Pagination support
- [ ] Performance benchmarks

---

## Risk Mitigation

### Identified Risks

**Risk 1: Build Time Regression**

**Impact:** HIGH
**Probability:** LOW
**Mitigation:**
- Adapter uses existing `buildCache` (proven in Phase 1)
- All `find*()` methods call `getAllCached()` internally
- No additional fetch calls added
- **Validation:** Run build benchmarks before/after
- **Rollback Plan:** Revert to `getCachedBlogPosts()` if regression >10%

---

**Risk 2: Breaking Changes in Pages**

**Impact:** HIGH
**Probability:** MEDIUM
**Mitigation:**
- Update pages one at a time (incremental approach)
- Test each page after update
- Keep `getCachedBlogPosts()` available during transition
- **Validation:** All E2E tests pass
- **Rollback Plan:** Each page update is separate commit, easy to revert

---

**Risk 3: Test Coverage Gaps**

**Impact:** MEDIUM
**Probability:** MEDIUM
**Mitigation:**
- Write tests before implementation (TDD approach)
- Use code coverage tool (Vitest coverage)
- Require 90%+ coverage for adapter
- **Validation:** `npm run test:coverage` shows 90%+
- **Rollback Plan:** N/A (tests are additive)

---

**Risk 4: TypeScript Type Issues**

**Impact:** MEDIUM
**Probability:** LOW
**Mitigation:**
- Use existing Astro types (`CollectionEntry`)
- Define explicit types in `types.ts`
- Enable strict TypeScript mode
- **Validation:** `npm run typecheck` passes
- **Rollback Plan:** Loosen types temporarily if blocking

---

**Risk 5: Team Adoption Resistance**

**Impact:** MEDIUM
**Probability:** LOW
**Mitigation:**
- Provide clear documentation
- Add usage examples
- Similar to existing patterns (buildCache, TagService)
- Pair programming for first usage
- **Validation:** Positive feedback from team members
- **Rollback Plan:** N/A (documentation issue, not technical)

---

**Risk 6: Scope Creep**

**Impact:** HIGH
**Probability:** MEDIUM
**Mitigation:**
- Strict scope: Only data access abstraction
- Defer filtering logic to Phase 3 services
- No domain entities yet (Phase 4)
- Use timeboxing (18 hours max)
- **Validation:** Complete Phase 2 in 2.5 days
- **Rollback Plan:** Cut "could have" features if over time

---

### Contingency Plans

**Scenario 1: Can't Complete in 18 Hours**

**Action:**
- Prioritize core adapter methods only
- Skip advanced filtering (e.g., `findByTags`)
- Reduce test coverage target to 80%
- Defer documentation to after Phase 2
- **Result:** Minimal viable adapter delivered

---

**Scenario 2: E2E Tests Fail After Migration**

**Action:**
- Roll back last page update
- Debug with browser DevTools
- Check for missing data fields
- Verify cache invalidation working
- **Result:** Fix issue before continuing migration

---

**Scenario 3: Performance Regression Detected**

**Action:**
- Profile build with Astro's built-in profiler
- Check if cache is being bypassed
- Verify `getAllCached()` is called, not `getCollection()`
- Add logging to track cache hits/misses
- **Result:** Identify and fix caching issue

---

**Scenario 4: TypeScript Compilation Errors**

**Action:**
- Check Astro version compatibility
- Verify `CollectionEntry` type imports
- Use `any` temporarily as escape hatch
- File issue for proper type definitions
- **Result:** Build succeeds, types improved later

---

## Appendix: Alternative Decisions

### Why Not Full Repository Pattern (Option A)?

**Reasoning:**
- **Over-engineering**: Static site doesn't need data source swapping
- **Time**: 32 hours vs 18 hours (almost 2x)
- **Complexity**: Extra layers may confuse team
- **Phase 3**: Can evolve to full repository if needed

**When to Reconsider:**
- Migrating to headless CMS within 6 months
- Multiple data sources required (API + Astro)
- Team experienced with DDD patterns

---

### Why Not Function-Based Adapter (Option B)?

**Reasoning:**
- **Testability**: Class-based easier to mock than module
- **Evolution**: Harder to extract interface from functions
- **Consistency**: TagService already uses class pattern
- **Singleton**: Class supports singleton pattern naturally

**When to Reconsider:**
- Team strongly prefers functional programming
- Time extremely constrained (need 1.5 days)
- No plans for Phase 3 evolution

---

### Why Not Service-First (Option D)?

**Reasoning:**
- **Scope**: Combining Phase 2 and 3 increases risk
- **Testing**: Services need more complex tests
- **Foundation**: Repository layer provides cleaner base
- **Timeline**: Same effort as Option A without clear advantage

**When to Reconsider:**
- Business logic extraction is urgent priority
- Repository pattern not needed long-term
- Team wants faster feature delivery

---

## Conclusion

Phase 2 introduces the **BlogPostAdapter** using the **Hybrid Approach (Option C)**, striking the optimal balance between simplicity and evolvability. This pattern:

- ✅ Decouples pages from Astro content collections
- ✅ Enables comprehensive testing with `MockBlogPostAdapter`
- ✅ Maintains Phase 1 performance gains through caching
- ✅ Provides clean evolution path to full repository pattern
- ✅ Delivers in 18 hours (2.5 days) with 90%+ test coverage

**Success Factors:**
1. Incremental migration (page by page)
2. Comprehensive testing at each layer
3. Clear documentation and examples
4. Backward compatible approach
5. Team-familiar patterns (class, singleton)

**Phase 3 Readiness:**
- Repository-like API established
- Filtering logic ready to extract to services
- Mock infrastructure for testing services
- Type definitions support domain models

**Next Steps After Phase 2:**
1. Extract interface → `BlogPostRepository`
2. Create `BlogPostService` for filtering
3. Create `RelatedPostsService` for recommendations
4. Update pages to use services instead of adapter directly

This plan provides a solid foundation for the service layer while maintaining pragmatic scope and risk management.

---

**Document Version:** 1.0
**Last Updated:** November 4, 2025
**Author:** Architecture Team
**Status:** Ready for Implementation
