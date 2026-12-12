import { redirect } from "next/navigation";
import { getAuthDb } from "@/lib/db";
import { getDictionary } from "@/lib/i18n";
import { getVerifiedSession } from "@/lib/security";
import { AppShell } from "@/components/AppShell";
import {
  AdminDashboardView,
  type AdminQueueItem,
  type AuditItem,
} from "@/components/admin/AdminDashboardView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Review Queue" };

const ALLOWED_ROLES = new Set(["admin", "reviewer", "editor"]);

export default async function AdminPage() {
  const session = await getVerifiedSession();
  if (!session) {
    redirect("/login?returnTo=%2Fadmin");
  }

  const dict = getDictionary("en");

  if (!ALLOWED_ROLES.has(session.role)) {
    return (
      <AppShell locale="en" dict={dict}>
        <div className="mx-auto max-w-lg rounded-2xl border border-[var(--error-rust)] bg-[var(--error-bg)] p-6 text-center">
          <h1 className="font-serif text-2xl font-semibold text-[var(--error-rust)]">
            403 • Access Denied
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-primary)]">
            Admin, reviewer, or editor privileges are required to view this
            workspace.
          </p>
        </div>
      </AppShell>
    );
  }

  const authDb = getAuthDb();
  const [scholarships, events, logs] = await Promise.all([
    authDb.scholarship.findMany({ orderBy: { updatedAt: "desc" }, take: 30 }),
    authDb.eventListing.findMany({ orderBy: { updatedAt: "desc" }, take: 30 }),
    authDb.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  const queue: AdminQueueItem[] = [
    ...scholarships.map((s) => ({
      resourceType: "scholarship" as const,
      id: s.id,
      externalId: s.externalId,
      title: s.titleEn,
      status: s.status,
      isSample: s.isSample,
    })),
    ...events.map((e) => ({
      resourceType: "event" as const,
      id: e.id,
      externalId: e.externalId,
      title: e.titleEn,
      status: e.status,
      isSample: e.isSample,
    })),
  ];

  const auditLogs: AuditItem[] = logs.map((l) => ({
    id: l.id,
    actorRole: l.actorRole,
    action: l.action,
    resourceType: l.resourceType,
    resourceId: l.resourceId,
    createdAt: l.createdAt.toISOString(),
  }));

  return (
    <AppShell locale="en" dict={dict}>
      <AdminDashboardView
        role={session.role}
        queue={queue}
        auditLogs={auditLogs}
      />
    </AppShell>
  );
}
