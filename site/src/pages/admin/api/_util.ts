import { UserError } from '../../../lib/store';

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

/** Ошибки пользователя -> 400 с понятным текстом, остальное -> 500 и лог. */
export async function handle(fn: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof UserError) return new Response(e.message, { status: 400 });
    console.error(e);
    return new Response('Ошибка на сервере, подробности в логе', { status: 500 });
  }
}
