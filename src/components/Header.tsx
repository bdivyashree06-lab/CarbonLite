import { FileText, Leaf } from "lucide-react";

interface HeaderProps {
  onOpenReport: () => void;
}

export function Header({ onOpenReport }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#1A3126] bg-[#08120D]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:gap-8">
        {/* Brand Zone: Leaf logo + CarbonLite wordmark + requested tagline */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-3 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4ADE80] rounded-lg"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#4ADE80]/15 text-[#4ADE80] ring-1 ring-[#4ADE80]/25">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-[#EAF5EE]">
              CarbonLite
            </span>
            <span className="text-[11px] font-medium text-[#8EB39D]">
              Know your carbon. Keep your buyers.
            </span>
          </span>
        </a>

        {/* Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-[#A3C4B0] md:flex"
        >
          <a
            href="#data-input"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#4ADE80]"
          >
            Data Input
          </a>
          <a
            href="#dashboard"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#4ADE80]"
          >
            Footprint Dashboard
          </a>
          <a
            href="#roi-engine"
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#4ADE80]"
          >
            ROI Engine
          </a>
        </nav>

        {/* Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenReport}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-xl bg-[#4ADE80] px-4 py-2 text-sm font-semibold text-[#052113] shadow-sm shadow-[#4ADE80]/20 transition-all hover:bg-[#65E897] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
          >
            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Generate Supplier Report</span>
          </button>
        </div>
      </div>
    </header>
  );
}
