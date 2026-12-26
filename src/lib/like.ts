/** Turn user text into a "contains" pattern, escaping LIKE wildcards so "50%" means 50%, not "50 then anything". */
export function containsPattern(q: string) {
  return `%${q.trim().replace(/[\\%_]/g, "\\$&")}%`;
}
