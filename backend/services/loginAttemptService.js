import { ServiceError } from "./serviceError.js";

const MAX_LOGIN_ATTEMPTS = 3;
const LOGIN_LOCKOUT_MS = 2 * 60 * 1000; // 2 minutes

// Fallback tracker for non-existent emails or unpersisted scopes
const fallbackAttempts = new Map();

const getKey = (scope, email) =>
  `${scope}:${String(email || "").trim().toLowerCase()}`;

const formatRemainingTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins > 0 && secs > 0) return `${mins}m ${secs}s`;
  if (mins > 0) return `${mins} minute${mins === 1 ? "" : "s"}`;
  return `${secs} second${secs === 1 ? "" : "s"}`;
};

const getActiveLockUntil = (user, scope, email) => {
  const now = Date.now();
  if (user?.loginLockUntil) {
    const userLockMs = new Date(user.loginLockUntil).getTime();
    if (userLockMs > now) return userLockMs;
  }

  const mem = fallbackAttempts.get(getKey(scope, email));
  if (mem?.lockUntil && mem.lockUntil > now) {
    return mem.lockUntil;
  }

  return 0;
};

/**
 * Throws HTTP 429 if the account/email is currently inside the 2-minute authentication lockout window.
 */
const assertNotLocked = async (user, email, scope = "user") => {
  const lockUntilMs = getActiveLockUntil(user, scope, email);
  if (!lockUntilMs) return;

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((lockUntilMs - Date.now()) / 1000)
  );

  throw new ServiceError(
    429,
    `Too many failed login attempts. Authentication is locked for ${formatRemainingTime(
      retryAfterSeconds
    )}.`,
    {
      locked: true,
      retryAfterSeconds,
      lockUntil: new Date(lockUntilMs).toISOString(),
      remainingAttempts: 0,
    }
  );
};

/**
 * Increments failed login count and triggers a 2-minute lockout once 3 failures are reached.
 */
const recordFailedAttempt = async (user, email, baseMessage, scope = "user") => {
  const now = Date.now();
  const key = getKey(scope, email);

  if (user) {
    const previousLockExpired =
      user.loginLockUntil && new Date(user.loginLockUntil).getTime() <= now;
    const nextAttempts =
      (previousLockExpired ? 0 : Number(user.failedLoginAttempts || 0)) + 1;

    user.failedLoginAttempts = nextAttempts;

    if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
      const lockUntil = new Date(now + LOGIN_LOCKOUT_MS);
      user.loginLockUntil = lockUntil;
      await user.save();

      throw new ServiceError(
        429,
        "Too many failed login attempts. Authentication is locked for 2 minutes.",
        {
          locked: true,
          retryAfterSeconds: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
          lockUntil: lockUntil.toISOString(),
          remainingAttempts: 0,
        }
      );
    }

    user.loginLockUntil = null;
    await user.save();

    const remainingAttempts = MAX_LOGIN_ATTEMPTS - nextAttempts;
    throw new ServiceError(
      401,
      `${baseMessage}. ${remainingAttempts} attempt${
        remainingAttempts === 1 ? "" : "s"
      } remaining before 2-minute lockout.`,
      {
        locked: false,
        remainingAttempts,
      }
    );
  }

  const prev = fallbackAttempts.get(key);
  const prevExpired = prev?.lockUntil && prev.lockUntil <= now;
  const nextAttempts = (prevExpired ? 0 : prev?.attempts || 0) + 1;

  if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
    const lockUntilMs = now + LOGIN_LOCKOUT_MS;
    fallbackAttempts.set(key, { attempts: nextAttempts, lockUntil: lockUntilMs });

    throw new ServiceError(
      429,
      "Too many failed login attempts. Authentication is locked for 2 minutes.",
      {
        locked: true,
        retryAfterSeconds: Math.ceil(LOGIN_LOCKOUT_MS / 1000),
        lockUntil: new Date(lockUntilMs).toISOString(),
        remainingAttempts: 0,
      }
    );
  }

  fallbackAttempts.set(key, { attempts: nextAttempts, lockUntil: null });
  const remainingAttempts = MAX_LOGIN_ATTEMPTS - nextAttempts;

  throw new ServiceError(
    401,
    `${baseMessage}. ${remainingAttempts} attempt${
      remainingAttempts === 1 ? "" : "s"
    } remaining before 2-minute lockout.`,
    {
      locked: false,
      remainingAttempts,
    }
  );
};

/**
 * Resets failed login tracking state upon successful authentication.
 */
const clearFailedAttempts = async (user, email, scope = "user") => {
  fallbackAttempts.delete(getKey(scope, email));

  if (user && (user.failedLoginAttempts > 0 || user.loginLockUntil)) {
    user.failedLoginAttempts = 0;
    user.loginLockUntil = null;
    await user.save();
  }
};

export {
  MAX_LOGIN_ATTEMPTS,
  LOGIN_LOCKOUT_MS,
  assertNotLocked,
  recordFailedAttempt,
  clearFailedAttempts,
};
export default {
  MAX_LOGIN_ATTEMPTS,
  LOGIN_LOCKOUT_MS,
  assertNotLocked,
  recordFailedAttempt,
  clearFailedAttempts,
};
