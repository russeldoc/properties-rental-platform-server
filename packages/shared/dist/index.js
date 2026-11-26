// src/money/roundTaka.ts
function roundTaka(amount) {
  if (!Number.isFinite(amount)) {
    throw new Error(`roundTaka: amount must be finite, got ${amount}`);
  }
  return Math.round(amount);
}

// src/money/splitByShares.ts
function splitByShares(total, shares) {
  if (!Number.isInteger(total) || total < 0) {
    throw new Error(`splitByShares: total must be a non-negative integer, got ${total}`);
  }
  if (shares.length === 0) return [];
  const sum = shares.reduce((s, sh) => s + sh.sharePercent, 0);
  if (Math.abs(sum - 100) > 0.01) {
    throw new Error(`splitByShares: shares must sum to 100, got ${sum}`);
  }
  const portions = shares.map((sh) => {
    const exact = total * sh.sharePercent / 100;
    const floored = Math.floor(exact);
    return {
      ownerId: sh.ownerId,
      amount: floored,
      sharePercent: sh.sharePercent
    };
  });
  let leftover = total - portions.reduce((s, p) => s + p.amount, 0);
  const sorted = [...portions].sort((a, b) => {
    if (b.sharePercent !== a.sharePercent) return b.sharePercent - a.sharePercent;
    return a.ownerId.localeCompare(b.ownerId);
  });
  let idx = 0;
  while (leftover > 0) {
    sorted[idx % sorted.length].amount += 1;
    leftover -= 1;
    idx += 1;
  }
  return sorted.map(({ ownerId, amount }) => ({ ownerId, amount }));
}

// src/money/splitByWeights.ts
function splitByWeights(total, weights) {
  if (!Number.isInteger(total) || total < 0) {
    throw new Error(`splitByWeights: total must be a non-negative integer, got ${total}`);
  }
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((s, w) => s + w.weight, 0);
  if (totalWeight <= 0) {
    throw new Error(`splitByWeights: total weight must be positive, got ${totalWeight}`);
  }
  const portions = weights.map((w) => {
    const exact = total * w.weight / totalWeight;
    const floored = Math.floor(exact);
    return {
      key: w.key,
      amount: floored,
      remainder: exact - floored
    };
  });
  let leftover = total - portions.reduce((s, p) => s + p.amount, 0);
  const sorted = [...portions].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return a.key.localeCompare(b.key);
  });
  for (let i = 0; i < leftover; i++) {
    sorted[i].amount += 1;
  }
  return sorted.map(({ key, amount }) => ({ key, amount }));
}

// src/money/formatTaka.ts
function formatTaka(amount, locale = "en") {
  if (!Number.isInteger(amount)) {
    throw new Error("Amount must be an integer");
  }
  const isNegative = amount < 0;
  const str = Math.abs(amount).toString();
  let formattedNumber;
  if (str.length <= 3) {
    formattedNumber = str;
  } else {
    const lastThree = str.slice(-3);
    const rest = str.slice(0, -3);
    const chunks = [];
    for (let i = rest.length; i > 0; i -= 2) {
      chunks.unshift(rest.slice(Math.max(0, i - 2), i));
    }
    formattedNumber = chunks.join(",") + "," + lastThree;
  }
  if (isNegative) {
    formattedNumber = "-" + formattedNumber;
  }
  if (locale === "bn") {
    const bengaliDigits = ["\u09E6", "\u09E7", "\u09E8", "\u09E9", "\u09EA", "\u09EB", "\u09EC", "\u09ED", "\u09EE", "\u09EF"];
    formattedNumber = formattedNumber.replace(/[0-9]/g, (d) => bengaliDigits[parseInt(d, 10)]);
  }
  return `\u09F3 ${formattedNumber}`;
}

// src/constants/roles.ts
var ROLES = ["admin", "manager", "accountant", "collector", "viewer"];

// src/constants/statuses.ts
var INVOICE_STATUSES = ["draft", "issued", "partial", "paid", "void"];
var PAYMENT_STATUSES = ["completed", "reversed"];
var CASH_STATUSES = ["with_collector", "handed_over"];
var LEASE_STATUSES = ["draft", "active", "ended", "terminated"];
var UNIT_STATUSES = ["vacant", "occupied", "maintenance", "reserved"];
var UNIT_TYPES = ["flat", "shop", "room", "office", "parking", "rooftop", "common"];
var UNIT_TYPES_THAT_COUNT = ["flat", "shop", "room", "office"];
function countsAsUnit(type) {
  return UNIT_TYPES_THAT_COUNT.includes(type);
}

// src/constants/methods.ts
var PAYMENT_METHODS = [
  "cash",
  "bkash",
  "nagad",
  "rocket",
  "bank",
  "cheque"
];
var PAYOUT_METHODS = ["cash", "bank", "bkash"];

