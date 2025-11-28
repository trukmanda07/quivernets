// scripts/utils/obsidianConverter.ts

import fs from 'fs/promises';
import path from 'path';

export interface ImageReference {
	originalMarkdown: string;
	imagePath: string;
	altText: string;
	caption?: string;
	lineNumber: number;
}

export interface ConversionResult {
	images: ImageReference[];
	updatedMarkdown: string;
	warnings: string[];
}

/**
 * Extract image references from Obsidian markdown
 * Supports formats:
 * - ![[image.png]]
 * - ![alt text](image.png)
 * - ![alt text](image.png "caption")
 */
export function extractImages(markdown: string): ImageReference[] {
	const images: ImageReference[] = [];
	const lines = markdown.split('\n');

	// Obsidian format: ![[image.png]]
	const obsidianRegex = /!\[\[([^\]]+)\]\]/g;

	// Standard markdown: ![alt](image.png) or ![alt](image.png "caption")
	const standardRegex = /!\[([^\]]*)\]\(([^)]+?)(?:\s+"([^"]+)")?\)/g;

	lines.forEach((line, index) => {
		// Check for Obsidian format
		let match;
		while ((match = obsidianRegex.exec(line)) !== null) {
			images.push({
				originalMarkdown: match[0],
				imagePath: match[1],
				altText: '', // Obsidian format doesn't have alt text
				lineNumber: index + 1,
			});
		}

		// Check for standard markdown format
		while ((match = standardRegex.exec(line)) !== null) {
			images.push({
				originalMarkdown: match[0],
				imagePath: match[2],
				altText: match[1] || '',
				caption: match[3],
				lineNumber: index + 1,
			});
		}
	});

	return images;
}

/**
 * Convert Obsidian image references to MediaImage components
 */
export function convertToMediaImage(
	markdown: string,
	imageIdMap: Map<string, string>
): ConversionResult {
	const images = extractImages(markdown);
	const warnings: string[] = [];
	let updatedMarkdown = markdown;

	// Add import at the top if there are images
	if (images.length > 0) {
		const importStatement = "import MediaImage from '../../components/media/MediaImage.astro';\n\n";

		// Find the end of frontmatter (---)
		const frontmatterEnd = updatedMarkdown.indexOf('---', 3);
		if (frontmatterEnd !== -1) {
			const beforeFrontmatter = updatedMarkdown.substring(0, frontmatterEnd + 3);
			const afterFrontmatter = updatedMarkdown.substring(frontmatterEnd + 3);
			updatedMarkdown = beforeFrontmatter + '\n\n' + importStatement + afterFrontmatter;
		} else {
			updatedMarkdown = importStatement + updatedMarkdown;
		}
	}

	// Replace each image reference
	images.forEach((img) => {
		const imageId = imageIdMap.get(img.imagePath);

		if (!imageId) {
			warnings.push(`No media ID found for image: ${img.imagePath} (line ${img.lineNumber})`);
			return;
		}

		const replacement = `<MediaImage id="${imageId}" />`;
		updatedMarkdown = updatedMarkdown.replace(img.originalMarkdown, replacement);
	});

	return {
		images,
		updatedMarkdown,
		warnings,
	};
}

/**
 * Generate media entry frontmatter from image metadata
 */
export function generateMediaFrontmatter(data: {
	id: string;
	assetPath: string;
	title: string;
	alt: string;
	caption?: string;
	type?: string;
	category?: string;
	tags?: string[];
	language?: string;
	format: string;
	width?: number;
	height?: number;
	fileSize?: number;
	usedIn?: {
		blogPosts?: string[];
		presentations?: string[];
	};
	citationId?: string;
	license?: string;
}): string {
	const {
		id,
		assetPath,
		title,
		alt,
		caption,
		type = 'illustration',
		category,
		tags = [],
		language = 'universal',
		format,
		width,
		height,
		fileSize,
		usedIn = { blogPosts: [], presentations: [] },
		citationId,
		license,
	} = data;

	const frontmatter = `---
id: "${id}"
asset: "${assetPath}"
title: "${title}"
alt: "${alt}"
${caption ? `caption: "${caption}"` : ''}

type: "${type}"
${category ? `category: "${category}"` : ''}
tags: [${tags.map(t => `"${t}"`).join(', ')}]

language: "${language}"
usedIn:
  blogPosts: [${usedIn.blogPosts?.map(p => `"${p}"`).join(', ') || ''}]
  presentations: [${usedIn.presentations?.map(p => `"${p}"`).join(', ') || ''}]

${citationId ? `citationId: "${citationId}"` : ''}
${license ? `license: "${license}"` : ''}

format: "${format}"
${width ? `width: ${width}` : ''}
${height ? `height: ${height}` : ''}
${fileSize ? `fileSize: ${fileSize}` : ''}

createdAt: ${new Date().toISOString().split('T')[0]}
status: "active"
---`;

	return frontmatter;
}

/**
 * Generate complete MDX file content for media entry
 */
export function generateMediaMDX(data: {
	id: string;
	assetPath: string;
	title: string;
	alt: string;
	caption?: string;
	description?: string;
	type?: string;
	category?: string;
	tags?: string[];
	language?: string;
	format: string;
	width?: number;
	height?: number;
	fileSize?: number;
	usedIn?: {
		blogPosts?: string[];
		presentations?: string[];
	};
	citationId?: string;
	license?: string;
}): string {
	const frontmatter = generateMediaFrontmatter(data);
	const description = data.description || 'Add a detailed description of this image here.';

	return `${frontmatter}

## Description

${description}

## Usage Notes

Document where and how this image should be used, any special considerations, or educational context.
`;
}

/**
 * Parse Obsidian image path to extract potential metadata
 */
export function parseObsidianImagePath(imagePath: string): {
	fileName: string;
	suggestedId: string;
	suggestedCategory?: string;
} {
	const fileName = path.basename(imagePath);
	const fileNameWithoutExt = path.basename(imagePath, path.extname(imagePath));

	// Generate ID from filename
	const suggestedId = fileNameWithoutExt
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

	// Try to extract category from path
	const pathParts = imagePath.split(/[\/\\]/);
	const suggestedCategory = pathParts.length > 1 ? pathParts[pathParts.length - 2] : undefined;

	return {
		fileName,
		suggestedId,
		suggestedCategory,
	};
}

/**
 * Read Obsidian markdown file
 */
export async function readObsidianFile(filePath: string): Promise<string> {
	return await fs.readFile(filePath, 'utf-8');
}

/**
 * Write converted markdown file
 */
export async function writeConvertedFile(filePath: string, content: string): Promise<void> {
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(filePath, content, 'utf-8');
}
