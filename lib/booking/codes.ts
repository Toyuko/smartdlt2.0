export const REFERENCE_PATTERN = /^(?:VD-[A-Z2-9]{4}-[A-Z2-9]{4}|W\d{13,14}[A-Z]{3})$/;

export function isReference(value: string) {
  return REFERENCE_PATTERN.test(value);
}

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,128}$/;

export function isTicketToken(value: string) {
  return TOKEN_PATTERN.test(value);
}

export const TICKET_PATH = "e-booking";

export function buildVerificationUrl(origin: string, token: string) {
  const base = origin.endsWith("/") ? origin : `${origin}/`;
  const url = new URL(`${TICKET_PATH}/${encodeURIComponent(token)}`, base);
  url.search = "";
  url.hash = "";
  return url.toString();
}

export function buildReferenceSlipUrl(origin: string, reference: string) {
  const base = origin.endsWith("/") ? origin : `${origin}/`;
  const url = new URL(`${TICKET_PATH}/r/${encodeURIComponent(reference)}`, base);
  url.search = "";
  url.hash = "";
  return url.toString();
}

export function buildConfirmationUrl(origin: string, reference: string) {
  const base = origin.endsWith("/") ? origin : `${origin}/`;
  const url = new URL(`booking-confirmation/${encodeURIComponent(reference)}`, base);
  url.search = "";
  url.hash = "";
  return url.toString();
}

export const CURRENT_TICKET_ORIGIN = "https://thaidltsystem.vercel.app";
export const PREVIOUS_TICKET_ORIGIN = "https://smartdlt2.vercel.app";

export function resolveTicketOrigin(headerList: { get(name: string): string | null }) {
  const configured = process.env.APP_BASE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const proto = headerList.get("x-forwarded-proto") ?? "https";
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (!host) return "";
  return `${proto}://${host}`;
}

export function ticketScanOrigins(currentOrigin: string) {
  return [...new Set([currentOrigin, CURRENT_TICKET_ORIGIN, PREVIOUS_TICKET_ORIGIN].filter(Boolean))];
}

export function parseScanPayload(raw: string, allowedOrigins: string[]) {
  const value = raw.trim();
  const reference = value.toUpperCase();
  if (isReference(reference)) {
    return { type: "reference" as const, reference };
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { type: "rejected" as const };
  }
  const origins = new Set(
    allowedOrigins
      .map((origin) => {
        try {
          return new URL(origin).origin;
        } catch {
          return null;
        }
      })
      .filter((origin): origin is string => Boolean(origin)),
  );
  if (!origins.has(url.origin) || url.search || url.hash) {
    return { type: "rejected" as const };
  }
  const referenceSlip = url.pathname.match(/^\/(?:e-booking\/r|booking-confirmation)\/([^/]+)$/);
  if (referenceSlip?.[1]) {
    const reference = decodeURIComponent(referenceSlip[1]).toUpperCase();
    if (isReference(reference)) return { type: "reference" as const, reference };
    return { type: "rejected" as const };
  }
  const match = url.pathname.match(/^\/(?:e-booking|demo-ticket|v)\/([^/]+)$/);
  if (!match?.[1]) return { type: "rejected" as const };
  const token = decodeURIComponent(match[1]);
  if (token.length < 20 || token.length > 128) return { type: "rejected" as const };
  return { type: "token" as const, token };
}
