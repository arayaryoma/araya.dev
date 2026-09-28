/**
 * What the shadow root of an article element needs to know about its host.
 * Implemented once over hast at build time (SSR) and once over the DOM in the
 * browser, so a template never touches either directly.
 */
export interface ShadowContext {
  attribute(name: string): string | null;
  /** Text of the host's light DOM, e.g. the source inside a demo's <pre>. */
  textContent: string;
  /** Removes <script> and on* attributes from an HTML fragment. */
  stripScripts(html: string): string;
}

/**
 * An article element's shadow root, written as a string so the same markup
 * becomes a Declarative Shadow DOM <template> at build time and the shadow
 * root in the browser. This module must stay free of DOM APIs: the blog
 * imports it from Node while rendering markdown.
 */
export interface ElementTemplate {
  tagName: string;
  attributes: readonly string[];
  shadowHTML(context: ShadowContext): string;
}

export function isScriptTag(tagName: string): boolean {
  return tagName.toLowerCase() === "script";
}

export function isEventHandlerAttribute(name: string): boolean {
  return /^on/i.test(name);
}

/**
 * An attribute value that is safe to interpolate into a <style> block, or null.
 * Values end up inside the shadow root's stylesheet (DSD has no CSSOM to set
 * them through), so anything that could close the declaration, the rule or
 * the <style> element is refused rather than escaped.
 */
export function cssValue(value: string | null): string | null {
  if (value === null || /[<>{};\\]/.test(value)) return null;
  return value;
}
