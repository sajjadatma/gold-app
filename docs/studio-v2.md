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

Set KIE_MODEL to gpt-image-2-5-sunburst (default), gpt-image-2-5-flare, nano-banana-3 or gpt-image-2. GPT Image 2.5 renders 4:5 as 3:4, followed by a centered crop. Confirm live formats, prices, CDN domains and reference deletion before paid use. Provider prices are optional JSON rates keyed by model:resolution in KIE_PRICES. Missing rates, unavailable usage, token charges and failed costs remain unknown. Duration is not a price. Deterministic final renders use zero provider credits. STUDIO_PRICES is an independent provisional customer schedule per output, or per sheet. Version changes with STUDIO_PRICE_VERSION. A brand row lock serializes reservation. A partial batch retains charges only for completed concepts. A retry resumes the missing portion. GET /api/v1/admin/image-balance requires a superuser. Refresh is cached per process for 120 seconds.

The worker defers status reads via arq. It persists intent before POST, then the task ID. A crash before the ID is durable requires reconciliation in the provider console. Never resubmit an ambiguous operation. Timeouts can be retried by polling a known ID. The worker recovery cron picks up stranded processing requests by job ID. Review the Redis retry/expiry settings against KIE_TIMEOUT_SECONDS. No paid fallback.

## Verification and evaluation

Only a contained transparent source with an opaque core qualifies for deterministic compositing. Supply an accurate cutout with space around the piece. No inferred cutout on opaque photos. The original layer is reduced proportionally when necessary. The protected opaque core is compared before lossless PNG storage. A matching core does not establish background realism or absence of extra objects. Inspect edges, reflections, shadows and viewing angle. Inspect all creative results manually. Owner approval is checked before publishing and again in the worker.

Content Sheet requires STUDIO_SHEETS=true, an isolated source and 4, 6 or 10 cells. Default is off. White divider and contrast checks are conservative. Evaluate actual cell composition and subject visibility before rollout. No automatic fallback.

DINOv3 is optional. Review https://github.com/facebookresearch/dinov3/blob/main/LICENSE.md including attribution, redistribution and trade controls. Confirm eligibility before commercial deployment. Obtain authorized official safetensors and config from https://huggingface.co/facebook/dinov3-vitb16-pretrain-lvd1689m and install compatible torch, transformers with DINOv3 support and safetensors in the worker environment. Point DINO_DIRECTORY at the read-only local snapshot. Reserve storage for the weights, runtime libraries and inference memory. Restart workers on weight changes. No startup download. CPU/MPS use float32 and CUDA uses float16. Similarity thresholds are exploratory. Unisolated creative outputs and missing weights require review. Similarity cannot verify authenticity or exact gemstone counts.

From backend run python -m scripts.evaluate_studio [transparent-ring.png ...] on authorized data. With no paths this uses a synthetic 1024px ring. It compares an unchanged and a partially erased sample and times the local path. Collect labeled real examples and benchmark each device before production. Exercise live Redis recovery, storage lifecycle for auxiliary masks and backgrounds, provider billing and download restrictions before enabling paid traffic.
