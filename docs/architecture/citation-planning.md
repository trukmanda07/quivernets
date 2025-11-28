# Citation System Architecture

## Overview

The citation system will follow a **Domain-Driven Design (DDD)** architecture with clean separation between domain models, services, repositories, and infrastructure. This architecture integrates seamlessly with the existing blog and presentation systems, providing academic-quality citation management for both content types.

## Current State Analysis

### Existing Systems

The platform currently has two mature content systems:

1. **Blog System** - Rich DDD architecture with domain models, services, and repositories
2. **Presentation System** - Similar DDD architecture aligned with blog structure

### Citation Status

**Current State:** No existing citation functionality

Search results for "citation", "reference", "cite", "bibliography" returned only partial mentions in some service/test files but no implemented citation system.

### Integration Points

Both systems provide clear integration points for citations:

**Blog Posts:**
- Content stored in markdown/MDX with YAML frontmatter
- Schema validation via Zod in `src/content/config.ts`
- Rich domain model in `src/domain/blog/BlogPost.ts`
- Service layer in `src/services/BlogPostService.ts`
- Rendering via `src/layouts/BlogPost.astro`

**Presentations:**
- Metadata stored in JSON files (`metadata.json`)
- Schema validation via Zod
- Domain model in `src/domain/presentation/Presentation.ts`
- Service layer in `src/services/presentation/PresentationService.ts`
- Rendering via RevealLayout

---

## Proposed Architecture Layers

### 1. Domain Layer (`src/domain/citation/`)

Contains the core business logic and domain models for citations.

#### **Citation Domain Model** (`Citation.ts`)

Rich domain model that encapsulates citation behavior and validation.

**Key Features:**
- Validates citation data (authors, title, publication, year, etc.)
- Supports multiple citation types (article, book, website, paper, other)
- Provides formatting methods for different citation styles
- Type-safe operations
- DOI and URL validation

**Behavior Methods:**

```typescript
// Validation
hasAuthors(): boolean
hasValidDOI(): boolean
hasValidURL(): boolean
isComplete(): boolean

// Type checks
isArticle(): boolean
isBook(): boolean
isWebsite(): boolean
isPaper(): boolean

// Formatting methods
toAPA(): string
toMLA(): string
toChicago(): string
toIEEE(): string
toBibTeX(): string

// Metadata
getId(): string
getAuthors(): string[]
getFormattedAuthors(format: CitationFormat): string
getTitle(): string
getYear(): number | undefined
getAccessDate(): Date | undefined

// Comparison
equals(other: Citation): boolean
matches(query: string): boolean

// Factory methods
static fromFrontmatter(data: CitationData): Citation
static fromJSON(data: any): Citation
static createMany(dataArray: CitationData[]): Citation[]
```

**Example Usage:**
```typescript
const citation = new Citation({
  id: 'smith2020',
  authors: ['John Smith', 'Jane Doe'],
  title: 'Machine Learning Fundamentals',
  publication: 'Journal of AI Research',
  year: 2020,
  doi: '10.1234/example',
  type: 'article'
});

// Format in different styles
console.log(citation.toAPA());
// Output: Smith, J., & Doe, J. (2020). Machine Learning Fundamentals. Journal of AI Research. https://doi.org/10.1234/example

console.log(citation.toMLA());
// Output: Smith, John, and Jane Doe. "Machine Learning Fundamentals." Journal of AI Research, 2020.

// Validation
if (citation.hasValidDOI() && citation.isComplete()) {
  console.log('Citation is valid and complete');
}
```

#### **CitationData Interface**

Type definition for citation data:

```typescript
export interface CitationData {
  id: string;                    // Unique identifier (e.g., "smith2020")
  authors?: string[];            // ["John Smith", "Jane Doe"]
  title: string;                 // Required: Citation title
  publication?: string;          // Journal/book/website name
  year?: number;                 // Publication year
  url?: string;                  // Web URL
  doi?: string;                  // Digital Object Identifier
  type?: CitationType;           // article, book, website, paper, other
  accessDate?: Date;             // For web citations
  pages?: string;                // Page numbers (e.g., "123-145")
  volume?: number;               // Journal volume
  issue?: number;                // Journal issue
  publisher?: string;            // Book publisher
  edition?: string;              // Book edition
}

export type CitationType = 'article' | 'book' | 'website' | 'paper' | 'other';
export type CitationFormat = 'apa' | 'mla' | 'chicago' | 'ieee';
```

