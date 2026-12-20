import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/use-auth";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import {
  updateProfile,
  type UpdateProfileInput,
} from "../api";
import {
  profileSchema,
  type ProfileFormValues,
} from "../schemas";

const PROFILE_FIELDS = ["name", "email", "DNI"] as const;

export function ProfileForm() {
  const { user, refresh } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
      DNI: "",
    },
  });

  if (!user) return null;

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    const patch: UpdateProfileInput = {};

    if (values.name.trim() !== user.name) patch.name = values.name.trim();
    if (values.email.trim() !== user.email) patch.email = values.email.trim();
    if (values.DNI.trim()) patch.DNI = values.DNI.trim();

    if (Object.keys(patch).length === 0) {
      toast.info("No hay cambios para guardar");
      return;
    }

    try {
      await updateProfile(user.id, patch);
      await refresh();
      reset({
        name: values.name.trim(),
        email: values.email.trim(),
        DNI: "",
      });
      toast.success("Datos actualizados");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("email", { message: "Ya existe una cuenta con ese email" });
        return;
      }

      const serverErrors = getFieldErrors(error);
      let applied = false;

      for (const field of PROFILE_FIELDS) {
        if (serverErrors[field]) {
          setError(field, { type: "server", message: serverErrors[field] });
          applied = true;
        }
      }

      if (!applied) {
        setError("root", { message: getErrorMessage(error) });
      }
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nombre"
          htmlFor="account-name"
          error={errors.name?.message}
          required
        >
          <Input
            id="account-name"
            type="text"
            autoComplete="name"
            {...register("name")}
          />
        </Field>

        <Field
          label="Email"
          htmlFor="account-email"
          error={errors.email?.message}
          required
        >
          <Input
            id="account-email"
            type="email"
            autoComplete="email"
            {...register("email")}
          />
        </Field>
      </div>

      <Field
        label="DNI"
        htmlFor="account-dni"
        error={errors.DNI?.message}
        hint="Dejalo vacío para no cambiarlo. Si lo completás, usá 7 u 8 dígitos sin puntos."
      >
        <Input
          id="account-dni"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          placeholder="Sin cambios"
          {...register("DNI")}
        />
      </Field>

      <p className="text-xs text-ink-500">
        El rol de tu cuenta lo define el backend y no se puede cambiar desde
        acá.
      </p>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}
