import type { AuditLogItem } from "@/types";
import { formatDateTimeLabel } from "@/lib/utils";

type AuditLogTimelineProps = {
  logs: AuditLogItem[];
};

export function AuditLogTimeline({ logs }: AuditLogTimelineProps) {
  if (!logs.length) {
    return <p className="text-body text-brand-muted">No activity has been logged yet.</p>;
  }

  return (
    <div className="space-y-4">
      {logs.map((log) => (
        <div key={log.id} className="relative pl-6">
          <span className="absolute left-0 top-2 h-2.5 w-2.5 rounded-full bg-brand-accent" />
          <div className="rounded-card border border-brand-line bg-brand-rowAlt p-4">
            <p className="text-body font-semibold text-brand-text">
              {log.actorName} - {log.action}
            </p>
            <p className="mt-1 text-caption text-brand-muted">
              {formatDateTimeLabel(log.createdAt)}
            </p>
            {log.comments ? (
              <p className="mt-2 text-body text-brand-text">{log.comments}</p>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}
