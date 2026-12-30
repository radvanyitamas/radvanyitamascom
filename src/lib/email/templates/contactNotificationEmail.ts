import { escapeHtml } from "../escapeHtml";
import type { EmailContent } from "../emailContent";

export interface ContactNotificationEmailInput {
  name: string;
  email: string;
  message: string;
}

export function buildContactNotificationEmail({
  name,
  email,
  message,
}: ContactNotificationEmailInput): EmailContent {
  const subject = `Weblap Készítés megkeresés - ${name}`;
  const text = [
    "Új megkeresés érkezett a radvanyitamas.hu kapcsolati űrlapjáról.",
    "",
    `Név: ${name}`,
    `E-mail: ${email}`,
    "",
    "Üzenet:",
    message,
    "",
    "Erre az e-mailre válaszolva közvetlenül a megkeresőnek írsz.",
  ].join("\n");

  const html = `
    <!doctype html>
    <html lang="hu">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${escapeHtml(subject)}</title>
      </head>
      <body style="margin:0; padding:0; background:#ffffff; font-family:Arial, Helvetica, sans-serif; color:#171512;">
        <div style="display:none; max-height:0; overflow:hidden; opacity:0;">
          Új megkeresés érkezett ${escapeHtml(name)} részéről a radvanyitamas.hu oldalról.
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#ffffff;">
          <tr>
            <td align="center" style="padding:36px 16px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:640px; background:#ffffff;">
                <tr>
                  <td style="height:6px; background:#f06423; font-size:0; line-height:0;">&nbsp;</td>
                </tr>
                <tr>
                  <td style="padding:34px 42px 0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:34px; line-height:1; font-weight:800; letter-spacing:-1px;">
                          RT<span style="color:#f06423;">.</span>
                        </td>
                        <td align="right">
                          <span style="display:inline-block; padding:9px 14px; border:1px solid #ddd6c9; border-radius:999px; font-size:11px; font-weight:800; letter-spacing:1.8px; color:#171512;">
                            ÚJ MEGKERESÉS
                          </span>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:38px 0 12px; font-size:12px; font-weight:800; letter-spacing:2.4px; color:#f06423;">
                      KAPCSOLATI ŰRLAP · RADVANYITAMAS.HU
                    </p>
                    <h1 style="margin:0; font-size:44px; line-height:1.04; letter-spacing:-1.5px; font-weight:800;">
                      Van egy új<br />megkeresésed<span style="color:#f06423;">.</span>
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 42px 0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #e3ded4; border-bottom:1px solid #e3ded4;">
                      <tr>
                        <td width="50%" valign="top" style="padding:22px 18px 22px 0;">
                          <p style="margin:0 0 7px; font-size:11px; font-weight:800; letter-spacing:2px; color:#8b8376;">NÉV</p>
                          <p style="margin:0; font-size:19px; line-height:1.35; font-weight:800;">${escapeHtml(name)}</p>
                        </td>
                        <td width="50%" valign="top" style="padding:22px 0 22px 18px; border-left:1px solid #e3ded4;">
                          <p style="margin:0 0 7px; font-size:11px; font-weight:800; letter-spacing:2px; color:#8b8376;">E-MAIL</p>
                          <p style="margin:0; font-size:16px; line-height:1.45; word-break:break-word;">
                            <a href="mailto:${escapeHtml(email)}" style="color:#171512; text-decoration:underline; text-decoration-color:#f06423; text-underline-offset:3px;">${escapeHtml(email)}</a>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 42px 0;">
                    <p style="margin:0 0 12px; font-size:11px; font-weight:800; letter-spacing:2px; color:#8b8376;">ÜZENET</p>
                    <div style="white-space:pre-wrap; padding:24px; background:#ffffff; border:1px solid #e7e1d5; border-radius:22px; font-size:17px; line-height:1.68;">${escapeHtml(message)}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 42px 38px;">
                    <a href="https://radvanyitamas.hu/admin-inquiries?status=new" style="display:inline-block; padding:15px 24px; background:#171512; color:#ffffff; border-radius:999px; font-size:16px; font-weight:800; text-decoration:none;">
                      Megnyitás az adminban&nbsp; <span style="color:#f06423;">↗</span>
                    </a>
                    <p style="margin:20px 0 0; font-size:14px; line-height:1.55; color:#776d5d;">
                      Az adminban válaszolva a megkeresés feldolgozott státuszt kap. Erre az e-mailre válaszolva közvetlenül a megkeresőnek írsz.
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0; font-size:13px; color:#8b8376;">
                Radványi Tamás · Webfejlesztés · radvanyitamas.hu
              </p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return { subject, text, html };
}
