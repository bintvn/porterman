import { modelFragment } from '@/lib/model-navigation';
import { tagFragment, type EndpointGroup } from '@/lib/openapi-navigation';
import { endpointFragment, introductionFragment, type Endpoint } from '@/lib/openapi-reference';

interface SearchEntry {
  title: string;
  fragment: string;
  keywords: string;
}

type SearchResult =
  | (SearchEntry & { kind: 'heading' | 'model' | 'tag'; subtitle: string })
  | (SearchEntry & Pick<Endpoint, 'method' | 'path'> & { kind: 'endpoint' });

function groupEntries(
  groups: EndpointGroup[],
  ancestors = '',
  parentLabel?: string,
): SearchResult[] {
  return groups.flatMap(({ name, label, description, children, endpoints }) => {
    const trail = `${ancestors} ${name} ${label}`;
    const tag: SearchResult = {
      kind: 'tag',
      title: label,
      subtitle: description || parentLabel || 'Tag',
      fragment: tagFragment(name),
      keywords: `${trail} ${description ?? ''}`.toLowerCase(),
    };
    return [
      tag,
      ...groupEntries(children, trail, label),
      ...endpoints.map(
        ({ method, path, summary, description, operationId, kind, key }): SearchResult => ({
          kind: 'endpoint',
          title: summary || path,
          fragment: endpointFragment({ method, path, kind, key }),
          method,
          path,
          keywords:
            `${method} ${path} ${summary ?? ''} ${operationId ?? ''} ${description ?? ''} ${trail}`.toLowerCase(),
        }),
      ),
    ];
  });
}

export function buildReferenceIndex(groups: EndpointGroup[], models: string[]): SearchResult[] {
  return [
    {
      kind: 'heading',
      title: 'Introduction',
      subtitle: 'Heading',
      fragment: introductionFragment,
      keywords: 'introduction',
    },
    ...groupEntries(groups),
    ...models.map((name): SearchResult => ({
      kind: 'model',
      title: name,
      subtitle: 'Models',
      fragment: modelFragment(name),
      keywords: `${name} Models`.toLowerCase(),
    })),
  ];
}

export function searchReference(index: SearchResult[], query: string): SearchResult[] {
  const phrase = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!phrase) return index;

  const words = phrase.split(' ');
  const matches = index.flatMap((result) => {
    if (!words.every((word) => result.keywords.includes(word))) return [];
    return [{ result, score: matchScore(result, phrase) }];
  });
  return matches.sort((first, second) => second.score - first.score).map(({ result }) => result);
}

function matchScore(result: SearchResult, phrase: string) {
  const title = result.title.toLowerCase();
  const path = result.kind === 'endpoint' ? result.path.toLowerCase() : '';
  const operation = result.kind === 'endpoint' ? `${result.method.toLowerCase()} ${path}` : '';
  if (title === phrase || path === phrase || operation === phrase) return 4;
  if (title.startsWith(phrase) || operation.startsWith(phrase)) return 3;
  if (title.includes(phrase) || path.includes(phrase)) return 2;
  return result.kind === 'tag' ? 1 : 0;
}
