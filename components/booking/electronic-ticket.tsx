import { useId, type ReactNode } from "react";
import Link from "next/link";
import { QrCard } from "@/components/booking/qr-card";
import { StaffDemoActions } from "@/components/booking/staff-demo-actions";
import type { SavedGuidance } from "@/lib/booking/categories";
import type { BookingStatus, VerificationOutcome } from "@/lib/booking/outcomes";
import { DATABASE_RETRY_TH, presentTicket, TICKET_STATUS_TH } from "@/lib/booking/ticket-view";
import { DEMO_NOTICE_TH, SAMPLE_GUIDANCE_NOTE } from "@/lib/demo-notice";
import { th } from "@/lib/i18n/dictionary";
import type { PublicBooking } from "@/lib/booking/public-view";

const SHEET = {
  personal: "ข้อมูลส่วนตัว",
  citizenId: "เลขประจำตัวประชาชน / หนังสือเดินทาง",
  firstName: "ชื่อ",
  lastName: "นามสกุล",
  booking: "ข้อมูลการจอง",
  province: "จังหวัดที่ทำการจอง",
  office: "สำนักงานที่ทำการจอง",
  type: "ประเภทการจอง",
  appointment: "ข้อมูลการนัดหมาย",
  code: "รหัสการจอง",
  date: "วันที่นัด",
  time: "เวลา",
} as const;

export function TicketUnavailable() {
  return (
    <div lang="th" className="ticket-page mx-auto w-full max-w-lg px-4 py-10 text-center">
      <p role="alert" className="text-lg font-bold" data-testid="ticket-retry">
        {DATABASE_RETRY_TH}
      </p>
      <a href="." className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-5 font-semibold text-white">
        {th.ticket.retry}
      </a>
    </div>
  );
}

export function TicketMissing() {
  return (
    <div lang="th" className="ticket-page mx-auto w-full max-w-lg px-4 py-10">
      <p role="alert" className="text-lg font-bold" data-testid="ticket-status">
        {TICKET_STATUS_TH.invalid}
      </p>
      <p className="print-disclaimer mt-4 text-sm font-bold leading-6 text-brand-dark" data-testid="print-disclaimer">
        {DEMO_NOTICE_TH}
      </p>
    </div>
  );
}

