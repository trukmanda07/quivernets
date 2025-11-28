# Media Asset Architecture - Comprehensive Technical Plan

**Document Version**: 1.0
**Date**: 2025-11-27
**Author**: Architecture Planning Team
**Status**: Proposal - Awaiting Decision

## Executive Summary

This document provides multiple architecture options for implementing proper media asset handling in the QuiverLearn blog/presentation platform. The analysis stems from requirements identified in `/home/dhafin/Documents/Projects/blog/quiverlearn/research/rendering-images-and-code.md`, where the architecture-challenger identified critical gaps in the initial proposal.

**Core Problem**: The system needs to handle images and Python code from Obsidian markdown notes while maintaining alignment with the existing Domain-Driven Design (DDD) architecture.

**Key Constraint**: The existing codebase has a mature DDD implementation (Phases 1-5 completed) with rich domain models for Presentation, Slide, Citation, and BlogPost. Any media solution must respect these patterns.

---

## Context Analysis

### Existing Architecture Strengths

1. **Rich Domain Models**: BlogPost, Presentation, Slide, and Citation classes with behavior and validation
2. **Repository Pattern**: Clean separation between domain and infrastructure (e.g., FrontmatterCitationRepository)
3. **Service Layer**: PresentationService, CitationService for orchestration
4. **Type Safety**: Zod schemas for content validation
5. **Multilingual Support**: Separate collections for English (`blog-en`) and Indonesian (`blog-id`)
6. **Academic Features**: Citation system with multiple formats (APA, MLA, Chicago, IEEE)

### Current Gaps

1. **No Media Domain Model**: Images are just strings in MDX/HTML
2. **No Repository for Media**: Direct file system coupling in components
3. **No Validation**: Missing alt text, broken image references caught only at runtime
4. **Inconsistent Formats**: Blog uses MDX components, presentations use raw HTML
5. **No Accessibility Enforcement**: Alt text is optional, no WCAG validation
6. **No Citation for Images**: Can't attribute image sources properly
7. **Manual Migration**: No tooling for Obsidian → MDX conversion

---

## Architecture Options

We present three distinct architectural approaches, each with different trade-offs:

### Option 1: Minimal DDD Approach (Pragmatic Integration)
### Option 2: Full Domain Model (Complete DDD)
### Option 3: Hybrid Content Collection (Astro-Native)

---

## Option 1: Minimal DDD Approach (Pragmatic Integration)

**Philosophy**: Introduce minimal domain modeling while leveraging Astro's built-in features. Focus on validation and type safety without heavy architectural overhead.

### Architecture Design

#### 1.1 Domain Layer

**MediaAsset Value Object** (not an entity - no lifecycle, no repository):

```typescript
// /src/domain/media/MediaAsset.ts

export type MediaFormat = 'png' | 'jpg' | 'jpeg' | 'webp' | 'avif' | 'svg';
export type MediaPurpose = 'illustration' | 'diagram' | 'photo' | 'decorative';

export interface MediaAssetData {
  src: string;
  alt: string;
  caption?: string;
  format: MediaFormat;
  purpose?: MediaPurpose;
  citationId?: string; // Reference to Citation.id
  width?: number;
  height?: number;
}

/**
 * Lightweight value object for media validation
 * No persistence logic - just validation and behavior
 */
export class MediaAsset {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
  readonly format: MediaFormat;
  readonly purpose: MediaPurpose;
  readonly citationId?: string;
  readonly width?: number;
  readonly height?: number;

  constructor(data: MediaAssetData) {
    this.validate(data);

    this.src = data.src;
    this.alt = data.alt;
    this.caption = data.caption;
    this.format = data.format;
    this.purpose = data.purpose || 'illustration';
    this.citationId = data.citationId;
    this.width = data.width;
    this.height = data.height;
  }

  private validate(data: MediaAssetData): void {
    // Accessibility validation
    if (!this.isDecorative(data) && (!data.alt || data.alt.trim().length === 0)) {
      throw new Error('MediaAsset: Non-decorative images must have alt text for accessibility (WCAG 2.1 Level A)');
    }

    if (this.isDecorative(data) && data.alt && data.alt.trim().length > 0) {
      console.warn('MediaAsset: Decorative images should have empty alt text');
    }

    // Format validation
    const validFormats: MediaFormat[] = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg'];
    if (data.format && !validFormats.includes(data.format)) {
      throw new Error(`MediaAsset: Invalid format "${data.format}". Must be one of: ${validFormats.join(', ')}`);
    }

    // Dimension validation
    if (data.width !== undefined && data.width <= 0) {
      throw new Error('MediaAsset: Width must be positive');
    }
    if (data.height !== undefined && data.height <= 0) {
      throw new Error('MediaAsset: Height must be positive');
    }
  }

  private isDecorative(data: MediaAssetData): boolean {
    return data.purpose === 'decorative';
  }

  /**
   * Check if this image requires citation
   */
  requiresCitation(): boolean {
    return this.citationId !== undefined && this.citationId.length > 0;
  }

  /**
   * Check if image has meaningful alt text
   */
  hasAccessibleAltText(): boolean {
    if (this.purpose === 'decorative') return true; // Empty alt is correct

    const badAltTexts = ['image', 'picture', 'photo', 'img', 'graphic'];
    const altLower = this.alt.toLowerCase().trim();

    // Alt text should be descriptive, not generic
    return altLower.length > 5 && !badAltTexts.includes(altLower);
  }

  /**
   * Get responsive image sizes (for srcset)
   */
  getResponsiveSizes(): number[] {
    if (!this.width) return [];
    return [320, 640, 960, 1280, 1920].filter(size => size <= this.width!);
  }

  toJSON(): MediaAssetData {
    return {
      src: this.src,
      alt: this.alt,
      caption: this.caption,
      format: this.format,
      purpose: this.purpose,
      citationId: this.citationId,
      width: this.width,
      height: this.height,
    };
  }
}
```

**No Repository** - Media assets are value objects embedded in BlogPost/Presentation aggregates. No separate persistence.

#### 1.2 Schema Integration

Extend existing Zod schemas to include media validation:

```typescript
// /src/content.config.ts - UPDATED

import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Media asset schema
const mediaAssetSchema = z.object({
  id: z.string().min(1, "Media asset ID required"),
  src: z.string().min(1, "Image source path required"),
  alt: z.string(), // Can be empty for decorative
  caption: z.string().optional(),
  format: z.enum(['png', 'jpg', 'jpeg', 'webp', 'avif', 'svg']),
  purpose: z.enum(['illustration', 'diagram', 'photo', 'decorative']).default('illustration'),
  citationId: z.string().optional(), // Links to citations array
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
}).refine(
  (data) => {
    // Accessibility validation: non-decorative images need alt text
    if (data.purpose !== 'decorative' && (!data.alt || data.alt.trim().length === 0)) {
      return false;
    }
    return true;
  },
  {
    message: "Non-decorative images must have alt text for accessibility (WCAG 2.1 Level A)",
  }
);

// Updated blog schema with inline images
const blogSchema = ({ image }: { image: any }) =>
  z.object({
    // ... existing fields
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    // ... more existing fields

    // NEW: Hero image (Astro's built-in image type)
    heroImage: image().optional(),

    // NEW: Inline images referenced in MDX content
    images: z.array(mediaAssetSchema).optional(),

    // Existing citations
    citations: z.array(citationSchema).optional(),
    citationFormat: z.enum(['apa', 'mla', 'chicago', 'ieee']).default('apa'),
  });
```

#### 1.3 Component Layer

**BlogImage Component** using Astro's Image API:

```astro
---
// /src/components/media/BlogImage.astro
import { Image } from 'astro:assets';
import type { ImageMetadata } from 'astro';

interface Props {
  id: string; // Reference to frontmatter images array
  class?: string;
  loading?: 'lazy' | 'eager';
  sizes?: string;
}

const { id, class: className, loading = 'lazy', sizes } = Astro.props;

// Get current page's frontmatter
const { frontmatter } = Astro.props;
const images = frontmatter?.images || [];

// Find the image data by ID
const imageData = images.find((img: any) => img.id === id);

if (!imageData) {
  throw new Error(`Image with id "${id}" not found in frontmatter`);
}

// Import the actual image file
const imageSrc = imageData.src;
let imageModule: ImageMetadata;

try {
  // Dynamic import of image based on src path
  const imageImports = import.meta.glob('/src/assets/images/**/*.{png,jpg,jpeg,webp,avif,svg}', { eager: true });
  const fullPath = `/src/assets/images${imageSrc}`;
  imageModule = (imageImports[fullPath] as any)?.default;

  if (!imageModule) {
    throw new Error(`Image file not found: ${fullPath}`);
  }
} catch (error) {
  console.error(`Failed to load image ${imageSrc}:`, error);
  throw error;
}

// Determine if we should show caption and citation
const showCaption = imageData.caption || imageData.citationId;
const citations = frontmatter?.citations || [];
const citation = imageData.citationId
  ? citations.find((c: any) => c.id === imageData.citationId)
  : undefined;
---

<figure class={`blog-image ${className || ''}`}>
  <Image
    src={imageModule}
    alt={imageData.alt}
    loading={loading}
    width={imageData.width}
    height={imageData.height}
    sizes={sizes}
    class="image"
  />

  {showCaption && (
    <figcaption class="caption">
      {imageData.caption && <span class="caption-text">{imageData.caption}</span>}

      {citation && (
        <cite class="image-citation">
          Source: {citation.title}
          {citation.authors && citation.authors.length > 0 && (
            <span> by {citation.authors.join(', ')}</span>
          )}
        </cite>
      )}
    </figcaption>
  )}
</figure>

<style>
  .blog-image {
    margin: 2rem auto;
    max-width: 100%;
  }

  .image {
    width: 100%;
    height: auto;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .caption {
    margin-top: 0.75rem;
    text-align: center;
    font-size: 0.9rem;
    color: var(--text-muted);
  }

  .caption-text {
    display: block;
    font-style: italic;
    margin-bottom: 0.25rem;
  }

  .image-citation {
    display: block;
    font-size: 0.85rem;
    opacity: 0.8;
  }
</style>
```

#### 1.4 Usage in MDX

```mdx
---
title: "Bayesian Proof from DC Dark Legion"
# ... other frontmatter

images:
  - id: "permutations-3"
    src: "/blog/bayesian-dc/permutations-3-balls.png"
    alt: "Diagram showing all 6 permutations of 3 colored balls labeled A, B, and C"
    caption: "All possible orderings of 3 balls - there are 3! = 6 permutations"
    format: "png"
    purpose: "diagram"
    width: 800
    height: 600

  - id: "permutations-4"
    src: "/blog/bayesian-dc/permutations-4-balls.png"
    alt: "Diagram showing 24 permutations of 4 colored balls"
    caption: "With 4 balls, we have 4! = 24 possible orderings"
    format: "png"
    purpose: "diagram"
    citationId: "dc-dark-legion-2025"
    width: 1000
    height: 800

citations:
  - id: "dc-dark-legion-2025"
    title: "DC Dark Legion Game Event"
    type: "other"
    year: 2025
    url: "https://example.com/dc-event"
---

import BlogImage from '../../components/media/BlogImage.astro';

## The Permutation Problem

<BlogImage id="permutations-3" />

When we add a fourth ball, the complexity increases:

<BlogImage id="permutations-4" />
```

### Implementation Plan

#### Phase 1: Foundation (2 person-days)

1. **Create MediaAsset domain model** (4 hours)
   - Implement value object with validation
   - Write unit tests for validation logic
   - Document accessibility requirements

2. **Extend Zod schemas** (2 hours)
   - Add `mediaAssetSchema` to content.config.ts
   - Add `images` field to blog schema
   - Test schema validation with sample data

3. **Create image directory structure** (1 hour)
   ```
   /src/assets/images/
     blog/
       bayesian-dc/
         permutations-3-balls.png
         permutations-4-balls.png
     presentations/
       bayesian-dc/
         slide-03.png
   ```

4. **Implement BlogImage component** (5 hours)
   - Create Astro component with Image API
   - Add citation rendering
   - Style with responsive design
   - Test with various image formats

#### Phase 2: Integration (1.5 person-days)

1. **Integrate with BlogPost domain** (3 hours)
   - Add `getImages()` method to BlogPost class
   - Add `getImageById(id)` helper
   - Update BlogPost tests

2. **Integrate with Presentation domain** (3 hours)
   - Extend Slide model to parse media from content
   - Add `hasMedia()` method
   - Update Presentation service

3. **Create validation service** (4 hours)
   ```typescript
   // /src/services/media/MediaValidationService.ts
   export class MediaValidationService {
     validateAccessibility(asset: MediaAsset): ValidationResult;
     validateImageExists(src: string): boolean;
     findBrokenReferences(blogSlug: string): string[];
     findOrphanedImages(): string[];
   }
   ```

#### Phase 3: Migration Tooling (2 person-days)

1. **Obsidian to MDX converter** (6 hours)
   ```typescript
   // /scripts/obsidian-converter.ts
   class ObsidianToMdxConverter {
     convert(obsidianMarkdown: string): ConversionResult;
     extractImages(markdown: string): ImageReference[];
     promptForAltText(imagePath: string): Promise<string>;
     generateFrontmatter(images: MediaAsset[]): string;
   }
   ```

2. **Build-time validation plugin** (4 hours)
   ```typescript
   // /plugins/validate-media.ts
   // Vite plugin that validates:
   // - All image references exist
   // - All images have proper alt text
   // - No orphaned images
   // - Citation references are valid
   ```

3. **Documentation and examples** (2 hours)
   - Usage guide for content creators
   - Migration guide from Obsidian
   - Examples of common patterns

#### Phase 4: Testing & Polish (1 person-day)

1. **Unit tests** (3 hours)
   - MediaAsset validation tests
   - BlogImage component tests
   - Schema validation tests

2. **Integration tests** (3 hours)
   - End-to-end MDX rendering
   - Build process validation
   - Accessibility testing (axe-core)

3. **Performance testing** (2 hours)
   - Build time with 100+ images
   - Page load performance
   - Image optimization verification

**Total Effort: 7 person-days**

### Trade-offs Analysis

#### Pros

1. **Lightweight**: Minimal new abstractions - leverages Astro's built-in Image API
2. **Type-Safe**: Zod validation catches errors at build time
3. **Accessible**: Enforces WCAG 2.1 Level A compliance
4. **Citation Integration**: Seamlessly connects with existing citation system
5. **Quick Implementation**: Can be done in ~1 week
6. **Familiar Patterns**: Uses existing DDD patterns (value objects)
7. **Astro-Native**: Leverages framework features (automatic optimization, responsive images)

#### Cons

1. **No Repository Pattern**: No centralized media management
2. **Limited Querying**: Can't easily "find all images used in blog posts"
3. **Duplication Risk**: Same image used in blog and presentation needs separate entries
4. **Manual ID Management**: Authors must create unique IDs for each image
5. **Frontmatter Overhead**: Large image sets = verbose frontmatter
6. **No Lifecycle Management**: No tracking of image usage, deletion, or versioning

#### Complexity: LOW

- **Learning Curve**: Minimal - uses familiar Astro patterns
- **Code Volume**: ~500 LOC (domain + component + validation)
- **Dependencies**: None (uses built-in Astro features)
- **Migration Effort**: Low - manual frontmatter creation or script-assisted

#### Maintainability: HIGH

- **Clear Contracts**: Zod schemas define expectations
- **Easy Debugging**: Build-time errors for missing images
- **Simple Mental Model**: Images are part of blog post data
- **No Hidden Complexity**: Everything is explicit in frontmatter

#### Scalability: MEDIUM

- **100 blog posts, 500 images**: Good - build time ~30-60 seconds
- **500 blog posts, 2500 images**: Moderate - build time ~2-3 minutes
- **1000+ blog posts**: May need optimization (incremental builds)

**Breaking Point**: ~500 posts with 10 images each due to frontmatter parsing overhead

#### Performance: HIGH

- **Build Time**: Fast - Astro's Image API is optimized
- **Runtime**: Excellent - optimized images with srcset
- **SEO**: Great - proper semantic HTML with alt text
- **Accessibility**: Enforced by schema validation

### Technical Considerations

#### Type Safety

```typescript
// Strong typing through Zod schema
type BlogFrontmatter = z.infer<typeof blogSchema>;
type MediaAssetData = z.infer<typeof mediaAssetSchema>;

// Compile-time checking
const imageData: MediaAssetData = {
  id: "test",
  src: "/path/to/image.png",
  alt: "Description", // Required for non-decorative
  format: "png",
};
```

#### Accessibility Enforcement

- **WCAG 2.1 Level A**: Alt text required for non-decorative images
- **Schema Validation**: Zod refine() enforces alt text rules
- **Build Failure**: Invalid accessibility = build fails
- **Runtime Checks**: Component validates at render time

#### Multilingual Support

```yaml
# English version
images:
  - id: "diagram-1"
    src: "/blog/topic/diagram-en.png"
    alt: "Diagram showing..."

# Indonesian version (separate file)
images:
  - id: "diagram-1"
    src: "/blog/topic/diagram-id.png"  # Translated version
    alt: "Diagram yang menunjukkan..."
```

**Strategy**: Duplicate image assets for language-specific diagrams, share universal images.

#### Testing Strategy

