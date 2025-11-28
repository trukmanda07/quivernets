#!/usr/bin/env tsx
// scripts/migrate-images.ts

import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import inquirer from 'inquirer';
import chalk from 'chalk';
import { analyzeImage, formatFileSize, getAspectRatio, needsOptimization } from './utils/imageMetadata.js';
import { generateMediaMDX, parseObsidianImagePath } from './utils/obsidianConverter.js';

interface MigrationConfig {
	sourcePattern: string;
	targetCollection: 'media-universal' | 'media-en' | 'media-id';
	defaultCategory?: string;
	defaultTags?: string[];
	dryRun: boolean;
}

interface ImageMigrationData {
	sourcePath: string;
	id: string;
	title: string;
	alt: string;
	caption?: string;
	type: 'illustration' | 'diagram' | 'photo' | 'screenshot' | 'decorative';
	category: string;
	tags: string[];
	language: 'universal' | 'en' | 'id';
	description?: string;
	license?: string;
}

async function promptForImageDetails(
	imagePath: string,
	analysis: Awaited<ReturnType<typeof analyzeImage>>
): Promise<ImageMigrationData> {
	console.log(chalk.cyan('\n📸 Image Analysis:'));
	console.log(chalk.gray(`  File: ${analysis.fileName}`));
	console.log(chalk.gray(`  Size: ${formatFileSize(analysis.fileSize)}`));
	console.log(chalk.gray(`  Dimensions: ${analysis.width}x${analysis.height} (${getAspectRatio(analysis.width, analysis.height)})`));
	console.log(chalk.gray(`  Format: ${analysis.format}`));

	if (needsOptimization(analysis.fileSize)) {
		console.log(chalk.yellow(`  ⚠️  Image is large (${formatFileSize(analysis.fileSize)}). Consider optimizing.`));
	}

	const answers = await inquirer.prompt([
		{
			type: 'input',
			name: 'id',
			message: 'Media ID (kebab-case):',
			default: analysis.suggestedId,
			validate: (input) => {
				if (!/^[a-z0-9-]+$/.test(input)) {
					return 'ID must be kebab-case (lowercase, numbers, hyphens only)';
				}
				return true;
			},
		},
		{
			type: 'input',
			name: 'title',
			message: 'Title (for management):',
			default: analysis.suggestedId.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
			validate: (input) => input.length > 0 || 'Title is required',
		},
		{
			type: 'input',
			name: 'alt',
			message: 'Alt text (describe what the image shows):',
			validate: (input) => {
				if (input.length === 0) {
					return 'Alt text is required (or use type "decorative" for empty alt)';
				}
				if (input.length < 10) {
					return 'Alt text should be descriptive (at least 10 characters)';
				}
				const badAlts = ['image', 'picture', 'photo', 'img', 'diagram'];
				if (badAlts.includes(input.toLowerCase())) {
					return `Avoid generic alt text like "${input}". Be more descriptive.`;
				}
				return true;
			},
		},
		{
			type: 'input',
			name: 'caption',
			message: 'Caption (optional, shown below image):',
		},
		{
			type: 'list',
			name: 'type',
			message: 'Image type:',
			choices: [
				{ name: 'Diagram - Technical/educational diagram', value: 'diagram' },
				{ name: 'Illustration - General illustration', value: 'illustration' },
				{ name: 'Photo - Photograph', value: 'photo' },
				{ name: 'Screenshot - Software screenshot', value: 'screenshot' },
				{ name: 'Decorative - Purely decorative (empty alt)', value: 'decorative' },
			],
			default: 'diagram',
		},
		{
			type: 'input',
			name: 'category',
			message: 'Category:',
			default: analysis.suggestedCategory !== 'uncategorized' ? analysis.suggestedCategory : 'general',
		},
		{
			type: 'input',
			name: 'tags',
			message: 'Tags (comma-separated):',
			filter: (input) => input ? input.split(',').map((t: string) => t.trim().toLowerCase()) : [],
		},
		{
			type: 'list',
			name: 'language',
			message: 'Language:',
			choices: [
				{ name: 'Universal (no language-specific text)', value: 'universal' },
				{ name: 'English', value: 'en' },
				{ name: 'Indonesian', value: 'id' },
			],
			default: 'universal',
		},
		{
			type: 'input',
			name: 'description',
			message: 'Description (for MDX body):',
			default: 'Educational image for teaching purposes.',
		},
		{
			type: 'list',
			name: 'license',
			message: 'License (optional):',
			choices: [
				{ name: 'None', value: null },
				{ name: 'CC0 - Public Domain', value: 'CC0' },
				{ name: 'CC-BY - Attribution Required', value: 'CC-BY' },
				{ name: 'CC-BY-SA - Attribution + ShareAlike', value: 'CC-BY-SA' },
				{ name: 'All Rights Reserved', value: 'All Rights Reserved' },
				{ name: 'Fair Use', value: 'Fair Use' },
			],
			default: null,
		},
	]);

	return {
		sourcePath: imagePath,
		...answers,
	};
}

