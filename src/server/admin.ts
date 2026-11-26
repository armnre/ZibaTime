import { ForbiddenError } from "@/server/business";
import { getCurrentUser } from "@/server/auth/session";

/**
 * Server-side admin guard. Used by every admin page AND its API routes,
 * so protection is never just UI-level hiding.
 */
export async function getAdminContext() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return { user };
}

export async function requireAdmin() {
  const context = await getAdminContext();
  if (!context) throw new ForbiddenError("این بخش فقط برای مدیر سیستم قابل دسترسی است");
  return context;
}

export { ForbiddenError };
