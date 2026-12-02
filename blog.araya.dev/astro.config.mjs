import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { unified } from "@astrojs/markdown-remark";
// https://astro.build/config
import react from "@astrojs/react";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import { remarkRenderDemo } from "./src/lib/remark-render-demo";
import { rehypeDeclarativeShadowDom } from "./src/lib/rehype-declarative-shadow-dom";

const SITE_ORIGIN = process.env.SITE_ORIGIN || undefined;

// https://astro.build/config
export default defineConfig({
  // A prerendered dynamic image endpoint ([slug].og.png.ts) breaks under
  // "always" because Astro appends a trailing slash to file-extension
  // endpoints and then fails their param reverse-lookup during prerender.
  trailingSlash: "ignore",
  integrations: [mdx(), react()],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkRenderDemo],
      // GFM footnotes are on by default, but their labels default to English.
      // The editor preview (editor.araya.dev/client/markdown.ts) uses the same.
      remarkRehype: {
        footnoteLabel: "脚注",
        footnoteBackLabel: (referenceIndex) =>
          `本文の脚注 ${referenceIndex + 1} に戻る`,
      },
      // MathML rather than KaTeX's HTML output: it needs neither katex.css nor
      // the ~270KB of KaTeX webfonts, and it inherits the page's text color, so
      // the light/dark tokens keep working without a KaTeX-specific override.
      rehypePlugins: [
        // Astro parses raw HTML only after the user plugins, but the DSD pass
        // has to see the <color-swatch> written in .md posts as elements. The
        // MDX node types pass through untouched; MDX inherits these plugins.
        [
          rehypeRaw,
          {
            passThrough: [
              "mdxFlowExpression",
              "mdxJsxFlowElement",
              "mdxJsxTextElement",
              "mdxTextExpression",
              "mdxjsEsm",
            ],
          },
        ],
        rehypeDeclarativeShadowDom,
        [rehypeKatex, { output: "mathml" }],
      ],
    }),
  },
  site: SITE_ORIGIN,
});
