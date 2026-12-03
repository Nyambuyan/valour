import "server-only";
import type { Locale } from "@/types";
import type { EmailMessage } from "./send";

/**
 * Bilingual transactional email templates in the Valour style: warm paper
 * background, black pill button, monospace footer.
 */

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function layout(opts: { heading: string; body: string; cta?: { label: string; url: string }; footnote: string }) {
  const cta = opts.cta
    ? `<p style="margin:32px 0"><a href="${escapeHtml(opts.cta.url)}" style="display:inline-block;padding:16px 30px;border-radius:999px;background:#0E0E0E;color:#F5F5F3;text-decoration:none;font:600 11px/1 Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase">${escapeHtml(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#F5F5F3;color:#0E0E0E;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:48px 20px">
<table role="presentation" width="100%" style="max-width:520px"><tr><td>
<p style="margin:0 0 40px;font:600 13px/1 Arial,sans-serif;letter-spacing:.32em">VALOUR</p>
<h1 style="margin:0 0 18px;font:400 34px/1.1 Georgia,serif">${escapeHtml(opts.heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.65;color:#4A4A47">${escapeHtml(opts.body)}</p>
${cta}
<p style="margin:40px 0 0;padding-top:20px;border-top:1px solid rgba(14,14,14,.1);font:11px/1.7 'Courier New',monospace;letter-spacing:.06em;text-transform:uppercase;color:#6B6B68">${escapeHtml(opts.footnote)}<br>Valour® — Ulaanbaatar</p>
</td></tr></table></td></tr></table></body></html>`;
}

function build(to: string, subject: string, heading: string, body: string, footnote: string, cta?: { label: string; url: string }): EmailMessage {
  return {
    to,
    subject,
    html: layout({ heading, body, cta, footnote }),
    text: [heading, "", body, cta ? `\n${cta.label}: ${cta.url}` : "", "", footnote].join("\n"),
  };
}

/** The 6-digit sign-up code. No link: the code is typed on the site. */
export function verificationCodeEmail(to: string, code: string, locale: Locale): EmailMessage {
  return locale === "mn"
    ? build(to, `Таны баталгаажуулах код: ${code}`, code, "Valour-д тавтай морил. Бүртгэлээ идэвхжүүлэхийн тулд энэ 6 оронтой кодыг сайтад оруулна уу. Хэрэв та бүртгүүлээгүй бол энэ и-мэйлийг үл тоомсорлоно уу.", "Код 15 минутын дараа хүчингүй болно.")
    : build(to, `Your Valour code: ${code}`, code, "Welcome to Valour. Enter this 6-digit code on the site to confirm your email and open your account. If you didn’t sign up, you can ignore this email.", "This code expires in 15 minutes.");
}

export function passwordResetEmail(to: string, url: string, locale: Locale): EmailMessage {
  return locale === "mn"
    ? build(to, "Нууц үг сэргээх", "Нууц үгээ шинэчлэх.", "Таны бүртгэлийн нууц үгийг сэргээх хүсэлт ирлээ. Хэрэв та хүсээгүй бол энэ и-мэйлийг үл тоомсорлоно уу.", "Холбоос 1 цагийн дараа хүчингүй болно.", { label: "Нууц үг шинэчлэх", url })
    : build(to, "Reset your password", "Reset your password.", "We received a request to reset the password on your Valour account. If it wasn’t you, you can ignore this email.", "This link expires in 1 hour.", { label: "Choose a new password", url });
}

export function passwordChangedEmail(to: string, locale: Locale): EmailMessage {
  return locale === "mn"
    ? build(to, "Нууц үг солигдлоо", "Нууц үг солигдлоо.", "Таны нууц үг амжилттай солигдож, бусад төхөөрөмж дээрх нэвтрэлтүүд гарлаа. Хэрэв та өөрөө солиогүй бол бидэнтэй яаралтай холбогдоно уу.", "Аюулгүй байдлын мэдэгдэл.")
    : build(to, "Your password was changed", "Your password was changed.", "Your Valour password was just changed and every other device was signed out. If this wasn’t you, contact us right away.", "Security notice.");
}

export function welcomeEmail(to: string, name: string | null, locale: Locale): EmailMessage {
  const who = name ? `, ${name}` : "";
  return locale === "mn"
    ? build(to, "Valour-д тавтай морил", `Тавтай морил${who}.`, "Та одоо захиалгаа хянах, хаягаа хадгалах, шинэ drop-ийн мэдээг хамгийн түрүүнд авах боломжтой.", "Зориг, зөв өмсөхөд.")
    : build(to, "Welcome to Valour", `Welcome${who}.`, "You can now track orders, save addresses and hear about new drops first.", "Courage, worn well.");
}
