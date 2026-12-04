export function DemoRibbon() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-50 flex justify-center px-3">
      <p className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-[#141414] py-1 pr-3 pl-1 text-[11px] font-medium tracking-wide text-white shadow-lg">
        <span className="rounded-full bg-[#e6a817] px-2 py-1 text-[10px] font-bold tracking-wider text-[#1a1404]">
          PROJET DÉMO
        </span>
        <span className="hidden sm:inline">BOUTIQUE FICTIVE · REFONTE HEADLESS PAR WAYNO</span>
        <span className="sm:hidden">CLIENT FICTIF · PAR WAYNO</span>
      </p>
    </div>
  );
}
