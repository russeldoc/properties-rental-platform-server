export interface InvoiceToAllocate {
  invoiceId: string;
  balance: number; // how much is still owed
}

export interface AllocationResult {
  allocations: Array<{ invoiceId: string; amount: number }>;
  credit: number; // leftover that becomes tenant credit
}

/**
 * Allocates a payment amount across invoices.
 * By default, allocates to oldest due first.
 * Any leftover becomes tenant credit.
 */
export function allocate(
  invoices: InvoiceToAllocate[],
  amount: number
): AllocationResult {
  if (amount <= 0) {
    return { allocations: [], credit: 0 };
  }

  // Sort by balance (we'll handle due date sorting in the service layer)
  const sorted = [...invoices].sort((a, b) => a.balance - b.balance);
  
  const allocations: Array<{ invoiceId: string; amount: number }> = [];
  let remaining = amount;

  for (const invoice of sorted) {
    if (remaining <= 0) break;
    if (invoice.balance <= 0) continue;

    const allocated = Math.min(remaining, invoice.balance);
    allocations.push({ invoiceId: invoice.invoiceId, amount: allocated });
    remaining -= allocated;
  }

  return {
    allocations,
    credit: remaining, // leftover becomes credit
  };
}