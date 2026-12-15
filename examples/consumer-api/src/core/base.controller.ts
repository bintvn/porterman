import type {
  MinahasaResponse,
  OpenapiOperation,
  OpenapiReference,
  OpenapiResponse,
  RequestHandler,
} from 'minahasa';
import { UnauthorizedError } from '../errors.ts';
import type { BaseService } from './base.service.ts';
import type { Container } from './container.ts';
import { prepareValidation, resolveReference } from './validation.ts';

type Action<Input> = (input: Input, response: MinahasaResponse) => unknown;

export abstract class BaseController<Service extends BaseService = BaseService> {
  abstract readonly name: string;
  protected readonly service: Service;
  private readonly container: Container;

  constructor(service: Service, container: Container) {
    this.service = service;
    this.container = container;
  }

  protected handle<Input>(operation: OpenapiOperation, action: Action<Input>): RequestHandler {
    const validate = prepareValidation(operation);
    const isPublic = operation.security?.length === 0;
    const operationId = operation.operationId ?? '';
    const responses = (operation.responses ?? {}) as Record<
      string,
      OpenapiResponse | OpenapiReference
    >;
    const successStatus = Object.keys(responses).find((status) => /^2\d\d$/.test(status));
    const success = successStatus
      ? resolveReference<OpenapiResponse>(responses[successStatus])
      : undefined;
    return async (request, response) => {
      const token = /^Bearer\s+(.+)$/i.exec(request.headers.authorization ?? '')?.[1];
      const claims = token ? this.container.identity.service.inspect(token) : null;
      if (!isPublic && !claims) throw new UnauthorizedError('A valid bearer token is required');

      // Each action receives the input described by its operation after legacy wire validation.
      const validated = await validate(request);
      const result = await action({ ...validated, claims } as Input, response);
      if (response.headersSent) return;

      if (
        request.method !== 'GET' &&
        request.method !== 'QUERY' &&
        !operationId.startsWith('auth')
      ) {
        this.container.events.service.audit(
          claims,
          operationId,
          request.path.slice(3),
          request.socket.remoteAddress,
        );
      }
      if (success?.headers?.['Location'] && result && typeof result === 'object') {
        const body = result as { id?: string; user?: { id?: string } };
        const id = body.id ?? (operationId === 'registerUser' ? body.user?.id : undefined);
        const collection =
          operationId === 'createPaymentIntent'
            ? '/v1/payments'
            : operationId === 'registerUser'
              ? '/v1/users'
              : request.path;
        if (id) response.setHeader('Location', collection + '/' + encodeURIComponent(id));
      }
      response.status(Number(successStatus ?? 200)).json(result);
    };
  }
}
