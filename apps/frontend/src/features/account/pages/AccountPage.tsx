import { KeyRound, UserRound } from "lucide-react";
import { useAuth } from "@/features/auth/use-auth";
import { Badge } from "@/shared/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";
import { PasswordForm } from "../components/PasswordForm";
import { ProfileForm } from "../components/ProfileForm";

export function AccountPage() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title="Mi cuenta"
        description="Actualizá tus datos personales y tu contraseña."
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Datos personales</CardTitle>
              <CardDescription>
                Tu email se usa para iniciar sesión.
              </CardDescription>
            </div>
            <Badge
              variant={user.role === "ADMIN" ? "brand" : "neutral"}
              className="ml-auto"
            >
              {user.role === "ADMIN" ? "Administrador" : "Cliente"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ProfileForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Contraseña</CardTitle>
              <CardDescription>
                Usá una contraseña que no reutilices en otros sitios.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
    </div>
  );
}
