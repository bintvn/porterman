import { asObject } from '@/lib/openapi-body';

export interface ReferenceLinks {
  externalDocs?: { href: string; label: string };
  contact?: { name: string; emailHref?: string; website?: string };
  license?: { name: string; href?: string; identifier?: string };
  termsOfService?: string;
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

export function readReferenceLinks(
  info: Record<string, unknown>,
  external: unknown,
  documentUrl: string,
): ReferenceLinks {
  function webLink(value: unknown) {
    const href = text(value);
    if (!href) return;

    try {
      const url = new URL(href, documentUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch {
      return undefined;
    }
  }

  const docs = asObject(external);
  const docsHref = webLink(docs?.url);
  const contact = asObject(info.contact);
  const website = webLink(contact?.url);
  const email = text(contact?.email);
  const emailHref =
    email && /^[^\s@?#]+@[^\s@?#]+$/.test(email)
      ? `mailto:${encodeURIComponent(email).replace('%40', '@')}`
      : undefined;
  const contactName =
    text(contact?.name) ?? (emailHref ? email : undefined) ?? (website ? 'Contact' : undefined);
  const license = asObject(info.license);
  const licenseName = text(license?.name);

  return {
    externalDocs: docsHref
      ? { href: docsHref, label: text(docs?.description) ?? 'External documentation' }
      : undefined,
    contact: contactName ? { name: contactName, emailHref, website } : undefined,
    license: licenseName
      ? { name: licenseName, href: webLink(license?.url), identifier: text(license?.identifier) }
      : undefined,
    termsOfService: webLink(info.termsOfService),
  };
}
