import { expect, test } from '@playwright/test';
import { MockUsersBackend } from '../../src/api/mocks/MockUsersBackend';
import { EmptyObjectSchema, MutatedUserSchema, UserListSchema, UserSchema } from '../../src/api/schemas';
import { buildUserPayload } from '../../src/data/factories';
import { assertContract } from '../../src/support/contract';

/**
 * Pins the mock backend to the behavior measured on the real JSONPlaceholder
 * (`.agents/PROJECT_CONTEXT.md` §8, 2026-12-10). If the real API changes, the API specs
 * in real mode catch it; these tests make sure the mock never drifts on its own.
 */
test.describe('Mock users backend', () => {
  const backend = new MockUsersBackend();

  test('Should keep the recorded fixture valid against the strict list contract', async () => {
    const response = await backend.get('/users');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/json; charset=utf-8');
    const users = assertContract(UserListSchema, await response.json(), 'mock GET /users');
    expect(new Set(users.map(({ id }) => id)).size, 'user ids must be unique').toBe(users.length);
  });

  test('Should answer a known id and 404 {} for unknown or non-numeric ids (GET)', async () => {
    const known = await backend.get('/users/1');
    expect(known.status()).toBe(200);
    expect(assertContract(UserSchema, await known.json(), 'mock GET /users/1').id).toBe(1);

    for (const url of ['/users/999999', '/users/abc']) {
      const missing = await backend.get(url);
      expect(missing.status(), url).toBe(404);
      expect(await missing.json(), url).toEqual({});
    }
  });

  test('Should echo the payload with the next id and overwrite a payload id (POST)', async () => {
    const payload = buildUserPayload();
    const nextId = ((await (await backend.get('/users')).json()) as unknown[]).length + 1;

    const created = await backend.post('/users', { data: { ...payload, id: 5 } });

    expect(created.status()).toBe(201);
    expect(assertContract(MutatedUserSchema, await created.json(), 'mock POST /users')).toEqual({ ...payload, id: nextId });
    expect(await (await backend.post('/users', { data: {} })).json()).toEqual({ id: nextId });
  });

  test('Should replace a known user and answer 404 {} for an unknown id (PUT)', async () => {
    const payload = buildUserPayload();

    const replaced = await backend.put('/users/1', { data: payload });
    const missing = await backend.put('/users/999999', { data: payload });

    expect(replaced.status()).toBe(200);
    expect(await replaced.json()).toEqual({ ...payload, id: 1 });
    expect(missing.status()).toBe(404);
    expect(await missing.json()).toEqual({});
  });

  test('Should merge the patch and echo only the patch for an unknown id (PATCH)', async () => {
    const original = assertContract(UserSchema, await (await backend.get('/users/1')).json(), 'mock GET /users/1');

    const patched = await backend.patch('/users/1', { data: { username: 'patched' } });
    const unknown = await backend.patch('/users/999999', { data: { username: 'patched' } });

    expect(patched.status()).toBe(200);
    expect(await patched.json()).toEqual({ ...original, username: 'patched' });
    expect(unknown.status()).toBe(200);
    expect(await unknown.json()).toEqual({ username: 'patched' });
  });

  test('Should answer 200 {} for any id, known or not (DELETE)', async () => {
    for (const url of ['/users/1', '/users/999999']) {
      const response = await backend.delete(url);
      expect(response.status(), url).toBe(200);
      assertContract(EmptyObjectSchema, await response.json(), `mock DELETE ${url}`);
    }
  });

  test('Should not persist anything between requests', async () => {
    await backend.patch('/users/1', { data: { username: 'patched' } });
    await backend.delete('/users/2');

    const users = assertContract(UserListSchema, await (await backend.get('/users')).json(), 'mock GET /users');
    expect(users.find(({ id }) => id === 1)?.username).not.toBe('patched');
    expect(users.some(({ id }) => id === 2)).toBe(true);
  });

  test('Should return a fresh copy on every read', async () => {
    const first = (await (await backend.get('/users/1')).json()) as { name: string };
    first.name = 'mutated by a test';

    const second = (await (await backend.get('/users/1')).json()) as { name: string };
    expect(second.name).not.toBe('mutated by a test');
  });

  test('Should fail loudly on a request it does not mock', async () => {
    await expect(backend.get('/posts')).rejects.toThrow('[USE_MOCKS] No mock for GET /posts');
    await expect(backend.delete('/users')).rejects.toThrow('[USE_MOCKS] No mock for DELETE /users');
  });
});
