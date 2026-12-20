import { categoryMock } from "@forit/domain";
import { MockedCategoryRepository } from "@infra/repos/mocks/mock-category-repo.js";
import { describe, test, expect} from "vitest";
import { getCategories } from "./getCategories.js";

describe("getCategories", async() => {
    test("Should return a paginated list of categories", async () => {
        const categoryRepository = new MockedCategoryRepository([
            categoryMock(),
            categoryMock()
        ])
        const result = await getCategories(
            { categoryRepository }, { page: 1, limit: 20 }
        );
        expect(result.items).toHaveLength(2);
        expect(result.items).toStrictEqual(categoryRepository.categories);
        expect(result.total).toBe(2);
        expect(result.page).toBe(1);
        expect(result.limit).toBe(20);
    });
    test("if there are no categories you should return an empty list", async () => {
        const categoryRepository = new MockedCategoryRepository([])
        const result = await getCategories(
            { categoryRepository }, { page: 1, limit: 20 }
        );
        expect(result.items).toHaveLength(0);
        expect(result.items).toStrictEqual([]);
        expect(result.total).toBe(0);
    });
});
