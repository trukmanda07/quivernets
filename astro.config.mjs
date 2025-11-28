// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';

import tailwindcss from '@tailwindcss/vite';
import validateMediaReferences from './plugins/validate-media-references';

// https://astro.build/config
export default defineConfig({
  site: 'https://quivernets.com',
  integrations: [
    mdx(),
    sitemap(),
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [
      rehypeSlug,
      [rehypeAutolinkHeadings, {
        behavior: 'wrap',
        properties: {
          className: ['heading-anchor'],
          ariaLabel: 'Link to heading'
        }
      }],
      rehypeKatex
    ],
  },
  vite: {
    plugins: [
      tailwindcss(),
      validateMediaReferences({
        failOnError: true,
        failOnWarning: false,
        verbose: true,
      }),
    ],
    resolve: {
      alias: {
        '@domain': '/src/domain',
        '@services': '/src/services',
        '@infrastructure': '/src/infrastructure',
        '@repositories': '/src/repositories',
      },
    },
  },
});