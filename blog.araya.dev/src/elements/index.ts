import {
  isEventHandlerAttribute,
  isScriptTag,
  type ElementTemplate,
} from "./template";
import { templates } from "./templates";

export function defineElements(): void {
  for (const template of templates) {
    if (!customElements.get(template.tagName)) {
      customElements.define(template.tagName, createElementClass(template));
    }
  }
}

function createElementClass(
  template: ElementTemplate,
): CustomElementConstructor {
  return class extends HTMLElement {
    static observedAttributes = template.attributes;

    #internals = this.attachInternals();
    #connected = false;

    connectedCallback(): void {
      if (this.#connected) return;
      this.#connected = true;
      // Server-rendered through Declarative Shadow DOM: the markup is already
      // what shadowHTML would produce, so there is nothing to do.
      if (this.#internals.shadowRoot) return;

      const root = this.attachShadow({ mode: "open" });
      // HTML parsed by DOMParser (Astro's ClientRouter swaps pages that way)
      // keeps the DSD <template> as an inert child instead of attaching it.
      const pending = this.querySelector(":scope > template[shadowrootmode]");
      if (pending instanceof HTMLTemplateElement) {
        root.setHTMLUnsafe(pending.innerHTML);
        pending.remove();
        return;
      }
      this.#render(root);
    }

    attributeChangedCallback(
      _name: string,
      oldValue: string | null,
      newValue: string | null,
    ): void {
      // Before the first connection these are the parser's initial
      // attributes, which the server or connectedCallback already rendered.
      if (!this.#connected || oldValue === newValue) return;
      this.#render(this.#internals.shadowRoot!);
    }

    #render(root: ShadowRoot): void {
      // setHTMLUnsafe rather than innerHTML: only it attaches the nested
      // shadowrootmode templates a shadowHTML may contain.
      root.setHTMLUnsafe(
        template.shadowHTML({
          attribute: (name) => this.getAttribute(name),
          textContent: this.textContent ?? "",
          stripScripts,
        }),
      );
    }
  };
}

function stripScripts(html: string): string {
  const container = document.createElement("template");
  container.innerHTML = html;
  prune(container.content);
  return container.innerHTML;
}

function prune(root: DocumentFragment): void {
  for (const element of root.querySelectorAll("*")) {
    if (isScriptTag(element.localName)) {
      element.remove();
      continue;
    }
    for (const { name } of [...element.attributes]) {
      if (isEventHandlerAttribute(name)) element.removeAttribute(name);
    }
    // querySelectorAll does not descend into template contents.
    if (element instanceof HTMLTemplateElement) prune(element.content);
  }
}
