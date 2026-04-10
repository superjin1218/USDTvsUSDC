export default function Loading() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f7fafe_0%,#f4f7fb_42%,#eef3f8_100%)]">
      <div className="mx-auto flex max-w-[1380px] flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="h-48 animate-pulse rounded-[32px] border border-white/80 bg-white/80" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-[28px] border border-white/80 bg-white/80"
            />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-[28px] border border-white/80 bg-white/80"
            />
          ))}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="h-[420px] animate-pulse rounded-[28px] border border-white/80 bg-white/80" />
          <div className="h-[420px] animate-pulse rounded-[28px] border border-white/80 bg-white/80" />
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <div className="h-[440px] animate-pulse rounded-[28px] border border-white/80 bg-white/80" />
          <div className="h-[440px] animate-pulse rounded-[28px] border border-white/80 bg-white/80" />
        </div>
        <div className="h-36 animate-pulse rounded-[28px] border border-white/80 bg-white/80" />
      </div>
    </div>
  );
}
