# QA نسخهٔ محلی 2026.12.29.7

## تغییر و حفاظت
ضبط اختیاری حداکثر ۶۰ ثانیه در مسیر گفتار، پس از انتخاب صریح فرد، بازپخش در همان مرحله و مقایسه با نمونه. نگه‌داری صوت فقط در حافظه موقت، لغو URL و توقف track با رد مجوز، ترک، وقفه، تغییر مرحله، پنهان شدن صفحه و خروج. هیچ ضبط واقعی، ارسال، ذخیرهٔ دائمی صدا، رونویسی یا نمرهٔ گفتار در این پایلوت انجام نمی‌شود. در مرورگر ناسازگار، تمرین و خودارزیابی مستقل ادامه می‌یابد. راهنمای زبان اصلی و فارسی به‌روز شد؛ کامنت‌های فایل‌های مرتبط با ضبط، گفتار و پرسش‌نامه به آلمانی نوشته/ترجمه شدند و دو توضیح دستور زبان دقیق‌تر شد.

## شواهد
- ساخت و typecheck کامل دو اپ؛ ۱۵/۱۵ آزمون مدل و ضبط (۲۲۵ بررسی)، lint هدفمند و تطابق کپی‌های هر دو اپ.
- ۸/۸ سناریو مرورگری با میکروفون شبیه‌سازی‌شده و صوت بی‌کلام مصنوعی: مجوز صریح، رد مجوز، مجوز دیررس، حد زمانی، پایان تمرین، حذف داده، پنهانی صفحه، خروج و نبود API. Chromium در هر دو زبان فرادادهٔ WAV را بارگذاری کرد؛ WebKit ویندوز خطای کدک ۴ برای WAV مصنوعی داشت، و حذف امن و مسیر ادامهٔ بدون ضبط موفق بود. شنیدن واقعی صدا و دستگاه فیزیکی Safari/iPhone اعتبارسنجی نشده است.
- ۴/۴ مسیر گفتار و ۴/۴ ادغام پرسش‌نامه در هر دو مرورگر و زبان، بدون ارسال داده به سرویس بیرونی. اعتبارسنجی انسانی مهارت گفتار باز است.
- نسخهٔ .7 محلی آزمایشی؛ هر دو سایت عمومی نسخهٔ تأییدشدهٔ .6 را دارند. پیش از انتشار گسترده، آزمون اختیاری واقعی روی دستگاه کاربر به‌ویژه iPhone اهمیت دارد.
## Online-Verifikation (29.12.2026)

- Beide Produktionsdomains liefern Release 2026.12.29.7; initiale Deployments EN dpl_8MC9oPt2iQRrFd7YG58rK8Yn4ytf, DE dpl_EJwWD5XEs38eB4kEv5dNfxFdkm26. Abschliessende Berichtsdeployments EN dpl_8UaNQRv8b63a1MxnnBteeQPYBVT4, DE dpl_HGGkiJycCDYYTx3oJatuwe7MvHy4.
- 8/8 synthetische Aufnahme-/Fallback-Faelle; 4/4 Sprechablauf, 4/4 Umfrage, 4/4 Einstufung/Verlauf, 16/16 Startlayout, 85/85 Audit-Faelle (46/48 exakt, 2 konservative Teilkorrekturen, 30/30 korrekte Kontrollen unveraendert, 7/7 Spracherkennung). Maximaler Layout-Shift 0.025320247014363605.
- Je Domain vier identische SHA-256-Dateihashes; Roadmap-Redirect 307, 6/6 Berichtsansichten, 128 dokumentierte Verbesserungen. WebKit/Windows lehnt synthetisches WAV ab; sicherer Fallback erfolgreich. Reales Mikrofon, iPhone-Wiedergabe und Lernwirksamkeit nicht validiert.
- Neue explorative Pruefung nach Freigabe: Tageswechsel der Sprechuebung reproduzierbar in 4/4 Faellen, Abschlussdatum und Folgetermin um einen Tag zu frueh; Korrektur separat in der Entwicklung.
