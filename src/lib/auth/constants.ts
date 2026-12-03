/** Shared by server code and proxy.ts. Contains no secrets. */
export const SESSION_COOKIE = "admin_session";

/** Firebase allows 5 minutes to 2 weeks. Five days keeps one admin signed in across a work week. */
export const SESSION_MAX_AGE_SECONDS = 5 * 24 * 60 * 60;
