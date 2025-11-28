// plugins/validate-media-references.ts

import type { Plugin } from 'vite';
import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import matter from 'gray-matter';
import chalk from 'chalk';

interface ValidationError {
	type: 'error' | 'warning';
	category: 'reference' | 'accessibility' | 'citation' | 'orphan' | 'format';
	message: string;
	location?: string;
	suggestion?: string;
}

interface ValidationReport {
	errors: ValidationError[];
	warnings: ValidationError[];
	stats: {
		totalMedia: number;
		totalReferences: number;
		orphanedMedia: number;
		missingReferences: number;
		accessibilityIssues: number;
		citationIssues: number;
	};
}

export function validateMediaReferences(options: {
	failOnError?: boolean;
	failOnWarning?: boolean;
	verbose?: boolean;
} = {}): Plugin {
	const {
		failOnError = true,
		failOnWarning = false,
		verbose = true,
	} = options;

	return {
		name: 'validate-media-references',

		async buildStart() {
			if (!verbose) return;
			console.log(chalk.cyan('\n🔍 Validating media references...\n'));

			const report = await validateAllMedia();

			// Display report
			displayValidationReport(report, verbose);

			// Fail build if configured
			if (failOnError && report.errors.length > 0) {
				throw new Error(`Media validation failed with ${report.errors.length} error(s)`);
			}

			if (failOnWarning && report.warnings.length > 0) {
				throw new Error(`Media validation failed with ${report.warnings.length} warning(s)`);
			}

			if (report.errors.length === 0 && report.warnings.length === 0) {
				console.log(chalk.green('✅ Media validation passed\n'));
			}
		},
	};
}

async function validateAllMedia(): Promise<ValidationReport> {
	const errors: ValidationError[] = [];
	const warnings: ValidationError[] = [];

	// Get all media collections by reading files
	const allMedia = new Map<string, any>();

	const mediaCollections = ['media-universal', 'media-en', 'media-id'] as const;

	for (const collection of mediaCollections) {
		try {
			const collectionPath = path.join(process.cwd(), 'src/content', collection);
			const mediaFiles = await glob(`${collectionPath}/**/*.{md,mdx}`);

			for (const filePath of mediaFiles) {
				try {
					const content = await fs.readFile(filePath, 'utf-8');
					const { data } = matter(content);

					if (data.id) {
						allMedia.set(data.id, { data, collection, filePath });
					}
				} catch (error) {
					// Skip files that can't be parsed
				}
			}
		} catch (error) {
			// Collection directory might not exist yet
			warnings.push({
				type: 'warning',
				category: 'reference',
				message: `Collection "${collection}" does not exist or is empty`,
				suggestion: 'Create the collection directory or add media entries',
			});
		}
	}

	// Validate accessibility
	const accessibilityIssues = await validateAccessibility(allMedia);
	errors.push(...accessibilityIssues.filter(i => i.type === 'error'));
	warnings.push(...accessibilityIssues.filter(i => i.type === 'warning'));

	// Validate references in blog posts
	const referenceIssues = await validateBlogReferences(allMedia);
	errors.push(...referenceIssues.errors);
	warnings.push(...referenceIssues.warnings);

	// Validate citations
	const citationIssues = await validateCitations(allMedia);
	warnings.push(...citationIssues);

	// Find orphaned media
	const orphanedMedia = await findOrphanedMedia(allMedia);
	warnings.push(...orphanedMedia);

	// Calculate stats
	const stats = {
		totalMedia: allMedia.size,
		totalReferences: referenceIssues.totalReferences,
		orphanedMedia: orphanedMedia.length,
		missingReferences: referenceIssues.errors.filter(e => e.category === 'reference').length,
		accessibilityIssues: accessibilityIssues.filter(i => i.type === 'error').length,
		citationIssues: citationIssues.length,
	};

	return { errors, warnings, stats };
}

