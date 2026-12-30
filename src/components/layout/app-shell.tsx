"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenCheck,
  CalendarCheck2,
  Camera,
  Compass,
  Home,
  LineChart,
  LogOut,
  NotebookPen,
  Settings,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/domain/rbac/permissions";
import { STUDY_PERIOD_LABELS, type StudyPeriod } from "@/domain/validation/settings";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  mobilePrimary?: boolean;
  roles?: readonly UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Ana Ekran",
    shortLabel: "Özet",
    icon: Home,
    mobilePrimary: true,
  },
  {
    href: "/plan",
    label: "Haftalık Plan",
    shortLabel: "Plan",
    icon: CalendarCheck2,
    mobilePrimary: true,
  },
  {
    href: "/sorular",
    label: "Soru Kutusu & Yanlışlar",
    shortLabel: "Sorular",
    icon: Camera,
    mobilePrimary: true,
  },
  {
    href: "/konular",
    label: "Konu Haritası",
    shortLabel: "Konular",
    icon: BookOpenCheck,
    mobilePrimary: true,
  },
  {
    href: "/denemeler",
    label: "Denemeler & Radar",
    shortLabel: "Deneme",
    icon: LineChart,
    mobilePrimary: true,
  },
  {
    href: "/dersler",
    label: "Birlikte Çalışma Masası",
    shortLabel: "Dersler",
    icon: NotebookPen,
  },
  {
    href: "/ayarlar",
    label: "Aile & Dönem Ayarları",
    shortLabel: "Ayarlar",
    icon: Settings,
    roles: ["coach"],
  },
];

const ROLE_BADGE_MAP: Record<
  UserRole,
  { label: string; variant: "teal" | "indigo" | "amber" }
> = {
  coach: { label: "Öğretmen & Koç", variant: "teal" },
  student: { label: "Öğrenci", variant: "indigo" },
  viewer: { label: "İzleyici", variant: "amber" },
};

export function AppShell({
  actor,
  activePeriod,
  studentDisplayName,
  countdownDays,
  children,
}: {
  actor: { id: string; username: string; name: string; role: UserRole };
  activePeriod: StudyPeriod;
  studentDisplayName: string;
  countdownDays: number | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(actor.role),
  );
  const mobileItems = visibleItems.filter((item) => item.mobilePrimary);
  const roleBadge = ROLE_BADGE_MAP[actor.role];
  const periodMeta = STUDY_PERIOD_LABELS[activePeriod];

  async function handleSignOut() {
    await authClient.signOut();
    router.replace("/login");
    router.refresh();
  }

  function isActive(href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col md:border-r md:border-stone-200/90 md:bg-white">
        <div className="flex items-center gap-3 border-b border-stone-100 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-amber-200 shadow-xs">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-stone-900">
              Pusula
            </p>
            <p className="truncate text-xs font-medium text-teal-700">
              {periodMeta.short} · {studentDisplayName}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-teal-50 text-teal-900"
                    : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900",
                )}
              >
                <Icon
                  className={cn(
                    "h-4.5 w-4.5 shrink-0",
                    active ? "text-teal-700" : "text-stone-400",
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-stone-100 p-4">
          {countdownDays !== null && countdownDays >= 0 ? (
            <div className="mb-3 rounded-xl bg-stone-50 px-3 py-2 text-xs text-stone-600">
              Hedef LGS&apos;ye{" "}
              <span className="font-bold text-stone-900">{countdownDays} gün</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-stone-900">
                {actor.name}
              </p>
              <Badge variant={roleBadge.variant} className="mt-0.5">
                {roleBadge.label}
              </Badge>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Çıkış Yap"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-dvh flex-1 flex-col md:pl-64">
        {/* Mobile/Tablet Top Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200/80 bg-white/95 px-4 py-3 backdrop-blur-xs md:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-amber-200">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm leading-tight font-extrabold text-stone-900">
                Pusula
              </p>
              <p className="text-[11px] font-medium text-teal-700">
                {periodMeta.short}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href="/dersler"
              className={cn(
                "flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold transition-colors",
                isActive("/dersler")
                  ? "bg-teal-50 text-teal-800"
                  : "text-stone-600 hover:bg-stone-100",
              )}
            >
              <NotebookPen className="h-4 w-4" />
              <span>Dersler</span>
            </Link>
            {actor.role === "coach" ? (
              <Link
                href="/ayarlar"
                aria-label="Ayarlar"
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
                  isActive("/ayarlar")
                    ? "bg-teal-50 text-teal-800"
                    : "text-stone-600 hover:bg-stone-100",
                )}
              >
                <Settings className="h-4 w-4" />
              </Link>
            ) : null}
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Çıkış Yap"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-24 md:px-8 md:py-8">
          {children}
        </main>

        {/* Mobile/Tablet Bottom Tab Bar */}
        <nav
          aria-label="Alt Menü"
          className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t border-stone-200/90 bg-white/95 px-2 pt-1.5 backdrop-blur-xs md:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
            {mobileItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-colors",
                    active
                      ? "text-teal-800"
                      : "text-stone-500 hover:text-stone-800",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                      active ? "bg-teal-100/80 text-teal-800" : "",
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span>{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
