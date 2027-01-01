import { expect, fn } from "storybook/test"
import { Fixture } from "../../../.storybook/Fixture"
import preview from "../../../.storybook/preview"
import { SmartResult } from "./SmartResult"

const meta = preview.meta({
  component: SmartResult,
  decorators: [
    (Story) => (
      <Fixture>
        <Story />
      </Fixture>
    ),
  ],
})
const args = {
  retry: fn(),
  retrying: false,
  data: {
    id: "example",
    brand_id: "sample",
    product_id: null,
    brand_profile_id: null,
    brand_model_id: null,
    mode: "studio",
    aspect_ratio: "1:1",
    status: "failed",
    provider: "fake",
    model: null,
    prompt_version: "example",
    parameters_json: {
      kind: "grid",
      session_id: "demo",
      smart_style: "luxury",
      retry_zar: 10,
    },
    error_message: null,
    created_at: "2026-12-20T10:00:00Z",
    updated_at: "2026-12-20T10:00:00Z",
    assets: [],
  },
} as const
export const FailedPreview = meta.story({
  args: { ...args, data: { ...args.data, assets: [] } },
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole("alert")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: /تلاش دوباره/ }))
    await expect(args.retry).toHaveBeenCalledTimes(1)
  },
})

export const ProtectedBackgrounds = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      assets: [],
      status: "completed",
      parameters_json: { ...args.data.parameters_json, strategy: "lock" },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/محصول قفل شده/)).toBeVisible()
    await expect(canvas.getByText(/زاویه و رنگ قطعه/)).toBeVisible()
    await expect(
      canvas.getByRole("button", { name: /ساخت عکس نهایی/ }),
    ).toBeDisabled()
  },
})

export const ReconstructedProduct = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      assets: [],
      status: "completed",
      parameters_json: { ...args.data.parameters_json, strategy: "creative" },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/محصول بازسازی شده/)).toBeVisible()
    await expect(canvas.getByText(/پس‌زمینه شفاف/)).toBeVisible()
  },
})

export const OptionalComparison = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      status: "completed",
      parameters_json: {
        ...args.data.parameters_json,
        kind: "final",
        cell: 8,
        source_image_id: "original",
        review_required: true,
      },
      assets: [
        {
          id: "sample-final",
          content_type: "image/png",
          width: 1024,
          height: 1024,
          integrity_status: "needs_review",
          integrity_findings_json: {},
          created_at: args.data.created_at,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/ساخت نسخه دیگر/)).not.toBeInTheDocument()
    await expect(canvas.getByText(/پیش از انتشار، جزئیات طلا/)).toBeVisible()
    for (const name of [
      "دانلود عکس",
      "ذخیره در کتابخانه",
      "مقایسه با عکس اصلی",
    ]) {
      await expect(canvas.getByRole("button", { name })).toBeEnabled()
    }
  },
})

export const CheckedGrid = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      status: "completed",
      assets: [
        {
          id: "grid-checked",
          width: 2048,
          height: 2048,
          content_type: "image/png",
          integrity_status: "needs_review",
          created_at: args.data.created_at,
          integrity_findings_json: {
            fidelity: {
              cells: Array.from({ length: 9 }, () => ({
                status: "inconclusive",
                view: 0,
              })),
            },
          },
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/علامت سؤال/)).toBeVisible()
  },
})

export const ExpertMismatch = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      status: "completed",
      parameters_json: {
        ...args.data.parameters_json,
        kind: "final",
        cell: 8,
        source_image_id: "original",
        review_required: true,
      },
      assets: [
        {
          id: "sample-final",
          content_type: "image/png",
          width: 1024,
          height: 1024,
          integrity_status: "needs_review",
          integrity_findings_json: {
            fidelity: {
              expert: {
                decision: "reject",
                score: 99,
                changed: ["links", "clasp", "scale"],
              },
            },
          },
          created_at: args.data.created_at,
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByText(/امتیاز مدل|از ۱۰۰/),
    ).not.toBeInTheDocument()
    await expect(
      canvas.getByText(
        /اختلاف در حلقه‌ها و اتصالات، قفل، اندازهٔ محصول نسبت به محیط/,
      ),
    ).toBeVisible()
    await expect(
      canvas.getByRole("button", { name: "دانلود عکس" }),
    ).toBeEnabled()
  },
})

export const PassportUnavailable = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      error_message: "Product passport unavailable",
      assets: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "درخواست تولید عکس ارسال نشد",
    )
    await expect(
      canvas.queryByRole("button", { name: /تلاش دوباره/ }),
    ).toBeNull()
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "نیازی به تغییر عکس نیست",
    )
    await expect(
      canvas.queryByRole("link", { name: "انتخاب عکس مرجع دیگر" }),
    ).toBeNull()
    await expect(
      canvas.getByRole("link", { name: "بازگشت به استودیو" }),
    ).toBeVisible()
  },
})

export const InsufficientProductDetail = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      error_message: "Product details not visible",
      assets: [],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "درخواست تولید عکس ارسال نشد",
    )
    await expect(
      canvas.queryByRole("button", { name: /تلاش دوباره/ }),
    ).toBeNull()
    await expect(
      canvas.getByRole("link", { name: "انتخاب عکس مرجع دیگر" }),
    ).toBeVisible()
  },
})

export const DirectGeneration = meta.story({
  beforeEach: () => {
    sessionStorage.setItem("smart-cell:direct-grid", "0")
    return () => sessionStorage.removeItem("smart-cell:direct-grid")
  },
  args: {
    ...args,
    data: {
      ...args.data,
      id: "direct-grid",
      provider: "kie",
      status: "completed",
      assets: [
        {
          id: "unverified",
          width: 2048,
          height: 2048,
          content_type: "image/png",
          integrity_status: "needs_review",
          created_at: args.data.created_at,
          integrity_findings_json: {
            fidelity: {
              cells: Array.from({ length: 9 }, () => ({
                status: "inconclusive",
                view: 0,
              })),
            },
          },
        },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: /بررسی دوباره/ }),
    ).toBeNull()
    await expect(canvas.getByText(/شواهد کافی/)).toBeVisible()
    await expect(
      canvas.getByRole("button", { name: /ساخت عکس نهایی/ }),
    ).toBeEnabled()
    await expect(
      canvas.getByRole("button", { name: /مشابه این بساز/ }),
    ).toBeEnabled()
  },
})

export const IncompleteCutout = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      assets: [],
      error_message: "Product cutout incomplete",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent("دوربری کامل نشد")
    await expect(
      canvas.getByRole("link", { name: "انتخاب عکس مرجع دیگر" }),
    ).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: /تلاش دوباره/ }),
    ).toBeNull()
  },
})
export const CutoutUnavailable = meta.story({
  args: {
    ...args,
    data: {
      ...args.data,
      assets: [],
      error_message: "Product cutout unavailable",
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "قفل محصول آماده نشد",
    )
    await expect(
      canvas.getByRole("link", { name: "بازگشت به استودیو" }),
    ).toBeVisible()
  },
})
