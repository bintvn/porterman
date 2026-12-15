export function getOpenapiSpecUrl(documentUrl: string): string {
  const fromQuery = new URLSearchParams(window.location.search).get('url');
  const fromMeta = document.querySelector('meta[name="openapi-url"]')?.getAttribute('content');
  const configured = fromQuery || fromMeta;
  if (!configured) return documentUrl;

  try {
    const url = new URL(configured, window.location.href);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    return documentUrl;
  }
  return documentUrl;
}
