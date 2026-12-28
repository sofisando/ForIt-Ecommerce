import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, TicketPercent } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCategories } from "@/features/catalog/hooks/use-products";
import { useAdminProducts } from "@/features/admin/products/hooks/use-admin-products";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
import type { CreateDiscountInput, DiscountType } from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/empty-state";
import { ErrorState } from "@/shared/ui/error-state";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Select } from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  useAdminDiscount,
  useCreateDiscount,
  useUpdateDiscount,
} from "../hooks/use-admin-discounts";
import {
  discountSchema,
  parseDiscountNumber,
  toDateTimeLocal,
  type DiscountFormValues,
} from "../schemas";

const DISCOUNT_FIELDS = [
  "name",
  "code",
  "type",
  "value",
  "active",
  "dateFrom",
  "dateTo",
  "productsApplied",
  "categoriesApplied",
] as const;

function createDefaultValues(): DiscountFormValues {
  const dateFrom = new Date();
  const dateTo = new Date(dateFrom.getTime() + 30 * 24 * 60 * 60 * 1000);

  return {
    name: "",
    code: "",
    type: "PERCENTAGE",
    value: "",
    active: true,
    dateFrom: toDateTimeLocal(dateFrom),
    dateTo: toDateTimeLocal(dateTo),
    productsApplied: [],
    categoriesApplied: [],
  };
}

