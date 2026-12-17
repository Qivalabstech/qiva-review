import "server-only";

// Sends a Save the Table alert through the WhatsApp Cloud API, if configured.
export async function sendTableAlert(to: string, tableLabel: string, details: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_ALERT_TEMPLATE;
  if (!token || !phoneId || !template) return { sent: false, reason: "not_configured" };
  const digits = to.replace(/\D/g, "");
  if (digits.length < 10) return { sent: false, reason: "bad_number" };
  const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: digits,
      type: "template",
      template: {
        name: template,
        language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: tableLabel.slice(0, 60) },
              { type: "text", text: details.slice(0, 500) || "Guest asked for the manager" },
            ],
          },
        ],
      },
    }),
  });
  return { sent: res.ok, reason: res.ok ? "ok" : "api_" + res.status };
}
