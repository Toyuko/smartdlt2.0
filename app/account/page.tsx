import { Suspense } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ConfirmationScreen } from "@/components/booking/confirmation";
import { CustomerEmpty, CustomerSessionBar } from "@/components/customer/session-bar";
import { SetupRequired } from "@/components/language";
import { getCustomerSession } from "@/lib/auth";
import { buildReferenceSlipUrl, resolveTicketOrigin } from "@/lib/booking/codes";
import { decideVerificationOutcome } from "@/lib/booking/outcomes";
import { slipBooking } from "@/lib/booking/ticket-view";
import { listPublicByIdentity } from "@/lib/data/store";

export const instant = false;

export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false } };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="px-4 py-8 text-sm text-muted">Loading your booking…</p>}>
      <AccountLoader />
    </Suspense>
  );
}

async function AccountLoader() {
  await connection();
  const session = await getCustomerSession();
  if (session.kind === "setup") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8">
        <SetupRequired />
      </main>
    );
  }
  if (session.kind === "anonymous") redirect("/login");
  if (session.kind !== "customer") redirect("/login?error=not_customer");

  const bookings = await listPublicByIdentity(session.identityNumber);
  const origin = resolveTicketOrigin(await headers());

  return (
    <div>
      <CustomerSessionBar displayName={session.displayName} />
      {bookings.length === 0 ? <CustomerEmpty /> : null}
      {bookings.map((booking) => (
        <ConfirmationScreen
          key={booking.reference}
          booking={slipBooking(booking)}
          outcome={decideVerificationOutcome(booking)}
          initialTicketUrl={origin ? buildReferenceSlipUrl(origin, booking.reference) : ""}
        />
      ))}
    </div>
  );
}
