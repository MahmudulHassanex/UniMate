export default function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-9 text-center">
      {Icon ? (
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <Icon size={24} strokeWidth={1.8} />
        </div>
      ) : null}
      <h3 className="mt-4 font-heading text-[17px] font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}