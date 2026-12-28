import Link from "next/link";
import Icon from "@/components/Icons";
import Sidebar from "@/components/Sidebar";
import UserMenu from "@/components/UserMenu";
import { requireUser } from "@/lib/auth";
import { logout, setAvatar } from "../actions/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const menu = <UserMenu user={user} logoutAction={logout} avatarAction={setAvatar} />;
  const nouveauPlant = (
    <Link href="/plants/new" aria-label="Nouveau plant" title="Nouveau plant" className="flex h-9 w-9 items-center justify-center rounded-full bg-green-700 text-white shadow-sm hover:bg-green-800">
      <Icon name="plus" className="h-5 w-5" />
    </Link>
  );
  return (
    <div className="min-h-screen md:flex">
      <Sidebar topRight={<>{nouveauPlant}{menu}</>} />
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 hidden items-center justify-end border-b border-border bg-card px-6 py-2 md:flex">
          <div className="flex items-center gap-3">
            {nouveauPlant}
            {menu}
          </div>
        </div>
        <main className="p-3 sm:p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
