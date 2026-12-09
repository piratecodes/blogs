export default function PublicLoading() {
  return (
    <div className="w-full py-12 sm:py-16 animate-pulse">
      <div className="container px-4 sm:px-6 lg:px-12 space-y-8">
        <div className="space-y-4 max-w-3xl">
          <div className="h-6 w-36 rounded-full bg-surface-container-highest/60" />
          <div className="h-12 w-3/4 rounded-2xl bg-surface-container-highest/70" />
          <div className="h-5 w-2/3 rounded-xl bg-surface-container-highest/50" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-64 rounded-3xl bg-surface-container-lowest border border-surface-container-highest/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

