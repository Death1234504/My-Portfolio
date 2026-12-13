import { CouponType, Prisma } from "@prisma/client";
import type { Locale } from "@/lib/locales";

type CartLine = { productId: string; quantity: number };
type CheckoutDatabase = Prisma.TransactionClient;

export async function calculateCheckout(
  transaction: CheckoutDatabase,
  input: {
    customerId: string;
    items: CartLine[];
    locale: Locale;
    governorate: string;
    city: string;
    shippingRateId?: string;
    couponCode?: string;
    lockCoupon?: boolean;
  },
) {
  const settings = await transaction.shopSettings.findUnique({ where: { id: "store" } });
  if (!settings) throw new Error("Store is not configured.");

  const products = await transaction.product.findMany({
    where: { id: { in: input.items.map((item) => item.productId) }, active: true },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      nameFr: true,
      description: true,
      imageUrl: true,
      price: true,
      stock: true,
      sku: true,
      categoryId: true,
    },
  });
  if (products.length !== input.items.length) {
    throw new CheckoutCalculationError("PRODUCT_UNAVAILABLE");
  }
  const productById = new Map(products.map((product) => [product.id, product]));
  for (const item of input.items) {
    const product = productById.get(item.productId);
    if (!product || product.stock < item.quantity) {
      throw new CheckoutCalculationError("INSUFFICIENT_STOCK");
    }
  }

  let subtotal = new Prisma.Decimal(0);
  for (const item of input.items) {
    const product = productById.get(item.productId);
    if (!product) throw new CheckoutCalculationError("PRODUCT_UNAVAILABLE");
    subtotal = subtotal.add(product.price.mul(item.quantity));
  }

  const rates = await transaction.shippingRate.findMany({
    where: {
      active: true,
      governorate: { equals: input.governorate, mode: "insensitive" },
      AND: [
        {
          OR: [
            { city: null },
            { city: { equals: input.city, mode: "insensitive" } },
          ],
        },
        {
          OR: [
            { carrierId: null },
            { carrier: { active: true } },
          ],
        },
      ],
    },
    include: { carrier: { select: { id: true, name: true, trackingUrlTemplate: true } } },
    orderBy: [{ city: "desc" }, { price: "asc" }],
  });
  const availableRates = rates
    .filter((rate) => rate.city === null || rate.city.toLocaleLowerCase() === input.city.toLocaleLowerCase())
    .sort((left, right) => {
      if (left.city !== null && right.city === null) return -1;
      if (left.city === null && right.city !== null) return 1;
      return left.price.comparedTo(right.price);
    });
  const chosenRate = input.shippingRateId
    ? availableRates.find((rate) => rate.id === input.shippingRateId)
    : availableRates[0];
  if (input.shippingRateId && !chosenRate) {
    throw new CheckoutCalculationError("SHIPPING_RATE_UNAVAILABLE");
  }

  let shippingCost = chosenRate?.price ?? settings.defaultShippingCost;
  let couponId: string | null = null;
  let appliedCoupon: { code: string; type: CouponType; value: string } | null = null;
  let discountAmount = new Prisma.Decimal(0);

  if (input.couponCode) {
    const code = input.couponCode.trim().toUpperCase();
    let coupon = await transaction.coupon.findUnique({
      where: { code },
      include: { products: true, categories: true },
    });
    if (coupon && input.lockCoupon) {
      await transaction.$queryRaw`SELECT "id" FROM "Coupon" WHERE "id" = ${coupon.id} FOR UPDATE`;
      coupon = await transaction.coupon.findUnique({
        where: { code },
        include: { products: true, categories: true },
      });
    }
    const now = new Date();
    if (
      !coupon ||
      !coupon.active ||
      (coupon.startsAt && coupon.startsAt > now) ||
      (coupon.endsAt && coupon.endsAt < now) ||
      (coupon.customerId && coupon.customerId !== input.customerId) ||
      (coupon.maximumUses !== null && coupon.totalUses >= coupon.maximumUses) ||
      (coupon.minimumOrder && subtotal.lessThan(coupon.minimumOrder))
    ) {
      throw new CheckoutCalculationError("COUPON_INVALID");
    }
    const customerUses = await transaction.couponRedemption.count({
      where: { couponId: coupon.id, customerId: input.customerId },
    });
    if (customerUses >= coupon.maximumUsesPerCustomer) {
      throw new CheckoutCalculationError("COUPON_LIMIT_REACHED");
    }

    const restrictedIds = new Set(coupon.products.map((item) => item.productId));
    const restrictedCategories = new Set(coupon.categories.map((item) => item.categoryId));
    const hasProductRestrictions = restrictedIds.size > 0 || restrictedCategories.size > 0;
    const eligibleSubtotal = input.items.reduce((total, item) => {
      const product = productById.get(item.productId);
      if (!product) return total;
      const eligible = !hasProductRestrictions ||
        restrictedIds.has(product.id) ||
        (product.categoryId !== null && restrictedCategories.has(product.categoryId));
      return eligible ? total.add(product.price.mul(item.quantity)) : total;
    }, new Prisma.Decimal(0));
    if (eligibleSubtotal.equals(0)) throw new CheckoutCalculationError("COUPON_NOT_APPLICABLE");

    couponId = coupon.id;
    appliedCoupon = { code: coupon.code, type: coupon.type, value: coupon.value.toString() };
    if (coupon.type === CouponType.PERCENTAGE) {
      discountAmount = eligibleSubtotal.mul(coupon.value).div(100);
    } else if (coupon.type === CouponType.FIXED) {
      discountAmount = Prisma.Decimal.min(coupon.value, eligibleSubtotal);
    } else if (coupon.type === CouponType.FREE_SHIPPING) {
      shippingCost = new Prisma.Decimal(0);
    }
  }

  const freeShippingThreshold = settings.freeShippingThreshold;
  if (freeShippingThreshold && subtotal.greaterThanOrEqualTo(freeShippingThreshold)) {
    shippingCost = new Prisma.Decimal(0);
  }
  const taxableAmount = Prisma.Decimal.max(subtotal.sub(discountAmount), 0);
  const taxAmount = settings.taxEnabled
    ? taxableAmount.mul(settings.taxRate).div(100)
    : new Prisma.Decimal(0);
  const total = taxableAmount.add(shippingCost).add(taxAmount);

  return {
    settings,
    products,
    productById,
    subtotal,
    shippingCost,
    taxAmount,
    discountAmount,
    total,
    couponId,
    appliedCoupon,
    shippingRate: chosenRate,
    availableRates,
    freeShipping: shippingCost.equals(0),
  };
}

export class CheckoutCalculationError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
