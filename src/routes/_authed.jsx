import { useEffect } from "react";
import { Outlet, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { profileQueryOptions } from "@/hooks/useTracker";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const { data: profile } = useQuery(profileQueryOptions);

  useEffect(() => {
    const dark = !!profile?.darkMode;
    document.documentElement.classList.toggle("dark", dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0f1c1c" : "#2f805e");
  }, [profile?.darkMode]);

  return <Outlet />;
}