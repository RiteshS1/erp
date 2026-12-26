import { logout } from "@/app/login/actions";
import { ROLE_LABEL, ROLES } from "@/lib/rbac";
import { ROLE_STORIES } from "@/lib/role-stories";
import { getCurrentCompany, getCurrentUser } from "@/server/session";
import { AccountMenu } from "./account-menu";

export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  const company = await getCurrentCompany();
  return (
    <AccountMenu
      name={user.name}
      email={user.email}
      role={user.role}
      roles={
        company.isDemo
          ? ROLES.map((r) => ({ id: r, label: ROLE_LABEL[r], summary: ROLE_STORIES[r].summary }))
          : []
      }
      roleLabel={ROLE_LABEL[user.role]}
      logout={logout}
    />
  );
}
