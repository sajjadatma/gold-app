# Studio image pipeline

Existing Studio, product picker, library, comparison, deterministic export and draft approval remain in use. GenerationRequest.parameters_json contains the private _job snapshot with internal pricing, task IDs and mask/background keys. It is filtered from generation responses. No schema migration is necessary. Legacy jobs cost one customer unit and retain their recorded integrity state.

## Deployment

Use uv sync --all-packages --group dev. Default demo settings use AI_PROVIDER=fake and IMAGE_PROVIDER=default. Configure IMAGE_PROVIDER=kie only on the API and the single existing arq worker with TASKS_EAGER=false and the same REDIS_URL. Run from backend using arq app.workers.tasks.WorkerSettings. Set KIE_API_KEY in the backend secret store. Studio will upload creative references to provider temporary storage, which returns bearer URLs. Obtain permission to transfer customer images and check retention terms before enabling. Only exact HTTPS hosts in KIE_OUTPUT_HOSTS may serve files. Keep that list restricted to verified provider CDNs. Disable HTTP client debug/request logging for signed URLs.

Official references:
- https://kie.ai/seedream-5-5
- https://kie.ai/nano-banana-3
- https://kie.ai/gpt-image-2
- https://kie.ai/gpt-image-2-5
- https://docs.kie.ai/file-upload-api/upload-file-stream
- https://docs.kie.ai/market/common/get-task-detail
- https://docs.kie.ai/common-api/get-account-credits

For legacy jobs only, set KIE_MODEL to gpt-image-2-5-sunburst (default), gpt-image-2-5-flare, nano-banana-3 or gpt-image-2. GPT Image 2.5 renders 4:5 as 3:4, followed by a centered crop. Confirm live formats, prices, CDN domains and reference deletion before paid use. Seedream provider estimates are separate from customer Zar. Published task rates in 1K/2K/4K order are 6/10/16 for https://kie.ai/gpt-image-2 and https://kie.ai/gpt-image-2-5 (both variants) and 4/6/9 for https://kie.ai/nano-banana-3. These are a snapshot, not a live tariff feed. Update KIE_PRICES with positive integer credits keyed by model:resolution to override rates. STUDIO_PRICES applies to other providers. A legacy sheet uses one 4K task. Smart preview grids use one 2K task. Brand reservations use quoted units and historical records retain their original units. The superuser balance endpoint caches successful reads for 30 seconds and failures for five seconds.

The worker defers status reads via arq. It persists intent before POST, then the task ID. A crash before the ID is durable requires reconciliation in the provider console. Never resubmit an ambiguous operation. Timeouts can be retried by polling a known ID. The worker recovery cron picks up stranded processing requests by job ID. Review the Redis retry/expiry settings against KIE_TIMEOUT_SECONDS. No paid fallback.

## Verification and evaluation

Only a contained transparent source with an opaque core qualifies for deterministic compositing. Supply an accurate cutout with space around the piece. No inferred cutout on opaque photos. The original layer is reduced proportionally when necessary. The protected opaque core is compared before lossless PNG storage. A matching core does not establish background realism or absence of extra objects. Inspect edges, reflections, shadows and viewing angle. Inspect all creative results manually. Owner approval is checked before publishing and again in the worker.

Content Sheet requires STUDIO_SHEETS=true, an isolated source and 4, 6 or 10 cells. Default is off. White divider and contrast checks are conservative. Evaluate actual cell composition and subject visibility before rollout. No automatic fallback.

DINOv3 is optional. Review https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md including attribution, redistribution and trade controls. Confirm eligibility before commercial deployment. Obtain authorized official safetensors and config from https://huggingface.co/facebook/dinov3-vitb16-pretrain-lvd1689m and install compatible torch, transformers with DINOv3 support and safetensors in the worker environment. Point DINO_DIRECTORY at the read-only local snapshot. Reserve storage for the weights, runtime libraries and inference memory. Restart workers on weight changes. No startup download. CPU/MPS use float32 and CUDA uses float16. Similarity thresholds are exploratory. Unisolated creative outputs and missing weights require review. Similarity cannot verify authenticity or exact gemstone counts.

From backend run python -m scripts.evaluate_studio [transparent-ring.png ...] on authorized data. With no paths this uses a synthetic 1024px ring. It compares an unchanged and a partially erased sample and times the local path. Collect labeled real examples and benchmark each device before production. Exercise live Redis recovery, storage lifecycle for auxiliary masks and backgrounds, provider billing and download restrictions before enabling paid traffic.