### 2. Service Layer (`src/services/citation/`)

Orchestrates citation business logic and provides clean APIs.

#### **CitationService** (`CitationService.ts`)

Application service for citation operations.

**Methods:**

```typescript
// Format citations
static formatCitation(citation: Citation, format: CitationFormat): string
static formatCitations(citations: Citation[], format: CitationFormat): string[]

// Generate bibliography
static generateBibliography(
  citations: Citation[],
  format: CitationFormat,
  options?: BibliographyOptions
): string

// Inline citation generation
static generateInlineCitation(
  citation: Citation,
  format: CitationFormat,
  style?: 'numeric' | 'author-year'
): string

// Validation
static validateCitation(data: CitationData): ValidationResult
static validateCitations(dataArray: CitationData[]): ValidationResult[]

// Sorting
static sortCitations(
  citations: Citation[],
  sortBy: 'author' | 'year' | 'title'
): Citation[]

// Search
static findCitationById(citations: Citation[], id: string): Citation | null
static filterByType(citations: Citation[], type: CitationType): Citation[]
static searchCitations(citations: Citation[], query: string): Citation[]
```

**Options:**
```typescript
interface BibliographyOptions {
  sortBy?: 'author' | 'year' | 'title';
  groupByType?: boolean;
  includeAccessDates?: boolean;
  hanging_indent?: boolean;
}

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}
```

**Example Usage:**
```typescript
import { CitationService } from '@services/citation/CitationService';
import { Citation } from '@domain/citation/Citation';

// Format a single citation
const citation = new Citation(citationData);
const apaFormat = CitationService.formatCitation(citation, 'apa');

// Generate bibliography
const bibliography = CitationService.generateBibliography(citations, 'apa', {
  sortBy: 'author',
  includeAccessDates: true
});

// Inline citation
const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');
// Output: (Smith & Doe, 2020)

// Validation
const result = CitationService.validateCitation(citationData);
if (!result.valid) {
  console.log('Errors:', result.errors);
}
```

### 3. Infrastructure Layer (`src/infrastructure/citation/`)

Handles data access and external integrations.

#### **CitationRepository** (`CitationRepository.ts`)

Interface for citation data access:

```typescript
interface CitationRepository {
  // Load citations from content
  getCitationsForBlogPost(slug: string, language: Language): Promise<Citation[]>;
  getCitationsForPresentation(slug: string, language: Language): Promise<Citation[]>;

  // Cache operations
  clearCache(): void;
}
```

#### **FrontmatterCitationRepository** (`FrontmatterCitationRepository.ts`)

Concrete implementation that loads citations from content frontmatter/metadata.

**Key Features:**
- Reads citations from blog frontmatter (YAML)
- Reads citations from presentation metadata (JSON)
- Built-in caching to avoid repeated parsing
- Validates citation data on load
- Converts raw data to domain models

**Example Usage:**
```typescript
import { getDefaultCitationRepository } from '@infrastructure/citation/FrontmatterCitationRepository';

const repository = getDefaultCitationRepository();
const citations = await repository.getCitationsForBlogPost('intro-to-ml', 'en');
```

### 4. Component Layer (`src/components/citation/`)

Astro components for rendering citations.

#### **Bibliography.astro**

Displays full bibliography at bottom of post/presentation.

**Props:**
```typescript
interface Props {
  citations: Citation[];
  format?: CitationFormat;  // Default: 'apa'
  title?: string;           // Default: 'References'
  sortBy?: 'author' | 'year' | 'title';
  groupByType?: boolean;
}
```

**Example Usage:**
```astro
---
import Bibliography from '@components/citation/Bibliography.astro';
---

<Bibliography
  citations={citations}
  format="apa"
  title="References"
  sortBy="author"
/>
```

#### **InlineCitation.astro**

Renders inline citations within content.

**Props:**
```typescript
interface Props {
  citationId: string;
  citations: Citation[];
  format?: CitationFormat;
  style?: 'numeric' | 'author-year';
}
```

**Example Usage:**
```astro
Recent research <InlineCitation citationId="smith2020" citations={citations} /> shows...
```

#### **CitationLink.astro**

Creates clickable citation links that scroll to bibliography.

**Props:**
```typescript
interface Props {
  citationId: string;
  text?: string;  // Custom link text
}
```

### 5. Schema Layer (`src/content/config.ts`)

Zod schema definitions for type-safe citations.

**Citation Schema:**

