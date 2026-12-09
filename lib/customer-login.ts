import { normalizeIdentityNumber } from "@/lib/booking/identity";

const CUSTOMER_LOGIN_DOMAIN = "smartdlt.demo";
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{1,30}$/;

export function customerLoginEmail(username: string) {
  const value = username.trim().toLowerCase();
  if (!value) return null;
  const email = value.includes("@") ? value : `${value}@${CUSTOMER_LOGIN_DOMAIN}`;
  const [local, domain] = email.split("@");
  if (!local || domain !== CUSTOMER_LOGIN_DOMAIN || !USERNAME_PATTERN.test(local)) return null;
  return email;
}

export function parseCustomerClaims(appMetadata: unknown) {
  if (!appMetadata || typeof appMetadata !== "object") return null;
  const meta = appMetadata as Record<string, unknown>;
  if (meta.kind !== "customer") return null;
  if (meta.role === "staff" || meta.role === "admin") return null;
  const identityNumber = typeof meta.identity_number === "string" ? normalizeIdentityNumber(meta.identity_number) : null;
  const username = typeof meta.username === "string" ? meta.username.trim().toLowerCase() : "";
  const displayName = typeof meta.display_name === "string" ? meta.display_name.trim() : "";
  if (!identityNumber || !USERNAME_PATTERN.test(username) || displayName.length < 2) return null;
  return { identityNumber, username, displayName };
}
