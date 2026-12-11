import { EmptyObjectSchema, MutatedUserSchema, UserListSchema, UserSchema } from '../../src/api/schemas';
import { buildUserPayload } from '../../src/data/factories';
import { expect, test } from '../../src/fixtures/api';
import { assertContract } from '../../src/support/contract';

/**
 * JSONPlaceholder is a fake API: mutations answer as if they succeeded but are not
 * persisted. These tests validate status codes, contracts and echoed data, never
 * state across requests (see .agents/PROJECT_CONTEXT.md §8).
 */
test.describe('REST API · /users', { tag: '@contract' }, () => {
  test('Should list users with a valid contract (GET)', { tag: '@smoke' }, async ({ usersApi }) => {
    const response = await usersApi.list();

    expect(response.status(), 'HTTP status').toBe(200);
    expect(response.headers()['content-type']).toContain('application/json');
    const users = assertContract(UserListSchema, await response.json(), 'GET /users');
    expect(new Set(users.map(({ id }) => id)).size, 'user ids must be unique').toBe(users.length);
  });

  test('Should fetch a single user by id (GET)', async ({ usersApi }) => {
    const response = await usersApi.getById(1);

    expect(response.status(), 'HTTP status').toBe(200);
    const user = assertContract(UserSchema, await response.json(), 'GET /users/:id');
    expect(user.id).toBe(1);
  });

  test('Should return 404 for a user that does not exist (GET)', async ({ usersApi }) => {
    const response = await usersApi.getById(999_999);

    expect(response.status(), 'HTTP status').toBe(404);
    expect(await response.json()).toMatchSchema(EmptyObjectSchema, 'GET /users/:id (not found)');
  });

  test('Should create a user and echo the payload (POST)', async ({ usersApi }) => {
    const payload = buildUserPayload();

    const response = await usersApi.create(payload);

    expect(response.status(), 'HTTP status').toBe(201);
    const created = assertContract(MutatedUserSchema, await response.json(), 'POST /users');
    expect(created).toEqual({ ...payload, id: expect.any(Number) });
  });

  test('Should replace a user (PUT)', async ({ usersApi }) => {
    const payload = buildUserPayload();

    const response = await usersApi.replace(1, payload);

    expect(response.status(), 'HTTP status').toBe(200);
    const updated = assertContract(MutatedUserSchema, await response.json(), 'PUT /users/:id');
    expect(updated).toEqual({ ...payload, id: 1 });
  });

  test('Should partially update a user and keep the other fields (PATCH)', async ({ usersApi }) => {
    const { username } = buildUserPayload();

    const response = await usersApi.patch(1, { username });

    expect(response.status(), 'HTTP status').toBe(200);
    const patched = assertContract(UserSchema, await response.json(), 'PATCH /users/:id');
    expect(patched.username).toBe(username);
    expect(patched.id).toBe(1);
  });

  test('Should delete a user (DELETE)', async ({ usersApi }) => {
    const response = await usersApi.remove(1);

    expect(response.status(), 'HTTP status').toBe(200);
    expect(await response.json()).toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id');
  });
});
