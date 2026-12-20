import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { getSiteUrl } from "@/lib/site";

export type PaymentMode = "mock" | "live" | "unconfigured";

export function paymentMode(): PaymentMode {
  const configured = Boolean(
    process.env.PAYMENT_PROVIDER_URL && process.env.PAYMENT_API_KEY,
  );
  if (configured) return "live";
  if ((process.env.PAYMENTS_MODE ?? "").toLowerCase() === "mock") return "mock";
  if (process.env.NODE_ENV !== "production") return "mock";
  return "unconfigured";
}

export function newPaymentReference() {
  return `INZU-${randomUUID()}`;
}

export type PaymentInitiation = {
  reference: string;
  mode: PaymentMode;
  status: "pending";
  providerReference?: string;
};

export async function initiatePayment(input: {
  reference: string;
  phone: string;
  amountRwf: number;
  paymentMethod: "mtn_momo" | "airtel_money";
  description: string;
  listingId: string;
}): Promise<PaymentInitiation> {
  const mode = paymentMode();
  if (mode === "mock") {
    return {
      reference: input.reference,
      mode,
      status: "pending",
      providerReference: `MOCK-${randomUUID()}`,
    };
  }
  if (mode === "unconfigured") {
    throw new PaymentNotConfiguredError();
  }

  const response = await fetch(process.env.PAYMENT_PROVIDER_URL!, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.PAYMENT_API_KEY}`,
    },
    body: JSON.stringify({
      amount: input.amountRwf,
      currency: "RWF",
      phone_number: input.phone,
      network: input.paymentMethod === "airtel_money" ? "AIRTEL" : "MTN",
      reference: input.reference,
      description: input.description,
      callback_url: `${getSiteUrl()}/api/payments/webhook`,
      metadata: { listingId: input.listingId },
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    id?: string;
    reference?: string;
    status?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new PaymentProviderError(
      data.message ?? `provider_${response.status}`,
    );
  }

  return {
    reference: input.reference,
    mode,
    status: "pending",
    providerReference: String(data.id ?? data.reference ?? input.reference),
  };
}

export class PaymentNotConfiguredError extends Error {
  constructor() {
    super("payments_not_configured");
  }
}

export class PaymentProviderError extends Error {}

export function verifyPaymentSignature(
  rawBody: string,
  signature: string | null,
): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const provided = signature.trim().toLowerCase();
  if (provided.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  } catch {
    return false;
  }
}

export function isSuccessfulStatus(status: string): boolean {
  return ["success", "successful", "completed", "paid", "succeeded"].includes(
    status.toLowerCase(),
  );
}

export function isFailedStatus(status: string): boolean {
  return ["failed", "error", "cancelled", "canceled", "rejected"].includes(
    status.toLowerCase(),
  );
}
