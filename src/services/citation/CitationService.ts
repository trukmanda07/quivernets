/**
 * Citation Service
 *
 * Application service that handles citation formatting, validation, and manipulation.
 * Provides clean APIs for generating bibliographies and inline citations.
 */

import { Citation, CitationData, CitationFormat, CitationType } from '@domain/citation/Citation';

export interface BibliographyOptions {
  sortBy?: 'author' | 'year' | 'title';
  groupByType?: boolean;
  includeAccessDates?: boolean;
  hangingIndent?: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export class CitationService {
  /**
   * Format a single citation in the specified format
   */
  static formatCitation(citation: Citation, format: CitationFormat): string {
    switch (format) {
      case 'apa':
        return citation.toAPA();
      case 'mla':
        return citation.toMLA();
      case 'chicago':
        return citation.toChicago();
      case 'ieee':
        return citation.toIEEE();
      default:
        return citation.toAPA();
    }
  }

  /**
   * Format multiple citations
   */
  static formatCitations(citations: Citation[], format: CitationFormat): string[] {
    return citations.map(citation => this.formatCitation(citation, format));
  }

  /**
   * Generate a complete bibliography
   */
  static generateBibliography(
    citations: Citation[],
    format: CitationFormat,
    options: BibliographyOptions = {}
  ): string {
    const {
      sortBy = 'author',
      groupByType = false,
      includeAccessDates = false,
    } = options;

    if (citations.length === 0) {
      return '';
    }

    // Sort citations
    const sortedCitations = this.sortCitations([...citations], sortBy);

    // Format citations
    const formattedCitations = sortedCitations.map(citation =>
      this.formatCitation(citation, format)
    );

    // Group by type if requested
    if (groupByType) {
      return this.groupCitationsByType(sortedCitations, format);
    }

    // Build bibliography
    let bibliography = '';
    formattedCitations.forEach((formatted, index) => {
      bibliography += formatted;
      if (index < formattedCitations.length - 1) {
        bibliography += '\n\n';
      }
    });

    return bibliography;
  }

  /**
   * Generate inline citation (e.g., "(Smith, 2020)" or "[1]")
   */
  static generateInlineCitation(
    citation: Citation,
    format: CitationFormat,
    style: 'numeric' | 'author-year' = 'author-year',
    index?: number
  ): string {
    if (style === 'numeric') {
      return `[${index !== undefined ? index + 1 : '?'}]`;
    }

    // Author-year style
    const authors = citation.getAuthors();
    const year = citation.getYear();

    if (authors.length === 0) {
      return year ? `(${year})` : '(n.d.)';
    }

    const firstAuthor = this.getLastName(authors[0]);

    if (authors.length === 1) {
      return year ? `(${firstAuthor}, ${year})` : `(${firstAuthor}, n.d.)`;
    } else if (authors.length === 2) {
      const secondAuthor = this.getLastName(authors[1]);
      const connector = format === 'apa' ? '&' : 'and';
      return year
        ? `(${firstAuthor} ${connector} ${secondAuthor}, ${year})`
        : `(${firstAuthor} ${connector} ${secondAuthor}, n.d.)`;
    } else {
      return year
        ? `(${firstAuthor} et al., ${year})`
        : `(${firstAuthor} et al., n.d.)`;
    }
  }

  /**
   * Validate citation data
   */
  static validateCitation(data: CitationData): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required fields
    if (!data.id || data.id.trim() === '') {
      errors.push('Citation ID is required');
    }
    if (!data.title || data.title.trim() === '') {
      errors.push('Citation title is required');
    }

    // Warnings for incomplete citations
    if (!data.authors || data.authors.length === 0) {
      warnings.push('Citation has no authors');
    }
    if (!data.year) {
      warnings.push('Citation has no publication year');
    }

    // DOI validation
    if (data.doi && !/^10\.\d{4,}\/\S+$/.test(data.doi)) {
      errors.push('Invalid DOI format');
    }

    // URL validation
    if (data.url) {
      try {
        new URL(data.url);
      } catch {
        errors.push('Invalid URL format');
      }
    }

    // Type-specific validation
    if (data.type === 'article') {
      if (!data.publication) {
        warnings.push('Article citation should include publication name');
      }
    } else if (data.type === 'book') {
      if (!data.publisher) {
        warnings.push('Book citation should include publisher');
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Validate multiple citations
   */
  static validateCitations(dataArray: CitationData[]): ValidationResult[] {
    return dataArray.map(data => this.validateCitation(data));
  }

  /**
   * Sort citations
   */
  static sortCitations(
    citations: Citation[],
    sortBy: 'author' | 'year' | 'title'
  ): Citation[] {
    return citations.sort((a, b) => {
      switch (sortBy) {
        case 'author': {
          const authorsA = a.getAuthors();
          const authorsB = b.getAuthors();
          if (authorsA.length === 0 && authorsB.length === 0) {
            return a.getTitle().localeCompare(b.getTitle());
          }
          if (authorsA.length === 0) return 1;
          if (authorsB.length === 0) return -1;
          return this.getLastName(authorsA[0]).localeCompare(this.getLastName(authorsB[0]));
        }
        case 'year': {
          const yearA = a.getYear() || 0;
          const yearB = b.getYear() || 0;
          return yearB - yearA; // Descending order (newest first)
        }
        case 'title':
          return a.getTitle().localeCompare(b.getTitle());
        default:
          return 0;
      }
    });
  }

  /**
   * Find citation by ID
   */
  static findCitationById(citations: Citation[], id: string): Citation | null {
    return citations.find(c => c.getId() === id) || null;
  }

  /**
   * Filter citations by type
   */
  static filterByType(citations: Citation[], type: CitationType): Citation[] {
    return citations.filter(c => c.getType() === type);
  }

  /**
   * Search citations by query
   */
  static searchCitations(citations: Citation[], query: string): Citation[] {
    return citations.filter(c => c.matches(query));
  }

  /**
   * Get unique citation types from a list
   */
  static getUniqueCitationTypes(citations: Citation[]): CitationType[] {
    const types = new Set<CitationType>();
    citations.forEach(c => types.add(c.getType()));
    return Array.from(types).sort();
  }

  /**
   * Count citations by type
   */
  static countByType(citations: Citation[]): Record<CitationType, number> {
    const counts: Record<string, number> = {};
    citations.forEach(c => {
      const type = c.getType();
      counts[type] = (counts[type] || 0) + 1;
    });
    return counts as Record<CitationType, number>;
  }

  // Helper methods

  private static getLastName(fullName: string): string {
    const parts = fullName.trim().split(' ');
    return parts[parts.length - 1];
  }

  private static groupCitationsByType(
    citations: Citation[],
    format: CitationFormat
  ): string {
    const grouped: Record<string, Citation[]> = {};

    citations.forEach(citation => {
      const type = citation.getType();
      if (!grouped[type]) {
        grouped[type] = [];
      }
      grouped[type].push(citation);
    });

    let bibliography = '';
    const typeOrder: CitationType[] = ['book', 'article', 'paper', 'website', 'other'];

    typeOrder.forEach(type => {
      if (grouped[type] && grouped[type].length > 0) {
        // Add type heading
        bibliography += `## ${this.getTypeHeading(type)}\n\n`;

        // Add citations for this type
        grouped[type].forEach(citation => {
          bibliography += this.formatCitation(citation, format);
          bibliography += '\n\n';
        });
      }
    });

    return bibliography.trim();
  }

  private static getTypeHeading(type: CitationType): string {
    switch (type) {
      case 'book':
        return 'Books';
      case 'article':
        return 'Journal Articles';
      case 'paper':
        return 'Conference Papers';
      case 'website':
        return 'Websites';
      case 'other':
        return 'Other Sources';
      default:
        return 'References';
    }
  }
}
