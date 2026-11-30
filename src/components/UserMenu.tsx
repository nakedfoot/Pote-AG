"use client";

import { useEffect, useRef, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

type U = { nom: string; email: string; role: string; avatar: string | null };

function initiales(nom: string, email: string) {
  const mots = (nom || email).trim().split(/[\s@._-]+/).filter(Boolean);
  const s = mots.length > 1 ? mots[0][0] + mots[1][0] : (mots[0] ?? "?").slice(0, 2);
  return s.toUpperCase();
}

function Pastille({ user, className }: { user: U; className: string }) {
  return user.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.avatar} alt="" className={`${className} object-cover`} />
  ) : (
    <span aria-hidden className={`${className} flex items-center justify-center bg-green-700 font-semibold text-white`}>{initiales(user.nom, user.email)}</span>
  );
}

/** Menu du compte (en haut à droite) : pastille avatar/initiales, thème, photo de profil, déconnexion. */
export default function UserMenu({ user, logoutAction, avatarAction }: { user: U; logoutAction: () => Promise<void>; avatarAction: (f: FormData) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const clic = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", clic);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("mousedown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={`Menu du compte de ${user.nom}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="block rounded-full ring-offset-2 ring-offset-background hover:ring-2 hover:ring-green-600/40 focus-visible:ring-2 focus-visible:ring-green-600"
      >
        <Pastille user={user} className="h-9 w-9 rounded-full text-sm" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-72 space-y-3 rounded-xl border border-border bg-card p-3 shadow-lg">
          <div className="flex items-center gap-3">
            <Pastille user={user} className="h-12 w-12 shrink-0 rounded-full text-lg" />
            <div className="min-w-0">
              <div className="truncate font-medium">{user.nom}</div>
              <div className="truncate text-xs text-muted">{user.email}</div>
              <div className="text-xs text-muted">{user.role === "admin" ? "Administrateur" : "Utilisateur"}</div>
            </div>
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">Thème</div>
            <ThemeToggle />
          </div>
          <form action={avatarAction} className="flex items-center gap-2 text-xs">
            <label className="cursor-pointer underline">
              {user.avatar ? "Changer la photo" : "Ajouter une photo"}
              <input
                type="file"
                name="avatar"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) e.currentTarget.form?.requestSubmit();
                }}
              />
            </label>
            {user.avatar && (
              <button name="remove" value="1" className="text-red-600 underline dark:text-red-400">Retirer</button>
            )}
          </form>
          <form action={logoutAction} className="border-t border-border pt-2">
            <button role="menuitem" className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-black/5 dark:hover:bg-white/5">↩ Déconnexion</button>
          </form>
        </div>
      )}
    </div>
  );
}
