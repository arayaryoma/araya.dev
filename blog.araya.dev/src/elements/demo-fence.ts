/**
 * Whether a fenced code block's info string marks it as a live demo:
 * ```html demo
 *
 * Shared by the blog's remark plugin and the editor's marked renderer, so the
 * preview agrees with the published post about which blocks become
 * <render-demo>.
 */
export function isDemoFence(info: string | null | undefined): boolean {
  const [lang, ...meta] = (info ?? "").trim().split(/\s+/);
  return lang === "html" && meta.includes("demo");
}
