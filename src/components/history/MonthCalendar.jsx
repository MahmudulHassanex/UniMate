import { WEEKDAYS_SHORT, monthGrid, toISODate } from "@/lib/dateUtils";

export default function MonthCalendar({ year, month, selected, dayMap, holidaySet, onSelect }) {
  const cells = monthGrid(year, month);
  const today = toISODate(new Date());

  return (
    <div>
      <div className="grid grid-cols-7">
        {WEEKDAYS_SHORT.map((day) => (
          <div key={day} className="pb-2 text-center text-[9.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {day.slice(0, 2)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((cell) => {
          const info = dayMap[cell.iso];
          const isHoliday = holidaySet.has(cell.iso);
          const isToday = cell.iso === today;
          const isSelected = cell.iso === selected;

          let surface = "text-foreground";
          if (!cell.inMonth) surface = "text-muted-foreground/35";
          if (isHoliday && cell.inMonth) surface = "text-brand";
          if (isSelected) surface = "bg-ink text-white";

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              className="flex flex-col items-center justify-center py-0.5"
              aria-label={cell.iso}
            >
              <span
                className={
                  "num flex h-9 w-9 items-center justify-center rounded-xl text-[13px] transition-colors " +
                  surface +
                  (isToday && !isSelected ? " ring-1 ring-brand/50" : "")
                }
              >
                {cell.day}
              </span>
              <span className="mt-0.5 flex h-1.5 items-center gap-0.5">
                {info?.present ? <i className="h-1.5 w-1.5 rounded-full bg-safe" /> : null}
                {info?.absent ? <i className="h-1.5 w-1.5 rounded-full bg-danger" /> : null}
                {info?.cancelled && !info.present && !info.absent ? (
                  <i className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
                ) : null}
                {isHoliday && !info ? <i className="h-1.5 w-1.5 rounded-full bg-brand/40" /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}