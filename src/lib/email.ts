import net from "node:net";

interface MailPayload {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends transactional auth emails via SMTP when configured, or logs safe
 * verification/reset instructions in local development without leaking secrets.
 */
export async function sendAuthEmail(payload: MailPayload): Promise<void> {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "1025");
  const from = process.env.EMAIL_FROM?.trim() || "noreply@localhost";

  if (!host) {
    console.info(
      JSON.stringify({
        event: "auth_email_dev_fallback",
        to: payload.to,
        subject: payload.subject,
        body: payload.text,
      })
    );
    return;
  }

  await sendMinimalSmtp({ host, port, from, ...payload });
}

function sendMinimalSmtp(opts: {
  host: string;
  port: number;
  from: string;
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: opts.host, port: opts.port });
    let step = 0;

    const commands = [
      "EHLO localhost\r\n",
      `MAIL FROM:<${opts.from}>\r\n`,
      `RCPT TO:<${opts.to}>\r\n`,
      "DATA\r\n",
      `From: ${opts.from}\r\nTo: ${opts.to}\r\nSubject: ${opts.subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${opts.text}\r\n.\r\n`,
      "QUIT\r\n",
    ];

    socket.setTimeout(5000, () => {
      socket.destroy();
      reject(new Error("SMTP connection timed out"));
    });

    socket.on("error", reject);
    socket.on("data", () => {
      if (step < commands.length) {
        socket.write(commands[step]);
        step += 1;
      } else {
        socket.end();
        resolve();
      }
    });
  });
}
