import BottomNav from "@/components/BottomNav";

export default function AppShell({ header, children, nav = true, contentClassName = "" }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col">
        {header ? (
          <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 pt-safe backdrop-blur-xl">
            <div className="px-4 pb-3 pt-2">{header}</div>
          </header>
        ) : null}
        <main className={"flex-1 px-4 pb-28 pt-4 " + contentClassName}>{children}</main>
      </div>
      {nav ? <BottomNav /> : null}
    </div>
  );
}