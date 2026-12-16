export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** The link's token, or "" if it is missing. An empty token fails like a used one. */
export async function readToken(searchParams: SearchParams): Promise<string> {
  const { token } = await searchParams;
  return typeof token === "string" ? token : "";
}
