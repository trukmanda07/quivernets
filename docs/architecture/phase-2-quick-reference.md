# Phase 2: Blog Repository Abstraction - Quick Reference

**Full Plan:** [phase-2-detailed-plan.md](./phase-2-detailed-plan.md)

---

## TL;DR - Executive Summary

**Goal:** Decouple blog pages from Astro content collections using repository-like adapter pattern.

**Chosen Approach:** Option C - Hybrid Approach (Progressive Enhancement)

**Effort:** 18 hours (2.5 days)

**Risk:** LOW

**Key Deliverable:** `BlogPostAdapter` class with singleton instance `blogPosts`

---

## Quick Decision Matrix

| If you want... | Choose... |
|---------------|-----------|
| **Fastest delivery** (1.5 days) | Option B - Thin Adapter |
| **Best balance** (2.5 days) | ✅ **Option C - Hybrid** (RECOMMENDED) |
| **Maximum flexibility** (4 days) | Option A - Full Repository |
| **Combine Phase 2+3** (4 days) | Option D - Service-First |

---

## What You're Building

### Core Component

```typescript
// src/data/blog/BlogPostAdapter.ts
export class BlogPostAdapter {
  async findAll(language: Language): Promise<BlogPost[]>
  async findBySlug(slug: string, language: Language): Promise<BlogPost | null>
  async findByTag(tag: string, language: Language): Promise<BlogPost[]>
  async findByCategory(category: string, language: Language): Promise<BlogPost[]>
  async findByDifficulty(difficulty: string, language: Language): Promise<BlogPost[]>
  async findByTags(tags: string[], language: Language): Promise<BlogPost[]>
  async findRecent(limit: number, language: Language): Promise<BlogPost[]>
}

export const blogPosts = new BlogPostAdapter();
```

### Usage Example

**Before:**
```astro
import { getCachedBlogPosts } from '../../../utils/buildCache';
const posts = await getCachedBlogPosts(lang);
const filtered = posts.filter(p => p.data.category === 'Tutorial');
```

**After:**
```astro
import { blogPosts } from '../../../data/blog/BlogPostAdapter';
const filtered = await blogPosts.findByCategory('Tutorial', lang);
```

---

## Implementation Checklist

### Week 3: Foundation (15 hours)
- [ ] Task 2.1: Define types in `src/data/blog/types.ts` (3h)
- [ ] Task 2.2: Implement `BlogPostAdapter` class (8h)
- [ ] Task 2.3: Create `MockBlogPostAdapter` for testing (4h)

### Week 4: Migration (11 hours)
- [ ] Task 2.4: Update `blog/index.astro` (2h)
- [ ] Task 2.5: Update `blog/[...slug].astro` (2h)
- [ ] Task 2.6: Update `BlogPost.astro` layout (2h)
- [ ] Task 2.7: Update tag and category pages (3h)
- [ ] Task 2.8: Update `RelatedPosts.astro` (2h)

### Week 5: Testing & Docs (12 hours)
- [ ] Task 2.9: Write unit tests (30+ tests) (8h)
- [ ] Task 2.10: Write integration tests (5+ tests) (4h)
- [ ] Task 2.11: Write documentation (2h)

**Total:** 38 hours (adjust to 18h by prioritizing)

---

## Key Architecture Decisions

### ✅ Why Option C (Hybrid)?

1. **Right-sized complexity** - Not over-engineered, not too simple
2. **Evolvable** - Easy to extract interface in Phase 3
3. **Testable** - Class-based mocking is clean
4. **Familiar** - Similar to TagService pattern
5. **Risk-appropriate** - 18 hours achievable

### ⚠️ Why NOT Other Options?

- **Option A (Full Repo):** Over-engineered for static site (32h vs 18h)
- **Option B (Thin Adapter):** Harder to evolve, function mocking less elegant
- **Option D (Service-First):** Combining phases increases risk

---

## File Structure

```
src/
├── data/
│   └── blog/
│       ├── BlogPostAdapter.ts          # Main implementation
│       ├── MockBlogPostAdapter.ts      # Test mock
│       ├── types.ts                    # Type definitions
│       └── testHelpers.ts              # Test utilities
└── pages/
    └── [lang]/
        └── blog/
            ├── index.astro             # Updated to use adapter
            └── [...slug].astro         # Updated to use adapter
```

