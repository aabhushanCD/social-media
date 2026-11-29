import nodemailer from "nodemailer";

import { getClientUrl, getMailFrom } from "../../config/env.js";
import {
  emailChangeEmail,
  emailChangedNotice,
  passwordResetEmail,
  verificationEmail,
} from "./auth.email-templates.js";

const createTransport = () => {
  const host = process.env.SMTP_HOST?.trim();

  if (host) {
    const parsedPort = Number(process.env.SMTP_PORT ?? 587);
    const port = Number.isFinite(parsedPort) ? parsedPort : 587;
    const secure =
      String(process.env.SMTP_SECURE).toLowerCase() === "true" || port === 465;
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS;

    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("SMTP_HOST is not configured");
  }

  return nodemailer.createTransport({ jsonTransport: true });
};

export const createAuthMailer = () => {
  const transporter = createTransport();
  const from = getMailFrom();
  const isPreviewTransport = !process.env.SMTP_HOST;

  const send = async ({ to, template, link }) => {
    const info = await transporter.sendMail({
      from,
      to,
      subject: template.subject,
      text: template.text,
      html: template.html,
    });

    if (isPreviewTransport && process.env.NODE_ENV !== "test") {
      console.log(`[auth-email] ${template.subject} → ${to}`);
      console.log(`[auth-email] ${link}`);
    }

    return info;
  };

  return {
    async sendVerificationEmail({ to, name, link }) {
      return send({
        to,
        link,
        template: verificationEmail({ name, link }),
      });
    },

    async sendPasswordReset({ to, name, link }) {
      return send({
        to,
        link,
        template: passwordResetEmail({ name, link }),
      });
    },

    async sendEmailChange({ to, name, link, newEmail }) {
      return send({
        to,
        link,
        template: emailChangeEmail({ name, link, newEmail }),
      });
    },

    async sendEmailChangedNotice({ to, name, oldEmail, newEmail }) {
      return send({
        to,
        link: `${getClientUrl()}/login`,
        template: emailChangedNotice({ name, oldEmail, newEmail }),
      });
    },
  };
};
