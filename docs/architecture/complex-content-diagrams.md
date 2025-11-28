# Complex Content Handling - Architecture Diagrams

**Reference:** [complex-content-handling-plan.md](./complex-content-handling-plan.md)  
**Date:** 2025-11-27

---

## Overview: Content Flow

```
┌──────────────────────────────────────────────────────────────┐
│                     SOURCE CONTENT                            │
│          (Obsidian Markdown with Images)                      │
│                                                               │
│  • Markdown files (.md)                                      │
│  • Embedded images ![[Pasted image...]]                      │
│  • Python code blocks                                        │
│  • Mathematical notation                                     │
└──────────────────────────────────────────────────────────────┘
                            │
                            │ Conversion Process
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐  ┌──────────────────┐  ┌─────────────┐
│  Option A    │  │    Option B      │  │  Option C   │
│ CLI Script   │  │ File Watcher     │  │ AI-Powered  │
└──────────────┘  └──────────────────┘  └─────────────┘
        │                   │                   │
        └───────────────────┼───────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    CONVERTED CONTENT                          │
│                  (Astro MDX Format)                          │
│                                                               │
│  src/content/blog-en/article/                                │
│    ├── index.mdx          ← Blog content                     │
│    └── images/            ← Optimized images                 │
│                                                               │
│  src/content/presentations-en/article/  (Option C)           │
│    ├── metadata.json      ← Presentation metadata            │
│    ├── slide-*.html       ← Individual slides                │
└──────────────────────────────────────────────────────────────┘
                            │
                            │ Astro Build Process
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    PRODUCTION WEBSITE                         │
│                                                               │
│  • Optimized HTML                                            │
│  • WebP/AVIF images                                          │
│  • Syntax-highlighted code                                   │
│  • Interactive presentations                                 │
└──────────────────────────────────────────────────────────────┘
```

---

## Option A: Semi-Automated CLI Converter

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   INPUT                                      │
├─────────────────────────────────────────────────────────────┤
│  Source File:  article.md                                   │
│  CLI Options:  --slug, --category, --tags, etc.            │
│  Images:       Located via ![[...]] references              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│          ObsidianToMDXConverter (TypeScript)                 │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────────────────────────────────────────┐        │
│  │  1. Parse Markdown                             │        │
│  │     - Extract frontmatter metadata             │        │
│  │     - Identify sections and structure          │        │
│  └────────────────────────────────────────────────┘        │
│                          │                                   │
│                          ▼                                   │
│  ┌────────────────────────────────────────────────┐        │
│  │  2. Extract Image References                   │        │
│  │     - Find all ![[image.png]] patterns         │        │
│  │     - Validate image files exist               │        │
│  │     - Generate semantic names                  │        │
│  └────────────────────────────────────────────────┘        │
│                          │                                   │
│                          ▼                                   │
│  ┌────────────────────────────────────────────────┐        │
│  │  3. Copy & Organize Images                     │        │
│  │     - Create target images/ folder             │        │
│  │     - Copy files with new names                │        │
│  │     - Track original → new mapping             │        │
│  └────────────────────────────────────────────────┘        │
│                          │                                   │
│                          ▼                                   │
│  ┌────────────────────────────────────────────────┐        │
│  │  4. Convert Syntax                             │        │
│  │     - ![[image]] → <Image src={} />           │        │
│  │     - Add code block wrappers                  │        │
│  │     - Preserve math notation                   │        │
│  └────────────────────────────────────────────────┘        │
│                          │                                   │
│                          ▼                                   │
│  ┌────────────────────────────────────────────────┐        │
│  │  5. Generate MDX File                          │        │
│  │     - Create frontmatter (YAML)                │        │
│  │     - Add imports (Image, components)          │        │
│  │     - Write converted content                  │        │
│  └────────────────────────────────────────────────┘        │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    OUTPUT                                    │
├─────────────────────────────────────────────────────────────┤
│  src/content/blog-en/article-slug/                          │
│    ├── index.mdx                                            │
│    └── images/                                              │
│        ├── semantic-name-1.png                              │
│        └── semantic-name-2.png                              │
│                                                              │
│  Console Output:                                            │
│    ✅ Converted: Article Title                             │
│    ✅ Extracted 5 images                                    │
│    ⚠️  Manual step: Add alt text to images                 │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

