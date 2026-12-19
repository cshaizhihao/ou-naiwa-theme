/** Resolve public resources through the theme's Vite base path. */
export function assetUrl(path: string): string {
  const clean = path.replace(/^\/+/, "");
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? "./";
  return `${base}${clean}`;
}