---

## Testing Strategy

### Test Pyramid

```
E2E Tests (3-5)         ← Full user flows
Integration (5-10)      ← Real Astro collections
Unit Tests (30-40)      ← Mock adapter, fast feedback
```

### Coverage Targets

- Unit tests: 90%+
- Integration: 5+ tests
- E2E: 3+ tests
- Total execution: <3s (unit + integration)

---

## Success Metrics

### Must Have
- [ ] Zero `getCollection()` calls in updated pages
- [ ] 30+ unit tests passing
- [ ] All pages functional (no regressions)
- [ ] Build time unchanged

### Should Have
- [ ] 90%+ test coverage
- [ ] Integration tests passing
- [ ] Documentation complete
- [ ] E2E tests passing

### Could Have
- [ ] Performance benchmarks
- [ ] Additional adapter methods
- [ ] Advanced filtering

---

## Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Build time regression | LOW | HIGH | Use existing buildCache, benchmark before/after |
| Breaking changes | MEDIUM | HIGH | Incremental updates, test each page |
| Scope creep | MEDIUM | HIGH | Strict 18h timebox, cut "could haves" |
| Test coverage gaps | MEDIUM | MEDIUM | TDD approach, require 90%+ |

---

## Phase 3 Evolution Path

```
Phase 2 (Now):
  blogPosts (singleton) → BlogPostAdapter (class)

Phase 3 (Future):
  blogPosts (singleton) → BlogPostRepository (interface)
                               ↑ implements
                         AstroContentBlogRepository
```

**Migration Steps:**
1. Extract `BlogPostRepository` interface
2. Rename `BlogPostAdapter` → `AstroContentBlogRepository`
3. Update imports (singleton name stays same)

---

## Quick Commands

```bash
# Run unit tests
npm run test

# Run with coverage
npm run test:coverage

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e

# Build to verify no regressions
npm run build

# Type check
npm run typecheck
```

---

## Key Code Snippets

### Import Pattern

```typescript
import { blogPosts } from '@/data/blog/BlogPostAdapter';
```

### Common Usage

```typescript
// Get all posts
const posts = await blogPosts.findAll('en');

// Get by category
const tutorials = await blogPosts.findByCategory('Tutorial', 'en');

// Get by tag
const typescriptPosts = await blogPosts.findByTag('typescript', 'en');

// Get single post
const post = await blogPosts.findBySlug('my-post', 'en');

// Get recent posts
const recent = await blogPosts.findRecent(5, 'en');
```

### Testing Pattern

```typescript
import { MockBlogPostAdapter } from '@/data/blog/MockBlogPostAdapter';
import { createMockBlogPost } from '@/data/blog/testHelpers';

const adapter = new MockBlogPostAdapter();
adapter.setMockData('en', [
  createMockBlogPost({ id: 'post1' }),
]);

const posts = await adapter.findAll('en');
```

---

## Timeline

**Day 1 (8h):** Types + Core adapter implementation
**Day 2 (6h):** Mock adapter + Start page updates
**Day 3 (4h):** Finish page updates + Testing

**Contingency:** If behind schedule, cut integration tests and E2E tests to "should have"

---

## Related Documents

- [Full Phase 2 Plan](./phase-2-detailed-plan.md) - 9,400+ words, comprehensive
- [Phase 1 Report](./phase-1-quick-wins.md) - Build caching foundation
- [Original Refactoring Plan](../../research/architecture-challenges/Refactoring%202025-11-02/Plan.md)

---

## Getting Started

1. Read the [Full Detailed Plan](./phase-2-detailed-plan.md) sections:
   - Current State Analysis
   - Architecture Options (focus on Option C)
   - Recommended Approach
   - Detailed Implementation Plan

2. Start with Week 3, Task 2.1 (types.ts)

3. Follow the task checklist sequentially

4. Test after each task

5. Update this quick reference with actual progress

---

**Questions?** Refer to full plan for:
- Detailed code examples
- Complete test suites
- Risk mitigation strategies
- Trade-offs analysis