async function validateAccessibility(
	allMedia: Map<string, any>
): Promise<ValidationError[]> {
	const issues: ValidationError[] = [];

	for (const [id, media] of allMedia) {
		const { data } = media;

		// Check alt text for non-decorative images
		if (data.type !== 'decorative') {
			if (!data.alt || data.alt.trim().length === 0) {
				issues.push({
					type: 'error',
					category: 'accessibility',
					message: `Missing alt text for non-decorative image`,
					location: `media:${id}`,
					suggestion: 'Add descriptive alt text or change type to "decorative"',
				});
			} else if (data.alt.trim().length < 10) {
				issues.push({
					type: 'warning',
					category: 'accessibility',
					message: `Alt text is very short (${data.alt.length} chars)`,
					location: `media:${id}`,
					suggestion: 'Provide more descriptive alt text (recommended: 10+ characters)',
				});
			} else {
				// Check for generic alt text
				const badAlts = ['image', 'picture', 'photo', 'img', 'graphic', 'diagram'];
				const altLower = data.alt.toLowerCase().trim();
				if (badAlts.includes(altLower)) {
					issues.push({
						type: 'warning',
						category: 'accessibility',
						message: `Generic alt text: "${data.alt}"`,
						location: `media:${id}`,
						suggestion: 'Use more descriptive alt text that explains what the image shows',
					});
				}
			}
		} else {
			// Decorative images should have empty alt
			if (data.alt && data.alt.trim().length > 0) {
				issues.push({
					type: 'warning',
					category: 'accessibility',
					message: `Decorative image has non-empty alt text`,
					location: `media:${id}`,
					suggestion: 'Remove alt text for decorative images (should be empty)',
				});
			}
		}
	}

	return issues;
}

async function validateBlogReferences(
	allMedia: Map<string, any>
): Promise<{
	errors: ValidationError[];
	warnings: ValidationError[];
	totalReferences: number;
}> {
	const errors: ValidationError[] = [];
	const warnings: ValidationError[] = [];
	let totalReferences = 0;

	const blogCollections = ['blog-en', 'blog-id'] as const;

	for (const collection of blogCollections) {
		try {
			const collectionPath = path.join(process.cwd(), 'src/content', collection);
			const blogFiles = await glob(`${collectionPath}/**/*.{md,mdx}`);

			for (const filePath of blogFiles) {
				try {
					const content = await fs.readFile(filePath, 'utf-8');
					const slug = path.basename(filePath, path.extname(filePath));

					// Extract MediaImage component references
					// Pattern: <MediaImage id="some-id" />
					const mediaImageRegex = /<MediaImage\s+id=["']([^"']+)["']/g;
					let match;

					while ((match = mediaImageRegex.exec(content)) !== null) {
						const mediaId = match[1];
						totalReferences++;

						if (!allMedia.has(mediaId)) {
							errors.push({
								type: 'error',
								category: 'reference',
								message: `Blog post references missing media: "${mediaId}"`,
								location: `${collection}:${slug}`,
								suggestion: `Create media entry with id "${mediaId}" or fix the reference`,
							});
						} else {
							// Check if usedIn field is updated
							const media = allMedia.get(mediaId);
							const usedInBlogPosts = media.data.usedIn?.blogPosts || [];

							if (!usedInBlogPosts.includes(slug)) {
								warnings.push({
									type: 'warning',
									category: 'reference',
									message: `Media "${mediaId}" is used but not listed in usedIn.blogPosts`,
									location: `${collection}:${slug}`,
									suggestion: `Add "${slug}" to the media's usedIn.blogPosts array`,
								});
							}
						}
					}
				} catch (error) {
					// Skip files that can't be read
				}
			}
		} catch (error) {
			// Collection might not exist
			warnings.push({
				type: 'warning',
				category: 'reference',
				message: `Could not validate references in "${collection}"`,
				suggestion: 'Ensure blog collection exists',
			});
		}
	}

	return { errors, warnings, totalReferences };
}

