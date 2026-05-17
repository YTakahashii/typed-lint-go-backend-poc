type UsecaseResult<T, E> = { type: "ok"; value: T } | { type: "error"; error: E };
type CancelOrderError = { message: string };

declare function cancelOrder(id: string): Promise<UsecaseResult<null, CancelOrderError>>;
declare function cancelOrderVoid(id: string): Promise<void>;

async function handler(id: string) {
  await cancelOrderVoid(id);
  await cancelOrder(id);
}

void handler;
