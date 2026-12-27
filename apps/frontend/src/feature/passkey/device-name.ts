interface NamePattern {
  readonly name: string;
  readonly pattern: RegExp;
}

const UNKNOWN_DEVICE = "この端末";

const DEVICES: readonly NamePattern[] = [
  { name: "iPhone", pattern: /iPhone/ },
  { name: "iPad", pattern: /iPad/ },
  { name: "Android", pattern: /Android/ },
  { name: "Mac", pattern: /Macintosh/ },
  { name: "Windows", pattern: /Windows/ },
  { name: "Linux", pattern: /Linux/ },
];

const BROWSERS: readonly NamePattern[] = [
  { name: "Edge", pattern: /Edg(?:A|iOS)?\// },
  { name: "Firefox", pattern: /(?:Firefox|FxiOS)\// },
  { name: "Chrome", pattern: /(?:Chrome|CriOS)\// },
  { name: "Safari", pattern: /Version\/\S+ (?:Mobile\/\S+ )?Safari\// },
];

export const 端末の名前を作る = (userAgent: string): string => {
  const device = DEVICES.find(({ pattern }) => pattern.test(userAgent));
  const browser = BROWSERS.find(({ pattern }) => pattern.test(userAgent));
  return device && browser
    ? `${device.name} の ${browser.name}`
    : UNKNOWN_DEVICE;
};
