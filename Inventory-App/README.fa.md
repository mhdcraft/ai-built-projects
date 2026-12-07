<div dir="rtl">

# مدیریت موجودی

[English](README.md) · **فارسی**

یک سامانهٔ مدیریت موجودی کالا با رابط فارسی و راست‌چین، برای تیم‌های کوچک. هر تغییر در موجودی به‌صورت یک «گردش موجودی» ثبت می‌شود، پس تاریخچه همیشه موجودی فعلی را توضیح می‌دهد. قیمت‌ها به تومان، تاریخ‌ها شمسی و اعداد با رقم‌های فارسی نمایش داده می‌شوند.

![داشبورد](docs/images/dashboard.png)

<details>
<summary>حالت تیره</summary>

![داشبورد در حالت تیره](docs/images/dashboard-dark.png)

</details>

## امکانات

- **داشبورد:** ارزش موجودی، هشدار کالاهای کم‌موجود و ناموجود، فهرست نیازمند تأمین، درآمد فروش، ارزش ورودی و سود در بازهٔ ۷، ۳۰ یا ۹۰ روز، نمودار ورود و خروج روزانه، ارزش موجودی به تفکیک دسته‌بندی و آخرین گردش‌ها.
- **کالاها:** جست‌وجو، فیلتر، مرتب‌سازی و صفحه‌بندی سمت سرور، تصویر کالا و تاریخچهٔ موجودی هر کالا.
- **گردش موجودی:** خروج، ورود و اصلاح سریع +/- در حداکثر دو کلیک. گردش‌ها فقط اضافه می‌شوند و موجودی فقط از طریق آن‌ها تغییر می‌کند.
- **هشدار کم‌موجودی:** آستانهٔ قابل تنظیم، با هشدار در برنامه و از طریق ربات تلگرام.
- **دسته‌بندی‌ها و تأمین‌کنندگان:** مدیریت کامل، با بایگانی و بازگردانی. هیچ چیز برای همیشه حذف نمی‌شود.
- **کاربران و نقش‌ها:** مدیر و کارمند. ثبت‌نام‌ها تا تأیید مدیر در انتظار می‌مانند.
- **ورود:** با کد یک‌بارمصرف تلگرام (لینک یا QR) یا ایمیل و رمز عبور، همراه با تأیید ایمیل و بازیابی رمز عبور.
- **رابط فارسی:** چیدمان راست‌به‌چپ، فونت وزیرمتن، تم روشن و تیره و نمایش کارتی فهرست‌ها در موبایل.

## نقش‌ها

| کار | مدیر | کارمند |
| --- | :---: | :---: |
| دیدن داشبورد، کالاها، دسته‌بندی‌ها، تأمین‌کنندگان و گردش‌ها | ✅ | ✅ |
| ثبت خروج، ورود و اصلاح موجودی | ✅ | ✅ |
| ساخت و ویرایش کالا، دسته‌بندی و تأمین‌کننده | ✅ | ✅ |
| بایگانی و بازگردانی کالا و تأمین‌کننده | ✅ | ❌ |
| تأیید، رد و تغییر نقش کاربران | ✅ | ❌ |
| تغییر تنظیمات (آستانهٔ کم‌موجودی) | ✅ | ❌ |
| دیدن قیمت خرید، ارزش ورودی و سود | ✅ | ❌ |

اطلاعات مخصوص مدیر در سمت سرور از پاسخ‌های کارمند حذف می‌شود، نه این‌که فقط در رابط کاربری پنهان شود.

## فناوری‌ها

| بخش | انتخاب |
| --- | --- |
| کلاینت | React، Vite، Tailwind CSS، shadcn/ui، TanStack Query و Table، React Hook Form + Zod |
| سرور | Node.js، Express 5، Mongoose |
| پایگاه داده | MongoDB |
| احراز هویت | توکن‌های JWT در کوکی httpOnly، bcrypt، کد یک‌بارمصرف تلگرام |
| ربات تلگرام | grammY (long polling در توسعه، webhook در production) |
| تصاویر | Multer + sharp، ذخیره روی دیسک در `/uploads/products` |
| ایمیل | Nodemailer با Brevo SMTP |
| زبان | TypeScript (حالت strict) در همهٔ بخش‌ها |

## ساختار پروژه

یک monorepo با npm workspaces:

</div>

