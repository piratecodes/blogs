export default function DeskLoading() {
  return (
    <div className="space-y-6 animate-pulse pb-10">
      <div className="h-28 rounded-3xl bg-surface-container-lowest/80 border border-outline/15" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl bg-surface-container-lowest/70 border border-outline/15"
          />
        ))}
      </div>
      <div className="h-72 rounded-3xl bg-surface-container-lowest/60 border border-outline/15" />
    </div>
  );
}

