/**
 * On whose behalf a service runs. `companyId` scopes every lookup, so a record of another
 * company is indistinguishable from one that does not exist. `id` is null for the system,
 * e.g. orders imported from a marketplace. A signed-in user satisfies this type.
 */
export type Actor = { id: string | null; companyId: string };
/** An actor that is always a person. */
export type UserActor = Actor & { id: string };
