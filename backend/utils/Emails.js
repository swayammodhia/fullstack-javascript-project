const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "mail.krioskcreata.com", // your mail server
  port: 2525,                    // the port you're using (2525)
  secure: false,                 // TLS (not SSL), so false for port 2525
  auth: {
    user: process.env.EMAIL_HOST_USER,
    pass: process.env.EMAIL_HOST_PASSWORD,
  },
  tls: {
    rejectUnauthorized: false // optional: use if you face certificate issues
  }
});

exports.sendMail = async(receiverEmail,subject,body) => {
    await transporter.sendMail({
    from: process.env.EMAIL_HOST_USER,
    to: receiverEmail,
    subject: subject,
    html: body
  });
};