## استاندارد حفظ هویت محصول طلا در زرنگار

این استاندارد داخلی از نسخهٔ `smart-grid-v12` برای تولیدهای جدید استودیو فعال است. عکس‌ها و تأییدهای قبلی بازنویسی نمی‌شوند.

### سبک عکاسی و هویت برند

سبک عکاسی را در استودیو انتخاب کنید. در حالت کلاسیک، پیشنهادها از صحنهٔ پیش‌فرض استودیو و نوع محصول می‌آیند. رنگ‌های برند روی محیط، وسایل و لباس اعمال می‌شوند. لوگو و فونت‌ها برای خروجی امضادار باقی می‌مانند. سبک ذخیره‌شده در پروفایل‌های قدیمی روی عکس‌های جدید اثری ندارد.

### انتخاب عکس مرجع

- نمای اصلی باید واضح باشد و تمام بخش‌های قابل مشاهدهٔ قطعه را نشان دهد. برای حفظ دقیق‌تر، از PNG یا WebP شفاف با دوربری تمیز، حاشیهٔ خالی در چهار طرف و بخش‌های کاملاً مات استفاده کنید. برای نمایش روی بدن، اندازهٔ واقعی محصول را در یکی از نماها نشان دهید.
- تا چهار عکس دیگر از همان قطعه به تشخیص پهلو، پشت، قفل و محل اتصال سنگ‌ها کمک می‌کنند. عکس اصلی مرجع نهایی است. نمای متفاوت محصول دیگری را اضافه نکنید. اگر فایل ذخیره‌شده با اثر انگشت موجود برای آن همخوان نباشد، پردازش پیش از ارسال آن متوقف می‌شود.
- تصویر پیشنهادی و نسخهٔ ویرایش‌شده فقط برای صحنه راهنما هستند. نور و رنگ محیط، متن کاربر، اطلاعات برند و ژست نباید طرح قطعه را تغییر دهند. نمایش جزئیات نامعلوم یا اضافه کردن تزئینات مجاز نیست.

### مرز تضمین فنی

- **عکس دوربری‌شدهٔ مناسب در سبک‌های بدون مدل** از همان لایهٔ محصول در هر ۹ پیشنهاد و عکس نهایی استفاده می‌کند. سرویس تولید فقط پس‌زمینه می‌سازد. برای عکس نهایی، برش پس‌زمینهٔ خالی پیشنهاد انتخابی به سرویس می‌رود. در این مسیر ویرایش دستی و هوشمند روی پس‌زمینه اعمال می‌شود و لایهٔ اصلی دوباره در مرکز کادر قرار می‌گیرد. پیش‌نمایش ویرایش دستی تقریبی است.
- کوچک‌سازی متناسب برای جا شدن در قاب مجاز است. پیکسل‌های کاملاً مات پس از ترکیب باید با لایهٔ مرجع هم‌اندازه برابر باشند. اگر تطابق برقرار نباشد، خروجی ذخیره نمی‌شود. این آزمون کیفیت دوربری، پیکسل‌های نیمه‌شفاف، طبیعی بودن سایه و وجود اشیای اضافه در محیط را تضمین نمی‌کند.
- **عکس معمولی، سبک روی مدل و ادامهٔ مجموعه‌های قبلی بدون پس‌زمینهٔ مجزا** به بازسازی نیاز دارند. شباهت کامل در این مسیر تضمین‌پذیر نیست. دستورات حفظ محصول در تولید پیشنهاد، ساخت نسخهٔ مشابه، خروجی نهایی و ویرایش هوشمند اعمال می‌شوند. تنظیمات دستی در عکس بدون لایهٔ مجزا می‌توانند رنگ خود طلا را هم تغییر دهند.

### بررسی ۹ پیشنهاد پس از برش

در سبک «روی مدل» انتخاب آزاد ژست و زاویهٔ دوربین هر ۹ کادر به مدل سپرده می‌شود. برنامه برای هر درخواست جدید ترتیب صحنه‌ها را با استفاده از شناسهٔ درخواست به‌صورت تصادفی تغییر می‌دهد. هیچ فهرست ژست ثابتی وجود ندارد. جهت ساعد و دست برای دستبند، النگو و انگشتر تغییر می‌کند. برای گوشواره، گردنبند و پلاک، حالت سر و شانه‌ها تغییر می‌کند. زاویهٔ دوربین نسبت به بدن تغییر می‌کند و نمای قابل مشاهدهٔ طلا باید با عکس‌های مرجع سازگار بماند. تصویر نهایی از ژست و قاب انتخابی پیروی می‌کند. تنوع خروجی مدل تضمین نمی‌شود.

