import type { APIRoute } from 'astro';
import { pollCabinetSmlAuth, toUserSummary } from '../../../../lib/user-auth';
import { handleAuthError, json, readJsonBody, setUserSessionCookie } from '../_util';

export const POST: APIRoute = async ({ request, cookies, url, locals }) => {
  try {
    const body = await readJsonBody<{ flowId?: string }>(request);
    const flowId = String(body.flowId ?? '').trim();
    if (!flowId) {
      return json({ error: 'Отсутствует flowId' }, 400);
    }

    const res = await pollCabinetSmlAuth(flowId, locals.user?.id);
    if (res.status === 'pending') {
      return json({ status: 'pending', interval: res.interval });
    }

    setUserSessionCookie(cookies, url, res.user.id);
    return json({
      status: 'authenticated',
      merged: res.merged,
      user: toUserSummary(res.user),
    });
  } catch (err) {
    return handleAuthError(err);
  }
};
