export function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={
        "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-[15px] font-semibold text-white shadow-[0_8px_20px_-12px_rgba(47,128,94,0.9)] transition-all active:scale-[0.985] disabled:opacity-50 " +
        className
      }
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={
        "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 text-[15px] font-semibold text-foreground transition-all active:scale-[0.985] disabled:opacity-50 " +
        className
      }
    >
      {children}
    </button>
  );
}

export function DangerButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={
        "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-danger/10 px-4 text-[15px] font-semibold text-danger transition-all active:scale-[0.985] disabled:opacity-50 " +
        className
      }
    >
      {children}
    </button>
  );
}

export function IconButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={
        "inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors active:bg-muted " +
        className
      }
    >
      {children}
    </button>
  );
}