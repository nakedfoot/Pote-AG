import Sidebar from "@/components/Sidebar";
import UserMenu from "@/components/UserMenu";
import { requireUser } from "@/lib/auth";
import { logout, setAvatar } from "../actions/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="min-h-screen md:flex">
      <Sidebar topRight={<UserMenu user={user} logoutAction={logout} avatarAction={setAvatar} />} />
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 hidden items-center justify-end border-b border-border bg-card px-6 py-2 md:flex">
          <UserMenu user={user} logoutAction={logout} avatarAction={setAvatar} />
        </div>
        <main className="p-3 sm:p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
