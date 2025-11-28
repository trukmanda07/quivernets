# Media Asset Architecture - Quick Reference

**Version**: 1.0
**Date**: 2025-11-27
**Full Plan**: See `/home/dhafin/Documents/Projects/blog/quiverlearn/docs/architecture/media-asset-architecture-plan.md`

## TL;DR

You have **3 architectural options** for handling images in your blog/presentation platform:

| Option | Time | Complexity | Best For |
|--------|------|------------|----------|
| **Option 1: Minimal DDD** | 7 days | LOW | Quick wins, small teams, simple needs |
| **Option 2: Full Domain Model** | 12 days | HIGH | Enterprise, long-term, large scale |
| **Option 3: Hybrid Content Collection** | 5.5 days | MEDIUM | Educational platforms, balanced approach |

**Recommended: Option 3** for QuiverLearn

---

## Option 1: Minimal DDD Approach

**Core Idea**: Add images to blog post frontmatter, validate with Zod, use Astro's Image API.

### Usage Example

```mdx
---
title: "My Blog Post"

images:
  - id: "diagram-1"
    src: "/blog/my-post/diagram.png"
    alt: "Description of diagram"
    caption: "Figure 1: The diagram"
    format: "png"
    citationId: "source-2025"
---

import BlogImage from '../../components/media/BlogImage.astro';

<BlogImage id="diagram-1" />
```

### Pros & Cons

✅ **Pros**: Fast (7 days), simple, type-safe, Astro-native
❌ **Cons**: Can't query "all images", manual ID management, verbose frontmatter

### File Structure

```
/src/
  assets/images/
    blog/my-post/diagram.png
  components/media/BlogImage.astro
  domain/media/MediaAsset.ts (value object)
  content/blog-en/my-post.mdx
```

---

## Option 2: Full Domain Model (Complete DDD)

**Core Idea**: Treat media as first-class entities with repositories, services, full lifecycle.

### Architecture

```
Domain Layer:
  - MediaAsset (entity with identity)
  - MediaAssetId (value object)
  - MediaAssetRepository (interface)

Infrastructure:
  - FileSystemMediaAssetRepository (implementation)

Service Layer:
  - MediaAssetService (orchestration, validation)
```

### Usage Example

```typescript
// Query media programmatically
const mediaRepo = new FileSystemMediaAssetRepository();
const blogMedia = await mediaRepo.findByBlogPost('my-post', 'en');
const orphaned = await mediaRepo.findOrphaned();

// Rich domain behavior
const asset = await mediaRepo.findById(new MediaAssetId('blog-my-post-diagram-1'));
asset.recordUsage();
asset.addTag('mathematics');
await mediaRepo.save(asset);
```

### Pros & Cons

✅ **Pros**: Rich querying, lifecycle management, maximum flexibility, future-proof
❌ **Cons**: Complex (12 days), steep learning curve, metadata file overhead

### File Structure

```
/src/
  domain/media/
    MediaAsset.ts (entity)
    MediaAssetId.ts (value object)
    MediaAssetRepository.ts (interface)
  infrastructure/media/
    FileSystemMediaAssetRepository.ts
  services/media/
    MediaAssetService.ts
  assets/images/
    blog/my-post/
      diagram.png
      diagram.meta.json (metadata)
```

---

## Option 3: Hybrid Content Collection (RECOMMENDED)

**Core Idea**: Treat media as content collections (like blog posts), leverage Astro's content API.

### Usage Example

**Media Entry** (`/src/content/media-universal/mathematics/diagram.mdx`):

```mdx
---
id: "permutations-3"
asset: "./permutations-3.png"
title: "Three Ball Permutations"
alt: "Diagram showing 6 permutations of balls A, B, C"
caption: "All possible orderings - 3! = 6 permutations"

type: "diagram"
category: "mathematics"
tags: ["combinatorics", "probability"]

language: "universal"
usedIn:
  blogPosts: ["bayesian-dc"]
  presentations: []

format: "png"
width: 800
height: 600

createdAt: 2025-11-27
status: "active"
---

## Description
Educational diagram showing permutation concepts...
```

**In Blog Post**:

```mdx
import MediaImage from '../../components/media/MediaImage.astro';

<MediaImage id="permutations-3" language="universal" />
```

### Pros & Cons

✅ **Pros**: Fastest (5.5 days), queryable, self-documenting, content-creator friendly
❌ **Cons**: Manual `usedIn` tracking, MDX overhead per image, three collections

### File Structure

```
/src/content/
  media-universal/
    mathematics/
      permutations-3.mdx
      permutations-3.png
  media-en/
    diagrams/
      bayesian-en.mdx
      bayesian-en.png
  media-id/
    diagrams/
      bayesian-id.mdx
      bayesian-id.png
```

---

## Comparison Table