```typescript
// Unit tests
describe('MediaAsset', () => {
  it('should require alt text for non-decorative images', () => {
    expect(() => new MediaAsset({
      src: '/test.png',
      alt: '',
      format: 'png',
      purpose: 'diagram'
    })).toThrow('must have alt text');
  });

  it('should allow empty alt for decorative images', () => {
    const asset = new MediaAsset({
      src: '/decorative.png',
      alt: '',
      format: 'png',
      purpose: 'decorative'
    });
    expect(asset.alt).toBe('');
  });
});

// Integration tests
describe('BlogImage component', () => {
  it('should render with citation', async () => {
    const html = await renderComponent(BlogImage, {
      id: 'test-image',
      frontmatter: mockFrontmatter
    });
    expect(html).toContain('<cite>');
  });
});

// Build-time tests
describe('Media validation', () => {
  it('should fail build if image is missing', () => {
    // Test build with broken reference
  });
});
```

### Risk Assessment

#### High-Risk Items

1. **Manual ID Management**
   - Risk: Authors create duplicate IDs or typos
   - Mitigation: Validation service checks uniqueness
   - Severity: Medium
   - Likelihood: High

2. **Frontmatter Verbosity**
   - Risk: Large frontmatter blocks are hard to maintain
   - Mitigation: Consider moving to separate JSON files if >10 images
   - Severity: Low
   - Likelihood: Medium

#### Medium-Risk Items

1. **Image Path Changes**
   - Risk: Renaming directories breaks references
   - Mitigation: Use build-time validation to catch immediately
   - Severity: Medium
   - Likelihood: Low

2. **Performance with Many Images**
   - Risk: Build time increases linearly with image count
   - Mitigation: Incremental builds, caching
   - Severity: Low
   - Likelihood: Medium

#### Low-Risk Items

1. **Browser Compatibility**
   - Risk: WebP/AVIF not supported in old browsers
   - Mitigation: Astro's Image API handles fallbacks
   - Severity: Very Low
   - Likelihood: Very Low

#### Migration Risks

1. **Existing Content**
   - Risk: No existing images to migrate (greenfield)
   - Impact: None

2. **Breaking Changes**
   - Risk: New schema is additive, not breaking
   - Impact: None - `images` field is optional

3. **Learning Curve**
   - Risk: Content creators need to learn frontmatter format
   - Mitigation: Provide clear documentation and examples
   - Impact: Low

---

## Option 2: Full Domain Model (Complete DDD)

**Philosophy**: Treat media as first-class domain entities with full lifecycle management, repository pattern, and rich domain behavior. Maximum architectural purity.

### Architecture Design

#### 2.1 Domain Layer

**MediaAsset Entity** (full entity with identity and lifecycle):

```typescript
// /src/domain/media/MediaAsset.ts

export class MediaAssetId {
  private readonly value: string;

  constructor(value: string) {
    if (!value || value.trim().length === 0) {
      throw new Error('MediaAssetId cannot be empty');
    }
    // Enforce naming convention: {context}-{slug}-{identifier}
    // Example: blog-bayesian-dc-permutations-3
    if (!/^[a-z]+-[a-z0-9-]+-[a-z0-9-]+$/.test(value)) {
      throw new Error('MediaAssetId must follow pattern: {context}-{slug}-{identifier}');
    }
    this.value = value;
  }

  toString(): string {
    return this.value;
  }

  equals(other: MediaAssetId): boolean {
    return this.value === other.value;
  }
}

export type MediaType = 'image' | 'video' | 'audio' | 'document';
export type ImageFormat = 'png' | 'jpg' | 'jpeg' | 'webp' | 'avif' | 'svg';

export interface Dimensions {
  width: number;
  height: number;
  aspectRatio: number;
}

export interface MediaMetadata {
  fileSize?: number;
  mimeType?: string;
  createdAt?: Date;
  updatedAt?: Date;
  checksum?: string; // For integrity verification
}

/**
 * Full-fledged Media Asset entity with identity and lifecycle
 */
export class MediaAsset {
  readonly id: MediaAssetId;
  readonly type: MediaType;
  readonly format: ImageFormat;

  private alt: string;
  private caption?: string;
  private purpose: 'illustration' | 'diagram' | 'photo' | 'decorative';
  private citationId?: string;
  private dimensions?: Dimensions;
  private metadata: MediaMetadata;
  private tags: Set<string>;

  // Lifecycle tracking
  private createdAt: Date;
  private updatedAt: Date;
  private usageCount: number;

  constructor(
    id: MediaAssetId,
    data: {
      type: MediaType;
      format: ImageFormat;
      alt: string;
      caption?: string;
      purpose?: 'illustration' | 'diagram' | 'photo' | 'decorative';
      citationId?: string;
      dimensions?: Dimensions;
      metadata?: MediaMetadata;
      tags?: string[];
    }
  ) {
    this.validateConstruction(data);

    this.id = id;
    this.type = data.type;
    this.format = data.format;
    this.alt = data.alt;
    this.caption = data.caption;
    this.purpose = data.purpose || 'illustration';
    this.citationId = data.citationId;
    this.dimensions = data.dimensions;
    this.metadata = data.metadata || {};
    this.tags = new Set(data.tags || []);

    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.usageCount = 0;
  }

  private validateConstruction(data: any): void {
    if (data.purpose !== 'decorative' && (!data.alt || data.alt.trim().length === 0)) {
      throw new Error('MediaAsset: Non-decorative media must have alt text (WCAG 2.1 Level A)');
    }

    if (data.dimensions) {
      if (data.dimensions.width <= 0 || data.dimensions.height <= 0) {
        throw new Error('MediaAsset: Dimensions must be positive');
      }
    }
  }

  // === Behavior Methods ===

  /**
   * Update alt text (domain operation with validation)
   */
  updateAltText(newAlt: string): void {
    if (this.purpose !== 'decorative' && (!newAlt || newAlt.trim().length === 0)) {
      throw new Error('Cannot set empty alt text for non-decorative image');
    }

    this.alt = newAlt;
    this.updatedAt = new Date();
  }

  /**
   * Add a tag to the media asset
   */
  addTag(tag: string): void {
    const normalized = tag.toLowerCase().trim();
    if (normalized.length === 0) {
      throw new Error('Tag cannot be empty');
    }
    this.tags.add(normalized);
    this.updatedAt = new Date();
  }

  /**
   * Remove a tag
   */
  removeTag(tag: string): void {
    this.tags.delete(tag.toLowerCase().trim());
    this.updatedAt = new Date();
  }

  /**
   * Record usage of this asset (when referenced by blog/presentation)
   */
  recordUsage(): void {
    this.usageCount++;
  }

  /**
   * Check if this asset is orphaned (not used anywhere)
   */
  isOrphaned(): boolean {
    return this.usageCount === 0;
  }

  /**
   * Check if asset requires citation
   */
  requiresCitation(): boolean {
    return this.citationId !== undefined && this.citationId.length > 0;
  }

  /**
   * Check accessibility compliance
   */
  isAccessible(): boolean {
    if (this.purpose === 'decorative') {
      return this.alt === ''; // Decorative should have empty alt
    }

    // Non-decorative must have meaningful alt text
    const badAlts = ['image', 'picture', 'photo', 'img', 'graphic'];
    const altLower = this.alt.toLowerCase().trim();

    return altLower.length > 5 && !badAlts.includes(altLower);
  }

  /**
   * Get responsive sizes for this image
   */
  getResponsiveSizes(): number[] {
    if (!this.dimensions) return [];

    const baseWidth = this.dimensions.width;
    return [320, 640, 960, 1280, 1920]
      .filter(size => size <= baseWidth);
  }

  /**
   * Check if image needs optimization
   */
  needsOptimization(): boolean {
    if (!this.metadata.fileSize) return false;

    // Images over 500KB should be optimized
    return this.metadata.fileSize > 500 * 1024;
  }

  // === Getters ===

  getId(): MediaAssetId {
    return this.id;
  }

  getAlt(): string {
    return this.alt;
  }

  getCaption(): string | undefined {
    return this.caption;
  }

  getPurpose(): string {
    return this.purpose;
  }

  getCitationId(): string | undefined {
    return this.citationId;
  }

  getDimensions(): Dimensions | undefined {
    return this.dimensions;
  }

  getTags(): string[] {
    return Array.from(this.tags);
  }

  getUsageCount(): number {
    return this.usageCount;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getUpdatedAt(): Date {
    return this.updatedAt;
  }

  // === Serialization ===

  toJSON() {
    return {
      id: this.id.toString(),
      type: this.type,
      format: this.format,
      alt: this.alt,
      caption: this.caption,
      purpose: this.purpose,
      citationId: this.citationId,
      dimensions: this.dimensions,
      metadata: this.metadata,
      tags: this.getTags(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
      usageCount: this.usageCount,
    };
  }

  // === Factory Methods ===

  static create(
    id: string,
    data: {
      type: MediaType;
      format: ImageFormat;
      alt: string;
      caption?: string;
      purpose?: 'illustration' | 'diagram' | 'photo' | 'decorative';
      citationId?: string;
      dimensions?: Dimensions;
      metadata?: MediaMetadata;
      tags?: string[];
    }
  ): MediaAsset {
    return new MediaAsset(new MediaAssetId(id), data);
  }
}
```

