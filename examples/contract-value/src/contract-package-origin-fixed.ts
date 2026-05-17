import type { UsecaseResult as OtherUsecaseResult } from "@other/contracts";

type CancelOrderError = { message: string };

declare function cancelOrder(id: string): Promise<OtherUsecaseResult<null, CancelOrderError>>;

async function handler(id: string) {
  await cancelOrder(id);
}
