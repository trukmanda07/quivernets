// /src/services/media/MediaCollectionService.ts

import { getCollection, getEntry } from 'astro:content';
import type { CollectionEntry } from 'astro:content';

type MediaEntry = CollectionEntry<'media-universal'> | CollectionEntry<'media-en'> | CollectionEntry<'media-id'>;

export class MediaCollectionService {
	/**
	 * Get a media asset by ID from the appropriate collection
	 */
	static async getMediaById(id: string, language: 'en' | 'id' | 'universal' = 'universal'): Promise<MediaEntry | null> {
		const collection = `media-${language}` as 'media-universal' | 'media-en' | 'media-id';

		try {
			// First try to get by slug directly (in case id matches slug)
			try {
				const entry = await getEntry(collection, id);
				if (entry) return entry;
			} catch {
				// Not found by slug, will search by ID field below
			}

			// Search all entries for matching ID in frontmatter
			const entries = await getCollection(collection);
			const found = entries.find(entry => entry.data.id === id);
			if (found) return found;

			// Try universal collection if language-specific not found
			if (language !== 'universal') {
				return this.getMediaById(id, 'universal');
			}

			return null;
		} catch {
			// Try universal collection if language-specific not found
			if (language !== 'universal') {
				return this.getMediaById(id, 'universal');
			}
			return null;
		}
	}

	/**
	 * Get all media for a blog post
	 */
	static async getMediaForBlogPost(slug: string, language: 'en' | 'id' = 'en'): Promise<MediaEntry[]> {
		const collections = ['media-universal', `media-${language}`] as const;
		const results: MediaEntry[] = [];

		for (const collectionName of collections) {
			const entries = await getCollection(collectionName);
			const filtered = entries.filter(entry =>
				entry.data.usedIn.blogPosts.includes(slug)
			);
			results.push(...filtered);
		}

		return results;
	}

	/**
	 * Get all media for a presentation
	 */
	static async getMediaForPresentation(slug: string, language: 'en' | 'id' = 'en'): Promise<MediaEntry[]> {
		const collections = ['media-universal', `media-${language}`] as const;
		const results: MediaEntry[] = [];

		for (const collectionName of collections) {
			const entries = await getCollection(collectionName);
			const filtered = entries.filter(entry =>
				entry.data.usedIn.presentations.includes(slug)
			);
			results.push(...filtered);
		}

		return results;
	}

	/**
	 * Find orphaned media (not referenced anywhere)
	 */
	static async findOrphanedMedia(): Promise<MediaEntry[]> {
		const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
		const orphaned: MediaEntry[] = [];

		for (const collectionName of allCollections) {
			try {
				const entries = await getCollection(collectionName);
				const filtered = entries.filter(entry =>
					entry.data.usedIn.blogPosts.length === 0 &&
					entry.data.usedIn.presentations.length === 0
				);
				orphaned.push(...filtered);
			} catch {
				// Collection might be empty or not exist yet
				continue;
			}
		}

		return orphaned;
	}

	/**
	 * Find media by tag
	 */
	static async findByTag(tag: string): Promise<MediaEntry[]> {
		const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
		const results: MediaEntry[] = [];

		for (const collectionName of allCollections) {
			try {
				const entries = await getCollection(collectionName);
				const filtered = entries.filter(entry =>
					entry.data.tags.includes(tag.toLowerCase())
				);
				results.push(...filtered);
			} catch {
				// Collection might be empty or not exist yet
				continue;
			}
		}

		return results;
	}

	/**
	 * Find media by category
	 */
	static async findByCategory(category: string): Promise<MediaEntry[]> {
		const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
		const results: MediaEntry[] = [];

		for (const collectionName of allCollections) {
			try {
				const entries = await getCollection(collectionName);
				const filtered = entries.filter(entry =>
					entry.data.category?.toLowerCase() === category.toLowerCase()
				);
				results.push(...filtered);
			} catch {
				// Collection might be empty or not exist yet
				continue;
			}
		}

		return results;
	}

	/**
	 * Validate accessibility for all media
	 */
	static async validateAccessibility(): Promise<{ valid: MediaEntry[]; invalid: MediaEntry[] }> {
		const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
		const valid: MediaEntry[] = [];
		const invalid: MediaEntry[] = [];

		for (const collectionName of allCollections) {
			try {
				const entries = await getCollection(collectionName);

				for (const entry of entries) {
					if (entry.data.type === 'decorative') {
						// Decorative images should have empty alt
						if (entry.data.alt === '') {
							valid.push(entry);
						} else {
							invalid.push(entry);
						}
					} else {
						// Non-decorative should have meaningful alt
						const badAlts = ['image', 'picture', 'photo', 'img', 'graphic'];
						const altLower = entry.data.alt.toLowerCase().trim();

						if (altLower.length > 5 && !badAlts.includes(altLower)) {
							valid.push(entry);
						} else {
							invalid.push(entry);
						}
					}
				}
			} catch {
				// Collection might be empty or not exist yet
				continue;
			}
		}

		return { valid, invalid };
	}

	/**
	 * Get all media assets across all collections
	 */
	static async getAllMedia(): Promise<MediaEntry[]> {
		const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
		const results: MediaEntry[] = [];

		for (const collectionName of allCollections) {
			try {
				const entries = await getCollection(collectionName);
				results.push(...entries);
			} catch {
				// Collection might be empty or not exist yet
				continue;
			}
		}

		return results;
	}

	/**
	 * Get media statistics
	 */
	static async getStatistics(): Promise<{
		total: number;
		byLanguage: { universal: number; en: number; id: number };
		byType: Record<string, number>;
		byCategory: Record<string, number>;
		orphaned: number;
		withCitations: number;
	}> {
		const allMedia = await this.getAllMedia();
		const orphaned = await this.findOrphanedMedia();

		const stats = {
			total: allMedia.length,
			byLanguage: {
				universal: 0,
				en: 0,
				id: 0,
			},
			byType: {} as Record<string, number>,
			byCategory: {} as Record<string, number>,
			orphaned: orphaned.length,
			withCitations: 0,
		};

		for (const media of allMedia) {
			// Count by language
			if (media.data.language === 'universal') stats.byLanguage.universal++;
			else if (media.data.language === 'en') stats.byLanguage.en++;
			else if (media.data.language === 'id') stats.byLanguage.id++;

			// Count by type
			const type = media.data.type;
			stats.byType[type] = (stats.byType[type] || 0) + 1;

			// Count by category
			const category = media.data.category || 'uncategorized';
			stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;

			// Count citations
			if (media.data.citationId) {
				stats.withCitations++;
			}
		}

		return stats;
	}
}
