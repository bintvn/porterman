import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { currentDir } from '#utils/dirname';

export const getPackage = async (): Promise<Record<string, unknown>> => {
  let directory = currentDir;

  while (true) {
    try {
      const content = await readFile(join(directory, 'package.json'), 'utf8');
      const parsed: unknown = JSON.parse(content);

      if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new TypeError('package.json must contain a JSON object');
      }

      // The CommonJS output has its own package.json with only a type field.
      if ('name' in parsed) return parsed as Record<string, unknown>;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }

    const parent = dirname(directory);
    if (parent === directory) throw new Error('Porterman package.json was not found');
    directory = parent;
  }
};
