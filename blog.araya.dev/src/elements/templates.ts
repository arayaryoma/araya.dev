import { colorSwatch } from "./color-swatch";
import { renderDemo } from "./render-demo";
import type { ElementTemplate } from "./template";

/**
 * Custom elements usable from article markdown. Plain custom elements rather
 * than Astro components so that the editor's preview, which is marked in the
 * browser and never runs Astro, renders them exactly like the blog does.
 *
 * Read by the blog's SSR (rehype-declarative-shadow-dom.ts), by the browser
 * registration (./index.ts) and by the editor's sanitizer allowlist, so adding
 * an element here is all it takes to make it work in all three.
 */
export const templates: readonly ElementTemplate[] = [colorSwatch, renderDemo];