برای هر خانه یک نمای واقعی به ترتیب و به‌صورت چرخشی تعیین می‌شود. تنوع نور، پس‌زمینه و قاب‌بندی نباید زاویه‌ای ساختگی به محصول بدهد. در حالت دوربری شفاف، هر ۹ خانه از نمای اصلی استفاده می‌کنند و پیکسل‌های مات پس از برش دوباره بررسی می‌شوند.

در حالت بازسازی، استودیو نقاط شاخص هر برش را با مرجع همان خانه مقایسه می‌کند. مثلث یعنی هندسهٔ نقاط ناسازگار است و ساخت عکس نهایی یا مشابه از آن پیشنهاد مسدود می‌شود. علامت سؤال یعنی شواهد کافی نیست و کاربر باید جزئیات را کنار عکس مرجع ببیند. در این وضعیت ساخت عکس همچنان ممکن است. حتی تطابق نقاط، تعداد سنگ‌ها یا اصالت محصول را ثابت نمی‌کند. نور، پس‌زمینه، سطح براق و پوشیدگی می‌توانند نتیجه را تحت تأثیر قرار دهند.

### مقیاس واقعی در صحنه

در سبک روی مدل، برای هر ۹ خانهٔ Seedream نمای نزدیک با تمرکز روی همان زیور درخواست می‌شود. هدف این است که امتداد زیور دست‌کم ۲۰ درصد ضلع کوتاه خانه باشد. این عدد راهنمای کادربندی است و با نزدیک شدن دوربین به دست می‌آید. ژست‌ها تصادفی می‌مانند. هیچ تولید مجدد خودکاری انجام نمی‌شود.

در هر ۹ پیشنهاد و عکس نهایی، تناسب زیور با بدن و عکس مرجع حفظ می‌شود. برای نمایش جزئیات، دوربین نزدیک‌تر می‌شود. برای دستبند باز و تقریباً مستقیم با مرز مشخص، نسبت پهنای معمول بدنه به طول کامل قطعه از عکس اصلی تخمین زده می‌شود. این نسبت راهنمای مدل است و اندازهٔ فیزیکی یا نسبت پهنا به مچ نیست. در صورت ابهام، تخمین عددی حذف می‌شود. اندازهٔ صریح محصول اولویت دارد.

در تولیدهای جدید، اندازهٔ ثبت‌شدهٔ محصول در صورت وجود همراه با نوع قطعه به مدل داده می‌شود. برای نتیجهٔ دقیق‌تر، واحد اندازه را هم بنویسید. برای مثال، قطر داخلی انگشتر را با واحد میلی‌متر ثبت کنید. برای نمایش درشت از نمای نزدیک استفاده می‌شود. بافت سطح، فاصله و نسبت قطعه به بدن یا اشیای هم‌عمق باید باورپذیر باشد.

در بررسی تخصصی، اختلاف واضح مقیاس با کد `scale` برای پیشنهاد و عکس نهایی هشدار ثبت می‌کند. بزرگ بودن قطعه در کادر به‌تنهایی نشانهٔ خطا نیست. این بررسی تخمین بصری است و نمی‌تواند ابعاد فیزیکی را از یک عکس بدون مرجع اندازه‌گیری کند.

### شناسنامه و کنترل تخصصی

در مسیر هوشمند Kie، قبل از تولید، Gemini 3.7 Flash از عکس‌های اصلی شناسنامهٔ فرم، سنگ‌ها، حلقه‌ها، قفل، فلز و نشانه‌های خاص را استخراج می‌کند. نسخهٔ معتبر برای همان برند و همان محتوای عکس‌ها به ترتیب ورودی نگه‌داری می‌شود. فقط در تولید بازسازی‌شده، شناسنامه هم به دستور تولید اضافه می‌شود. عکس‌های اصلی اولویت دارند.

