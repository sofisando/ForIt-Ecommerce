import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ImagePlus, PackageX, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, type ChangeEvent } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ProductImage } from "@/features/catalog/components/ProductImage";
import { useCategories } from "@/features/catalog/hooks/use-products";
import {
  ApiError,
  getErrorMessage,
  getFieldErrors,
} from "@/shared/api/client";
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
import { Textarea } from "@/shared/ui/textarea";
import { releaseUploadedImage, type ProductInput } from "../api";
import { useAdminProduct } from "../hooks/use-admin-products";
import {
  useCreateProduct,
  useUpdateProduct,
  useUploadProductImage,
} from "../hooks/use-product-mutations";
import {
  IMAGE_UPLOAD_ACCEPT,
  parsePrice,
  parseStock,
  productSchema,
  validateImageFile,
  type ProductFormValues,
} from "../schemas";

function getUploadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 503) {
      return "El almacenamiento de imágenes no está configurado.";
    }

    if (error.status === 502) {
      return "No pudimos subir la imagen. Intentá de nuevo.";
    }
  }

  return getErrorMessage(error);
}

const PRODUCT_FIELDS = [
  "name",
  "description",
  "imageUrl",
  "price",
  "stock",
  "categoryId",
] as const;

export function ProductFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const productQuery = useAdminProduct(isEdit ? id : undefined);
  const categoriesQuery = useCategories();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const uploadImage = useUploadProductImage();
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadsRef = useRef<Set<string>>(new Set());
  const isPending = createProduct.isPending || updateProduct.isPending;
  const isUploading = uploadImage.isPending;

  const releasePublicId = useCallback((publicId: string) => {
    const normalized = publicId.trim();

    if (!normalized) return;

    pendingUploadsRef.current.delete(normalized);
    void releaseUploadedImage(normalized).catch(() => {});
  }, []);

  const releasePendingUploads = useCallback(() => {
    const publicIds = Array.from(pendingUploadsRef.current);
    pendingUploadsRef.current.clear();

    for (const publicId of publicIds) {
      void releaseUploadedImage(publicId).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handlePageHide = () => {
      releasePendingUploads();
    };

    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      releasePendingUploads();
    };
  }, [releasePendingUploads]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    watch,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      imageUrl: "",
      imagePublicId: "",
      price: "",
      stock: "0",
      categoryId: "",
      variants: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "variants",
  });

  const imageUrl = watch("imageUrl");
  const watchedVariants = watch("variants") ?? [];

  useEffect(() => {
    const product = productQuery.data;

    if (!isEdit || !product) return;

    reset({
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      imagePublicId: "",
      price: String(product.price),
      stock: String(product.stock),
      categoryId: product.categoryId,
      variants: (product.variants ?? []).map((variant) => ({
        id: variant.id,
        name: variant.name,
        price: variant.price === null ? "" : String(variant.price),
        stock: String(variant.stock),
        imageUrl: variant.imageUrl ?? "",
        imagePublicId: "",
      })),
    });
  }, [isEdit, productQuery.data, reset]);

  if (isEdit && productQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (isEdit && productQuery.isError) {
    const notFound =
      productQuery.error instanceof ApiError &&
      productQuery.error.status === 404;

    if (notFound) {
      return (
        <EmptyState
          icon={PackageX}
          title="Producto no encontrado"
          description="Puede que se haya eliminado o que el enlace no sea correcto."
          action={
            <Button asChild>
              <Link to="/admin/productos">Volver a productos</Link>
            </Button>
          }
        />
      );
    }

    return (
      <ErrorState
        title="No pudimos cargar el producto"
        message={getErrorMessage(productQuery.error)}
        onRetry={() => void productQuery.refetch()}
      />
    );
  }

  const categories = categoriesQuery.data?.items ?? [];

  const onSubmit = handleSubmit(async (values) => {
    clearErrors("root");

    const price = parsePrice(values.price);

    if (price === null) {
      setError("price", { message: "Ingresá un precio válido" });
      return;
    }

    const stock = parseStock(values.stock);

    if (stock === null) {
      setError("stock", {
        message: "Ingresá un número entero mayor o igual a 0",
      });
      return;
    }

    const productImagePublicId = values.imagePublicId?.trim();
    const input: ProductInput = {
      name: values.name.trim(),
      description: values.description.trim(),
      imageUrl: values.imageUrl.trim(),
      ...(productImagePublicId
        ? { imagePublicId: productImagePublicId }
        : {}),
      price,
      stock,
      categoryId: values.categoryId,
      variants: (values.variants ?? []).map((variant) => {
        const imagePublicId = variant.imagePublicId?.trim();

        return {
          ...(variant.id ? { id: variant.id } : {}),
          name: variant.name.trim(),
          price:
            variant.price.trim() === ""
              ? null
              : parsePrice(variant.price) ?? null,
          stock: parseStock(variant.stock) ?? 0,
          imageUrl: variant.imageUrl?.trim() ?? "",
          ...(imagePublicId ? { imagePublicId } : {}),
        };
      }),
    };

    try {
      if (isEdit && id) {
        await updateProduct.mutateAsync({ id, input });
      } else {
        await createProduct.mutateAsync(input);
      }

      pendingUploadsRef.current.clear();
      navigate("/admin/productos", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setError("root", {
          message: "El producto ya no existe. Puede haber sido eliminado.",
        });
        return;
      }

      const serverErrors = getFieldErrors(error);
      let applied = false;

      for (const field of PRODUCT_FIELDS) {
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

  const handleImageSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    clearErrors("imageUrl");

    const clientError = validateImageFile(file);

    if (clientError) {
      setError("imageUrl", { type: "server", message: clientError });
      event.target.value = "";
      return;
    }

    try {
      const previousPublicId = getValues("imagePublicId")?.trim();
      const result = await uploadImage.mutateAsync(file);
      setValue("imageUrl", result.url, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue("imagePublicId", result.publicId, {
        shouldDirty: true,
      });
      pendingUploadsRef.current.add(result.publicId);

      if (previousPublicId && previousPublicId !== result.publicId) {
        releasePublicId(previousPublicId);
      }

      toast.success("Imagen subida. Guardá el producto para aplicar los cambios.");
    } catch (error) {
      setError("imageUrl", {
        type: "server",
        message: getUploadErrorMessage(error),
      });
    } finally {
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
  };

  const handleRemoveImage = () => {
    const currentPublicId = getValues("imagePublicId")?.trim();

    if (currentPublicId) {
      releasePublicId(currentPublicId);
    }

    setValue("imageUrl", "", { shouldDirty: true, shouldValidate: true });
    setValue("imagePublicId", "", { shouldDirty: true });
    clearErrors("imageUrl");

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const handleVariantImageSelected = async (
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.target;
    const file = input.files?.[0];

    if (!file) return;

    const errorField = `variants.${index}.imageUrl` as const;
    clearErrors(errorField);

    const clientError = validateImageFile(file);

    if (clientError) {
      setError(errorField, { type: "server", message: clientError });
      input.value = "";
      return;
    }

    try {
      const previousPublicId = getValues(
        `variants.${index}.imagePublicId`,
      )?.trim();
      const result = await uploadImage.mutateAsync(file);
      setValue(`variants.${index}.imageUrl`, result.url, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setValue(`variants.${index}.imagePublicId`, result.publicId, {
        shouldDirty: true,
      });
      pendingUploadsRef.current.add(result.publicId);

      if (previousPublicId && previousPublicId !== result.publicId) {
        releasePublicId(previousPublicId);
      }

      toast.success(
        "Imagen de la opción subida. Guardá el producto para aplicar los cambios.",
      );
    } catch (error) {
      setError(errorField, {
        type: "server",
        message: getUploadErrorMessage(error),
      });
    } finally {
      input.value = "";
    }
  };

  const handleRemoveVariantImage = (index: number) => {
    const currentPublicId = getValues(
      `variants.${index}.imagePublicId`,
    )?.trim();

    if (currentPublicId) {
      releasePublicId(currentPublicId);
    }

    setValue(`variants.${index}.imageUrl`, "", {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue(`variants.${index}.imagePublicId`, "", { shouldDirty: true });
    clearErrors(`variants.${index}.imageUrl`);
  };

  const handleRemoveVariant = (index: number) => {
    const currentPublicId = getValues(
      `variants.${index}.imagePublicId`,
    )?.trim();

    if (currentPublicId) {
      releasePublicId(currentPublicId);
    }

    remove(index);
  };

  const rootError = errors.root?.message;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/productos"
        onClick={releasePendingUploads}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Volver a productos
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
          {isEdit ? "Editar producto" : "Nuevo producto"}
        </h1>
        <p className="text-sm text-ink-500">
          {isEdit
            ? "Actualizá los datos del producto."
            : "Completá los datos para agregarlo al catálogo."}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos del producto</CardTitle>
          <CardDescription>
            Los textos se muestran como texto plano en el catálogo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={onSubmit} noValidate>
            <input type="hidden" {...register("imageUrl")} />
            <input type="hidden" {...register("imagePublicId")} />
            {rootError && (
              <div
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {rootError}
              </div>
            )}

            <Field
              label="Nombre"
              htmlFor="product-name"
              error={errors.name?.message}
              info="Se muestra en el catálogo, el carrito y los pedidos. Máximo 120 caracteres."
              required
            >
              <Input
                id="product-name"
                type="text"
                maxLength={120}
                placeholder="Ej.: Producto destacado"
                {...register("name")}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Precio"
                htmlFor="product-price"
                error={errors.price?.message}
                info="Es el precio base del producto: mayor a 0 y hasta 2 decimales. Si agregás opciones sin precio propio, usan este precio."
                required
              >
                <Input
                  id="product-price"
                  type="text"
                  inputMode="decimal"
                  placeholder="1299.99"
                  {...register("price")}
                />
              </Field>

              <Field
                label="Stock"
                htmlFor="product-stock"
                error={errors.stock?.message}
                info="Es el stock base: unidades disponibles cuando el producto no tiene opciones. Si agregás opciones, el stock se controla por cada opción."
                required
              >
                <Input
                  id="product-stock"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="0"
                  {...register("stock")}
                />
              </Field>

              <Field
                label="Categoría"
                htmlFor="product-category"
                error={errors.categoryId?.message}
                info="Agrupa el producto en el catálogo y en los filtros de la tienda."
                infoAlign="right"
                required
              >
                <Select
                  id="product-category"
                  disabled={categoriesQuery.isLoading}
                  {...register("categoryId")}
                >
                  <option value="">
                    {categoriesQuery.isLoading
                      ? "Cargando categorías..."
                      : "Elegí una categoría"}
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {categoriesQuery.isError && (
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
            )}

            <Field
              label="Imagen del producto"
              htmlFor="product-image-upload"
              error={errors.imageUrl?.message}
              info="Opcional. JPEG, PNG o WebP hasta 5 MB; se optimiza a 1200 px y se guarda en Cloudinary. Es la imagen principal y el respaldo de las opciones sin imagen."
            >
              <div className="grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
                <div className="aspect-video overflow-hidden rounded-xl border border-line bg-ink-50 sm:aspect-square">
                  <ProductImage
                    src={imageUrl}
                    alt="Vista previa del producto"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={imageInputRef}
                    id="product-image-upload"
                    type="file"
                    accept={IMAGE_UPLOAD_ACCEPT}
                    className="sr-only"
                    disabled={isUploading}
                    onChange={(event) => void handleImageSelected(event)}
                  />

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isUploading}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    {isUploading ? "Subiendo..." : "Subir imagen"}
                  </Button>

                  {imageUrl && !isUploading && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemoveImage}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Quitar imagen
                    </Button>
                  )}
                </div>
              </div>
            </Field>

            <Field
              label="Descripción"
              htmlFor="product-description"
              error={errors.description?.message}
              info="Detalles y características que se muestran en la página del producto. Máximo 2000 caracteres."
              required
            >
              <Textarea
                id="product-description"
                rows={5}
                maxLength={2000}
                placeholder="Características principales del producto..."
                {...register("description")}
              />
            </Field>

            <div className="space-y-3 rounded-2xl border border-line bg-ink-50/40 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">
                    Opciones del producto
                  </h2>
                  <p className="mt-1 text-xs text-ink-500">
                    Opcional. Si agregás opciones, el cliente elige una y el
                    stock y el precio se toman de esa opción. Precio vacío usa
                    el precio base; el stock base se ignora para la venta.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    append({ name: "", price: "", stock: "0" })
                  }
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Agregar opción
                </Button>
              </div>

              {fields.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line bg-surface px-3 py-3 text-xs text-ink-500">
                  Sin opciones: se usa el precio y stock base del producto.
                </p>
              ) : (
                <div className="space-y-3">
                  {fields.map((field, index) => {
                    const variantImageUrl =
                      watchedVariants[index]?.imageUrl ?? "";

                    return (
                      <div
                        key={field.id}
                        className="space-y-3 rounded-xl border border-line bg-surface p-3"
                      >
                        <div className="grid gap-3 sm:grid-cols-[1fr_150px_120px_auto] sm:items-start">
                          <Field
                            label="Nombre de la opción"
                            htmlFor={`variant-name-${index}`}
                            error={errors.variants?.[index]?.name?.message}
                            info="Nombre visible de la opción, por ejemplo Talle M o Color rojo. Debe ser único dentro del producto."
                            required
                          >
                            <Input
                              id={`variant-name-${index}`}
                              type="text"
                              maxLength={80}
                              placeholder="Ej.: Talle M"
                              {...register(`variants.${index}.name`)}
                            />
                          </Field>
                          <Field
                            label="Precio propio"
                            htmlFor={`variant-price-${index}`}
                            error={errors.variants?.[index]?.price?.message}
                            info="Opcional. Si lo dejás vacío, la opción usa el precio base del producto. Si cargás un valor, reemplaza al precio base para esta opción."
                          >
                            <Input
                              id={`variant-price-${index}`}
                              type="text"
                              inputMode="decimal"
                              placeholder="Vacío = base"
                              {...register(`variants.${index}.price`)}
                            />
                          </Field>
                          <Field
                            label="Stock"
                            htmlFor={`variant-stock-${index}`}
                            error={errors.variants?.[index]?.stock?.message}
                            info="Unidades disponibles solo para esta opción. Reemplaza al stock base del producto."
                            infoAlign="right"
                            required
                          >
                            <Input
                              id={`variant-stock-${index}`}
                              type="number"
                              inputMode="numeric"
                              min={0}
                              step={1}
                              {...register(`variants.${index}.stock`)}
                            />
                          </Field>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-10 text-red-600 hover:bg-red-50 hover:text-red-700 sm:mt-[26px]"
                            aria-label={`Quitar opción ${index + 1}`}
                            onClick={() => handleRemoveVariant(index)}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            Quitar
                          </Button>
                        </div>

                        <input
                          type="hidden"
                          {...register(`variants.${index}.imageUrl`)}
                        />
                        <input
                          type="hidden"
                          {...register(`variants.${index}.imagePublicId`)}
                        />

                        <Field
                          label="Imagen de la opción"
                          htmlFor={`variant-image-upload-${index}`}
                          error={
                            errors.variants?.[index]?.imageUrl?.message
                          }
                          info="Opcional. JPEG, PNG o WebP hasta 5 MB; se optimiza a 1200 px y se guarda en Cloudinary. Si no cargás una imagen, se usa la imagen principal del producto."
                        >
                          <div className="grid gap-3 sm:grid-cols-[64px_1fr] sm:items-center">
                            <div className="h-16 w-16 overflow-hidden rounded-lg border border-line bg-ink-50">
                              <ProductImage
                                src={variantImageUrl}
                                alt={`Vista previa de la opción ${index + 1}`}
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                id={`variant-image-upload-${index}`}
                                type="file"
                                accept={IMAGE_UPLOAD_ACCEPT}
                                className="sr-only"
                                disabled={isUploading}
                                onChange={(event) =>
                                  void handleVariantImageSelected(
                                    index,
                                    event,
                                  )
                                }
                              />
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={isUploading}
                                aria-label={`Subir imagen de la opción ${index + 1}`}
                                onClick={() =>
                                  document
                                    .getElementById(
                                      `variant-image-upload-${index}`,
                                    )
                                    ?.click()
                                }
                              >
                                <ImagePlus
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                                {isUploading ? "Subiendo..." : "Subir imagen"}
                              </Button>

                              {variantImageUrl && !isUploading && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Quitar imagen de la opción ${index + 1}`}
                                  onClick={() =>
                                    handleRemoveVariantImage(index)
                                  }
                                >
                                  <Trash2
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                  />
                                  Quitar imagen
                                </Button>
                              )}
                            </div>
                          </div>
                        </Field>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
                <Link to="/admin/productos" onClick={releasePendingUploads}>
                  Cancelar
                </Link>
              </Button>
              <Button type="submit" disabled={isPending || isUploading}>
                {isPending
                  ? "Guardando..."
                  : isUploading
                    ? "Subiendo imagen..."
                    : isEdit
                      ? "Guardar cambios"
                      : "Crear producto"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
