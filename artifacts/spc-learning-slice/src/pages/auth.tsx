import { SignIn, SignUp } from "@clerk/react";
import { readHandoff } from "@/lib/handoff";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function HandoffNote() {
  const h = readHandoff();
  if (!h) return null;
  return <p className="note authnote" data-testid="text-handoff-pending">Your reviewed draft is held in this tab until {new Date(h.expiresAt).toLocaleTimeString(undefined, { timeStyle: "short" })}. After signing in you will be asked to save it; nothing is saved automatically.</p>;
}

export function SignInPage() {
  return (
    <main className="authwrap">
      <HandoffNote />
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </main>
  );
}

export function SignUpPage() {
  return (
    <main className="authwrap">
      <HandoffNote />
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </main>
  );
}
