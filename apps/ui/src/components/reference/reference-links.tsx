import {
  BookOpenIcon,
  FileTextIcon,
  LinkIcon,
  MailIcon,
  ScaleIcon,
  type LucideIcon,
} from 'lucide-react';
import type { ReferenceLinks as Links } from '@/lib/openapi-metadata';

function Resource({
  icon: Icon,
  label,
  href,
  title,
}: {
  icon: LucideIcon;
  label: string;
  href?: string;
  title?: string;
}) {
  const content = (
    <>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 wrap-anywhere">{label}</span>
    </>
  );
  const style = 'flex min-h-9 min-w-0 items-start gap-2 px-3 py-2 text-xs leading-relaxed';

  return href ? (
    <a
      href={href}
      title={title}
      className={`${style} hover:bg-muted/50 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary`}
    >
      {content}
    </a>
  ) : (
    <span className={style} title={title}>
      {content}
    </span>
  );
}

export function ReferenceLinks({ links }: { links: Links }) {
  const { externalDocs, contact, license, termsOfService } = links;
  if (!externalDocs && !contact && !license && !termsOfService) return null;

  return (
    <section aria-label="API resources" className="min-w-0 divide-y border">
      {externalDocs && <Resource icon={BookOpenIcon} {...externalDocs} />}
      {contact && (
        <div className="flex items-stretch">
          <div className="min-w-0 flex-1">
            <Resource
              icon={contact.emailHref ? MailIcon : LinkIcon}
              href={contact.emailHref ?? contact.website}
              label={contact.name}
            />
          </div>
          {contact.emailHref && contact.website && (
            <a
              href={contact.website}
              aria-label="Support website"
              title="Support website"
              className="grid min-w-10 shrink-0 place-items-center border-s text-muted-foreground hover:bg-muted/50 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            >
              <LinkIcon aria-hidden="true" className="size-4" />
            </a>
          )}
        </div>
      )}
      {(license || termsOfService) && (
        <div className="flex flex-wrap">
          {license && (
            <Resource
              icon={ScaleIcon}
              label={license.name}
              href={license.href}
              title={license.identifier}
            />
          )}
          {termsOfService && (
            <Resource icon={FileTextIcon} label="Terms of Service" href={termsOfService} />
          )}
        </div>
      )}
    </section>
  );
}
