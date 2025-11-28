#!/usr/bin/env tsx
// scripts/migrate-from-json.ts

import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { analyzeImage } from './utils/imageMetadata.js';
import { generateMediaMDX } from './utils/obsidianConverter.js';

interface ImageConfig {
	sourcePath: string;
	id: string;
	title: string;
	alt: string;
	caption?: string;
	type?: 'illustration' | 'diagram' | 'photo' | 'screenshot' | 'decorative';
	category?: string;
	tags?: string[];
	language?: 'universal' | 'en' | 'id';
	description?: string;
	usedIn?: {
		blogPosts?: string[];
		presentations?: string[];
	};
	citationId?: string;
	license?: string;
}

interface Config {
	images: ImageConfig[];
}

async function migrateFromConfig(configPath: string, dryRun: boolean = false) {
	console.log(chalk.cyan('\n🖼️  Batch Image Migration from JSON\n'));

	// Read config file
	const configContent = await fs.readFile(configPath, 'utf-8');
	const config: Config = JSON.parse(configContent);

	console.log(chalk.gray(`Found ${config.images.length} images to migrate\n`));

	let successCount = 0;
	let errorCount = 0;

	for (const imageConfig of config.images) {
		try {
			console.log(chalk.cyan(`\n📸 Processing: ${imageConfig.id}`));

			// Resolve source path
			const sourcePath = path.join(process.cwd(), imageConfig.sourcePath);

			// Check if source exists
			try {
				await fs.access(sourcePath);
			} catch {
				console.log(chalk.red(`  ❌ Source file not found: ${sourcePath}`));
				errorCount++;
				continue;
			}

			// Analyze image
			console.log(chalk.gray(`  Analyzing image...`));
			const analysis = await analyzeImage(sourcePath);

			// Determine collection and paths
			const collectionName = `media-${imageConfig.language || 'universal'}`;
			const category = imageConfig.category || 'general';
			const outputDir = path.join(process.cwd(), 'src/content', collectionName, category);
			const imageFileName = path.basename(sourcePath);
			const mdxFileName = `${imageConfig.id}.mdx`;
			const mdxPath = path.join(outputDir, mdxFileName);
			const imagePath = path.join(outputDir, imageFileName);

			console.log(chalk.gray(`  Collection: ${collectionName}`));
			console.log(chalk.gray(`  Category: ${category}`));
			console.log(chalk.gray(`  Size: ${(analysis.fileSize / 1024).toFixed(2)} KB`));
			console.log(chalk.gray(`  Dimensions: ${analysis.width}x${analysis.height}`));

			if (dryRun) {
				console.log(chalk.yellow(`  🔍 DRY RUN - Would create:`));
				console.log(chalk.gray(`     MDX: ${mdxPath}`));
				console.log(chalk.gray(`     Image: ${imagePath}`));
			} else {
				// Generate MDX content
				const mdxContent = generateMediaMDX({
					id: imageConfig.id,
					assetPath: `./${imageFileName}`,
					title: imageConfig.title,
					alt: imageConfig.alt,
					caption: imageConfig.caption,
					description: imageConfig.description,
					type: imageConfig.type || 'diagram',
					category: category,
					tags: imageConfig.tags || [],
					language: imageConfig.language || 'universal',
					format: analysis.format,
					width: analysis.width,
					height: analysis.height,
					fileSize: analysis.fileSize,
					usedIn: imageConfig.usedIn,
					citationId: imageConfig.citationId,
					license: imageConfig.license,
				});

				// Create directory
				await fs.mkdir(outputDir, { recursive: true });

				// Copy image
				await fs.copyFile(sourcePath, imagePath);

				// Write MDX file
				await fs.writeFile(mdxPath, mdxContent, 'utf-8');

				console.log(chalk.green(`  ✅ Created:`));
				console.log(chalk.gray(`     ${mdxPath}`));
				console.log(chalk.gray(`     ${imagePath}`));
			}

			successCount++;
		} catch (error) {
			console.log(chalk.red(`  ❌ Error: ${error}`));
			errorCount++;
		}
	}

	// Summary
	console.log(chalk.bold.cyan(`\n📊 Migration Summary:`));
	console.log(chalk.green(`  ✅ Successful: ${successCount}`));
	if (errorCount > 0) {
		console.log(chalk.red(`  ❌ Failed: ${errorCount}`));
	}
	console.log('');

	if (dryRun) {
		console.log(chalk.yellow('🔍 This was a dry run. No files were created.'));
		console.log(chalk.gray('Run without --dry-run to actually create the files.\n'));
	} else {
		console.log(chalk.green.bold('✨ Migration complete!\n'));
	}
}

async function main() {
	const args = process.argv.slice(2);
	const configPath = args[0] || 'scripts/bayesian-images-config.json';
	const dryRun = args.includes('--dry-run');

	if (!configPath) {
		console.error(chalk.red('Usage: npm run migrate:json <config-file.json> [--dry-run]'));
		process.exit(1);
	}

	try {
		await migrateFromConfig(configPath, dryRun);
	} catch (error) {
		console.error(chalk.red(`\n❌ Fatal error: ${error}`));
		process.exit(1);
	}
}

main();
