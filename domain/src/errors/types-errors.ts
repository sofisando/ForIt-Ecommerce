//user
export class UserNotFoundError extends Error {}
export class UnauthorizedError extends Error {}
export class UserAlreadyExistsError extends Error {}
//product
export class ProductNotFoundError extends Error {}
//variant
export class VariantNotFoundError extends Error {}
export class InvalidVariantError extends Error {}
//category
export class CategoryAlreadyExistsError extends Error {}
export class CategoryNotFoundError extends Error {}
//password
export class IncorrectPasswordError extends Error {}
export class PasswordReuseError extends Error {}
//cart
export class CartAlreadyExistsError extends Error{}
export class CartNotFoundError extends Error{}
export class CartItemNotFoundError extends Error {}
export class CartEmptyError extends Error {}
export class InsufficientStockError extends Error {
  constructor(public readonly productId?: string) {
    super("Insufficient stock");
  }
}
//order
export class OrderNotFoundError extends Error {}
export class InvalidOrderStateError extends Error {}
//discount
export class DiscountNotFoundError extends Error {}
export class DiscountAlreadyExistsError extends Error {}
export class InvalidDiscountError extends Error {}
export class InvalidCouponError extends Error {}
//image
export class InvalidImageError extends Error {}
export class ImageUploadError extends Error {}
export class ImageDeleteError extends Error {}
export class ImageStorageNotConfiguredError extends Error {}
