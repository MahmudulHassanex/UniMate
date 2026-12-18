import { Link, useLocation } from "@tanstack/react-router";
import { BookOpen, CalendarDays, Clock3, Grid2x2, Home as HomeIcon } from "lucide-react";

const ITEMS = [
  { to: "/", label: "Home", Icon: HomeIcon },
  { to: "/subjects", label: "Subjects", Icon: BookOpen },
  { to: "/history", label: "History", Icon: CalendarDays },
  { to: "/routine", label: "Routine", Icon: Clock3 },
  { to: "/more", label: "More", Icon: Grid2x2 },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-border/70 bg-card/95 backdrop-blur-xl">
      <div className="flex items-stretch justify-around px-1 pb-safe pt-1.5">
        {ITEMS.map(({ to, label, Icon }) => {
          const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? "page" : undefined}
              className="group flex min-h-[48px] min-w-[56px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 transition-colors"
            >
              <span
                className={
                  "flex h-8 w-12 items-center justify-center rounded-full transition-all duration-300 " +
                  (active ? "bg-brand-soft text-brand" : "text-muted-foreground group-active:bg-muted")
                }
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              </span>
              <span
                className={
                  "text-[10.5px] tracking-wide transition-colors " +
                  (active ? "font-semibold text-brand" : "text-muted-foreground")
                }
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}