/**
 * `audit:routes` logic (P2-03): which `UsersApi` methods some API spec or BDD step calls. Static source
 * reading, no I/O (unit-tested); self-contained so Node scripts import it directly.
 */

export interface RouteAudit {
  method: string;
  /** The route of the method's `@step` label (`GET /users`, `DELETE /users/${id}`). */
  route: string;
  /** Files that call `usersApi.<method>(`, sorted; empty = untested route. */
  files: string[];
}

// A public endpoint method is the `async name(` right after its `@step('label')` or `@step((..) => \`label\`)`.
const STEP_METHOD = /@step\((?:'([^']+)'|\([^)]*\)\s*=>\s*`([^`]+)`)\)\s*\n\s*async\s+(\w+)\(/g;

export function auditApiRoutes(apiSource: string, callers: { path: string; text: string }[]): RouteAudit[] {
  return [...apiSource.matchAll(STEP_METHOD)].map((match) => {
    const method = match[3]!;
    const call = `usersApi.${method}(`;
    return {
      method,
      route: (match[1] ?? match[2])!,
      files: callers
        .filter((caller) => caller.text.includes(call))
        .map((caller) => caller.path)
        .sort(),
    };
  });
}
