/**
 * Citation Domain Model
 *
 * Rich domain model that encapsulates citation behavior and validation.
 * Supports multiple citation types and formats (APA, MLA, Chicago, IEEE).
 */

export type CitationType = 'article' | 'book' | 'website' | 'paper' | 'other';
export type CitationFormat = 'apa' | 'mla' | 'chicago' | 'ieee';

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

export class Citation {
  private readonly id: string;
  private readonly authors: string[];
  private readonly title: string;
  private readonly publication?: string;
  private readonly year?: number;
  private readonly url?: string;
  private readonly doi?: string;
  private readonly type: CitationType;
  private readonly accessDate?: Date;
  private readonly pages?: string;
  private readonly volume?: number;
  private readonly issue?: number;
  private readonly publisher?: string;
  private readonly edition?: string;

  constructor(data: CitationData) {
    // Validation
    if (!data.id || data.id.trim() === '') {
      throw new Error('Citation ID is required');
    }
    if (!data.title || data.title.trim() === '') {
      throw new Error('Citation title is required');
    }

    this.id = data.id;
    this.authors = data.authors || [];
    this.title = data.title;
    this.publication = data.publication;
    this.year = data.year;
    this.url = data.url;
    this.doi = data.doi;
    this.type = data.type || 'other';
    this.accessDate = data.accessDate;
    this.pages = data.pages;
    this.volume = data.volume;
    this.issue = data.issue;
    this.publisher = data.publisher;
    this.edition = data.edition;
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getAuthors(): string[] {
    return [...this.authors];
  }

  getTitle(): string {
    return this.title;
  }

  getYear(): number | undefined {
    return this.year;
  }

  getAccessDate(): Date | undefined {
    return this.accessDate;
  }

  getType(): CitationType {
    return this.type;
  }

  // Validation methods
  hasAuthors(): boolean {
    return this.authors.length > 0;
  }

  hasValidDOI(): boolean {
    if (!this.doi) return false;
    // Basic DOI validation: starts with "10." and contains a forward slash
    return /^10\.\d{4,}\/\S+$/.test(this.doi);
  }

  hasValidURL(): boolean {
    if (!this.url) return false;
    try {
      new URL(this.url);
      return true;
    } catch {
      return false;
    }
  }

  isComplete(): boolean {
    return (
      this.hasAuthors() &&
      this.title.trim() !== '' &&
      this.year !== undefined
    );
  }

  // Type checks
  isArticle(): boolean {
    return this.type === 'article';
  }

  isBook(): boolean {
    return this.type === 'book';
  }

  isWebsite(): boolean {
    return this.type === 'website';
  }

  isPaper(): boolean {
    return this.type === 'paper';
  }

  // Formatting methods
  getFormattedAuthors(format: CitationFormat): string {
    if (!this.hasAuthors()) return '';

    switch (format) {
      case 'apa':
        return this.formatAuthorsAPA();
      case 'mla':
        return this.formatAuthorsMLA();
      case 'chicago':
        return this.formatAuthorsChicago();
      case 'ieee':
        return this.formatAuthorsIEEE();
      default:
        return this.authors.join(', ');
    }
  }

  private formatAuthorsAPA(): string {
    if (this.authors.length === 0) return '';
    if (this.authors.length === 1) {
      return this.formatAuthorLastFirst(this.authors[0]);
    }
    if (this.authors.length === 2) {
      return `${this.formatAuthorLastFirst(this.authors[0])}, & ${this.formatAuthorLastFirst(this.authors[1])}`;
    }
    // 3+ authors
    const formatted = this.authors.slice(0, -1).map(a => this.formatAuthorLastFirst(a));
    return `${formatted.join(', ')}, & ${this.formatAuthorLastFirst(this.authors[this.authors.length - 1])}`;
  }

  private formatAuthorsMLA(): string {
    if (this.authors.length === 0) return '';
    if (this.authors.length === 1) {
      return this.formatAuthorLastFirst(this.authors[0]);
    }
    if (this.authors.length === 2) {
      return `${this.formatAuthorLastFirst(this.authors[0])}, and ${this.authors[1]}`;
    }
    // 3+ authors
    return `${this.formatAuthorLastFirst(this.authors[0])}, et al.`;
  }

  private formatAuthorsChicago(): string {
    if (this.authors.length === 0) return '';
    if (this.authors.length === 1) {
      return this.formatAuthorLastFirst(this.authors[0]);
    }
    // Multiple authors
    const formatted = this.authors.slice(0, -1).map(a => this.formatAuthorLastFirst(a));
    return `${formatted.join(', ')}, and ${this.formatAuthorLastFirst(this.authors[this.authors.length - 1])}`;
  }

  private formatAuthorsIEEE(): string {
    if (this.authors.length === 0) return '';
    if (this.authors.length === 1) {
      return this.formatAuthorInitialsFirst(this.authors[0]);
    }
    // Multiple authors
    const formatted = this.authors.map(a => this.formatAuthorInitialsFirst(a));
    if (formatted.length <= 6) {
      return formatted.join(', ');
    }
    // More than 6 authors: list first author et al.
    return `${formatted[0]}, et al.`;
  }

  private formatAuthorLastFirst(name: string): string {
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0];

    const lastName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(n => `${n.charAt(0)}.`).join(' ');
    return `${lastName}, ${initials}`;
  }

