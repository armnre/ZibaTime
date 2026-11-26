"use client";

import { useEffect } from "react";

import { useSession } from "@/features/auth/session-store";

/** Hydrates the client session store once per page load. */
export function SessionProvider() {
  const load = useSession((state) => state.load);
  const loaded = useSession((state) => state.loaded);

  useEffect(() => {
    if (!loaded) void load();
  }, [load, loaded]);

  return null;
}
