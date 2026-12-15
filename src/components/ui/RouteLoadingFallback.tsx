export function RouteLoadingFallback({ fullScreen = false }: { fullScreen?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'no-print flex flex-col items-center justify-center gap-3 px-4',
        fullScreen ? 'min-h-screen bg-[#202124] text-[#F5F5F5]' : 'min-h-[340px] py-16',
      ].join(' ')}
    >
      <div className="relative w-10 h-10 flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[#454545] rounded-[2px]" />
        <div className="absolute inset-0 border-t-2 border-r-2 border-[#C6FF00] rounded-[2px] animate-spin" />
      </div>
      <div className="text-center space-y-0.5">
        <p className="font-editorial text-xl tracking-wider text-[#F5F5F5] leading-none">
          BODY LAB
        </p>
        <p className="text-[11px] font-mono text-[#A0A0A5]">
          กำลังโหลดหน้า... / Loading...
        </p>
      </div>
    </div>
  );
}
