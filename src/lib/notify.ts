export type NotifyResult = {
  ok: boolean;
  channel: "webhook" | "log";
  error?: string;
};

export async function sendSms(
  phone: string,
  message: string,
): Promise<NotifyResult> {
  const url = process.env.SMS_WEBHOOK_URL;
  if (!url) {
    console.log(`[notify:sms] ${phone}: ${message}`);
    return { ok: true, channel: "log" };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.SMS_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({ to: phone, message }),
    });
    return res.ok
      ? { ok: true, channel: "webhook" }
      : { ok: false, channel: "webhook", error: `status_${res.status}` };
  } catch (error) {
    console.error("[notify:sms] failed", error);
    return { ok: false, channel: "webhook", error: "network" };
  }
}

export async function sendEmail(
  to: string,
  subject: string,
  message: string,
): Promise<NotifyResult> {
  const url = process.env.EMAIL_WEBHOOK_URL;
  if (!url) {
    console.log(`[notify:email] ${to} / ${subject}: ${message}`);
    return { ok: true, channel: "log" };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.EMAIL_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${process.env.EMAIL_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({ to, subject, message }),
    });
    return res.ok
      ? { ok: true, channel: "webhook" }
      : { ok: false, channel: "webhook", error: `status_${res.status}` };
  } catch (error) {
    console.error("[notify:email] failed", error);
    return { ok: false, channel: "webhook", error: "network" };
  }
}

export async function sendWhatsApp(
  phone: string,
  message: string,
): Promise<NotifyResult> {
  const url = process.env.WHATSAPP_WEBHOOK_URL;
  if (!url) {
    console.log(`[notify:whatsapp] ${phone}: ${message}`);
    return { ok: true, channel: "log" };
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.WHATSAPP_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${process.env.WHATSAPP_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({ to: phone, message }),
    });
    return res.ok
      ? { ok: true, channel: "webhook" }
      : { ok: false, channel: "webhook", error: `status_${res.status}` };
  } catch (error) {
    console.error("[notify:whatsapp] failed", error);
    return { ok: false, channel: "webhook", error: "network" };
  }
}