  private formatAuthorInitialsFirst(name: string): string {
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0];

    const lastName = parts[parts.length - 1];
    const initials = parts.slice(0, -1).map(n => `${n.charAt(0)}.`).join(' ');
    return `${initials} ${lastName}`;
  }

  toAPA(): string {
    let citation = '';

    // Authors
    if (this.hasAuthors()) {
      citation += this.formatAuthorsAPA();
    } else {
      citation += this.title;
    }

    // Year
    if (this.year) {
      citation += ` (${this.year}).`;
    } else {
      citation += ' (n.d.).';
    }

    // Title
    if (this.hasAuthors()) {
      if (this.isBook()) {
        citation += ` <em>${this.title}</em>`;
      } else {
        citation += ` ${this.title}`;
      }
    }

    // Publication details
    if (this.isArticle() && this.publication) {
      citation += `. <em>${this.publication}</em>`;
      if (this.volume) {
        citation += `, <em>${this.volume}</em>`;
      }
      if (this.issue) {
        citation += `(${this.issue})`;
      }
      if (this.pages) {
        citation += `, ${this.pages}`;
      }
    } else if (this.isBook() && this.publisher) {
      citation += `. ${this.publisher}`;
    }

    // DOI or URL
    if (this.doi) {
      citation += `. https://doi.org/${this.doi}`;
    } else if (this.url) {
      citation += `. ${this.url}`;
    }

    return citation + '.';
  }

  toMLA(): string {
    let citation = '';

    // Authors
    if (this.hasAuthors()) {
      citation += this.formatAuthorsMLA();
      citation += '. ';
    }

    // Title
    if (this.isBook()) {
      citation += `<em>${this.title}</em>`;
    } else {
      citation += `"${this.title}"`;
    }

    // Publication
    if (this.publication) {
      citation += `. <em>${this.publication}</em>`;
    }

    // Volume/Issue
    if (this.volume) {
      citation += `, vol. ${this.volume}`;
    }
    if (this.issue) {
      citation += `, no. ${this.issue}`;
    }

    // Year
    if (this.year) {
      citation += `, ${this.year}`;
    }

    // Pages
    if (this.pages) {
      citation += `, pp. ${this.pages}`;
    }

    // Publisher (for books)
    if (this.isBook() && this.publisher) {
      citation += `. ${this.publisher}`;
      if (this.year) {
        citation += `, ${this.year}`;
      }
    }

    // DOI or URL
    if (this.doi) {
      citation += `. doi:${this.doi}`;
    } else if (this.url) {
      citation += `. ${this.url}`;
    }

    return citation + '.';
  }

  toChicago(): string {
    let citation = '';

    // Authors
    if (this.hasAuthors()) {
      citation += this.formatAuthorsChicago();
      citation += '. ';
    }

    // Title
    if (this.isBook()) {
      citation += `<em>${this.title}</em>`;
    } else {
      citation += `"${this.title}"`;
    }

    // Publication
    if (this.publication) {
      citation += `. <em>${this.publication}</em>`;
    }

    // Volume/Issue
    if (this.volume) {
      citation += ` ${this.volume}`;
    }
    if (this.issue) {
      citation += `, no. ${this.issue}`;
    }

    // Year and Pages
    if (this.year) {
      citation += ` (${this.year})`;
    }
    if (this.pages) {
      citation += `: ${this.pages}`;
    }

    // Publisher (for books)
    if (this.isBook() && this.publisher) {
      if (this.year) {
        citation += `. ${this.publisher}, ${this.year}`;
      } else {
        citation += `. ${this.publisher}`;
      }
    }

    // DOI or URL
    if (this.doi) {
      citation += `. https://doi.org/${this.doi}`;
    } else if (this.url) {
      citation += `. ${this.url}`;
    }

    return citation + '.';
  }

  toIEEE(): string {
    let citation = '';

    // Authors
    if (this.hasAuthors()) {
      citation += this.formatAuthorsIEEE();
      citation += ', ';
    }

    // Title
    citation += `"${this.title},"`;

    // Publication
    if (this.publication) {
      citation += ` <em>${this.publication}</em>`;
    }

    // Volume/Issue/Pages
    if (this.volume) {
      citation += `, vol. ${this.volume}`;
    }
    if (this.issue) {
      citation += `, no. ${this.issue}`;
    }
    if (this.pages) {
      citation += `, pp. ${this.pages}`;
    }

    // Year
    if (this.year) {
      citation += `, ${this.year}`;
    }

    // DOI or URL
    if (this.doi) {
      citation += `, doi: ${this.doi}`;
    } else if (this.url) {
      citation += `. [Online]. Available: ${this.url}`;
    }

    return citation + '.';
  }

  toBibTeX(): string {
    const type = this.isArticle() ? 'article' : this.isBook() ? 'book' : 'misc';
    let bibtex = `@${type}{${this.id},\n`;

    if (this.hasAuthors()) {
      bibtex += `  author = {${this.authors.join(' and ')}},\n`;
    }
    bibtex += `  title = {${this.title}},\n`;
    if (this.publication) {
      const field = this.isArticle() ? 'journal' : this.isBook() ? 'publisher' : 'howpublished';
      bibtex += `  ${field} = {${this.publication}},\n`;
    }
    if (this.year) {
      bibtex += `  year = {${this.year}},\n`;
    }
    if (this.volume) {
      bibtex += `  volume = {${this.volume}},\n`;
    }
    if (this.issue) {
      bibtex += `  number = {${this.issue}},\n`;
    }
    if (this.pages) {
      bibtex += `  pages = {${this.pages}},\n`;
    }
    if (this.doi) {
      bibtex += `  doi = {${this.doi}},\n`;
    }
    if (this.url) {
      bibtex += `  url = {${this.url}},\n`;
    }

    bibtex += '}';
    return bibtex;
  }

  // Comparison
  equals(other: Citation): boolean {
    return this.id === other.id;
  }

  matches(query: string): boolean {
    const lowerQuery = query.toLowerCase();
    return (
      this.title.toLowerCase().includes(lowerQuery) ||
      this.authors.some(a => a.toLowerCase().includes(lowerQuery)) ||
      (this.publication?.toLowerCase().includes(lowerQuery) ?? false) ||
      this.id.toLowerCase().includes(lowerQuery)
    );
  }

  // Serialization
  toJSON(): CitationData {
    return {
      id: this.id,
      authors: this.authors,
      title: this.title,
      publication: this.publication,
      year: this.year,
      url: this.url,
      doi: this.doi,
      type: this.type,
      accessDate: this.accessDate,
      pages: this.pages,
      volume: this.volume,
      issue: this.issue,
      publisher: this.publisher,
      edition: this.edition,
    };
  }

  // Factory methods
  static fromFrontmatter(data: CitationData): Citation {
    return new Citation(data);
  }

  static fromJSON(data: any): Citation {
    // Convert accessDate string to Date if needed
    if (data.accessDate && typeof data.accessDate === 'string') {
      data.accessDate = new Date(data.accessDate);
    }
    return new Citation(data);
  }

  static createMany(dataArray: CitationData[]): Citation[] {
    return dataArray.map(data => new Citation(data));
  }
}
