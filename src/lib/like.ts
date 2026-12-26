/** Build a "contains" pattern from user input, escaping LIKE wildcards. */
export function containsPattern(q: string) {
  return `%${q.trim().replace(/[\\%_]/g, "\\$&")}%`;
}