```typescript
import { z } from 'zod';

const citationSchema = z.object({
  id: z.string(),                                    // Required unique ID
  authors: z.array(z.string()).optional(),           // Author names
  title: z.string(),                                 // Required title
  publication: z.string().optional(),                // Journal/book name
  year: z.number().optional(),                       // Publication year
  url: z.string().url().optional(),                  // Web URL
  doi: z.string().optional(),                        // DOI
  type: z.enum(['article', 'book', 'website', 'paper', 'other']).optional(),
  accessDate: z.coerce.date().optional(),            // Access date for web
  pages: z.string().optional(),                      // Page numbers
  volume: z.number().optional(),                     // Journal volume
  issue: z.number().optional(),                      // Journal issue
  publisher: z.string().optional(),                  // Publisher
  edition: z.string().optional(),                    // Edition
});
```

**Updated Blog Schema:**

```typescript
const blogSchema = z.object({
  // ... existing fields ...
  citations: z.array(citationSchema).optional(),
  citationFormat: z.enum(['apa', 'mla', 'chicago', 'ieee']).default('apa'),
});
```

**Updated Presentation Metadata:**

```typescript
// In presentation metadata.json
{
  "title": "...",
  // ... existing fields ...
  "citations": [
    {
      "id": "smith2020",
      "authors": ["John Smith"],
      "title": "Example Article",
      "year": 2020,
      "type": "article"
    }
  ],
  "citationFormat": "apa"
}
```

---

## Data Flow

### Complete Citation Flow

```
1. Content Author (Adds citations to frontmatter/metadata)
   ↓
2. Content File (Markdown frontmatter or JSON metadata)
   ↓ validated by
3. Zod Schema (src/content/config.ts)
   ↓ loaded by
4. CitationRepository (Infrastructure Layer)
   ↓ creates
5. Citation[] (Rich domain models)
   ↓ processed by
6. CitationService (Service Layer)
   ↓ formatted & returned to
7. Astro Page/Layout (Presentation Layer)
   ↓ renders using
8. Bibliography/InlineCitation Components
   ↓ displays
9. User sees formatted citations
```

### Citation Rendering Flow

```
Blog Post Load:
Page → BlogPostService → BlogPost Domain Model
  → CitationRepository → Citation[] Domain Models
  → CitationService → Formatted Strings
  → Bibliography Component → Rendered HTML

Presentation Load:
Page → PresentationService → Presentation Domain Model
  → CitationRepository → Citation[] Domain Models
  → CitationService → Formatted Strings
  → Bibliography Component → Rendered HTML
```

---

## File Structure

```
src/
├── domain/
│   └── citation/
│       └── Citation.ts                    # Citation domain model
│
├── services/
│   └── citation/
│       └── CitationService.ts             # Citation formatting & validation
│
├── infrastructure/
│   └── citation/
│       ├── CitationRepository.ts          # Repository interface
│       └── FrontmatterCitationRepository.ts # Frontmatter implementation
│
├── components/
│   └── citation/
│       ├── Bibliography.astro             # Full bibliography display
│       ├── InlineCitation.astro           # Inline citation links
│       └── CitationLink.astro             # Clickable citation refs
│
├── content/
│   ├── config.ts                          # Updated schemas
│   ├── blog-en/
│   │   └── example-post.mdx               # With citations in frontmatter
│   └── presentations-en/
│       └── example-presentation/
│           └── metadata.json              # With citations array
│
└── layouts/
    └── BlogPost.astro                     # Updated to include Bibliography
```

---

## Usage in Content

### Blog Post Frontmatter

```yaml
---
title: 'Machine Learning Fundamentals'
description: 'An introduction to ML concepts'
pubDate: 2025-11-08
category: 'Machine Learning'
difficulty: 'beginner'
language: en

citations:
  - id: goodfellow2016
    authors: ["Ian Goodfellow", "Yoshua Bengio", "Aaron Courville"]
    title: "Deep Learning"
    publisher: "MIT Press"
    year: 2016
    type: "book"

  - id: lecun2015
    authors: ["Yann LeCun", "Yoshua Bengio", "Geoffrey Hinton"]
    title: "Deep learning"
    publication: "Nature"
    year: 2015
    volume: 521
    pages: "436-444"
    doi: "10.1038/nature14539"
    type: "article"

  - id: tensorflow2023
    title: "TensorFlow Documentation"
    url: "https://www.tensorflow.org/guide"
    accessDate: 2023-10-15
    type: "website"

citationFormat: apa
---

# Introduction

Deep learning has revolutionized AI [@goodfellow2016]. Recent advances [@lecun2015]
have shown remarkable results...

For practical implementation, see the official documentation [@tensorflow2023].
```

