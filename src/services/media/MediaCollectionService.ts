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
      const entry = await getEntry(collection, id);
      return entry || null;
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
      try {
        const entries = await getCollection(collectionName);
        const filtered = entries.filter(entry =>
          entry.data.usedIn.blogPosts.includes(slug)
        );
        results.push(...filtered);
      } catch {
        // Collection doesn't exist yet, skip
        continue;
      }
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
      try {
        const entries = await getCollection(collectionName);
        const filtered = entries.filter(entry =>
          entry.data.usedIn.presentations.includes(slug)
        );
        results.push(...filtered);
      } catch {
        // Collection doesn't exist yet, skip
        continue;
      }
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
        // Collection doesn't exist yet, skip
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
        // Collection doesn't exist yet, skip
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
        // Collection doesn't exist yet, skip
        continue;
      }
    }

    return { valid, invalid };
  }
}
