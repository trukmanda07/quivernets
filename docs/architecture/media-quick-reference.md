# Media System - Quick Reference

## 🚀 Quick Start

### 1. Add Image + Metadata

```bash
# Create directory for your category
mkdir -p src/content/media-universal/your-category

# Add your image
cp your-image.png src/content/media-universal/your-category/

# Create MDX file (same name as image)
touch src/content/media-universal/your-category/your-image.mdx
```

### 2. Minimal MDX Template

```mdx
---
id: "your-image-id"
asset: "./your-image.png"
title: "Descriptive Title"
alt: "Detailed description of what the image shows"

type: "diagram"
format: "png"
language: "universal"

createdAt: 2025-11-28
---

## Description
Brief description here.
```

### 3. Use in Blog Post

```mdx
import MediaImage from '../../components/media/MediaImage.astro';

<MediaImage id="your-image-id" />
```

## 📋 Field Reference

### Required
```yaml
id: "unique-kebab-case-id"
asset: "./relative-path.png"
title: "Management Title"
alt: "Accessibility description"
format: "png"  # png, jpg, jpeg, webp, avif, svg
createdAt: 2025-11-28
```

### Common Optional
```yaml
caption: "Caption shown below image"
type: "diagram"  # illustration, diagram, photo, screenshot, decorative
category: "mathematics"
tags: ["tag1", "tag2"]
language: "universal"  # universal, en, id
usedIn:
  blogPosts: ["post-slug"]
  presentations: ["presentation-slug"]
```

## 🎨 MediaImage Component Props

```astro
<MediaImage
  id="your-image-id"           {/* Required */}
  language="universal"          {/* Optional: en, id, universal */}
  class="custom-class"         {/* Optional */}
  loading="lazy"               {/* Optional: lazy, eager */}
  sizes="(max-width: 768px) 100vw, 50vw"  {/* Optional */}
/>
```

## 🔍 Service Methods

```typescript
import { MediaCollectionService } from '@services/media/MediaCollectionService';

// Get specific media
await MediaCollectionService.getMediaById('image-id', 'en');

// Find by tag
await MediaCollectionService.findByTag('mathematics');

// Find by category
await MediaCollectionService.findByCategory('programming');

// Find unused media
await MediaCollectionService.findOrphanedMedia();

// Validate accessibility
await MediaCollectionService.validateAccessibility();

// Get statistics
await MediaCollectionService.getStatistics();
```

## ✅ Accessibility Checklist

### Non-Decorative Images
- ✅ Has descriptive alt text (>5 words)
- ✅ Alt describes content, not just "image" or "diagram"
- ✅ Type is NOT "decorative"

### Decorative Images
- ✅ Type is "decorative"
- ✅ Alt is empty string `alt: ""`

## 📁 Directory Structure

```
media-universal/    # Language-neutral (e.g., math diagrams without text)
media-en/          # English-specific (e.g., diagrams with English labels)
media-id/          # Indonesian-specific (e.g., diagrams with Indonesian labels)
```

## 🏷️ Naming Conventions

- **IDs**: `kebab-case-format` (e.g., `permutations-3-balls`)
- **Files**: Match ID (e.g., `permutations-3-balls.png`)
- **Categories**: lowercase (e.g., `mathematics`, `programming`)
- **Tags**: lowercase array (e.g., `["probability", "bayesian"]`)

## 🔗 With Citations

```yaml
# In media entry
citationId: "smith2020"

# In blog post frontmatter
citations:
  - id: "smith2020"
    title: "Title Here"
    authors: ["John Smith"]
    year: 2020
```

## 🐛 Common Issues

| Issue | Solution |
|-------|----------|
| "Media not found" | Check ID spelling and language parameter |
| "Alt text required" | Add descriptive alt text or use `type: "decorative"` |
| Citation not showing | Verify citationId matches citation entry |
| Image not displaying | Check asset path is relative to MDX file |

## 📚 Full Documentation

See `docs/media-usage-guide.md` for complete documentation.
