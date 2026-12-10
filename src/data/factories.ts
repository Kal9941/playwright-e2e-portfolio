import { faker } from '@faker-js/faker';

export interface CheckoutCustomer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

/** Synthetic checkout customer: a fresh identity per test, so runs never collide. */
export function buildCheckoutCustomer(overrides: Partial<CheckoutCustomer> = {}): CheckoutCustomer {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    postalCode: faker.location.zipCode('#####'),
    ...overrides,
  };
}

export interface UserPayload {
  name: string;
  username: string;
  email: string;
  phone: string;
  website: string;
}

/** Synthetic payload for user mutation endpoints (`POST` / `PUT` / `PATCH`). */
export function buildUserPayload(overrides: Partial<UserPayload> = {}): UserPayload {
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  return {
    name: `${firstName} ${lastName}`,
    username: faker.internet.username({ firstName, lastName }),
    email: faker.internet.email({ firstName, lastName }).toLowerCase(),
    phone: faker.phone.number(),
    website: faker.internet.domainName(),
    ...overrides,
  };
}
