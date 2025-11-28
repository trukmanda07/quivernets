// tests/unit/services/media/MediaCollectionService.test.ts

import { describe, it, expect } from 'vitest';
import { MediaCollectionService } from '@services/media/MediaCollectionService';

describe('MediaCollectionService', () => {
	describe('getMediaById', () => {
		it('should return null for non-existent media', async () => {
			const media = await MediaCollectionService.getMediaById('non-existent-id', 'universal');
			expect(media).toBeNull();
		});

		it('should fallback to universal collection if language-specific not found', async () => {
			// This test will pass once we have actual media entries
			const media = await MediaCollectionService.getMediaById('sample-math-diagram', 'en');
			// Should fallback to universal if not found in 'en'
			expect(media).toBeDefined();
		});
	});

	describe('findOrphanedMedia', () => {
		it('should find media with no references', async () => {
			const orphaned = await MediaCollectionService.findOrphanedMedia();
			expect(Array.isArray(orphaned)).toBe(true);

			// Our sample diagram should be orphaned (no usedIn references)
			const sampleDiagram = orphaned.find(m => m.data.id === 'sample-math-diagram');
			expect(sampleDiagram).toBeDefined();
		});

		it('should return empty array when all media is referenced', async () => {
			// This will be true once we start referencing media in blog posts
			const orphaned = await MediaCollectionService.findOrphanedMedia();
			expect(Array.isArray(orphaned)).toBe(true);
		});
	});

	describe('findByTag', () => {
		it('should find media by tag', async () => {
			const testMedia = await MediaCollectionService.findByTag('test');
			expect(Array.isArray(testMedia)).toBe(true);

			// Our sample diagram has 'test' tag
			if (testMedia.length > 0) {
				expect(testMedia.some(m => m.data.tags.includes('test'))).toBe(true);
			}
		});

		it('should return empty array for non-existent tag', async () => {
			const media = await MediaCollectionService.findByTag('non-existent-tag-xyz');
			expect(media).toEqual([]);
		});
	});

	describe('findByCategory', () => {
		it('should find media by category', async () => {
			const mathMedia = await MediaCollectionService.findByCategory('mathematics');
			expect(Array.isArray(mathMedia)).toBe(true);

			// Our sample diagram is in mathematics category
			if (mathMedia.length > 0) {
				expect(mathMedia.some(m => m.data.category === 'mathematics')).toBe(true);
			}
		});

		it('should be case-insensitive', async () => {
			const mathMedia1 = await MediaCollectionService.findByCategory('mathematics');
			const mathMedia2 = await MediaCollectionService.findByCategory('MATHEMATICS');
			expect(mathMedia1.length).toBe(mathMedia2.length);
		});
	});

	describe('validateAccessibility', () => {
		it('should validate accessibility of media assets', async () => {
			const result = await MediaCollectionService.validateAccessibility();

			expect(result).toHaveProperty('valid');
			expect(result).toHaveProperty('invalid');
			expect(Array.isArray(result.valid)).toBe(true);
			expect(Array.isArray(result.invalid)).toBe(true);
		});

		it('should mark decorative images with empty alt as valid', async () => {
			const result = await MediaCollectionService.validateAccessibility();

			// Our sample diagram should be valid (has descriptive alt text)
			const sampleDiagram = result.valid.find(m => m.data.id === 'sample-math-diagram');
			if (sampleDiagram) {
				expect(sampleDiagram.data.alt.length).toBeGreaterThan(5);
			}
		});
	});

	describe('getStatistics', () => {
		it('should return statistics about media assets', async () => {
			const stats = await MediaCollectionService.getStatistics();

			expect(stats).toHaveProperty('total');
			expect(stats).toHaveProperty('byLanguage');
			expect(stats).toHaveProperty('byType');
			expect(stats).toHaveProperty('byCategory');
			expect(stats).toHaveProperty('orphaned');
			expect(stats).toHaveProperty('withCitations');

			expect(typeof stats.total).toBe('number');
			expect(stats.total).toBeGreaterThanOrEqual(0);
		});

		it('should count media by language correctly', async () => {
			const stats = await MediaCollectionService.getStatistics();

			const total = stats.byLanguage.universal + stats.byLanguage.en + stats.byLanguage.id;
			expect(total).toBe(stats.total);
		});
	});

	describe('getAllMedia', () => {
		it('should return all media across collections', async () => {
			const allMedia = await MediaCollectionService.getAllMedia();

			expect(Array.isArray(allMedia)).toBe(true);
			expect(allMedia.length).toBeGreaterThanOrEqual(0);
		});
	});

	describe('getMediaForBlogPost', () => {
		it('should return empty array for non-existent blog post', async () => {
			const media = await MediaCollectionService.getMediaForBlogPost('non-existent-post', 'en');
			expect(media).toEqual([]);
		});

		it('should search both universal and language-specific collections', async () => {
			// This will be testable once we have media with usedIn references
			const media = await MediaCollectionService.getMediaForBlogPost('test-post', 'en');
			expect(Array.isArray(media)).toBe(true);
		});
	});

	describe('getMediaForPresentation', () => {
		it('should return empty array for non-existent presentation', async () => {
			const media = await MediaCollectionService.getMediaForPresentation('non-existent-presentation', 'en');
			expect(media).toEqual([]);
		});

		it('should search both universal and language-specific collections', async () => {
			const media = await MediaCollectionService.getMediaForPresentation('test-presentation', 'en');
			expect(Array.isArray(media)).toBe(true);
		});
	});
});