```
INPUT MARKDOWN:
┌────────────────────────────────────────┐
│ # Article Title                        │
│                                        │
│ Some text content here.                │
│                                        │
│ ![[Pasted image 20251126071039.png]]  │
│                                        │
│ ```python                              │
│ def example():                         │
│     return "hello"                     │
│ ```                                    │
└────────────────────────────────────────┘
              │
              │ Conversion
              ▼
OUTPUT MDX:
┌────────────────────────────────────────┐
│ ---                                    │
│ title: 'Article Title'                 │
│ category: 'Mathematics'                │
│ hasCode: true                          │
│ language: en                           │
│ ---                                    │
│                                        │
│ import { Image } from 'astro:assets';  │
│ import img1 from './images/img1.png';  │
│                                        │
│ # Article Title                        │
│                                        │
│ Some text content here.                │
│                                        │
│ <Image                                 │
│   src={img1}                          │
│   alt="TODO: Add description"         │
│   width={800}                          │
│   height={600}                         │
│ />                                     │
│                                        │
│ ```python                              │
│ def example():                         │
│     return "hello"                     │
│ ```                                    │
└────────────────────────────────────────┘
```

---

## Option B: Automated Pipeline with File Watcher

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    INBOX DIRECTORY                           │
│              (content-inbox/to-process/)                     │
├─────────────────────────────────────────────────────────────┤
│  article.md              ← Source markdown                   │
│  article.config.yaml     ← Metadata config                   │
│  article-images/         ← Image folder                      │
│    ├── Pasted image 1.png                                   │
│    └── Pasted image 2.png                                   │
└─────────────────────────────────────────────────────────────┘
              │
              │ File Watcher (Chokidar)
              │ Detects new .md files
              ▼
┌─────────────────────────────────────────────────────────────┐
│           ContentPipelineWatcher Service                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Detect new file                                         │
│  2. Load config YAML                                        │
│  3. Validate inputs                                         │
│  4. Trigger conversion pipeline                             │
│  5. Handle errors with retry                                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────────┐
│              Conversion Pipeline                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────┐  ┌─────────────────┐                │
│  │ Image Processor  │  │ MDX Generator   │                │
│  │                  │  │                 │                │
│  │ • Copy images    │  │ • Parse content │                │
│  │ • Optimize       │  │ • Convert syntax│                │
│  │ • Generate alt   │  │ • Add imports   │                │
│  │   text (AI)      │  │ • Frontmatter   │                │
│  └──────────────────┘  └─────────────────┘                │
│           │                      │                          │
│           └──────────┬───────────┘                          │
│                      │                                      │
└──────────────────────┼──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Decision Point                              │
│                                                              │
│           Success?          Error?                          │
│              │                │                              │
│              ▼                ▼                              │
│    ┌─────────────┐   ┌──────────────┐                      │
│    │ PROCESSED/  │   │  ERRORS/     │                      │
│    │ (archived)  │   │  (for review)│                      │
│    └─────────────┘   └──────────────┘                      │
└─────────────────────────────────────────────────────────────┘
              │                    │
              │                    │
              ▼                    ▼
    ┌──────────────────┐   ┌────────────────┐
    │ Blog Content     │   │ Error Log      │
    │ (ready to use)   │   │ (needs manual  │
    │                  │   │  intervention)  │
    └──────────────────┘   └────────────────┘
```

### File Watcher Flow

```
MONITORING LOOP:
┌─────────────────────────────────────────┐
│  while (service running) {              │
│    watch inbox for changes              │
│                                         │
│    on new file detected:                │
│      ├─ validate file format            │
│      ├─ check for config file           │
│      ├─ verify images present           │
│      └─ trigger pipeline                │
│  }                                      │
└─────────────────────────────────────────┘

