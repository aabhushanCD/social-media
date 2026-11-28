import nodemailer from "nodemailer";

export const createAuthMailer = () => ({
  async sendPasswordReset({ to, userId, token }) {
    const testAccount = await nodemailer.createTestAccount();

    const transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: '"Hell`O", <Hell`O.California@gmail.com>',
      to,
      subject: "Forget Password",
      text: "Click To Change Password",
      html: `<a href='${process.env.CLIENT_URL_1}/reset/${userId}/${token}'>Click Here</b>`,
    });

    console.log("Reset email sent:", info.messageId);
    console.log("Preview URL:", nodemailer.getTestMessageUrl(info));
  },
});
