# Image Migration Workflow Guide

This guide explains how to migrate existing images to the media collection system.

## Overview

The migration toolset provides:
- **Automated metadata extraction** (dimensions, file size, format)
- **Interactive prompts** for required fields (alt text, title, etc.)
- **Batch processing** for multiple images
- **Dry-run mode** for preview before committing
- **Validation** to ensure WCAG compliance

## Prerequisites

```bash
# Ensure dependencies are installed
npm install
```

## Migration Tool

### Quick Start

```bash
# Migrate a single image (interactive)
npm run migrate:images
```

### Single Image Migration

1. **Run the migration tool**:
   ```bash
   npm run migrate:images
   ```

2. **Select mode**: Choose "Single image"

3. **Provide image path**:
   ```
   Path to image file: ./public/images/diagram.png
   ```

4. **Answer prompts**:
   - **ID**: Unique identifier (auto-suggested from filename)
   - **Title**: Descriptive title for management
   - **Alt text**: Accessibility description (min 10 chars, descriptive)
   - **Caption**: Optional caption shown below image
   - **Type**: diagram, illustration, photo, screenshot, decorative
   - **Category**: mathematics, programming, etc.
   - **Tags**: Comma-separated tags
   - **Language**: universal, en, or id
   - **Description**: For MDX body
   - **License**: Optional (CC0, CC-BY, etc.)

5. **Review migration plan**:
   ```
   📝 Migration Plan:
     Source: ./public/images/diagram.png
     Collection: media-universal
     Category: mathematics
     MDX: src/content/media-universal/mathematics/diagram-name.mdx
     Image: src/content/media-universal/mathematics/diagram.png
   ```

6. **Confirm**: Files are created automatically

### Batch Migration

1. **Run the tool**: `npm run migrate:images`

2. **Select mode**: Choose "Batch"

3. **Provide glob pattern**:
   ```
   Glob pattern: public/images/**/*.{png,jpg,jpeg,webp}
   ```

4. **Enable/disable dry run**:
   - Dry run = preview only, no files created
   - Live run = creates files

5. **Process each image** with interactive prompts

### Example Session

```bash
$ npm run migrate:images

🖼️  Image Migration Tool

? Select migration mode: Single image
? Path to image file: ./public/images/bayesian-permutations.png
? Dry run (preview only)? No

📸 Image Analysis:
  File: bayesian-permutations.png
  Size: 127.45 KB
  Dimensions: 800x600 (4:3)
  Format: png

? Media ID: bayesian-permutations-3-balls
? Title: Three Ball Permutations Diagram
? Alt text: Diagram showing all 6 permutations of 3 colored balls labeled A, B, and C
? Caption: All possible orderings of 3 balls - there are 3! = 6 permutations
? Image type: Diagram
? Category: mathematics
? Tags: probability, combinatorics, permutations
? Language: Universal
? Description: Educational diagram illustrating permutation fundamentals
? License: Fair Use

📝 Migration Plan:
  Source: ./public/images/bayesian-permutations.png
  Collection: media-universal
  Category: mathematics
  MDX: src/content/media-universal/mathematics/bayesian-permutations-3-balls.mdx
  Image: src/content/media-universal/mathematics/bayesian-permutations-3-balls.png

✅ Migration complete!
  Created: src/content/media-universal/mathematics/bayesian-permutations-3-balls.mdx
  Copied: src/content/media-universal/mathematics/bayesian-permutations-3-balls.png
```

## Manual Migration

If you prefer manual migration:

### Step 1: Copy Template

```bash
cp src/content/media-universal/mathematics/.template.mdx \
   src/content/media-universal/your-category/your-image.mdx
```

### Step 2: Edit MDX File

Uncomment the frontmatter and fill in all fields:

```mdx
---
id: "your-image-id"
asset: "./your-image.png"
title: "Your Image Title"
alt: "Detailed accessibility description"

type: "diagram"
category: "your-category"
tags: ["tag1", "tag2"]

language: "universal"
format: "png"
width: 800
height: 600

createdAt: 2025-11-28
---

## Description
Your description here.
```

### Step 3: Copy Image

```bash
cp /path/to/original/image.png \
   src/content/media-universal/your-category/your-image.png
```

## Best Practices

### Alt Text Guidelines

✅ **Good alt text**:
- "Diagram showing all 6 permutations of 3 colored balls labeled A, B, and C"
- "Screenshot of VS Code editor with syntax highlighting enabled"
- "Graph comparing linear vs exponential growth over time"

❌ **Bad alt text**:
- "image"
- "diagram"
- "picture1"
- "" (empty, unless decorative)

### Image Organization

**Universal Collection** (`media-universal/`):
- Diagrams without text
- Mathematical notation
- Code syntax examples
- Universal symbols

**Language-Specific** (`media-en/`, `media-id/`):
- Diagrams with English/Indonesian labels
- Screenshots with UI text
- Infographics with text content

