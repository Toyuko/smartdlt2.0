import { Suspense } from "react";
import type { Metadata } from "next";
import { CustomerLoginForm } from "@/components/customer/login-form";

export const metadata: Metadata = { title: "Customer sign in", robots: { index: false, follow: false } };

export default function CustomerLoginPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <Suspense fallback={<p className="text-sm text-muted">Loading sign in…</p>}>
        <CustomerLoginForm />
      </Suspense>
    </main>
  );
}
