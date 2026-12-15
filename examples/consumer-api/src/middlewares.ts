import type { RequestHandler } from 'minahasa';
import { BadRequestError, NotFoundError } from './errors.ts';

export const consumerHeaders: RequestHandler = (request, response, next) => {
  response.setHeader('X-RateLimit-Remaining', '1000');
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY, PURGE',
  );
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Authorization, Content-Type, Accept, X-Request-Id',
  );
  response.setHeader(
    'Access-Control-Expose-Headers',
    'Location, X-Request-Id, X-RateLimit-Remaining',
  );
  if (request.method === 'OPTIONS') {
    response.status(204).end();
    return;
  }
  if (request.path.endsWith('/')) throw new NotFoundError('Route not found');
  next();
};

export const validatePathEncoding: RequestHandler = (request, _response, next) => {
  try {
    decodeURI(request.path);
  } catch {
    throw new BadRequestError('Invalid path encoding');
  }
  next();
};