#### 2.2 Repository Pattern

**Repository Interface**:

```typescript
// /src/domain/media/MediaAssetRepository.ts

export interface MediaAssetRepository {
  /**
   * Find a media asset by ID
   */
  findById(id: MediaAssetId): Promise<MediaAsset | null>;

  /**
   * Find all media assets for a blog post
   */
  findByBlogPost(slug: string, language: Language): Promise<MediaAsset[]>;

  /**
   * Find all media assets for a presentation
   */
  findByPresentation(slug: string, language: Language): Promise<MediaAsset[]>;

  /**
   * Find media assets by tag
   */
  findByTag(tag: string): Promise<MediaAsset[]>;

  /**
   * Find all orphaned assets (not referenced anywhere)
   */
  findOrphaned(): Promise<MediaAsset[]>;

  /**
   * Save a media asset (create or update)
   */
  save(asset: MediaAsset): Promise<void>;

  /**
   * Delete a media asset
   */
  delete(id: MediaAssetId): Promise<void>;

  /**
   * Check if an asset exists
   */
  exists(id: MediaAssetId): Promise<boolean>;

  /**
   * Get all assets (for admin/management)
   */
  findAll(): Promise<MediaAsset[]>;
}
```

**Infrastructure Implementation**:

```typescript
// /src/infrastructure/media/FileSystemMediaAssetRepository.ts

import type { MediaAssetRepository } from '@domain/media/MediaAssetRepository';
import { MediaAsset, MediaAssetId } from '@domain/media/MediaAsset';
import { glob } from 'astro/loaders';
import fs from 'fs/promises';
import path from 'path';

/**
 * File system implementation of MediaAssetRepository
 * Stores media metadata in JSON files alongside images
 */
export class FileSystemMediaAssetRepository implements MediaAssetRepository {
  private basePath: string;
  private cache: Map<string, MediaAsset>;

  constructor(basePath: string = '/src/assets/images') {
    this.basePath = basePath;
    this.cache = new Map();
  }

  async findById(id: MediaAssetId): Promise<MediaAsset | null> {
    const cached = this.cache.get(id.toString());
    if (cached) return cached;

    try {
      const metadataPath = this.getMetadataPath(id);
      const data = await fs.readFile(metadataPath, 'utf-8');
      const json = JSON.parse(data);

      const asset = this.deserialize(json);
      this.cache.set(id.toString(), asset);

      return asset;
    } catch (error) {
      // File doesn't exist
      return null;
    }
  }

  async findByBlogPost(slug: string, language: Language): Promise<MediaAsset[]> {
    const allAssets = await this.findAll();

    // Filter assets that have tags matching the blog slug
    return allAssets.filter(asset =>
      asset.getTags().includes(`blog-${language}-${slug}`)
    );
  }

  async findByPresentation(slug: string, language: Language): Promise<MediaAsset[]> {
    const allAssets = await this.findAll();

    return allAssets.filter(asset =>
      asset.getTags().includes(`presentation-${language}-${slug}`)
    );
  }

  async findByTag(tag: string): Promise<MediaAsset[]> {
    const allAssets = await this.findAll();
    return allAssets.filter(asset => asset.getTags().includes(tag.toLowerCase()));
  }

  async findOrphaned(): Promise<MediaAsset[]> {
    const allAssets = await this.findAll();
    return allAssets.filter(asset => asset.isOrphaned());
  }

  async save(asset: MediaAsset): Promise<void> {
    const metadataPath = this.getMetadataPath(asset.getId());
    const data = JSON.stringify(asset.toJSON(), null, 2);

    await fs.mkdir(path.dirname(metadataPath), { recursive: true });
    await fs.writeFile(metadataPath, data, 'utf-8');

    // Update cache
    this.cache.set(asset.getId().toString(), asset);
  }

  async delete(id: MediaAssetId): Promise<void> {
    const metadataPath = this.getMetadataPath(id);
    await fs.unlink(metadataPath);

    this.cache.delete(id.toString());
  }

  async exists(id: MediaAssetId): Promise<boolean> {
    try {
      const metadataPath = this.getMetadataPath(id);
      await fs.access(metadataPath);
      return true;
    } catch {
      return false;
    }
  }

  async findAll(): Promise<MediaAsset[]> {
    // Find all .meta.json files
    const metadataFiles = await glob({
      pattern: '**/*.meta.json',
      base: this.basePath,
    });

    const assets: MediaAsset[] = [];

    for (const file of metadataFiles) {
      const data = await fs.readFile(file, 'utf-8');
      const json = JSON.parse(data);
      const asset = this.deserialize(json);
      assets.push(asset);
    }

    return assets;
  }

  private getMetadataPath(id: MediaAssetId): string {
    // Convert ID to file path
    // blog-bayesian-dc-permutations-3 -> blog/bayesian-dc/permutations-3.meta.json
    const parts = id.toString().split('-');
    const context = parts[0]; // blog or presentation
    const identifier = parts.slice(-1)[0];
    const slug = parts.slice(1, -1).join('-');

    return path.join(this.basePath, context, slug, `${identifier}.meta.json`);
  }

  private deserialize(json: any): MediaAsset {
    // Reconstruct MediaAsset from JSON
    return MediaAsset.create(json.id, {
      type: json.type,
      format: json.format,
      alt: json.alt,
      caption: json.caption,
      purpose: json.purpose,
      citationId: json.citationId,
      dimensions: json.dimensions,
      metadata: json.metadata,
      tags: json.tags,
    });
  }
}
```

#### 2.3 Service Layer

```typescript
// /src/services/media/MediaAssetService.ts

import type { MediaAssetRepository } from '@domain/media/MediaAssetRepository';
import type { CitationRepository } from '@domain/citation/CitationRepository';
import { MediaAsset, MediaAssetId } from '@domain/media/MediaAsset';

export class MediaAssetService {
  constructor(
    private mediaRepo: MediaAssetRepository,
    private citationRepo: CitationRepository
  ) {}

  /**
   * Get media with its citation resolved
   */
  async getMediaWithCitation(id: MediaAssetId, language: Language) {
    const media = await this.mediaRepo.findById(id);
    if (!media) return null;

    if (!media.requiresCitation()) {
      return { media, citation: null };
    }

    const citations = await this.citationRepo.getCitationsForBlogPost(
      media.getCitationId()!,
      language
    );

    return {
      media,
      citation: citations[0] || null,
    };
  }

  /**
   * Validate all media assets for a blog post
   */
  async validateBlogPostMedia(slug: string, language: Language): Promise<ValidationResult> {
    const assets = await this.mediaRepo.findByBlogPost(slug, language);
    const errors: string[] = [];

    for (const asset of assets) {
      if (!asset.isAccessible()) {
        errors.push(`Asset ${asset.getId()} has poor alt text: "${asset.getAlt()}"`);
      }

      if (asset.requiresCitation()) {
        const citations = await this.citationRepo.getCitationsForBlogPost(
          asset.getCitationId()!,
          language
        );
        if (citations.length === 0) {
          errors.push(`Asset ${asset.getId()} references missing citation: ${asset.getCitationId()}`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Find and report orphaned media
   */
  async findOrphanedMedia(): Promise<MediaAsset[]> {
    return this.mediaRepo.findOrphaned();
  }

  /**
   * Generate responsive image variants
   */
  async getResponsiveUrls(id: MediaAssetId): Promise<ResponsiveUrls> {
    const media = await this.mediaRepo.findById(id);
    if (!media) throw new Error(`Media not found: ${id}`);

    const sizes = media.getResponsiveSizes();
    const urls: ResponsiveUrls = {};

    for (const size of sizes) {
      urls[size] = this.buildImageUrl(media, size);
    }

    return urls;
  }

  private buildImageUrl(media: MediaAsset, width?: number): string {
    // Implementation depends on image hosting strategy
    const base = `/images/${media.getId().toString()}`;
    return width ? `${base}?w=${width}` : base;
  }
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface ResponsiveUrls {
  [width: number]: string;
}
```

#### 2.4 Bounded Context Integration

**Media as a Shared Kernel**:

```
┌─────────────────────────────────────────────────────────────┐
│                        Blog Context                         │
│  ┌──────────────┐                                           │
│  │   BlogPost   │──references──> MediaAsset (Shared Kernel) │
│  └──────────────┘                        ↓                  │
│                                    MediaAssetId              │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   Presentation Context                      │
│  ┌──────────────┐                                           │
│  │  Presentation│──references──> MediaAsset (Shared Kernel) │
│  └──────────────┘                                           │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Citation Context                         │
│  ┌──────────────┐                                           │
│  │   Citation   │<──referenced by── MediaAsset              │
│  └──────────────┘                                           │
└─────────────────────────────────────────────────────────────┘
```

