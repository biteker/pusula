"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Compass, Eye, GraduationCap, Lock, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const QUICK_PROFILES = [
  {
    username: "melis",
    label: "Melis",
    subtitle: "Öğrenci",
    icon: GraduationCap,
  },
  {
    username: "huseyin",
    label: "Hüseyin",
    subtitle: "Öğretmen & Koç",
    icon: ShieldCheck,
  },
  {
    username: "gulsah",
    label: "Gülşah",
    subtitle: "İzleyici",
    icon: Eye,
  },
] as const;

export function LoginForm({ studentDisplayName }: { studentDisplayName: string }) {
  const router = useRouter();
  const [username, setUsername] = React.useState<string>("melis");
  const [password, setPassword] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await authClient.signIn.username({
        username: username.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setError(
            result.error.message ||
              "Çok fazla hatalı giriş denemesi yapıldı. Lütfen biraz bekleyin.",
          );
        } else {
          setError("Kullanıcı adı veya şifre hatalı. Lütfen tekrar deneyin.");
        }
        setLoading(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Bağlantı sırasında bir sorun oluştu. Lütfen tekrar deneyin.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-7 flex flex-col items-center text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-amber-200 shadow-md">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Pusula
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          7. sınıftan LGS&apos;ye aile çalışma ve Matematik yol arkadaşı
        </p>
      </div>

      <div className="rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm">
        <p className="mb-3 text-xs font-semibold tracking-wide text-stone-500 uppercase">
          Kim Giriş Yapıyor?
        </p>

        <div className="mb-5 grid grid-cols-3 gap-2.5">
          {QUICK_PROFILES.map((profile) => {
            const Icon = profile.icon;
            const active = username === profile.username;
            const displayLabel =
              profile.username === "melis" ? studentDisplayName : profile.label;
            return (
              <button
                key={profile.username}
                type="button"
                onClick={() => {
                  setUsername(profile.username);
                  setError(null);
                }}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-2xl border p-3 text-center transition-all cursor-pointer",
                  active
                    ? "border-teal-600 bg-teal-50/80 text-teal-900 ring-2 ring-teal-600/20"
                    : "border-stone-200 bg-stone-50/60 text-stone-700 hover:bg-stone-100",
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5",
                    active ? "text-teal-700" : "text-stone-500",
                  )}
                />
                <span className="text-sm font-bold">{displayLabel}</span>
                <span className="text-[11px] text-stone-500">{profile.subtitle}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Kullanıcı Adı
            </label>
            <input
              id="username"
              name="username"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-11 w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 text-sm font-medium text-stone-900 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Şifre
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-stone-400" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Şifrenizi girin"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white pr-3.5 pl-10 text-sm text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>
          </div>

          {error ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
              {error}
            </div>
          ) : null}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? "Giriş yapılıyor..." : "Pusula'ya Giriş Yap"}
          </Button>
        </form>
      </div>

      <p className="mt-5 text-center text-xs text-stone-500">
        Özel aile oturumu · Bu cihazda 90 gün açık kalır
      </p>
    </div>
  );
}
