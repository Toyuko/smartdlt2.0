import { describe, expect, it } from "vitest";
import { buildConfirmationUrl, buildReferenceSlipUrl, buildVerificationUrl, isReference, parseScanPayload, resolveTicketOrigin, ticketScanOrigins } from "@/lib/booking/codes";
import { createDemoBooking, type BookingWriter } from "@/lib/booking/create-booking";
import { decideVerificationOutcome } from "@/lib/booking/outcomes";
import { toPublicBooking, type PublicBooking } from "@/lib/booking/public-view";
import { generateReference, generateToken, hashToken } from "@/lib/booking/token-core";
import { formatIdentityNumber, normalizeIdentityNumber } from "@/lib/booking/identity";
import { bookingRequestSchema } from "@/lib/booking/validation";
import { HttpError } from "@/lib/http";
import { formatLongDate } from "@/lib/time";
import { DEMO_NOTICE, DEMO_QR_NOTICE } from "@/lib/demo-notice";

const booking: PublicBooking = {
  id: "11111111-1111-4111-8111-111111111111",
  reference: "VD-TEST-BOOK",
  status: "confirmed",
  applicantDisplayName: "Sample Visitor",
  identityNumber: "1103700123458",
  vehicleCategory: "car",
  officeName: "SmartDLT2.0 Riverside Demo",
  officeNameTh: "SmartDLT2.0 สาขาสาธิตริมน้ำ",
  province: "Chiang Mai",
  provinceTh: "เชียงใหม่",
  demoLabel: "Demo location — not an official DLT office",
  serviceName: "Renewal demonstration — car",
  serviceNameTh: "สาธิตการต่ออายุ",
  serviceSlug: "renewal-car",
  category: "thai-renewal",
  categoryLabel: "Thai Driving Licence Renewal",
  categoryLabelTh: "ต่ออายุใบอนุญาตขับขี่ไทย",
  applicantCategory: "thai",
  answers: {},
  guidance: null,
  startsAt: "2026-10-29T01:00:00.000Z",
  endsAt: "2026-10-29T02:00:00.000Z",
};

const request = {
  officeId: "11111111-1111-4111-8111-111111111111",
  serviceId: "22222222-2222-4222-8222-222222222222",
  vehicleCategory: "car",
  applicantDisplayName: "Sample Visitor",
  identityNumber: "1103700123458",
  contactEmail: "visitor@example.com",
  contactPhone: "",
  notes: "",
  timeSlotId: "33333333-3333-4333-8333-333333333333",
  acceptDisclaimer: true,
  idempotencyKey: "44444444-4444-4444-8444-444444444444",
  applicantCategory: "thai",
  categorySlug: "",
  answers: {},
};

function writer(overrides: Partial<BookingWriter> = {}): BookingWriter {
  return {
    consumeRateLimit: async () => true,
    loadContext: async () => ({
      officeSlug: "riverside",
      officeActive: true,
      serviceSlug: "renewal-car",
      serviceActive: true,
      requiresVehicle: true,
      category: null,
    }),
    reserve: async () => ({ idempotent: false, id: booking.id, reference: booking.reference, status: "confirmed" }),
    getPublicById: async () => booking,
    ...overrides,
  };
}