async function migrateImage(
	data: ImageMigrationData,
	analysis: Awaited<ReturnType<typeof analyzeImage>>,
	dryRun: boolean
): Promise<void> {
	const collectionName = `media-${data.language}`;
	const outputDir = path.join(process.cwd(), 'src/content', collectionName, data.category);
	const imageFileName = path.basename(data.sourcePath);
	const mdxFileName = `${data.id}.mdx`;

	const mdxPath = path.join(outputDir, mdxFileName);
	const imagePath = path.join(outputDir, imageFileName);

	console.log(chalk.cyan('\n📝 Migration Plan:'));
	console.log(chalk.gray(`  Source: ${data.sourcePath}`));
	console.log(chalk.gray(`  Collection: ${collectionName}`));
	console.log(chalk.gray(`  Category: ${data.category}`));
	console.log(chalk.gray(`  MDX: ${mdxPath}`));
	console.log(chalk.gray(`  Image: ${imagePath}`));

	if (dryRun) {
		console.log(chalk.yellow('\n🔍 DRY RUN - No files will be created'));
		return;
	}

	// Generate MDX content
	const mdxContent = generateMediaMDX({
		id: data.id,
		assetPath: `./${imageFileName}`,
		title: data.title,
		alt: data.alt,
		caption: data.caption,
		description: data.description,
		type: data.type,
		category: data.category,
		tags: data.tags,
		language: data.language,
		format: analysis.format,
		width: analysis.width,
		height: analysis.height,
		fileSize: analysis.fileSize,
		license: data.license || undefined,
	});

	// Create directory
	await fs.mkdir(outputDir, { recursive: true });

	// Copy image
	await fs.copyFile(data.sourcePath, imagePath);

	// Write MDX file
	await fs.writeFile(mdxPath, mdxContent, 'utf-8');

	console.log(chalk.green('\n✅ Migration complete!'));
	console.log(chalk.gray(`  Created: ${mdxPath}`));
	console.log(chalk.gray(`  Copied: ${imagePath}`));
}

async function main() {
	console.log(chalk.bold.cyan('\n🖼️  Image Migration Tool\n'));

	const { mode } = await inquirer.prompt([
		{
			type: 'list',
			name: 'mode',
			message: 'Select migration mode:',
			choices: [
				{ name: 'Single image - Migrate one image with prompts', value: 'single' },
				{ name: 'Batch - Migrate multiple images', value: 'batch' },
			],
		},
	]);

	if (mode === 'single') {
		const { imagePath } = await inquirer.prompt([
			{
				type: 'input',
				name: 'imagePath',
				message: 'Path to image file:',
				validate: async (input) => {
					try {
						await fs.access(input);
						return true;
					} catch {
						return `File not found: ${input}`;
					}
				},
			},
		]);

		const { dryRun } = await inquirer.prompt([
			{
				type: 'confirm',
				name: 'dryRun',
				message: 'Dry run (preview only, no files created)?',
				default: false,
			},
		]);

		try {
			const analysis = await analyzeImage(imagePath);
			const data = await promptForImageDetails(imagePath, analysis);
			await migrateImage(data, analysis, dryRun);
		} catch (error) {
			console.error(chalk.red(`\n❌ Error: ${error}`));
			process.exit(1);
		}
	} else {
		const { pattern, dryRun } = await inquirer.prompt([
			{
				type: 'input',
				name: 'pattern',
				message: 'Glob pattern for images:',
				default: 'public/images/**/*.{png,jpg,jpeg,webp}',
			},
			{
				type: 'confirm',
				name: 'dryRun',
				message: 'Dry run (preview only)?',
				default: true,
			},
		]);

		const images = await glob(pattern);

		if (images.length === 0) {
			console.log(chalk.yellow('\n⚠️  No images found matching pattern'));
			process.exit(0);
		}

		console.log(chalk.cyan(`\n Found ${images.length} images`));

		for (const imagePath of images) {
			try {
				const analysis = await analyzeImage(imagePath);
				const data = await promptForImageDetails(imagePath, analysis);
				await migrateImage(data, analysis, dryRun);
			} catch (error) {
				console.error(chalk.red(`\n❌ Error processing ${imagePath}: ${error}`));
				const { continueOnError } = await inquirer.prompt([
					{
						type: 'confirm',
						name: 'continueOnError',
						message: 'Continue with next image?',
						default: true,
					},
				]);

				if (!continueOnError) {
					break;
				}
			}
		}
	}

	console.log(chalk.green.bold('\n✨ Migration complete!\n'));
}

main().catch((error) => {
	console.error(chalk.red(`\n❌ Fatal error: ${error}`));
	process.exit(1);
});
