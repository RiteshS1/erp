import { Card, PageHeader } from "./card";

/** Placeholder shown while a page loads. The title is real, so navigation feels immediate. */
export function PageSkeleton({ title, rows = 8 }: { title?: string; rows?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      <PageHeader title={title ?? <span className="bg-sunken block h-8 w-56 rounded-md" />} />
      <Card>
        <div className="border-line h-12 border-b" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="border-line flex items-center gap-6 border-b px-4 py-4 last:border-b-0">
            <span className="bg-sunken h-3 w-32 rounded-sm" />
            <span className="bg-sunken h-3 flex-1 rounded-sm" />
            <span className="bg-sunken h-3 w-20 rounded-sm" />
          </div>
        ))}
      </Card>
    </div>
  );
}
