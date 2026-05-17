type UsecaseResult<T, E> = { type: "ok"; value: T } | { type: "error"; error: E };
type CancelOrderError = { message: string };

declare function cancelOrder(id: string): Promise<UsecaseResult<null, CancelOrderError>>;
declare function cancelOrderVoid(id: string): Promise<void>;
declare function runUsecase<T, E>(action: Promise<UsecaseResult<T, E>>, handlers: unknown): Promise<void>;

async function returned(id: string) {
  await cancelOrderVoid(id);
  return await cancelOrder(id);
}

async function consumed(id: string, handlers: unknown) {
  await runUsecase(cancelOrder(id), handlers);
}

async function assigned(id: string) {
  const result = await cancelOrder(id);
  void result;
}

void returned;
void consumed;
void assigned;
