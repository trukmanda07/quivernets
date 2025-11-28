// scripts/utils/imageMetadata.ts

import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

export interface ImageMetadata {
	width: number;
	height: number;
	format: string;
	fileSize: number;
	mimeType: string;
	hasAlpha: boolean;
}

export interface ImageAnalysis extends ImageMetadata {
	fileName: string;
	filePath: string;
	suggestedId: string;
	suggestedCategory: string;
}

/**
 * Extract metadata from an image file using sharp
 */
export async function getImageMetadata(imagePath: string): Promise<ImageMetadata> {
	try {
		const image = sharp(imagePath);
		const metadata = await image.metadata();
		const stats = await fs.stat(imagePath);

		return {
			width: metadata.width || 0,
			height: metadata.height || 0,
			format: metadata.format || 'unknown',
			fileSize: stats.size,
			mimeType: `image/${metadata.format}`,
			hasAlpha: metadata.hasAlpha || false,
		};
	} catch (error) {
		throw new Error(`Failed to extract metadata from ${imagePath}: ${error}`);
	}
}

/**
 * Analyze an image and generate suggestions for media entry
 */
export async function analyzeImage(imagePath: string): Promise<ImageAnalysis> {
	const metadata = await getImageMetadata(imagePath);
	const fileName = path.basename(imagePath);
	const fileNameWithoutExt = path.basename(imagePath, path.extname(imagePath));

	// Generate suggested ID (kebab-case from filename)
	const suggestedId = fileNameWithoutExt
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');

	// Try to infer category from file path
	const pathParts = imagePath.split(path.sep);
	const suggestedCategory = pathParts[pathParts.length - 2] || 'uncategorized';

	return {
		...metadata,
		fileName,
		filePath: imagePath,
		suggestedId,
		suggestedCategory,
	};
}

/**
 * Validate image format is supported
 */
export function isSupportedFormat(format: string): boolean {
	const supported = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg'];
	return supported.includes(format.toLowerCase());
}

/**
 * Check if image needs optimization (>500KB)
 */
export function needsOptimization(fileSize: number): boolean {
	return fileSize > 500 * 1024; // 500KB
}

/**
 * Format file size for human reading
 */
export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Get aspect ratio as string (e.g., "16:9", "4:3")
 */
export function getAspectRatio(width: number, height: number): string {
	const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
	const divisor = gcd(width, height);
	return `${width / divisor}:${height / divisor}`;
}

/**
 * Batch analyze multiple images
 */
export async function analyzeImages(imagePaths: string[]): Promise<ImageAnalysis[]> {
	const analyses: ImageAnalysis[] = [];

	for (const imagePath of imagePaths) {
		try {
			const analysis = await analyzeImage(imagePath);
			analyses.push(analysis);
		} catch (error) {
			console.error(`Skipping ${imagePath}: ${error}`);
		}
	}

	return analyses;
}
