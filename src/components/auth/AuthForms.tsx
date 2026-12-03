"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import {
  forgotPasswordAction,
  googleSignInAction,
  loginAction,
  registerAction,
  resendCodeAction,
  resetPasswordAction,
  switchAccountAction,
  verifyCodeAction,
  type AuthFormState,
} from "@/app/(shop)/(auth)/actions";
import { AUTH_COPY, authErrorText } from "@/config";
import { useStorefront } from "@/components/storefront/StorefrontProvider";
import { PasswordInput } from "./PasswordInput";

const IDLE: AuthFormState = { status: "idle" };

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  error,
  hint,
  aside,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  error?: string | null;
  hint?: string;
  aside?: ReactNode;
}) {
  const id = `f-${name}`;
  return (
    <div className="fld">
      <div className="fld-row">
        <label className="mono" htmlFor={id}>
          {label}
        </label>
        {aside}
      </div>
      {type === "password" ? (
        <PasswordInput
          id={id}
          name={name}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          required
        />
      ) : (
        <input
          id={id}
          className="fin"
          name={name}
          type={type}
          autoComplete={autoComplete}
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          required
        />
      )}
      {error ? (
        <span id={`${id}-err`} className="mono err">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="mono muted">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

function Submit({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <button type="submit" className="btn block" disabled={pending}>
      <span>{pending ? busy : idle}</span>
    </button>
  );
}

function FormError({ code }: { code?: string }) {
  const { locale } = useStorefront();
  const text = authErrorText(code, locale);
  return text ? (
    <p className="notice bad" role="alert" style={{ margin: 0 }}>
      {text}
    </p>
  ) : null;
}

export function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  const { t } = useStorefront();
  return (
    <form action={googleSignInAction}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <button type="submit" className="btn ghost block">
        <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.1z" />
          <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
        </svg>
        <span>{t(AUTH_COPY.google)}</span>
      </button>
    </form>
  );
}

export function LoginForm({ callbackUrl, googleEnabled }: { callbackUrl: string; googleEnabled: boolean }) {
  const { t, locale } = useStorefront();
  const [state, action, pending] = useActionState(loginAction, IDLE);
  const fe = state.fieldErrors ?? {};

  return (
    <div className="auth-form">
      <form action={action} className="auth-form" noValidate>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <FormError code={state.error} />
        <Field label={t(AUTH_COPY.email)} name="email" type="email" autoComplete="email" defaultValue={state.email} error={authErrorText(fe.email, locale)} />
        <Field
          label={t(AUTH_COPY.password)}
          name="password"
          type="password"
          autoComplete="current-password"
          error={authErrorText(fe.password, locale)}
          aside={
            <Link className="mono lnk" href="/forgot-password">
              {t(AUTH_COPY.forgotLink)}
            </Link>
          }
        />
        <Submit pending={pending} idle={t(AUTH_COPY.signIn)} busy={t(AUTH_COPY.signingIn)} />
      </form>
      {googleEnabled ? (
        <>
          <div className="divider mono">{t(AUTH_COPY.or)}</div>
          <GoogleButton callbackUrl={callbackUrl} />
        </>
      ) : null}
      <p className="mono muted" style={{ margin: 0 }}>
        {t(AUTH_COPY.noAccount)}{" "}
        <Link className="lnk" style={{ color: "var(--text-primary)" }} href="/register">
          {t(AUTH_COPY.register)}
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const { t, locale } = useStorefront();
  const [state, action, pending] = useActionState(registerAction, IDLE);
  const fe = state.fieldErrors ?? {};

  return (
    <div className="auth-form">
      <form action={action} className="auth-form" noValidate>
        <FormError code={state.error} />
        <Field label={t(AUTH_COPY.name)} name="name" autoComplete="name" defaultValue={state.name} error={authErrorText(fe.name, locale)} />
        <Field label={t(AUTH_COPY.email)} name="email" type="email" autoComplete="email" defaultValue={state.email} error={authErrorText(fe.email, locale)} />
        <Field
          label={t(AUTH_COPY.password)}
          name="password"
          type="password"
          autoComplete="new-password"
          error={authErrorText(fe.password, locale)}
          hint={t(AUTH_COPY.passwordHint)}
        />
        <Field
          label={t(AUTH_COPY.confirmPassword)}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={authErrorText(fe.confirmPassword, locale)}
        />
        <Submit pending={pending} idle={t(AUTH_COPY.register)} busy={t(AUTH_COPY.registering)} />
      </form>
      {googleEnabled ? (
        <>
          <div className="divider mono">{t(AUTH_COPY.or)}</div>
          <GoogleButton callbackUrl="/account" />
        </>
      ) : null}
      <p className="mono muted" style={{ margin: 0 }}>
        {t(AUTH_COPY.haveAccount)}{" "}
        <Link className="lnk" style={{ color: "var(--text-primary)" }} href="/login">
          {t(AUTH_COPY.signIn)}
        </Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const { t, locale } = useStorefront();
  const [state, action, pending] = useActionState(forgotPasswordAction, IDLE);

  if (state.status === "success") {
    return (
      <div className="auth-form">
        <p className="notice ok" role="status" style={{ margin: 0 }}>
          {t(AUTH_COPY.forgotSent)}
        </p>
        <Link className="btn ghost block" href="/login">
          <span>{t(AUTH_COPY.backToSignIn)}</span>
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="auth-form" noValidate>
      <FormError code={state.error} />
      <Field label={t(AUTH_COPY.email)} name="email" type="email" autoComplete="email" defaultValue={state.email} error={authErrorText(state.fieldErrors?.email, locale)} />
      <Submit pending={pending} idle={t(AUTH_COPY.sendLink)} busy={t(AUTH_COPY.sending)} />
      <Link className="mono lnk" href="/login" style={{ width: "fit-content" }}>
        {t(AUTH_COPY.backToSignIn)}
      </Link>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const { t, locale } = useStorefront();
  const [state, action, pending] = useActionState(resetPasswordAction, IDLE);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="auth-form" noValidate>
      <input type="hidden" name="token" value={token} />
      <FormError code={state.error ?? fe.token} />
      <Field
        label={t(AUTH_COPY.newPassword)}
        name="password"
        type="password"
        autoComplete="new-password"
        error={authErrorText(fe.password, locale)}
        hint={t(AUTH_COPY.passwordHint)}
      />
      <Field
        label={t(AUTH_COPY.confirmPassword)}
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={authErrorText(fe.confirmPassword, locale)}
      />
      <Submit pending={pending} idle={t(AUTH_COPY.resetSubmit)} busy={t(AUTH_COPY.sending)} />
    </form>
  );
}

/** The 6-digit code screen shown after sign-up (and to unconfirmed accounts signing in). */
export function VerifyCodeForm({ callbackUrl }: { callbackUrl: string }) {
  const { t, locale } = useStorefront();
  const [state, action, pending] = useActionState(verifyCodeAction, IDLE);
  const [resend, resendAction, resending] = useActionState(resendCodeAction, IDLE);
  const [code, setCode] = useState("");
  const codeError = authErrorText(state.fieldErrors?.code, locale);

  return (
    <div className="auth-form">
      <form action={action} className="auth-form" noValidate>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <FormError code={state.error} />
        <div className="fld">
          <label className="mono" htmlFor="f-code">
            {t(AUTH_COPY.codeLabel)}
          </label>
          <input
            id="f-code"
            className="fin code-input"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={7}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9 ]/g, ""))}
            aria-invalid={codeError ? true : undefined}
            aria-describedby={codeError ? "f-code-err" : undefined}
            autoFocus
            required
          />
          {codeError ? (
            <span id="f-code-err" className="mono err">
              {codeError}
            </span>
          ) : null}
        </div>
        <Submit pending={pending} idle={t(AUTH_COPY.verifySubmit)} busy={t(AUTH_COPY.verifying)} />
      </form>
      <form action={resendAction}>
        <button type="submit" className="btn ghost block" disabled={resending}>
          <span>{resending ? t(AUTH_COPY.sending) : t(AUTH_COPY.resendCode)}</span>
        </button>
      </form>
      {resend.status === "success" ? (
        <p className="notice ok" role="status" style={{ margin: 0 }}>
          {t(AUTH_COPY.codeSent)}
        </p>
      ) : (
        <FormError code={resend.error} />
      )}
      <form action={switchAccountAction}>
        <button type="submit" className="mono lnk" style={{ color: "var(--text-primary)" }}>
          {t(AUTH_COPY.differentAccount)}
        </button>
      </form>
    </div>
  );
}
