import { z } from 'zod';

/**
 * Rounds a number to the nearest whole taka.
 * Uses standard rounding (half-up).
 */
declare function roundTaka(amount: number): number;

interface ShareInput {
    ownerId: string;
    sharePercent: number;
}
interface ShareOutput {
    ownerId: string;
    amount: number;
}
/**
 * Splits a whole-taka total among owners by percentage.
 * Floors each portion, then distributes leftover taka one at a time
 * to owners with the largest share (ties broken by ownerId order).
 *
 * @throws if shares don't sum to 100 (within 0.01 tolerance)
 */
declare function splitByShares(total: number, shares: ShareInput[]): ShareOutput[];

interface WeightInput {
    key: string;
    weight: number;
}
interface WeightOutput {
    key: string;
    amount: number;
}
/**
 * Splits a whole-taka total using the largest-remainder method.
 * Used for building-wide cost splits where weights are "units owned".
 */
declare function splitByWeights(total: number, weights: WeightInput[]): WeightOutput[];

/**
 * Formats a whole-taka amount with the ৳ symbol and Bangladeshi grouping (lakh/crore).
 * Uses Bengali digits when locale is 'bn'.
 */
declare function formatTaka(amount: number, locale?: 'en' | 'bn'): string;

declare const ROLES: readonly ["admin", "manager", "accountant", "collector", "viewer"];
type Role = (typeof ROLES)[number];

declare const INVOICE_STATUSES: readonly ["draft", "issued", "partial", "paid", "void"];
type InvoiceStatus = (typeof INVOICE_STATUSES)[number];
declare const PAYMENT_STATUSES: readonly ["completed", "reversed"];
type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
declare const CASH_STATUSES: readonly ["with_collector", "handed_over"];
type CashStatus = (typeof CASH_STATUSES)[number];
declare const LEASE_STATUSES: readonly ["draft", "active", "ended", "terminated"];
type LeaseStatus = (typeof LEASE_STATUSES)[number];
declare const UNIT_STATUSES: readonly ["vacant", "occupied", "maintenance", "reserved"];
type UnitStatus = (typeof UNIT_STATUSES)[number];
declare const UNIT_TYPES: readonly ["flat", "shop", "room", "office", "parking", "rooftop", "common"];
type UnitType = (typeof UNIT_TYPES)[number];
declare const UNIT_TYPES_THAT_COUNT: readonly ["flat", "shop", "room", "office"];
declare function countsAsUnit(type: UnitType): boolean;

declare const PAYMENT_METHODS: readonly ["cash", "bkash", "nagad", "rocket", "bank", "cheque"];
type PaymentMethod = (typeof PAYMENT_METHODS)[number];
declare const PAYOUT_METHODS: readonly ["cash", "bank", "bkash"];
type PayoutMethod = (typeof PAYOUT_METHODS)[number];

declare const objectIdSchema: z.ZodString;
declare const phoneSchema: z.ZodString;
declare const periodSchema: z.ZodString;
declare const takaSchema: z.ZodNumber;
declare const percentSchema: z.ZodNumber;

declare const ownerSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    orgId: z.ZodString;
    name: z.ZodString;
    phones: z.ZodArray<z.ZodString, "many">;
    email: z.ZodOptional<z.ZodString>;
    nidEncrypted: z.ZodOptional<z.ZodString>;
    address: z.ZodOptional<z.ZodString>;
    payout: z.ZodObject<{
        method: z.ZodEnum<["cash", "bank", "bkash"]>;
        bankName: z.ZodOptional<z.ZodString>;
        accountNo: z.ZodOptional<z.ZodString>;
        bkashNo: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        method: "cash" | "bkash" | "bank";
        bankName?: string | undefined;
        accountNo?: string | undefined;
        bkashNo?: string | undefined;
    }, {
        method: "cash" | "bkash" | "bank";
        bankName?: string | undefined;
        accountNo?: string | undefined;
        bkashNo?: string | undefined;
    }>;
    isManagingOwner: z.ZodDefault<z.ZodBoolean>;
    notes: z.ZodOptional<z.ZodString>;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    orgId: string;
    name: string;
    phones: string[];
    payout: {
        method: "cash" | "bkash" | "bank";
        bankName?: string | undefined;
        accountNo?: string | undefined;
        bkashNo?: string | undefined;
    };
    isManagingOwner: boolean;
    isActive: boolean;
    id?: string | undefined;
    email?: string | undefined;
    nidEncrypted?: string | undefined;
    address?: string | undefined;
    notes?: string | undefined;
}, {
    orgId: string;
    name: string;
    phones: string[];
    payout: {
        method: "cash" | "bkash" | "bank";
        bankName?: string | undefined;
        accountNo?: string | undefined;
        bkashNo?: string | undefined;
    };
    id?: string | undefined;
    email?: string | undefined;
    nidEncrypted?: string | undefined;
    address?: string | undefined;
    isManagingOwner?: boolean | undefined;
    notes?: string | undefined;
    isActive?: boolean | undefined;
}>;
type Owner = z.infer<typeof ownerSchema>;
type CreateOwnerInput = z.input<typeof ownerSchema>;

