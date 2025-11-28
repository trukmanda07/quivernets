import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { FrontmatterCitationRepository, getDefaultCitationRepository, resetDefaultCitationRepository } from '@infrastructure/citation/FrontmatterCitationRepository';
import { Citation } from '@domain/citation/Citation';

// Mock astro:content
vi.mock('astro:content', () => ({
  getCollection: vi.fn(),
}));

import { getCollection } from 'astro:content';

describe('FrontmatterCitationRepository', () => {
  let repository: FrontmatterCitationRepository;

  beforeEach(() => {
    repository = new FrontmatterCitationRepository();
    repository.clearCache();
    vi.clearAllMocks();
  });

  describe('getCitationsForBlogPost', () => {
    it('should load citations from blog post frontmatter', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            title: 'Test Post',
            citations: [
              {
                id: 'smith2020',
                authors: ['John Smith'],
                title: 'Test Article',
                year: 2020,
                type: 'article',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      const citations = await repository.getCitationsForBlogPost('test-post', 'en');

      expect(citations).toHaveLength(1);
      expect(citations[0]).toBeInstanceOf(Citation);
      expect(citations[0].getId()).toBe('smith2020');
      expect(citations[0].getTitle()).toBe('Test Article');
    });

    it('should load multiple citations from blog post', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            title: 'Test Post',
            citations: [
              {
                id: 'smith2020',
                authors: ['John Smith'],
                title: 'Article 1',
                year: 2020,
              },
              {
                id: 'doe2021',
                authors: ['Jane Doe'],
                title: 'Article 2',
                year: 2021,
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      const citations = await repository.getCitationsForBlogPost('test-post', 'en');

      expect(citations).toHaveLength(2);
      expect(citations[0].getId()).toBe('smith2020');
      expect(citations[1].getId()).toBe('doe2021');
    });

    it('should return empty array when post has no citations', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            title: 'Test Post',
            citations: undefined,
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      const citations = await repository.getCitationsForBlogPost('test-post', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should return empty array when post has empty citations array', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            title: 'Test Post',
            citations: [],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      const citations = await repository.getCitationsForBlogPost('test-post', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should return empty array when post is not found', async () => {
      const mockPosts = [
        {
          id: 'other-post',
          slug: 'other-post',
          data: {
            title: 'Other Post',
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      const citations = await repository.getCitationsForBlogPost('nonexistent-post', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should use correct collection for English language', async () => {
      const mockPosts: any[] = [];
      vi.mocked(getCollection).mockResolvedValue(mockPosts);

      await repository.getCitationsForBlogPost('test-post', 'en');

      expect(getCollection).toHaveBeenCalledWith('blog-en');
    });

    it('should use correct collection for Indonesian language', async () => {
      const mockPosts: any[] = [];
      vi.mocked(getCollection).mockResolvedValue(mockPosts);

      await repository.getCitationsForBlogPost('test-post', 'id');

      expect(getCollection).toHaveBeenCalledWith('blog-id');
    });

    it('should handle errors gracefully', async () => {
      vi.mocked(getCollection).mockRejectedValue(new Error('Collection not found'));

      const citations = await repository.getCitationsForBlogPost('test-post', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should cache results', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            title: 'Test Post',
            citations: [
              {
                id: 'smith2020',
                title: 'Test Article',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      // First call
      await repository.getCitationsForBlogPost('test-post', 'en');

      // Second call should use cache
      await repository.getCitationsForBlogPost('test-post', 'en');

      // getCollection should only be called once
      expect(getCollection).toHaveBeenCalledTimes(1);
    });
  });

  describe('getCitationsForPresentation', () => {
    it('should load citations from presentation metadata', async () => {
      const mockPresentations = [
        {
          id: 'test-presentation/metadata',
          data: {
            title: 'Test Presentation',
            citations: [
              {
                id: 'smith2020',
                authors: ['John Smith'],
                title: 'Test Article',
                year: 2020,
                type: 'article',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      const citations = await repository.getCitationsForPresentation('test-presentation', 'en');

      expect(citations).toHaveLength(1);
      expect(citations[0]).toBeInstanceOf(Citation);
      expect(citations[0].getId()).toBe('smith2020');
    });

    it('should load multiple citations from presentation', async () => {
      const mockPresentations = [
        {
          id: 'test-presentation/metadata',
          data: {
            title: 'Test Presentation',
            citations: [
              {
                id: 'smith2020',
                title: 'Article 1',
              },
              {
                id: 'doe2021',
                title: 'Article 2',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      const citations = await repository.getCitationsForPresentation('test-presentation', 'en');

      expect(citations).toHaveLength(2);
    });

    it('should return empty array when presentation has no citations', async () => {
      const mockPresentations = [
        {
          id: 'test-presentation/metadata',
          data: {
            title: 'Test Presentation',
            citations: undefined,
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      const citations = await repository.getCitationsForPresentation('test-presentation', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should return empty array when presentation is not found', async () => {
      const mockPresentations = [
        {
          id: 'other-presentation/metadata',
          data: {
            title: 'Other Presentation',
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      const citations = await repository.getCitationsForPresentation('nonexistent', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should use correct collection for English language', async () => {
      const mockPresentations: any[] = [];
      vi.mocked(getCollection).mockResolvedValue(mockPresentations);

      await repository.getCitationsForPresentation('test-presentation', 'en');

      expect(getCollection).toHaveBeenCalledWith('presentations-en');
    });

    it('should use correct collection for Indonesian language', async () => {
      const mockPresentations: any[] = [];
      vi.mocked(getCollection).mockResolvedValue(mockPresentations);

      await repository.getCitationsForPresentation('test-presentation', 'id');

      expect(getCollection).toHaveBeenCalledWith('presentations-id');
    });

    it('should handle errors gracefully', async () => {
      vi.mocked(getCollection).mockRejectedValue(new Error('Collection not found'));

      const citations = await repository.getCitationsForPresentation('test-presentation', 'en');

      expect(citations).toHaveLength(0);
    });

    it('should cache results', async () => {
      const mockPresentations = [
        {
          id: 'test-presentation/metadata',
          data: {
            title: 'Test Presentation',
            citations: [
              {
                id: 'smith2020',
                title: 'Test Article',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      // First call
      await repository.getCitationsForPresentation('test-presentation', 'en');

      // Second call should use cache
      await repository.getCitationsForPresentation('test-presentation', 'en');

      // getCollection should only be called once
      expect(getCollection).toHaveBeenCalledTimes(1);
    });

    it('should extract slug from presentation ID correctly', async () => {
      const mockPresentations = [
        {
          id: 'fundamental-theorem-calculus/metadata',
          data: {
            title: 'Calculus Presentation',
            citations: [
              {
                id: 'test',
                title: 'Test',
              },
            ],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      const citations = await repository.getCitationsForPresentation('fundamental-theorem-calculus', 'en');

      expect(citations).toHaveLength(1);
    });
  });

  describe('Cache Management', () => {
    it('should clear cache', async () => {
      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'test', title: 'Test' }],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      // First call - loads from source
      await repository.getCitationsForBlogPost('test-post', 'en');
      expect(getCollection).toHaveBeenCalledTimes(1);

      // Clear cache
      repository.clearCache();

      // Second call - should reload from source
      await repository.getCitationsForBlogPost('test-post', 'en');
      expect(getCollection).toHaveBeenCalledTimes(2);
    });

    it('should report cache size', async () => {
      expect(repository.getCacheSize()).toBe(0);

      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'test', title: 'Test' }],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      await repository.getCitationsForBlogPost('test-post', 'en');
      expect(repository.getCacheSize()).toBe(1);

      const mockPresentations = [
        {
          id: 'test-presentation/metadata',
          data: {
            citations: [{ id: 'test2', title: 'Test 2' }],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPresentations as any);

      await repository.getCitationsForPresentation('test-presentation', 'en');
      expect(repository.getCacheSize()).toBe(2);
    });

    it('should check if item is cached', async () => {
      expect(repository.isCached('test-post', 'en', 'blog')).toBe(false);

      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'test', title: 'Test' }],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      await repository.getCitationsForBlogPost('test-post', 'en');

      expect(repository.isCached('test-post', 'en', 'blog')).toBe(true);
      expect(repository.isCached('test-post', 'id', 'blog')).toBe(false);
      expect(repository.isCached('other-post', 'en', 'blog')).toBe(false);
    });

    it('should cache separately for different languages', async () => {
      const mockPostsEn = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'en1', title: 'English' }],
          },
        },
      ];

      const mockPostsId = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'id1', title: 'Indonesian' }],
          },
        },
      ];

      // First call - English
      vi.mocked(getCollection).mockResolvedValue(mockPostsEn as any);
      const citationsEn = await repository.getCitationsForBlogPost('test-post', 'en');

      // Second call - Indonesian
      vi.mocked(getCollection).mockResolvedValue(mockPostsId as any);
      const citationsId = await repository.getCitationsForBlogPost('test-post', 'id');

      expect(citationsEn[0].getId()).toBe('en1');
      expect(citationsId[0].getId()).toBe('id1');
      expect(getCollection).toHaveBeenCalledTimes(2);
    });
  });

  describe('Singleton Pattern', () => {
    afterEach(() => {
      resetDefaultCitationRepository();
    });

    it('should return same instance', () => {
      const repo1 = getDefaultCitationRepository();
      const repo2 = getDefaultCitationRepository();

      expect(repo1).toBe(repo2);
    });

    it('should reset singleton', () => {
      const repo1 = getDefaultCitationRepository();
      resetDefaultCitationRepository();
      const repo2 = getDefaultCitationRepository();

      expect(repo1).not.toBe(repo2);
    });

    it('should clear cache on reset', async () => {
      const repo = getDefaultCitationRepository();

      const mockPosts = [
        {
          id: 'test-post',
          slug: 'test-post',
          data: {
            citations: [{ id: 'test', title: 'Test' }],
          },
        },
      ];

      vi.mocked(getCollection).mockResolvedValue(mockPosts as any);

      await repo.getCitationsForBlogPost('test-post', 'en');
      expect(repo.getCacheSize()).toBe(1);

      resetDefaultCitationRepository();
      const newRepo = getDefaultCitationRepository();
      expect(newRepo.getCacheSize()).toBe(0);
    });
  });
});
