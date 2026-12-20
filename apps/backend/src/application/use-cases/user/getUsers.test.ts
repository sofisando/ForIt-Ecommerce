import { UnauthorizedError, userMock, UserRole } from "@forit/domain";
import { MockedUserRepository } from "@infra/repos/mocks/mock-user-repo.js";
import { describe, test, expect } from "vitest";
import { getUsers } from "./getUsers.js";

describe("getUsers", async () => {
  const userRepository = new MockedUserRepository([
    userMock({ id: "user-1", role: "ADMIN" }),
    userMock({ id: "user-2", role: "CLIENT" }),
    userMock(),
  ]);

  test("Should return a paginated list of users", async () => {
    const result = await getUsers(
      { userRepository },
      {
        actor: { userId: "user-2", role: UserRole.ADMIN },
        dto: { page: 1, limit: 20 },
      },
    );
    expect(result.items).toHaveLength(3);
    expect(result.items).toStrictEqual(userRepository.users);
    expect(result.total).toBe(3);
  });

  test("Should paginate users using page and limit", async () => {
    const result = await getUsers(
      { userRepository },
      {
        actor: { userId: "user-2", role: UserRole.ADMIN },
        dto: { page: 2, limit: 2 },
      },
    );
    expect(result.items).toHaveLength(1);
    expect(result.total).toBe(3);
    expect(result.page).toBe(2);
    expect(result.limit).toBe(2);
  });

  test("Should return error if user is not ADMIN", async () => {
    await expect(
      getUsers(
        { userRepository },
        {
          actor: { userId: "user-2", role: UserRole.CLIENT },
          dto: { page: 1, limit: 20 },
        },
      ),
    ).rejects.toThrow(UnauthorizedError);
  });
});