declare const propertySchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    orgId: z.ZodString;
    name: z.ZodString;
    code: z.ZodString;
    type: z.ZodEnum<["residential", "commercial", "mixed"]>;
    address: z.ZodObject<{
        line: z.ZodOptional<z.ZodString>;
        division: z.ZodOptional<z.ZodString>;
        district: z.ZodOptional<z.ZodString>;
        upazila: z.ZodOptional<z.ZodString>;
        postcode: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        line?: string | undefined;
        division?: string | undefined;
        district?: string | undefined;
        upazila?: string | undefined;
        postcode?: string | undefined;
    }, {
        line?: string | undefined;
        division?: string | undefined;
        district?: string | undefined;
        upazila?: string | undefined;
        postcode?: string | undefined;
    }>;
    floors: z.ZodArray<z.ZodObject<{
        label: z.ZodString;
        order: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        label: string;
        order: number;
    }, {
        label: string;
        order: number;
    }>, "many">;
    ownershipMode: z.ZodDefault<z.ZodEnum<["building_share", "by_unit"]>>;
    notes: z.ZodOptional<z.ZodString>;
    isActive: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    orgId: string;
    name: string;
    code: string;
    type: "residential" | "commercial" | "mixed";
    address: {
        line?: string | undefined;
        division?: string | undefined;
        district?: string | undefined;
        upazila?: string | undefined;
        postcode?: string | undefined;
    };
    isActive: boolean;
    floors: {
        label: string;
        order: number;
    }[];
    ownershipMode: "building_share" | "by_unit";
    id?: string | undefined;
    notes?: string | undefined;
}, {
    orgId: string;
    name: string;
    code: string;
    type: "residential" | "commercial" | "mixed";
    address: {
        line?: string | undefined;
        division?: string | undefined;
        district?: string | undefined;
        upazila?: string | undefined;
        postcode?: string | undefined;
    };
    floors: {
        label: string;
        order: number;
    }[];
    id?: string | undefined;
    notes?: string | undefined;
    isActive?: boolean | undefined;
    ownershipMode?: "building_share" | "by_unit" | undefined;
}>;
type Property = z.infer<typeof propertySchema>;

declare const unitSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    orgId: z.ZodString;
    propertyId: z.ZodString;
    floorLabel: z.ZodString;
    unitNo: z.ZodString;
    type: z.ZodEnum<["flat", "shop", "room", "office", "parking", "rooftop", "common"]>;
    areaSqft: z.ZodOptional<z.ZodNumber>;
    bedrooms: z.ZodOptional<z.ZodNumber>;
    bathrooms: z.ZodOptional<z.ZodNumber>;
    baseRent: z.ZodDefault<z.ZodNumber>;
    serviceCharge: z.ZodDefault<z.ZodNumber>;
    status: z.ZodDefault<z.ZodEnum<["vacant", "occupied", "maintenance", "reserved"]>>;
    currentLeaseId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    orgId: string;
    type: "flat" | "shop" | "room" | "office" | "parking" | "rooftop" | "common";
    status: "vacant" | "occupied" | "maintenance" | "reserved";
    propertyId: string;
    floorLabel: string;
    unitNo: string;
    baseRent: number;
    serviceCharge: number;
    id?: string | undefined;
    areaSqft?: number | undefined;
    bedrooms?: number | undefined;
    bathrooms?: number | undefined;
    currentLeaseId?: string | undefined;
}, {
    orgId: string;
    type: "flat" | "shop" | "room" | "office" | "parking" | "rooftop" | "common";
    propertyId: string;
    floorLabel: string;
    unitNo: string;
    id?: string | undefined;
    status?: "vacant" | "occupied" | "maintenance" | "reserved" | undefined;
    areaSqft?: number | undefined;
    bedrooms?: number | undefined;
    bathrooms?: number | undefined;
    baseRent?: number | undefined;
    serviceCharge?: number | undefined;
    currentLeaseId?: string | undefined;
}>;
type Unit = z.infer<typeof unitSchema>;

