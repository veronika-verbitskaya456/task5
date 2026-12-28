import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";

const htmlMessageURL = new URL("./confirmEmailMessage.html", import.meta.url);
let cashedMessage = null;

async function getHtmlMessage(verificationURL) {
  if (!cashedMessage) {
    cashedMessage = await readFile(htmlMessageURL, "utf-8");
  }
  return cashedMessage.replaceAll("{{verificationURL}}", verificationURL);
}

const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  family: 4,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendVerificationEmail(toEmail, userId) {
  const baseURL = process.env.APP_URL.replace(/\/$/, "");
  const verificationURL = `${baseURL}/api/users/verify/${userId}`;
  const html = await getHtmlMessage(verificationURL);

  await transport.sendMail({
    from: `${process.env.SMTP_USER}`,
    to: toEmail,
    subject: "Registration confirmation",
    text: `To confirm your email, follow the link: ${verificationURL}`,
    html,
  });
}
