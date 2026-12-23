import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed");
}

const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@tienda.local";
const clientEmail = process.env.SEED_CLIENT_EMAIL ?? "cliente@tienda.local";
const adminPassword = process.env.SEED_ADMIN_PASSWORD;
const clientPassword = process.env.SEED_CLIENT_PASSWORD;

if (!adminPassword || !clientPassword) {
  throw new Error(
    "SEED_ADMIN_PASSWORD and SEED_CLIENT_PASSWORD are required to run the seed",
  );
}

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const categoryNames = ["Notebooks", "Celulares", "Audio", "Accesorios"];

const products = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "Notebook Air 14",
    description: "Notebook liviana con 16 GB de RAM y SSD de 512 GB.",
    imageUrl: "https://placehold.co/600x600?text=Notebook+Air+14",
    price: "1299.99",
    stock: 12,
    category: "Notebooks",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "Notebook Pro 16",
    description: "Pantalla 16 pulgadas, 32 GB de RAM y SSD de 1 TB.",
    imageUrl: "https://placehold.co/600x600?text=Notebook+Pro+16",
    price: "1899.99",
    stock: 6,
    category: "Notebooks",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Celular One 5G",
    description: "Smartphone 5G con 128 GB de almacenamiento y cámara triple.",
    imageUrl: "https://placehold.co/600x600?text=Celular+One",
    price: "699.99",
    stock: 15,
    category: "Celulares",
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    name: "Celular Mini",
    description: "Smartphone compacto con 128 GB y batería de larga duración.",
    imageUrl: "https://placehold.co/600x600?text=Celular+Mini",
    price: "499.99",
    stock: 20,
    category: "Celulares",
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    name: "Auriculares Studio",
    description: "Auriculares over-ear con cancelación de ruido activa.",
    imageUrl: "https://placehold.co/600x600?text=Auriculares+Studio",
    price: "199.99",
    stock: 10,
    category: "Audio",
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    name: "Parlante Bluetooth Go",
    description: "Parlante portátil resistente al agua con 12 horas de batería.",
    imageUrl: "https://placehold.co/600x600?text=Parlante+Go",
    price: "89.99",
    stock: 18,
    category: "Audio",
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    name: "Teclado mecánico Key 75",
    description: "Teclado mecánico compacto con switches táctiles.",
    imageUrl: "https://placehold.co/600x600?text=Teclado+Key+75",
    price: "119.99",
    stock: 9,
    category: "Accesorios",
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    name: "Mouse inalámbrico Glide",
    description: "Mouse ergonómico inalámbrico con sensor de 4000 DPI.",
    imageUrl: "https://placehold.co/600x600?text=Mouse+Glide",
    price: "49.99",
    stock: 25,
    category: "Accesorios",
  },
];

async function seed() {
  const passwordRounds = 10;

  const [adminPasswordHash, clientPasswordHash] = await Promise.all([
    bcrypt.hash(adminPassword!, passwordRounds),
    bcrypt.hash(clientPassword!, passwordRounds),
  ]);

  await db.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Administrador",
      DNI: "12345678",
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
    create: {
      name: "Administrador",
      DNI: "12345678",
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  await db.user.upsert({
    where: { email: clientEmail },
    update: {
      name: "Cliente Demo",
      DNI: "23456789",
      passwordHash: clientPasswordHash,
      role: UserRole.CLIENT,
    },
    create: {
      name: "Cliente Demo",
      DNI: "23456789",
      email: clientEmail,
      passwordHash: clientPasswordHash,
      role: UserRole.CLIENT,
    },
  });

  const categoriesByName = new Map<string, string>();

  for (const name of categoryNames) {
    const category = await db.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });

    categoriesByName.set(name, category.id);
  }

  for (const product of products) {
    const categoryId = categoriesByName.get(product.category);

    if (!categoryId) {
      throw new Error(`Category not found for seed product: ${product.category}`);
    }

    const data = {
      name: product.name,
      description: product.description,
      imageUrl: product.imageUrl,
      price: product.price,
      stock: product.stock,
      categoryId,
    };

    await db.product.upsert({
      where: { id: product.id },
      update: data,
      create: {
        id: product.id,
        ...data,
      },
    });
  }

  const now = new Date();
  const discountFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const discountTo = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const discounts = [
    {
      id: "30000000-0000-4000-8000-000000000001",
      name: "20% en Notebooks",
      type: "PERCENTAGE" as const,
      value: "20",
      code: null,
      categoryNames: ["Notebooks"],
      productIds: [] as string[],
    },
    {
      id: "30000000-0000-4000-8000-000000000002",
      name: "10% en Audio",
      type: "PERCENTAGE" as const,
      value: "10",
      code: null,
      categoryNames: ["Audio"],
      productIds: [] as string[],
    },
    {
      id: "30000000-0000-4000-8000-000000000003",
      name: "Bienvenido 10%",
      type: "PERCENTAGE" as const,
      value: "10",
      code: "BIENVENIDO10",
      categoryNames: [] as string[],
      productIds: [] as string[],
    },
    {
      id: "30000000-0000-4000-8000-000000000004",
      name: "$50 en Celulares",
      type: "FIXED_AMOUNT" as const,
      value: "50",
      code: "CELULARES50",
      categoryNames: ["Celulares"],
      productIds: [] as string[],
    },
  ];

  for (const discount of discounts) {
    const categoryIds = discount.categoryNames.map((name) => {
      const categoryId = categoriesByName.get(name);

      if (!categoryId) {
        throw new Error(`Category not found for seed discount: ${name}`);
      }

      return categoryId;
    });

    const data = {
      name: discount.name,
      type: discount.type,
      value: discount.value,
      code: discount.code,
      active: true,
      dateFrom: discountFrom,
      dateTo: discountTo,
    };

    await db.discount.upsert({
      where: { id: discount.id },
      update: {
        ...data,
        categories: { set: categoryIds.map((id) => ({ id })) },
        products: { set: discount.productIds.map((id) => ({ id })) },
      },
      create: {
        id: discount.id,
        ...data,
        categories: { connect: categoryIds.map((id) => ({ id })) },
        products: { connect: discount.productIds.map((id) => ({ id })) },
      },
    });
  }

  console.log(
    `Seed completed: admin=${adminEmail}, client=${clientEmail}, categories=${categoryNames.length}, products=${products.length}, discounts=${discounts.length}`,
  );
}

seed()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
