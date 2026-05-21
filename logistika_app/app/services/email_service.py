import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

from app.core.config import settings

logger = logging.getLogger(__name__)


_BASE_TEMPLATE = """\
<!doctype html>
<html lang="uz">
  <head><meta charset="utf-8"><title>{title}</title></head>
  <body style="margin:0;padding:0;background:#f6f7fb;font-family:'Segoe UI',-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7fb;padding:32px 16px;">
      <tr><td align="center">
        <table width="560" cellspacing="0" cellpadding="0" style="background:#ffffff;border-radius:16px;box-shadow:0 4px 20px rgba(15,23,42,0.06);overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#4f46e5,#0ea5e9);padding:28px 32px;color:#ffffff;">
            <div style="font-size:20px;font-weight:700;letter-spacing:0.3px;">Logistika</div>
            <div style="font-size:13px;opacity:0.85;margin-top:4px;">Tezkor yetkazib berish platformasi</div>
          </td></tr>
          <tr><td style="padding:32px;">{body}</td></tr>
          <tr><td style="padding:20px 32px;background:#f8fafc;color:#64748b;font-size:12px;text-align:center;border-top:1px solid #eef2f7;">
            Bu xabar avtomatik yuborilgan. Iltimos, javob qaytarmang.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>
"""


def _render(title: str, body_html: str) -> str:
    return _BASE_TEMPLATE.format(title=title, body=body_html)


def _send_sync(to: str, subject: str, html_body: str) -> bool:
    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning("[email-fallback] %s -> %s\n%s", subject, to, html_body[:400])
        return True
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"{settings.SMTP_FROM_NAME} <{settings.SMTP_USER}>"
        msg["To"] = to
        msg.attach(MIMEText(html_body, "html", "utf-8"))

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as smtp:
            smtp.ehlo()
            if settings.SMTP_TLS:
                smtp.starttls()
                smtp.ehlo()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.sendmail(settings.SMTP_USER, [to], msg.as_string())
        return True
    except Exception as exc:
        logger.exception("Email yuborishda xatolik: %s", exc)
        return False


async def send_email(to: str, subject: str, html_body: str) -> bool:
    return await asyncio.to_thread(_send_sync, to, subject, html_body)


async def send_verification_email(to: str, code: str, ttl_minutes: int) -> bool:
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:22px;">Tasdiqlash kodi</h2>
      <p style="margin:0 0 16px 0;color:#475569;">Email manzilingizni tasdiqlash uchun quyidagi kodni kiriting:</p>
      <div style="font-size:34px;letter-spacing:8px;font-weight:700;background:#f1f5f9;color:#0f172a;text-align:center;padding:18px;border-radius:12px;">{code}</div>
      <p style="margin:18px 0 0 0;color:#64748b;font-size:14px;">Kod {ttl_minutes} daqiqa amal qiladi. Agar siz ro'yxatdan o'tmagan bo'lsangiz, bu xabarni e'tiborsiz qoldiring.</p>
    """
    return await send_email(to, "Logistika — Tasdiqlash kodi", _render("Tasdiqlash", body))


async def send_password_reset_email(to: str, code: str, ttl_minutes: int) -> bool:
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:22px;">Parolni tiklash kodi</h2>
      <p style="margin:0 0 16px 0;color:#475569;">Parolni tiklash uchun quyidagi kodni kiriting:</p>
      <div style="font-size:34px;letter-spacing:8px;font-weight:700;background:#fef2f2;color:#991b1b;text-align:center;padding:18px;border-radius:12px;">{code}</div>
      <p style="margin:18px 0 0 0;color:#64748b;font-size:14px;">Kod {ttl_minutes} daqiqa amal qiladi. Agar siz parolni tiklash so'rovini yubormagan bo'lsangiz, bu xabarni e'tiborsiz qoldiring — parolingiz o'zgarmaydi.</p>
    """
    return await send_email(to, "Logistika — Parolni tiklash", _render("Parolni tiklash", body))


async def send_welcome_email(to: str, name: str, role_label: str) -> bool:
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:22px;">Xush kelibsiz, {name}!</h2>
      <p style="margin:0 0 12px 0;color:#475569;">Logistika tizimiga {role_label} sifatida muvaffaqiyatli ro'yxatdan o'tdingiz.</p>
      <a href="{settings.FRONTEND_URL}/login" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;margin-top:8px;">Tizimga kirish</a>
    """
    return await send_email(to, "Logistika — Xush kelibsiz!", _render("Xush kelibsiz", body))


async def send_courier_decision_email(to: str, name: str, approved: bool, notes: Optional[str]) -> bool:
    if approved:
        title = "Profilingiz tasdiqlandi"
        body = f"""
          <h2 style="margin:0 0 12px 0;font-size:22px;">Tabriklaymiz, {name}!</h2>
          <p style="color:#475569;">Kuryer profilingiz dispetcher tomonidan tasdiqlandi. Endi tizimga kirib buyurtmalarni qabul qilishingiz mumkin.</p>
          <a href="{settings.FRONTEND_URL}/login" style="display:inline-block;background:#16a34a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600;margin-top:8px;">Tizimga kirish</a>
        """
    else:
        title = "Profilingiz tasdiqlanmadi"
        note_block = f"<p style='color:#64748b;font-size:14px;'>Sabab: {notes}</p>" if notes else ""
        body = f"""
          <h2 style="margin:0 0 12px 0;font-size:22px;color:#b91c1c;">Profilingiz tasdiqlanmadi</h2>
          <p style="color:#475569;">Kuryer profilingiz hozircha tasdiqlanmadi.</p>
          {note_block}
        """
    return await send_email(to, f"Logistika — {title}", _render(title, body))


async def send_order_update_code(to: str, code: str, ttl_minutes: int) -> bool:
    body = f"""
      <h2 style="margin:0 0 12px 0;font-size:22px;">Buyurtmangizga o'zgartirish</h2>
      <p style="color:#475569;">Buyurtma ma'lumotlaringizga o'zgartirish kiritish bo'yicha so'rov yuborildi. Tasdiqlash uchun kodni kiriting:</p>
      <div style="font-size:34px;letter-spacing:8px;font-weight:700;background:#fff7ed;color:#9a3412;text-align:center;padding:18px;border-radius:12px;">{code}</div>
      <p style="margin:18px 0 0 0;color:#64748b;font-size:14px;">Kod {ttl_minutes} daqiqa amal qiladi. Agar siz so'rov yubormagan bo'lsangiz, dispetcher bilan bog'laning.</p>
    """
    return await send_email(to, "Logistika — Buyurtma tasdiqlash kodi", _render("Buyurtma kodi", body))
