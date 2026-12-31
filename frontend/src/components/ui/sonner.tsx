import {
  CircleCheck,
  CircleX,
  Info,
  Loader2,
  TriangleAlert,
  X,
} from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { useI18n } from "@/i18n"
import "./sonner.css"

const action =
  "apple-press min-h-11 rounded-xl px-2 font-bold text-primary hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"

export function Toaster(props: ToasterProps) {
  const { dir, language, t } = useI18n()
  return (
    <Sonner
      dir={dir}
      position="bottom-center"
      containerAriaLabel={t("Notifications")}
      className="studio-toaster"
      closeButton
      duration={4500}
      visibleToasts={3}
      offset={{ bottom: "var(--toast-bottom)" }}
      mobileOffset={{ bottom: "var(--toast-bottom)", left: 12, right: 12 }}
      icons={{
        success: <CircleCheck />,
        info: <Info />,
        warning: <TriangleAlert />,
        error: <CircleX />,
        loading: <Loader2 className="motion-safe:animate-spin" />,
        close: <X className="size-4" />,
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel:
          language === "fa" ? "بستن پیام" : "Dismiss message",
        classNames: {
          toast:
            "flex items-center gap-2 rounded-2xl border bg-popover py-2 ps-3 pe-1 text-start text-sm leading-6 text-popover-foreground shadow-lg",
          content: "min-w-0 flex-1",
          title: "text-pretty font-semibold",
          description: "text-muted-foreground",
          icon: "grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-primary [&_svg]:size-5",
          closeButton:
            "apple-press order-last grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          actionButton: action,
          cancelButton: action,
        },
      }}
      {...props}
    />
  )
}
