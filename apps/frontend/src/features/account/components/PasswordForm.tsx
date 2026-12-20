import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { changePassword } from "../api";
import { passwordSchema, type PasswordFormValues } from "../schemas";

export function PasswordForm() {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset();
      toast.success("Contraseña actualizada");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError("currentPassword", {
          message: "La contraseña actual no es correcta",
        });
        return;
      }

      const serverErrors = getFieldErrors(error);

      if (serverErrors.currentPassword) {
        setError("currentPassword", {
          type: "server",
          message: serverErrors.currentPassword,
        });
        return;
      }

      if (serverErrors.newPassword) {
        setError("newPassword", {
          type: "server",
          message: serverErrors.newPassword,
        });
        return;
      }

      if (error instanceof ApiError && error.status === 400) {
        setError("newPassword", { message: getErrorMessage(error) });
        return;
      }

      setError("root", { message: getErrorMessage(error) });
    }
  });

  const rootError = errors.root?.message;

  return (
    <form className="space-y-4" onSubmit={onSubmit} noValidate>
      {rootError && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {rootError}
        </div>
      )}

      <Field
        label="Contraseña actual"
        htmlFor="account-current-password"
        error={errors.currentPassword?.message}
        required
      >
        <Input
          id="account-current-password"
          type="password"
          autoComplete="current-password"
          {...register("currentPassword")}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nueva contraseña"
          htmlFor="account-new-password"
          error={errors.newPassword?.message}
          hint="Entre 8 y 72 caracteres"
          required
        >
          <Input
            id="account-new-password"
            type="password"
            autoComplete="new-password"
            {...register("newPassword")}
          />
        </Field>

        <Field
          label="Repetir nueva contraseña"
          htmlFor="account-confirm-password"
          error={errors.confirmPassword?.message}
          required
        >
          <Input
            id="account-confirm-password"
            type="password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
        </Field>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Actualizando..." : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
