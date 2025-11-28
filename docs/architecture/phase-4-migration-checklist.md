# Phase 4: Domain Models Migration Checklist

## Overview
After implementing domain models, we need to update all Astro pages and components to work with the new BlogPost domain class instead of raw CollectionEntry objects.

## Key Changes Required

### Pattern Changes
1. **Property Access**: `post.data.property` → `post.property`
2. **ID Access**: `post.id` → `post.slug`
3. **Entry Conversion**: When passing to components that expect CollectionEntry, use `post.getEntry()`
4. **Array Conversion**: When passing arrays to utilities, use `posts.map(p => p.getEntry())`

## Files Requiring Updates

### ✅ COMPLETED
- [x] `src/pages/[lang]/blog/index.astro` - Updated to use domain models

### 🔧 NEEDS UPDATES

#### 1. `src/pages/[lang]/blog/[...slug].astro`
**Issues**:
- Line 21: `slug: post.id` → Should be `slug: post.slug`
- Line 22: `props: { post }` → Should be `props: { post: post.getEntry() }`
- Line 36: `render(post)` → Should be `render(post.getEntry())`
- Line 40: `buildExplorerTree(allPosts)` → Should be `buildExplorerTree(allPosts.map(p => p.getEntry()))`
- Line 56-60: Multiple `post.data.*` → Should be direct property access

**Required Changes**:
```diff
for (const post of posts) {
    paths.push({
-       params: { lang, slug: post.id },
-       props: { post, lang },
+       params: { lang, slug: post.slug },
+       props: { post: post.getEntry(), lang },
    });
}

const { post, lang } = Astro.props;
-const { Content, headings } = await render(post);
+const { Content, headings } = await render(post);

const allPosts = await BlogPostService.getAll(lang as 'en' | 'id');
-const explorerTree = buildExplorerTree(allPosts, lang);
+const explorerTree = buildExplorerTree(allPosts.map(p => p.getEntry()), lang);

<BlogPost
-   {...post.data}
+   {...post.data}
-   postId={post.id}
+   postId={post.id}
    language={lang}
    explorerTree={explorerTree}
-   currentSlug={post.id}
+   currentSlug={post.id}
    headings={headingTree}
>
```

#### 2. `src/components/RelatedPosts.astro`
**Issues**:
- Line 41: `p.id === currentPostId` → Should be `p.slug === currentPostId`
- Lines 65+: Multiple `post.data.*` accesses → Should be direct property access
- Line 126: `href={/${language}/blog/${post.id}}` → Should use `post.slug`

**Required Changes**:
```diff
-const currentPost = allPosts.find(p => p.id === currentPostId);
+const currentPost = allPosts.find(p => p.slug === currentPostId);

// In template:
-{post.data.heroImage && (
+{post.heroImage && (
    <Image
-       src={post.data.heroImage}
+       src={post.heroImage}
-       alt={post.data.title}
+       alt={post.title}
    />
)}

-<h3 class="related-post-title">{post.data.title}</h3>
+<h3 class="related-post-title">{post.title}</h3>

-<p class="related-description">{post.data.description}</p>
+<p class="related-description">{post.description}</p>

-<FormattedDate date={post.data.pubDate} />
+<FormattedDate date={post.pubDate} />

-{post.data.difficulty && (
+{post.difficulty && (
-   <span class="related-difficulty difficulty-{post.data.difficulty}">
+   <span class="related-difficulty difficulty-{post.difficulty}">
-       {t.difficulty[post.data.difficulty]}
+       {t.difficulty[post.difficulty]}
    </span>
)}

-{post.data.tags && post.data.tags.length > 0 && (
+{post.tags && post.tags.length > 0 && (
    <div class="related-tags">
-       {post.data.tags.slice(0, 3).map((tag) => (
+       {post.tags.slice(0, 3).map((tag) => (
            <Tag tag={tag} lang={language} />
        ))}
    </div>
)}

-<a href={`/${language}/blog/${post.id}`}>
+<a href={`/${language}/blog/${post.slug}`}>
```

#### 3. `src/pages/[lang]/tags/[tag].astro`
**Issues**:
- Line 34: `TagService.getUniqueTags(posts)` expects CollectionEntry[]
- Lines 103+: Multiple `post.data.*` accesses
- Line 93: `href={/${currentLang}/blog/${post.id}/}` → Should use `post.slug`

**Required Changes**:
```diff
// In getStaticPaths:
const posts = await BlogPostService.getAll(lang as 'en' | 'id');
-const uniqueTags = TagService.getUniqueTags(posts);
+const uniqueTags = TagService.getUniqueTags(posts.map(p => p.getEntry()));

// In template:
-<a href={`/${currentLang}/blog/${post.id}/`}>
+<a href={`/${currentLang}/blog/${post.slug}/`}>

-{post.data.heroImage && (
+{post.heroImage && (
-   <Image width={720} height={360} src={post.data.heroImage} alt="" />
+   <Image width={720} height={360} src={post.heroImage} alt="" />
)}

-<h4 class="title">{post.data.title}</h4>
+<h4 class="title">{post.title}</h4>

-<p class="description">{post.data.description}</p>
+<p class="description">{post.description}</p>

-<FormattedDate date={post.data.pubDate} />
+<FormattedDate date={post.pubDate} />

-{post.data.tags?.map((tag) => (
+{post.tags?.map((tag) => (
    <Tag tag={tag} lang={currentLang} />
))}
```

