import DOMPurify from "dompurify";
import { marked } from "marked";
import markedFootnote from "marked-footnote";
import { isDemoFence } from "../../blog.araya.dev/src/elements/demo-fence";
import { defineElements } from "../../blog.araya.dev/src/elements";
import { templates } from "../../blog.araya.dev/src/elements/templates";

defineElements();

marked.use({
  gfm: true,
  breaks: false,
  renderer: {
    code(token) {
      if (!isDemoFence(token.lang)) return false;
      // Same markup the blog's remark plugin produces (remark-render-demo.ts).
      return `<render-demo><pre><code class="language-html">${escapeHtml(token.text)}</code></pre></render-demo>\n`;
    },
  },
});

// Labels match the blog's remarkRehype options in astro.config.mjs, so the
// preview reads the same to a screen reader as the published post.
marked.use(
  markedFootnote({
    description: "脚注",
    backRefLabel: "本文の脚注 {0} に戻る",
  }),
);

const allowedAttributes = new Map(
  templates.map(({ tagName, attributes }) => [tagName, new Set(attributes)]),
);

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export interface RenderOptions {
  /** Origin the published blog serves root-relative assets from. */
  blogOrigin: string;
  /**
   * Images uploaded in this editing session, keyed by the repo-relative URL
   * that was inserted into the markdown. They are committed but not deployed
   * yet, so the blog would 404 them; the local object URL renders instead.
   */
  localImages: Map<string, string>;
}

export function renderMarkdown(
  source: string,
  options: RenderOptions,
): DocumentFragment {
  const html = marked.parse(source, { async: false }) as string;
  const fragment = DOMPurify.sanitize(html, {
    RETURN_DOM_FRAGMENT: true,
    ADD_ATTR: ["target"],
    // Only the article elements the blog defines, each with only the
    // attributes it declares; any other custom element is still dropped.
    CUSTOM_ELEMENT_HANDLING: {
      tagNameCheck: (tagName: string) => allowedAttributes.has(tagName),
      attributeNameCheck: (name: string, tagName?: string) =>
        tagName !== undefined &&
        (allowedAttributes.get(tagName)?.has(name) ?? false),
    },
  }) as unknown as DocumentFragment;

  for (const image of fragment.querySelectorAll("img")) {
    const src = image.getAttribute("src");
    if (src === null || !src.startsWith("/")) continue;
    image.setAttribute(
      "src",
      options.localImages.get(src) ?? options.blogOrigin + src,
    );
    image.loading = "lazy";
  }
  // Footnote links jump within the preview; opening them in a new tab would
  // land on the editor page with nothing at that anchor.
  for (const link of fragment.querySelectorAll("a[href]:not([href^='#'])")) {
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noreferrer noopener");
  }
  return fragment;
}
