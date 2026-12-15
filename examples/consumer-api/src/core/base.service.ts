import type { Container } from './container.ts';

export abstract class BaseService {
  abstract readonly name: string;
  protected readonly container: Container;

  constructor(container: Container) {
    this.container = container;
  }
}
