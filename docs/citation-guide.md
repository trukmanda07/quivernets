# Citation System User Guide

## Overview

The QuiverLearn citation system allows you to add academic citations to both blog posts and presentations. Citations are automatically formatted in various styles (APA, MLA, Chicago, IEEE) and displayed in a professional bibliography at the end of your content.

## Quick Start

### For Blog Posts

Add citations to your blog post's frontmatter in YAML format:

```yaml
---
title: 'Your Blog Post Title'
description: 'Your description'
pubDate: 2025-11-08
# ... other metadata ...

citations:
  - id: author2020
    authors: ["John Smith", "Jane Doe"]
    title: "Example Article Title"
    publication: "Journal Name"
    year: 2020
    type: "article"
    doi: "10.1234/example"

  - id: textbook2019
    authors: ["Author Name"]
    title: "Book Title"
    publisher: "Publisher Name"
    year: 2019
    type: "book"

citationFormat: apa
---
```

### For Presentations

Add citations to your presentation's `metadata.json` file:

```json
{
  "title": "Your Presentation Title",
  "description": "Your description",
  // ... other metadata ...

  "citations": [
    {
      "id": "author2020",
      "authors": ["John Smith", "Jane Doe"],
      "title": "Example Article Title",
      "publication": "Journal Name",
      "year": 2020,
      "type": "article",
      "doi": "10.1234/example"
    }
  ],

  "citationFormat": "apa"
}
```

## Citation Fields

### Required Fields

- **`id`** (string): Unique identifier for the citation (e.g., "smith2020", "goodfellow2016")
- **`title`** (string): Title of the work being cited

### Optional Fields

- **`authors`** (array of strings): List of author names
  - Format: `["First Last", "First Last"]`
  - Example: `["Ian Goodfellow", "Yoshua Bengio", "Aaron Courville"]`

- **`type`** (string): Type of citation
  - Options: `"article"`, `"book"`, `"website"`, `"paper"`, `"other"`
  - Default: `"other"`

- **`year`** (number): Publication year
  - Example: `2020`

- **`publication`** (string): Journal, magazine, or publication name
  - For articles: Journal name
  - Example: `"Nature"`

- **`publisher`** (string): Publisher name
  - For books
  - Example: `"MIT Press"`

- **`doi`** (string): Digital Object Identifier
  - Example: `"10.1038/nature14539"`

- **`url`** (string): Web URL
  - Must be a valid URL
  - Example: `"https://www.example.com"`

- **`pages`** (string): Page numbers
  - Example: `"123-145"` or `"Chapter 4"`

- **`volume`** (number): Journal volume number
  - Example: `521`

- **`issue`** (number): Journal issue number
  - Example: `5`

- **`edition`** (string): Book edition
  - Example: `"2nd"` or `"3rd"`

- **`accessDate`** (date): Date accessed (for websites)
  - Format: `2023-10-15` (YAML) or `"2023-10-15T00:00:00.000Z"` (JSON)

## Citation Types

### Article (Journal/Magazine)

```yaml
- id: lecun2015
  authors: ["Yann LeCun", "Yoshua Bengio", "Geoffrey Hinton"]
  title: "Deep learning"
  publication: "Nature"
  year: 2015
  volume: 521
  pages: "436-444"
  doi: "10.1038/nature14539"
  type: "article"
```

### Book

```yaml
- id: goodfellow2016
  authors: ["Ian Goodfellow", "Yoshua Bengio", "Aaron Courville"]
  title: "Deep Learning"
  publisher: "MIT Press"
  year: 2016
  type: "book"
  url: "https://www.deeplearningbook.org/"
```

### Website

```yaml
- id: tensorflow2023
  title: "TensorFlow Documentation"
  url: "https://www.tensorflow.org/guide"
  accessDate: 2023-10-15
  type: "website"
```

### Conference Paper

```yaml
- id: smith2020
  authors: ["John Smith", "Jane Doe"]
  title: "Advances in Neural Networks"
  publication: "Proceedings of ICML 2020"
  year: 2020
  pages: "1234-1245"
  type: "paper"
```

## Citation Formats

The system supports four citation formats:

### APA (American Psychological Association)
```yaml
citationFormat: apa
```

Example output:
> Smith, J., & Doe, J. (2020). Example Article Title. *Journal Name*, *521*(5), 436-444. https://doi.org/10.1234/example

### MLA (Modern Language Association)
```yaml
citationFormat: mla
```

Example output:
> Smith, John, and Jane Doe. "Example Article Title." *Journal Name*, vol. 521, no. 5, 2020, pp. 436-444.

### Chicago
```yaml
citationFormat: chicago
```

Example output:
> Smith, John, and Jane Doe. "Example Article Title." *Journal Name* 521, no. 5 (2020): 436-444.

### IEEE
```yaml
citationFormat: ieee
```

