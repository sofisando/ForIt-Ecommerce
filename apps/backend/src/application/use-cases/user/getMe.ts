import {
  AuthenticatedUser,
  User,
  UserNotFoundError,
  type UserRepository,
} from "@forit/domain";

interface GetMeDeps {
  userRepository: UserRepository;
}

interface GetMePayload {
  actor: AuthenticatedUser;
}

export async function getMe(
  { userRepository }: GetMeDeps,
  { actor }: GetMePayload,
): Promise<User> {
  const user = await userRepository.getById(actor.userId);

  if (!user) {
    throw new UserNotFoundError(actor.userId);
  }

  return user;
}
