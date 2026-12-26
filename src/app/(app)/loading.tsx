export default function Loading() {
  return (
    <div className="flex flex-col gap-6" role="status">
      <span className="sr-only">Loading</span>
      <div className="bg-sunken h-8 w-56 rounded-md" />
      <div className="bg-sunken h-96 rounded-lg" />
    </div>
  );
}