// src/schemas/common.ts
import { z } from "zod";
var objectIdSchema = z.string().min(1);
var phoneSchema = z.string().regex(/^\+8801[3-9]\d{8}$/, "Must be a valid Bangladeshi phone (+8801XXXXXXXXX)");
var periodSchema = z.string().regex(/^\d{4}-\d{2}$/, "Must be YYYY-MM");
var takaSchema = z.number().int("Must be whole taka").nonnegative("Must be non-negative");
var percentSchema = z.number().min(0, "Must be >= 0").max(100, "Must be <= 100");

// src/schemas/owner.ts
import { z as z2 } from "zod";
var ownerSchema = z2.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  name: z2.string().min(1),
  phones: z2.array(phoneSchema).min(1),
  email: z2.string().email().optional(),
  nidEncrypted: z2.string().optional(),
  address: z2.string().optional(),
  payout: z2.object({
    method: z2.enum(["cash", "bank", "bkash"]),
    bankName: z2.string().optional(),
    accountNo: z2.string().optional(),
    bkashNo: z2.string().optional()
  }),
  isManagingOwner: z2.boolean().default(false),
  notes: z2.string().optional(),
  isActive: z2.boolean().default(true)
});

// src/schemas/property.ts
import { z as z3 } from "zod";
var propertySchema = z3.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  name: z3.string().min(1),
  code: z3.string().min(1),
  type: z3.enum(["residential", "commercial", "mixed"]),
  address: z3.object({
    line: z3.string().optional(),
    division: z3.string().optional(),
    district: z3.string().optional(),
    upazila: z3.string().optional(),
    postcode: z3.string().optional()
  }),
  floors: z3.array(
    z3.object({
      label: z3.string(),
      order: z3.number().int()
    })
  ),
  ownershipMode: z3.enum(["building_share", "by_unit"]).default("by_unit"),
  notes: z3.string().optional(),
  isActive: z3.boolean().default(true)
});

// src/schemas/unit.ts
import { z as z4 } from "zod";
var unitSchema = z4.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  propertyId: objectIdSchema,
  floorLabel: z4.string().min(1),
  unitNo: z4.string().min(1),
  type: z4.enum(UNIT_TYPES),
  areaSqft: z4.number().optional(),
  bedrooms: z4.number().int().optional(),
  bathrooms: z4.number().int().optional(),
  baseRent: takaSchema.default(0),
  serviceCharge: takaSchema.default(0),
  status: z4.enum(UNIT_STATUSES).default("vacant"),
  currentLeaseId: objectIdSchema.optional()
});

// src/schemas/payment.ts
import { z as z5 } from "zod";
var paymentSchema = z5.object({
  id: objectIdSchema.optional(),
  orgId: objectIdSchema,
  propertyId: objectIdSchema,
  unitId: objectIdSchema,
  tenantId: objectIdSchema,
  receiptNo: z5.string(),
  method: z5.enum(PAYMENT_METHODS),
  amount: takaSchema,
  receivedAt: z5.coerce.date(),
  collectedBy: objectIdSchema,
  reference: z5.string().optional(),
  accountId: objectIdSchema,
  cashStatus: z5.enum(CASH_STATUSES).optional(),
  handoverId: objectIdSchema.optional(),
  allocations: z5.array(
    z5.object({
      invoiceId: objectIdSchema,
      amount: takaSchema
    })
  ),
  credit: takaSchema.default(0),
  shares: z5.array(
    z5.object({
      ownerId: objectIdSchema,
      sharePercent: z5.number().min(0).max(100)
    })
  ),
  status: z5.enum(PAYMENT_STATUSES).default("completed")
});
var collectPaymentInputSchema = z5.object({
  tenantId: objectIdSchema,
  amount: takaSchema,
  method: z5.enum(PAYMENT_METHODS),
  reference: z5.string().optional(),
  invoiceIds: z5.array(objectIdSchema).optional(),
  idempotencyKey: z5.string().min(1)
});

// src/utils/phone.ts
function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return `+${digits}`;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return `+880${digits.slice(1)}`;
  }
  if (digits.startsWith("880") && digits.length === 13) {
    return `+${digits}`;
  }
  throw new Error(`Invalid Bangladeshi phone: ${phone}`);
}
function isValidPhone(phone) {
  try {
    normalizePhone(phone);
    return true;
  } catch {
    return false;
  }
}

// src/utils/period.ts
function currentPeriod(now = /* @__PURE__ */ new Date()) {
  const dhaka = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit"
  }).format(now);
  return dhaka;
}
function addPeriods(period, months) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + months, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
export {
  CASH_STATUSES,
  INVOICE_STATUSES,
  LEASE_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PAYOUT_METHODS,
  ROLES,
  UNIT_STATUSES,
  UNIT_TYPES,
  UNIT_TYPES_THAT_COUNT,
  addPeriods,
  collectPaymentInputSchema,
  countsAsUnit,
  currentPeriod,
  formatTaka,
  isValidPhone,
  normalizePhone,
  objectIdSchema,
  ownerSchema,
  paymentSchema,
  percentSchema,
  periodSchema,
  phoneSchema,
  propertySchema,
  roundTaka,
  splitByShares,
  splitByWeights,
  takaSchema,
  unitSchema
};
