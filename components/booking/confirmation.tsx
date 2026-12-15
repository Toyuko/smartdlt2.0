"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { GuidancePanel } from "@/components/booking/document-guidance";
import { QrCard } from "@/components/booking/qr-card";
import type { SavedGuidance } from "@/lib/booking/categories";
import type { VerificationOutcome } from "@/lib/booking/outcomes";
import { presentTicket } from "@/lib/booking/ticket-view";
import { DEMO_NOTICE, SAMPLE_GUIDANCE_NOTE } from "@/lib/demo-notice";
import { en, th } from "@/lib/i18n/dictionary";
import type { PublicBooking } from "@/lib/booking/public-view";

export function ConfirmationScreen({
  booking,
  initialTicketUrl = "",
}: {
  booking: PublicBooking;
  outcome: VerificationOutcome;
  initialTicketUrl?: string;
}) {
  const locale = booking.applicantCategory === "foreign" ? "en" : "th";
  const t = locale === "en" ? en : th;
  const [ticketUrl, setTicketUrl] = useState(initialTicketUrl);
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const view = presentTicket(booking, locale);
  const bookingType =
    booking.serviceSlug === "renewal-car" && locale === "en"
      ? "RENEW THAI DRIVING LICENSE"
      : booking.serviceSlug === "new-car" && locale === "en"
        ? "NEW THAI DRIVING LICENSE"
        : booking.serviceSlug === "new-car"
          ? view.category
          : view.bookingType;
  const licenceClass = booking.answers.foreignLicenceClass;
  const showBothVehicles = licenceClass === "both";
  const showCarOnly = licenceClass === "car";
  const vehicle = showBothVehicles
    ? locale === "en"
      ? "Car and Motorcycle"
      : view.vehicle
    : showCarOnly
      ? locale === "en"
        ? "Car"
        : view.vehicle
      : booking.serviceSlug === "new-car" || booking.serviceSlug === "renewal-car"
        ? ""
        : view.vehicle;
  const vehicleHeading =
    (showBothVehicles || showCarOnly) && locale === "en" ? "Vehicle" : t.confirm.slipVehicle;

  useEffect(() => {
    if (initialTicketUrl) return;
    const stored = window.sessionStorage.getItem(`vd-verify-url:${booking.reference}`) ?? "";
    // The raw token is not stored. The one-time ticket URL is kept only for this browser session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTicketUrl(stored);
  }, [booking.reference, initialTicketUrl]);

  if (isPhuketBooking(booking)) {
    return (
      <PhuketConfirmation
        locale={locale}
        view={view}
        bookingType={sheetBookingType(view.applicantShort, bookingType)}
        vehicle={vehicle}
        ticketUrl={ticketUrl}
        reference={booking.reference}
      />
    );
  }

  return (
    <div lang={locale} className="confirmation-page min-h-dvh bg-[linear-gradient(180deg,#f3e6fb_0%,#f7f1fb_24%,#f6f6f8_58%,#f5f5f7_100%)] px-4 pb-16 pt-5">
      <div data-testid="confirmation-layout" className="mx-auto w-full max-w-md overflow-x-hidden">
        <p className="print-disclaimer slip-legal" data-testid="print-disclaimer">
          {DEMO_NOTICE}
        </p>

        <section className="print-card rounded-[22px] bg-white px-5 pb-5 pt-4 shadow-[0_10px_28px_rgba(80,40,140,0.08)]">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-2.5 gap-y-1.5">
            <p className="text-[12px] leading-4 text-[#9a9aa4]">{t.confirm.bookingDate}</p>
            <h1 className="px-1 text-center text-[12px] font-normal leading-4 text-[#9a9aa4]">{t.confirm.pageTitle}</h1>
            <p className="text-right text-[12px] leading-4 text-[#9a9aa4]">{t.confirm.round}</p>
            <p className="text-[15px] font-bold tabular-nums leading-5 text-[#171717]">{view.slipDate}</p>
            <SlotArrow />
            <p className="text-right text-[15px] font-bold tabular-nums leading-5 text-[#171717]">{view.slipRound}</p>
          </div>
          <p className="mt-4 text-[14px] font-semibold leading-6 text-[#6d28d9]">{bookingType}</p>
        </section>

        <section className="print-card mt-4 overflow-hidden rounded-[22px] bg-white shadow-[0_10px_28px_rgba(80,40,140,0.06)]">
          <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-5">
            <Info label={t.confirm.slipName} value={view.name} />
            <Info label={t.confirm.idNo} value={view.identityNumber || "—"} tone="brand" align="right" testId="identity-number" />
          </div>
          <div className="bg-[#f2f5fa] px-5 py-4 text-center">
            <p className="text-[12px] leading-4 text-[#9a9aa4]">{t.confirm.office}</p>
            <p data-testid="office-name" className="mt-1.5 break-words text-[15px] font-bold leading-6 text-[#6d28d9]">
              {view.office}
            </p>
          </div>
          <div className="px-5 pb-5 pt-4 text-center">
            {vehicle ? (
              <>
                <p className="text-[12px] leading-4 text-[#9a9aa4]">{vehicleHeading}</p>
                <p className="mt-1.5 text-[15px] font-bold leading-6 text-[#6d28d9]">{vehicle}</p>
              </>
            ) : null}
            <p className={vehicle ? "mt-5 text-[12px] leading-4 text-[#9a9aa4]" : "text-[12px] leading-4 text-[#9a9aa4]"}>
              {t.confirm.queueRecord}
            </p>
            {ticketUrl ? <QrCard verificationUrl={ticketUrl} reference={booking.reference} layout="slip" /> : null}
          </div>
        </section>

        <button
          type="button"
          className="no-print mx-auto mt-5 block w-fit max-w-full rounded-full bg-[#7c3aed] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_8px_18px_rgba(124,58,237,0.28)]"
          aria-expanded={documentsOpen}
          aria-controls="required-documents"
          onClick={() => setDocumentsOpen((open) => !open)}
        >
          {t.confirm.documentsButton}
        </button>
        <section
          id="required-documents"
          className={documentsOpen ? "mt-4 rounded-[22px] bg-white p-4 shadow-sm" : "print-documents mt-4 hidden rounded-[22px] bg-white p-4 shadow-sm"}
        >
          <h2 className="text-lg font-bold">{t.confirm.guidance}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{t.confirm.documentsIntro}</p>
          <div className="mt-4">
            <GuidancePanel guidance={view.guidance} />
          </div>
        </section>
      </div>
    </div>
  );
}

