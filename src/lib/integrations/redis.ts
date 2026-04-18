/**
 * Redis (future) — sessions, rate limits, ephemeral agent scratchpad.
 *
 * Use a server-only client (e.g. `ioredis` or `@upstash/redis`) behind API
 * routes. Do not expose `REDIS_URL` to the browser.
 */
export type RedisEnv = {
  url: string | undefined;
};

export function readRedisEnv(): RedisEnv {
  return { url: process.env.REDIS_URL };
}
