"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.refresh();
  }

  if (loading) {
    return (
      <span className="text-sm text-neutral-400 px-3 py-1.5">...</span>
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="text-neutral-300 truncate max-w-[180px]">
          {user.email}
        </span>
        <button
          onClick={handleSignOut}
          className="rounded-md border border-neutral-700 px-3 py-1.5 text-neutral-200 hover:bg-neutral-800 transition"
        >
          Logg ut
        </button>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-black hover:bg-neutral-200 transition"
    >
      Logg inn
    </Link>
  );
}
