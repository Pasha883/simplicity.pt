import type { APIRoute } from 'astro';
import { clientIp } from '../../../../lib/ip';
import { startCabinetSmlAuth } from '../../../../lib/user-auth';
import { handleAuthError, json } from '../_util';

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  try {
    const ip = clientIp(request, clientAddress);
    const data = await startCabinetSmlAuth(ip, locals.user?.id);
    return json(data, 201);
  } catch (err) {
    return handleAuthError(err);
  }
};