#### 4. `src/pages/[lang]/tags/index.astro`
**Issues**:
- Line 17: `TagService.calculateTagCounts(posts)` expects CollectionEntry[]
- Line 18: `TagService.buildCategoryStats(posts)` expects CollectionEntry[]

**Required Changes**:
```diff
const posts = await BlogPostService.getAll(currentLang);
-const tagCounts = TagService.calculateTagCounts(posts, { sortBy: 'count-desc' });
+const tagCounts = TagService.calculateTagCounts(posts.map(p => p.getEntry()), { sortBy: 'count-desc' });

-const categoryStats = TagService.buildCategoryStats(posts);
+const categoryStats = TagService.buildCategoryStats(posts.map(p => p.getEntry()));
```

#### 5. `src/components/PostCard.astro`
**Status**: Already expects CollectionEntry - NO CHANGES NEEDED (receives .getEntry())
**Note**: This component is called from pages that now pass `post.getEntry()`

#### 6. `src/layouts/BlogPost.astro`
**Issues**: May use TagService with posts
**Action**: Need to check if it uses BlogPostService or receives posts

#### 7. `src/pages/[lang]/categories/[category].astro`
**Issues**: If exists, likely has similar `.data` access patterns
**Action**: Need to check if this file uses BlogPostService

## Utilities That Need CollectionEntry (Not Domain Models)

These utilities expect raw Astro CollectionEntry objects:
- `buildExplorerTree()`
- `TagService.getUniqueTags()`
- `TagService.calculateTagCounts()`
- `TagService.buildCategoryStats()`
- `render()` (Astro's render function)

**Pattern**: Always convert domain models back:
```typescript
const entries = domainModels.map(model => model.getEntry());
utilityFunction(entries);
```

## Components That Need CollectionEntry

These components expect raw CollectionEntry:
- `PostCard.astro`
- Any component with `Props { post: CollectionEntry<...> }`

**Pattern**: Pass the entry:
```astro
<PostCard post={domainModel.getEntry()} />
```

## Search and Replace Patterns

### Safe Replacements (in template sections only)
1. `post.data.title` → `post.title`
2. `post.data.description` → `post.description`
3. `post.data.pubDate` → `post.pubDate`
4. `post.data.heroImage` → `post.heroImage`
5. `post.data.tags` → `post.tags`
6. `post.data.category` → `post.category`
7. `post.data.difficulty` → `post.difficulty`
8. `post.id` → `post.slug` (in URLs and comparisons)

### Dangerous Replacements (need context)
- `render(post)` - Check if post is domain model or entry
- `buildExplorerTree(posts)` - Need to convert to entries
- Component props - May need `.getEntry()`

## Testing Checklist

After making changes, test:
- [ ] `/en/blog` - Blog index page loads
- [ ] `/en/blog/some-post` - Individual blog post loads
- [ ] `/en/tags` - Tags index loads
- [ ] `/en/tags/javascript` - Tag filter page loads
- [ ] Related posts component renders
- [ ] Explorer sidebar works
- [ ] Tag browse sidebar works
- [ ] Build completes without errors
- [ ] All links work correctly

## Migration Strategy

### Option A: Big Bang (Recommended for small codebases)
1. Update all files at once
2. Test thoroughly
3. Fix any issues
4. Commit

### Option B: Incremental (Safer but slower)
1. Start with leaf components (PostCard - already done)
2. Move to pages one by one
3. Test each page
4. Commit after each working page

### Option C: Feature Flag (Most Complex)
1. Make BlogPostService return raw entries temporarily
2. Migrate pages one by one
3. Switch service back to domain models when done
4. Remove compatibility layer

## Recommended Approach

Given the number of files (6 files), use **Option A: Big Bang**:

1. **Session 1**: Update all template accesses (`.data.*` → direct)
2. **Session 2**: Update all ID accesses (`.id` → `.slug`)
3. **Session 3**: Add `.getEntry()` where needed
4. **Session 4**: Test and fix issues
5. **Session 5**: Final verification and commit

## Common Pitfalls

1. **Forgetting `.getEntry()` for utilities**: Will cause type errors
2. **Not updating URLs**: Links will break (post.id → post.slug)
3. **Mixed access patterns**: Some `.data.*`, some direct - be consistent
4. **Type mismatches**: IDE will help catch these
5. **Null checks**: Domain models validate, but still check for undefined categories, etc.

## Automated Tools

Consider creating a codemod or script to automate:
```bash
# Example: Find all .data. accesses
grep -r "\.data\." --include="*.astro" src/

# Example: Replace in all files (BE CAREFUL)
find src/ -name "*.astro" -exec sed -i 's/post\.data\.title/post.title/g' {} \;
```

**WARNING**: Always review automated changes!

## Verification Commands

```bash
# Check for remaining .data accesses
grep -r "\.data\." --include="*.astro" src/pages src/components

# Check for .id usage (should be .slug)
grep -r "\.id" --include="*.astro" src/pages src/components | grep -v "\.id}"

# Run build
npm run build

# Run tests
npm test

# Check TypeScript
npx tsc --noEmit
```
