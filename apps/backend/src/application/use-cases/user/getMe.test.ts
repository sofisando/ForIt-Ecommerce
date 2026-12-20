import { userMock, UserNotFoundError, UserRole } from "@forit/domain";
import { MockedUserRepository } from "@infra/repos/mocks/mock-user-repo.js";
import { describe, test, expect } from "vitest";
import { getMe } from "./getMe.js";

describe("getMe", () => {
  test("Should return the authenticated user", async () => {
    const userRepository = new MockedUserRepository([
      userMock({ id: "1" }),
    ]);

    const result = await getMe(
      { userRepository },
      {
        actor: { userId: "1", role: UserRole.CLIENT },
      },
    );

    expect(result.id).toBe("1");
  });

  test("Should throw if the authenticated user does not exist", async () => {
    const userRepository = new MockedUserRepository([]);

    await expect(() =>
      getMe(
        { userRepository },
        {
          actor: { userId: "missing", role: UserRole.CLIENT },
        },
      ),
    ).rejects.toThrow(UserNotFoundError);
  });

  test("Should not require ADMIN role", async () => {
    const userRepository = new MockedUserRepository([
      userMock({ id: "1" }),
    ]);

    await expect(
      getMe(
        { userRepository },
        {
          actor: { userId: "1", role: UserRole.CLIENT },
        },
      ),
    ).resolves.toBeDefined();
  });
});