پس از تولید، ۹ برش جدا در یک درخواست همراه با مرجع‌ها بررسی می‌شوند. عکس نهایی و ویرایش هوشمند نیز هر بار مستقیماً با اصل مقایسه می‌شوند. امتیاز ۹۸ به بالا بدون ابهام قابل قبول است. امتیاز ۹۵ تا ۹۷ یا ابهام به بررسی نیاز دارد. امتیاز کمتر از ۹۵ یا اختلاف قطعی، رأی منفی مدل را ثبت می‌کند و به تنهایی انتخاب کاربر را نمی‌بندد. اگر بازبین غیبت محصول را بدون ابهام گزارش کند، آن خانه فقط برای بزرگ‌نمایی در دسترس است. در گزارش‌های قدیمی، رد قطعی با امتیاز صفر و اختلاف فرم هم همین وضعیت را دارد. تشخیص مشکوک محلی پابرجاست. امتیاز مدل احتمال آماری نیست و روی دادهٔ واقعی کالیبره نشده است. اختلاف عکس نهایی هشدار دارد و دانلود یا ذخیره را قفل نمی‌کند.

شناسنامه اختیاری است. اگر اعتبارسنجی آن شکست بخورد، تولید با مرجع‌های اصلی ادامه دارد. نظر مدل دربارهٔ تطبیق در گزارش باقی می‌ماند. تشخیص محلی تغییر هندسه و کنترل پیکسل‌های دوربری همچنان مستقل و الزامی هستند. نتایج قدیمی تغییر نمی‌کنند.

پیش از شروع مجموعه، نور شدیداً نامناسب یا تاری شدیدِ تشخیص‌داده‌شده باعث درخواست عکس واضح‌تر، پیش از رزرو اعتبار می‌شود. بررسی وضوح تقریبی است. برای عکس‌های معمولی ابتدا عکس اصلی و تا چهار زاویهٔ دیگر ارسال می‌شود. در صورت نیاز، راهنمای نور و وضوح و نمای نزدیک از لبه‌های قابل تشخیص به آن‌ها اضافه می‌شود. در تولید نهایی، عکس منتخب آخرین مرجع و فقط راهنمای صحنه است. نماهای کمکی در کتابخانه ذخیره نمی‌شوند. آن‌ها فقط برای تولید به سرویس ارسال می‌شوند و در شناسنامه، شمارش زاویه‌ها و بررسی اصالت نقشی ندارند. نواحی کاملاً سوخته یا جزئیات محوشده قابل بازیابی نیستند.

