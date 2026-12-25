import { logout } from "@/app/login/actions";
import { getCurrentUser } from "@/server/session";

export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      <div className="text-right leading-tight">
        <div className="text-sm font-medium" data-testid="current-user">
          {user.name}
        </div>
        <div className="text-muted text-xs capitalize">{user.role.replace("_", " ")}</div>
      </div>
      <form action={logout}>
        <button
          type="submit"
          className="text-muted hover:bg-sunken hover:text-ink rounded-md px-2 py-1 text-xs"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
