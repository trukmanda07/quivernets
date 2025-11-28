import { describe, it, expect } from 'vitest';
import { Citation, CitationData } from '@domain/citation/Citation';
import { CitationService } from '@services/citation/CitationService';

describe('CitationService', () => {
  const sampleCitation1: CitationData = {
    id: 'smith2020',
    authors: ['John Smith', 'Jane Doe'],
    title: 'Machine Learning Fundamentals',
    publication: 'Journal of AI Research',
    year: 2020,
    volume: 42,
    pages: '123-145',
    doi: '10.1234/example',
    type: 'article',
  };

  const sampleCitation2: CitationData = {
    id: 'doe2019',
    authors: ['Jane Doe'],
    title: 'Deep Learning Handbook',
    publisher: 'MIT Press',
    year: 2019,
    type: 'book',
  };

  const sampleCitation3: CitationData = {
    id: 'johnson2021',
    authors: ['Bob Johnson', 'Alice Williams'],
    title: 'Neural Networks Explained',
    publication: 'AI Conference',
    year: 2021,
    type: 'paper',
  };

  describe('formatCitation', () => {
    it('should format citation in APA style', () => {
      const citation = new Citation(sampleCitation1);
      const formatted = CitationService.formatCitation(citation, 'apa');

      expect(formatted).toContain('Smith, J., & Doe, J.');
      expect(formatted).toContain('(2020)');
      expect(formatted).toContain('Machine Learning Fundamentals');
    });

    it('should format citation in MLA style', () => {
      const citation = new Citation(sampleCitation1);
      const formatted = CitationService.formatCitation(citation, 'mla');

      expect(formatted).toContain('Smith, J., and Jane Doe');
      expect(formatted).toContain('"Machine Learning Fundamentals"');
    });

    it('should format citation in Chicago style', () => {
      const citation = new Citation(sampleCitation1);
      const formatted = CitationService.formatCitation(citation, 'chicago');

      expect(formatted).toContain('Smith, J., and Doe, J.');
      expect(formatted).toContain('"Machine Learning Fundamentals"');
    });

    it('should format citation in IEEE style', () => {
      const citation = new Citation(sampleCitation1);
      const formatted = CitationService.formatCitation(citation, 'ieee');

      expect(formatted).toContain('J. Smith, J. Doe');
      expect(formatted).toContain('"Machine Learning Fundamentals,"');
    });

    it('should default to APA for unknown format', () => {
      const citation = new Citation(sampleCitation1);
      const formatted = CitationService.formatCitation(citation, 'unknown' as any);

      expect(formatted).toContain('Smith, J., & Doe, J.');
      expect(formatted).toContain('(2020)');
    });
  });

  describe('formatCitations', () => {
    it('should format multiple citations', () => {
      const citations = [
        new Citation(sampleCitation1),
        new Citation(sampleCitation2),
        new Citation(sampleCitation3),
      ];

      const formatted = CitationService.formatCitations(citations, 'apa');

      expect(formatted).toHaveLength(3);
      expect(formatted[0]).toContain('Smith, J., & Doe, J.');
      expect(formatted[1]).toContain('Doe, J.');
      expect(formatted[2]).toContain('Johnson, B., & Williams, A.');
    });

    it('should return empty array for empty input', () => {
      const formatted = CitationService.formatCitations([], 'apa');
      expect(formatted).toHaveLength(0);
    });
  });

  describe('generateBibliography', () => {
    it('should generate bibliography with multiple citations', () => {
      const citations = [
        new Citation(sampleCitation1),
        new Citation(sampleCitation2),
      ];

      const bibliography = CitationService.generateBibliography(citations, 'apa');

      expect(bibliography).toContain('Smith, J., & Doe, J.');
      expect(bibliography).toContain('Doe, J.');
    });

    it('should return empty string for empty citations', () => {
      const bibliography = CitationService.generateBibliography([], 'apa');
      expect(bibliography).toBe('');
    });

    it('should sort by author by default', () => {
      const citations = [
        new Citation(sampleCitation3), // Johnson
        new Citation(sampleCitation1), // Smith
        new Citation(sampleCitation2), // Doe
      ];

      const bibliography = CitationService.generateBibliography(citations, 'apa');
      const doeIndex = bibliography.indexOf('Doe, J.');
      const johnsonIndex = bibliography.indexOf('Johnson, B.');
      const smithIndex = bibliography.indexOf('Smith, J.');

      expect(doeIndex).toBeLessThan(johnsonIndex);
      expect(johnsonIndex).toBeLessThan(smithIndex);
    });

    it('should sort by year when specified', () => {
      const citations = [
        new Citation(sampleCitation2), // 2019
        new Citation(sampleCitation3), // 2021
        new Citation(sampleCitation1), // 2020
      ];

      const bibliography = CitationService.generateBibliography(citations, 'apa', {
        sortBy: 'year',
      });

      // Year sorted descending (newest first)
      const index2021 = bibliography.indexOf('(2021)');
      const index2020 = bibliography.indexOf('(2020)');
      const index2019 = bibliography.indexOf('(2019)');

      expect(index2021).toBeLessThan(index2020);
      expect(index2020).toBeLessThan(index2019);
    });

    it('should sort by title when specified', () => {
      const citations = [
        new Citation(sampleCitation3), // Neural Networks
        new Citation(sampleCitation1), // Machine Learning
        new Citation(sampleCitation2), // Deep Learning
      ];

      const bibliography = CitationService.generateBibliography(citations, 'apa', {
        sortBy: 'title',
      });

      const deepIndex = bibliography.indexOf('Deep Learning');
      const machineIndex = bibliography.indexOf('Machine Learning');
      const neuralIndex = bibliography.indexOf('Neural Networks');

      expect(deepIndex).toBeLessThan(machineIndex);
      expect(machineIndex).toBeLessThan(neuralIndex);
    });

    it('should group by type when specified', () => {
      const citations = [
        new Citation(sampleCitation1), // article
        new Citation(sampleCitation2), // book
        new Citation(sampleCitation3), // paper
      ];

      const bibliography = CitationService.generateBibliography(citations, 'apa', {
        groupByType: true,
      });

      expect(bibliography).toContain('## Books');
      expect(bibliography).toContain('## Journal Articles');
      expect(bibliography).toContain('## Conference Papers');
    });
  });

  describe('generateInlineCitation', () => {
    describe('numeric style', () => {
      it('should generate numeric citation with index', () => {
        const citation = new Citation(sampleCitation1);
        const inline = CitationService.generateInlineCitation(citation, 'apa', 'numeric', 0);

        expect(inline).toBe('[1]');
      });

      it('should generate numeric citation with different index', () => {
        const citation = new Citation(sampleCitation1);
        const inline = CitationService.generateInlineCitation(citation, 'apa', 'numeric', 5);

        expect(inline).toBe('[6]');
      });

      it('should use question mark when index is missing', () => {
        const citation = new Citation(sampleCitation1);
        const inline = CitationService.generateInlineCitation(citation, 'apa', 'numeric');

        expect(inline).toBe('[?]');
      });
    });

    describe('author-year style', () => {
      it('should generate author-year citation for single author', () => {
        const citation = new Citation(sampleCitation2);
        const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');

        expect(inline).toBe('(Doe, 2019)');
      });

      it('should generate author-year citation for two authors with APA', () => {
        const citation = new Citation(sampleCitation1);
        const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');

        expect(inline).toBe('(Smith & Doe, 2020)');
      });

      it('should generate author-year citation for two authors with MLA', () => {
        const citation = new Citation(sampleCitation1);
        const inline = CitationService.generateInlineCitation(citation, 'mla', 'author-year');

        expect(inline).toBe('(Smith and Doe, 2020)');
      });

      it('should generate author-year citation for three+ authors', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          authors: ['Author 1', 'Author 2', 'Author 3'],
          year: 2020,
        });

        const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');
        expect(inline).toBe('(1 et al., 2020)');
      });

      it('should use n.d. when year is missing', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          authors: ['John Smith'],
        });

        const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');
        expect(inline).toBe('(Smith, n.d.)');
      });

      it('should handle citation without authors', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          year: 2020,
        });

        const inline = CitationService.generateInlineCitation(citation, 'apa', 'author-year');
        expect(inline).toBe('(2020)');
      });
    });
  });

  describe('validateCitation', () => {
    it('should validate correct citation', () => {
      const result = CitationService.validateCitation(sampleCitation1);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect missing ID', () => {
      const data: CitationData = {
        id: '',
        title: 'Test',
      };

      const result = CitationService.validateCitation(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Citation ID is required');
    });

    it('should detect missing title', () => {
      const data: CitationData = {
        id: 'test',
        title: '',
      };

      const result = CitationService.validateCitation(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Citation title is required');
    });

    it('should warn about missing authors', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test Article',
        year: 2020,
      };

      const result = CitationService.validateCitation(data);
      expect(result.warnings).toContain('Citation has no authors');
    });

    it('should warn about missing year', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test Article',
        authors: ['Author 1'],
      };

      const result = CitationService.validateCitation(data);
      expect(result.warnings).toContain('Citation has no publication year');
    });

    it('should detect invalid DOI', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test',
        doi: 'invalid-doi',
      };

      const result = CitationService.validateCitation(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid DOI format');
    });

    it('should detect invalid URL', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test',
        url: 'not-a-url',
      };

      const result = CitationService.validateCitation(data);
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Invalid URL format');
    });

    it('should warn about missing publication for articles', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test',
        type: 'article',
        authors: ['Author 1'],
        year: 2020,
      };

      const result = CitationService.validateCitation(data);
      expect(result.warnings).toContain('Article citation should include publication name');
    });

    it('should warn about missing publisher for books', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test',
        type: 'book',
        authors: ['Author 1'],
        year: 2020,
      };

      const result = CitationService.validateCitation(data);
      expect(result.warnings).toContain('Book citation should include publisher');
    });
  });

  describe('validateCitations', () => {
    it('should validate multiple citations', () => {
      const dataArray = [sampleCitation1, sampleCitation2, sampleCitation3];
      const results = CitationService.validateCitations(dataArray);

      expect(results).toHaveLength(3);
      expect(results[0].valid).toBe(true);
      expect(results[1].valid).toBe(true);
      expect(results[2].valid).toBe(true);
    });

    it('should return validation results for each citation', () => {
      const dataArray: CitationData[] = [
        { id: 'test1', title: 'Test 1' },
        { id: '', title: 'Test 2' }, // Invalid
        { id: 'test3', title: '' },  // Invalid
      ];

      const results = CitationService.validateCitations(dataArray);
      expect(results).toHaveLength(3);
      expect(results[0].valid).toBe(true);
      expect(results[1].valid).toBe(false);
      expect(results[2].valid).toBe(false);
    });
  });

  describe('sortCitations', () => {
    const citations = [
      new Citation(sampleCitation3), // Johnson, 2021
      new Citation(sampleCitation1), // Smith, 2020
      new Citation(sampleCitation2), // Doe, 2019
    ];

    it('should sort by author last name', () => {
      const sorted = CitationService.sortCitations([...citations], 'author');

      expect(sorted[0].getId()).toBe('doe2019');
      expect(sorted[1].getId()).toBe('johnson2021');
      expect(sorted[2].getId()).toBe('smith2020');
    });

    it('should sort by year (descending)', () => {
      const sorted = CitationService.sortCitations([...citations], 'year');

      expect(sorted[0].getYear()).toBe(2021);
      expect(sorted[1].getYear()).toBe(2020);
      expect(sorted[2].getYear()).toBe(2019);
    });

    it('should sort by title', () => {
      const sorted = CitationService.sortCitations([...citations], 'title');

      expect(sorted[0].getTitle()).toBe('Deep Learning Handbook');
      expect(sorted[1].getTitle()).toBe('Machine Learning Fundamentals');
      expect(sorted[2].getTitle()).toBe('Neural Networks Explained');
    });

    it('should handle citations without authors', () => {
      const citationsWithoutAuthors = [
        new Citation({ id: 'test1', title: 'ZZZ Article' }),
        new Citation({ id: 'test2', title: 'AAA Article', authors: ['Author 1'] }),
      ];

      const sorted = CitationService.sortCitations(citationsWithoutAuthors, 'author');

      // Citations with authors should come first
      expect(sorted[0].hasAuthors()).toBe(true);
      expect(sorted[1].hasAuthors()).toBe(false);
    });
  });

  describe('findCitationById', () => {
    const citations = [
      new Citation(sampleCitation1),
      new Citation(sampleCitation2),
      new Citation(sampleCitation3),
    ];

    it('should find citation by ID', () => {
      const found = CitationService.findCitationById(citations, 'smith2020');

      expect(found).not.toBeNull();
      expect(found?.getId()).toBe('smith2020');
    });

    it('should return null when citation not found', () => {
      const found = CitationService.findCitationById(citations, 'nonexistent');

      expect(found).toBeNull();
    });
  });

  describe('filterByType', () => {
    const citations = [
      new Citation(sampleCitation1), // article
      new Citation(sampleCitation2), // book
      new Citation(sampleCitation3), // paper
    ];

    it('should filter articles', () => {
      const articles = CitationService.filterByType(citations, 'article');

      expect(articles).toHaveLength(1);
      expect(articles[0].getId()).toBe('smith2020');
    });

    it('should filter books', () => {
      const books = CitationService.filterByType(citations, 'book');

      expect(books).toHaveLength(1);
      expect(books[0].getId()).toBe('doe2019');
    });

    it('should return empty array when no matches', () => {
      const websites = CitationService.filterByType(citations, 'website');

      expect(websites).toHaveLength(0);
    });
  });

  describe('searchCitations', () => {
    const citations = [
      new Citation(sampleCitation1), // Machine Learning
      new Citation(sampleCitation2), // Deep Learning
      new Citation(sampleCitation3), // Neural Networks
    ];

    it('should search by title', () => {
      const results = CitationService.searchCitations(citations, 'learning');

      expect(results).toHaveLength(2);
    });

    it('should search by author', () => {
      const results = CitationService.searchCitations(citations, 'doe');

      expect(results).toHaveLength(2); // Doe is author in citation1 and citation2
    });

    it('should be case insensitive', () => {
      const results = CitationService.searchCitations(citations, 'LEARNING');

      expect(results).toHaveLength(2);
    });

    it('should return empty array when no matches', () => {
      const results = CitationService.searchCitations(citations, 'quantum physics');

      expect(results).toHaveLength(0);
    });
  });

  describe('getUniqueCitationTypes', () => {
    it('should return unique citation types', () => {
      const citations = [
        new Citation({ ...sampleCitation1, type: 'article' }),
        new Citation({ ...sampleCitation2, type: 'book' }),
        new Citation({ ...sampleCitation3, type: 'article' }),
      ];

      const types = CitationService.getUniqueCitationTypes(citations);

      expect(types).toHaveLength(2);
      expect(types).toContain('article');
      expect(types).toContain('book');
    });

    it('should return sorted types', () => {
      const citations = [
        new Citation({ ...sampleCitation1, type: 'website' }),
        new Citation({ ...sampleCitation2, type: 'article' }),
        new Citation({ ...sampleCitation3, type: 'book' }),
      ];

      const types = CitationService.getUniqueCitationTypes(citations);

      expect(types).toEqual(['article', 'book', 'website']);
    });
  });

  describe('countByType', () => {
    it('should count citations by type', () => {
      const citations = [
        new Citation({ ...sampleCitation1, type: 'article' }),
        new Citation({ ...sampleCitation2, type: 'book' }),
        new Citation({ ...sampleCitation3, type: 'article' }),
      ];

      const counts = CitationService.countByType(citations);

      expect(counts.article).toBe(2);
      expect(counts.book).toBe(1);
    });

    it('should return empty counts for empty array', () => {
      const counts = CitationService.countByType([]);

      expect(Object.keys(counts)).toHaveLength(0);
    });
  });
});
