import type { ElementTemplate } from "./template";

/**
 * Renders the HTML in its `<pre>` child above that same source, so an article
 * can show markup next to what the browser actually does with it.
 *
 * Written in articles as a fenced code block with the info string `html demo`
 * (see ./demo-fence.ts); the markdown pipelines turn it into
 * `<render-demo><pre><code>…</code></pre></render-demo>`. The source reaches
 * the element as escaped text, so it never passes through a sanitizer or MDX.
 */
export const renderDemo: ElementTemplate = {
  tagName: "render-demo",
  attributes: [],
  shadowHTML({ textContent, stripScripts }) {
    // The demo gets a nested shadow root of its own, so its <style> neither
    // leaks into the article nor restyles this element's chrome, and the
    // blog's stylesheet does not bleed into the demo. Demos are HTML and CSS
    // only: the blog has no CSP, so a handler in an article would run on
    // every reader's page.
    return `<style>
  :host {
    display: block;
    margin-block: 1.25em;
  }
  .output {
    display: block;
    padding: 1em;
    border: 1px solid var(--color-border, currentColor);
    border-block-end: none;
  }
  ::slotted(pre) {
    margin-block: 0;
  }
</style><div class="output"><template shadowrootmode="open">${stripScripts(textContent)}</template></div><slot></slot>`;
  },
};