PIPELINE EXECUTION:
┌─────────────────────────────────────────┐
│  try {                                  │
│    1. Load config                       │
│    2. Convert content                   │
│    3. Process images                    │
│    4. Write output                      │
│    5. Move to processed/                │
│    6. Notify success ✅                 │
│  } catch (error) {                      │
│    1. Log error details                 │
│    2. Move to errors/                   │
│    3. Notify failure ❌                 │
│  }                                      │
└─────────────────────────────────────────┘
```

### Config File Format

```yaml
# article.config.yaml
slug: article-slug-here
language: en
category: Mathematics
tags:
  - probability
  - python
  - bayesian-inference
difficulty: intermediate
featured: false
estimatedReadingTime: 15

# Optional: AI-generated if not provided
imageAltText:
  "Pasted image 20251126071039.png": "Diagram of permutations"
  "Pasted image 20251126070709.png": "Visualization of elimination"

# Presentation generation
createPresentation: true
presentationSlides: auto
```

---

## Option C: AI-Powered Unified Converter

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    INPUT                                     │
│          Source Markdown File                                │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              AI Content Analyzer                             │
│           (Claude 3.5 Sonnet API)                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Analyzes content to determine:                             │
│  • Title and description                                    │
│  • Appropriate category and tags                            │
│  • Difficulty level                                         │
│  • Content sections and structure                           │
│  • Key concepts for slides                                  │
│  • Semantic image names                                     │
│  • Descriptive alt text                                     │
│                                                              │
│  Returns: ContentAnalysis JSON                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│           Unified Content Converter                          │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│         Based on AI analysis, generates:                    │
│                                                              │
│  ┌──────────────────────────────────────────────┐          │
│  │  Content Conversion Plan                     │          │
│  │  • Blog output path                          │          │
│  │  • Presentation output path                  │          │
│  │  • Image processing instructions             │          │
│  │  • Code block handling                       │          │
│  └──────────────────────────────────────────────┘          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          │
        ┌─────────────────┴─────────────────┐
        │                                    │
        ▼                                    ▼
┌──────────────────────┐          ┌──────────────────────┐
│  Blog Post Generator │          │ Presentation Gen.    │
├──────────────────────┤          ├──────────────────────┤
│                      │          │                      │
│ • Convert to MDX     │          │ • Break into slides  │
│ • Add components     │          │ • Extract key points │
│ • Process images     │          │ • Format for mobile  │
│ • Generate imports   │          │ • Generate metadata  │
│                      │          │                      │
└──────────────────────┘          └──────────────────────┘
        │                                    │
        └─────────────────┬─────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                 Asset Processor                              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  • Copy images to content folders                           │
│  • Rename with semantic names                               │
│  • Optimize for web (WebP/AVIF)                             │
│  • Generate thumbnails                                      │
│  • Validate all references                                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│           DUAL OUTPUT (Blog + Presentation)                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  src/content/blog-en/article/                               │
│    ├── index.mdx          ← Full blog post                  │
│    └── images/            ← Optimized images                │
│                                                              │
│  src/content/presentations-en/article/                      │
│    ├── metadata.json      ← Presentation info               │
│    ├── slide-metadata.json ← Slide index                    │
│    ├── slide-01.html      ← Opening slide                   │
│    ├── slide-02.html      ← Content slides                  │
│    └── ...                                                  │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### AI Analysis Flow

```
STEP 1: CONTENT SUBMISSION
┌────────────────────────────────────────┐
│  User provides:                        │
│  • Markdown file                       │
│  • Basic options (language, etc.)      │
└────────────────────────────────────────┘
              │
              ▼
STEP 2: AI ANALYSIS
┌────────────────────────────────────────┐
│  Claude API analyzes:                  │
│                                        │
│  1. Overall topic and theme            │
│  2. Target audience and difficulty     │
│  3. Main sections and structure        │
│  4. Key concepts and examples          │
│  5. Image content and purpose          │
│  6. Code functionality                 │
│                                        │
│  Time: ~5-10 seconds                   │
│  Cost: ~$0.10-0.20 per analysis        │
└────────────────────────────────────────┘
              │
              ▼
