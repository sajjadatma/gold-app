import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import {
  createFileRoute,
  Link as RouterLink,
  redirect,
  useNavigate,
} from "@tanstack/react-router"
import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { UsersService } from "@/client"
import { AuthLayout } from "@/components/Common/AuthLayout"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { PasswordInput } from "@/components/ui/password-input"
import { ensureSession } from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"
import { pageTitle, useI18n } from "@/i18n"
import { queryClient } from "@/query-client"
import { handleError } from "@/utils"

const searchSchema = z.object({
  token: z.string().optional().catch(""),
})

// The password policy is enforced by the backend (>=15 characters, rejects
// common passwords and the email local part); the form mirrors the length
// rule for instant feedback.
const MIN_PASSWORD_LENGTH = 15

// Invite-link setup form: the email comes from the link, not the form.
const createSetupFormSchema = (t: (key: string) => string) =>
  z
    .object({
      full_name: z.string().min(1, { message: t("Full Name is required") }),
      password: z
        .string()
        .min(1, { message: t("Password is required") })
        .min(MIN_PASSWORD_LENGTH, {
          message: t("Password must be at least 15 characters"),
        }),
      confirm_password: z
        .string()
        .min(1, { message: t("Password confirmation is required") }),
    })
    .refine((data) => data.password === data.confirm_password, {
      message: t("The passwords don't match"),
      path: ["confirm_password"],
    })

// No-token form: ask for an email and send the setup link.
const createLinkFormSchema = (t: (key: string) => string) =>
  z.object({
    email: z.email({ message: t("Invalid email address") }),
  })

type SetupFormData = z.infer<ReturnType<typeof createSetupFormSchema>>
type LinkFormData = z.infer<ReturnType<typeof createLinkFormSchema>>

export const Route = createFileRoute("/signup")({
  component: SignUp,
  validateSearch: searchSchema,
  beforeLoad: async ({ search }) => {
    const user = await ensureSession(queryClient)
    if (user) {
      throw redirect({
        to: "/",
      })
    }
    if (search.token) {
      // The invite link opens the setup form directly; nothing else is read
      // from the search params.
      return
    }
  },
  head: () => ({
    meta: [
      {
        title: pageTitle(
          "Sign Up - Jewelry Brand Studio",
          "ثبت‌نام - استودیوی برند جواهرات",
        ),
      },
    ],
  }),
})

function SignUp() {
  const { t } = useI18n()
  const { showErrorToast } = useCustomToast()
  const navigate = useNavigate()
  const { token } = Route.useSearch()
  const setupFormSchema = useMemo(() => createSetupFormSchema(t), [t])
  const linkFormSchema = useMemo(() => createLinkFormSchema(t), [t])
  const form = useForm<SetupFormData>({
    resolver: zodResolver(setupFormSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      full_name: "",
      password: "",
      confirm_password: "",
    },
  })
  const linkForm = useForm<LinkFormData>({
    resolver: zodResolver(linkFormSchema),
    mode: "onBlur",
    defaultValues: { email: "" },
  })

  const requestLinkMutation = useMutation({
    mutationFn: (email: string) =>
      UsersService.requestSignupEmail({ body: { email } }),
    onError: handleError.bind(showErrorToast),
  })

  const setupMutation = useMutation({
    mutationFn: (data: {
      token: string
      password: string
      full_name: string
    }) => UsersService.signup({ body: data }),
    onSuccess: async (response) => {
      // The server logs the browser in via the session cookie.
      queryClient.setQueryData(["currentUser"], response.data)
      await queryClient.invalidateQueries()
      navigate({ to: "/" })
    },
    onError: handleError.bind(showErrorToast),
  })

  const onSubmit = (data: SetupFormData) => {
    if (setupMutation.isPending) return
    setupMutation.mutate({
      token: token ?? "",
      password: data.password,
      full_name: data.full_name,
    })
  }

  if (token) {
    return (
      <AuthLayout>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col items-center gap-2 text-center">
              <h1 className="text-2xl font-bold">{t("Create an account")}</h1>
            </div>

            <div className="grid gap-4">
              <FormField
                control={form.control}
                name="full_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Full Name")}</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="full-name-input"
                        placeholder={t("User")}
                        type="text"
                        autoComplete="name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Password")}</FormLabel>
                    <FormControl>
                      <PasswordInput
                        data-testid="password-input"
                        placeholder={t("Password")}
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirm_password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("Confirm Password")}</FormLabel>
                    <FormControl>
                      <PasswordInput
                        data-testid="confirm-password-input"
                        placeholder={t("Confirm Password")}
                        autoComplete="new-password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <LoadingButton
                type="submit"
                className="w-full"
                loading={setupMutation.isPending}
              >
                {t("Sign Up")}
              </LoadingButton>
            </div>

            <div className="text-center text-sm">
              {t("Already have an account?")}{" "}
              <RouterLink to="/login" className="underline underline-offset-4">
                {t("Log In")}
              </RouterLink>
            </div>
          </form>
        </Form>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <Form {...linkForm}>
        <form
          onSubmit={linkForm.handleSubmit((data) => {
            if (requestLinkMutation.isPending) return
            requestLinkMutation.mutate(data.email)
          })}
          className="flex flex-col gap-6"
        >
          <div className="flex flex-col items-center gap-2 text-center">
            <h1 className="text-2xl font-bold">{t("Create an account")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("Enter your email and we'll send you a setup link.")}
            </p>
          </div>

          <div className="grid gap-4">
            <FormField
              control={linkForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("Email")}</FormLabel>
                  <FormControl>
                    <Input
                      data-testid="email-input"
                      placeholder={t("user@example.com")}
                      type="email"
                      autoComplete="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <LoadingButton
              type="submit"
              className="w-full"
              loading={requestLinkMutation.isPending}
            >
              {t("Send setup link")}
            </LoadingButton>
          </div>

          {requestLinkMutation.isSuccess ? (
            <p
              data-testid="signup-link-sent"
              className="text-center text-sm text-muted-foreground"
            >
              {t(
                "If that email can register, we sent a setup link to complete the account",
              )}
            </p>
          ) : null}

          <div className="text-center text-sm">
            {t("Already have an account?")}{" "}
            <RouterLink to="/login" className="underline underline-offset-4">
              {t("Log In")}
            </RouterLink>
          </div>
        </form>
      </Form>
    </AuthLayout>
  )
}
