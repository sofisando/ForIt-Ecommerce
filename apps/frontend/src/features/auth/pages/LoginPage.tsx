import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ApiError, getErrorMessage } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { FullPageLoader } from "@/shared/ui/spinner";
import { useAuth } from "../use-auth";
import { canAccess, homeForRole, safeFrom } from "../routing";
import { loginSchema, type LoginFormValues } from "../schemas";

export function LoginPage() {
  const { status, user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = safeFrom(searchParams.get("from"));
  const registerHref = from
    ? `/registro?from=${encodeURIComponent(from)}`
    : "/registro";

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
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
      const loggedUser = await login(values);
      const destination =
        from && canAccess(loggedUser.role, from)
          ? from
          : homeForRole(loggedUser.role);
      const firstName = loggedUser.name.split(/\s+/)[0] ?? loggedUser.name;
      toast.success(`Hola, ${firstName}`);
      navigate(destination, { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setError("password", {
          message: "Email o contraseña incorrectos",
        });
        return;
      }

      setError("root", { message: getErrorMessage(error) });
    }
  });

  const rootError = errors.root?.message;

  return (
    <div className="animate-slide-up space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">
          Ingresá a tu cuenta
        </h1>
        <p className="text-sm text-ink-500">
          Entrá para ver tu carrito y gestionar tus datos.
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
        <Field label="Email" htmlFor="login-email" error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="tu@email.com"
            {...register("email")}
          />
        </Field>

        <Field
          label="Contraseña"
          htmlFor="login-password"
          error={errors.password?.message}
          required
        >
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Tu contraseña"
            {...register("password")}
          />
        </Field>

        <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
          {isSubmitting ? "Ingresando..." : "Ingresar"}
        </Button>
      </form>

      <p className="text-center text-sm text-ink-500">
        ¿No tenés cuenta?{" "}
        <Link
          to={registerHref}
          className="font-semibold text-brand-700 hover:underline"
        >
          Crear cuenta
        </Link>
      </p>
    </div>
  );
}
