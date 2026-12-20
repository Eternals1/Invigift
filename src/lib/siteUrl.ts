/**
 * Resolves the active site base URL dynamically from NEXT_PUBLIC_APP_URL or window.location.origin.
 */
export function getAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/$/, '');
  }
  return 'https://invigift.biz.id';
}

export function getDisplayHost(): string {
  return getAppOrigin().replace(/^https?:\/\//, '');
}

export function getPublicSiteUrl(slug: string): string {
  return `${getAppOrigin()}/s/${slug}`;
}

export function getDisplaySitePath(slug: string): string {
  return `${getDisplayHost()}/s/${slug}`;
}
