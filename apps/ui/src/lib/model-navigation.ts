export const modelsFragment = '#models';
const modelPrefix = `${modelsFragment}/`;

export function modelFragment(name: string) {
  return modelPrefix + encodeURIComponent(name);
}

export function isModelsFragment(fragment: string) {
  return fragment === modelsFragment || fragment.startsWith(modelPrefix);
}

export function modelNameAt(fragment: string): string | undefined {
  if (!fragment.startsWith(modelPrefix)) return;
  try {
    return decodeURIComponent(fragment.slice(modelPrefix.length));
  } catch {
    return undefined;
  }
}
