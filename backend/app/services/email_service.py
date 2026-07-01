"""Send transactional email — logs in DEV_MODE when SMTP is not configured."""

from __future__ import annotations

import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings

logger = logging.getLogger(__name__)


def _send_smtp(to: str, subject: str, html: str, text: str) -> None:
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to
    msg.attach(MIMEText(text, "plain"))
    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as server:
        if settings.smtp_use_tls:
            server.starttls()
        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)
        server.sendmail(settings.smtp_from, [to], msg.as_string())


async def send_email(to: str, subject: str, html: str, text: str) -> bool:
    if settings.dev_mode or not settings.smtp_host:
        logger.info(
            "EMAIL (dev/log) to=%s subject=%s\n---\n%s\n---",
            to,
            subject,
            text,
        )
        return True

    try:
        await asyncio.to_thread(_send_smtp, to, subject, html, text)
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to)
        return False
