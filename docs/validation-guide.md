# Media Validation Guide

This guide explains the build-time validation system that ensures media references are correct and accessible.

## Overview

The media validation plugin runs automatically during the build process and checks for:

- ✅ **Broken references**: Media IDs that don't exist
- ✅ **Accessibility compliance**: Missing or poor alt text (WCAG 2.1 Level A)
- ✅ **Orphaned media**: Images not used anywhere
- ✅ **Citation issues**: Missing citations
- ✅ **Consistency**: `usedIn` fields match actual usage

## How It Works

The validation plugin runs three times during the build:
1. **Build start**: Initial validation
2. **SSR build**: Validates server-side rendering
3. **Client build**: Validates client-side code

### Automatic Integration

The plugin is integrated into `astro.config.mjs`:

```javascript
import validateMediaReferences from './plugins/validate-media-references';

export default defineConfig({
  vite: {
    plugins: [
      validateMediaReferences({
        failOnError: true,      // Build fails if errors found
        failOnWarning: false,   // Build succeeds with warnings
        verbose: true,          // Show detailed reports
      }),
    ],
  },
});
```

## Validation Categories

### 1. Reference Validation

**Checks**:
- All `<MediaImage id="...">` references exist
- Image files referenced in media entries exist
- `usedIn` fields are synchronized with actual usage

**Examples**:

❌ **Error**: Missing media reference
```mdx
<MediaImage id="non-existent-image" />
```
```
Blog post references missing media: "non-existent-image"
Location: blog-en:my-post
Suggestion: Create media entry with id "non-existent-image" or fix the reference
```

⚠️ **Warning**: Out-of-sync `usedIn`
```yaml
# Media entry
usedIn:
  blogPosts: []  # Empty but actually used!
```
```
Media "my-diagram" is used but not listed in usedIn.blogPosts
Location: blog-en:tutorial
Suggestion: Add "tutorial" to the media's usedIn.blogPosts array
```

### 2. Accessibility Validation

**Checks**:
- Non-decorative images have alt text
- Alt text is descriptive (not generic)
- Decorative images have empty alt text

**Examples**:

❌ **Error**: Missing alt text
```yaml
type: "diagram"
alt: ""  # Empty for non-decorative!
```
```
Missing alt text for non-decorative image
Location: media:my-diagram
Suggestion: Add descriptive alt text or change type to "decorative"
```

⚠️ **Warning**: Generic alt text
```yaml
type: "diagram"
alt: "diagram"  # Too generic!
```
```
Generic alt text: "diagram"
Location: media:my-diagram
Suggestion: Use more descriptive alt text that explains what the image shows
```

⚠️ **Warning**: Short alt text
```yaml
type: "photo"
alt: "A photo"  # Only 7 chars
```
```
Alt text is very short (7 chars)
Location: media:my-photo
Suggestion: Provide more descriptive alt text (recommended: 10+ characters)
```

### 3. Orphan Detection

**Checks**:
- Media entries are referenced somewhere
- `usedIn` fields list actual usage

**Example**:

⚠️ **Warning**: Orphaned media
```yaml
id: "unused-diagram"
usedIn:
  blogPosts: []
  presentations: []
```
```
Orphaned media (not referenced anywhere)
Location: media:unused-diagram
Suggestion: Add to a blog post/presentation or remove if unused
```

### 4. Citation Validation

**Checks**:
- Media with `citationId` is actually used
- Citations are properly referenced

**Example**:

⚠️ **Warning**: Citation without usage
```yaml
id: "cited-image"
citationId: "smith2020"
usedIn:
  blogPosts: []  # Not used anywhere
```
```
Media has citation "smith2020" but is not used anywhere
Location: media:cited-image
Suggestion: Remove citationId or add media to a blog post
```

## Validation Report

### Statistics Section

```
📊 Statistics:
  Total media assets: 15
  Total references: 12
  Orphaned media: 2
  Missing references: 0
  Accessibility issues: 1
  Citation issues: 0
```

**Metrics**:
- **Total media assets**: Number of media entries found
- **Total references**: Number of `<MediaImage>` components in content
- **Orphaned media**: Media entries not used anywhere
- **Missing references**: References to non-existent media
- **Accessibility issues**: Alt text errors
- **Citation issues**: Citation-related warnings

### Error Section

```
❌ Errors (2):

  1. [reference] Blog post references missing media: "diagram-xyz"
     Location: blog-en:tutorial
     💡 Create media entry with id "diagram-xyz" or fix the reference

  2. [accessibility] Missing alt text for non-decorative image
     Location: media:my-diagram
     💡 Add descriptive alt text or change type to "decorative"
```

### Warning Section

```
⚠️  Warnings (3):

  1. [orphan] Orphaned media (not referenced anywhere)
     Location: media:unused-image
     💡 Add to a blog post/presentation or remove if unused

  2. [accessibility] Alt text is very short (8 chars)
     Location: media:small-alt
     💡 Provide more descriptive alt text (recommended: 10+ characters)

  3. [reference] Media "diagram-1" is used but not listed in usedIn.blogPosts
     Location: blog-en:article
     💡 Add "article" to the media's usedIn.blogPosts array
```

## Build Behavior

### Success (No Issues)

```bash
$ npm run build

🔍 Validating media references...

📊 Statistics:
  Total media assets: 10
  Total references: 10
  Orphaned media: 0
  Missing references: 0
  Accessibility issues: 0
  Citation issues: 0

✨ All media references are valid!

✅ Media validation passed

# Build continues...
```

### Build Failure (Errors Found)

