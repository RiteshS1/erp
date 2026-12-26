import { logout } from "@/app/login/actions";
import { buttonClass } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/rbac";
import { getCurrentUser } from "@/server/session";

export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right leading-tight sm:block">
        <div className="font-medium" data-testid="current-user">
          {user.name}
        </div>
        <div className="text-muted text-xs">{ROLE_LABEL[user.role]}</div>
      </div>
      <form action={logout}>
        <button type="submit" className={buttonClass("secondary", "sm")}>
          Sign out
        </button>
      </form>
    </div>
  );
}
