const 写す書式 = [
  "border-top-width",
  "border-right-width",
  "border-bottom-width",
  "border-left-width",
  "border-style",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "font-stretch",
  "font-variant",
  "font-feature-settings",
  "letter-spacing",
  "word-spacing",
  "line-height",
  "line-break",
  "text-align",
  "text-indent",
  "text-transform",
  "tab-size",
  "direction",
] as const;

export const キャレット位置を測る = ({
  textarea,
  index,
}: {
  textarea: HTMLTextAreaElement;
  index: number;
}): DOMRect => {
  const style = getComputedStyle(textarea);
  const mirror = document.createElement("div");
  for (const property of 写す書式) {
    mirror.style.setProperty(property, style.getPropertyValue(property));
  }
  const scrollbarWidth =
    textarea.offsetWidth -
    textarea.clientWidth -
    Number.parseFloat(style.borderLeftWidth) -
    Number.parseFloat(style.borderRightWidth);
  Object.assign(mirror.style, {
    position: "fixed",
    top: "0",
    left: "0",
    visibility: "hidden",
    boxSizing: "border-box",
    width: `${textarea.offsetWidth - scrollbarWidth}px`,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  });

  const marker = document.createElement("span");
  marker.textContent = textarea.value.slice(index) || " ";
  mirror.textContent = textarea.value.slice(0, index);
  mirror.appendChild(marker);
  document.body.appendChild(mirror);

  const field = textarea.getBoundingClientRect();
  const origin = mirror.getBoundingClientRect();
  const glyph = marker.getClientRects()[0] ?? origin;
  mirror.remove();

  const lineHeight = Number.parseFloat(style.lineHeight) || glyph.height;
  const lineTop = glyph.top + (glyph.height - lineHeight) / 2;

  return new DOMRect(
    field.left + glyph.left - origin.left - textarea.scrollLeft,
    field.top + lineTop - origin.top - textarea.scrollTop,
    0,
    lineHeight,
  );
};
