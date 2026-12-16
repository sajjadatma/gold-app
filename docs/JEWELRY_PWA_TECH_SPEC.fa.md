# مستند فنی MVP1 | Jewelry AI Studio
**نسخهٔ پیشنهادی برای پیاده‌سازی: ۱٫۰ • پلتفرم: PWA فارسی و راست‌چین • تاریخ: ۳ دسامبر ۲۰۲۶**

## ۱. هدف و مرز محصول
صاحب طلافروشی باید بتواند از عکس واقعی یک محصول، یک عکس تبلیغاتی، پست و استوری برندشده و کپشن فارسی بگیرد؛ سپس خودش خروجی را در اینستاگرام منتشر کند. هدف آزمایشی: کمتر از ۵ دقیقه از انتخاب عکس تا دریافت اولین بستهٔ تأییدشده، برای کاربری که پروفایل برندش را ساخته است. زمان راه‌اندازی برند جداگانه اندازه‌گیری شود. هدف زمان، ادعای عملکرد فعلی نیست.

[مبنای محصول: شرح ۹ ماژول و ۳۹ قابلیت](https://chatgpt.com/c/6b0d8f73-8464-83ed-aee0-cc42eecbaed4?messageId=7d56039d-f752-404b-8a27-d96895c69cc1)

**خارج از MVP1:** ویرایشگر بصری، Drag & Drop، ویدئو/ریلز، کاروسل، اتصال حساب اینستاگرام، انتشار یا زمان‌بندی خودکار انتشار، دایرکت/کامنت، تحلیل بازار یا عملکرد، کمپین، CRM، نقش تیمی، قیمت آنلاین طلا، پرداخت اینترنتی، اشتراک خودکار و ایجنت خودگردان. ویرایش متن کپشن و درخواست متنی تغییر تصویر باقی می‌مانند. این محصول انبارداری یا POS نیست.

**تصمیم‌های پیشنهادی این سند، نه تصمیم‌های قبلاً تصویب‌شده:** فریم‌ورک‌ها، مدل استقرار، سقف‌های اولیه، روش مدیریت اعتبارات و زمان‌های نگهداری. انتخاب تأمین‌کنندهٔ AI و تأیید دسترسی واقعی از محیط استقرار، پیش از عرضهٔ عمومی الزامی است؛ برای شروع توسعه مانع نیست.

## ۲. معماری و ساختار پروژه
- **وب:** React + TypeScript + Vite، TanStack Router/Query، Tailwind یا توکن‌های CSS؛ یک کتابخانهٔ UI انتخاب شود، همهٔ اجزا RTL و Mobile First. کلاینت API از OpenAPI تولید شود؛ تغییر قرارداد بدون به‌روزرسانی کلاینت و CI پذیرفته نیست.
- **بک‌اند:** FastAPI + Pydantic + SQLAlchemy + Alembic؛ PostgreSQL برای داده، نشست و صف پایدار. از الگوی آشنای FastAPI template استفاده شود ولی تنظیمات احراز هویت و استقرار با نیاز همین محصول تعیین شود.
- **دامنهٔ عمومی واحد:** HTTPS، مدیریت SPA و API پشت Reverse Proxy؛ مسیر `/api/v1` به FastAPI، بقیه به وب. API و وب هم‌مبدأ؛ CORS عمومی غیرفعال. Worker پردازهٔ مستقل و بدون endpoint عمومی. Nginx یا سرویس معادل. برای شروع یک API و یک Worker، پایگاه‌داده و ذخیره‌سازی خصوصی مدیریت‌شده. SQLite و صف حافظه‌ای برای محیط واقعی ممنوع.
- **رسانه:** S3-compatible خصوصی. MinIO در توسعه. API فایل محدودشده را streaming می‌پذیرد و به قرنطینه می‌فرستد؛ URL CDN عمومی نداریم. API بعد از احراز دسترسی لینک کوتاه‌عمر GET می‌دهد. دیتابیس فقط شناسه/متادیتا، نه بایت تصویر.
- **AI:** سه رابط `ImageProvider`، `TextProvider` و `BackgroundRemover`. خروجی ارائه‌دهنده فایل/JSON بیرونی و غیرقابل اعتماد است؛ اندازه، نوع، JSON schema و محدودیت تجاری بررسی شوند. CI با FakeProvider قطعی؛ staging با چند نمونهٔ دارای مجوز، مدل واقعی و بودجه محدود. تأمین‌کننده به مجوز ارسال عکس، شرایط نگهداری، دسترس‌پذیری، هزینه و کیفیت وابسته است.
- **ساخت خروجی:** Worker تصویر را با قالب‌های ثابت ترکیب می‌کند. رندر پیشنهادی HTML/CSS با Chromium آفلاین و فونت همراه برنامه، برای شکل‌دهی درست حروف فارسی. فقط ورودی escape‌شده، بدون JS یا URL دلخواه کاربر و شبکه غیرفعال در رندر. قالب‌ها versioned و immutable؛ اسکرین‌شات دقیق با viewport مطابق فرمت و device scale برابر ۱. PNG/JPEG در sRGB.
- **ساختار:** `frontend/`، `backend/app/{api,domain,db,adapters}`، `backend/worker/`، `backend/alembic/`، `packages/api-client/`، `infra/`، `docs/`. تست هستهٔ دامنه بدون دسترسی به شبکه. `docker compose` محلی: web، api، worker، db، minio، mailpit.
- **اگر روی gold-app موجود کار می‌شود:** ابتدا branch جدا و بازبینی قرارداد و تست فعلی. [قرارداد قدیمی مخزن](https://github.com/sajjadatma/gold-app/blob/main/JEWELRY_BRAND_STUDIO_MVP1.md) و [تست انتشار قدیمی](https://github.com/sajjadatma/gold-app/blob/main/frontend/tests/mvp-workflow.spec.ts#L82) مرجع بررسی‌اند، نه دامنهٔ جدید. جریان MVP جدید وابستگی به OAuth/انتشار ندارد. مسیر قدیمی را از MVP جدید جدا یا پشت feature flag خاموش کن؛ داده/تست قدیمی را بی‌دلیل پاک نکن.

## ۳. نقش‌ها و جریان اصلی
- **Owner:** فقط فضای کاری خودش؛ مدیریت برند، محصول، رسانه و تقویم؛ تولید، مقایسه، تأیید، دانلود و ثبت دستی انتشار. در این نسخه هر Owner یک workspace و هر workspace یک برند دارد. Workspace با ثبت‌نام و پروفایل اولیه در یک تراکنش ایجاد شود.
- **Super Admin:** حساب جدا با MFA؛ وضعیت کاربر و فضای کاری، شارژ/اصلاح اعتبار، تنظیم مدل و نرخ اعتباری؛ بدون دسترسی به تصویر، کپشن، ورود به‌جای Owner یا تولید به نام او. API مدیریت global جدا؛ عملیات حساس با دلیل و audit.
- **مسیر اصلی:** ساخت برند ← افزودن محصول و عکس ← انتخاب عکس و نوع تصویر ← صف تولید ← مقایسهٔ عکس اصلی و خروجی ← تأیید دقت محصول ← تولید قالب و کپشن ← پیش‌نمایش و تأیید نسخه ← دانلود ← ثبت دستی انتشار.
- **مسیر بدون محصول:** معرفی برند، مناسبت، آموزش، اعتمادسازی و قیمت روز می‌توانند با رسانهٔ مجاز برند و بدون SKU ساخته شوند؛ اگر تصویر کالای واقعی در خروجی هست، تأیید دقت لازم است. معرفی محصول و فروش ویژه نیازمند محصول‌اند. محتوای قیمت روز نیازمند قیمت و زمان ثبت دستی است، بدون ادعای قیمت زنده.
- **مسیرهای UI:** `/login`، `/register`، `/reset-password`، `/app`، `/app/brand`، `/app/products/:id`، `/app/photo`، `/app/content/:id`، `/app/copy`، `/app/planner`، `/app/media`، `/app/credits`، `/admin`. ناوبری موبایل: خانه، محصول، ساخت، تقویم، بیشتر. مناسب لمس، safe area، بدون اسکرول افقی در عرض ۳۶۰px.
- **ایجاد و تأیید:** نسخه‌های تولیدشده تغییرناپذیرند. اصلاح عنوان داخل تصویر، عکس یا کپشن بعد از تأیید، نسخهٔ تازه و پیش‌نویس می‌سازد. دانلود نسخهٔ تأییدشده یا ثبت انتشار فقط برای نسخهٔ مشخص؛ پیش‌نمایش قبل از تأیید مجاز است، نه خروجی نهایی. در محتوای منتشرشده، نسخهٔ منتشرشده و زمان ثبت آن عوض نشوند؛ برای انتشار بعدی، آیتم جدید از نسخه قبلی ساخته شود.
- **مقایسه:** دو تصویر هم‌مقیاس، آیکون zoom، روی موبایل جابه‌جایی تصویر «اصلی/خروجی». چک تأیید: شکل، رنگ و سنگ/جزئیات. تصویر غلط باید رد شود؛ مدل مجازی بدون تأیید قابل استفادهٔ نهایی نیست. هیچ مدل AI حق تأیید ندارد.

## ۴. ردیابی ۳۹ قابلیت و معیار پذیرش
| شناسه | قابلیت | معیار پذیرش |
| --- | --- | --- |
| F01 | اطلاعات برند | نام ۲–۸۰ نویسه، توضیح تا ۵۰۰؛ ویرایش با کنترل نسخه. |
| F02 | لوگو | تصویر آمادهٔ PNG/WebP با شفافیت در صورت وجود؛ در خروجی بدون بازتولید AI جای‌گذاری شود. |
| F03 | رنگ | رنگ اصلی/مکمل با HEX معتبر؛ در قالب ثابت اعمال شود. |
| F04 | فونت | انتخاب از فهرست فونت فارسی دارای مجوز و بسته‌بندی‌شده؛ بدون آپلود فونت. |
| F05 | سبک | لوکس/مینیمال/کلاسیک/مدرن به‌علاوهٔ توضیح سفارشی محدود. |
| F06 | لحن | رسمی/صمیمی/لوکس/تبلیغاتی یا توضیح محدود؛ در درخواست متن ثبت شود. |
| F07 | محصول | ایجاد، ویرایش و آرشیو؛ آرشیوشده در انتخاب جدید نیست، سوابق قبلی سالم‌اند. |
| F08 | دسته‌بندی | چهار دستهٔ اولیه و سفارشی؛ نامِ نرمال‌شده در هر workspace یکتا. |
| F09 | تصاویر محصول | حداکثر ۸ عکس آماده، یک کاور؛ مرتب‌سازی و استفادهٔ مجدد. |
| F10 | مشخصات | نام اجباری، کد اختیاری یکتا در workspace، عیار/وزن/توضیح اختیاری؛ وزن اعشاری دقیق. |
| F11 | قیمت | اختیاری؛ واحد ورودی آشکار، بدون تبدیل یا گردکردن پنهان. |
| F12 | حذف پس‌زمینه | خروجی شفاف، فایل اصلی حفظ شود. |
| F13 | عکس تبلیغاتی | محصول از برش اصلی روی پس‌زمینه/نور پیشنهادی ترکیب شود؛ تأیید لازم. |
| F14 | مدل مجازی | تعیین نوع نمایش متناسب با دسته؛ خروجی به‌عنوان بازنمایی AI مشخص و در گیت دقت بررسی شود. |
| F15 | اصلاح عکس با متن | دستور محدود و نسخهٔ جدید؛ نسخه قبلی باقی بماند. |
| F16 | پست | مربعی ۱۰۸۰×۱۰۸۰ و عمودی ۱۰۸۰×۱۳۵۰ با نسبت ۱:۱ و ۴:۵. |
| F17 | استوری | ۱۰۸۰×۱۹۲۰، نسبت ۹:۱۶؛ محتوای اصلی در ناحیهٔ امن قالب. |
| F18 | هویت برند | لوگو، فونت و متن دقیق از snapshot و قالب؛ متن قیمت یا وزن تولیدی AI ممنوع. |
| F19 | تولید مجدد | job و نسخهٔ جدید با پیوند به نسخهٔ مبنا؛ نسخهٔ قبلی از بین نرود. |
| F20 | اصلاح طرح با متن | فقط عکس/پس‌زمینه یا پیشنهاد متن و قالب‌های ثابت تغییر کند؛ بدون کنترل آزاد لایه. |
| F21 | خروجی | دانلود PNG/JPEG تأییدشده برای فرمت انتخابی؛ کپی کپشن جدا. |
| F22 | کپشن | فارسی، متناسب با لحن و دادهٔ واقعی؛ بدون جعل ادعای فروش. |
| F23 | هشتگ | فهرست قابل ویرایش، حذف تکراری، کپی همراه کپشن. |
| F24 | متن تبلیغی | عنوان، شعار، متن استوری و CTA ساخت‌یافته. |
| F25 | بازنویسی | گزینهٔ کوتاه‌تر/رسمی‌تر/صمیمی‌تر/جذاب‌تر؛ امکان ویرایش، ذخیره و کپی. |
| F26 | تقویم | نمای ماهانهٔ شمسی؛ مرز ماه و امروز با Asia/Tehran. |
| F27 | پیشنهاد برنامه | بازهٔ ۱–۳۰ روز؛ پیشنهاد پست/استوری، ثبت فقط با قبول Owner. |
| F28 | زمان‌بندی | تاریخ انتخابی در تقویم؛ صرفاً برنامه‌ریزی داخل اپ، بدون انتشار. |
| F29 | وضعیت | پیش‌نویس ← آماده ← منتشرشدهٔ دستی؛ منع ثبت انتشار برای پیش‌نویس. |
| F30 | گالری | صفحه‌بندی و فیلتر عکس اصلی، خروجی AI، پست و استوری؛ استفادهٔ مجدد. |
| F31 | دانلود رسانه | اصل عکس یا رسانهٔ مجاز؛ خروجی قابلِ انتشار فقط پس از تأیید. |
| F32 | حذف رسانه | در صورت وابستگی فعال ۴۰۹؛ بدون وابستگی حذف منطقی و پاکسازی زمان‌دار. |
| F33 | خلاصه | محصولات فعال، محتوا، موجودی قابل مصرف و آیتم‌های امروز؛ همه در همان workspace. |
| F34 | آخرین محتوا | حداکثر ۱۰ خروجی اخیر، مرتب‌سازی پایدار. |
| F35 | عملیات سریع | دسترسی یک‌تپی به افزودن محصول، عکاسی، پست و استوری. |
| F36 | احراز هویت | ثبت‌نام، تأیید ایمیل، ورود، خروج و بازیابی بدون افشای وجود حساب. |
| F37 | فضای کاری | عدم دسترسی میان دو workspace در API، صف، دیتابیس و دانلود. |
| F38 | اعتبار | مانده قابل‌خرج، رزرو، تاریخچه، وضعیت خطا و بازگشت رزرو. |
| F39 | مدیریت | فهرست کاربر/برند، تعلیق، شارژ و تنظیم نسخه‌دار مدل؛ ثبت ممیزی. |

## ۵. مدل داده و قواعد تغییر
همهٔ شناسه‌ها UUID؛ زمان‌ها `timestamptz` در UTC، تاریخ بدون ساعت `date` میلادی در API و نمایش شمسی در UI. شماره/اعشار فارسی و عربی در ورودی نرمال شود. پول canonical ریال، `bigint` و رشتهٔ رقمی در JSON؛ تومان دقیقاً در ۱۰ ضرب شود. وزن `numeric(10,3)` گرم و رشتهٔ اعشاری. قیمت روز شامل واحد، مبنا (مثلاً هر گرم ۱۸ عیار) و زمان ثبت؛ plain text.

| موجودیت | ستون‌های کلیدی و قیدها |
| --- | --- |
| users / sessions | `email_normalized UNIQUE`، hash، role، status، verified_at؛ شناسهٔ نشست تصادفی با hash سمت سرور، expiry و revoked_at. |
| workspaces / brands | `owner_id UNIQUE`، status؛ یک `brand` با `workspace_id UNIQUE`، logo_asset_id، colors، font_key، style، tone، version. |
| categories / products | category unique بر مبنای workspace و normalized_name؛ product با name، sku، category_id، weight_g، purity_text، price_irr، description، archived_at، version. SKU غیرخالی یکتا حتی بعد از آرشیو. |
| assets / product_assets | kind، object_key یکتا، mime، byte_size، width، height، sha256، asset_status، parent_asset_id، deleted_at؛ جدول اتصال مرتب با position، یک کاور به‌ازای محصول. |
| photo_variants | source_asset_id، generated_asset_id، parent_variant_id، mode، status_review، reviewed_by/at و fit check؛ نتیجهٔ review row-lock و ثبت رویداد. |
| content_items | kind، product_id nullable، selected_version_id، published_version_id، state، published_at، version برای قفل خوش‌بینانه. |
| content_versions | content_id، seq، parent_id، snapshot_json، copy_json، photo_variant_id، approved_at/by و digest؛ `UNIQUE(workspace_id, content_id, seq)`. بایت رندر و metadata نسخه ثابت؛ approve متادیتا را فقط یک‌بار ثبت می‌کند. |
| content_exports | version_id، format، file_type، asset_id و dimensions؛ یکتایی روی نسخه/فرمت/نوع فایل. قبل از approve قابل مشاهده در پیش‌نمایش محافظت‌شده، بعد از approve قابل دانلود. |
| copy_drafts / planner_entries | copy_drafts برای متن مستقل و snapshot متن؛ planner_entries با proposed/draft یا linked content، planned_local_date، planned_local_time nullable، kind و title؛ روز بدون ساعت، تاریخ مستقل باقی بماند. |
| ai_jobs / ai_attempts | kind، status، input_snapshot، pricing_config_version، idempotency_key، lease_token/expiry، next_run_at، attempt_count؛ attempts با external_request_id، provider_state، provider_cost و error_class؛ no secrets. |
| credit_accounts / credit_ledger | مانده قابل مصرف و رزرو `bigint CHECK >= 0`؛ ledger immutable با deltas، reason، job_id/adjustment_ref، actor و زمان. |
| model_configs / audit_events | config version و per-operation price؛ secret reference نه خود secret؛ رویداد ممیزی با actor، target، reason، request_id، زمان و تغییر مجاز؛ بدون متن کامل پرامپت/عکس و URL امضاشده. |

**جداسازی:** همهٔ جداول دادهٔ تجاری `workspace_id NOT NULL`؛ FK بین منابع tenant روی `(workspace_id,id)`، نه فقط id. session فقط owner معتبر را به workspace نگاشت می‌کند؛ workspace_id ارسال‌شده توسط فرانت پذیرفته نشود. RLS با FORCE برای جداول tenant و `SET LOCAL` یا `set_config(...,true)` داخل تراکنش، برای هر connection/transaction؛ نقش API بدون BYPASSRLS و بدون مالکیت جدول. Worker فقط با تابع محدود claim شناسهٔ job و workspace را می‌گیرد و سپس در تراکنش tenant-specific ادامه می‌دهد؛ حساب admin فقط view یا RPC محدود برای دادهٔ مدیریتی و دسترسی اعتباری دارد. role اتصال migration مجزا. کلید و لاگ هیچ‌کدام جایگزین کنترل دسترسی نیستند. [مستند RLS PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)

**ایندکس‌ها:** `(workspace_id, created_at DESC, id DESC)` برای لیست‌های اصلی؛ `(workspace_id, planned_local_date)` تقویم؛ ایندکس partial روی `(next_run_at,id)` برای job queued/retry_wait؛ `(status,lease_expires_at)` برای مانیتورینگ Worker. حذف در DB با restrict/آرشیو، نه cascade روی تاریخچهٔ مالی یا رسانهٔ تأییدشده.

## ۶. قرارداد API
تمام مسیرها زیر `/api/v1`. پاسخ لیست `{items,next_cursor}`، حداکثر limit برابر ۱۰۰، پیش‌فرض ۲۵. تاریخ ISO 8601 و شناسه رشته. درخواست نامعتبر ۴۲۲، نبود نشست ۴۰۱، نقش نامجاز ۴۰۳، منبع خارج از workspace برابر ۴۰۴، تعارض نسخه/وابستگی/اعتبار ۴۰۹، فایل بزرگ ۴۱۳، فایل ناسازگار ۴۱۵، محدودیت مصرف ۴۲۹. الگوی خطا `{error:{code,message,field_errors,request_id}}`؛ UI از code ترجمه کند؛ جزئیات provider به کاربر نرسد. عملیات تغییر منابع دارای `version` به `If-Match` نیاز دارد؛ در نبود آن ۴۲۸، در نسخه قدیمی ۴۱۲. سبک پاسخ منابع: ۲۰۱ برای ایجاد، ۲۰۰ برای خواندن/تغییر، ۲۰۴ برای حذف.

| حوزه | مسیر و کاربرد |
| --- | --- |
| احراز هویت | `POST /auth/register, /verify-email, /login, /logout, /forgot-password, /reset-password` (همه زیر /auth)؛ `GET /auth/me`؛ چالش MFA جداگانه برای Super Admin. |
| برند | `GET/PATCH /brand`؛ `GET /catalog/fonts`؛ logo_asset_id متعلق به tenant و از نوع لوگو. |
| دسته/محصول | `GET/POST /categories`؛ `PATCH/DELETE /categories/{id}`؛ `GET/POST /products`؛ `GET/PATCH /products/{id}`؛ `POST /products/{id}/archive`؛ `PUT /products/{id}/images` با asset_ids و cover_asset_id. |
| رسانه | `POST /assets` multipart با `file,purpose`، پاسخ ۲۰۲ تا پردازش؛ `GET /assets` (kind، cursor)؛ `GET/DELETE /assets/{id}`؛ `GET /assets/{id}/download` با کنترل approval در خروجی‌های انتشار. |
| کار AI و بررسی | `POST /jobs` (Idempotency-Key، پاسخ ۲۰۲)؛ `GET /jobs/{id}`؛ `GET /jobs?state=...`؛ `GET /photos/{id}`؛ `POST /photos/{id}/review` (accept/reject به همراه سه چک). |
| محتوا | `GET/POST /contents`؛ `GET /contents/{id}`؛ `GET/POST /contents/{id}/versions`؛ `POST /contents/{id}/versions/{v}/approve`؛ `GET /contents/{id}/versions/{v}/exports`؛ `POST /contents/{id}/publish-manual` (version_id و زمان واقعی اختیاری). |
| کپشن | `GET/POST /copy-drafts`؛ `GET/PATCH /copy-drafts/{id}`؛ تولید/بازنویسی از /jobs. ذخیرهٔ نسخهٔ محتوایی، متن مستقل را snapshot می‌کند. |
| تقویم | `GET /planner?from=YYYY-MM-DD&to=YYYY-MM-DD`؛ `POST /planner/entries`؛ `PATCH/DELETE /planner/entries/{id}`؛ تولید پیشنهاد در /jobs؛ UI فقط انتخاب‌شده‌ها را ذخیره می‌کند. |
| داشبورد و اعتبار | `GET /dashboard`؛ `GET /credits/balance`؛ `GET /credits/ledger`؛ `GET /ai/rates` (نرخ جاری هر عملیات، مستقل از هزینهٔ ارزی ارائه‌دهنده). |
| مدیریت | `GET /admin/users, /workspaces, /ai/configs` (همه زیر /admin)؛ `PATCH /admin/workspaces/{id}/status`؛ `POST /admin/workspaces/{id}/credits/adjust`؛ `POST /admin/ai/configs`؛ `POST /admin/ai/configs/{id}/activate`. |

نمونهٔ ثبت رندر یک بسته پس از تأیید عکس؛ UUIDها در این نمونه کوتاه‌شده‌اند. `formats` یکتا و ۱ تا ۳ عضو؛ `image_format` یکی از png/jpeg؛ اگر هر دو لازم باشد می‌توان job دوم فقط برای تبدیل قطعی ساخت. رندر و تبدیل ساده بدون فراخوان مدل دوباره.
~~~json
{
  "kind": "content_render",
  "input": {
    "content_id": "uuid",
    "base_version_id": "uuid",
    "photo_variant_id": "uuid",
    "formats": ["post_square", "story"],
    "image_format": "png",
    "template_key": "product_minimal",
    "headline": "معرفی انگشتر",
    "copy_draft_id": "uuid"
  }
}
~~~
نمونهٔ پاسخ ۲۰۲:
~~~json
{"id":"uuid","state":"queued","reserved_credits":0,"poll_after_ms":2000}
~~~

`kind` در `POST /jobs`: `remove_background`، `photo_generate`، `virtual_try_on`، `photo_refine`، `copy_generate`، `copy_rewrite`، `plan_generate`، `content_render`. نوع درخواست discriminated union؛ فرمت عکس، mode، ID مبنا و max length دستور (۵۰۰) برای هر نوع مشخص. متن اصلاح طرح به photo_refine و سپس content_render می‌رود؛ تغییر عنوان/CTA به copy_rewrite و سپس render. Template version و snapshot سرور تعیین می‌شوند، نه از body دلخواه. نرخ‌ها و ورودی معتبر در زمان ثبت job capture می‌شوند. تغییر قالب/عکس/متن با lineage مشخص. مانده و مبلغ ریال برای کاربر براساس قالب‌های نمایشی UI؛ JSON از ارقام ASCII استفاده کند.

## ۷. صف، اعتبارات و خطاهای AI
1. درخواست تولید: احراز، tenant، وضعیت فعال، ورودی‌ها، نرخ جاری و سقف همزمانی (پیش‌فرض ۲ job فعال برای هر workspace) بررسی شوند. Transaction: ثبت کلید یکتا به‌ازای `workspace_id + operation + key` با hash درخواست canonical، lock حساب، رزرو اعتبار و درج job. درخواست همسان با همان کلید همان پاسخ/شناسه را بگیرد؛ body متفاوت ۴۰۹. کلید پس از timeout شبکه دوباره استفاده شود؛ کلیک «تولید مجدد» کلید تازه. TTL پیشنهادی کلید ۷ روز.
2. Worker با `FOR UPDATE SKIP LOCKED` job آماده را claim می‌کند؛ ثبت `lease_token` و heartbeat هر ۱۵ ثانیه، اعتبار lease برابر ۶۰ ثانیه. اتصال DB هنگام درخواست خارجی بسته باشد. تکمیل فقط با lease فعلی؛ کار مرده reaper دارد. Client با polling از ۲ ثانیه تا ۱۰ ثانیه و توقف در تب پنهان، پیشرفت مرحله‌ای را ببیند. [مستند قفل PostgreSQL](https://www.postgresql.org/docs/current/sql-select.html)
3. حالت‌ها: `queued → running → succeeded` یا `retry_wait → running` یا `failed`. حالت `needs_reconciliation` موقت برای «پاسخ قطعی نیست»، قابل مشاهده است. timeout پیشنهادی هر تلاش تصویر ۱۲۰ ثانیه و متن ۳۰ ثانیه، حداکثر ۳ تلاش برای خطای موقتی با تأخیر ۲ و ۸ ثانیه + jitter و رعایت Retry-After؛ سقف عمر ۱۰ دقیقه. ورودی ردشده/مسدودیت مدل retry نشود.
4. پیش از ارسال provider، attempt id ذخیره شود. از idempotency رسمی provider استفاده شود اگر پشتیبانی دارد. اگر بعد از ارسال معلوم نیست ارائه‌دهنده عملیات را انجام داده، تلاش کورکورانه ممنوع؛ reconcile با external request ID یا idempotency رسمی. اگر پاسخ قابل بازیابی نیست، job کاربر بعد از سقف عمر failed و رزرو آزاد شود؛ هزینهٔ احتمالی provider جدا ثبت شود و باعث کم‌شدن اعتبار کاربر نشود. بررسی دستی فقط برای هزینهٔ provider است.
5. مرحلهٔ نهایی در یک تراکنش: انتشار asset آماده، ثبت نتیجهٔ معتبر، بستن job و settle اعتبار. رزرو فقط یک‌بار به مصرف نهایی تبدیل شود؛ خطای نهایی رزرو را آزاد کند. unique index برای `RESERVE` و یک settlement از نوع `CHARGE` یا `RELEASE` به‌ازای job؛ موجودی منفی ممنوع. شارژ دستی فقط admin با دلیل و شناسهٔ مرجع یکتا و audit. هزینه واقعی مدل با ارز و واحد دقیق در attempt، اعتبار داخلی اعداد صحیح. هزینهٔ job موفق حتی اگر Owner خروجی را بعداً نپسندد، قبل از اجرا شفاف نمایش داده شود. تایید و دانلود هزینهٔ جدا ندارند.
6. فایل خروجی نامِ object بر اساس job/attempt دارد؛ تا ثبت تراکنش، قابل ارائه به کاربر نیست؛ فایل‌های orphan با GC پاک شوند. ورودی جدیدی که اشتباهاً بعد از تأیید جایگزین عکس شود باید به کنترل تأیید مجدد برگردد. تغییر تنظیمات قیمت/مدل فقط روی jobهای آینده.

## ۸. قرارداد PWA و رفتار آفلاین
- `manifest.webmanifest`: `id: "/app/"`، `start_url: "/app"`، `scope: "/"`، `display: "standalone"`، `lang: "fa"`، `dir: "rtl"`، name/short_name، theme_color/background_color، آیکون PNG ۱۹۲ و ۵۱۲ و maskable جداگانه؛ `apple-touch-icon` ۱۸۰. ارتباط HTTPS؛ scope و rewrite مسیرها در staging آزموده شوند.
- Service Worker با Workbox یا معادل، precache فقط برای app shell عمومی بدون اطلاعات حساب، CSS/JS hash‌دار، فونت، آیکون و offline page. پاسخ ناوبری app با network-first و fallback عمومی برای خطای شبکه؛ API، auth، admin، signed URL و رسانهٔ خصوصی **network-only** و خارج از Cache Storage/IndexedDB. روی پاسخ‌های خصوصی `Cache-Control: no-store` هم اجباری است. API کش را حتی با هدر no-store به اشتباه به Cache API ندهید. [دلیل فنی](https://developer.mozilla.org/en-US/docs/Web/API/Cache)
- در آفلاین فقط پوسته، پیام فارسی اتصال و راهنمای نصب فعال است. ورود، مشاهده داده‌های خصوصی، آپلود، تولید، دانلود و تغییر وضعیت به اتصال نیاز دارند. تغییرات صف آفلاین ندارند؛ UI جهش به «ذخیره شد» نمی‌کند. اگر اتصال حین تایپ قطع شد، متن فقط تا زمانی که صفحه باز است در حافظه می‌ماند؛ بعد از وصل‌شدن کاربر دوباره ذخیره می‌کند. در ارسال هزینه‌دار، idempotency key قبلی در همان نشست UI تکرار می‌شود.
- وضعیت اتصال با نتیجهٔ شبکه/health و رویداد آنلاین مشخص شود؛ `navigator.onLine` فقط سیگنال کمکی است. بعد از برگشت شبکه، نشست و jobهای اخیر refresh شوند. در خروج یا تعویض حساب، تمام query cache و object URLها پاک و رویداد logout در تب‌های دیگر پخش شود. service worker و پوستهٔ عمومی بمانند؛ هیچ سند خصوصی نباید بعد از Back یا تغییر حساب بازماند. تست cold-launch آفلاین فقط پس از حداقل یک بازدید آنلاین و نصب موفق.
- نصب: اگر Chromium رویداد نصب را ارائه داد دکمهٔ «نصب برنامه» فعال شود. در Safari iPhone راهنمای «اشتراک‌گذاری → افزودن به صفحهٔ اصلی» نمایش داده شود؛ دکمهٔ ساختگی برای بازکردن prompt نه. در حالت standalone پیام نصب پنهان است. آفلاین کامل، notification push و background sync خارج از MVP. [راهنمای نصب PWA](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- به‌روزرسانی: تغییر Service Worker با پیام «نسخهٔ جدید آماده است» و reload به انتخاب کاربر؛ برای فرم dirty یا آپلود جاری reload خودکار ممنوع. بعد از فعال‌شدن، cache app قدیمی حذف و cache نسخه جدید کامل شود؛ سرور assetهای قدیمی را تا ۷ روز نگه دارد. مسیرهای /api و فایل‌های signed نباید هرگز به fallback HTML تبدیل شوند.
- دانلود در موبایل: دکمهٔ دانلود هم‌مبدأ با `Content-Disposition` برای فایل محافظت‌شده؛ API می‌تواند موقتاً به URL امضاشده با همین disposition هدایت کند. اشتراک سیستم فقط در صورت پشتیبانی فایل، در غیر این صورت دانلود یا بازکردن پیش‌نمایش و گزینهٔ ذخیره. دانلود مستقیم و حالت نصب‌شدهٔ iOS با دستگاه واقعی تست شوند.

## ۹. امنیت، کیفیت تصویر و عملیات
- احراز: Argon2id؛ token تأیید/بازیابی یک‌بارمصرف و hash در DB، ۳۰ دقیقه برای بازیابی؛ بعد از تغییر رمز همهٔ نشست‌ها لغو شوند. Cookie `__Host-session; Secure; HttpOnly; SameSite=Lax; Path=/`؛ ID نشست در login و تغییر سطح دسترسی rotate؛ idle برابر ۱۲ ساعت، حداکثر ۷ روز برای Owner؛ Admin نشست کوتاه ۳۰ دقیقه idle/۸ ساعت حداکثر و MFA. اعتبارسنجی Origin به‌علاوه توکن CSRF برای mutation و login؛ rate limit و پیام عمومی برای احراز؛ تشدید محدودیت روی کار پرهزینه و credential abuse، نه صرفاً اتکا به IP.
- رسانه: ۱۰ MiB در هر عکس، ۲۰ مگاپیکسل حداکثر، JPEG/PNG/WebP؛ HEIC فقط اگر تبدیل سمت کلاینت واقعاً نتیجهٔ معتبر داد، وگرنه راهنمای انتخاب JPEG. کنترل magic bytes و decode، سقف پیکسل/زمان، strip metadata از جمله EXIF و GPS (orientation ابتدا اعمال شود)، بازکدگذاری. رد SVG، URL خارجی و فایل polyglot/malform؛ نام object تصادفی؛ URL امضاشده با TTL حدود ۶۰ ثانیه و بدون لاگ؛ لینک تا انقضا bearer است. حذف وابسته ۴۰۹؛ پاکسازی بعد از ۳۰ روز مگر الزام نگهداری. رسانهٔ source برای برگشت‌پذیری تا زمانی که نسخه یا عکس AI به آن وصل است بماند.
- خروجی متن: caption و CTA با پیش‌نمایش plain text؛ escape HTML؛ قیمت/وزن در قالب از داده معتبر و snapshot، بدون پرامپت خام. ادعاهای عیار، تضمین، قیمت و تخفیف توسط Owner بررسی شوند؛ اگر اصلی نامشخص است پنهان بماند. ناحیه امن پیشنهادی استوری ۲۵۰px بالا و پایین و ۷۲px طرفین؛ در دستگاه و UI واقعی بازبینی شود. متن بلند با validation رد شود، نه برش پنهان.
- Egress ارائه‌دهندگان allowlist؛ secret store، چرخش کلید، CSP بدون unsafe-inline در اپ، frame-ancestors none، HSTS در محیط عمومی و Referrer-Policy no-referrer. مدل هوش مصنوعی ابزار اجرایی یا دسترسی به دیتابیس ندارد؛ ورودی کاربر نقش تنظیمات سیستم را نمی‌گیرد.
- اعتبارسنجی و پایش: `request_id` از API تا job و attempt، لاگ ساختاریافته بدون PII/عکس/لینک، latency روتین API هدف p95 زیر ۴۰۰ms (به‌جز آپلود)، LCP موبایل هدف p75 ≤۲٫۵s در شرایط آزمون تعریف‌شده، هشدار صف قدیمی، جهش خطا و انحراف ledger. retention پیشنهادی audit ۱۸۰ روز و log ۳۰ روز به‌جز الزام نگهداری دیگری؛ وابسته به قرارداد و سیاست حریم خصوصی.
- استقرار: سه محیط dev/staging/prod، secrets و bucket جدا، migrations قبل از rollout با الگوی expand/contract و rollback کد سازگار، liveness جدا از readiness. backup روزانه DB و media versioning/پشتیبان؛ هدف RPO ۲۴ ساعت و RTO ۴ ساعت تا زمان تست restore. مانیتورینگ health Worker و DB؛ اگر provider در دسترس نبود پیام فارسی، مهلت retry و تولید دوباره با کنترل اعتبار. Deploy عمومی منوط به test بازگردانی و credential تست‌شده است.

## ۱۰. ترتیب ساخت و برنامهٔ تست
| مرحله | خروجی قابل تحویل | شرط اتمام |
| --- | --- | --- |
| M0 | monorepo، CI، dev compose، پوسته RTL و نصب، auth و tenant | دو Owner، تست ضد نشت، نصب و fallback اولیه. |
| M1 | برند/محصول/رسانه، عکس ثابت و رندر mock | مسیر عکس تا پست و استوری mock با export، CSS فارسی و کنترل تأیید. |
| M2 | Worker، مدل تصویر/متن، ledger، failure و credit admin | کار واقعی staging با بودجه محدود، retry/lease و آزمون باگ خرج دوباره. |
| M3 | تقویم، داشبورد، فلو متن، QA موبایل و امنیت | ۳۹ قابلیت ردیابی و پذیرش شوند، نسخه نصب‌شده روی iOS/Android بررسی شود. |
| M4 | پایلوت Ownerهای واقعی | پنج کاربر نمونه، ضبط زمان و نرخ تأیید خروجی، مصاحبه بابت تمایل به پرداخت، بدون ادعای فروش قطعی. |

**تست حداقلی:** واحد برای تبدیل تومان/ریال، تاریخ شمسی و گرد کردن، transitions، snapshot و ledger؛ یکپارچه با PostgreSQL واقعی برای FK/RLS، درج همزمان، رقابت حذف/اتصال و restore؛ Worker با crash قبل از ارسال، بعد از ارسال و قبل از settle، تکرار job و lease منقضی؛ E2E با Playwright برای مسیر کامل، دو workspace، session expiry و login مجدد، blur/RTL/caption clipboard و viewport کوچک؛ دستگاه واقعی iOS Safari نصب‌شده و Android Chrome، ثبت دانلود، نصب، اتصال مجدد و بدون دادهٔ خصوصی بعد از logout. تست accessibility: فوکوس مرئی، label، contrast، صفحه‌خوان و breakpoints.

**چک پذیرش قبل از انتشار:** F01–F39 پوشش داشته باشند؛ هیچ endpoint قدیمی انتشار برای MVP لازم نباشد؛ یک درخواست تکراری نتواند دو بار اعتبار کم کند؛ فایل یا دادهٔ خصوصی offline cache نشود؛ ساخت بستهٔ کامل و نصب روی دو پلتفرم تأیید شود؛ شکست provider مانده را خراب نکند؛ برای کپی/قیمت/عکس اشتباه امکان رد قبل از خروجی وجود داشته باشد. خروجی پنج‌دقیقه‌ای در پایلوت با زمان واقعی سنجیده شود؛ نسبت تکمیل، زمان میانه و P90، تعداد تلاش، نرخ پذیرش اولین خروجی و بازگشت هفت‌روزه ثبت شوند. ثبت analytics داخل محصول برای MVP لازم نیست؛ پایلوت می‌تواند دستی باشد.

## ۱۱. دستور شروع برای Codex
این فایل منبع اصلی دامنهٔ جدید است. از M0 و M1 شروع کن؛ ابتدا قرارداد فعلی را با این مستند تطبیق بده، تصمیم‌های ناسازگار و migration را در plan بنویس، سپس یک برش کامل mock از ایجاد برند تا export پست و استوری تحویل بده. API و کلاینت را از یک قرارداد نگه دار. تست موجود را برای سبزشدن مصنوعی حذف یا ضعیف نکن. انتشار خودکار و ویرایشگر اضافه نکن. فایل‌ها/تست‌های تغییرکرده، خروجی تست و موارد تأییدنشده روی دستگاه واقعی یا provider را گزارش کن. نسخه‌های dependency بعد از انتخاب و بررسی سازگاری در lockfile مقید شوند.

