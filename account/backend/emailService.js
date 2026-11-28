
const { Resend } = require("resend");

const resend = new Resend(
    process.env.RESEND_API_KEY
);

function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

async function sendWelcomeEmail({ fullName, email }) {

    if (
        !process.env.RESEND_API_KEY ||
        !process.env.RESEND_FROM_EMAIL
    ) {
        throw new Error("Resend configuration is missing.");
    }

    const safeName = escapeHtml(fullName || "there");

    const result = await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL,
        to: [email],
        subject: "Welcome to ZFileo!",
        html: `
            <div style="font-family:Arial,sans-serif;
                        max-width:600px;margin:auto;
                        padding:30px;color:#333;">

                <h1 style="color: #5b5cf0;">Z</span>FILEO</h1>

                <h2>Welcome to ZFileo!</h2>

                <p>Hey ${safeName}! 👋</p>

                <p>
                    Your ZFileo account has been successfully
                    created.
                </p>

                <p>
                    Convert, manage and transform your files
                    with ease — all in one place.
                </p>

                <a href="https://zfileo.com"
                   style="display:inline-block;
                          background:#5b5cf0;
                          color:white;padding:13px 24px;
                          text-decoration:none;
                          border-radius:8px;">
                    Start using ZFileo
                </a>

                <p style="margin-top:30px;">
                    Thanks for joining us!
                </p>

                <strong>Team ZFileo</strong>

                <p>
                    <a href="https://zfileo.com">
                        https://zfileo.com
                    </a>
                </p>
            </div>
        `,
        text: `Welcome to ZFileo, ${fullName || "there"}!

Your ZFileo account has been successfully created.

Start using ZFileo: https://zfileo.com

Team ZFileo`
    });

    if (result.error) {
        throw new Error(result.error.message || "Welcome email failed.");
    }

    return result.data;
}

module.exports = {
    sendWelcomeEmail
};
