import type { UsecaseResult as OrderUsecaseResult } from "./contract-source";

type CancelOrderError = { message: string };

declare function cancelOrder(id: string): Promise<OrderUsecaseResult<null, CancelOrderError>>;

async function handler(id: string) {
  await cancelOrder(id);
}
