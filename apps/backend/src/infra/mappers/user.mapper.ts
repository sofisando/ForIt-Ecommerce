import { LoginResponseDTO, UserResponseDTO } from "@app/DTOs/user.dto.js";
import { User } from "@forit/domain";
import { DNI } from "@forit/domain/dist/ValueObjects/DNI.js";
import { Email } from "@forit/domain/dist/ValueObjects/Email.js";
import { PasswordHash } from "@forit/domain/dist/ValueObjects/PasswordHash.js";
import { User as PrismaUser } from "@infra/generated/prisma/client.js";

export class UserMapper {
  static toDomain(prismaUser: PrismaUser): User {
    return new User(
      prismaUser.id,
      prismaUser.name,
      new DNI(prismaUser.DNI),
      new Email(prismaUser.email),
      new PasswordHash(prismaUser.passwordHash),
      prismaUser.role,
    );
  }

  static toPrisma(user: User) {
    return {
      id: user.id,
      name: user.name,
      DNI: user.DNI.toString(),
      email: user.email.toString(),
      passwordHash: user.passwordHash.toString(),
      role: user.role,
    };
  }

  static LoginResponseDTO(user: User, token: string): LoginResponseDTO {
    return {
      token,
      user: UserMapper.toResponseDTO(user),
    };
  }

  static toResponseDTO(user: User): UserResponseDTO {
    return {
      id: user.id,
      name: user.name,
      email: user.email.toString(),
      role: user.role,
    };
  }
}
