/**
 * Nettoie une URL de base en supprimant les espaces et les slashs finaux.
 */
export function normalizeOriginUrl(rawUrl?: string | null): string {
  return (rawUrl ?? '').trim().replace(/\/+$/, '');
}

/**
 * Retourne la racine API sans suffixe `/api/v1` (adaptée à `ApiConfiguration.rootUrl`
 * de `ng-openapi-gen` dont les chemins générés incluent déjà `/api/v1/...`).
 */
export function resolveApiRootUrl(rawUrl?: string | null): string {
  const clean = normalizeOriginUrl(rawUrl);
  if (!clean) {
    return '';
  }
  return clean.replace(/\/api\/v1$/i, '');
}

/**
 * Retourne l'URL de base versionnée `.../api/v1` (ou `/api/v1` si aucune origine n'est définie).
 */
export function resolveApiV1Url(rawUrl?: string | null): string {
  const clean = normalizeOriginUrl(rawUrl);
  if (!clean) {
    return '/api/v1';
  }
  return /\/api\/v1$/i.test(clean) ? clean : `${clean}/api/v1`;
}

/**
 * Construit l'URL complète d'une ressource sous `/api/v1/<segment>`.
 */
export function buildApiV1Endpoint(segment: string, rawUrl?: string | null): string {
  const base = resolveApiV1Url(rawUrl);
  const cleanSegment = segment.replace(/^\/+/, '');
  return `${base}/${cleanSegment}`;
}