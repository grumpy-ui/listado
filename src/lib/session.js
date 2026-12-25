// True only for a real sign-out: a signed-in user followed by no user.
// `previous` is undefined before the first auth event of the page session,
// so the first "no user" event on load is not treated as a sign-out.
export function detectSignOut(previous, next) {
  return next === null && previous !== undefined && previous !== null;
}

// Shareable address of a list, built from its ID rather than the address bar.
export function buildListUrl(origin, id) {
  return `${origin}/list/${encodeURIComponent(id)}`;
}
