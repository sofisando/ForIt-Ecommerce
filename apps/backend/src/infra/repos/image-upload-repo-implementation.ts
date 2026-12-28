import type {
  ImageUploadRepository,
  PendingImageUpload,
} from "@forit/domain";
import type { PrismaClient } from "@infra/generated/prisma/client.js";

export class ImageUploadRepositoryPrisma implements ImageUploadRepository {
  constructor(private readonly db: PrismaClient) {}

  async save(input: {
    publicId: string;
    url: string;
    createdAt?: Date;
  }): Promise<PendingImageUpload> {
    const row = await this.db.imageUpload.upsert({
      where: { publicId: input.publicId },
      create: {
        publicId: input.publicId,
        url: input.url,
        createdAt: input.createdAt ?? new Date(),
      },
      update: {
        url: input.url,
      },
    });

    return {
      publicId: row.publicId,
      url: row.url,
      createdAt: row.createdAt,
    };
  }

  async findByPublicId(publicId: string): Promise<PendingImageUpload | null> {
    const row = await this.db.imageUpload.findUnique({
      where: { publicId },
    });

    if (!row) return null;

    return {
      publicId: row.publicId,
      url: row.url,
      createdAt: row.createdAt,
    };
  }

  async deleteByPublicId(publicId: string): Promise<void> {
    await this.db.imageUpload.deleteMany({
      where: { publicId },
    });
  }

  async findCreatedBefore(cutoff: Date): Promise<PendingImageUpload[]> {
    const rows = await this.db.imageUpload.findMany({
      where: { createdAt: { lt: cutoff } },
      orderBy: { createdAt: "asc" },
    });

    return rows.map((row) => ({
      publicId: row.publicId,
      url: row.url,
      createdAt: row.createdAt,
    }));
  }

  async isPublicIdReferenced(publicId: string): Promise<boolean> {
    const [product, variant] = await Promise.all([
      this.db.product.findFirst({
        where: { imagePublicId: publicId },
        select: { id: true },
      }),
      this.db.variant.findFirst({
        where: { imagePublicId: publicId },
        select: { id: true },
      }),
    ]);

    return Boolean(product || variant);
  }
}
