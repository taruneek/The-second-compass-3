import { CompassMotif } from './CompassMotif';

export function PathCardSkeleton({
  index,
  label,
}: {
  index: number;
  label: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-label={`Loading career path ${index + 1}`}
      className="flex flex-col justify-between rounded-3xl border border-[#DCE2DF] bg-white p-6"
    >
      <div>
        <div className="flex items-center justify-between text-xs font-medium text-[#4A5954]">
          <span className="font-mono-code tabular-nums">
            0{index + 1} · {label}
          </span>
          <CompassMotif size={18} searching className="text-[#0F766E]" />
        </div>
        <div className="mt-3 h-7 w-3/4 rounded-xl bg-[#EDF1EF]" />
        <div className="mt-4 rounded-2xl border border-[#EDF1EF] bg-[#F6F8F7] p-4 space-y-2">
          <div className="h-3 w-24 rounded bg-[#DCE2DF]" />
          <div className="h-3.5 w-full rounded bg-[#E6ECE9]" />
          <div className="h-3.5 w-5/6 rounded bg-[#E6ECE9]" />
        </div>
        <div className="mt-5 space-y-2">
          <div className="h-3 w-20 rounded bg-[#DCE2DF]" />
          <div className="h-3.5 w-2/3 rounded bg-[#EDF1EF]" />
          <div className="h-3.5 w-1/2 rounded bg-[#EDF1EF]" />
          <div className="h-3.5 w-3/5 rounded bg-[#EDF1EF]" />
        </div>
      </div>
      <div className="mt-6 h-12 w-full rounded-2xl bg-[#EDF1EF]" />
    </div>
  );
}

export function WeekRoadmapSkeleton({ weekNumber }: { weekNumber: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12"
    >
      <div className="rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-8 lg:col-span-7">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#0F766E]">
          <CompassMotif size={20} searching />
          <span>Planning week {weekNumber}...</span>
        </div>
        <div className="mt-3 h-7 w-2/3 rounded-xl bg-[#EDF1EF]" />
        <div className="mt-6 space-y-5">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="space-y-2 border-t border-[#EDF1EF] pt-4">
              <div className="h-4 w-1/2 rounded bg-[#E6ECE9]" />
              <div className="h-3.5 w-full rounded bg-[#EDF1EF]" />
              <div className="h-3.5 w-1/3 rounded bg-[#DCE2DF]" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-3xl border border-[#DCE2DF] bg-white p-6 sm:p-7 lg:col-span-5">
        <div className="h-3.5 w-28 rounded bg-[#DCE2DF]" />
        <div className="mt-3 h-6 w-3/4 rounded-xl bg-[#EDF1EF]" />
        <div className="mt-3 space-y-2">
          <div className="h-3.5 w-full rounded bg-[#EDF1EF]" />
          <div className="h-3.5 w-5/6 rounded bg-[#EDF1EF]" />
        </div>
        <div className="mt-6 h-24 w-full rounded-2xl bg-[#F4F6F5]" />
      </div>
    </div>
  );
}
