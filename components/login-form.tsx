"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { signInDemo, verifyCode } from "@/app/login/actions";
import {
  classifySignInError,
  CODE_LENGTH,
  ERROR_COPY,
  isCompleteCode,
  isValidEmail,
  LINK_PROBLEM_COPY,
  LINK_VALID_FOR,
  normalizeCode,
  RESEND_SECONDS,
  type SignInErrorKind,
} from "@/lib/auth/errors";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/form-error";

type Status = "idle" | "sending" | "sent";

export function LoginForm({
  linkProblem,
  showDemo = false,
  showGoogle = false,
}: {
  linkProblem?: keyof typeof LINK_PROBLEM_COPY;
  showDemo?: boolean;
  showGoogle?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<SignInErrorKind | null>(null);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<SignInErrorKind | null>(null);
  const [verifying, startVerify] = useTransition();
  const [demoError, setDemoError] = useState<string>();
  const [demoPending, startDemo] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  // The form is replaced by the check-your-email state; the cursor goes straight into the code field.
  useEffect(() => {
    if (status === "sent") codeRef.current?.focus();
  }, [status]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  /** Returns to the check-your-email state on success; stays where it was on failure. */
  async function send(from: "idle" | "sent") {
    setError(null);
    if (!isValidEmail(email)) {
      setError("invalid_email");
      inputRef.current?.focus();
      return;
    }
    if (from === "idle") setStatus("sending");
    else setResending(true);
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (error) {
        setError(classifySignInError(error));
        setStatus(from);
        return;
      }
      setSecondsLeft(RESEND_SECONDS);
      // A new email carries a new code, so the old one (and its error) goes.
      setCode("");
      setCodeError(null);
      setStatus("sent");
      if (from === "sent") codeRef.current?.focus();
    } catch {
      setError("network");
      setStatus(from);
    } finally {
      setResending(false);
    }
  }

  /** Checks the code on the server; on success the server sends the learner into the app. */
  function submitCode(value: string) {
    if (!isCompleteCode(value) || verifying) return;
    setCodeError(null);
    startVerify(async () => {
      const result = await verifyCode(email, value);
      if (result?.error) {
        setCodeError(result.error);
        codeRef.current?.focus();
        codeRef.current?.select();
      }
    });
  }

  if (status === "sent") {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 id="sent-heading" lang="de" className="font-german text-title-lg">
            Schau in dein Postfach
          </h1>
          <p className="text-ink-2">Check your inbox</p>
        </div>
        <p id="sent-text">
          We sent a {CODE_LENGTH}-digit code to <strong className="break-all">{email.trim()}</strong>. Enter it here, or tap the button in the
          email. It&apos;s valid for {LINK_VALID_FOR} and works once.
        </p>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submitCode(code);
          }}
          className="space-y-3"
        >
          <Label htmlFor="code">Sign-in code</Label>
          <Input
            ref={codeRef}
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            value={code}
            onChange={(e) => {
              const next = normalizeCode(e.target.value);
              setCode(next);
              if (codeError) setCodeError(null);
              if (isCompleteCode(next)) submitCode(next);
            }}
            readOnly={verifying}
            aria-busy={verifying}
            aria-invalid={codeError === "invalid_code"}
            aria-describedby="sent-text code-error"
            className="h-14 text-center text-2xl font-semibold tracking-[0.4em]"
          />
          <FormError id="code-error">{codeError ? ERROR_COPY[codeError] : undefined}</FormError>
          <Button type="submit" size="lg" className="w-full" disabled={verifying || !isCompleteCode(code)}>
            {verifying ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Signing in…
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <div className="grid grid-cols-2 gap-3">
          <Button asChild variant="outline">
            <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer">
              <Mail aria-hidden /> Open Gmail<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href="https://outlook.live.com/mail" target="_blank" rel="noopener noreferrer">
              <Mail aria-hidden /> Open Outlook<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Button>
        </div>
        <div className="space-y-3 text-sm">
          <FormError>{error ? ERROR_COPY[error] : undefined}</FormError>
          <Button
            type="button"
            variant="outline"
            disabled={secondsLeft > 0 || resending}
            onClick={() => void send("sent")}
          >
            {resending ? (
              <>
                <Loader2 className="animate-spin" aria-hidden /> Sending…
              </>
            ) : secondsLeft > 0 ? (
              `Send again in ${secondsLeft}s`
            ) : (
              "Send a new code"
            )}
          </Button>
          <Button
            type="button"
            variant="link"
            onClick={() => {
              setStatus("idle");
              setError(null);
              setCode("");
              setCodeError(null);
              setSecondsLeft(0);
              setTimeout(() => inputRef.current?.focus(), 0);
            }}
          >
            Change email
          </Button>
        </div>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 lang="de" className="font-german text-title-lg">
          Willkommen
        </h1>
        <p className="text-ink-2">
          Sign in or create your account. We&apos;ll email you a code, so there&apos;s no password to
          remember.
        </p>
      </div>

      {linkProblem && (
        <p role="status" className="rounded-lg border border-brand bg-surface p-3 text-sm">
          {LINK_PROBLEM_COPY[linkProblem]}
        </p>
      )}

      {showGoogle && (
        <div className="space-y-4">
          <GoogleButton />
          <div className="flex items-center gap-3 text-sm text-ink-2">
            <span aria-hidden className="h-px flex-1 bg-line" />
            or
            <span aria-hidden className="h-px flex-1 bg-line" />
          </div>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!sending) void send("idle");
        }}
        className="space-y-4"
      >
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            ref={inputRef}
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error === "invalid_email"}
            aria-describedby="email-error"
          />
          <FormError id="email-error">{error ? ERROR_COPY[error] : undefined}</FormError>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={sending}>
          {sending ? (
            <>
              <Loader2 className="animate-spin" aria-hidden /> Sending…
            </>
          ) : (
            "Email me a sign-in code"
          )}
        </Button>
      </form>

      <div className="space-y-3 text-center text-sm">
        {showDemo && (
          <>
            <form
              action={() =>
                startDemo(async () => {
                  const res = await signInDemo();
                  setDemoError(res?.error);
                })
              }
            >
              <button
                type="submit"
                disabled={demoPending}
                className="min-h-11 rounded-md px-2 text-brand-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {demoPending ? "Opening the demo…" : "Try the demo account"}
              </button>
            </form>
            <FormError>{demoError}</FormError>
          </>
        )}
        <p className="text-ink-2">
          By continuing you agree to our{" "}
          <Link href="/terms" className="text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