async function validateCitations(
	allMedia: Map<string, any>
): Promise<ValidationError[]> {
	const warnings: ValidationError[] = [];

	for (const [id, media] of allMedia) {
		const { data } = media;

		if (data.citationId) {
			// Check if citation exists
			// Note: This is a simplified check. In production, you'd query the citation system
			const usedInPosts = [
				...(data.usedIn?.blogPosts || []),
				...(data.usedIn?.presentations || []),
			];

			if (usedInPosts.length === 0) {
				warnings.push({
					type: 'warning',
					category: 'citation',
					message: `Media has citation "${data.citationId}" but is not used anywhere`,
					location: `media:${id}`,
					suggestion: 'Remove citationId or add media to a blog post',
				});
			}
		}
	}

	return warnings;
}

async function findOrphanedMedia(
	allMedia: Map<string, any>
): Promise<ValidationError[]> {
	const warnings: ValidationError[] = [];

	for (const [id, media] of allMedia) {
		const { data } = media;

		const blogPosts = data.usedIn?.blogPosts || [];
		const presentations = data.usedIn?.presentations || [];

		if (blogPosts.length === 0 && presentations.length === 0) {
			warnings.push({
				type: 'warning',
				category: 'orphan',
				message: `Orphaned media (not referenced anywhere)`,
				location: `media:${id}`,
				suggestion: 'Add to a blog post/presentation or remove if unused',
			});
		}
	}

	return warnings;
}

function displayValidationReport(report: ValidationReport, verbose: boolean) {
	const { errors, warnings, stats } = report;

	// Display statistics
	console.log(chalk.bold('📊 Statistics:'));
	console.log(chalk.gray(`  Total media assets: ${stats.totalMedia}`));
	console.log(chalk.gray(`  Total references: ${stats.totalReferences}`));
	console.log(chalk.gray(`  Orphaned media: ${stats.orphanedMedia}`));
	console.log(chalk.gray(`  Missing references: ${stats.missingReferences}`));
	console.log(chalk.gray(`  Accessibility issues: ${stats.accessibilityIssues}`));
	console.log(chalk.gray(`  Citation issues: ${stats.citationIssues}`));
	console.log('');

	// Display errors
	if (errors.length > 0) {
		console.log(chalk.red.bold(`❌ Errors (${errors.length}):\n`));

		errors.forEach((error, index) => {
			console.log(chalk.red(`  ${index + 1}. [${error.category}] ${error.message}`));
			if (error.location) {
				console.log(chalk.gray(`     Location: ${error.location}`));
			}
			if (error.suggestion && verbose) {
				console.log(chalk.yellow(`     💡 ${error.suggestion}`));
			}
			console.log('');
		});
	}

	// Display warnings
	if (warnings.length > 0) {
		console.log(chalk.yellow.bold(`⚠️  Warnings (${warnings.length}):\n`));

		const displayWarnings = verbose ? warnings : warnings.slice(0, 10);

		displayWarnings.forEach((warning, index) => {
			console.log(chalk.yellow(`  ${index + 1}. [${warning.category}] ${warning.message}`));
			if (warning.location) {
				console.log(chalk.gray(`     Location: ${warning.location}`));
			}
			if (warning.suggestion && verbose) {
				console.log(chalk.cyan(`     💡 ${warning.suggestion}`));
			}
			console.log('');
		});

		if (!verbose && warnings.length > 10) {
			console.log(chalk.gray(`  ... and ${warnings.length - 10} more warnings\n`));
		}
	}

	// Summary
	if (errors.length === 0 && warnings.length === 0) {
		console.log(chalk.green.bold('✨ All media references are valid!\n'));
	} else if (errors.length === 0) {
		console.log(chalk.yellow(`⚠️  Found ${warnings.length} warning(s)\n`));
	} else {
		console.log(chalk.red(`❌ Found ${errors.length} error(s) and ${warnings.length} warning(s)\n`));
	}
}

// Export default
export default validateMediaReferences;