function Info({
  label,
  value,
  tone = "ink",
  align = "left",
  testId,
}: {
  label: string;
  value: string;
  tone?: "ink" | "brand";
  align?: "left" | "right";
  testId?: string;
}) {
  return (
    <div className={`${align === "right" ? "shrink-0 text-right" : "min-w-0 text-left"}`}>
      <p className="text-[12px] leading-4 text-[#9a9aa4]">{label}</p>
      <p
        data-testid={testId}
        className={`mt-1.5 text-[15px] font-bold leading-6 ${align === "right" ? "whitespace-nowrap" : "break-words"} ${tone === "ink" ? "text-[#171717]" : "text-[#6d28d9]"}`}
      >
        {value}
      </p>
    </div>
  );
}

function SlotArrow() {
  return (
    <div className="flex h-5 items-center text-[#c8c8d0]" aria-hidden="true">
      <span className="h-px flex-1 bg-current" />
      <svg viewBox="0 0 10 10" className="-ml-px h-2.5 w-2.5 fill-none stroke-current" strokeWidth="1.4">
        <path d="M2 1.2 7.2 5 2 8.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

const PHUKET_SHEET = {
  title: "ใบนัดอิเล็กทรอนิกส์(E-Booking)",
  personal: "ข้อมูลส่วนตัว",
  citizenId: "หมายเลขประจำตัวประชาชน",
  firstName: "ชื่อ",
  lastName: "นามสกุล",
  booking: "ข้อมูลการจอง",
  province: "จังหวัดที่ทำการจอง",
  office: "สำนักงานที่ทำการจอง",
  type: "ประเภทการจอง",
  vehicle: "ชนิดรถ",
  appointment: "ข้อมูลการนัดหมาย",
  code: "รหัสการจอง",
  date: "วันที่นัด",
  time: "เวลา",
  guidance: "คำแนะนำ",
} as const;

export function isPhuketBooking(booking: Pick<PublicBooking, "province" | "provinceTh">) {
  return booking.province.trim().toLowerCase() === "phuket" || booking.provinceTh.trim() === "ภูเก็ต";
}

function sheetBookingType(applicantShort: string, bookingType: string) {
  const type = bookingType.trim();
  if (!applicantShort || type.startsWith(`${applicantShort}:`)) return type;
  return `${applicantShort}: ${type}`;
}

function guidanceCopy(guidance: SavedGuidance, locale: "en" | "th") {
  const parts: string[] = [];
  const dress = guidance.dressCode;
  if (dress) {
    parts.push(locale === "th" ? dress.titleTh : dress.titleEn);
    parts.push(locale === "th" ? dress.noteTh : dress.noteEn);
    parts.push(...(locale === "th" ? dress.itemsTh : dress.itemsEn));
  }
  parts.push(locale === "th" ? guidance.titleTh : guidance.titleEn);
  parts.push(SAMPLE_GUIDANCE_NOTE);
  for (const item of guidance.items) {
    const text = locale === "th" ? item.th : item.en;
    const validity = locale === "th" ? item.validityTh : item.validityEn;
    parts.push(validity ? `${text} (${validity})` : text);
  }
  return parts.filter(Boolean).join(" ");
}

function PhuketConfirmation({
  locale,
  view,
  bookingType,
  vehicle,
  ticketUrl,
  reference,
}: {
  locale: "en" | "th";
  view: ReturnType<typeof presentTicket>;
  bookingType: string;
  vehicle: string;
  ticketUrl: string;
  reference: string;
}) {
  return (
    <div lang="th" className="confirmation-page min-h-dvh bg-white">
      <article data-testid="confirmation-layout" className="mx-auto w-full max-w-md overflow-x-hidden bg-white px-5 pb-16 pt-8">
        <p className="print-disclaimer slip-legal" data-testid="print-disclaimer">
          {DEMO_NOTICE}
        </p>
        <AppointmentSeal />
        <h1 className="mt-5 text-center text-[18px] font-bold leading-7 text-[#1a1a1a]">{PHUKET_SHEET.title}</h1>

        <SheetSection title={PHUKET_SHEET.personal}>
          <SheetField label={PHUKET_SHEET.citizenId} value={view.identityNumber || "—"} testId="identity-number" />
          <SheetField label={PHUKET_SHEET.firstName} value={view.firstName} />
          <SheetField label={PHUKET_SHEET.lastName} value={view.lastName} />
        </SheetSection>

        <SheetSection title={PHUKET_SHEET.booking}>
          <SheetField label={PHUKET_SHEET.province} value={view.provinceTh} />
          <SheetField label={PHUKET_SHEET.office} value={view.officeTh} testId="office-name" />
          <SheetField label={PHUKET_SHEET.type} value={bookingType} />
          {vehicle ? <SheetField label={PHUKET_SHEET.vehicle} value={vehicle} /> : null}
        </SheetSection>

        <SheetSection title={PHUKET_SHEET.appointment}>
          <SheetField label={PHUKET_SHEET.code} value={view.reference} />
          <SheetField label={PHUKET_SHEET.date} value={view.ticketDate} />
          <SheetField label={PHUKET_SHEET.time} value={view.ticketTime} />
        </SheetSection>

        <section className="mt-8">
          <h2 className="text-[17px] font-bold leading-6 text-[#1a1a1a]">{PHUKET_SHEET.guidance}</h2>
          <p className="mt-4 text-[14px] font-normal leading-7 text-[#6a7380]">{guidanceCopy(view.guidance, locale)}</p>
        </section>

        {ticketUrl ? <QrCard verificationUrl={ticketUrl} reference={reference} layout="sheet" /> : null}
      </article>
    </div>
  );
}

function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-[17px] font-bold leading-6 text-[#1a1a1a]">{title}</h2>
      <dl className="m-0 mt-1">{children}</dl>
    </section>
  );
}

function SheetField({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="border-b border-[#e7e9ee] py-[18px]">
      <dt className="text-[14px] font-normal leading-5 text-[#8b93a3]">{label}</dt>
      <dd data-testid={testId} className="m-0 mt-1.5 break-words text-[15px] font-normal leading-6 text-[#5c6570]">
        {value}
      </dd>
    </div>
  );
}

function AppointmentSeal() {
  const rawId = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 128 128" className="mx-auto h-[108px] w-[108px]" aria-hidden="true">
      <defs>
        <radialGradient id={`${rawId}-seal`} cx="42%" cy="36%" r="68%">
          <stop offset="0%" stopColor="#6a449c" />
          <stop offset="100%" stopColor="#3e226f" />
        </radialGradient>
      </defs>
      <circle cx="64" cy="64" r="62" fill={`url(#${rawId}-seal)`} />
      <circle cx="64" cy="64" r="58" fill="none" stroke="#f0d48a" strokeWidth="2.5" />
      <circle cx="64" cy="64" r="53" fill="none" stroke="#d7b15a" strokeWidth="1" />
      <circle cx="64" cy="64" r="49" fill="none" stroke="#e7c56a" strokeWidth="5" strokeDasharray="1.2 3.4" />
      <circle cx="64" cy="64" r="40" fill="#45286f" stroke="#f0d48a" strokeWidth="1.3" />
      <g fill="#f3d98a">
        <path d="M62 46c-16-10-30 0-32 12 10-2 20-1 32 8 12-9 22-10 32-8-2-12-16-22-32-12z" />
        <path d="M64 52c-7 6-9 16-8 26 3-6 5-10 8-12 3 2 5 6 8 12 1-10-1-20-8-26z" />
        <path d="M58 78c2 8 4 12 6 16 2-4 4-8 6-16-4 2-8 2-12 0z" />
        <circle cx="64" cy="48" r="4.5" />
      </g>
    </svg>
  );
}

