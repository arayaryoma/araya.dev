import type { Element, Root, RootContent } from "hast";
import { fromHtml } from "hast-util-from-html";
import { toHtml } from "hast-util-to-html";
import { find, html as htmlSchema } from "property-information";
import {
  isEventHandlerAttribute,
  isScriptTag,
  type ElementTemplate,
} from "../elements/template";
import { templates } from "../elements/templates";

const templatesByTag = new Map(templates.map((t) => [t.tagName, t]));

/**
 * Server-renders the article elements in src/elements: each one gets its
 * shadow root as a <template shadowrootmode="open"> child, so it paints with
 * the page instead of after the module script, and still works without JS.
 *
 * Needs the raw HTML of .md posts already parsed into elements, so it must run
 * after rehype-raw (Astro only runs rehype-raw after the user's plugins).
 */
export function rehypeDeclarativeShadowDom() {
  return (tree: Root, file: VFile) => {
    // MDX compiles hast to JSX through hast-util-to-estree, which ignores a
    // <template>'s content, so the shadow root would silently vanish. Refuse
    // instead of shipping an element that only renders once JS has loaded.
    const isMdx = file.path?.endsWith(".mdx") ?? false;
    visit(tree, isMdx, file);
  };
}

interface VFile {
  path?: string;
  fail(reason: string, place?: unknown): never;
}

interface Parent {
  children: RootContent[];
}

interface MdxJsxElement {
  type: "mdxJsxFlowElement" | "mdxJsxTextElement";
  name: string | null;
}

function visit(parent: Parent, isMdx: boolean, file: VFile): void {
  for (const child of parent.children) {
    const node = child as RootContent | MdxJsxElement;
    if (
      (node.type === "mdxJsxFlowElement" ||
        node.type === "mdxJsxTextElement") &&
      node.name !== null &&
      templatesByTag.has(node.name)
    ) {
      file.fail(mdxError(node.name), child);
    }
    if (child.type !== "element") {
      if ("children" in child) visit(child as Parent, isMdx, file);
      continue;
    }
    const template = templatesByTag.get(child.tagName);
    if (template) {
      if (isMdx) file.fail(mdxError(child.tagName), child);
      if (!hasShadowTemplate(child)) {
        child.children.unshift(shadowTemplate(template, child));
      }
    }
    visit(child, isMdx, file);
  }
}

function mdxError(tagName: string): string {
  return `<${tagName}> cannot be server-rendered from MDX; write this post as .md`;
}

function hasShadowTemplate(element: Element): boolean {
  return element.children.some(
    (child) =>
      child.type === "element" &&
      child.tagName === "template" &&
      child.properties[find(htmlSchema, "shadowrootmode").property] !==
        undefined,
  );
}

function shadowTemplate(template: ElementTemplate, host: Element): Element {
  const shadow = template.shadowHTML({
    attribute: (name) => attribute(host, name),
    textContent: textOf(host),
    stripScripts,
  });
  const fragment = fromHtml(
    `<template shadowrootmode="open">${shadow}</template>`,
    { fragment: true },
  );
  return fragment.children[0] as Element;
}

function attribute(element: Element, name: string): string | null {
  const value = element.properties[find(htmlSchema, name).property];
  if (value === undefined || value === null || value === false) return null;
  return Array.isArray(value) ? value.join(" ") : String(value);
}

function textOf(node: Root | Element): string {
  return node.children
    .map((child) => {
      if (child.type === "text") return child.value;
      if (child.type === "element") return textOf(child);
      return "";
    })
    .join("");
}

function stripScripts(html: string): string {
  const tree = fromHtml(html, { fragment: true });
  prune(tree);
  return toHtml(tree);
}

function prune(parent: Root | Element): void {
  parent.children = parent.children.filter(
    (child) => !(child.type === "element" && isScriptTag(child.tagName)),
  );
  for (const child of parent.children) {
    if (child.type !== "element") continue;
    for (const key of Object.keys(child.properties)) {
      if (isEventHandlerAttribute(key)) delete child.properties[key];
    }
    prune(child);
    if (child.content) prune(child.content);
  }
}
