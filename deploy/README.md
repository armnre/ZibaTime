# استقرار زیبا تایم روی paramisserver

مطابق ساختار فعلی سرور: `/srv/sites/zibatime` + سرویس systemd `site-zibatime` + پورت 3103 + PostgreSQL 14 (5432) + Node سیستم.
هیچ سرویس، دیتابیس، سایت nginx یا فایروال دیگری تغییر نمی‌کند. nginx فقط بعد از `nginx -t` موفق reload می‌شود.

    sudo bash deploy/00-preflight.sh
    sudo bash deploy/01-setup.sh
    sudo SEED=1 bash deploy/02-deploy.sh
    sudo EMAIL=you@mail.com bash deploy/03-ssl.sh
    sudo bash deploy/99-status.sh
به‌روزرسانی: `sudo bash deploy/02-deploy.sh` · برگشت: `sudo bash deploy/98-rollback.sh`
