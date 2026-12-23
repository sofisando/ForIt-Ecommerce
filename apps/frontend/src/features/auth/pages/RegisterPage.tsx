import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormSetError } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { FullPageLoader } from "@/shared/ui/spinner";
import { useAuth } from "../use-auth";
import { registerRequest } from "../api";
import { canAccess, homeForRole, safeFrom } from "../routing";
import { registerSchema, type RegisterFormValues } from "../schemas";

const REGISTER_FIELDS = [
  "name",
  "DNI",
  "email",
  "password",
  "confirmPassword",
] as const;

function applyServerFieldErrors(
  error: unknown,
  setError: UseFormSetError<RegisterFormValues>,
): boolean {
  const fieldErrors = getFieldErrors(error);
  let applied = false;

  for (const [field, message] of Object.entries(fieldErrors)) {
    if ((REGISTER_FIELDS as readonly string[]).includes(field)) {
      setError(field as (typeof REGISTER_FIELDS)[number], {
        type: "server",
        message,
      });
      applied = true;
    }
  }

  return applied;
}

export function RegisterPage() {
  const { status, user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = safeFrom(searchParams.get("from"));
  const loginHref = from
    ? `/login?from=${encodeURIComponent(from)}`
    : "/login";

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      DNI: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  if (status === "loading") {
    return <FullPageLoader label="Verificando sesión..." />;
  }

  if (status === "authenticated" && user) {
    const destination =
      from && canAccess(user.role, from) ? from : homeForRole(user.role);
    return <Navigate to={destination} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    try {
      await registerRequest({
        name: values.name.trim(),
        DNI: values.DNI.trim(),
        email: values.email.trim(),
        password: values.password,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("email", {
          message: "Ya existe una cuenta con ese email",
        });
        return;
      }

      if (applyServerFieldErrors(error, setError)) return;

      setError("root", { message: getErrorMessage(error) });
      return;
    }

    try {
      const loggedUser = await login({
        email: values.email.trim(),
        password: values.password,
      });
      const destination =
        from && canAccess(loggedUser.role, from)
          ? from
          : homeForRole(loggedUser.role);
      toast.success("Cuenta creada. ¡Te damos la bienvenida!");
      navigate(destination, { replace: true });
    } catch {
      toast.success("Cuenta creada. Ingresá con tu email y contraseña.");
      navigate(loginHref, { replace: true });
    }
  });

  const rootError = errors.root?.message;

  return (
    <div className="animate-slide-up space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">
          Crear tu cuenta
        </h1>
        <p className="text-sm text-ink-500">
          Registrate para comprar y guardar tu carrito.
        </p>
      </div>

      {rootError && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          {rootError}
        </div>
      )}

      <form className="space-y-4" onSubmit={onSubmit} noValidate>
        <Field label="Nombre" htmlFor="register-name" error={errors.name?.message} required>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Nombre y apellido"
            {...register("name")}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="DNI"
            htmlFor="register-dni"
            error={errors.DNI?.message}
            hint="7 u 8 dígitos, sin puntos"
            required
          >
            <Input
              id="register-dni"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="12345678"
              maxLength={8}
              {...register("DNI")}
            />
          </Field>

          <Field
            label="Email"
            htmlFor="register-email"
            error={errors.email?.message}
            required
          >
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="tu@email.com"
              {...register("email")}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Contraseña"
            htmlFor="register-password"
            error={errors.password?.message}
            hint="Mínimo 8 caracteres"
            required
          >
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Contraseña"
              {...register("password")}
            />
          </Field>

          <Field
            label="Repetir contraseña"
            htmlFor="register-confirm"
            error={errors.confirmPassword?.message}
            required
          >
            <Input
              id="register-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repetí la contraseña"
              {...register("confirmPassword")}
            />
          </Field>
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Creando cuenta..." : "Crear cuenta"}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-500">
        ¿Ya tenés cuenta?{" "}
        <Link
          to={loginHref}
          className="font-semibold text-brand-700 hover:underline"
        >
          Ingresar
        </Link>
      </p>
    </div>
  );
}
