const BASE = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export function assetPath(path: string): string {
  if (
    /^(?:[a-z]+:)?\/\//i.test(path) ||
    path.startsWith("data:") ||
    path.startsWith("blob:")
  ) {
    return path;
  }

  if (BASE !== "/" && path.startsWith(BASE)) {
    return path;
  }

  return `${BASE}${path.replace(/^\/+/, "")}`;
}