describe("demo booking rules", () => {
  it("keeps the required English demonstration wording", () => {
    expect(DEMO_NOTICE).toBe(
      "DEMONSTRATION SYSTEM — NOT AN OFFICIAL DLT SERVICE. Appointments and QR codes are for demonstration and testing only and are not valid for government services.",
    );
    expect(DEMO_QR_NOTICE).toBe("DEMO QR — NOT VALID FOR OFFICIAL DLT CHECK-IN.");
  });

  it("rejects identity-number shaped input and missing consent", () => {
    const parsed = bookingRequestSchema.safeParse({
      ...request,
      applicantDisplayName: "1103700123456",
      acceptDisclaimer: false,
    });
    expect(parsed.success).toBe(false);
  });

  it("accepts a Thai national ID or a passport number", () => {
    expect(normalizeIdentityNumber("1-1037-00123-45-8")).toBe("1103700123458");
    expect(formatIdentityNumber("1103700123458")).toBe("1-1037-00123-45-8");
    expect(normalizeIdentityNumber("hn755235")).toBe("HN755235");
    expect(normalizeIdentityNumber("PFRA19FI38170")).toBe("PFRA19FI38170");
    expect(normalizeIdentityNumber("1103700123456")).toBeNull();
    expect(bookingRequestSchema.safeParse({ ...request, identityNumber: "HN755235" }).success).toBe(true);
    expect(bookingRequestSchema.safeParse({ ...request, identityNumber: "" }).success).toBe(false);
    expect(bookingRequestSchema.safeParse({ ...request, identityNumber: "1103700123456" }).success).toBe(false);
  });

  it("formats 29 October 2026 in the Buddhist era for Thai", () => {
    expect(formatLongDate("2026-10-29T01:00:00.000Z", "th")).toContain("2569");
    expect(formatLongDate("2026-10-29T01:00:00.000Z", "en")).toContain("2026");
  });

  it("puts only an opaque verification URL in the QR payload", async () => {
    const result = await createDemoBooking(writer(), request, { keyHash: "ip", origin: "https://demo.example" });
    expect(result.verificationUrl).toMatch(/^https:\/\/demo\.example\/e-booking\/[^/?#]+$/);
    expect(result.verificationUrl).not.toContain("visitor@example.com");
    expect(result.verificationUrl).not.toContain("Sample");
    expect(result.verificationUrl).not.toContain("1103700123458");
    expect(result.booking).not.toHaveProperty("contactEmail");
    expect(toPublicBooking(booking)).not.toHaveProperty("notes");
  });

  it("does not return a second token for an idempotent replay", async () => {
    const result = await createDemoBooking(
      writer({ reserve: async () => ({ idempotent: true, id: booking.id, reference: "VD-TEST-BOOK", status: "confirmed" }) }),
      request,
      { keyHash: "ip", origin: "https://demo.example" },
    );
    expect(result.token).toBeNull();
    expect(result.verificationUrl).toBeNull();
  });

  it("rate limits booking creation", async () => {
    await expect(
      createDemoBooking(writer({ consumeRateLimit: async () => false }), request, { keyHash: "ip", origin: "https://demo.example" }),
    ).rejects.toMatchObject({ status: 429, code: "rate_limited" });
  });

  it("keeps the public booking cap unless a caller supplies a desk limit", async () => {
    const calls: Array<[string, string, number, number]> = [];
    const limited = writer({
      consumeRateLimit: async (bucket, keyHash, limit, windowSeconds) => {
        calls.push([bucket, keyHash, limit, windowSeconds]);
        return true;
      },
    });
    await createDemoBooking(limited, request, { keyHash: "ip", origin: "https://demo.example" });
    await createDemoBooking(limited, request, {
      keyHash: "staff-user",
      origin: "https://demo.example",
      rateLimit: { bucket: "staff_quick_signup", limit: 120, windowSeconds: 3600 },
    });
    expect(calls).toEqual([
      ["booking_create", "ip", 8, 3600],
      ["staff_quick_signup", "staff-user", 120, 3600],
    ]);
  });

  it("creates unguessable references and token hashes", () => {
    const token = generateToken();
    expect(token.length).toBeGreaterThanOrEqual(32);
    expect(hashToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashToken(token)).not.toBe(token);
    const reference = generateReference(new Date("2026-10-29T12:00:00+07:00"));
    expect(reference).toMatch(/^W20261029\d{6}[A-Z]{3}$/);
    expect(isReference(reference)).toBe(true);
    expect(isReference("VD-SAMP-CONF")).toBe(true);
  });

  it("builds ticket links from the deployment origin", () => {
    const previous = process.env.APP_BASE_URL;
    try {
      process.env.APP_BASE_URL = "https://thaidltsystem.vercel.app/";
      expect(resolveTicketOrigin({ get: () => "localhost:3000" })).toBe("https://thaidltsystem.vercel.app");
      delete process.env.APP_BASE_URL;
      expect(
        resolveTicketOrigin({
          get: (name) => (name === "x-forwarded-proto" ? "https" : name === "host" ? "preview.example" : null),
        }),
      ).toBe("https://preview.example");
    } finally {
      if (previous === undefined) delete process.env.APP_BASE_URL;
      else process.env.APP_BASE_URL = previous;
    }
  });

  it("accepts only this application's verification URL", () => {
    const token = "a".repeat(32);
    const url = buildVerificationUrl("https://demo.example", token);
    expect(parseScanPayload(url, ["https://demo.example"])).toEqual({ type: "token", token });
    expect(parseScanPayload(`https://demo.example/demo-ticket/${token}`, ["https://demo.example"])).toEqual({ type: "token", token });
    expect(parseScanPayload(`https://demo.example/v/${token}`, ["https://demo.example"])).toEqual({ type: "token", token });
    expect(parseScanPayload("https://evil.example/e-booking/" + token, ["https://demo.example"]).type).toBe("rejected");
    expect(parseScanPayload("https://evil.example/demo-ticket/" + token, ["https://demo.example"]).type).toBe("rejected");
    expect(parseScanPayload("https://evil.example/v/" + token, ["https://demo.example"]).type).toBe("rejected");
    expect(parseScanPayload("VD-SAMP-CONF", ["https://demo.example"])).toEqual({ type: "reference", reference: "VD-SAMP-CONF" });
    expect(parseScanPayload("w20261029113827aqd", ["https://demo.example"])).toEqual({
      type: "reference",
      reference: "W20261029113827AQD",
    });
    expect(parseScanPayload(buildReferenceSlipUrl("https://demo.example", "W20261029113827AQD"), ["https://demo.example"])).toEqual({
      type: "reference",
      reference: "W20261029113827AQD",
    });
    expect(parseScanPayload(buildConfirmationUrl("https://demo.example", "W20261029113827AQD"), ["https://demo.example"])).toEqual({
      type: "reference",
      reference: "W20261029113827AQD",
    });
    expect(parseScanPayload(`${url}?email=a@example.com`, ["https://demo.example"]).type).toBe("rejected");
  });

  it("accepts new tickets and tickets issued on the previous host", () => {
    const token = "b".repeat(32);
    const origins = ticketScanOrigins("https://thaidltsystem.vercel.app");
    expect(parseScanPayload(buildVerificationUrl("https://thaidltsystem.vercel.app", token), origins)).toEqual({
      type: "token",
      token,
    });
    expect(parseScanPayload(buildVerificationUrl("https://smartdlt2.vercel.app", token), origins)).toEqual({
      type: "token",
      token,
    });
    expect(parseScanPayload(buildVerificationUrl("https://evil.example", token), origins).type).toBe("rejected");
  });

  it("describes appointment state without treating a finished visit as still valid", () => {
    expect(decideVerificationOutcome({ status: "confirmed", endsAt: "2999-01-01T00:00:00.000Z", now: new Date("2026-01-01") })).toBe("valid");
    expect(decideVerificationOutcome({ status: "confirmed", endsAt: "2020-01-01T00:00:00.000Z", now: new Date("2026-01-01") })).toBe("expired");
    expect(decideVerificationOutcome({ status: "checked_in", endsAt: "2999-01-01T00:00:00.000Z" })).toBe("already_checked_in");
    expect(decideVerificationOutcome({ status: "cancelled", endsAt: "2999-01-01T00:00:00.000Z" })).toBe("cancelled");
    expect(decideVerificationOutcome({ status: "completed", endsAt: "2999-01-01T00:00:00.000Z" })).toBe("completed");
  });

  it("maps validation failures to field codes", async () => {
    await expect(createDemoBooking(writer(), { ...request, applicantDisplayName: "A" }, { keyHash: "ip", origin: "https://demo.example" })).rejects.toBeInstanceOf(HttpError);
  });
});