### Presentation Metadata

```json
{
  "title": "Introduction to Neural Networks",
  "description": "A comprehensive overview",
  "pubDate": "2025-11-08T00:00:00.000Z",
  "category": "Machine Learning",
  "difficulty": "intermediate",
  "language": "en",
  "estimatedTime": 45,
  "totalSlides": 15,
  "author": "QuiverLearn",

  "citations": [
    {
      "id": "rosenblatt1958",
      "authors": ["Frank Rosenblatt"],
      "title": "The perceptron: a probabilistic model for information storage and organization in the brain",
      "publication": "Psychological Review",
      "year": 1958,
      "volume": 65,
      "issue": 6,
      "pages": "386-408",
      "doi": "10.1037/h0042519",
      "type": "article"
    }
  ],

  "citationFormat": "ieee"
}
```

---

## Usage in Astro Pages

### Blog Post Layout

```astro
---
// src/layouts/BlogPost.astro
import { CitationService } from '@services/citation/CitationService';
import { getDefaultCitationRepository } from '@infrastructure/citation/FrontmatterCitationRepository';
import Bibliography from '@components/citation/Bibliography.astro';

const { slug, data } = Astro.props;

// Load citations from frontmatter
const citationRepo = getDefaultCitationRepository();
const citations = await citationRepo.getCitationsForBlogPost(slug, data.language);

const citationFormat = data.citationFormat || 'apa';
---

<article>
  <h1>{data.title}</h1>

  <!-- Main content -->
  <slot />

  <!-- Bibliography section -->
  {citations.length > 0 && (
    <section class="bibliography-section">
      <Bibliography
        citations={citations}
        format={citationFormat}
        sortBy="author"
      />
    </section>
  )}

  <!-- Related posts -->
  <aside class="related-posts">
    <!-- ... -->
  </aside>
</article>
```

### Presentation Page

```astro
---
// src/pages/[lang]/presentations/[...slug].astro
import { getDefaultPresentationService } from '@services/presentation/PresentationService';
import { getDefaultCitationRepository } from '@infrastructure/citation/FrontmatterCitationRepository';
import Bibliography from '@components/citation/Bibliography.astro';

const { slug } = Astro.params;
const service = getDefaultPresentationService();
const presentation = await service.getPresentationBySlug(slug, 'en');

// Load citations
const citationRepo = getDefaultCitationRepository();
const citations = await citationRepo.getCitationsForPresentation(slug, 'en');
---

<div class="reveal">
  <div class="slides">
    {presentation.slides.map(slide => (
      <section set:html={slide.content} />
    ))}

    <!-- Bibliography slide -->
    {citations.length > 0 && (
      <section>
        <Bibliography
          citations={citations}
          format={presentation.citationFormat || 'apa'}
          title="References"
        />
      </section>
    )}
  </div>
</div>
```

---

## Implementation Benefits

### 1. **Consistency**
- Same citation format across all blog posts and presentations
- Standardized citation data structure
- Reusable formatting logic

### 2. **Flexibility**
- Support for multiple citation formats (APA, MLA, Chicago, IEEE)
- Easy to add new citation types or fields
- Can switch citation style per post/presentation

### 3. **Maintainability**
- Citations stored with content (not in separate database)
- Type-safe via Zod schema
- Clear separation of concerns (domain, service, infrastructure)

### 4. **Testability**
- Domain models testable in isolation
- Service layer testable with mock citations
- Repository testable with mock data

### 5. **Academic Quality**
- Professional citation formatting
- DOI support for academic articles
- Access date tracking for web sources

### 6. **User Experience**
- Inline citations link to bibliography
- Bibliography auto-sorted alphabetically
- Responsive design for mobile/desktop

---

## Testing Strategy

### Domain Model Tests

