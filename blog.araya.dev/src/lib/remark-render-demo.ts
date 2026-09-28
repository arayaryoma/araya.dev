import { isDemoFence } from "../elements/demo-fence";

interface Node {
  type: string;
  lang?: string | null;
  meta?: string | null;
  value?: string;
  data?: Record<string, unknown>;
  children?: Node[];
}

/**
 * Turns ```html demo fences into <render-demo><pre><code>…</code></pre></render-demo>.
 *
 * Done on the mdast with hName/hChildren instead of emitting a raw `html`
 * node, because MDX rejects raw HTML nodes; this way .md and .mdx posts get
 * the same element. It runs before Astro's Shiki pass, which still finds the
 * pre > code.language-html inside and highlights it.
 */
export function remarkRenderDemo() {
  return (tree: Node) => {
    walk(tree);
  };
}

function walk(node: Node): void {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    if (
      child.type === "code" &&
      isDemoFence(`${child.lang ?? ""} ${child.meta ?? ""}`)
    ) {
      return toRenderDemo(child.value ?? "");
    }
    walk(child);
    return child;
  });
}

function toRenderDemo(source: string): Node {
  return {
    // Any mdast parent works as a carrier: hName and hChildren replace both
    // its tag and its children when converted to hast.
    type: "paragraph",
    children: [],
    data: {
      hName: "render-demo",
      hChildren: [
        {
          type: "element",
          tagName: "pre",
          properties: {},
          children: [
            {
              type: "element",
              tagName: "code",
              properties: { className: ["language-html"] },
              children: [{ type: "text", value: source }],
            },
          ],
        },
      ],
    },
  };
}