`KIE_PRODUCT_REVIEW` defaults to true for Smart Kie jobs. Disabling it skips inventory and expert checks. Generation continues with the originals and local checks. Existing provider tasks may still finish. The [Kie vision endpoint](https://docs.kie.ai/market/gemini/gemini-3-7-flash-openai) receives originals (including transparent cutouts) and rendered candidates at up to 1280px. Vision calls consume additional provider credits outside the image quote. Manual adjustments remain local. No migration. The tenant-scoped storage path is `brands/{brand}/passports/v2-{digest}.json`. Look for `expert_available` and `expert` on the final fidelity report, or `cells[i].expert` on a grid. The legacy geometric flags and opaque-pixel checks are independent.

### مقایسهٔ اختیاری هر نسخه

دانلود عکس اصلی یا امضادار و ذخیره در کتابخانه از لحظهٔ آماده شدن عکس فعال است. ذخیره یا دانلود به‌معنای تأیید مطابقت نیست.

در «مقایسه با عکس اصلی» مرز تصویر را جابه‌جا کنید، بزرگ‌نمایی کنید و در صورت وجود، نماهای کمکی را هم ببینید. برای مقایسه نیازی به ثبت تأیید نیست. به این سه گروه توجه کنید.

1. فرم، ابعاد نسبی، ضخامت، تقارن یا نامتقارن بودن، اتصال‌ها، حلقه‌ها و قفل
2. رنگ هر بخش فلزی، بافت، پرداخت، خط‌وخش و حکاکی
3. تعداد، اندازه، تراش، رنگ و جای سنگ‌ها، پایه‌ها و چنگ‌ها، همچنین خالی ماندن بخش‌های بدون سنگ

در صورت اختلاف، به پیشنهادها برگردید یا مرجع مناسب‌تری انتخاب کنید. مقایسه رایگان است. امتیازها داخلی هستند و در رابط فقط هشدار اختلاف نمایش داده می‌شود. از صفحهٔ نهایی می‌توانید عکس را ویرایش کنید یا به پیشنهادها برگردید. انتخاب پیشنهاد به‌تنهایی هزینه ندارد. با زدن «ساخت عکس نهایی» حتی برای پیشنهاد قبلی، نسخهٔ تازه‌ای با Seedream 5.5 و هزینهٔ نمایش‌داده‌شده ساخته می‌شود. درخواست در حال پردازش یا در صف دوباره ارسال نمی‌شود. نسخه‌های قبلی در صفحهٔ نهایی در دسترس‌اند. موجودی زر در سربرگ و صفحهٔ اعتبار به پایین گرد می‌شود و محاسبهٔ هزینه تغییری نمی‌کند.

## Smart preview workflow · smart-grid-v12

The default Studio now starts from an existing product reference or a standalone upload. Advanced settings retain the classic flow. The six visual styles and nine directions per style live in backend/app/modules/generations/smart.py. Studio controls photography via the selected Smart style or Classic scene. The active profile supplies colors only for the set. Legacy style and lighting fields are ignored, including those in older session directions. The brand kit and generation request no longer accept a visual style field. Branding applies to the set only. Logos remain in the export workflow.

No migration. GenerationRequest.parameters_json stores the session, action, variation, optional batch and cell, private owner and direction, and the existing job ledger. A batch is one GeneratedAsset in managed storage. Its physical dimensions are read after EXIF normalization. A CSS grid reuses one authenticated blob. The worker crops one cell in memory for similar or final work, after checking brand and user. Saving marks a final as visible in the library without copying the image. Grid reports set a flag on the request for manual review. The worker checks nine fixed crops in row-major order and stores the reference index and status in integrity_findings_json.fidelity.cells. Local checks alone require no provider call. This does not detect misplaced grid boundaries or guarantee reconstructed identity.

Under /api/v1/brands/{brand_id}/generations

- POST accepts smart.action start with style and optional category, more with batch_id, similar or final with batch_id and cell 0–8. Pass client_request_id and quoted_units from GET /pricing (smart_preview, smart_final or smart_edit). Studio sends new_version=true for each explicit final action. Retransmit the same client ID after a lost response.
- GET with smart_session lists the caller's batches and finals. GET /{request_id} retains the original status polling contract. POST /{request_id}/review supports report for grids, optional confirm and independent save for completed finals. Confirmation records the creator, time and asset identity. Downloads, saving, drafting and calendar use do not require confirmation, including older results flagged review_required. Ownership and publication checks still apply.
- Kie uses createTask and recordInfo polling. Duplicate completed deliveries are ignored. Download errors keep the task for re-polling. An explicit terminal failure requires a confirmed retry and a new quote at the recorded rate. Unknown submission blocks resubmission.

New Smart requests use Seedream 5.5 on Kie regardless of legacy preview/final model settings. A grid is one square 2K task. Nine cells are extracted locally for inspection. Finals and AI edits use one 1K task each. Output ratio 4:5 uses a local crop from 3:4. Local adjustments do not call Kie.

Creative requests send originals, optional detail guides and the selected scene when applicable. Locked requests send only empty backgrounds or use text-to-image when no reference is needed. The 5,000-character prompt reserves space for the product lock and composition before optional inventory fields and notes. The full inventory remains available for review.

The studio quotes 6 Zar for the grid and 4 for a final or AI edit by default. Estimated Kie image cost is 6.30 credits for 2K or 3.60 for 1K plus 1.44 per submitted reference. The worker checks the estimate before submission. Vision charges are separate.

### Manual validation · pending explicit paid approval

Use one authorized photo per row. Record provider model and price, brand and palette, starting balance, timestamps, task IDs, decoded sheet dimensions and each boundary deviation. Compare all cells to the original at full zoom, choose a corner and compare the final scene and original side by side. Inspect stones, prongs, band, engraving, links, clasps, reflections and anatomy. Save, download and reopen the final, and confirm no further credit change. Never retry a malformed grid silently. Confirm separate budget before requesting additional suggestions.

| Piece | Sheet / final pixels | Grid alignment | Identity / anatomy | Diversity / brand | Selected vs final | Duration | Credits |
|---|---|---|---|---|---|---|---|
| Ring | pending | | | | | | |
| Necklace | pending | | | | | | |
| Earrings | pending | | | | | | |
| Bracelet | pending | | | | | | |
| Bangle | pending | | | | | | |