```typescript
// tests/unit/domain/Citation.test.ts
import { Citation } from '@domain/citation/Citation';

describe('Citation', () => {
  it('should validate required fields', () => {
    expect(() => new Citation({ id: '', title: '' })).toThrow();
  });

  it('should format citation in APA style', () => {
    const citation = new Citation({
      id: 'smith2020',
      authors: ['John Smith', 'Jane Doe'],
      title: 'Test Article',
      publication: 'Journal of Testing',
      year: 2020
    });

    const apa = citation.toAPA();
    expect(apa).toContain('Smith, J., & Doe, J. (2020)');
  });

  it('should validate DOI format', () => {
    const citation = new Citation({
      id: 'test',
      title: 'Test',
      doi: '10.1234/example'
    });

    expect(citation.hasValidDOI()).toBe(true);
  });
});
```

### Service Tests

```typescript
// tests/unit/services/CitationService.test.ts
import { CitationService } from '@services/citation/CitationService';

describe('CitationService', () => {
  it('should generate bibliography in APA format', () => {
    const bibliography = CitationService.generateBibliography(
      citations,
      'apa',
      { sortBy: 'author' }
    );

    expect(bibliography).toContain('References');
    expect(bibliography).toMatch(/\w+, \w\. \(\d{4}\)/); // APA format
  });

  it('should validate citation data', () => {
    const result = CitationService.validateCitation({
      id: 'test',
      title: 'Test Citation',
      authors: ['Author Name']
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
```

---

## Migration Plan

### Phase 1: Foundation (Domain & Service)
1. Create `Citation` domain model with validation
2. Implement `CitationService` with formatting methods
3. Write comprehensive tests (target: 100% coverage)
4. Add Zod schema to `src/content/config.ts`

### Phase 2: Infrastructure
1. Create `CitationRepository` interface
2. Implement `FrontmatterCitationRepository`
3. Add caching support
4. Test with mock data

### Phase 3: Components
1. Create `Bibliography.astro` component
2. Create `InlineCitation.astro` component
3. Style components for responsive design
4. Test rendering on sample posts

### Phase 4: Integration
1. Update `BlogPost.astro` layout
2. Update presentation pages
3. Add citations to existing sample posts
4. Create documentation for content authors

### Phase 5: Enhancement
1. Add BibTeX export
2. Add citation search/filtering
3. Add citation analytics (most cited sources)
4. Consider citation preview tooltips

---

## Future Enhancements

Potential improvements to consider:

1. **Citation Import**
   - Import from DOI (fetch metadata automatically)
   - Import from BibTeX files
   - Import from reference managers (Zotero, Mendeley)

2. **Advanced Features**
   - Footnote-style citations
   - Annotation support (quotes with page numbers)
   - Citation count tracking
   - Most cited sources analytics

3. **Export Options**
   - Export bibliography as BibTeX
   - Export as RIS format
   - PDF generation with citations

4. **Interactive Features**
   - Citation preview on hover
   - Click to expand citation details
   - Search citations across all posts

5. **Integration**
   - CrossRef API integration
   - PubMed integration
   - Google Scholar integration

---

## Architectural Decisions Summary

| Aspect | Decision | Rationale |
|--------|----------|-----------|
| **Storage** | Frontmatter/metadata | Citations stay with content, easy versioning |
| **Citation Formats** | APA, MLA, Chicago, IEEE | Cover academic, humanities, sciences |
| **Inline Citations** | Component-based | Reusable, type-safe, testable |
| **Bibliography** | Component-based | Consistent rendering, easy styling |
| **Validation** | Zod schema + domain model | Type safety + business rules |
| **Both Content Types** | Shared service layer | DRY principle, consistent behavior |
| **Repository Pattern** | Interface + implementation | Testable, swappable data source |
| **Domain Model** | Rich behavior | Encapsulates formatting logic |

---

## Conclusion

The citation system architecture follows the established DDD patterns used in the blog and presentation systems. By implementing citations through domain models, services, and infrastructure layers, we ensure:

- ✅ **Clean architecture** aligned with existing codebase
- ✅ **Type safety** via Zod schemas and TypeScript
- ✅ **Academic quality** with proper citation formatting
- ✅ **Maintainability** through clear separation of concerns
- ✅ **Flexibility** to support multiple citation formats
- ✅ **Testability** at all layers
- ✅ **Backward compatibility** (citations are optional)

The system is designed to be production-ready, highly testable, and provides a solid foundation for academic and professional content.

---

**Related Documentation:**
- `/docs/architecture/blog-architecture.md` - Blog system architecture reference
- `/docs/architecture/presentation-architecture.md` - Presentation system architecture reference
- `/docs/architecture/phase-4-summary.md` - Blog DDD implementation details
- `/docs/architecture/phase-5-migration-completed.md` - Presentation DDD implementation details
