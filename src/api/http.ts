/**
 * The slice of an HTTP response the Service Objects and specs rely on.
 * Playwright's `APIResponse` satisfies it, and so does the in-memory mock response,
 * which is what lets one spec run unchanged in real and mock mode.
 */
export interface HttpResponse {
  status(): number;
  ok(): boolean;
  url(): string;
  headers(): Record<string, string>;
  json(): Promise<unknown>;
  text(): Promise<string>;
}

export interface HttpRequestOptions {
  data?: unknown;
}

/**
 * Transport strategy of the Service Objects (`AGENTS.md` [R-MOCK]).
 * Real mode: Playwright's `request` fixture (`APIRequestContext` satisfies this interface).
 * Mock mode (`USE_MOCKS=true`): an in-memory backend built from recorded responses.
 */
export interface HttpClient {
  get(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
  post(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
  put(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
  patch(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
  delete(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;
}
