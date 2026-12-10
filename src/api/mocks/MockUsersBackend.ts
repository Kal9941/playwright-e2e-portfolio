import type { HttpClient, HttpRequestOptions, HttpResponse } from '../http';
import type { User } from '../schemas';
import recordedUsers from './users.json';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type JsonObject = Record<string, unknown>;

const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

/** In-memory response with the same surface the specs use on Playwright's `APIResponse`. */
class MockResponse implements HttpResponse {
  constructor(
    private readonly code: number,
    private readonly body: unknown,
    private readonly requestUrl: string,
  ) {}

  status(): number {
    return this.code;
  }

  ok(): boolean {
    return this.code >= 200 && this.code < 300;
  }

  url(): string {
    return this.requestUrl;
  }

  headers(): Record<string, string> {
    return { 'content-type': JSON_CONTENT_TYPE };
  }

  async json(): Promise<unknown> {
    // A fresh copy per read, so a test mutating the result never leaks into another test.
    return structuredClone(this.body);
  }

  async text(): Promise<string> {
    return JSON.stringify(this.body);
  }
}

/**
 * Hermetic stand-in for JSONPlaceholder `/users` (`USE_MOCKS=true`).
 *
 * Every rule below reproduces a measured behavior of the real API
 * (`PROJECT_CONTEXT.md` §8, measured 2026-12-10), quirks included; the data comes from
 * `users.json`, recorded from the real API by `npm run mocks:record`.
 * Like the real API, nothing is persisted between requests.
 * A request it does not know fails loudly instead of answering something invented.
 */
export class MockUsersBackend implements HttpClient {
  constructor(private readonly users: readonly User[] = recordedUsers as User[]) {}

  get(url: string): Promise<HttpResponse> {
    return this.handle('GET', url);
  }

  post(url: string, options?: HttpRequestOptions): Promise<HttpResponse> {
    return this.handle('POST', url, options?.data);
  }

  put(url: string, options?: HttpRequestOptions): Promise<HttpResponse> {
    return this.handle('PUT', url, options?.data);
  }

  patch(url: string, options?: HttpRequestOptions): Promise<HttpResponse> {
    return this.handle('PATCH', url, options?.data);
  }

  delete(url: string): Promise<HttpResponse> {
    return this.handle('DELETE', url);
  }

  private async handle(method: Method, url: string, data?: unknown): Promise<HttpResponse> {
    const match = /^\/users(?:\/([^/?#]+))?$/.exec(url);
    if (!match) throw this.unsupported(method, url);

    const segment = match[1];
    const reply = (status: number, body: unknown) => new MockResponse(status, body, url);

    if (segment === undefined) {
      if (method === 'GET') return reply(200, this.users);
      // The real API always answers the next id; an `id` in the payload is overwritten.
      if (method === 'POST') return reply(201, { ...this.payload(data), id: this.users.length + 1 });
      throw this.unsupported(method, url);
    }

    // Unknown and non-numeric ids behave the same on the real API.
    const user = /^\d+$/.test(segment) ? this.users.find(({ id }) => id === Number(segment)) : undefined;

    switch (method) {
      case 'GET':
        return user ? reply(200, user) : reply(404, {});
      case 'PUT':
        return user ? reply(200, { ...this.payload(data), id: user.id }) : reply(404, {});
      case 'PATCH':
        // Quirk: an unknown id answers 200 with only the patch echoed back.
        return user ? reply(200, { ...user, ...this.payload(data) }) : reply(200, this.payload(data));
      case 'DELETE':
        // Quirk: an unknown id is "deleted" too.
        return reply(200, {});
      default:
        throw this.unsupported(method, url);
    }
  }

  private payload(data: unknown): JsonObject {
    return data !== null && typeof data === 'object' && !Array.isArray(data) ? { ...(data as JsonObject) } : {};
  }

  private unsupported(method: Method, url: string): Error {
    return new Error(
      `[USE_MOCKS] No mock for ${method} ${url}. Measure it on the real API first ([R-REAL]) and add the rule to MockUsersBackend.`,
    );
  }
}
