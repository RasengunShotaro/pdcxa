// Safari は変換を確定する Enter を isComposing: false・keyCode: 229 で送る
export const 変換中のキー操作か = ({
  isComposing,
  keyCode,
}: Pick<KeyboardEvent, "isComposing" | "keyCode">): boolean =>
  isComposing || keyCode === 229;
