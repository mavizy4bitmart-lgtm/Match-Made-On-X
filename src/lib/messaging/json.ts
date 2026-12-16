/**
 * An answer for the open page's background checks. Never kept by browsers or
 * proxies. 401 means the person has to log in or fix their answers first. 404
 * means there is nothing here for them, without saying why.
 */
export function privateJson(
  body: object | null,
  status: 200 | 401 | 404 = 200,
) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
