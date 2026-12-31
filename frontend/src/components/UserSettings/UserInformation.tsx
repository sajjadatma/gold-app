import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { UsersService, type UserUpdateMe } from "@/client"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingButton } from "@/components/ui/loading-button"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"
import { useI18n } from "@/i18n"
import { cn } from "@/lib/utils"
import { handleError } from "@/utils"

const createFormSchema = () =>
  z.object({
    full_name: z.string().max(30).optional(),
  })

type FormData = z.infer<ReturnType<typeof createFormSchema>>

const UserInformation = () => {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const [editMode, setEditMode] = useState(false)
  const [emailEditMode, setEmailEditMode] = useState(false)
  const { user: currentUser } = useAuth()
  const { t } = useI18n()
  const formSchema = useMemo(() => createFormSchema(), [])
  const emailFormSchema = useMemo(
    () =>
      z.object({
        new_email: z.email({ message: t("Invalid email address") }),
        current_password: z
          .string()
          .min(1, { message: t("Password is required") }),
      }),
    [t],
  )
  const emailForm = useForm<z.infer<typeof emailFormSchema>>({
    resolver: zodResolver(emailFormSchema),
    mode: "onBlur",
    defaultValues: { new_email: "", current_password: "" },
  })

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      full_name: currentUser?.full_name ?? undefined,
    },
  })

  useEffect(() => {
    form.reset({
      full_name: currentUser?.full_name ?? undefined,
    })
  }, [currentUser, form])

  const toggleEditMode = () => {
    setEditMode(!editMode)
  }

  const mutation = useMutation({
    mutationFn: (data: UserUpdateMe) =>
      UsersService.updateUserMe({ body: data }),
    onSuccess: () => {
      showSuccessToast(t("User updated successfully"))
      toggleEditMode()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries()
    },
  })

  const emailMutation = useMutation({
    mutationFn: (data: z.infer<typeof emailFormSchema>) =>
      UsersService.requestEmailChange({
        body: {
          new_email: data.new_email,
          current_password: data.current_password,
        },
      }),
    onSuccess: () => {
      showSuccessToast(t("Confirmation link sent to both addresses"))
      setEmailEditMode(false)
      emailForm.reset()
    },
    onError: handleError.bind(showErrorToast),
  })

  const onSubmitEmailChange = (data: z.infer<typeof emailFormSchema>) => {
    if (emailMutation.isPending) return
    emailMutation.mutate(data)
  }

  const onSubmit = (data: FormData) => {
    const updateData: UserUpdateMe = {}

    // only include fields that have changed
    if (data.full_name !== currentUser?.full_name) {
      updateData.full_name = data.full_name
    }

    mutation.mutate(updateData)
  }

  const onCancel = () => {
    form.reset()
    toggleEditMode()
  }

  return (
    <div className="max-w-md space-y-6">
      <h2 className="text-lg font-semibold">{t("User Information")}</h2>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
        >
          <FormField
            control={form.control}
            name="full_name"
            render={({ field }) =>
              editMode ? (
                <FormItem>
                  <FormLabel>{t("Full name")}</FormLabel>
                  <FormControl>
                    <Input type="text" autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              ) : (
                <FormItem>
                  <FormLabel>{t("Full name")}</FormLabel>
                  <p
                    className={cn(
                      "py-2 truncate max-w-sm",
                      !field.value && "text-muted-foreground",
                    )}
                  >
                    {field.value || t("N/A")}
                  </p>
                </FormItem>
              )
            }
          />

          <div className="flex gap-3">
            {editMode ? (
              <>
                <LoadingButton
                  type="submit"
                  loading={mutation.isPending}
                  disabled={!form.formState.isDirty}
                >
                  {t("Save")}
                </LoadingButton>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                  disabled={mutation.isPending}
                >
                  {t("Cancel")}
                </Button>
              </>
            ) : (
              <Button type="button" onClick={toggleEditMode}>
                {t("Edit")}
              </Button>
            )}
          </div>
        </form>
      </Form>

      {/* Email changes are a separate form so the two flows stay independent;
          the new address must be confirmed by email before it is applied.
          Outside form context, plain labels are used. */}
      <div className="flex flex-col gap-3">
        <Label>{t("Email")}</Label>
        {emailEditMode ? (
          <Form {...emailForm}>
            <form
              onSubmit={emailForm.handleSubmit(onSubmitEmailChange)}
              className="flex flex-col gap-3"
            >
              <FormField
                control={emailForm.control}
                name="new_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("New email")}</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        data-testid="new-email-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={emailForm.control}
                name="current_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Current password")}</FormLabel>
                    <FormControl>
                      <PasswordInput
                        autoComplete="current-password"
                        data-testid="current-password-input"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex gap-3">
                <LoadingButton type="submit" loading={emailMutation.isPending}>
                  {t("Send confirmation link")}
                </LoadingButton>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    emailForm.reset()
                    setEmailEditMode(false)
                  }}
                  disabled={emailMutation.isPending}
                >
                  {t("Cancel")}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <>
            <p className="truncate max-w-sm">{currentUser?.email}</p>
            <p className="text-xs text-muted-foreground">
              {t(
                "Changing your email requires confirming the new address by email.",
              )}
            </p>
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="change-email-button"
                onClick={() => setEmailEditMode(true)}
              >
                {t("Change email")}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default UserInformation
