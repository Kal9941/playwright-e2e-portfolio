import type { UserPayload } from '../data/factories';
import { step } from '../support/step';
import type { HttpClient, HttpResponse } from './http';

/**
 * Service Object for the `/users` resource.
 * It only knows how to call the endpoints: status and contract assertions
 * stay in the spec, so a test always shows what it verifies.
 * The transport is injected (real `request` or the mock backend), so the
 * same calls run in both modes.
 */
export class UsersApi {
  private readonly resource = '/users';

  constructor(private readonly http: HttpClient) {}

  @step('GET /users')
  async list(): Promise<HttpResponse> {
    return this.http.get(this.resource);
  }

  @step((id: number) => `GET /users/${id}`)
  async getById(id: number): Promise<HttpResponse> {
    return this.http.get(`${this.resource}/${id}`);
  }

  @step('POST /users')
  async create(payload: UserPayload): Promise<HttpResponse> {
    return this.http.post(this.resource, { data: payload });
  }

  @step((id: number) => `PUT /users/${id}`)
  async replace(id: number, payload: UserPayload): Promise<HttpResponse> {
    return this.http.put(`${this.resource}/${id}`, { data: payload });
  }

  @step((id: number) => `PATCH /users/${id}`)
  async patch(id: number, partial: Partial<UserPayload>): Promise<HttpResponse> {
    return this.http.patch(`${this.resource}/${id}`, { data: partial });
  }

  @step((id: number) => `DELETE /users/${id}`)
  async remove(id: number): Promise<HttpResponse> {
    return this.http.delete(`${this.resource}/${id}`);
  }
}