Media lives in a **Shared Kernel** - a bounded context that both Blog and Presentation contexts depend on.

### Implementation Plan

#### Phase 1: Domain Model (3 person-days)

1. **MediaAsset entity** (1 day)
   - Implement MediaAssetId value object
   - Implement MediaAsset entity with all behavior
   - Write comprehensive unit tests (>90% coverage)
   - Document domain invariants

2. **Repository interface** (0.5 days)
   - Define MediaAssetRepository interface
   - Document contract and expectations
   - Create mock implementation for testing

3. **Infrastructure implementation** (1.5 days)
   - Implement FileSystemMediaAssetRepository
   - Handle file I/O and error cases
   - Implement caching strategy
   - Write integration tests

#### Phase 2: Service Layer (2 person-days)

1. **MediaAssetService** (1 day)
   - Implement core service methods
   - Integrate with CitationRepository
   - Write service tests

2. **Validation service** (0.5 days)
   - Build-time validation logic
   - Accessibility checking
   - Orphan detection

3. **Migration service** (0.5 days)
   - Obsidian converter
   - Bulk import tooling
   - Metadata generator

#### Phase 3: Integration (2.5 person-days)

1. **BlogPost integration** (1 day)
   - Add `getMediaAssets()` method
   - Update BlogPost to reference MediaAssetId
   - Update tests

2. **Presentation integration** (1 day)
   - Update Slide model
   - Add media handling to PresentationService
   - Update tests

3. **Component layer** (0.5 days)
   - Create MediaImage.astro component
   - Integrate with service layer
   - Handle loading states and errors

#### Phase 4: Build System (1.5 person-days)

1. **Vite plugin** (1 day)
   - Create validation plugin
   - Hook into build pipeline
   - Fail builds on validation errors

2. **Asset pipeline** (0.5 days)
   - Integrate with Astro's Image API
   - Configure optimization settings
   - Test with various formats

#### Phase 5: Documentation & Testing (2.5 person-days)

1. **Documentation** (1 day)
   - Architecture documentation
   - API documentation
   - Usage guides for content creators
   - Migration guides

2. **Testing** (1.5 days)
   - Unit tests (domain layer)
   - Integration tests (repository, service)
   - E2E tests (component rendering)
   - Performance benchmarks

**Total Effort: 12 person-days**

### Trade-offs Analysis

#### Pros

1. **Architectural Purity**: Full DDD implementation with rich domain models
2. **Querying Power**: Can query "all images", "orphaned images", "by tag", etc.
3. **Lifecycle Management**: Track usage, creation, updates
4. **Centralized Management**: Single source of truth for all media
5. **Flexibility**: Easy to add new features (versioning, CDN migration, etc.)
6. **Testability**: Clean separation = easy mocking and testing
7. **Future-Proof**: Architecture supports future requirements

#### Cons

1. **High Complexity**: Significant architectural overhead
2. **Development Time**: ~2-3x longer than Option 1
3. **Learning Curve**: Team needs to understand repository pattern, DDD concepts
4. **Over-Engineering Risk**: May be too complex for current needs
5. **File System Overhead**: Metadata files alongside images
6. **Cache Management**: Need to handle cache invalidation properly

#### Complexity: HIGH

- **Learning Curve**: Steep - requires understanding of DDD, repository pattern
- **Code Volume**: ~2000 LOC (domain + repository + service + infrastructure)
- **Dependencies**: None (still uses Astro built-ins)
- **Migration Effort**: High - need to generate metadata for all images

#### Maintainability: VERY HIGH

- **Clear Boundaries**: Well-defined layers and responsibilities
- **Easy Extensions**: New features fit naturally into architecture
- **Refactoring-Friendly**: Can swap infrastructure without touching domain
- **Testing**: Comprehensive mocking and testing capabilities

#### Scalability: EXCELLENT

- **100 blog posts, 500 images**: Excellent
- **500 blog posts, 2500 images**: Excellent
- **1000+ blog posts, 5000+ images**: Excellent - repository can handle caching

**Breaking Point**: ~10,000+ images may need database instead of file system

#### Performance: MEDIUM-HIGH

- **Build Time**: Moderate - metadata loading adds overhead
- **Runtime**: Excellent - can implement aggressive caching
- **First Load**: Slower - repository initialization
- **Subsequent Loads**: Very fast - in-memory caching

### Technical Considerations

#### Type Safety

Full type safety through TypeScript interfaces and domain models:

```typescript
// Compile-time type checking
const assetId = new MediaAssetId('blog-bayesian-dc-permutations-3');
const asset = await mediaRepo.findById(assetId);

if (asset) {
  asset.addTag('mathematics'); // Type-safe method
  await mediaRepo.save(asset); // Persists to file system
}
```

#### Accessibility Enforcement

- **Domain Validation**: MediaAsset constructor validates accessibility
- **Service Validation**: MediaAssetService performs deep validation
- **Build-Time Checks**: Vite plugin validates all assets before build
- **Runtime Checks**: Component validates at render time

#### Multilingual Support

```typescript
// Assets are tagged with language context
const englishAssets = await mediaRepo.findByBlogPost('bayesian-dc', 'en');
const indonesianAssets = await mediaRepo.findByBlogPost('bayesian-dc', 'id');

// Tags include language: ['blog-en-bayesian-dc', 'mathematics', 'diagram']
```

#### Testing Strategy

```typescript
// Unit tests (domain)
describe('MediaAsset', () => {
  it('should enforce accessibility', () => {
    expect(() => MediaAsset.create('test-id', {
      type: 'image',
      format: 'png',
      alt: '',
      purpose: 'diagram'
    })).toThrow();
  });
});

// Integration tests (repository)
describe('FileSystemMediaAssetRepository', () => {
  it('should persist and retrieve assets', async () => {
    const repo = new FileSystemMediaAssetRepository();
    const asset = MediaAsset.create('test-asset', {...});

    await repo.save(asset);
    const retrieved = await repo.findById(asset.getId());

    expect(retrieved).toEqual(asset);
  });
});

// Service tests
describe('MediaAssetService', () => {
  it('should resolve citations', async () => {
    const service = new MediaAssetService(mockMediaRepo, mockCitationRepo);
    const result = await service.getMediaWithCitation(assetId, 'en');

    expect(result.citation).toBeDefined();
  });
});
```

### Risk Assessment

#### High-Risk Items

1. **Over-Engineering**
   - Risk: Architecture is too complex for actual needs
   - Mitigation: Start with simple use cases, extend as needed
   - Severity: High
   - Likelihood: Medium

2. **Metadata File Management**
   - Risk: Metadata files get out of sync with actual images
   - Mitigation: Validation scripts, automated checks
   - Severity: Medium
   - Likelihood: Medium

#### Medium-Risk Items

1. **Repository Performance**
   - Risk: File system lookups slow down build
   - Mitigation: Aggressive caching, lazy loading
   - Severity: Medium
   - Likelihood: Low

2. **Team Learning Curve**
   - Risk: Team struggles with DDD concepts
   - Mitigation: Documentation, training, code reviews
   - Severity: Medium
   - Likelihood: High

#### Migration Risks

1. **Metadata Generation**
   - Risk: Generating metadata for existing images is time-consuming
   - Mitigation: Automated scripts with manual review
   - Impact: High

2. **Breaking Changes**
   - Risk: New architecture requires rewriting components
   - Impact: High - need to update all image references

---

## Option 3: Hybrid Content Collection (Astro-Native)

**Philosophy**: Leverage Astro's content collections to treat media as a first-class content type. Minimal custom code, maximum Astro integration.

### Architecture Design

#### 3.1 Content Collection Schema

Create a new content collection for media:

```typescript
// /src/content.config.ts - EXTENDED

import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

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

// Updated collections export
export const collections = {
  blog: blog,
  'blog-en': blogEn,
  'blog-id': blogId,
  'media-universal': mediaUniversal,
  'media-en': mediaEn,
  'media-id': mediaId,
};
```

#### 3.2 Content Structure

```
/src/content/
  media-universal/          # Language-neutral images
    mathematics/
      permutations-3-balls.mdx
      permutations-4-balls.mdx
    programming/
      git-workflow.mdx

  media-en/                 # English-specific images (with text)
    diagrams/
      bayesian-update-en.mdx

  media-id/                 # Indonesian-specific images
    diagrams/
      bayesian-update-id.mdx

  blog-en/
    bayesian-proof-dc-dark-legion.mdx

  blog-id/
    bayesian-proof-dc-dark-legion.mdx
```

#### 3.3 Media Entry Format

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

citationId: "dc-dark-legion-2025"
license: "Fair Use"

format: "png"
width: 800
height: 600
fileSize: 45320