export function ElectronicTicket({
  booking,
  outcome,
  ticketUrl,
  imageSrc,
  staff,
}: {
  booking: PublicBooking;
  outcome: VerificationOutcome;
  ticketUrl: string;
  imageSrc: string;
  staff: { bookingId: string; status: BookingStatus } | null;
}) {
  const view = presentTicket(booking, "th");
  const bookingType = view.applicantShort ? `${view.applicantShort}: ${view.categoryTh}` : view.categoryTh;
  if (isPhuketBooking(booking)) {
    const guidanceLocale = booking.applicantCategory === "foreign" ? "en" : "th";
    return (
      <div lang="th" className="ticket-page min-h-dvh bg-white">
        <article data-testid="ticket-sheet" className="ticket-sheet mx-auto w-full max-w-md overflow-x-hidden bg-white px-5 pb-16 pt-8">
          <p className="print-disclaimer slip-legal" data-testid="print-disclaimer">
            {DEMO_NOTICE_TH}
          </p>
          <p
            data-testid="ticket-status"
            role="status"
            className={outcome === "valid" ? "slip-legal" : "mx-auto mt-4 max-w-md rounded-2xl bg-brand-soft px-4 py-3 text-center text-sm font-bold leading-6 text-brand-dark"}
          >
            {TICKET_STATUS_TH[outcome]}
          </p>
          <AppointmentSeal />
          <h1 className="mt-5 text-center text-[18px] font-bold leading-7 text-[#1a1a1a]">{SCAN_SHEET.title}</h1>

          <ScanSection title={SCAN_SHEET.personal}>
            <ScanField label={SCAN_SHEET.citizenId} value={view.identityNumber || "—"} />
            <ScanField label={SCAN_SHEET.firstName} value={view.firstName} />
            <ScanField label={SCAN_SHEET.lastName} value={view.lastName} />
          </ScanSection>

          <ScanSection title={SCAN_SHEET.booking}>
            <ScanField label={SCAN_SHEET.province} value={view.provinceTh} />
            <ScanField label={SCAN_SHEET.office} value={view.officeTh} />
            <ScanField label={SCAN_SHEET.type} value={scanBookingType(booking, view)} />
          </ScanSection>

          <ScanSection title={SCAN_SHEET.appointment}>
            <ScanField label={SCAN_SHEET.code} value={view.reference} />
            <ScanField label={SCAN_SHEET.date} value={view.ticketDate} />
            <ScanField label={SCAN_SHEET.time} value={view.ticketTime} />
          </ScanSection>

          <section className="mt-8">
            <h2 className="text-[17px] font-bold leading-6 text-[#1a1a1a]">{SCAN_SHEET.guidance}</h2>
            <p className="mt-4 text-[14px] font-normal leading-7 text-[#6a7380]">{guidanceCopy(view.guidance, guidanceLocale)}</p>
          </section>

          <section className="qr-print mt-10">
            {ticketUrl ? <QrCard verificationUrl={ticketUrl} reference={booking.reference} imageSrc={imageSrc} layout="ticket" /> : null}
            <p className="no-print mt-8 text-center">
              <Link href={`/booking-confirmation/${booking.reference}`} className="inline-flex min-h-11 items-center text-sm text-[#6d6d78]">
                {th.ticket.return}
              </Link>
            </p>
          </section>

          {staff ? (
            <StaffDemoActions
              bookingId={staff.bookingId}
              status={staff.status}
              reference={booking.reference}
              category={view.categoryTh}
              service={view.serviceTh}
            />
          ) : null}
        </article>
      </div>
    );
  }
  return (
    <div lang="th" className="ticket-page min-h-dvh bg-white px-5 py-8">
      <article data-testid="ticket-sheet" className="ticket-sheet mx-auto w-full max-w-lg overflow-x-hidden">
        <p className="print-disclaimer slip-legal" data-testid="print-disclaimer">
          {DEMO_NOTICE_TH}
        </p>
        <p data-testid="ticket-status" role="status" className={outcome === "valid" ? "slip-legal" : "mx-auto mt-4 max-w-md rounded-2xl bg-brand-soft px-4 py-3 text-center text-sm font-bold leading-6 text-brand-dark"}>
          {TICKET_STATUS_TH[outcome]}
        </p>

        <Section title={SHEET.personal}>
          <Field label={SHEET.citizenId} value={view.identityNumber || "—"} />
          <Field label={SHEET.firstName} value={view.firstName} />
          <Field label={SHEET.lastName} value={view.lastName} />
        </Section>

        <Section title={SHEET.booking}>
          <Field label={SHEET.province} value={view.provinceTh} />
          <Field label={SHEET.office} value={view.officeTh} />
          <Field label={SHEET.type} value={bookingType} />
        </Section>

        <Section title={SHEET.appointment}>
          <Field label={SHEET.code} value={view.reference} />
          <Field label={SHEET.date} value={view.ticketDate} />
          <Field label={SHEET.time} value={view.ticketTime} />
        </Section>

        <section className="qr-print mt-10">
          {ticketUrl ? <QrCard verificationUrl={ticketUrl} reference={booking.reference} imageSrc={imageSrc} layout="ticket" /> : null}
          <p className="no-print mt-8 text-center">
            <Link href={`/booking-confirmation/${booking.reference}`} className="inline-flex min-h-11 items-center text-sm text-[#6d6d78]">
              {th.ticket.return}
            </Link>
          </p>
        </section>

        {staff ? (
          <StaffDemoActions
            bookingId={staff.bookingId}
            status={staff.status}
            reference={booking.reference}
            category={view.categoryTh}
            service={view.serviceTh}
          />
        ) : null}
      </article>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-[17px] font-bold text-[#1a1a1a]">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-5">
      <p className="text-sm text-[#8b8b96]">{label}</p>
      <p className="mt-1 break-words text-[15px] leading-6 text-[#1a1a1a]">{value}</p>
    </div>
  );
}

const SCAN_SHEET = {
  title: "ใบนัดอิเล็กทรอนิกส์(E-Booking)",
  personal: "ข้อมูลส่วนตัว",
  citizenId: "หมายเลขประจำตัวประชาชน",
  firstName: "ชื่อ",
  lastName: "นามสกุล",
  booking: "ข้อมูลการจอง",
  province: "จังหวัดที่ทำการจอง",
  office: "สำนักงานที่ทำการจอง",
  type: "ประเภทการจอง",
  appointment: "ข้อมูลการนัดหมาย",
  code: "รหัสการจอง",
  date: "วันที่นัด",
  time: "เวลา",
  guidance: "คำแนะนำ",
} as const;

function isPhuketBooking(booking: Pick<PublicBooking, "province" | "provinceTh">) {
  return booking.province.trim().toLowerCase() === "phuket" || booking.provinceTh.trim() === "ภูเก็ต";
}

function scanBookingType(booking: PublicBooking, view: ReturnType<typeof presentTicket>) {
  const foreign = booking.applicantCategory === "foreign";
  const english =
    booking.serviceSlug === "renewal-car"
      ? "RENEW THAI DRIVING LICENSE"
      : booking.serviceSlug === "new-car"
        ? "NEW THAI DRIVING LICENSE"
        : presentTicket(booking, "en").bookingType;
  const label = foreign ? english : view.categoryTh;
  if (!view.applicantShort || label.startsWith(`${view.applicantShort}:`)) return label;
  return `${view.applicantShort}: ${label}`;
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

function ScanSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-[17px] font-bold leading-6 text-[#1a1a1a]">{title}</h2>
      <dl className="m-0 mt-1">{children}</dl>
    </section>
  );
}

function ScanField({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-[#e7e9ee] py-[18px]">
      <dt className="text-[14px] font-normal leading-5 text-[#8b93a3]">{label}</dt>
      <dd className="m-0 mt-1.5 break-words text-[15px] font-normal leading-6 text-[#5c6570]">{value}</dd>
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
