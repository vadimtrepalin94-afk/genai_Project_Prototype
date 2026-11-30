import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ClerkProvider, useAuth, useClerk } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app-shell";
import { DraftProvider } from "@/context/draft";
import { DraftWorkspace } from "@/components/draft-workspace";
import Dashboard from "@/pages/dashboard";
import JobPage from "@/pages/job";
import NotFound from "@/pages/not-found";
import { SignInPage, SignUpPage } from "@/pages/auth";
import { clearHandoff } from "@/lib/handoff";

// REQUIRED — copy verbatim.
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

// REQUIRED — copy verbatim. Empty in dev, auto-set in prod.
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

const FONT = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', sans-serif";
const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(186 52% 26%)",
    colorForeground: "hsl(200 30% 14%)",
    colorMutedForeground: "hsl(200 12% 34%)",
    colorDanger: "hsl(8 62% 38%)",
    colorBackground: "hsl(42 40% 99%)",
    colorInput: "hsl(42 40% 99%)",
    colorInputForeground: "hsl(200 30% 14%)",
    colorNeutral: "hsl(200 30% 14%)",
    fontFamily: FONT,
    borderRadius: "0.45rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[hsl(42_40%_99%)] border border-[hsl(38_14%_83%)] rounded-xl w-[420px] max-w-full overflow-hidden shadow-[0_10px_30px_-18px_hsl(186_52%_20%/0.45)]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "font-[Georgia,serif] text-[hsl(200_30%_14%)] text-xl",
    headerSubtitle: "text-[hsl(200_12%_34%)]",
    socialButtonsBlockButtonText: "text-[hsl(200_30%_14%)] font-semibold",
    formFieldLabel: "text-[hsl(200_30%_14%)] font-semibold",
    footerActionLink: "text-[hsl(186_52%_26%)] font-semibold underline underline-offset-2",
    footerActionText: "text-[hsl(200_12%_34%)]",
    dividerText: "text-[hsl(200_12%_34%)]",
    identityPreviewEditButton: "text-[hsl(186_52%_26%)]",
    formFieldSuccessText: "text-[hsl(186_52%_24%)]",
    alertText: "text-[hsl(8_62%_30%)]",
    logoBox: "justify-center",
    logoImage: "h-10 w-10",
    socialButtonsBlockButton: "border border-[hsl(38_14%_78%)] bg-[hsl(42_40%_99%)]",
    formButtonPrimary: "bg-[hsl(186_52%_26%)] text-[hsl(42_40%_98%)] font-semibold normal-case",
    formFieldInput: "border border-[hsl(200_12%_50%)] bg-[hsl(42_40%_99%)] text-[hsl(200_30%_14%)]",
    footerAction: "bg-[hsl(38_20%_93%)]",
    dividerLine: "bg-[hsl(38_14%_80%)]",
    alert: "border border-[hsl(8_62%_38%/0.4)] bg-[hsl(28_70%_95%)]",
    otpCodeFieldInput: "border border-[hsl(200_12%_50%)] text-[hsl(200_30%_14%)]",
    formFieldRow: "mb-1",
    main: "gap-5",
  },
};

/** Clears all cached server data whenever the signed-in user changes (sign-out or account switch). */
function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) qc.clear();
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);
  return null;
}

function HomeRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  if (isLoaded && isSignedIn) return <Redirect to="/dashboard" />;
  return null; // The guest draft workspace renders outside the switch.
}

function SignedInOnly({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <main className="shell" aria-busy="true"><div className="skel big" aria-hidden="true"><span /><span /><span /></div></main>;
  if (!isSignedIn) return <Redirect to="/" />;
  return <>{children}</>;
}

function JobRoute() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <main className="shell" aria-busy="true"><div className="skel big" aria-hidden="true"><span /><span /><span /></div></main>;
  if (!isSignedIn) return (
    <main className="shell"><section className="card" data-testid="panel-job-signin">
      <h1>Sign in to open this saved job</h1>
      <p>Saved jobs belong to the account that saved them.</p>
      <div className="row"><a className="btn" href={`${basePath}/sign-in`} data-testid="link-job-sign-in">Sign in</a></div>
    </section></main>
  );
  return <JobPage />;
}

/** Remounts every route-level editor when the account changes so no private state carries over. */
function UserScoped() {
  const { userId } = useAuth();
  return (
    <div key={userId ?? "guest"} className="contents">
      <Switch>
        <Route path="/" component={HomeRoute} />
        <Route path="/sign-in/*?" component={SignInPage} />
        <Route path="/sign-up/*?" component={SignUpPage} />
        <Route path="/dashboard">{() => <SignedInOnly><Dashboard /></SignedInOnly>}</Route>
        <Route path="/new">{() => <SignedInOnly><span /></SignedInOnly>}</Route>
        <Route path="/jobs/:id" component={JobRoute} />
        <Route component={NotFound} />
      </Switch>
    </div>
  );
}

/** Separate cache/provider instances prevent a late old response from entering another account. */
function AccountWorkspace() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      <ClerkQueryClientCacheInvalidator />
      <DraftProvider>
        <AppShell><UserScoped /><DraftWorkspace /></AppShell>
      </DraftProvider>
    </QueryClientProvider>
  );
}

function AccountData() {
  const { userId } = useAuth();
  const before = useRef(userId);
  useLayoutEffect(() => {
    if (before.current && before.current !== userId) clearHandoff();
    before.current = userId;
  }, [userId]);
  return <AccountWorkspace key={userId ?? "guest"} />;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: "Sign in to STEM Industry Skills", subtitle: "Open your saved jobs, plans and lessons" } },
        signUp: { start: { title: "Create your account", subtitle: "Save reviewed jobs and continue your learning later" } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <AccountData />
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
