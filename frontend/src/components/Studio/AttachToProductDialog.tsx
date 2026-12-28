import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Check } from "lucide-react"
import { useEffect, useState } from "react"

import { LibraryService } from "@/client"
import { ProductPickerDialog } from "@/components/Studio/ProductPickerDialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"

export type AttachPayload = {
  originalImageIds: string[]
  generatedAssetIds: string[]
}

/**
 * Associates existing brand assets with a product. Organization only:
 * no regeneration, no credits, no file copies. The confirmation spells
 * out exactly which images will be associated before anything changes.
 */
export function AttachToProductDialog({
  payload,
  open,
  onOpenChange,
}: {
  payload: AttachPayload
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { brand } = useBrand()
  const { t, formatNumber } = useI18n()
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const queryClient = useQueryClient()
  const [stage, setStage] = useState<"picker" | "confirm">("picker")
  const [productId, setProductId] = useState<string | null>(null)
  const [productName, setProductName] = useState("")
  const [includeSource, setIncludeSource] = useState(
    payload.originalImageIds.length > 0 && payload.generatedAssetIds.length > 0,
  )

  useEffect(() => {
    if (open) {
      setStage("picker")
      setProductId(null)
      setIncludeSource(
        payload.originalImageIds.length > 0 &&
          payload.generatedAssetIds.length > 0,
      )
    }
  }, [open, payload.originalImageIds.length, payload.generatedAssetIds.length])

  const attach = useMutation({
    mutationFn: async (target: string) =>
      (
        await LibraryService.attachAssetsToProduct({
          path: { brand_id: brand?.id ?? "", product_id: target },
          body: {
            original_image_ids: includeSource ? payload.originalImageIds : [],
            generated_asset_ids: payload.generatedAssetIds,
          },
        })
      ).data,
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["library", brand?.id] })
      void queryClient.invalidateQueries({
        queryKey: ["library-standalone", brand?.id],
      })
      void queryClient.invalidateQueries({
        queryKey: ["generation", brand?.id],
      })
      void queryClient.invalidateQueries({ queryKey: ["product", brand?.id] })
      void queryClient.invalidateQueries({ queryKey: ["products", brand?.id] })
      void queryClient.invalidateQueries({
        queryKey: ["generations", brand?.id],
      })
      showSuccessToast(
        t("Attached {count} image(s) to the product", {
          count: result.attached_originals + result.attached_generated,
        }),
      )
      onOpenChange(false)
    },
    onError: handleError.bind(showErrorToast),
  })

  if (!productId) {
    return (
      <ProductPickerDialog
        open={open && stage === "picker"}
        onOpenChange={(next) => {
          if (!next) onOpenChange(false)
        }}
        onPick={(id, name) => {
          setProductId(id)
          setProductName(name)
          setStage("confirm")
        }}
        closeOnPick={false}
        triggerLabel={t("Attach to product")}
      />
    )
  }

  return (
    <Dialog open={open && stage === "confirm"} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <div className="grid gap-4">
          <p className="text-sm font-medium">
            {t("Associate with {name}?", { name: productName })}
          </p>
          <ul className="grid gap-2 text-sm text-muted-foreground">
            {payload.generatedAssetIds.length > 0 ? (
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-success" aria-hidden="true" />
                {t("{count} generated image(s)", {
                  count: formatNumber(payload.generatedAssetIds.length),
                })}
              </li>
            ) : null}
            {payload.originalImageIds.length > 0 ? (
              <li className="flex items-center gap-2">
                <Checkbox
                  id="attach-source"
                  checked={includeSource}
                  onCheckedChange={(checked) =>
                    setIncludeSource(checked === true)
                  }
                />
                <Label htmlFor="attach-source" className="font-normal">
                  {t("{count} source photo(s)", {
                    count: formatNumber(payload.originalImageIds.length),
                  })}
                </Label>
              </li>
            ) : null}
          </ul>
          <p className="text-xs text-muted-foreground">
            {t("No generation runs and no credits are consumed.")}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setProductId(null)
                setStage("picker")
              }}
            >
              {t("Back")}
            </Button>
            <LoadingButton
              onClick={() => attach.mutate(productId)}
              loading={attach.isPending}
            >
              {t("Attach")}
            </LoadingButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
