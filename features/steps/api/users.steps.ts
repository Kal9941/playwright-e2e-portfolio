import { EmptyObjectSchema, MutatedUserSchema, UserListSchema } from '../../../src/api/schemas';
import { buildUserPayload } from '../../../src/data/factories';
import { assertContract } from '../../../src/support/contract';
import { Then, When, expect, lastResponse, type ApiScenario } from './fixtures';

/** Returns a value a previous When step stored, failing clearly if it did not. */
function required<K extends keyof ApiScenario>(scenario: ApiScenario, key: K): NonNullable<ApiScenario[K]> {
  const value = scenario[key];
  if (value === undefined) throw new Error(`No "${key}" recorded: the matching When step must run first`);
  return value as NonNullable<ApiScenario[K]>;
}

When('the client sends a GET request to fetch all users', async ({ usersApi, scenario }) => {
  scenario.response = await usersApi.list();
});

When('the client sends a POST request to create a user with dynamic data', async ({ usersApi, scenario }) => {
  scenario.payload = buildUserPayload();
  scenario.response = await usersApi.create(scenario.payload);
});

When(
  'the client sends a PUT request to update user {int} with new dynamic data',
  async ({ usersApi, scenario }, id: number) => {
    scenario.userId = id;
    scenario.payload = buildUserPayload();
    scenario.response = await usersApi.replace(id, scenario.payload);
  },
);

When('the client sends a DELETE request to remove user {int}', async ({ usersApi, scenario }, id: number) => {
  scenario.response = await usersApi.remove(id);
});

Then('the response status code should be {int}', async ({ scenario }, status: number) => {
  expect(lastResponse(scenario).status(), 'HTTP status').toBe(status);
});

Then('the response should contain a non-empty list of valid user objects', async ({ scenario }) => {
  const users = assertContract(UserListSchema, await lastResponse(scenario).json(), 'GET /users');

  expect(users.length, 'user list must not be empty').toBeGreaterThan(0);
});

Then('the response body should match the created user data', async ({ scenario }) => {
  const created = assertContract(MutatedUserSchema, await lastResponse(scenario).json(), 'POST /users');

  expect(created).toEqual({ ...required(scenario, 'payload'), id: expect.any(Number) });
});

Then('the response body should reflect the updated username', async ({ scenario }) => {
  const updated = assertContract(MutatedUserSchema, await lastResponse(scenario).json(), 'PUT /users/:id');
  const payload = required(scenario, 'payload');

  expect(updated.username).toBe(payload.username);
  // The whole echo, not only the username: PUT replaces the resource ([R-AFP]).
  expect(updated).toEqual({ ...payload, id: required(scenario, 'userId') });
});

Then('the response body should be empty', async ({ scenario }) => {
  expect(await lastResponse(scenario).json()).toMatchSchema(EmptyObjectSchema, 'DELETE /users/:id');
});
