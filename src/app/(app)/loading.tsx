export default function Loading() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="bg-sunken h-7 w-56 animate-pulse rounded" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="bg-sunken h-24 animate-pulse rounded-lg" />
        ))}
      </div>
      <div className="bg-sunken h-80 animate-pulse rounded-lg" />
    </div>
  );
}
