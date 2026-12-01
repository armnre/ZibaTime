"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** On phones the site behaves like an app: the footer only appears on the home page. */
export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  return <div className={pathname === "/" ? "pwa-hide" : "hidden lg:block"}>{children}</div>;
}
