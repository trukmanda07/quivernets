# Media Asset Management - Usage Guide

This guide explains how to use the media collection system in QuiverLearn.

## Overview

The media collection system provides:
- ✅ **Type-safe** media management with Zod validation
- ✅ **Accessibility** enforcement (WCAG 2.1 Level A)
- ✅ **Multilingual** support (English, Indonesian, Universal)
- ✅ **Citation** integration
- ✅ **Responsive** images with automatic optimization

## Directory Structure

```
/src/content/
  media-universal/          # Language-neutral images (diagrams without text)
    mathematics/
      diagram-1.mdx
      diagram-1.png
    programming/
      flowchart-1.mdx
      flowchart-1.png

  media-en/                 # English-specific images (diagrams with English text)
    diagrams/
      bayesian-update-en.mdx
      bayesian-update-en.png

  media-id/                 # Indonesian-specific images
    diagrams/
      bayesian-update-id.mdx
      bayesian-update-id.png
```

## Creating a Media Entry

### Step 1: Add Your Image File

Place your image in the appropriate collection directory:
- Use `media-universal/` for language-neutral images
- Use `media-en/` for English-specific images
- Use `media-id/` for Indonesian-specific images

### Step 2: Create the MDX Metadata File

Create a `.mdx` file with the same name as your image:

```mdx
---
# /src/content/media-universal/mathematics/permutations-3-balls.mdx

id: "permutations-3-balls"
asset: "./permutations-3-balls.png"
title: "Three Ball Permutations Diagram"
alt: "Diagram showing all 6 permutations of 3 colored balls labeled A, B, and C arranged in different orders"
caption: "All possible orderings of 3 balls - there are 3! = 6 permutations"

type: "diagram"
category: "mathematics"
tags: ["combinatorics", "permutations", "probability"]

language: "universal"
usedIn:
  blogPosts: ["bayesian-proof-dc-dark-legion"]
  presentations: ["bayesian-thinking-intro"]

citationId: "dc-dark-legion-2025"  # Optional: reference to citation
license: "Fair Use"                # Optional: CC0, CC-BY, CC-BY-SA, All Rights Reserved, Fair Use

format: "png"
width: 800
height: 600
fileSize: 45320

createdAt: 2025-11-27
status: "active"
---

## Description

This diagram illustrates the fundamental concept of permutations using a simple example of 3 colored balls (A, B, C).

## Educational Context

Used to teach:
- Basic combinatorics
- Permutation counting
- Probability calculations
```

## Required Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier (kebab-case) |
| `asset` | image | Relative path to image file |
| `title` | string | Descriptive title for management |
| `alt` | string | Alt text for accessibility (required for non-decorative) |
| `format` | enum | Image format: png, jpg, jpeg, webp, avif, svg |
| `createdAt` | date | Creation date |

## Optional Fields

| Field | Type | Description |
|-------|------|-------------|
| `caption` | string | Image caption displayed below image |
| `type` | enum | illustration, diagram, photo, screenshot, decorative |
| `category` | string | Category for organization (e.g., mathematics) |
| `tags` | array | Tags for searching |
| `language` | enum | en, id, universal (default: universal) |
| `usedIn.blogPosts` | array | Slugs of blog posts using this image |
| `usedIn.presentations` | array | Slugs of presentations using this image |
| `citationId` | string | Reference to citation entry |
| `credit` | string | Simple attribution if no full citation |
| `license` | enum | CC0, CC-BY, CC-BY-SA, All Rights Reserved, Fair Use |
| `width` | number | Image width in pixels |
| `height` | number | Image height in pixels |
| `fileSize` | number | File size in bytes |
| `status` | enum | active, archived, deprecated (default: active) |

## Using Media in Blog Posts

### Import the Component

```mdx
---
title: "Your Blog Post"
# ... other frontmatter
---

import MediaImage from '../../components/media/MediaImage.astro';

## Your Content

<MediaImage id="permutations-3-balls" language="universal" />

More content here...

<MediaImage id="bayesian-update" language="en" />
```

