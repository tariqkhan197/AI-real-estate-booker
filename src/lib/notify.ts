type BookingEmail = {
  propertyTitle: string;
  customerName: string;
  customerPhone: string;
  preferredDate: string;
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Emails the site owner when a viewing is booked (via Resend's REST API).
 * Never throws: a failed email must not undo a booking that is already saved.
 */
export async function sendBookingEmail(b: BookingEmail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.BOOKING_NOTIFY_EMAIL;

  if (!apiKey || !to) {
    console.warn(
      "[notify] RESEND_API_KEY or BOOKING_NOTIFY_EMAIL not set: skipping booking email.",
    );
    return;
  }

  const from = process.env.BOOKING_FROM_EMAIL || "Noor Estates <onboarding@resend.dev>";
  const phoneDigits = b.customerPhone.replace(/[^\d+]/g, "");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#0f1115">
      <h2 style="margin:0 0 12px">New viewing request</h2>
      <table style="width:100%;border-collapse:collapse;font-size:15px">
        <tr><td style="padding:6px 0;color:#666">Property</td><td><b>${esc(b.propertyTitle)}</b></td></tr>
        <tr><td style="padding:6px 0;color:#666">Name</td><td>${esc(b.customerName)}</td></tr>
        <tr><td style="padding:6px 0;color:#666">Phone</td><td><a href="tel:${esc(phoneDigits)}">${esc(b.customerPhone)}</a></td></tr>
        <tr><td style="padding:6px 0;color:#666">Preferred date</td><td>${esc(b.preferredDate)}</td></tr>
      </table>
      <p style="color:#666;font-size:13px;margin-top:16px">Status: pending. Please call the customer to confirm the time.</p>
    </div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `New viewing request: ${b.propertyTitle}`.slice(0, 200),
        html,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      console.error("[notify] Resend error:", res.status, await res.text());
    }
  } catch (err) {
    console.error("[notify] Failed to send booking email:", err);
  }
}