```bash
$ npm run build

🔍 Validating media references...

❌ Errors (1):
  1. [reference] Blog post references missing media: "broken-ref"
     Location: blog-en:post
     💡 Create media entry with id "broken-ref" or fix the reference

❌ Found 1 error(s) and 0 warning(s)

Error: Media validation failed with 1 error(s)
# Build stops
```

### Warnings Only (Build Continues)

```bash
$ npm run build

🔍 Validating media references...

⚠️  Warnings (2):
  1. [orphan] Orphaned media...
  2. [accessibility] Alt text is very short...

⚠️  Found 2 warning(s)

✅ Media validation passed
# Build continues with warnings
```

## Configuration

### Plugin Options

```typescript
validateMediaReferences({
  // Fail build if errors found (default: true)
  failOnError: true,

  // Fail build if warnings found (default: false)
  failOnWarning: false,

  // Show detailed reports (default: true)
  verbose: true,
})
```

### Strict Mode

For maximum quality, enable strict mode:

```javascript
validateMediaReferences({
  failOnError: true,
  failOnWarning: true,  // Fail on warnings too!
  verbose: true,
})
```

This ensures:
- No broken references
- All media has descriptive alt text
- No orphaned media
- All `usedIn` fields are synchronized

### Quiet Mode

For minimal output:

```javascript
validateMediaReferences({
  failOnError: true,
  failOnWarning: false,
  verbose: false,  // Minimal output
})
```

## Fixing Issues

### Fix: Broken Reference

**Problem**: Blog post references non-existent media

**Solution 1**: Create the media entry
```bash
npm run migrate:images
# Migrate the image with the correct ID
```

**Solution 2**: Fix the reference
```mdx
<!-- Before -->
<MediaImage id="wrong-id" />

<!-- After -->
<MediaImage id="correct-id" />
```

### Fix: Missing Alt Text

**Problem**: Non-decorative image has no alt text

**Solution**: Add descriptive alt text
```yaml
# Before
type: "diagram"
alt: ""

# After
type: "diagram"
alt: "Flowchart showing user authentication process with OAuth 2.0"
```

### Fix: Generic Alt Text

**Problem**: Alt text is too generic

**Solution**: Be more specific
```yaml
# Before
alt: "diagram"

# After
alt: "Sequence diagram showing HTTP request/response flow between client and server"
```

### Fix: Orphaned Media

**Problem**: Media not used anywhere

**Solution 1**: Use the media
```mdx
import MediaImage from '../../components/media/MediaImage.astro';

<MediaImage id="orphaned-image" />
```

**Solution 2**: Update `usedIn`
```yaml
usedIn:
  blogPosts: ["my-article"]
```

**Solution 3**: Remove if truly unused
```bash
rm src/content/media-universal/category/orphaned-image.mdx
rm src/content/media-universal/category/orphaned-image.png
```

### Fix: Out-of-Sync usedIn

**Problem**: `usedIn` doesn't match actual usage

**Solution**: Update the media entry
```yaml
# Media is used in blog-en/tutorial.mdx
usedIn:
  blogPosts: ["tutorial"]  # Add the slug here
  presentations: []
```

## CI/CD Integration

### GitHub Actions

```yaml
# .github/workflows/validate.yml
name: Validate

on: [push, pull_request]

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run build  # Validation runs automatically
```

Build will fail if validation errors are found.

### Pre-commit Hook

Add to `.husky/pre-commit`:

```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"

# Run build (includes validation)
npm run build
```

## Best Practices

### 1. Validate Early

Run builds frequently during development:
```bash
npm run build
```

Catch issues before committing.

### 2. Keep usedIn Updated

When adding media to a blog post:

```yaml
# 1. Add MediaImage to blog post
<MediaImage id="my-diagram" />

# 2. Update media entry
usedIn:
  blogPosts: ["blog-post-slug"]
```

### 3. Write Descriptive Alt Text

✅ **Good**:
- "Bar chart comparing React, Vue, and Angular adoption rates from 2020-2024"
- "Screenshot showing VS Code debugger with breakpoint at line 42"
- "Venn diagram illustrating intersection of frontend, backend, and DevOps skills"

❌ **Bad**:
- "chart"
- "screenshot"
- "diagram"

### 4. Clean Up Orphans

Periodically review orphaned media:

```bash
npm run build | grep "Orphaned media"
```

Remove unused entries or add them to content.

### 5. Use Decorative Correctly

Only use `type: "decorative"` for purely decorative images:
- Background patterns
- Decorative borders
- Visual spacers

Educational diagrams should ALWAYS have alt text.

## Troubleshooting

### Issue: "Collection does not exist"

**Cause**: Media collection directories don't exist yet

**Solution**: Create directories
```bash
mkdir -p src/content/media-universal/category
mkdir -p src/content/media-en/category
mkdir -p src/content/media-id/category
```

### Issue: Validation runs multiple times

**Expected**: Validation runs 3 times (build start, SSR, client)

**Normal behavior**: Each phase validates independently

### Issue: Too many warnings

**Solution**: Enable quiet mode or fix warnings

```javascript
validateMediaReferences({
  verbose: false,  // Less output
})
```

Or fix the warnings!

### Issue: Build is slow

**Cause**: Large number of media files

**Solution**: Validation is already optimized, but you can:
- Remove unused media
- Use incremental builds during development

## Summary

The validation system ensures:
- ✅ No broken references
- ✅ WCAG 2.1 Level A compliance
- ✅ No orphaned media
- ✅ Synchronized `usedIn` fields
- ✅ Proper citation usage

**Result**: High-quality, accessible, maintainable media library!
