import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Citation schema for academic references
const citationSchema = z.object({
	id: z.string(),                                    // Required unique ID (e.g., "smith2020")
	authors: z.array(z.string()).optional(),           // Author names ["John Smith", "Jane Doe"]
	title: z.string(),                                 // Required: Citation title
	publication: z.string().optional(),                // Journal/book/website name
	year: z.number().optional(),                       // Publication year
	url: z.string().url().optional(),                  // Web URL
	doi: z.string().optional(),                        // Digital Object Identifier
	type: z.enum(['article', 'book', 'website', 'paper', 'other']).optional(), // Citation type
	accessDate: z.coerce.date().optional(),            // Access date for web citations
	pages: z.string().optional(),                      // Page numbers (e.g., "123-145")
	volume: z.number().optional(),                     // Journal volume
	issue: z.number().optional(),                      // Journal issue
	publisher: z.string().optional(),                  // Book publisher
	edition: z.string().optional(),                    // Book edition
});

// Shared schema for both English and Indonesian blog collections
const blogSchema = ({ image }: { image: any }) =>
	z.object({
		title: z.string(),
		description: z.string(),
		// Transform string to Date object
		pubDate: z.coerce.date(),
		updatedDate: z.coerce.date().optional(),
		heroImage: image().optional(),
		// Educational content fields
		author: z.string().default('QuiverLearn'),
		tags: z.array(z.string()).default([]),
		category: z.string().optional(),
		difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('beginner'),
		hasMath: z.boolean().default(false),
		hasCode: z.boolean().default(false),
		estimatedReadingTime: z.number().optional(), // in minutes
		featured: z.boolean().default(false),
		draft: z.boolean().default(false),
		// i18n fields
		language: z.enum(['en', 'id']),
		translationId: z.string().optional(), // Links related translations
		translatedVersions: z.object({
			en: z.string().optional(), // slug of English version
			id: z.string().optional(), // slug of Indonesian version
		}).optional(),
		// Academic citations
		citations: z.array(citationSchema).optional(),
		citationFormat: z.enum(['apa', 'mla', 'chicago', 'ieee']).default('apa'),
	});

// Legacy blog collection (will be deprecated after migration)
const blog = defineCollection({
	// Load Markdown and MDX files in the `src/content/blog/` directory.
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	// Type-check frontmatter using a schema
	schema: blogSchema,
});

// English blog collection
const blogEn = defineCollection({
	loader: glob({ base: './src/content/blog-en', pattern: '**/*.{md,mdx}' }),
	schema: blogSchema,
});

// Indonesian blog collection
const blogId = defineCollection({
	loader: glob({ base: './src/content/blog-id', pattern: '**/*.{md,mdx}' }),
	schema: blogSchema,
});

// Media collection schema
const mediaCollectionSchema = ({ image }: { image: any }) =>
	z.object({
		// Identity
		id: z.string().min(1, "Media ID required"),

		// The actual image asset (Astro's type-safe image)
		asset: image(),

		// Metadata
		title: z.string().min(1, "Title required for management"),
		alt: z.string(), // Can be empty for decorative
		caption: z.string().optional(),

		// Classification
		type: z.enum(['illustration', 'diagram', 'photo', 'screenshot', 'decorative']).default('illustration'),
		category: z.string().optional(), // e.g., 'mathematics', 'programming', 'data-science'
		tags: z.array(z.string()).default([]),

		// Context
		language: z.enum(['en', 'id', 'universal']).default('universal'),
		usedIn: z.object({
			blogPosts: z.array(z.string()).default([]),
			presentations: z.array(z.string()).default([]),
		}).default({ blogPosts: [], presentations: [] }),

		// Citation
		citationId: z.string().optional(),
		credit: z.string().optional(), // Simple attribution if no full citation
		license: z.enum(['CC0', 'CC-BY', 'CC-BY-SA', 'All Rights Reserved', 'Fair Use']).optional(),

		// Technical
		format: z.enum(['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg']),
		width: z.number().positive().optional(),
		height: z.number().positive().optional(),
		fileSize: z.number().positive().optional(), // in bytes

		// Management
		createdAt: z.coerce.date(),
		updatedAt: z.coerce.date().optional(),
		status: z.enum(['active', 'archived', 'deprecated']).default('active'),
	})
	.refine(
		(data) => {
			// Accessibility validation
			if (data.type !== 'decorative' && (!data.alt || data.alt.trim().length === 0)) {
				return false;
			}
			return true;
		},
		{
			message: "Non-decorative images must have alt text (WCAG 2.1 Level A)",
		}
	);

// Define media collections (one per language + universal)
const mediaUniversal = defineCollection({
	loader: glob({ base: './src/content/media-universal', pattern: '**/*.{md,mdx,json}' }),
	schema: mediaCollectionSchema,
});

const mediaEn = defineCollection({
	loader: glob({ base: './src/content/media-en', pattern: '**/*.{md,mdx,json}' }),
	schema: mediaCollectionSchema,
});

const mediaId = defineCollection({
	loader: glob({ base: './src/content/media-id', pattern: '**/*.{md,mdx,json}' }),
	schema: mediaCollectionSchema,
});

export const collections = {
	blog, // Keep for backward compatibility during migration
	'blog-en': blogEn,
	'blog-id': blogId,
	'media-universal': mediaUniversal,
	'media-en': mediaEn,
	'media-id': mediaId,
};