declare const paymentSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    orgId: z.ZodString;
    propertyId: z.ZodString;
    unitId: z.ZodString;
    tenantId: z.ZodString;
    receiptNo: z.ZodString;
    method: z.ZodEnum<["cash", "bkash", "nagad", "rocket", "bank", "cheque"]>;
    amount: z.ZodNumber;
    receivedAt: z.ZodDate;
    collectedBy: z.ZodString;
    reference: z.ZodOptional<z.ZodString>;
    accountId: z.ZodString;
    cashStatus: z.ZodOptional<z.ZodEnum<["with_collector", "handed_over"]>>;
    handoverId: z.ZodOptional<z.ZodString>;
    allocations: z.ZodArray<z.ZodObject<{
        invoiceId: z.ZodString;
        amount: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        amount: number;
        invoiceId: string;
    }, {
        amount: number;
        invoiceId: string;
    }>, "many">;
    credit: z.ZodDefault<z.ZodNumber>;
    shares: z.ZodArray<z.ZodObject<{
        ownerId: z.ZodString;
        sharePercent: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        ownerId: string;
        sharePercent: number;
    }, {
        ownerId: string;
        sharePercent: number;
    }>, "many">;
    status: z.ZodDefault<z.ZodEnum<["completed", "reversed"]>>;
}, "strip", z.ZodTypeAny, {
    amount: number;
    orgId: string;
    status: "completed" | "reversed";
    method: "cash" | "bkash" | "nagad" | "rocket" | "bank" | "cheque";
    propertyId: string;
    unitId: string;
    tenantId: string;
    receiptNo: string;
    receivedAt: Date;
    collectedBy: string;
    accountId: string;
    allocations: {
        amount: number;
        invoiceId: string;
    }[];
    credit: number;
    shares: {
        ownerId: string;
        sharePercent: number;
    }[];
    id?: string | undefined;
    reference?: string | undefined;
    cashStatus?: "with_collector" | "handed_over" | undefined;
    handoverId?: string | undefined;
}, {
    amount: number;
    orgId: string;
    method: "cash" | "bkash" | "nagad" | "rocket" | "bank" | "cheque";
    propertyId: string;
    unitId: string;
    tenantId: string;
    receiptNo: string;
    receivedAt: Date;
    collectedBy: string;
    accountId: string;
    allocations: {
        amount: number;
        invoiceId: string;
    }[];
    shares: {
        ownerId: string;
        sharePercent: number;
    }[];
    id?: string | undefined;
    status?: "completed" | "reversed" | undefined;
    reference?: string | undefined;
    cashStatus?: "with_collector" | "handed_over" | undefined;
    handoverId?: string | undefined;
    credit?: number | undefined;
}>;
type Payment = z.infer<typeof paymentSchema>;
declare const collectPaymentInputSchema: z.ZodObject<{
    tenantId: z.ZodString;
    amount: z.ZodNumber;
    method: z.ZodEnum<["cash", "bkash", "nagad", "rocket", "bank", "cheque"]>;
    reference: z.ZodOptional<z.ZodString>;
    invoiceIds: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    idempotencyKey: z.ZodString;
}, "strip", z.ZodTypeAny, {
    amount: number;
    method: "cash" | "bkash" | "nagad" | "rocket" | "bank" | "cheque";
    tenantId: string;
    idempotencyKey: string;
    reference?: string | undefined;
    invoiceIds?: string[] | undefined;
}, {
    amount: number;
    method: "cash" | "bkash" | "nagad" | "rocket" | "bank" | "cheque";
    tenantId: string;
    idempotencyKey: string;
    reference?: string | undefined;
    invoiceIds?: string[] | undefined;
}>;
type CollectPaymentInput = z.infer<typeof collectPaymentInputSchema>;

/**
 * Normalizes a Bangladeshi phone number to +8801XXXXXXXXX format.
 * Accepts: 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX
 */
declare function normalizePhone(phone: string): string;
declare function isValidPhone(phone: string): boolean;

/**
 * Returns the current billing period (YYYY-MM) in Asia/Dhaka timezone.
 */
declare function currentPeriod(now?: Date): string;
/**
 * Adds months to a period string.
 */
declare function addPeriods(period: string, months: number): string;

export { CASH_STATUSES, type CashStatus, type CollectPaymentInput, type CreateOwnerInput, INVOICE_STATUSES, type InvoiceStatus, LEASE_STATUSES, type LeaseStatus, type Owner, PAYMENT_METHODS, PAYMENT_STATUSES, PAYOUT_METHODS, type Payment, type PaymentMethod, type PaymentStatus, type PayoutMethod, type Property, ROLES, type Role, type ShareInput, type ShareOutput, UNIT_STATUSES, UNIT_TYPES, UNIT_TYPES_THAT_COUNT, type Unit, type UnitStatus, type UnitType, type WeightInput, type WeightOutput, addPeriods, collectPaymentInputSchema, countsAsUnit, currentPeriod, formatTaka, isValidPhone, normalizePhone, objectIdSchema, ownerSchema, paymentSchema, percentSchema, periodSchema, phoneSchema, propertySchema, roundTaka, splitByShares, splitByWeights, takaSchema, unitSchema };
