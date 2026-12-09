import net from "node:net";
import crypto from "node:crypto";

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\s"]+@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

function stripHeaderCrLf(str = "") {
  return String(str || "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

function getDefaultDomain() {
  try {
    const u = new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
    return u.hostname && u.hostname !== "localhost" ? u.hostname : "localhost.localdomain";
  } catch {
    return "localhost.localdomain";
  }
}

export function getMailerConfig() {
  const host = (process.env.SMTP_HOST || process.env.MAIL_HOST || "127.0.0.1").trim();
  const parsedPort = Number(process.env.SMTP_PORT || process.env.MAIL_PORT || 25);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535 ? parsedPort : 25;

  const domain = getDefaultDomain();
  const rawFrom = (
    process.env.MAIL_FROM ||
    process.env.SMTP_FROM ||
    process.env.EMAIL_FROM ||
    process.env.SMTP_EMAIL ||
    `no-reply@${domain === "localhost.localdomain" ? "localhost.local" : domain}`
  ).trim();

  const fromEmail = EMAIL_RE.test(rawFrom) ? rawFrom : `no-reply@localhost.local`;
  const fromName = stripHeaderCrLf(process.env.MAIL_FROM_NAME || "Owner Desk Security");
  return { host, port, fromEmail, fromName, domain };
}

function dotStuffSmtp(raw = "") {
  return String(raw)
    .replace(/\r?\n/g, "\r\n")
    .split("\r\n")
    .map((line) => (line.startsWith(".") ? `.${line}` : line))
    .join("\r\n");
}

function encodeMimeSubject(subject) {
  const clean = stripHeaderCrLf(subject);
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  return `=?UTF-8?B?${Buffer.from(clean, "utf8").toString("base64")}?=`;
}

/**
 * Lightweight RFC-5321/5322 SMTP sender for outbound Linux Postfix on Port 25.
 */
export async function sendPostfixMail({ to, subject, text, html }) {
  const cleanTo = stripHeaderCrLf(to);
  if (!EMAIL_RE.test(cleanTo)) {
    return { delivered: false, reason: "Invalid recipient email address." };
  }

  const { host, port, fromEmail, fromName, domain } = getMailerConfig();
  const messageId = `<${crypto.randomUUID()}@${domain}>`;
  const boundary = `----=_Part_${crypto.randomBytes(12).toString("hex")}`;

  const mimePayload = [
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: ${messageId}`,
    `From: "${fromName.replace(/"/g, "")}" <${fromEmail}>`,
    `To: <${cleanTo}>`,
    `Subject: ${encodeMimeSubject(subject)}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    ``,
    `--${boundary}`,
    `Content-Type: text/plain; charset=utf-8`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    text || "",
    ``,
    `--${boundary}`,
    `Content-Type: text/html; charset=utf-8`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    html || text || "",
    ``,
    `--${boundary}--`,
    ``,
  ].join("\r\n");

  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(10000);

    let settled = false;
    let buffer = "";
    let step = "GREETING";

    const finish = (result) => {
      if (settled) return;
      settled = true;
      try {
        socket.destroy();
      } catch {}
      resolve(result);
    };

    const sendLine = (cmd) => {
      socket.write(`${cmd}\r\n`);
    };

    socket.on("timeout", () => {
      finish({ delivered: false, host, port, reason: "SMTP socket timeout" });
    });

    socket.on("error", (err) => {
      finish({
        delivered: false,
        host,
        port,
        reason: err?.code ? `${err.code}: ${err.message}` : err?.message || "SMTP connection error",
      });
    });

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line) continue;
        // Multi-line SMTP responses use XXX- until final line XXX<space>
        if (/^\d{3}-/.test(line)) continue;

        const code = Number(line.slice(0, 3));
        if (!Number.isInteger(code)) continue;

        if (step === "GREETING") {
          if (code === 220) {
            step = "EHLO";
            sendLine(`EHLO ${domain}`);
          } else {
            finish({ delivered: false, host, port, reason: `Unexpected greeting: ${line}` });
          }
        } else if (step === "EHLO") {
          if (code >= 200 && code < 300) {
            step = "MAIL_FROM";
            sendLine(`MAIL FROM:<${fromEmail}>`);
          } else {
            step = "HELO";
            sendLine(`HELO ${domain}`);
          }
        } else if (step === "HELO") {
          if (code >= 200 && code < 300) {
            step = "MAIL_FROM";
            sendLine(`MAIL FROM:<${fromEmail}>`);
          } else {
            finish({ delivered: false, host, port, reason: `HELO rejected: ${line}` });
          }
        } else if (step === "MAIL_FROM") {
          if (code >= 200 && code < 300) {
            step = "RCPT_TO";
            sendLine(`RCPT TO:<${cleanTo}>`);
          } else {
            finish({ delivered: false, host, port, reason: `MAIL FROM rejected: ${line}` });
          }
        } else if (step === "RCPT_TO") {
          if (code === 250 || code === 251) {
            step = "DATA";
            sendLine("DATA");
          } else {
            finish({ delivered: false, host, port, reason: `RCPT TO rejected: ${line}` });
          }
        } else if (step === "DATA") {
          if (code === 354) {
            step = "DATA_BODY";
            socket.write(`${dotStuffSmtp(mimePayload)}\r\n.\r\n`);
          } else {
            finish({ delivered: false, host, port, reason: `DATA rejected: ${line}` });
          }
        } else if (step === "DATA_BODY") {
          if (code >= 200 && code < 300) {
            step = "QUIT";
            sendLine("QUIT");
            finish({ delivered: true, host, port, messageId });
          } else {
            finish({ delivered: false, host, port, reason: `Message rejected: ${line}` });
          }
        } else if (step === "QUIT") {
          finish({ delivered: true, host, port, messageId });
        }
      }
    });
  });
}
