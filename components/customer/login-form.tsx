"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language";
import { Button, Field, Panel, inputClass } from "@/components/ui";
import { customerLoginEmail } from "@/lib/customer-login";
import { isPublicConfigured } from "@/lib/public-env";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function CustomerLoginForm() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(params.get("error") === "not_customer" ? "forbidden" : "");
  const [pending, setPending] = useState(false);
  const configured = isPublicConfigured();

  useEffect(() => {
    if (params.get("error") === "not_customer" && configured) {
      void createSupabaseBrowserClient().auth.signOut();
    }
  }, [configured, params]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const email = customerLoginEmail(username);
    if (!configured || !email) {
      setError(configured ? "unauthenticated" : "setup_required");
      setPending(false);
      return;
    }
    const supabase = createSupabaseBrowserClient();
    const signIn = await supabase.auth.signInWithPassword({ email, password });
    if (signIn.error) {
      setError("unauthenticated");
      setPending(false);
      return;
    }
    const session = await fetch("/api/customer/session");
    if (!session.ok) {
      await supabase.auth.signOut();
      setError(session.status === 403 ? "forbidden" : "unauthenticated");
      setPending(false);
      return;
    }
    router.push("/account");
    router.refresh();
  }

  return (
    <Panel className="mx-auto max-w-lg">
      <h1 className="text-3xl font-bold">{t.customer.loginTitle}</h1>
      <p className="mt-2 text-sm leading-6 text-muted">{t.customer.loginHelp}</p>
      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <Field label={t.customer.username}>
          <input
            className={inputClass}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </Field>
        <Field
          label={t.customer.password}
          error={error === "forbidden" ? t.customer.notCustomer : error === "setup_required" ? t.setup.body : error ? t.customer.failed : ""}
        >
          <input className={inputClass} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? t.book.submitting : t.actions.signIn}
        </Button>
      </form>
    </Panel>
  );
}
