import { asObject } from '@/lib/openapi-body';
import type { Endpoint } from '@/lib/openapi-reference';

export const componentsFragment = '#components';

export function isComponentsFragment(fragment: string) {
  return fragment === componentsFragment || fragment.startsWith(componentsFragment + '/');
}

export interface NavigationTag {
  name: string;
  label: string;
  description?: string;
}

export interface EndpointGroup extends NavigationTag {
  endpoints: (Endpoint & { summary?: string; description?: string; operationId?: string })[];
  children: EndpointGroup[];
}

interface DocumentTag extends NavigationTag {
  parent?: string;
  kind?: string;
}

const tagPrefix = '#tags/';

export function tagFragment(name: string) {
  return tagPrefix + encodeURIComponent(name);
}

export function isTagFragment(fragment: string) {
  return fragment.startsWith(tagPrefix);
}

export function tagNameAt(fragment: string) {
  if (!isTagFragment(fragment)) return;
  try {
    return decodeURIComponent(fragment.slice(tagPrefix.length));
  } catch {
    return undefined;
  }
}

export function findEndpointGroup(
  groups: EndpointGroup[],
  name: string,
): EndpointGroup | undefined {
  for (const group of groups) {
    if (group.name === name) return group;
    const child = findEndpointGroup(group.children, name);
    if (child) return child;
  }
}

export function readTags(source: unknown) {
  const tags = new Map<string, DocumentTag>();
  if (!Array.isArray(source)) return tags;

  for (const value of source) {
    const tag = asObject(value);
    if (typeof tag?.name !== 'string') continue;
    tags.set(tag.name, {
      name: tag.name,
      label: typeof tag.summary === 'string' && tag.summary.trim() ? tag.summary : tag.name,
      description: typeof tag.description === 'string' ? tag.description : undefined,
      parent: typeof tag.parent === 'string' ? tag.parent : undefined,
      kind: typeof tag.kind === 'string' ? tag.kind : undefined,
    });
  }
  return tags;
}

export function tagTrail(tags: Map<string, DocumentTag>, name: string): NavigationTag[] {
  const original = tags.get(name) ?? { name, label: name };
  const visited = new Set<string>();
  const trail: NavigationTag[] = [];
  let tag: DocumentTag | undefined = original;

  while (tag) {
    if (visited.has(tag.name)) return [original];
    visited.add(tag.name);
    trail.push({ name: tag.name, label: tag.label, description: tag.description });
    tag = tag.parent ? tags.get(tag.parent) : undefined;
  }
  return trail.reverse();
}

export function groupEndpoints(
  tags: Map<string, DocumentTag>,
  byTag: Map<string, EndpointGroup['endpoints']>,
): EndpointGroup[] {
  const roots: EndpointGroup[] = [];
  const names = new Set([
    ...[...tags.values()].filter(({ kind }) => kind !== 'badge').map(({ name }) => name),
    ...byTag.keys(),
  ]);

  for (const name of names) {
    const trail = tagTrail(tags, name);
    let branch = roots;
    for (const tag of trail) {
      let node = branch.find((group) => group.name === tag.name);
      if (!node) {
        node = { ...tag, endpoints: [], children: [] };
        branch.push(node);
      }
      if (tag.name === name) node.endpoints = byTag.get(name) ?? [];
      branch = node.children;
    }
  }
  return roots;
}