STEP 3: GENERATION PLAN
┌────────────────────────────────────────┐
│  {                                     │
│    title: "Article Title",            │
│    category: "Mathematics",           │
│    tags: ["prob", "python"],          │
│    difficulty: "intermediate",        │
│    sections: [                        │
│      {                                │
│        heading: "Introduction",       │
│        type: "text",                  │
│        suitable_for_slide: true       │
│      },                               │
│      {                                │
│        heading: "Example",            │
│        type: "image",                 │
│        image_alt: "Permutations...",  │
│        suitable_for_slide: true       │
│      }                                │
│    ],                                 │
│    images: [                          │
│      {                                │
│        original: "Pasted image...",   │
│        semantic_name: "permutations", │
│        alt: "Diagram showing..."      │
│      }                                │
│    ]                                  │
│  }                                    │
└────────────────────────────────────────┘
              │
              ▼
STEP 4: AUTOMATED GENERATION
┌────────────────────────────────────────┐
│  Blog Generator:                       │
│  • Uses analysis for frontmatter       │
│  • Inserts semantic image names        │
│  • Adds AI-generated alt text          │
│                                        │
│  Presentation Generator:               │
│  • Creates slides from sections        │
│  • Extracts key points                 │
│  • Formats for mobile view             │
│                                        │
│  Time: ~1-2 seconds                    │
│  Cost: $0 (no AI calls)                │
└────────────────────────────────────────┘
```

### Presentation Auto-Generation Logic

```
CONTENT SECTION ANALYSIS:
┌────────────────────────────────────────┐
│  For each section in markdown:         │
│                                        │
│  IF section has:                       │
│    • Heading + short text + image      │
│    → Create EXAMPLE slide              │
│                                        │
│    • Heading + definition              │
│    → Create DEFINITION slide           │
│                                        │
│    • Heading + code block              │
│    → Create CODE slide                 │
│                                        │
│    • Heading + bullet points           │
│    → Create KEY POINTS slide           │
│                                        │
│    • Long text (> 200 words)           │
│    → Extract key concepts              │
│    → Create SUMMARY slide              │
│                                        │
└────────────────────────────────────────┘

SLIDE TEMPLATE MAPPING:
┌────────────────────────────────────────┐
│  EXAMPLE → example-with-image.html     │
│  DEFINITION → definition-box.html      │
│  CODE → code-block.html                │
│  KEY_POINTS → bullet-list.html         │
│  SUMMARY → key-concepts.html           │
└────────────────────────────────────────┘

OUTPUT:
┌────────────────────────────────────────┐
│  slide-01.html  (Title)                │
│  slide-02.html  (Introduction)         │
│  slide-03.html  (Example with image)   │
│  slide-04.html  (Code block)           │
│  slide-05.html  (Key points)           │
│  ...                                   │
│  slide-N.html   (Conclusion)           │
└────────────────────────────────────────┘
```

---

## Image Processing Pipeline (All Options)

### Image Optimization Flow

```
INPUT IMAGE:
┌────────────────────────────────────────┐
│  Pasted image 20251126071039.png       │
│  Format: PNG                           │
│  Size: 2.5 MB                          │
│  Dimensions: 1920x1080                 │
└────────────────────────────────────────┘
              │
              ▼
STEP 1: COPY & RENAME
┌────────────────────────────────────────┐
│  New location:                         │
│  src/content/blog-en/article/images/   │
│    permutations-3balls.png             │
│                                        │
│  Semantic naming:                      │
│  • Describes content                   │
│  • SEO-friendly                        │
│  • Maintains original format           │
└────────────────────────────────────────┘
              │
              ▼
STEP 2: ASTRO BUILD-TIME OPTIMIZATION
┌────────────────────────────────────────┐
│  Astro + Sharp processing:             │
│                                        │
│  1. Generate WebP variant              │
│     permutations-3balls.webp           │
│     Size: ~400 KB (-84%)               │
│                                        │
│  2. Generate AVIF variant              │
│     permutations-3balls.avif           │
│     Size: ~250 KB (-90%)               │
│                                        │
│  3. Generate responsive sizes:         │
│     • 400w (mobile)                    │
│     • 800w (tablet)                    │
│     • 1200w (desktop)                  │
│     • 1600w (large desktop)            │
│                                        │
│  4. Generate blur placeholder          │
│     • Low-res 20x20 for loading        │
└────────────────────────────────────────┘
              │
              ▼