createdAt: 2025-11-27
status: "active"
---

## Description

This diagram illustrates the fundamental concept of permutations using a simple example of 3 colored balls (A, B, C). Each ball can occupy any of the 3 positions, resulting in 3! = 6 total permutations.

## Educational Context

Used to teach:
- Basic combinatorics
- Permutation counting
- Probability calculations
- Bayesian reasoning fundamentals

## Alternative Text Guidelines

The alt text should describe:
- Number of balls (3)
- Their labels (A, B, C)
- What the diagram shows (all possible orderings)
- The key insight (6 permutations)
```

#### 3.4 Service Layer (Thin Wrapper)

```typescript
// /src/services/media/MediaCollectionService.ts

import { getCollection, getEntry } from 'astro:content';
import type { CollectionEntry } from 'astro:content';

type MediaEntry = CollectionEntry<'media-universal'> | CollectionEntry<'media-en'> | CollectionEntry<'media-id'>;

export class MediaCollectionService {
  /**
   * Get a media asset by ID from the appropriate collection
   */
  static async getMediaById(id: string, language: 'en' | 'id' | 'universal' = 'universal'): Promise<MediaEntry | null> {
    const collection = `media-${language}` as 'media-universal' | 'media-en' | 'media-id';

    try {
      const entry = await getEntry(collection, id);
      return entry || null;
    } catch {
      // Try universal collection if language-specific not found
      if (language !== 'universal') {
        return this.getMediaById(id, 'universal');
      }
      return null;
    }
  }

  /**
   * Get all media for a blog post
   */
  static async getMediaForBlogPost(slug: string, language: 'en' | 'id' = 'en'): Promise<MediaEntry[]> {
    const collections = ['media-universal', `media-${language}`] as const;
    const results: MediaEntry[] = [];

    for (const collectionName of collections) {
      const entries = await getCollection(collectionName);
      const filtered = entries.filter(entry =>
        entry.data.usedIn.blogPosts.includes(slug)
      );
      results.push(...filtered);
    }

    return results;
  }

  /**
   * Get all media for a presentation
   */
  static async getMediaForPresentation(slug: string, language: 'en' | 'id' = 'en'): Promise<MediaEntry[]> {
    const collections = ['media-universal', `media-${language}`] as const;
    const results: MediaEntry[] = [];

    for (const collectionName of collections) {
      const entries = await getCollection(collectionName);
      const filtered = entries.filter(entry =>
        entry.data.usedIn.presentations.includes(slug)
      );
      results.push(...filtered);
    }

    return results;
  }

  /**
   * Find orphaned media (not referenced anywhere)
   */
  static async findOrphanedMedia(): Promise<MediaEntry[]> {
    const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
    const orphaned: MediaEntry[] = [];

    for (const collectionName of allCollections) {
      const entries = await getCollection(collectionName);
      const filtered = entries.filter(entry =>
        entry.data.usedIn.blogPosts.length === 0 &&
        entry.data.usedIn.presentations.length === 0
      );
      orphaned.push(...filtered);
    }

    return orphaned;
  }

  /**
   * Find media by tag
   */
  static async findByTag(tag: string): Promise<MediaEntry[]> {
    const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
    const results: MediaEntry[] = [];

    for (const collectionName of allCollections) {
      const entries = await getCollection(collectionName);
      const filtered = entries.filter(entry =>
        entry.data.tags.includes(tag.toLowerCase())
      );
      results.push(...filtered);
    }

    return results;
  }

  /**
   * Validate accessibility for all media
   */
  static async validateAccessibility(): Promise<{ valid: MediaEntry[]; invalid: MediaEntry[] }> {
    const allCollections = ['media-universal', 'media-en', 'media-id'] as const;
    const valid: MediaEntry[] = [];
    const invalid: MediaEntry[] = [];

    for (const collectionName of allCollections) {
      const entries = await getCollection(collectionName);

      for (const entry of entries) {
        if (entry.data.type === 'decorative') {
          // Decorative images should have empty alt
          if (entry.data.alt === '') {
            valid.push(entry);
          } else {
            invalid.push(entry);
          }
        } else {
          // Non-decorative should have meaningful alt
          const badAlts = ['image', 'picture', 'photo', 'img', 'graphic'];
          const altLower = entry.data.alt.toLowerCase().trim();

          if (altLower.length > 5 && !badAlts.includes(altLower)) {
            valid.push(entry);
          } else {
            invalid.push(entry);
          }
        }
      }
    }

    return { valid, invalid };
  }
}
```

#### 3.5 Component Integration

```astro
---
// /src/components/media/MediaImage.astro
import { Image } from 'astro:assets';
import { MediaCollectionService } from '@services/media/MediaCollectionService';
import type { CitationService } from '@services/citation/CitationService';

interface Props {
  id: string;
  language?: 'en' | 'id' | 'universal';
  class?: string;
  loading?: 'lazy' | 'eager';
  sizes?: string;
}

const { id, language = 'universal', class: className, loading = 'lazy', sizes } = Astro.props;

// Fetch media from collection
const media = await MediaCollectionService.getMediaById(id, language);

if (!media) {
  throw new Error(`Media asset not found: ${id} (language: ${language})`);
}

const { data } = media;

// Get citation if referenced
let citation = null;
if (data.citationId) {
  const citationService = new CitationService();
  const citations = await citationService.getCitationsForBlogPost(data.citationId, language === 'universal' ? 'en' : language);
  citation = citations[0] || null;
}
---

<figure class={`media-image ${className || ''}`} data-media-id={id}>
  <Image
    src={data.asset}
    alt={data.alt}
    loading={loading}
    width={data.width}
    height={data.height}
    sizes={sizes}
    class="image"
  />

  {(data.caption || data.credit || citation) && (
    <figcaption class="caption">
      {data.caption && <span class="caption-text">{data.caption}</span>}

      {data.credit && !citation && (
        <span class="credit">Credit: {data.credit}</span>
      )}

      {citation && (
        <cite class="citation">
          Source: {citation.getTitle()}
          {citation.hasAuthors() && (
            <span> by {citation.getAuthors().join(', ')}</span>
          )}
          {citation.getYear() && <span> ({citation.getYear()})</span>}
        </cite>
      )}

      {data.license && (
        <span class="license">License: {data.license}</span>
      )}
    </figcaption>
  )}
</figure>

<style>
  .media-image {
    margin: 2rem auto;
    max-width: 100%;
  }

  .image {
    width: 100%;
    height: auto;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  }

  .caption {
    margin-top: 0.75rem;
    text-align: center;
    font-size: 0.9rem;
    color: var(--text-muted);
  }

  .caption-text {
    display: block;
    font-style: italic;
    margin-bottom: 0.25rem;
  }

  .credit,
  .citation,
  .license {
    display: block;
    font-size: 0.85rem;
    opacity: 0.8;
    margin-top: 0.25rem;
  }
</style>
```

#### 3.6 Usage in Blog Posts

```mdx
---
title: "Bayesian Proof from DC Dark Legion"
# ... other frontmatter
---

import MediaImage from '../../components/media/MediaImage.astro';

## The Permutation Problem

<MediaImage id="permutations-3-balls" language="universal" />

When we add a fourth ball:

<MediaImage id="permutations-4-balls" language="universal" />
```

### Implementation Plan

#### Phase 1: Collection Setup (1.5 person-days)

1. **Schema definition** (0.5 days)
   - Create media collection schema in content.config.ts
   - Define validation rules
   - Test with sample entries

2. **Directory structure** (0.5 days)
   - Create media content directories
   - Organize by language and category
   - Set up asset storage

3. **Migration tooling** (0.5 days)
   - Script to generate MDX entries from existing images
   - Alt text prompt system
   - Metadata extraction from files

#### Phase 2: Service Layer (1 person-day)

1. **MediaCollectionService** (0.5 days)
   - Implement query methods
   - Integrate with Astro's getCollection/getEntry
   - Add caching if needed

2. **Validation utilities** (0.5 days)
   - Accessibility checker
   - Orphan detector
   - Reference validator

#### Phase 3: Components (1 person-day)

1. **MediaImage component** (0.5 days)
   - Implement with Astro Image API
   - Add citation rendering
   - Style and responsive design

2. **Admin components** (0.5 days)
   - Media browser (list all media)
   - Orphan report
   - Usage report

#### Phase 4: Integration (1 person-day)

1. **Blog integration** (0.5 days)
   - Update blog templates
   - Test with sample posts
   - Document usage patterns

2. **Presentation integration** (0.5 days)
   - Update presentation templates
   - Test rendering
   - Document slide media usage

#### Phase 5: Testing & Docs (1 person-day)

1. **Testing** (0.5 days)
   - Collection schema tests
   - Component rendering tests
   - Build validation tests

2. **Documentation** (0.5 days)
   - Usage guide for content creators
   - Media entry template
   - Best practices guide

**Total Effort: 5.5 person-days**

### Trade-offs Analysis

#### Pros

1. **Astro-Native**: Leverages framework features, minimal custom code
2. **Type-Safe**: Zod schema validation at build time
3. **Queryable**: Can query media like any content collection
4. **Version Control Friendly**: Media metadata in text files
5. **Rich Metadata**: MDX body allows extensive documentation
6. **Medium Complexity**: More structured than Option 1, simpler than Option 2
7. **Content Creator Friendly**: Familiar content collection workflow

#### Cons

1. **Duplication**: `usedIn` field requires manual maintenance
2. **No Automatic Tracking**: Can't auto-detect where media is used
3. **Collection Overhead**: Three separate collections (universal, en, id)
4. **MDX Overhead**: Each image needs a full MDX file
5. **No Domain Behavior**: Media entries are data, not rich objects
6. **Limited Validation**: Can't enforce complex business rules

#### Complexity: MEDIUM

- **Learning Curve**: Moderate - requires understanding content collections
- **Code Volume**: ~800 LOC (schema + service + components)
- **Dependencies**: None (pure Astro)
- **Migration Effort**: Medium - need to create MDX entry for each image

#### Maintainability: HIGH

- **Clear Structure**: Content collections are well-understood pattern
- **Easy to Query**: Built-in Astro collection queries
- **Git-Friendly**: Text-based metadata
- **Documentation**: MDX body self-documents each asset

#### Scalability: HIGH

- **100 blog posts, 500 images**: Excellent
- **500 blog posts, 2500 images**: Excellent
- **1000+ blog posts, 5000+ images**: Very good

**Breaking Point**: ~10,000+ media entries may slow collection processing

#### Performance: HIGH

- **Build Time**: Fast - Astro collections are optimized
- **Runtime**: Excellent - static generation
- **Caching**: Astro handles collection caching
- **Image Optimization**: Built-in Image API

### Technical Considerations

#### Type Safety

```typescript
// Type-safe media queries
import type { CollectionEntry } from 'astro:content';

type MediaEntry = CollectionEntry<'media-universal'>;

const media: MediaEntry = await getEntry('media-universal', 'permutations-3');

// TypeScript knows all fields
console.log(media.data.alt); // string
console.log(media.data.width); // number | undefined
```

#### Accessibility Enforcement

- **Schema Validation**: Zod refine() enforces alt text
- **Build Failure**: Missing alt text = build error
- **Service Validation**: MediaCollectionService.validateAccessibility()
- **Linting**: Can create ESLint rule for proper alt text

#### Multilingual Support

```
media-universal/     # Shared across languages (diagrams without text)
  mathematics/
    permutations.mdx

media-en/            # English-specific (diagrams with English text)
  mathematics/
    bayesian-update-en.mdx

media-id/            # Indonesian-specific
  mathematics/
    bayesian-update-id.mdx
```

**Fallback Strategy**: If `media-en` entry not found, fall back to `media-universal`.

#### Testing Strategy

```typescript
// Schema tests
describe('Media collection schema', () => {
  it('should require alt text for non-decorative images', () => {
    const result = mediaCollectionSchema.safeParse({
      id: 'test',
      asset: mockImage,
      title: 'Test',
      alt: '',
      type: 'diagram',
      // ... other required fields
    });

    expect(result.success).toBe(false);
  });
});

// Service tests
describe('MediaCollectionService', () => {
  it('should find media by blog post', async () => {
    const media = await MediaCollectionService.getMediaForBlogPost('bayesian-dc', 'en');
    expect(media.length).toBeGreaterThan(0);
  });

  it('should detect orphaned media', async () => {
    const orphaned = await MediaCollectionService.findOrphanedMedia();
    expect(orphaned).toEqual([]);
  });
});

// Component tests
describe('MediaImage component', () => {
  it('should render with citation', async () => {
    const html = await render(MediaImage, {
      id: 'permutations-3',
      language: 'universal'
    });

    expect(html).toContain('<figure');
    expect(html).toContain('<cite');
  });
});
```

### Risk Assessment

#### High-Risk Items

1. **Manual `usedIn` Maintenance**
   - Risk: `usedIn` field gets out of sync with actual usage
   - Mitigation: Build validation script to check references
   - Severity: Medium
   - Likelihood: High

2. **MDX File Overhead**
   - Risk: Creating MDX file for each image is tedious
   - Mitigation: Generator script, templates
   - Severity: Low
   - Likelihood: Medium

#### Medium-Risk Items

1. **Collection Switching**
   - Risk: Confusing when to use universal vs language-specific
   - Mitigation: Clear documentation, examples
   - Severity: Low
   - Likelihood: Medium

2. **Migration Effort**
   - Risk: Generating MDX entries for existing images takes time
   - Mitigation: Automated scripts with manual review
   - Severity: Medium
   - Likelihood: High

#### Low-Risk Items

1. **Performance**
   - Risk: Collection queries slow with many entries
   - Mitigation: Astro's collection system is well-optimized
   - Severity: Very Low
   - Likelihood: Very Low

#### Migration Risks

1. **Content Structure**
   - Risk: New collection structure requires reorganization
   - Impact: Medium - need to create new directories and files

2. **Breaking Changes**
   - Risk: Existing image references need updating
   - Impact: Low - can create compatibility layer

---

## Comparison Matrix

| Criterion | Option 1: Minimal DDD | Option 2: Full Domain Model | Option 3: Hybrid Content Collection |
|-----------|----------------------|----------------------------|-------------------------------------|
| **Implementation Time** | 7 person-days | 12 person-days | 5.5 person-days |
| **Complexity** | LOW | HIGH | MEDIUM |
| **Learning Curve** | Minimal | Steep | Moderate |
| **Type Safety** | HIGH (Zod schemas) | VERY HIGH (Domain models + Zod) | HIGH (Zod schemas) |
| **Querying Power** | LOW (frontmatter only) | EXCELLENT (repository queries) | HIGH (collection queries) |
| **Maintainability** | HIGH | VERY HIGH | HIGH |
| **Scalability** | MEDIUM (500 posts) | EXCELLENT (10K+ assets) | HIGH (5K assets) |
| **Performance** | HIGH | MEDIUM-HIGH | HIGH |
| **DDD Alignment** | PARTIAL (value objects) | FULL (entities + repositories) | MINIMAL (data-centric) |
| **Future-Proofing** | MEDIUM | EXCELLENT | HIGH |
| **Content Creator UX** | GOOD (frontmatter) | COMPLEX (metadata files) | EXCELLENT (familiar collections) |
| **Accessibility** | ENFORCED (schema) | ENFORCED (domain + service) | ENFORCED (schema) |
| **Citation Integration** | GOOD | EXCELLENT | EXCELLENT |
| **Migration Effort** | LOW | HIGH | MEDIUM |
| **Build Performance** | FAST | MODERATE | FAST |
| **Testability** | HIGH | VERY HIGH | HIGH |
| **Code Volume** | 500 LOC | 2000 LOC | 800 LOC |

## Decision Framework

### Choose Option 1 (Minimal DDD) if:

- **Timeline is critical**: Need to ship in 1-2 weeks
- **Team prefers simplicity**: Want minimal architectural overhead
- **Small to medium scale**: 100-500 blog posts, <2000 images
- **Familiar with Astro**: Team comfortable with frontmatter and components
- **Low maintenance tolerance**: Want straightforward, easy-to-understand code

**Best For**: Startups, small teams, MVP launch, content-first focus

### Choose Option 2 (Full Domain Model) if:

- **Long-term investment**: Building a platform for years
- **Large scale expected**: 1000+ blog posts, 5000+ images
- **Team has DDD experience**: Comfortable with repositories, entities, services
- **Rich querying needed**: Need to analyze, report on, manage media assets
- **Maximum flexibility**: Want to support future features (CDN migration, versioning, analytics)

**Best For**: Enterprise, large teams, long-term platforms, content management focus

### Choose Option 3 (Hybrid Content Collection) if:

- **Balanced approach needed**: Want structure without heavy architecture
- **Content team involvement**: Content creators will manage media metadata
- **Astro expertise**: Team understands and likes content collections
- **Version control friendly**: Want all metadata in Git
- **Medium scale**: 200-1000 blog posts, 1000-5000 images
- **Self-documenting assets**: Value rich metadata and documentation per image

**Best For**: Mid-sized teams, educational platforms, documentation-heavy sites, collaborative content creation

---

## Recommended Approach

### For QuiverLearn Specifically:

**Recommendation: Option 3 (Hybrid Content Collection)** with elements from Option 1

**Rationale**:

1. **Educational Platform**: QuiverLearn is educational content-focused. The ability to document each image extensively in MDX is valuable for teaching.

2. **Current Scale**: With plans for moderate growth (100-500 posts), Option 3's scalability is sufficient while avoiding Option 2's complexity overhead.

3. **Team Context**: You're already using content collections for blog posts. Media collections are a natural extension.

4. **Citation Integration**: Strong citation system already exists. Option 3 integrates naturally with it.

5. **Content Creator Workflow**: If multiple people create content, the MDX-based media entries provide clear documentation and easy collaboration.

6. **Multilingual Needs**: The universal/en/id split aligns perfectly with your existing blog-en/blog-id structure.

7. **Future Migration Path**: If you outgrow this approach, you can migrate to Option 2 later. The metadata in MDX files makes that migration easier.

### Implementation Strategy

**Phase 1** (Week 1): Implement Option 3 core
- Set up media collections
- Create MediaCollectionService
- Build MediaImage component

**Phase 2** (Week 2): Add Option 1 elements
- Create MediaAsset value object for validation
- Integrate into schema with Zod refine()
- Add build-time validation

**Phase 3** (Week 3): Polish and tooling
- Migration scripts
- Documentation
- Testing

This hybrid approach gives you:
- **Simplicity**: Content collection pattern
- **Validation**: MediaAsset value object from Option 1
- **Flexibility**: Can extend to Option 2 later if needed

---

## Next Steps

1. **Stakeholder Review**: Present this document to the team
2. **Decision Meeting**: Discuss priorities and constraints
3. **Pilot Implementation**: Build a proof-of-concept with 5-10 images
4. **Iterate**: Adjust based on real-world usage
5. **Full Rollout**: Implement chosen option

## Questions for Stakeholders

1. **Timeline**: How urgent is this feature? (Days, weeks, months?)
2. **Scale**: How many blog posts and images do you expect in 1 year? 3 years?
3. **Team Skills**: What's the team's comfort level with DDD concepts?
4. **Content Workflow**: Who creates content? Developers only, or also content writers?
5. **Budget**: Is there budget for 12 days of development (Option 2) or must we optimize for speed?
6. **Future Plans**: Any plans for advanced features (image analytics, CDN, versioning)?
7. **Migration**: Are there existing images to migrate, or is this greenfield?

---

## Appendix: Code Examples

### A1: Migration Script Example (Option 3)

```typescript
// /scripts/migrate-images-to-collection.ts

