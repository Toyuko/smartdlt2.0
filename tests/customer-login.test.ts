import { describe, expect, it } from "vitest";
import { customerLoginEmail, parseCustomerClaims } from "@/lib/customer-login";

const customer = {
  kind: "customer",
  username: "mohamed.vall",
  identity_number: "B02633058",
  display_name: "Mohamed Salem Ahmed Vall",
};

describe("customer login", () => {
  it("turns a username into the customer sign-in email", () => {
    expect(customerLoginEmail("  Mohamed.Vall ")).toBe("mohamed.vall@smartdlt.demo");
    expect(customerLoginEmail("mohamed.vall@smartdlt.demo")).toBe("mohamed.vall@smartdlt.demo");
    expect(customerLoginEmail("staff@example.com")).toBeNull();
    expect(customerLoginEmail("a")).toBeNull();
  });

  it("accepts a customer claim and rejects staff metadata", () => {
    expect(parseCustomerClaims(customer)).toEqual({
      identityNumber: "B02633058",
      username: "mohamed.vall",
      displayName: "Mohamed Salem Ahmed Vall",
    });
    expect(parseCustomerClaims({ ...customer, role: "staff" })).toBeNull();
    expect(parseCustomerClaims({ ...customer, kind: "staff" })).toBeNull();
    expect(parseCustomerClaims({ ...customer, identity_number: "nope" })).toBeNull();
  });
});
