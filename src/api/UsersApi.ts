import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { UserPayload } from '../data/factories';

/**
 * Service Object for the `/users` resource.
 * It only knows how to call the endpoints: status and contract assertions
 * stay in the spec, so a test always shows what it verifies.
 */
export class UsersApi {
  private readonly resource = '/users';

  constructor(private readonly request: APIRequestContext) {}

  list(): Promise<APIResponse> {
    return this.request.get(this.resource);
  }

  getById(id: number): Promise<APIResponse> {
    return this.request.get(`${this.resource}/${id}`);
  }

  create(payload: UserPayload): Promise<APIResponse> {
    return this.request.post(this.resource, { data: payload });
  }

  replace(id: number, payload: UserPayload): Promise<APIResponse> {
    return this.request.put(`${this.resource}/${id}`, { data: payload });
  }

  patch(id: number, partial: Partial<UserPayload>): Promise<APIResponse> {
    return this.request.patch(`${this.resource}/${id}`, { data: partial });
  }

  remove(id: number): Promise<APIResponse> {
    return this.request.delete(`${this.resource}/${id}`);
  }
}