### Component Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `id` | string | required | Media asset ID |
| `language` | 'en' \| 'id' \| 'universal' | 'universal' | Which collection to search |
| `class` | string | - | Additional CSS classes |
| `loading` | 'lazy' \| 'eager' | 'lazy' | Image loading strategy |
| `sizes` | string | - | Responsive image sizes |

## Accessibility Guidelines

### Non-Decorative Images

**Required:** Descriptive alt text

```yaml
type: "diagram"
alt: "Diagram showing all 6 permutations of 3 colored balls labeled A, B, and C"
```

**Bad Alt Text:**
- "image"
- "picture"
- "diagram"
- Generic terms without context

**Good Alt Text:**
- Describes what the image shows
- Includes key information visible in the image
- Helps users understand the content without seeing it

### Decorative Images

**Required:** Empty alt text

```yaml
type: "decorative"
alt: ""
```

## Working with Citations

If your image requires attribution:

1. **Create a citation entry** in your blog post frontmatter:

```yaml
citations:
  - id: "dc-dark-legion-2025"
    title: "DC Dark Legion Game Event"
    type: "other"
    year: 2025
    url: "https://example.com/dc-event"
```

2. **Reference it in your media entry**:

```yaml
citationId: "dc-dark-legion-2025"
```

3. The citation will automatically appear in the image caption.

## Querying Media Assets

### In Service Layer

```typescript
import { MediaCollectionService } from '@services/media/MediaCollectionService';

// Get specific media
const media = await MediaCollectionService.getMediaById('permutations-3-balls', 'universal');

// Find media by tag
const mathImages = await MediaCollectionService.findByTag('mathematics');

// Find media by category
const diagrams = await MediaCollectionService.findByCategory('mathematics');

// Find orphaned media (not referenced anywhere)
const orphaned = await MediaCollectionService.findOrphanedMedia();

// Validate accessibility
const { valid, invalid } = await MediaCollectionService.validateAccessibility();

// Get statistics
const stats = await MediaCollectionService.getStatistics();
```

## Best Practices

### 1. Naming Conventions

- **IDs**: Use kebab-case: `permutations-3-balls`
- **Files**: Match the ID: `permutations-3-balls.png` + `permutations-3-balls.mdx`
- **Categories**: Use lowercase: `mathematics`, `programming`
- **Tags**: Use lowercase: `combinatorics`, `probability`

### 2. Organization

- Group related images in the same directory
- Use categories to organize by topic
- Use tags for cross-cutting concerns

### 3. Image Optimization

- **Format**: Use WebP or AVIF for best compression
- **Size**: Keep images under 500KB when possible
- **Dimensions**: Provide width and height for better layout

### 4. Accessibility

- Always provide meaningful alt text
- Use `type: "decorative"` only for purely decorative images
- Test with screen readers if possible

### 5. Maintenance

- Keep `usedIn` field updated when adding/removing references
- Run orphan detection periodically
- Archive old media instead of deleting

## Troubleshooting

### "Media asset not found" Error

- Check that the `id` matches exactly (case-sensitive)
- Verify the media file exists in the correct collection
- Check the `language` parameter matches the collection

### Build Fails with "Alt text required"

- Non-decorative images must have alt text
- Either add descriptive alt text or change type to "decorative"

### Citation Not Showing

- Verify the `citationId` matches a citation entry
- Check that the citation exists in the blog post frontmatter
- Ensure citation has required fields (title, year, etc.)

### Image Not Displaying

- Check that the `asset` path is correct (relative to MDX file)
- Verify the image file exists in the directory
- Check file format matches the `format` field

## Migration from Obsidian

Coming soon: Script to convert Obsidian markdown images to media collection entries.

## Examples

See `src/content/media-universal/mathematics/sample-diagram.mdx` for a complete example.

## Support

For issues or questions:
1. Check this guide
2. Review existing media entries for examples
3. Check the test files in `tests/unit/services/media/`
