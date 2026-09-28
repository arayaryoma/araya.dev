import { cssValue, type ElementTemplate } from "./template";

/**
 * `<color-swatch background="#ff0000" color="white">#FF0000</color-swatch>`
 *
 * `background` accepts any CSS <image> as well as a color, so a gradient can
 * show a range of colors.
 */
export const colorSwatch: ElementTemplate = {
  tagName: "color-swatch",
  attributes: ["background", "color"],
  shadowHTML({ attribute }) {
    const background = cssValue(attribute("background"));
    const color = cssValue(attribute("color"));
    return `<style>
  :host {
    display: grid;
    place-items: center;
    inline-size: 100%;
    block-size: 200px;
    ${background === null ? "" : `background: ${background};`}
    ${color === null ? "" : `color: ${color};`}
  }
</style><slot></slot>`;
  },
};
