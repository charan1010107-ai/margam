"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Archive } from "lucide-react";

export interface AdminQueueItem {
  resourceType: "scholarship" | "event";
  id: string;
  externalId: string;
  title: string;
  status: string;
  isSample: boolean;
}

export interface AuditItem {
  id: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  createdAt: string;
}

interface AdminDashboardViewProps {
  role: string;
  queue: AdminQueueItem[];
  auditLogs: AuditItem[];
}

export function AdminDashboardView({
  role,
  queue: initialQueue,
  auditLogs,
}: AdminDashboardViewProps) {
  const router = useRouter();
  const [queue, setQueue] = useState(initialQueue);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAction = async (
    item: AdminQueueItem,
    action: "approve" | "reject" | "withdraw"
  ) => {
    setBusyId(item.id);
    try {
      const res = await fetch("/api/admin/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType: item.resourceType,
          resourceId: item.id,
          action,
        }),
      });
      if (res.ok) {
        const { status } = (await res.json()) as { status: string };
        setQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status } : q))
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="border-b border-[var(--border-rule)] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-forest)]">
          Editorial &amp; Review Console • Role: {role}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[var(--ink-primary)]">
          Admin Review Queue
        </h1>
      </header>

      <section aria-labelledby="queue-heading" className="space-y-4">
        <h2
          id="queue-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Opportunities Queue
        </h2>
        <div className="divide-y divide-[var(--border-rule)] rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-5">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div>
                <p className="text-xs font-semibold uppercase text-[var(--ink-muted)]">
                  {item.resourceType} • {item.externalId} •{" "}
                  <strong className="text-[var(--ink-primary)]">
                    {item.status}
                  </strong>
                  {item.isSample ? " • SAMPLE" : ""}
                </p>
                <p className="mt-0.5 font-medium text-[var(--ink-primary)]">
                  {item.title}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleAction(item, "approve")}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--accent-forest)] px-3 text-xs font-semibold text-[var(--accent-on-forest)]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleAction(item, "reject")}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--border-rule)] px-3 text-xs font-medium"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Draft</span>
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleAction(item, "withdraw")}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--error-rust)] px-3 text-xs font-medium text-[var(--error-rust)]"
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Withdraw</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="audit-heading" className="space-y-3">
        <h2
          id="audit-heading"
          className="font-serif text-xl font-semibold text-[var(--ink-primary)]"
        >
          Recent Audit Trail
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-[var(--ink-secondary)]">
            No audit actions recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-rule)] rounded-2xl border border-[var(--border-rule)] bg-[var(--bg-surface)] px-5 text-sm">
            {auditLogs.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap justify-between gap-2 py-3"
              >
                <span>
                  <strong>{a.actorRole}</strong> performed{" "}
                  <strong>{a.action}</strong> on {a.resourceType} ({a.resourceId})
                </span>
                <span className="text-xs text-[var(--ink-muted)]">
                  {a.createdAt.slice(0, 19).replace("T", " ")} UTC
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
