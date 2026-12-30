import React from 'react';

interface ReadinessRulerProps {
  readinessPercent: number;
  openGapsCount: number;
}

export const ReadinessRuler: React.FC<ReadinessRulerProps> = ({
  readinessPercent,
  openGapsCount,
}) => {
  const clamped = Math.max(0, Math.min(100, readinessPercent));
  const ticks = Array.from({ length: 21 }, (_, i) => i * 5);
  const isReady = openGapsCount === 0;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Notched Architectural Drafting Ruler */}
      <div className="flex-1 pr-2">
        <div className="mb-1.5 flex items-center justify-between font-mono-doc text-[11px]">
          <span className="font-semibold tracking-wider text-[#38322a]">
            {clamped}% BRIEF READINESS
          </span>
          <span className="text-[10px] text-[#7a7165]">
            {isReady ? 'ALL CORE DECISIONS SETTLED' : 'QUOTE-ONLY SCORE'}
          </span>
        </div>

        <div className="relative pt-3 pb-5">
          {/* Sliding indicator needle */}
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 transition-all duration-500 ease-out"
            style={{ left: `${clamped}%` }}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 11L1 2H11L6 11Z" fill={isReady ? '#216842' : '#1f1c18'} />
            </svg>
          </div>

          {/* Main horizontal hairline rule */}
          <div className="relative h-[1px] w-full bg-[#7e7464]">
            {/* Filled confirmed progress trace */}
            <div
              className="absolute top-[-1px] left-0 h-[3px] transition-all duration-500 ease-out"
              style={{
                width: `${clamped}%`,
                backgroundColor: isReady ? '#216842' : '#4a4339',
              }}
            />

            {/* Tick notches */}
            {ticks.map((pct) => {
              const isMajor = pct % 25 === 0;
              return (
                <div
                  key={pct}
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${pct}%` }}
                >
                  <div
                    className={`w-[1px] ${
                      isMajor ? 'h-3.5 bg-[#453e35]' : 'h-2 bg-[#9e9381]'
                    }`}
                  />
                  {isMajor && (
                    <span className="font-mono-doc absolute top-4 left-1/2 -translate-x-1/2 text-[10px] text-[#6d6458]">
                      {pct}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Physical Rubber Ink Stamp */}
      <div className="flex shrink-0 items-center justify-end">
        <div
          key={`${openGapsCount}-${isReady}`}
          className={`rubber-stamp animate-stamp inline-block rounded-[3px] px-3.5 py-1.5 font-display text-[13px] font-bold select-none ${
            isReady
              ? 'bg-[#eef8f1] text-[#216842]'
              : 'bg-[#fdf2f0] text-[#b53428]'
          }`}
        >
          {isReady
            ? 'READY TO QUOTE'
            : `${openGapsCount} ${openGapsCount === 1 ? 'GAP' : 'GAPS'} OPEN`}
        </div>
      </div>
    </div>
  );
};