import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';
import inquirer from 'inquirer';
import sharp from 'sharp';

interface ImageMetadata {
  width: number;
  height: number;
  format: string;
  size: number;
}

async function getImageMetadata(imagePath: string): Promise<ImageMetadata> {
  const image = sharp(imagePath);
  const metadata = await image.metadata();
  const stats = await fs.stat(imagePath);

  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    size: stats.size,
  };
}

async function promptForImageDetails(imageName: string) {
  return inquirer.prompt([
    {
      type: 'input',
      name: 'id',
      message: `ID for ${imageName}:`,
      default: imageName.replace(/\.[^/.]+$/, '').toLowerCase().replace(/\s+/g, '-'),
    },
    {
      type: 'input',
      name: 'title',
      message: 'Title (for management):',
      default: imageName,
    },
    {
      type: 'input',
      name: 'alt',
      message: 'Alt text (describe what the image shows):',
      validate: (input) => input.length > 5 || 'Alt text must be descriptive',
    },
    {
      type: 'input',
      name: 'caption',
      message: 'Caption (optional):',
    },
    {
      type: 'list',
      name: 'type',
      message: 'Image type:',
      choices: ['diagram', 'illustration', 'photo', 'screenshot', 'decorative'],
      default: 'diagram',
    },
    {
      type: 'input',
      name: 'category',
      message: 'Category (e.g., mathematics, programming):',
    },
    {
      type: 'input',
      name: 'tags',
      message: 'Tags (comma-separated):',
      filter: (input) => input.split(',').map((t: string) => t.trim()),
    },
    {
      type: 'list',
      name: 'language',
      message: 'Language:',
      choices: ['universal', 'en', 'id'],
      default: 'universal',
    },
  ]);
}

function generateMDX(details: any, metadata: ImageMetadata, imagePath: string): string {
  const relativeImagePath = `./${path.basename(imagePath)}`;

  return `---
id: "${details.id}"
asset: "${relativeImagePath}"
title: "${details.title}"
alt: "${details.alt}"
${details.caption ? `caption: "${details.caption}"` : ''}

type: "${details.type}"
category: "${details.category}"
tags: [${details.tags.map((t: string) => `"${t}"`).join(', ')}]

language: "${details.language}"
usedIn:
  blogPosts: []
  presentations: []

format: "${metadata.format}"
width: ${metadata.width}
height: ${metadata.height}
fileSize: ${metadata.size}

createdAt: ${new Date().toISOString()}
status: "active"
---

## Description

${details.caption || 'Add a detailed description here.'}

## Usage Notes

Add any additional context, usage guidelines, or educational notes here.
`;
}

async function migrateImage(imagePath: string) {
  console.log(`\nProcessing: ${imagePath}`);

  const metadata = await getImageMetadata(imagePath);
  const imageName = path.basename(imagePath);
  const details = await promptForImageDetails(imageName);

  // Determine output directory
  const collectionName = `media-${details.language}`;
  const outputDir = path.join(process.cwd(), 'src/content', collectionName, details.category || 'uncategorized');
  const outputPath = path.join(outputDir, `${details.id}.mdx`);

  // Create directory
  await fs.mkdir(outputDir, { recursive: true });

  // Copy image to collection directory
  const imageOutputPath = path.join(outputDir, path.basename(imagePath));
  await fs.copyFile(imagePath, imageOutputPath);

  // Generate and write MDX
  const mdx = generateMDX(details, metadata, path.basename(imagePath));
  await fs.writeFile(outputPath, mdx, 'utf-8');

  console.log(`✓ Created: ${outputPath}`);
  console.log(`✓ Copied image to: ${imageOutputPath}`);
}

async function main() {
  const imagePattern = process.argv[2] || 'public/images/**/*.{png,jpg,jpeg,webp}';
  const images = await glob(imagePattern);

  console.log(`Found ${images.length} images to migrate\n`);

  for (const imagePath of images) {
    try {
      await migrateImage(imagePath);
    } catch (error) {
      console.error(`Error processing ${imagePath}:`, error);
    }
  }

  console.log('\n✅ Migration complete!');
}

main();
```

### A2: Build Validation Plugin (All Options)

```typescript
// /plugins/validate-media-references.ts

import type { Plugin } from 'vite';
import { getCollection } from 'astro:content';

export function validateMediaReferences(): Plugin {
  return {
    name: 'validate-media-references',

    async buildStart() {
      console.log('Validating media references...');

      const errors: string[] = [];

      // Get all media assets
      const mediaCollections = ['media-universal', 'media-en', 'media-id'] as const;
      const allMedia = new Map();

      for (const collection of mediaCollections) {
        try {
          const entries = await getCollection(collection);
          entries.forEach(entry => {
            allMedia.set(entry.data.id, entry);
          });
        } catch (error) {
          // Collection might not exist yet
        }
      }

      // Check blog posts
      const blogCollections = ['blog-en', 'blog-id'] as const;

      for (const collection of blogCollections) {
        const posts = await getCollection(collection);

        for (const post of posts) {
          // Extract MediaImage components from content
          const content = post.body || '';
          const mediaReferences = content.match(/id="([^"]+)"/g) || [];

          for (const ref of mediaReferences) {
            const id = ref.match(/id="([^"]+)"/)?.[1];
            if (id && !allMedia.has(id)) {
              errors.push(`Blog post "${post.slug}" references missing media: "${id}"`);
            }
          }

          // Check accessibility
          const images = post.data.images || [];
          for (const img of images) {
            if (img.purpose !== 'decorative' && (!img.alt || img.alt.trim().length === 0)) {
              errors.push(`Blog post "${post.slug}": Image "${img.id}" missing alt text`);
            }
          }
        }
      }

      // Check for orphaned media
      const orphaned: string[] = [];

      for (const [id, media] of allMedia) {
        if (media.data.usedIn.blogPosts.length === 0 &&
            media.data.usedIn.presentations.length === 0) {
          orphaned.push(id);
        }
      }

      if (orphaned.length > 0) {
        console.warn(`\n⚠️  Found ${orphaned.length} orphaned media assets:`);
        orphaned.forEach(id => console.warn(`   - ${id}`));
      }

      if (errors.length > 0) {
        console.error('\n❌ Media validation failed:\n');
        errors.forEach(error => console.error(`   - ${error}`));
        throw new Error(`Media validation failed with ${errors.length} errors`);
      }

      console.log('✅ Media validation passed');
    },
  };
}
```

---

**End of Document**

This comprehensive plan provides three distinct architecture options with detailed trade-off analysis, implementation plans, risk assessments, and decision frameworks. The recommendation for QuiverLearn is **Option 3 (Hybrid Content Collection)** with elements from Option 1, balancing structure, simplicity, and future flexibility.