OUTPUT HTML:
┌────────────────────────────────────────┐
│  <picture>                             │
│    <source                             │
│      type="image/avif"                 │
│      srcset="...@400w, ...@800w, ..."  │
│    />                                  │
│    <source                             │
│      type="image/webp"                 │
│      srcset="...@400w, ...@800w, ..."  │
│    />                                  │
│    <img                                │
│      src="...png"                      │
│      alt="Diagram showing..."          │
│      loading="lazy"                    │
│      decoding="async"                  │
│    />                                  │
│  </picture>                            │
│                                        │
│  Browser automatically picks:          │
│  • Best format (AVIF > WebP > PNG)     │
│  • Best size (based on viewport)       │
└────────────────────────────────────────┘
```

---

## Code Block Processing

### Syntax Highlighting (All Options)

```
INPUT:
┌────────────────────────────────────────┐
│  ```python                             │
│  def permutation(keywords):            │
│      result = {}                       │
│      for perm in permutations(keywords)│
│          result[perm[0]].append(perm)  │
│      return result                     │
│  ```                                   │
└────────────────────────────────────────┘
              │
              ▼
PROCESSING:
┌────────────────────────────────────────┐
│  Shiki (built into Astro):             │
│  • Detects language: python            │
│  • Applies VS Code theme               │
│  • Generates syntax tokens             │
│  • Adds line numbers                   │
└────────────────────────────────────────┘
              │
              ▼
