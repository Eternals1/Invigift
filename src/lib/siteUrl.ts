/**
 * Resolves the active site base URL dynamically from NEXT_PUBLIC_APP_URL or window.location.origin,
 * plus subdomain isolation helpers for B2B Partner white-label customer links (order.*).
 */
const PARTNER_SUBDOMAIN_PREFIXES = ['order.', 'studio.', 'partner.'] as const;

export function isPartnerPortalHost(hostname?: string): boolean {
  const raw = (
    hostname ??
    (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');

  if (!raw) return false;

  const configuredHost = (process.env.NEXT_PUBLIC_PARTNER_ORDER_HOST || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');

  if (configuredHost && raw === configuredHost) {
    return true;
  }

  return PARTNER_SUBDOMAIN_PREFIXES.some((prefix) => raw.startsWith(prefix));
}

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

/**
 * Resolves the isolated white-label subdomain origin used for B2B customer self-fill links
 * and partner QR links so end customers never land on the retail pricing homepage.
 */
export function getPartnerPortalOrigin(): string {
  const configuredOrigin = (process.env.NEXT_PUBLIC_PARTNER_ORDER_URL || '').trim();
  if (configuredOrigin) {
    return configuredOrigin.replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined' && window.location.hostname) {
    const { protocol, hostname, port } = window.location;
    const lowerHost = hostname.toLowerCase();
    const portSuffix = port ? `:${port}` : '';

    if (isPartnerPortalHost(lowerHost)) {
      return `${protocol}//${hostname}${portSuffix}`;
    }

    if (lowerHost === 'localhost' || lowerHost === '127.0.0.1') {
      return `${protocol}//order.localhost${portSuffix}`;
    }

    const bareRoot = lowerHost.replace(/^www\./, '');
    return `${protocol}//order.${bareRoot}${portSuffix}`;
  }

  const baseOrigin = getAppOrigin();
  try {
    const parsed = new URL(baseOrigin);
    const lowerHost = parsed.hostname.toLowerCase();
    if (isPartnerPortalHost(lowerHost)) {
      return baseOrigin.replace(/\/+$/, '');
    }
    if (lowerHost === 'localhost' || lowerHost === '127.0.0.1') {
      return `${parsed.protocol}//order.localhost${parsed.port ? `:${parsed.port}` : ''}`;
    }
    const bareRoot = lowerHost.replace(/^www\./, '');
    return `${parsed.protocol}//order.${bareRoot}${parsed.port ? `:${parsed.port}` : ''}`;
  } catch {
    return 'https://order.invigift.biz.id';
  }
}

export function getPartnerOrderUrl(token: string): string {
  return `${getPartnerPortalOrigin()}/p/${encodeURIComponent(token)}`;
}

export function getPartnerPublicSiteUrl(slug: string): string {
  return `${getPartnerPortalOrigin()}/s/${slug}`;
}

export function getDisplayHost(): string {
  return getAppOrigin().replace(/^https?:\/\//, '');
}

export function getPartnerDisplayHost(): string {
  return getPartnerPortalOrigin().replace(/^https?:\/\//, '');
}

export function getPublicSiteUrl(slug: string, options?: { isPartner?: boolean }): string {
  if (options?.isPartner) {
    return getPartnerPublicSiteUrl(slug);
  }
  return `${getAppOrigin()}/s/${slug}`;
}

export function getDisplaySitePath(slug: string, options?: { isPartner?: boolean }): string {
  if (options?.isPartner) {
    return `${getPartnerDisplayHost()}/s/${slug}`;
  }
  return `${getDisplayHost()}/s/${slug}`;
}
