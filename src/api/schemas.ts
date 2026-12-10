import { z } from 'zod';

/**
 * Runtime contracts for the JSONPlaceholder `/users` resource.
 * `.strict()` makes an unexpected extra field fail the contract: schema drift is
 * reported as a contract violation instead of passing silently.
 */
export const UserSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string().min(1),
    username: z.string().min(1),
    email: z.email(),
    address: z
      .object({
        street: z.string(),
        suite: z.string(),
        city: z.string(),
        zipcode: z.string(),
        geo: z.object({ lat: z.string(), lng: z.string() }).strict(),
      })
      .strict(),
    phone: z.string(),
    website: z.string(),
    company: z
      .object({
        name: z.string(),
        catchPhrase: z.string(),
        bs: z.string(),
      })
      .strict(),
  })
  .strict();

export const UserListSchema = z.array(UserSchema).min(1);

/** JSONPlaceholder echoes the request payload and adds the generated `id`. */
export const MutatedUserSchema = z
  .object({
    id: z.number().int().positive(),
    name: z.string(),
    username: z.string(),
    email: z.email(),
    phone: z.string(),
    website: z.string(),
  })
  .strict();

/** `DELETE` and unknown ids answer with an empty JSON object. */
export const EmptyObjectSchema = z.object({}).strict();

export type User = z.infer<typeof UserSchema>;
export type MutatedUser = z.infer<typeof MutatedUserSchema>;