export function AdminDiscountFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const discountQuery = useAdminDiscount(isEdit ? id : undefined);
  const categoriesQuery = useCategories();
  const productsQuery = useAdminProducts({ page: 1, limit: 100 });
  const createDiscount = useCreateDiscount();
  const updateDiscount = useUpdateDiscount();
  const isPending = createDiscount.isPending || updateDiscount.isPending;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<DiscountFormValues>({
    resolver: zodResolver(discountSchema),
    defaultValues: createDefaultValues(),
  });

  useEffect(() => {
    const discount = discountQuery.data;

    if (!isEdit || !discount) return;

    reset({
      name: discount.name,
      code: discount.code ?? "",
      type: discount.type,
      value: String(discount.value),
      active: discount.active,
      dateFrom: toDateTimeLocal(discount.dateFrom),
      dateTo: toDateTimeLocal(discount.dateTo),
      productsApplied: discount.productsApplied,
      categoriesApplied: discount.categoriesApplied,
    });
  }, [isEdit, discountQuery.data, reset]);

  if (isEdit && discountQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (isEdit && discountQuery.isError) {
    const notFound =
      discountQuery.error instanceof ApiError &&
      discountQuery.error.status === 404;

    if (notFound) {
      return (
        <EmptyState
          icon={TicketPercent}
          title="Descuento no encontrado"
          description="Puede que se haya eliminado o que el enlace no sea correcto."
          action={
            <Button asChild>
              <Link to="/admin/descuentos">Volver a descuentos</Link>
            </Button>
          }
        />
      );
    }

    return (
      <ErrorState
        title="No pudimos cargar el descuento"
        message={getErrorMessage(discountQuery.error)}
        onRetry={() => void discountQuery.refetch()}
      />
    );
  }

  const categories = categoriesQuery.data?.items ?? [];
  const products = productsQuery.data?.items ?? [];
  const selectedType = watch("type");
  const selectedCategories = watch("categoriesApplied");
  const selectedProducts = watch("productsApplied");

  const toggleId = (
    field: "categoriesApplied" | "productsApplied",
    value: string,
  ) => {
    const current = getValues(field);
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];

    setValue(field, next, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    const value = parseDiscountNumber(values.value);

    if (value === null) {
      setError("value", { message: "Ingresá un valor válido" });
      return;
    }

    const input: CreateDiscountInput = {
      name: values.name.trim(),
      type: values.type as DiscountType,
      value,
      code: values.code.trim() ? values.code.trim().toUpperCase() : null,
      active: values.active,
      dateFrom: new Date(values.dateFrom).toISOString(),
      dateTo: new Date(values.dateTo).toISOString(),
      productsApplied: values.productsApplied,
      categoriesApplied: values.categoriesApplied,
    };

    try {
      if (isEdit && id) {
        await updateDiscount.mutateAsync({ id, input });
      } else {
        await createDiscount.mutateAsync(input);
      }

      navigate("/admin/descuentos", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError("code", {
          message: "Ya existe un descuento con ese código",
        });
        return;
      }

      if (error instanceof ApiError && error.status === 404) {
        setError("root", {
          message:
            "No se encontró el descuento o alguno de los productos/categorías seleccionados.",
        });
        return;
      }

      const serverErrors = getFieldErrors(error);
      let applied = false;

      for (const field of DISCOUNT_FIELDS) {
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
  const valueLabel =
    selectedType === "PERCENTAGE" ? "Porcentaje (%)" : "Monto fijo ($)";

  return (
    <div className="space-y-6">
      <Link
        to="/admin/descuentos"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a descuentos
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
          {isEdit ? "Editar descuento" : "Nuevo descuento"}
        </h1>
        <p className="text-sm text-ink-500">
          Dejá el código vacío para crear una oferta automática; con código se
          canjea como cupón en el carrito.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del descuento</CardTitle>
          <CardDescription>
            Los descuentos se calculan siempre en el backend al ver el carrito y
            al confirmar el pedido.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={onSubmit} noValidate>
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
                htmlFor="discount-name"
                error={errors.name?.message}
                required
              >
                <Input
                  id="discount-name"
                  type="text"
                  maxLength={120}
                  placeholder="Ej.: 20% en Notebooks"
                  {...register("name")}
                />
              </Field>

              <Field
                label="Código de cupón"
                htmlFor="discount-code"
                error={errors.code?.message}
                info="Opcional. 3 a 30 caracteres: letras, números, - o _. Vacío = oferta automática; con código se canjea como cupón en el carrito."
              >
                <Input
                  id="discount-code"
                  type="text"
                  maxLength={30}
                  placeholder="Ej.: BIENVENIDO10"
                  className="uppercase"
                  {...register("code")}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Tipo"
                htmlFor="discount-type"
                error={errors.type?.message}
                info="Porcentaje descuenta un % del precio de cada producto. Monto fijo descuenta un importe por unidad."
                required
              >
                <Select id="discount-type" {...register("type")}>
                  <option value="PERCENTAGE">Porcentaje</option>
                  <option value="FIXED_AMOUNT">Monto fijo</option>
                </Select>
              </Field>

              <Field
                label={valueLabel}
                htmlFor="discount-value"
                error={errors.value?.message}
                info={
                  selectedType === "PERCENTAGE"
                    ? "Entre 1 y 100, hasta 2 decimales. Se aplica sobre el precio de cada producto."
                    : "Mayor a 0, hasta 2 decimales. Se descuenta por cada unidad del producto."
                }
                required
              >
                <Input
                  id="discount-value"
                  type="text"
                  inputMode="decimal"
                  placeholder={selectedType === "PERCENTAGE" ? "20" : "50"}
                  {...register("value")}
                />
              </Field>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-ink-800">
                  Estado
                </span>
                <label
                  htmlFor="discount-active"
                  className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-ink-800"
                >
                  <input
                    id="discount-active"
                    type="checkbox"
                    className="h-4 w-4 rounded border-line accent-brand-600"
                    {...register("active")}
                  />
                  Activo
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Vigente desde"
                htmlFor="discount-date-from"
                error={errors.dateFrom?.message}
                required
              >
                <Input
                  id="discount-date-from"
                  type="datetime-local"
                  {...register("dateFrom")}
                />
              </Field>

              <Field
                label="Vigente hasta"
                htmlFor="discount-date-to"
                error={errors.dateTo?.message}
                required
              >
                <Input
                  id="discount-date-to"
                  type="datetime-local"
                  {...register("dateTo")}
                />
              </Field>
            </div>

            <div className="space-y-4 border-t border-line pt-5">
              <div>
                <h2 className="text-sm font-semibold text-ink-900">
                  Alcance del descuento
                </h2>
                <p className="mt-1 text-xs text-ink-500">
                  Si no seleccionás categorías ni productos, el descuento aplica
                  a todo el carrito.
                </p>
              </div>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink-800">
                  Categorías ({selectedCategories.length} seleccionadas)
                </legend>
                {categoriesQuery.isLoading ? (
                  <Skeleton className="h-20 rounded-xl" />
                ) : categoriesQuery.isError ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <span>No pudimos cargar las categorías.</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void categoriesQuery.refetch()}
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : categories.length === 0 ? (
                  <p className="text-xs text-ink-500">
                    No hay categorías creadas.
                  </p>
                ) : (
                  <div className="grid max-h-52 gap-2 overflow-y-auto rounded-xl border border-line bg-ink-50/40 p-3 sm:grid-cols-2">
                    {categories.map((category) => (
                      <label
                        key={category.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-700 hover:bg-surface"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-line accent-brand-600"
                          checked={selectedCategories.includes(category.id)}
                          onChange={() =>
                            toggleId("categoriesApplied", category.id)
                          }
                        />
                        {category.name}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-sm font-medium text-ink-800">
                  Productos ({selectedProducts.length} seleccionados)
                </legend>
                {productsQuery.isLoading ? (
                  <Skeleton className="h-24 rounded-xl" />
                ) : productsQuery.isError ? (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    <span>No pudimos cargar los productos.</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void productsQuery.refetch()}
                    >
                      Reintentar
                    </Button>
                  </div>
                ) : products.length === 0 ? (
                  <p className="text-xs text-ink-500">No hay productos.</p>
                ) : (
                  <div className="grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-line bg-ink-50/40 p-3 sm:grid-cols-2">
                    {products.map((product) => (
                      <label
                        key={product.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-700 hover:bg-surface"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-line accent-brand-600"
                          checked={selectedProducts.includes(product.id)}
                          onChange={() =>
                            toggleId("productsApplied", product.id)
                          }
                        />
                        <span className="min-w-0 truncate">{product.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
                <Link to="/admin/descuentos">Cancelar</Link>
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Guardando..."
                  : isEdit
                    ? "Guardar cambios"
                    : "Crear descuento"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
