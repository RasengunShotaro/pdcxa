export type DeviceKind = "phone" | "computer" | "unknown";

export const 端末の種類を見分ける = (name: string | null): DeviceKind => {
  if (name === null) {
    return "unknown";
  }
  if (/iPhone|iPad|Android/.test(name)) {
    return "phone";
  }
  return /Mac|Windows|Linux/.test(name) ? "computer" : "unknown";
};
