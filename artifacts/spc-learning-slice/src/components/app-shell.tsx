import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, useClerk, useUser } from "@clerk/react";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function AppShell({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [loc] = useLocation();
  const who = user?.primaryEmailAddress?.emailAddress ?? user?.username ?? "";
  return (
    <>
      <div className="banner" role="note" data-testid="text-disclosure">
        Prototype. Live AI analysis and generated lessons may be wrong. As a guest your work stays in this tab and resets after reload; signed in, a job is stored only when you explicitly save it.
      </div>
      <header className="topbar">
        <div className="topbar-in">
          <Link href={isSignedIn ? "/dashboard" : "/"} className="brand" data-testid="link-home">
            <img src={`${basePath}/logo.svg`} alt="" width={22} height={22} /> STEM Industry Skills
          </Link>
          <nav className="nav" aria-label="Main">
            {isLoaded && isSignedIn ? (
              <>
                <Link href="/dashboard" className={loc === "/dashboard" ? "on" : ""} aria-current={loc === "/dashboard" ? "page" : undefined} data-testid="link-dashboard">My jobs</Link>
                <Link href="/new" className={loc === "/new" ? "on" : ""} aria-current={loc === "/new" ? "page" : undefined} data-testid="link-new">New job</Link>
                <span className="who" title={who} data-testid="text-user">{who}</span>
                <button type="button" className="btn ghost sm" onClick={() => void signOut({ redirectUrl: basePath || "/" })} data-testid="button-sign-out">Sign out</button>
              </>
            ) : isLoaded ? (
              <Link href="/sign-in" className="on" data-testid="link-sign-in">Sign in</Link>
            ) : <span className="sub" aria-hidden="true">…</span>}
          </nav>
        </div>
      </header>
      {children}
    </>
  );
}
