import { route } from "@/lib/api";
import { requireCustomer } from "@/lib/auth";
import { json } from "@/lib/http";

export const GET = route(async () => {
  const customer = await requireCustomer();
  return json({ displayName: customer.displayName, username: customer.username });
});
