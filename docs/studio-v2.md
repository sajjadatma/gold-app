# Studio image pipeline

Existing Studio, product picker, library, comparison, deterministic export and draft approval remain in use. GenerationRequest.parameters_json contains the private _job snapshot with internal pricing, task IDs and mask/background keys. It is filtered from generation responses. No schema migration is necessary. Legacy jobs cost one customer unit and retain their recorded integrity state.

## Deployment

Use uv sync --all-packages --group dev. Default demo settings use AI_PROVIDER=fake and IMAGE_PROVIDER=default. Configure IMAGE_PROVIDER=kie only on the API and the single existing arq worker with TASKS_EAGER=false and the same REDIS_URL. Run from backend using arq app.workers.tasks.WorkerSettings. Set KIE_API_KEY in the backend secret store. Studio will upload creative references to provider temporary storage, which returns bearer URLs. Obtain permission to transfer customer images and check retention terms before enabling. Only exact HTTPS hosts in KIE_OUTPUT_HOSTS may serve files. Keep that list restricted to verified provider CDNs. Disable HTTP client debug/request logging for signed URLs.

Official references:
- https://kie.ai/nano-banana-3
- https://kie.ai/gpt-image-2
- https://kie.ai/gpt-image-2-5
- https://docs.kie.ai/file-upload-api/upload-file-stream
- https://docs.kie.ai/market/common/get-task-detail
- https://docs.kie.ai/common-api/get-account-credits

Set KIE_MODEL to nano-banana-3 (default), gpt-image-2-5-sunburst, gpt-image-2-5-flare or gpt-image-2. GPT Image 2.5 renders 4:5 as 3:4, followed by a centered crop. Confirm live formats, prices, CDN domains and reference deletion before paid use. One Zar equals one Kie credit. Published task rates in 1K/2K/4K order are 6/10/16 for https://kie.ai/gpt-image-2 and https://kie.ai/gpt-image-2-5 (both variants) and 4/6/9 for https://kie.ai/nano-banana-3. These are a snapshot, not a live tariff feed. Update KIE_PRICES with positive integer credits keyed by model:resolution to override rates. STUDIO_PRICES applies to other providers. A sheet uses one 4K task. A locked final uses zero provider credits. Brand reservations use quoted units and historical records retain their original units. The superuser balance endpoint caches successful reads for 30 seconds and failures for five seconds.

The worker defers status reads via arq. It persists intent before POST, then the task ID. A crash before the ID is durable requires reconciliation in the provider console. Never resubmit an ambiguous operation. Timeouts can be retried by polling a known ID. The worker recovery cron picks up stranded processing requests by job ID. Review the Redis retry/expiry settings against KIE_TIMEOUT_SECONDS. No paid fallback.

## Verification and evaluation

Only a contained transparent source with an opaque core qualifies for deterministic compositing. Supply an accurate cutout with space around the piece. No inferred cutout on opaque photos. The original layer is reduced proportionally when necessary. The protected opaque core is compared before lossless PNG storage. A matching core does not establish background realism or absence of extra objects. Inspect edges, reflections, shadows and viewing angle. Inspect all creative results manually. Owner approval is checked before publishing and again in the worker.

Content Sheet requires STUDIO_SHEETS=true, an isolated source and 4, 6 or 10 cells. Default is off. White divider and contrast checks are conservative. Evaluate actual cell composition and subject visibility before rollout. No automatic fallback.

DINOv3 is optional. Review https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md including attribution, redistribution and trade controls. Confirm eligibility before commercial deployment. Obtain authorized official safetensors and config from https://huggingface.co/facebook/dinov3-vitb16-pretrain-lvd1689m and install compatible torch, transformers with DINOv3 support and safetensors in the worker environment. Point DINO_DIRECTORY at the read-only local snapshot. Reserve storage for the weights, runtime libraries and inference memory. Restart workers on weight changes. No startup download. CPU/MPS use float32 and CUDA uses float16. Similarity thresholds are exploratory. Unisolated creative outputs and missing weights require review. Similarity cannot verify authenticity or exact gemstone counts.

From backend run python -m scripts.evaluate_studio [transparent-ring.png ...] on authorized data. With no paths this uses a synthetic 1024px ring. It compares an unchanged and a partially erased sample and times the local path. Collect labeled real examples and benchmark each device before production. Exercise live Redis recovery, storage lifecycle for auxiliary masks and backgrounds, provider billing and download restrictions before enabling paid traffic.

## Smart preview workflow · smart-grid-v1

The default Studio now starts from an existing product reference or a standalone upload. Advanced settings retain the classic flow. The six visual styles and nine directions per style live in backend/app/modules/generations/smart.py. The product, photography cues and palette are snapshotted at submission. Branding applies to the set only. Logos remain in the export workflow.

No migration. GenerationRequest.parameters_json stores the session, action, variation, optional batch and cell, private owner and direction, and the existing job ledger. A batch is one GeneratedAsset in managed storage. Its physical dimensions are read after EXIF normalization. A CSS grid reuses one authenticated blob. The worker crops one cell in memory for similar or final work, after checking brand and user. Saving marks a final as visible in the library without copying the image. Grid reports set a flag on the request for manual review. There is no automated grid detector or guarantee of perfect identity.

Under /api/v1/brands/{brand_id}/generations

- POST accepts smart.action start with style and optional category, more with batch_id, similar or final with batch_id and cell 0–8. Pass client_request_id and quoted_units from GET /pricing (smart_preview or smart_final). Retransmit the same client ID after a lost response.
- GET with smart_session lists the caller's batches and finals. GET /{request_id} retains the original status polling contract. POST /{request_id}/review?action=save or report is idempotent.
- Kie uses createTask and recordInfo polling. Duplicate completed deliveries are ignored. Download errors keep the task for re-polling. An explicit terminal failure requires a confirmed retry and a new quote at the recorded rate. Unknown submission blocks resubmission.

Keep the original API and worker configuration above. Optional KIE_PREVIEW_MODEL and KIE_FINAL_MODEL each default to KIE_MODEL. STUDIO_GRID_INSET defaults to 0 pixels per edge. Nano Banana 3 uses image_input, one 2K grid for 6 Zar and one 1K final for 4 Zar. See https://kie.ai/nano-banana-3. For GPT Image 2.5 Sunburst and Flare, use the image-to-image endpoint with input_urls, aspect_ratio 1:1, resolution 2K for one grid and 1K for one final. For all models, send the primary original first, then up to four supporting views and finally the selected scene when needed. Published rates are 10 and 6 credits at https://kie.ai/gpt-image-2-5?model=gpt-image-2-5-sunburst-image-to-image . Check the live card and configured overrides before paid validation. See https://docs.kie.ai/market/common/get-task-detail for polling. A resolution label does not guarantee exact dimensions.

### Manual validation · pending explicit paid approval

Use one authorized photo per row. Record provider model and price, brand and palette, starting balance, timestamps, task IDs, decoded sheet dimensions and each boundary deviation. Compare all cells to the original at full zoom, choose a corner and compare the final scene and original side by side. Inspect stones, prongs, band, engraving, links, clasps, reflections and anatomy. Save, download and reopen the final, and confirm no further credit change. Never retry a malformed grid silently. Confirm separate budget before requesting additional suggestions.

| Piece | Sheet / final pixels | Grid alignment | Identity / anatomy | Diversity / brand | Selected vs final | Duration | Credits |
|---|---|---|---|---|---|---|---|
| Ring | pending | | | | | | |
| Necklace | pending | | | | | | |
| Earrings | pending | | | | | | |
| Bracelet | pending | | | | | | |
| Bangle | pending | | | | | | |