OUTPUT HTML:
┌────────────────────────────────────────┐
│  <pre class="language-python">         │
│    <code>                              │
│      <span class="keyword">def</span>  │
│      <span class="function">           │
│        permutation                     │
│      </span>                           │
│      <span class="punctuation">(       │
│      </span>                           │
│      ...                               │
│    </code>                             │
│  </pre>                                │
└────────────────────────────────────────┘
```

### Code Execution (Option C Only)

```
INPUT CODE:
┌────────────────────────────────────────┐
│  ```python                             │
│  print("Hello, World!")                │
│  result = 2 + 2                        │
│  print(f"Result: {result}")            │
│  ```                                   │
└────────────────────────────────────────┘
              │
              ▼
BUILD-TIME EXECUTION:
┌────────────────────────────────────────┐
│  CodeExecutor service:                 │
│                                        │
│  1. Extract code block                 │
│  2. Check cache for hash               │
│  3. If not cached:                     │
│     • Spawn Python subprocess          │
│     • Set 5-second timeout             │
│     • Capture stdout/stderr            │
│     • Cache result                     │
│  4. Return output                      │
│                                        │
│  Execution time: ~100ms                │
└────────────────────────────────────────┘
              │
              ▼
OUTPUT (Static):
┌────────────────────────────────────────┐
│  <div class="code-with-output">        │
│    <pre class="code">                  │
│      print("Hello, World!")            │
│      result = 2 + 2                    │
│      print(f"Result: {result}")        │
│    </pre>                              │
│    <div class="output">                │
│      <pre>                             │
│        Hello, World!                   │
│        Result: 4                       │
│      </pre>                            │
│    </div>                              │
│  </div>                                │
│                                        │
│  Note: Output is STATIC, computed      │
│  once during build, not at runtime     │
└────────────────────────────────────────┘
```

---

## Performance Impact Analysis

### Build Time Comparison

```
CURRENT STATE (No complex content):
┌────────────────────────────────────────┐
│  Total build time: ~9 seconds          │
│                                        │
│  Breakdown:                            │
│  • Astro compilation: 3s               │
│  • MDX processing: 2s                  │
│  • Static generation: 2s               │
│  • Asset copying: 1s                   │
│  • Misc: 1s                            │
└────────────────────────────────────────┘

WITH OPTION A (5 images):
┌────────────────────────────────────────┐
│  Total build time: ~12 seconds (+3s)   │
│                                        │
│  Additional:                           │
│  • Image optimization: 3s              │
│    (5 images × 0.6s each)              │
└────────────────────────────────────────┘

WITH OPTION B (5 images, AI alt text):
┌────────────────────────────────────────┐
│  Total build time: ~12 seconds (+3s)   │
│                                        │
│  Note: AI processing happens BEFORE    │
│  build, during conversion pipeline     │
└────────────────────────────────────────┘

WITH OPTION C (5 images, AI, code exec):
┌────────────────────────────────────────┐
│  Total build time: ~16 seconds (+7s)   │
│                                        │
│  Additional:                           │
│  • Image optimization: 3s              │
│  • AI analysis: 0s (pre-build)         │
│  • Code execution: 2s (cached)         │
│  • Presentation gen: 2s                │
└────────────────────────────────────────┘
```

### Runtime Performance

```
PAGE LOAD TIMELINE:

WITHOUT OPTIMIZATION:
┌─────────────────────────────────────────────┐
│ 0ms  │ HTML loaded                          │
│ 100ms│ CSS loaded                           │
│ 500ms│ First image starts (PNG, 2.5MB)     │
│ 2500ms│ First image loaded                 │ ← FCP
│ 5000ms│ All images loaded (5 × 2.5MB)      │ ← LCP
│      │                                      │
│ Total: 5 seconds, 12.5 MB transferred      │
└─────────────────────────────────────────────┘

WITH OPTIMIZATION (All Options):
┌─────────────────────────────────────────────┐
│ 0ms  │ HTML loaded                          │
│ 100ms│ CSS loaded                           │
│ 200ms│ Blur placeholder visible             │
│ 400ms│ First image (WebP, 400KB)           │ ← FCP
│ 1200ms│ All images loaded (5 × 400KB)      │ ← LCP
│      │                                      │
│ Total: 1.2 seconds, 2 MB transferred       │
│ Improvement: 76% faster, 84% less data     │
└─────────────────────────────────────────────┘
```

---

## Testing Strategy

### Unit Tests (All Options)

```
┌─────────────────────────────────────────────────────────────┐
│                   UNIT TEST COVERAGE                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Converter Tests:                                           │
│  ✓ parseMarkdown()                                          │
│  ✓ extractImageReferences()                                 │
│  ✓ convertImageSyntax()                                     │
│  ✓ generateFrontmatter()                                    │
│  ✓ copyImages()                                             │
│                                                              │
│  Image Processing Tests:                                    │
│  ✓ validateImageExists()                                    │
│  ✓ generateSemanticName()                                   │
│  ✓ optimizeImage()                                          │
│                                                              │
│  Code Block Tests:                                          │
│  ✓ extractCodeBlocks()                                      │
│  ✓ detectLanguage()                                         │
│  ✓ wrapInComponent()                                        │
│                                                              │
│  (Option C) AI Tests:                                       │
│  ✓ analyzeContent() (mocked)                                │
│  ✓ generateAltText() (mocked)                               │
│  ✓ breakIntoSlides()                                        │
│                                                              │
│  (Option C) Code Execution Tests:                           │
│  ✓ executePythonCode()                                      │
│  ✓ cacheExecutionResult()                                   │
│  ✓ handleExecutionTimeout()                                 │
│                                                              │
│  Target: 90%+ coverage                                      │
└─────────────────────────────────────────────────────────────┘
```

### Integration Tests

```
┌─────────────────────────────────────────────────────────────┐
│              INTEGRATION TEST SCENARIOS                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Scenario 1: Simple Conversion                              │
│  Given: Markdown file with 2 images                         │
│  When: Run converter                                        │
│  Then:                                                      │
│    • MDX file created                                       │
│    • Images copied to correct location                      │
│    • Image imports added                                    │
│    • Frontmatter valid                                      │
│                                                              │
│  Scenario 2: Complex Content                                │
│  Given: Markdown with images, code, math                    │
│  When: Run converter                                        │
│  Then:                                                      │
│    • All images converted                                   │
│    • Code blocks wrapped                                    │
│    • Math notation preserved                                │
│    • Builds without errors                                  │
│                                                              │
│  Scenario 3: Missing Images                                 │
│  Given: Markdown referencing non-existent images            │
│  When: Run converter                                        │
│  Then:                                                      │
│    • Clear error message                                    │
│    • Lists missing images                                   │
│    • Does not create partial output                         │
│                                                              │
│  Scenario 4: Presentation Generation (Option C)             │
│  Given: Markdown with suitable structure                    │
│  When: Run with --generate-presentation                     │
│  Then:                                                      │
│    • Blog MDX created                                       │
│    • Presentation slides created                            │
│    • Metadata files valid                                   │
│    • Images shared between both                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### E2E Tests

```
┌─────────────────────────────────────────────────────────────┐
│                   END-TO-END TEST FLOW                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. Conversion → Build → Deploy → Verify                   │
│                                                              │
│  Steps:                                                     │
│  • Convert real markdown file                               │
│  • Run Astro build                                          │
│  • Start preview server                                     │
│  • Load page in Playwright                                  │
│  • Verify:                                                  │
│    ✓ Page loads successfully                                │
│    ✓ All images render                                      │
│    ✓ Images are WebP/AVIF                                   │
│    ✓ Code syntax highlighted                                │
│    ✓ Math equations render                                  │
│    ✓ Lighthouse score > 90                                  │
│    ✓ Accessibility checks pass                              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Deployment Flow

### CI/CD Pipeline

```
┌─────────────────────────────────────────────────────────────┐
│                    GIT COMMIT                                │
│            (new content + images)                            │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                 CI PIPELINE (GitHub Actions)                 │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Step 1: Checkout Code                                      │
│  • Pull latest commit                                       │
│  • Install dependencies (npm ci)                            │
│                                                              │
│  Step 2: Run Tests                                          │
│  • Unit tests (Vitest)                                      │
│  • Lint checks (ESLint)                                     │
│  • Type checks (TypeScript)                                 │
│                                                              │
│  Step 3: Build Site                                         │
│  • Run astro build                                          │
│  • Optimize images                                          │
│  • Generate static pages                                    │
│                                                              │
│  Step 4: E2E Tests                                          │
│  • Start preview server                                     │
│  • Run Playwright tests                                     │
│  • Check Lighthouse scores                                  │
│                                                              │
│  Step 5: Deploy                                             │
│  • Push to CDN (Netlify/Vercel)                            │
│  • Invalidate cache                                         │
│  • Update deployment status                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                 PRODUCTION SITE                              │
│              (quivernets.com)                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Summary: Decision Matrix

```
┌──────────────────────────────────────────────────────────────────┐
│                    WHICH OPTION TO CHOOSE?                        │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Question 1: How many files to convert?                          │
│  ├─ 1-5 files        → Option A (simple, fast)                   │
│  ├─ 6-15 files       → Option A or B (automation starts to pay)  │
│  └─ 15+ files        → Option B or C (automation essential)      │
│                                                                   │
│  Question 2: Need presentations?                                 │
│  ├─ No               → Option A or B                             │
│  └─ Yes              → Option C (dual output)                    │
│                                                                   │
│  Question 3: Budget for AI?                                      │
│  ├─ $0/month         → Option A only                             │
│  ├─ $5-10/month      → Option A or B                             │
│  └─ $10-20/month     → Any option                                │
│                                                                   │
│  Question 4: Development time available?                         │
│  ├─ < 2 weeks        → Option A                                  │
│  ├─ 2-4 weeks        → Option B                                  │
│  └─ 4+ weeks         → Option C                                  │
│                                                                   │
│  Question 5: Need code execution?                                │
│  ├─ No (just syntax) → Option A or B                             │
│  └─ Yes (run code)   → Option C                                  │
│                                                                   │
└──────────────────────────────────────────────────────────────────┘

RECOMMENDED PATH:
┌──────────────────────────────────────────────────────────────────┐
│  Week 1-2:  Build Option A (quick win)                           │
│  Week 3:    Convert first file, evaluate success                 │
│  Week 4+:   If needed, upgrade to Option C for presentations     │
└──────────────────────────────────────────────────────────────────┘
```

---

**For detailed implementation steps, see:** [complex-content-handling-plan.md](./complex-content-handling-plan.md)  
**For quick reference, see:** [complex-content-handling-summary.md](./complex-content-handling-summary.md)
