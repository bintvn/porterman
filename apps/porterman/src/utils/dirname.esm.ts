import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const currentDir = dirname(fileURLToPath(import.meta.url));