Example output:
> [1] J. Smith and J. Doe, "Example Article Title," *Journal Name*, vol. 521, no. 5, pp. 436-444, 2020.

## How Citations Appear

### Blog Posts

**Cite This Article:**
Every blog post automatically includes a collapsible "Cite This Article" section that allows readers to cite the blog post itself in their work. This section provides:

- APA (7th Edition) format
- MLA (9th Edition) format
- Chicago (17th Edition) format
- BibTeX format
- One-click copy buttons for each format

This appears after the article content, before the references section.

**References Section:**
If the blog post cites external sources, they appear in a "References" section. The bibliography is automatically:

- Sorted alphabetically by author's last name
- Formatted according to the chosen citation style
- Displayed in a clean, academic format

### Presentations

Citations appear on a dedicated "References" slide at the end of the presentation. This slide is automatically added when citations are present.

## Best Practices

### Choosing Citation IDs

Use descriptive, memorable IDs:
- **Good**: `goodfellow2016`, `pearl2009`, `lecun2015`
- **Avoid**: `ref1`, `citation2`, `abc123`

Common patterns:
- Author + Year: `smith2020`
- First Author + Year: `goodfellow2016`
- Organization + Year: `tensorflow2023`

### Author Names

- Use full names: `"Ian Goodfellow"` not `"I. Goodfellow"`
- Format: First name then last name
- For organizations, use the organization name: `["Google Research"]`

### DOI vs URL

- **Prefer DOI** for academic articles when available
- DOI is more permanent than URLs
- Format: `"10.1234/example"` (without "https://doi.org/")

### Required Information by Type

**Article**:
- authors, title, publication, year, volume, pages (if available)
- DOI highly recommended

**Book**:
- authors, title, publisher, year
- Edition if not first edition

**Website**:
- title, url, accessDate
- authors if available

## Examples

### Complete Blog Post Example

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
    url: "https://www.deeplearningbook.org/"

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

Deep learning has revolutionized AI. Recent advances have shown remarkable results...

(Your content here)
```

### Complete Presentation Example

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
    },
    {
      "id": "goodfellow2016",
      "authors": ["Ian Goodfellow", "Yoshua Bengio", "Aaron Courville"],
      "title": "Deep Learning",
      "publisher": "MIT Press",
      "year": 2016,
      "type": "book",
      "url": "https://www.deeplearningbook.org/"
    }
  ],

  "citationFormat": "ieee"
}
```

## Troubleshooting

### Citations Not Appearing

1. Check that `citations` array is properly formatted
2. Verify YAML indentation (for blog posts)
3. Verify JSON syntax (for presentations)
4. Ensure at least `id` and `title` are provided

### Formatting Issues

1. Check that `citationFormat` is one of: `apa`, `mla`, `chicago`, `ieee`
2. Verify author names are in an array: `["Name"]` not just `"Name"`
3. Check that numbers (year, volume, issue) are not in quotes

### Common Errors

**Missing required field**:
```yaml
# ❌ Wrong - missing title
- id: smith2020
  authors: ["John Smith"]

# ✅ Correct
- id: smith2020
  authors: ["John Smith"]
  title: "Article Title"
```

**Invalid type**:
```yaml
# ❌ Wrong - invalid type
type: "journal"

# ✅ Correct - use one of the supported types
type: "article"
```

**Incorrect author format**:
```yaml
# ❌ Wrong - not an array
authors: "John Smith"

# ✅ Correct - array format
authors: ["John Smith"]
```

## Support

For issues or questions:
- Check this guide first
- Review example blog posts and presentations
- Ensure proper YAML/JSON syntax
- Verify all required fields are present

## Citing QuiverLearn Articles

Every QuiverLearn blog post includes a built-in "Cite This Article" feature that provides properly formatted citations in multiple styles. Readers can:

1. Click the "Cite This Article" section at the end of any blog post
2. Choose from APA, MLA, Chicago, or BibTeX format
3. Click the copy button to copy the citation to clipboard
4. Paste into their document or reference manager

Example citation (APA):
> QuiverLearn (2025). Gradient Descent for Linear Regression: The Iterative Solution. QuiverLearn. https://quiverlearn.com/en/blog/gradient-descent-linear-regression

This feature makes it easy for students, researchers, and professionals to properly credit QuiverLearn content in their academic work.

## Summary Checklist

- [ ] Added `citations` array to frontmatter/metadata (if citing external sources)
- [ ] Each citation has `id` and `title`
- [ ] Author names are in array format: `["Name"]`
- [ ] `type` is one of: article, book, website, paper, other
- [ ] `citationFormat` is one of: apa, mla, chicago, ieee
- [ ] YAML/JSON syntax is valid
- [ ] No duplicate citation IDs
- [ ] Readers can cite your article using the built-in "Cite This Article" feature