| Feature | Option 1 | Option 2 | Option 3 |
|---------|----------|----------|----------|
| **Implementation Time** | 7 days | 12 days | 5.5 days |
| **Complexity** | LOW | HIGH | MEDIUM |
| **Type Safety** | HIGH | VERY HIGH | HIGH |
| **Can Query All Images** | ❌ | ✅ | ✅ |
| **Can Find Orphaned Images** | ❌ | ✅ | ✅ |
| **Can Track Usage** | ❌ | ✅ | ⚠️ (manual) |
| **Build-Time Validation** | ✅ | ✅ | ✅ |
| **Accessibility Enforcement** | ✅ | ✅ | ✅ |
| **Citation Integration** | ✅ | ✅ | ✅ |
| **Multilingual Support** | ✅ | ✅ | ✅ |
| **Content Creator UX** | GOOD | COMPLEX | EXCELLENT |
| **Scalability** | 500 posts | 10K+ assets | 5K assets |
| **DDD Alignment** | PARTIAL | FULL | MINIMAL |
| **Future-Proofing** | MEDIUM | EXCELLENT | HIGH |

---

## Decision Guide

### Choose Option 1 if you want:
- ✅ Quick implementation (1 week)
- ✅ Simple, straightforward code
- ✅ Minimal learning curve
- ✅ Small to medium scale (< 500 posts)

### Choose Option 2 if you need:
- ✅ Rich querying and analytics
- ✅ Maximum architectural flexibility
- ✅ Large scale (1000+ posts)
- ✅ Advanced features (versioning, CDN migration)

### Choose Option 3 if you want:
- ✅ Fastest implementation (< 6 days)
- ✅ Self-documenting media assets
- ✅ Content creator-friendly workflow
- ✅ **Educational platform focus** ← QuiverLearn!
- ✅ Balanced structure without complexity

---

## Recommendation for QuiverLearn

**Go with Option 3 (Hybrid Content Collection)**

### Why?

1. **Educational Focus**: Media collections allow rich documentation per image (perfect for teaching)
2. **Timeline**: Fastest option (5.5 days vs 7-12 days)
3. **Familiar Pattern**: You already use content collections for blogs
4. **Multilingual**: Universal/en/id split matches your blog structure
5. **Collaboration**: Content creators can manage media metadata in familiar MDX format
6. **Future Migration**: If you outgrow this, metadata in MDX makes migration to Option 2 easier

### Implementation Timeline

**Week 1**: Core implementation
- Day 1-2: Set up media collections and schema
- Day 3: Build MediaCollectionService
- Day 4: Create MediaImage component
- Day 5: Testing and integration

**Week 2**: Polish
- Migration scripts for existing images
- Documentation for content creators
- Build validation

---

## Key Files to Create

### Option 3 (Recommended)

1. **Schema** (`/src/content.config.ts`):
   ```typescript
   const mediaCollectionSchema = ({ image }) => z.object({
     id: z.string(),
     asset: image(),
     alt: z.string(),
     // ... full schema in main document
   });
   ```

2. **Service** (`/src/services/media/MediaCollectionService.ts`):
   ```typescript
   export class MediaCollectionService {
     static async getMediaById(id, language) { /* ... */ }
     static async getMediaForBlogPost(slug, language) { /* ... */ }
     static async findOrphanedMedia() { /* ... */ }
   }
   ```

3. **Component** (`/src/components/media/MediaImage.astro`):
   ```astro
   ---
   import { Image } from 'astro:assets';
   const media = await MediaCollectionService.getMediaById(id);
   ---
   <figure>
     <Image src={media.data.asset} alt={media.data.alt} />
   </figure>
   ```

---

## Migration Script Example

```typescript
// /scripts/migrate-images.ts
async function migrateImage(imagePath: string) {
  const metadata = await getImageMetadata(imagePath);
  const details = await promptForImageDetails();

  const mdx = `---
id: "${details.id}"
asset: "./${path.basename(imagePath)}"
alt: "${details.alt}"
# ... rest of frontmatter
---

## Description
${details.description}
`;

  await fs.writeFile(outputPath, mdx);
}
```

---

## Build Validation

Add to `astro.config.mjs`:

```typescript
import { validateMediaReferences } from './plugins/validate-media';

export default defineConfig({
  vite: {
    plugins: [
      validateMediaReferences(), // Fails build if images missing or inaccessible
    ],
  },
});
```

---

## Common Questions

### Q: Can I use the same image in blog and presentation?

**Option 1**: Need to duplicate in frontmatter
**Option 2**: Yes, single asset referenced by both
**Option 3**: Yes, reference same media collection entry

### Q: How do I handle images with text that needs translation?

**Option 1**: Separate image files, separate frontmatter entries
**Option 2**: Tag-based filtering, single repository
**Option 3**: Separate collections (`media-en`, `media-id`)

### Q: What if I want to move to a CDN later?

**Option 1**: Update component to use CDN URLs
**Option 2**: Change repository implementation (infrastructure layer)
**Option 3**: Update service to generate CDN URLs

### Q: How are accessibility violations caught?

**All Options**:
- Zod schema validation at build time
- Component validation at render time
- Build fails if alt text missing for non-decorative images

---

## Next Steps

1. ✅ Read full plan: `/home/dhafin/Documents/Projects/blog/quiverlearn/docs/architecture/media-asset-architecture-plan.md`
2. 📋 Decide which option fits your priorities
3. 🎯 Start with a pilot (5-10 images)
4. 🚀 Full rollout once validated

---

## Getting Help

- **Full Documentation**: See main architecture plan document
- **Code Examples**: Check Appendix A1-A2 in main document
- **Trade-offs**: Detailed analysis in main document sections
- **Risk Assessment**: Each option has detailed risk analysis

---

**Choose wisely, implement confidently!** 🚀