### Categories

Organize by topic:
- `mathematics/` - Math diagrams, equations
- `programming/` - Code examples, architecture diagrams
- `data-science/` - Data visualizations, ML diagrams
- `general/` - Miscellaneous

### Tags

Use lowercase, descriptive tags:
- `["probability", "bayesian", "statistics"]`
- `["react", "hooks", "components"]`
- `["machine-learning", "neural-networks"]`

## Validation

### Pre-Migration Checklist

- [ ] Image format is supported (png, jpg, jpeg, webp, avif, svg)
- [ ] Image is optimized (preferably <500KB)
- [ ] You have descriptive alt text ready
- [ ] You know the correct language (universal/en/id)
- [ ] Category is clear

### Post-Migration Validation

```bash
# Build to check for errors
npm run build

# Run tests
npm test
```

If you see errors:
- **"Alt text required"**: Add descriptive alt text or mark as decorative
- **"Media asset not found"**: Check asset path is relative to MDX file
- **"Invalid format"**: Ensure format field matches actual file format

## Troubleshooting

### Issue: "Image file not found"

**Solution**: Check the file path is absolute or relative to project root

```bash
# Use absolute path
/home/user/project/public/images/diagram.png

# Or relative from project root
./public/images/diagram.png
```

### Issue: "Module not found: sharp"

**Solution**: Install dependencies

```bash
npm install
```

### Issue: "Alt text too short"

**Solution**: Provide descriptive alt text (minimum 10 characters)

Instead of: "diagram"
Use: "Flowchart showing user authentication process with OAuth"

### Issue: Migration tool crashes

**Solution**: Check Node.js version

```bash
node --version  # Should be 18+ or 20+
```

If on Node 21.x, the warnings are safe to ignore.

## Migrating from Obsidian

If you have Obsidian markdown with embedded images:

### Obsidian Format

```markdown
![[image.png]]
```

### Converted Format

```mdx
<MediaImage id="image-id" />
```

### Process

1. **Extract images** from Obsidian vault
2. **Run migration tool** on each image
3. **Update blog posts** to use `<MediaImage>` component
4. **Update usedIn field** in media entries

Example:

```bash
# 1. Copy images from Obsidian vault
cp ~/Obsidian/MyVault/Images/*.png ./public/images/

# 2. Migrate images
npm run migrate:images

# 3. Manually update blog posts
# Replace: ![[diagram.png]]
# With: <MediaImage id="diagram" />

# 4. Update media entry frontmatter
# usedIn:
#   blogPosts: ["your-post-slug"]
```

## Bulk Operations

### Find All Images

```bash
# Find all PNG images
find public/images -name "*.png"

# Find all images (multiple formats)
find public/images -type f \( -name "*.png" -o -name "*.jpg" -o -name "*.webp" \)
```

### Batch Convert

```bash
# Use glob pattern in migration tool
npm run migrate:images

# Select: Batch mode
# Pattern: public/images/**/*.png
```

### Dry Run First

Always test with dry run before live migration:

1. Select "Batch mode"
2. Enable "Dry run"
3. Review all prompts and plans
4. Re-run without dry run to commit

## Advanced Usage

### Custom Scripts

You can import utilities directly:

```typescript
import { analyzeImage } from './scripts/utils/imageMetadata';
import { generateMediaMDX } from './scripts/utils/obsidianConverter';

const analysis = await analyzeImage('./path/to/image.png');
const mdx = generateMediaMDX({
  id: 'my-image',
  assetPath: './image.png',
  title: 'My Image',
  alt: 'Description',
  format: analysis.format,
  width: analysis.width,
  height: analysis.height,
  fileSize: analysis.fileSize,
});
```

### Integration with CI/CD

Add validation to CI:

```yaml
# .github/workflows/validate.yml
- name: Validate media references
  run: npm run build
```

Build will fail if:
- Alt text is missing for non-decorative images
- Image files are missing
- Format doesn't match file extension

## Statistics

After migration, check statistics:

```typescript
import { MediaCollectionService } from '@services/media/MediaCollectionService';

const stats = await MediaCollectionService.getStatistics();
console.log(`Total media: ${stats.total}`);
console.log(`By language:`, stats.byLanguage);
console.log(`Orphaned: ${stats.orphaned}`);
```

## Next Steps

After migration:

1. **Verify build**: `npm run build`
2. **Check accessibility**: Review alt text quality
3. **Update blog posts**: Replace old image syntax with `<MediaImage>`
4. **Update usedIn fields**: Track which posts use which images
5. **Run orphan detection**: Find unused images

```typescript
const orphaned = await MediaCollectionService.findOrphanedMedia();
console.log('Orphaned images:', orphaned.map(m => m.data.id));
```

## Support

- **Documentation**: `docs/media-usage-guide.md`
- **Quick Reference**: `docs/media-quick-reference.md`
- **Examples**: `src/content/media-universal/mathematics/.template.mdx`
