export type LoadPage = (path: string) => void;

export const loadPage: LoadPage = (path) => window.location.replace(path);
