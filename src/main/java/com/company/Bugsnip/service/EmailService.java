package com.company.Bugsnip.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:no-reply@bugsnip.com}")
    private String fromAddress;

    @Value("${app.mail.from-name:Bugsnip}")
    private String fromName;

    @Async
    public void sendVerificationCode(String toEmail, String code) {
        sendVerificationCodeEmail(toEmail, null, code);
    }

    @Async
    public void sendVerificationCodeEmail(String toEmail, String recipientName, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            helper.setTo(toEmail);
            helper.setFrom(fromAddress, fromName);
            helper.setSubject("Bugsnip Verification Code");

            String plainText = buildPlainTextEmail(code);
            String html = buildVerificationEmailTemplate(recipientName, code);

            // HTML email with plain-text fallback
            helper.setText(plainText, html);

            mailSender.send(message);
            // CRITICAL CONSTRAINT: Do not log or return the verification code in any API response or log line!
            log.info("Verification email successfully dispatched to recipient: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send verification email to recipient {}: {}", toEmail, ex.getMessage());
        }
    }

    private String buildPlainTextEmail(String code) {
        return """
            Bugsnip Email Verification

            Your 6-digit verification code is: %s

            This code expires in 10 minutes.

            If you did not request this email, please ignore it.

            --
            Bugsnip Platform
            """.formatted(code);
    }

    private String buildVerificationEmailTemplate(String recipientName, String code) {
        String greeting = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Developer";
        String template = """
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Bugsnip Email Verification</title>
              <style>
                body { margin: 0; padding: 0; background-color: #0d1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #c9d1d9; }
                .wrapper { width: 100%; background-color: #0d1117; padding: 40px 16px; box-sizing: border-box; }
                .container { max-width: 520px; margin: 0 auto; background: #161b22; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 36px 32px; box-shadow: 0 16px 32px rgba(0, 0, 0, 0.4); }
                .logo-text { font-size: 20px; font-weight: 700; color: #f0f6fc; letter-spacing: -0.5px; }
                .logo-accent { color: #ff5722; }
                h1 { font-size: 22px; font-weight: 700; color: #f0f6fc; margin: 16px 0 12px 0; }
                p { font-size: 14px; line-height: 1.6; color: #8b949e; margin: 0 0 20px 0; }
                .code-box { background: rgba(255, 87, 34, 0.08); border: 1px dashed rgba(255, 87, 34, 0.4); border-radius: 8px; padding: 20px; text-align: center; margin: 28px 0; }
                .otp-code { font-family: Consolas, Monaco, 'Courier New', monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #ff5722; margin: 0; }
                .expiry-notice { font-size: 13px; color: #ffab91; margin-top: 10px; font-weight: 500; }
                .footer { border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 20px; margin-top: 28px; font-size: 12px; color: #6e7681; text-align: center; line-height: 1.5; }
              </style>
            </head>
            <body>
              <div class="wrapper">
                <div class="container">
                  <div class="logo-text">Bug<span class="logo-accent">snip</span></div>
                  <h1>Verify your email address</h1>
                  <p>Hi {{GREETING}},</p>
                  <p>Thank you for joining Bugsnip! Please use the 6-digit verification code below to confirm your account and get started practicing coding challenges.</p>
                  <div class="code-box">
                    <div class="otp-code">{{CODE}}</div>
                    <div class="expiry-notice">⏱ This code expires in 10 minutes</div>
                  </div>
                  <p style="font-size: 13px; color: #8b949e;">If you did not request this email, please ignore it.</p>
                  <div class="footer">
                    &copy; Bugsnip Platform. All rights reserved.<br>
                    Automated security email, please do not reply.
                  </div>
                </div>
              </div>
            </body>
            </html>
            """;
        return template.replace("{{GREETING}}", greeting).replace("{{CODE}}", code);
    }

    @Async
    public void sendPasswordResetCode(String toEmail, String recipientName, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            helper.setTo(toEmail);
            helper.setFrom(fromAddress, fromName);
            helper.setSubject("Bugsnip Password Reset Code");

            String plainText = """
                Bugsnip Password Reset

                Your 6-digit password reset code is: %s

                This code expires in 10 minutes.

                If you did not request a password reset, please ignore this email. Your account remains secure.

                --
                Bugsnip Platform
                """.formatted(code);

            String greeting = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Developer";
            String html = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>Bugsnip Password Reset</title>
                  <style>
                    body { margin: 0; padding: 0; background-color: #0d1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #c9d1d9; }
                    .wrapper { width: 100%; background-color: #0d1117; padding: 40px 16px; box-sizing: border-box; }
                    .container { max-width: 520px; margin: 0 auto; background: #161b22; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 36px 32px; box-shadow: 0 16px 32px rgba(0, 0, 0, 0.4); }
                    .logo-text { font-size: 20px; font-weight: 700; color: #f0f6fc; letter-spacing: -0.5px; }
                    .logo-accent { color: #ff5722; }
                    h1 { font-size: 22px; font-weight: 700; color: #f0f6fc; margin: 16px 0 12px 0; }
                    p { font-size: 14px; line-height: 1.6; color: #8b949e; margin: 0 0 20px 0; }
                    .code-box { background: rgba(255, 87, 34, 0.08); border: 1px dashed rgba(255, 87, 34, 0.4); border-radius: 8px; padding: 20px; text-align: center; margin: 28px 0; }
                    .otp-code { font-family: Consolas, Monaco, 'Courier New', monospace; font-size: 34px; font-weight: 700; letter-spacing: 8px; color: #ff5722; margin: 0; }
                    .expiry-notice { font-size: 13px; color: #ffab91; margin-top: 10px; font-weight: 500; }
                    .footer { border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 20px; margin-top: 28px; font-size: 12px; color: #6e7681; text-align: center; line-height: 1.5; }
                  </style>
                </head>
                <body>
                  <div class="wrapper">
                    <div class="container">
                      <div class="logo-text">Bug<span class="logo-accent">snip</span></div>
                      <h1>Reset your password</h1>
                      <p>Hi {{GREETING}},</p>
                      <p>We received a request to reset the password for your Bugsnip account. Use the 6-digit verification code below to proceed:</p>
                      <div class="code-box">
                        <div class="otp-code">{{CODE}}</div>
                        <div class="expiry-notice">⏱ This code expires in 10 minutes</div>
                      </div>
                      <p style="font-size: 13px; color: #8b949e;">If you did not request this password reset, please ignore this email. Your current password remains unchanged.</p>
                      <div class="footer">
                        &copy; Bugsnip Platform. All rights reserved.<br>
                        Automated security email, please do not reply.
                      </div>
                    </div>
                  </div>
                </body>
                </html>
                """.replace("{{GREETING}}", greeting).replace("{{CODE}}", code);

            helper.setText(plainText, html);
            mailSender.send(message);
            log.info("Password reset code email successfully dispatched to recipient: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send password reset code email to {}: {}", toEmail, ex.getMessage());
        }
    }

    @Async
    public void sendPasswordChangedNotice(String toEmail, String recipientName) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            helper.setTo(toEmail);
            helper.setFrom(fromAddress, fromName);
            helper.setSubject("Bugsnip Password Changed Successfully");

            String plainText = """
                Bugsnip Security Alert

                Your password was recently changed.

                If you made this change, no further action is needed.

                If you did NOT change your password, please contact our support team immediately or reset your password.

                --
                Bugsnip Platform
                """;

            String greeting = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Developer";
            String html = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>Bugsnip Password Changed</title>
                  <style>
                    body { margin: 0; padding: 0; background-color: #0d1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #c9d1d9; }
                    .wrapper { width: 100%; background-color: #0d1117; padding: 40px 16px; box-sizing: border-box; }
                    .container { max-width: 520px; margin: 0 auto; background: #161b22; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 36px 32px; box-shadow: 0 16px 32px rgba(0, 0, 0, 0.4); }
                    .logo-text { font-size: 20px; font-weight: 700; color: #f0f6fc; letter-spacing: -0.5px; }
                    .logo-accent { color: #ff5722; }
                    h1 { font-size: 22px; font-weight: 700; color: #f0f6fc; margin: 16px 0 12px 0; }
                    p { font-size: 14px; line-height: 1.6; color: #8b949e; margin: 0 0 20px 0; }
                    .notice-box { background: rgba(35, 134, 54, 0.1); border: 1px solid rgba(35, 134, 54, 0.4); border-radius: 8px; padding: 18px; text-align: center; margin: 24px 0; color: #3fb950; font-weight: 600; font-size: 15px; }
                    .footer { border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 20px; margin-top: 28px; font-size: 12px; color: #6e7681; text-align: center; line-height: 1.5; }
                  </style>
                </head>
                <body>
                  <div class="wrapper">
                    <div class="container">
                      <div class="logo-text">Bug<span class="logo-accent">snip</span></div>
                      <h1>Password changed successfully</h1>
                      <p>Hi {{GREETING}},</p>
                      <div class="notice-box">
                        ✓ Your Bugsnip account password has been updated.
                      </div>
                      <p>If you made this change, all other active sessions have been signed out for your security. You can now log in with your new password.</p>
                      <p style="font-size: 13px; color: #ff7b72;">If you did NOT perform this change, please contact support immediately to protect your account.</p>
                      <div class="footer">
                        &copy; Bugsnip Platform. All rights reserved.<br>
                        Automated security email, please do not reply.
                      </div>
                    </div>
                  </div>
                </body>
                </html>
                """.replace("{{GREETING}}", greeting);

            helper.setText(plainText, html);
            mailSender.send(message);
            log.info("Password changed confirmation email dispatched to recipient: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send password changed notice to {}: {}", toEmail, ex.getMessage());
        }
    }

    @Async
    public void sendOAuthAccountNotice(String toEmail, String recipientName, String providerName) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            helper.setTo(toEmail);
            helper.setFrom(fromAddress, fromName);
            helper.setSubject("Bugsnip Account Sign-In Notice");

            String plainText = """
                Bugsnip Account Notice

                A password reset was requested for this email address. However, your Bugsnip account uses %s sign-in and does not have a separate password.

                Please log in using the "Sign in with %s" button on the Bugsnip login page.

                --
                Bugsnip Platform
                """.formatted(providerName, providerName);

            String greeting = (recipientName != null && !recipientName.isBlank()) ? recipientName : "Developer";
            String html = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>Bugsnip Account Notice</title>
                  <style>
                    body { margin: 0; padding: 0; background-color: #0d1117; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #c9d1d9; }
                    .wrapper { width: 100%; background-color: #0d1117; padding: 40px 16px; box-sizing: border-box; }
                    .container { max-width: 520px; margin: 0 auto; background: #161b22; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; padding: 36px 32px; box-shadow: 0 16px 32px rgba(0, 0, 0, 0.4); }
                    .logo-text { font-size: 20px; font-weight: 700; color: #f0f6fc; letter-spacing: -0.5px; }
                    .logo-accent { color: #ff5722; }
                    h1 { font-size: 22px; font-weight: 700; color: #f0f6fc; margin: 16px 0 12px 0; }
                    p { font-size: 14px; line-height: 1.6; color: #8b949e; margin: 0 0 20px 0; }
                    .footer { border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 20px; margin-top: 28px; font-size: 12px; color: #6e7681; text-align: center; line-height: 1.5; }
                  </style>
                </head>
                <body>
                  <div class="wrapper">
                    <div class="container">
                      <div class="logo-text">Bug<span class="logo-accent">snip</span></div>
                      <h1>Social sign-in account notice</h1>
                      <p>Hi {{GREETING}},</p>
                      <p>A password reset was requested for this email address. However, your Bugsnip account was created using <strong>{{PROVIDER}}</strong> and does not have a separate password.</p>
                      <p>To access your account, simply use the <strong>Sign in with {{PROVIDER}}</strong> button on the login page.</p>
                      <p style="font-size: 13px; color: #8b949e;">If you did not request this, you can safely ignore this email.</p>
                      <div class="footer">
                        &copy; Bugsnip Platform. All rights reserved.<br>
                        Automated security email, please do not reply.
                      </div>
                    </div>
                  </div>
                </body>
                </html>
                """.replace("{{GREETING}}", greeting).replace("{{PROVIDER}}", providerName);

            helper.setText(plainText, html);
            mailSender.send(message);
            log.info("OAuth account notice email dispatched to recipient: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send OAuth account notice email to {}: {}", toEmail, ex.getMessage());
        }
    }
}
