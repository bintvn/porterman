import type { MinahasaRequest, MinahasaResponse } from 'minahasa';
import { STATUS_CODES } from 'node:http';
import {
  BadRequestError,
  ForbiddenError,
  HTTPResponseError,
  InternalServerError,
} from '../errors.ts';
import type { Claims, Role } from './models.ts';

export type Query = Record<string, string | undefined>;

export function sendProblem(error: unknown, request: MinahasaRequest, response: MinahasaResponse) {
  if (response.headersSent) {
    response.destroy();
    return;
  }
  const problem = error instanceof HTTPResponseError ? error : new InternalServerError();
  const { status, message } = problem;
  if (status === 500) console.error(error);
  response.writeHead(status, { 'Content-Type': 'application/problem+json; charset=utf-8' });
  response.end(
    JSON.stringify({
      type: 'about:blank',
      title: STATUS_CODES[status] ?? 'Error',
      status,
      detail: message,
      instance: `urn:request:${request.id}`,
    }),
  );
}

export function requireRole(claims: Claims, ...roles: Role[]) {
  if (!roles.includes(claims.role)) throw new ForbiddenError('Insufficient permissions');
}

export function page<Item>(
  data: Item[],
  query: { page?: string | number; limit?: string | number },
) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 20);
  const total = data.length;
  const pages = Math.ceil(total / limit);
  return {
    data: data.slice((page - 1) * limit, page * limit),
    meta: {
      page,
      limit,
      total_items: total,
      total_pages: pages,
      has_next: page < pages,
      has_prev: page > 1,
    },
  };
}

export function sorted<Item extends object>(
  data: Item[],
  query: Query,
  fields: readonly (keyof Item & string)[],
) {
  const sort = query['sort'] ?? '-created_at';
  const field = fields.find((name) => name === sort.replace(/^-/, ''));
  if (!field) throw new BadRequestError('Unsupported sort field');
  const direction = sort.startsWith('-') ? -1 : 1;
  return data.sort(
    (a, b) =>
      direction *
      String(a[field] ?? '').localeCompare(String(b[field] ?? ''), undefined, { numeric: true }),
  );
}