```
shared/   Zod schemas, enums and error codes: the API contract (@inv/shared)
server/   Express API, Telegram bot and mailer (@inv/server)
client/   React app (@inv/client)
doc/      PRD, sub-PRDs per feature, and task files
docs/     Images and agent docs
```

<div dir="rtl">

پوشهٔ `shared/` مرحلهٔ build ندارد: کلاینت و سرور مستقیماً سورس `.ts` آن را import می‌کنند و typeها از `z.infer` می‌آیند.

## راه‌اندازی

### پیش‌نیازها

- Node.js نسخهٔ ۲۲٫۹ یا بالاتر
- MongoDB روی سیستم (مثلاً سرویس MongoDB به همراه Compass)
- توکن ربات تلگرام از [@BotFather](https://t.me/BotFather)

### نصب

</div>

```bash
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env
```

<div dir="rtl">

در فایل `server/.env` دست‌کم این‌ها را تنظیم کنید:

- `MONGO_URI`، مثلاً `mongodb://127.0.0.1:27017/inventory`
- `JWT_ACCESS_SECRET` و `JWT_REFRESH_SECRET` (هر کدام دست‌کم ۳۲ کاراکتر)
- `TELEGRAM_BOT_TOKEN` و `TELEGRAM_BOT_USERNAME`

با `MAIL_DRIVER=console` (پیش‌فرض) ایمیلی ارسال نمی‌شود و هر ایمیل به‌صورت یک فایل HTML در `server/sent-emails/` ذخیره می‌شود.

### دادهٔ نمونه و اجرا

</div>

```bash
npm run seed -w @inv/server -- --reset   # demo data for every feature
npm run dev                              # client on :5173, server on :4000
```

<div dir="rtl">

آدرس http://localhost:5173 را باز کنید. رمز عبور حساب‌های نمونه مقدار `SEED_USER_PASSWORD` است (پیش‌فرض `Password123!`):

| ایمیل | نقش |
| --- | --- |
| `admin@example.test` | مدیر |
| `staff1@example.test` | کارمند |

برای نصب واقعی، به‌جای دادهٔ نمونه اولین مدیر را از روی `ADMIN_NAME`، `ADMIN_EMAIL` و `ADMIN_PASSWORD` بسازید:

</div>

```bash
npm run seed:admin -w @inv/server
```

<div dir="rtl">

## دستورها

از ریشهٔ پروژه اجرا شوند:

| دستور | کار |
| --- | --- |
| `npm run dev` | اجرای هم‌زمان کلاینت و سرور با reload خودکار |
| `npm run dev -w @inv/server` | اجرای فقط یک workspace |
| `npm run build` | build همهٔ workspaceها |
| `npm run lint` | بررسی ESLint و Prettier |
| `npm run typecheck` | اجرای `tsc --noEmit` در همهٔ workspaceها |
| `npm run seed -w @inv/server -- --reset` | پاک کردن و ساخت دوبارهٔ دادهٔ نمونه |
| `npm run seed:admin -w @inv/server` | ساخت اولین مدیر |

## نکته‌های استقرار (production)

- در محیط توسعه، Vite مسیرهای `/api` و `/uploads` را به سرور می‌فرستد. در production، خروجی build کلاینت و API را پشت یک reverse proxy روی یک دامنه قرار دهید تا کوکی‌های ورود first-party بمانند.
- `TELEGRAM_MODE=webhook` را همراه با `TELEGRAM_WEBHOOK_SECRET` تنظیم کنید و webhook را یک بار ثبت کنید (توضیحش در `server/.env.example` هست).
- `MAIL_DRIVER=smtp` و متغیرهای SMTP را تنظیم کنید.
- تصاویر کالاها روی دیسک سرور ذخیره می‌شوند، پس میزبان باید فضای ذخیره‌سازی ماندگار داشته باشد.

## مستندات

- [PRD کامل](doc/PRD.md)
- [Sub-PRDها، یکی برای هر قابلیت](doc/prds/README.md)
- [فایل‌های تسک و وضعیت آن‌ها](doc/tasks/README.md)
- [واژه‌نامه](GLOSSARY.md)
- قواعد برای مشارکت‌کنندگان و agentها: [CLAUDE.md](CLAUDE.md)، [client/CLAUDE.md](client/CLAUDE.md)، [server/CLAUDE.md](server/CLAUDE.md)

</div>
