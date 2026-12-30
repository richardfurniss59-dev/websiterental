// WebsiteRental — by SystemsHire (websiterental-site Worker)
// Serves static assets with live server-counted quota, clean routes, SEO files,
// D1-backed /api/preview-quota and /api/enquiry capture, private /api/release,
// and instant Cloudflare Email Routing alerts to richard@systemshire.com and richardfurniss59@gmail.com.
import { EmailMessage } from "cloudflare:email";
import { ALERT_FROM, ALERT_RECIPIENTS, cleanHeader, handleFetch } from "./handler.js";

async function sendAlertEmail(env, { subject, replyTo, text }) {
  if (!env.EMAIL) return { sent: false, reason: "no_binding", delivered: [] };
  const delivered = [];
  const errors = [];
  for (const recipient of ALERT_RECIPIENTS) {
    try {
      const msgId = `<${crypto.randomUUID()}@websiterental.co.nz>`;
      const headers = [
        `From: WebsiteRental Alerts <${ALERT_FROM}>`,
        `To: <${recipient}>`,
        ...(replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? [`Reply-To: ${cleanHeader(replyTo)}`] : []),
        `Subject: ${cleanHeader(subject)}`,
        `Date: ${new Date().toUTCString()}`,
        `Message-ID: ${msgId}`,
        `MIME-Version: 1.0`,
        `Content-Type: text/plain; charset="utf-8"`
      ];
      const raw = `${headers.join("\r\n")}\r\n\r\n${text}\r\n`;
      await env.EMAIL.send(new EmailMessage(ALERT_FROM, recipient, raw));
      delivered.push(recipient);
    } catch (err) {
      errors.push({ recipient, error: String(err?.message || err) });
    }
  }
  return { sent: delivered.length > 0, delivered, errors };
}

export default {
  async fetch(request, env) {
    return handleFetch(request, env, { sendEmail: sendAlertEmail });
  }
};
