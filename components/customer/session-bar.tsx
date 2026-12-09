"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/components/language";
import { Button } from "@/components/ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function CustomerSessionBar({ displayName }: { displayName: string }) {
  const { t } = useI18n();
  const router = useRouter();

  return (
    <div className="no-print mx-auto flex w-full max-w-md items-center justify-between gap-3 px-4 pt-4">
      <p className="text-sm text-muted">
        {t.customer.signedIn} <span className="font-semibold text-ink">{displayName}</span>
      </p>
      <Button
        type="button"
        variant="ghost"
        onClick={async () => {
          await createSupabaseBrowserClient().auth.signOut();
          router.push("/login");
          router.refresh();
        }}
      >
        {t.actions.signOut}
      </Button>
    </div>
  );
}

export function CustomerEmpty() {
  const { t } = useI18n();
  return <p className="px-4 py-8 text-sm text-muted">{t.customer.empty}</p>;
}
