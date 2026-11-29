import { getAppName, getClientUrl } from "../../config/env.js";

const escapeHtml = (value: string) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const renderEmail = ({
  title,
  heading,
  message,
  buttonText,
  link,
  expiry,
  footer,
}) => {
  const appName = getAppName();
  const safeLink = escapeHtml(link);
  const safeHeading = escapeHtml(heading);
  const safeMessage = escapeHtml(message);
  const safeButton = escapeHtml(buttonText);
  const safeExpiry = escapeHtml(expiry);
  const safeFooter = escapeHtml(footer);

  return {
    subject: title,
    text: [
      `${heading}`,
      "",
      message,
      "",
      `${buttonText}: ${link}`,
      "",
      expiry,
      footer,
      "",
      `— ${appName}`,
    ].join("\n"),
    html: `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#2563eb;">${escapeHtml(appName)}</p>
                <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#0f172a;">${safeHeading}</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">${safeMessage}</p>
                <p style="margin:0 0 24px;">
                  <a href="${safeLink}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:10px;">${safeButton}</a>
                </p>
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#64748b;">${safeExpiry}</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#64748b;">${safeFooter}</p>
                <hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0;" />
                <p style="margin:0;font-size:12px;line-height:1.6;color:#94a3b8;">If the button does not work, copy this link into your browser:<br /><a href="${safeLink}" style="color:#2563eb;word-break:break-all;">${safeLink}</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
};

export const verificationEmail = ({ name, link }) =>
  renderEmail({
    title: "Verify your email",
    heading: `Welcome${name ? `, ${name}` : ""}!`,
    message: "Confirm your email address to finish setting up your account.",
    buttonText: "Verify email",
    link,
    expiry: "This link expires in 24 hours.",
    footer: "If you did not create this account, you can ignore this email.",
  });

export const passwordResetEmail = ({ name, link }) =>
  renderEmail({
    title: "Reset your password",
    heading: "Reset your password",
    message: `We received a request to reset the password${name ? ` for ${name}` : ""}.`,
    buttonText: "Reset password",
    link,
    expiry: "This link expires in 30 minutes and can only be used once.",
    footer: "If you did not request a reset, you can ignore this email.",
  });

export const emailChangeEmail = ({ name, link, newEmail }) =>
  renderEmail({
    title: "Confirm your new email",
    heading: "Confirm your new email",
    message: `Confirm that you want to use ${newEmail} for your account${name ? `, ${name}` : ""}.`,
    buttonText: "Confirm email",
    link,
    expiry: "This link expires in 1 hour and can only be used once.",
    footer: "If you did not request this change, ignore this email.",
  });

export const emailChangedNotice = ({ name, oldEmail, newEmail }) =>
  renderEmail({
    title: "Your email was changed",
    heading: "Your email was changed",
    message: `The email for your account${name ? `, ${name}` : ""} was changed from ${oldEmail} to ${newEmail}.`,
    buttonText: "Open your account",
    link: `${getClientUrl()}/login`,
    expiry: "If you did not make this change, contact support immediately.",
    footer: "This is a security notice.",
  });
