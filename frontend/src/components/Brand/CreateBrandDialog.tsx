import { useMutation } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import type { ReactNode } from "react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { useBrand } from "@/hooks/useBrand"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { handleError } from "@/utils"

export function CreateBrandDialog({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const { showErrorToast, showSuccessToast } = useCustomToast()
  const { createBrand } = useBrand()
  const { t } = useI18n()

  const mutation = useMutation({
    mutationFn: async () => createBrand(name),
    onSuccess: () => {
      showSuccessToast(t("Brand created"))
      setName("")
      setOpen(false)
    },
    onError: handleError.bind(showErrorToast),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <Plus className="mr-1 h-4 w-4" /> {t("New brand")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("Create brand")}</DialogTitle>
          <DialogDescription>
            {t("Add a jewelry brand workspace. You become its owner.")}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim()) mutation.mutate()
          }}
        >
          <div className="grid gap-2 py-2">
            <Label htmlFor="brand-name">{t("Brand name")}</Label>
            <Input
              id="brand-name"
              maxLength={255}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t("e.g. Aurum Atelier")}
              autoFocus
            />
          </div>
          <DialogFooter>
            <LoadingButton
              type="submit"
              disabled={!name.trim()}
              loading={mutation.isPending}
            >
              {mutation.isPending ? t("Creating...") : t("Create brand")}
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
