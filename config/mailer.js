const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SGAPIKEY);

module.exports = sgMail;
