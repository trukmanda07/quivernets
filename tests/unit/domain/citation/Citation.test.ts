import { describe, it, expect } from 'vitest';
import { Citation, CitationData } from '@domain/citation/Citation';

describe('Citation Domain Model', () => {
  describe('Constructor and Validation', () => {
    it('should create a valid citation with required fields', () => {
      const data: CitationData = {
        id: 'smith2020',
        title: 'Test Article',
      };

      const citation = new Citation(data);
      expect(citation.getId()).toBe('smith2020');
      expect(citation.getTitle()).toBe('Test Article');
    });

    it('should throw error when ID is missing', () => {
      const data: CitationData = {
        id: '',
        title: 'Test Article',
      };

      expect(() => new Citation(data)).toThrow('Citation ID is required');
    });

    it('should throw error when title is missing', () => {
      const data: CitationData = {
        id: 'test',
        title: '',
      };

      expect(() => new Citation(data)).toThrow('Citation title is required');
    });

    it('should set default type to "other" when not specified', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
      });

      expect(citation.getType()).toBe('other');
    });

    it('should accept all citation fields', () => {
      const data: CitationData = {
        id: 'smith2020',
        authors: ['John Smith', 'Jane Doe'],
        title: 'Machine Learning Fundamentals',
        publication: 'Journal of AI',
        year: 2020,
        url: 'https://example.com',
        doi: '10.1234/example',
        type: 'article',
        accessDate: new Date('2023-10-15'),
        pages: '123-145',
        volume: 42,
        issue: 3,
        publisher: 'MIT Press',
        edition: '2nd',
      };

      const citation = new Citation(data);
      expect(citation.getId()).toBe('smith2020');
      expect(citation.getAuthors()).toEqual(['John Smith', 'Jane Doe']);
      expect(citation.getYear()).toBe(2020);
      expect(citation.getType()).toBe('article');
    });
  });

  describe('Getters', () => {
    it('should return immutable copy of authors array', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
        authors: ['Author 1', 'Author 2'],
      });

      const authors = citation.getAuthors();
      authors.push('Author 3');

      expect(citation.getAuthors()).toEqual(['Author 1', 'Author 2']);
    });

    it('should return undefined for missing optional fields', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
      });

      expect(citation.getYear()).toBeUndefined();
      expect(citation.getAccessDate()).toBeUndefined();
    });
  });

  describe('Validation Methods', () => {
    describe('hasAuthors', () => {
      it('should return true when authors exist', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          authors: ['Author 1'],
        });

        expect(citation.hasAuthors()).toBe(true);
      });

      it('should return false when no authors', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
        });

        expect(citation.hasAuthors()).toBe(false);
      });
    });

    describe('hasValidDOI', () => {
      it('should return true for valid DOI', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          doi: '10.1234/example',
        });

        expect(citation.hasValidDOI()).toBe(true);
      });

      it('should return true for valid DOI with longer prefix', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          doi: '10.1234567/example.abc123',
        });

        expect(citation.hasValidDOI()).toBe(true);
      });

      it('should return false for invalid DOI format', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          doi: 'invalid-doi',
        });

        expect(citation.hasValidDOI()).toBe(false);
      });

      it('should return false when DOI is missing', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
        });

        expect(citation.hasValidDOI()).toBe(false);
      });
    });

    describe('hasValidURL', () => {
      it('should return true for valid URL', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          url: 'https://example.com',
        });

        expect(citation.hasValidURL()).toBe(true);
      });

      it('should return true for valid HTTP URL', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          url: 'http://example.com',
        });

        expect(citation.hasValidURL()).toBe(true);
      });

      it('should return false for invalid URL', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          url: 'not-a-url',
        });

        expect(citation.hasValidURL()).toBe(false);
      });

      it('should return false when URL is missing', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
        });

        expect(citation.hasValidURL()).toBe(false);
      });
    });

    describe('isComplete', () => {
      it('should return true for complete citation', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test Article',
          authors: ['Author 1'],
          year: 2020,
        });

        expect(citation.isComplete()).toBe(true);
      });

      it('should return false when missing authors', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test Article',
          year: 2020,
        });

        expect(citation.isComplete()).toBe(false);
      });

      it('should return false when missing year', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test Article',
          authors: ['Author 1'],
        });

        expect(citation.isComplete()).toBe(false);
      });
    });
  });

  describe('Type Check Methods', () => {
    it('should correctly identify article type', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
        type: 'article',
      });

      expect(citation.isArticle()).toBe(true);
      expect(citation.isBook()).toBe(false);
      expect(citation.isWebsite()).toBe(false);
      expect(citation.isPaper()).toBe(false);
    });

    it('should correctly identify book type', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
        type: 'book',
      });

      expect(citation.isBook()).toBe(true);
      expect(citation.isArticle()).toBe(false);
    });

    it('should correctly identify website type', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
        type: 'website',
      });

      expect(citation.isWebsite()).toBe(true);
      expect(citation.isArticle()).toBe(false);
    });

    it('should correctly identify paper type', () => {
      const citation = new Citation({
        id: 'test',
        title: 'Test',
        type: 'paper',
      });

      expect(citation.isPaper()).toBe(true);
      expect(citation.isArticle()).toBe(false);
    });
  });

  describe('APA Formatting', () => {
    it('should format article citation with single author', () => {
      const citation = new Citation({
        id: 'smith2020',
        authors: ['John Smith'],
        title: 'Machine Learning Basics',
        publication: 'Journal of AI',
        year: 2020,
        volume: 42,
        pages: '123-145',
        type: 'article',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('Smith, J.');
      expect(apa).toContain('(2020)');
      expect(apa).toContain('Machine Learning Basics');
      expect(apa).toContain('Journal of AI');
    });

    it('should format article citation with two authors', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith', 'Jane Doe'],
        title: 'Test Article',
        year: 2020,
        type: 'article',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('Smith, J., & Doe, J.');
    });

    it('should format article citation with three or more authors', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith', 'Jane Doe', 'Bob Johnson'],
        title: 'Test Article',
        year: 2020,
        type: 'article',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('Smith, J., Doe, J., & Johnson, B.');
    });

    it('should format book citation', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Machine Learning Handbook',
        publisher: 'MIT Press',
        year: 2020,
        type: 'book',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('<em>Machine Learning Handbook</em>');
      expect(apa).toContain('MIT Press');
    });

    it('should include DOI when available', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Test Article',
        year: 2020,
        doi: '10.1234/example',
        type: 'article',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('https://doi.org/10.1234/example');
    });

    it('should use n.d. when year is missing', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Test Article',
        type: 'article',
      });

      const apa = citation.toAPA();
      expect(apa).toContain('(n.d.)');
    });
  });

  describe('MLA Formatting', () => {
    it('should format article citation with single author', () => {
      const citation = new Citation({
        id: 'smith2020',
        authors: ['John Smith'],
        title: 'Machine Learning Basics',
        publication: 'Journal of AI',
        year: 2020,
        volume: 42,
        issue: 3,
        pages: '123-145',
        type: 'article',
      });

      const mla = citation.toMLA();
      expect(mla).toContain('Smith, J.');
      expect(mla).toContain('"Machine Learning Basics"');
      expect(mla).toContain('<em>Journal of AI</em>');
      expect(mla).toContain('vol. 42');
      expect(mla).toContain('no. 3');
      expect(mla).toContain('pp. 123-145');
    });

    it('should format with et al. for three or more authors', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith', 'Jane Doe', 'Bob Johnson'],
        title: 'Test Article',
        year: 2020,
        type: 'article',
      });

      const mla = citation.toMLA();
      expect(mla).toContain('Smith, J., et al.');
    });

    it('should format book citation', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Machine Learning Handbook',
        publisher: 'MIT Press',
        year: 2020,
        type: 'book',
      });

      const mla = citation.toMLA();
      expect(mla).toContain('<em>Machine Learning Handbook</em>');
      expect(mla).toContain('MIT Press');
    });
  });

  describe('Chicago Formatting', () => {
    it('should format article citation', () => {
      const citation = new Citation({
        id: 'smith2020',
        authors: ['John Smith'],
        title: 'Machine Learning Basics',
        publication: 'Journal of AI',
        year: 2020,
        volume: 42,
        pages: '123-145',
        type: 'article',
      });

      const chicago = citation.toChicago();
      expect(chicago).toContain('Smith, J.');
      expect(chicago).toContain('"Machine Learning Basics"');
      expect(chicago).toContain('<em>Journal of AI</em>');
      expect(chicago).toContain('(2020)');
    });

    it('should format book citation', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Machine Learning Handbook',
        publisher: 'MIT Press',
        year: 2020,
        type: 'book',
      });

      const chicago = citation.toChicago();
      expect(chicago).toContain('<em>Machine Learning Handbook</em>');
      expect(chicago).toContain('MIT Press, 2020');
    });
  });

  describe('IEEE Formatting', () => {
    it('should format article citation', () => {
      const citation = new Citation({
        id: 'smith2020',
        authors: ['John Smith'],
        title: 'Machine Learning Basics',
        publication: 'Journal of AI',
        year: 2020,
        volume: 42,
        issue: 3,
        pages: '123-145',
        type: 'article',
      });

      const ieee = citation.toIEEE();
      expect(ieee).toContain('J. Smith');
      expect(ieee).toContain('"Machine Learning Basics,"');
      expect(ieee).toContain('<em>Journal of AI</em>');
      expect(ieee).toContain('vol. 42');
      expect(ieee).toContain('no. 3');
      expect(ieee).toContain('pp. 123-145');
      expect(ieee).toContain('2020');
    });

    it('should use et al. for more than 6 authors', () => {
      const citation = new Citation({
        id: 'test',
        authors: [
          'Author 1',
          'Author 2',
          'Author 3',
          'Author 4',
          'Author 5',
          'Author 6',
          'Author 7',
        ],
        title: 'Test Article',
        year: 2020,
        type: 'article',
      });

      const ieee = citation.toIEEE();
      expect(ieee).toContain('et al.');
    });
  });

  describe('BibTeX Formatting', () => {
    it('should format article citation', () => {
      const citation = new Citation({
        id: 'smith2020',
        authors: ['John Smith', 'Jane Doe'],
        title: 'Machine Learning Basics',
        publication: 'Journal of AI',
        year: 2020,
        volume: 42,
        pages: '123-145',
        doi: '10.1234/example',
        type: 'article',
      });

      const bibtex = citation.toBibTeX();
      expect(bibtex).toContain('@article{smith2020');
      expect(bibtex).toContain('author = {John Smith and Jane Doe}');
      expect(bibtex).toContain('title = {Machine Learning Basics}');
      expect(bibtex).toContain('journal = {Journal of AI}');
      expect(bibtex).toContain('year = {2020}');
      expect(bibtex).toContain('volume = {42}');
      expect(bibtex).toContain('pages = {123-145}');
      expect(bibtex).toContain('doi = {10.1234/example}');
    });

    it('should format book citation', () => {
      const citation = new Citation({
        id: 'test',
        authors: ['John Smith'],
        title: 'Machine Learning Handbook',
        publication: 'MIT Press',
        year: 2020,
        type: 'book',
      });

      const bibtex = citation.toBibTeX();
      expect(bibtex).toContain('@book{test');
      expect(bibtex).toContain('publisher = {MIT Press}');
    });
  });

  describe('Comparison Methods', () => {
    it('should identify equal citations by ID', () => {
      const citation1 = new Citation({
        id: 'smith2020',
        title: 'Test 1',
      });

      const citation2 = new Citation({
        id: 'smith2020',
        title: 'Test 2',
      });

      expect(citation1.equals(citation2)).toBe(true);
    });

    it('should identify different citations', () => {
      const citation1 = new Citation({
        id: 'smith2020',
        title: 'Test',
      });

      const citation2 = new Citation({
        id: 'doe2021',
        title: 'Test',
      });

      expect(citation1.equals(citation2)).toBe(false);
    });

    describe('matches', () => {
      it('should match by title', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Machine Learning Basics',
        });

        expect(citation.matches('machine learning')).toBe(true);
        expect(citation.matches('basics')).toBe(true);
      });

      it('should match by author', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          authors: ['John Smith'],
        });

        expect(citation.matches('john')).toBe(true);
        expect(citation.matches('smith')).toBe(true);
      });

      it('should match by publication', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Test',
          publication: 'Journal of AI',
        });

        expect(citation.matches('journal')).toBe(true);
      });

      it('should match by ID', () => {
        const citation = new Citation({
          id: 'smith2020',
          title: 'Test',
        });

        expect(citation.matches('smith2020')).toBe(true);
      });

      it('should be case insensitive', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Machine Learning',
        });

        expect(citation.matches('MACHINE')).toBe(true);
        expect(citation.matches('learning')).toBe(true);
      });

      it('should not match unrelated queries', () => {
        const citation = new Citation({
          id: 'test',
          title: 'Machine Learning',
        });

        expect(citation.matches('quantum physics')).toBe(false);
      });
    });
  });

  describe('Serialization', () => {
    it('should serialize to JSON', () => {
      const data: CitationData = {
        id: 'smith2020',
        authors: ['John Smith'],
        title: 'Machine Learning',
        year: 2020,
        type: 'article',
      };

      const citation = new Citation(data);
      const json = citation.toJSON();

      expect(json.id).toBe('smith2020');
      expect(json.authors).toEqual(['John Smith']);
      expect(json.title).toBe('Machine Learning');
      expect(json.year).toBe(2020);
      expect(json.type).toBe('article');
    });
  });

  describe('Factory Methods', () => {
    it('should create from frontmatter data', () => {
      const data: CitationData = {
        id: 'test',
        title: 'Test Article',
        authors: ['Author 1'],
      };

      const citation = Citation.fromFrontmatter(data);
      expect(citation).toBeInstanceOf(Citation);
      expect(citation.getId()).toBe('test');
    });

    it('should create from JSON with string date', () => {
      const data = {
        id: 'test',
        title: 'Test Article',
        accessDate: '2023-10-15T00:00:00.000Z',
      };

      const citation = Citation.fromJSON(data);
      expect(citation).toBeInstanceOf(Citation);
      expect(citation.getAccessDate()).toBeInstanceOf(Date);
    });

    it('should create many citations', () => {
      const dataArray: CitationData[] = [
        { id: 'test1', title: 'Article 1' },
        { id: 'test2', title: 'Article 2' },
        { id: 'test3', title: 'Article 3' },
      ];

      const citations = Citation.createMany(dataArray);
      expect(citations).toHaveLength(3);
      expect(citations[0]).toBeInstanceOf(Citation);
      expect(citations[1]).toBeInstanceOf(Citation);
      expect(citations[2]).toBeInstanceOf(Citation);
    });
  });
});
