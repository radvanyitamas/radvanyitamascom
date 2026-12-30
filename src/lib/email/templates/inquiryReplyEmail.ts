import { escapeHtml } from "../escapeHtml";
import type { EmailContent } from "../emailContent";

export interface InquiryReplyEmailInput {
  name: string;
  message: string;
}

export function buildInquiryReplyEmail({
  name,
  message: replyMessage,
}: InquiryReplyEmailInput): EmailContent {
  const subject = `Re: Weblap Készítés megkeresés - ${name}`;
  const firstName = name.trim().split(/\s+/)[0] || name;

  const text = [
    `Szia ${firstName}!`,
    "",
    replyMessage,
    "",
    "Üdvözlettel:",
    "Radványi Tamás",
    "kapcsolat@radvanyitamas.hu",
    "radvanyitamas.hu",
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
                            WEBDESIGN &amp; CODE
                          </span>
                        </td>
                      </tr>
                    </table>
                    <p style="margin:38px 0 12px; font-size:12px; font-weight:800; letter-spacing:2.4px; color:#f06423;">
                      VÁLASZ A MEGKERESÉSEDRE
                    </p>
                    <h1 style="margin:0; font-size:44px; line-height:1.04; letter-spacing:-1.5px; font-weight:800;">
                      Szia ${escapeHtml(firstName)}<span style="color:#f06423;">!</span>
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 42px 0;">
                    <div style="height:1px; background:#e3ded4;"></div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 42px 38px;">
                    <div style="white-space:pre-wrap; font-size:17px; line-height:1.72;">${escapeHtml(replyMessage)}</div>
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:36px; border-top:1px solid #e3ded4;">
                      <tr>
                        <td style="padding-top:24px;">
                          <p style="margin:0; font-size:15px; line-height:1.6; color:#776d5d;">Üdvözlettel:</p>
                          <p style="margin:4px 0 0; font-size:19px; line-height:1.35; font-weight:800;">Radványi Tamás</p>
                          <p style="margin:3px 0 0; font-size:15px; line-height:1.5;">
                            Webfejlesztés · <a href="https://radvanyitamas.hu" style="color:#171512; text-decoration:underline; text-decoration-color:#f06423; text-underline-offset:3px;">radvanyitamas.hu</a>
                          </p>
                          <p style="margin:3px 0 0; font-size:15px; line-height:1.5;">
                            <a href="mailto:kapcsolat@radvanyitamas.hu" style="color:#171512; text-decoration:underline; text-decoration-color:#f06423; text-underline-offset:3px;">kapcsolat@radvanyitamas.hu</a>
                          </p>
                        </td>
                        <td align="right" valign="bottom" style="padding-top:24px;">
                          <span style="display:inline-block; padding:11px 16px; border-radius:999px; background:#171512; color:#ffffff; font-size:13px; font-weight:800;">
                            RT<span style="color:#f06423;">.</span>
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0; font-size:13px; color:#8b8376;">
                Erre az e-mailre válaszolva folytathatjuk a beszélgetést.
              </p>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return { subject, text, html };
}

export interface PlainTextEmailContent {
  subject: string;
  text: string;
}

/**
 * Apple címekre szánt egyszerű szöveges változat.
 * Nincs benne HTML, link, követőképpont vagy marketing jellegű fejléc,
 * mert az iCloud ezekre különösen érzékenyen reagálhat.
 */
export function buildPlainTextInquiryReplyEmail({
  name,
  message: replyMessage,
}: InquiryReplyEmailInput): PlainTextEmailContent {
  const firstName = name.trim().split(/\s+/)[0] || name;

  return {
    subject: "Válasz a megkeresésedre",
    text: [
      `Szia ${firstName}!`,
      "",
      replyMessage,
      "",
      "Üdvözlettel:",
      "Radványi Tamás",
    ].join("\n"),
  };
}

