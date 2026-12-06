import { getIdentity } from '../../../cursor/identity';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const identity = await getIdentity(request);
  if (!identity.verified) {
    return Response.json(
      { signedIn: false, reason: identity.reason },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  }
  return Response.json(
    {
      signedIn: true,
      kind: identity.kind,
      sub: identity.sub,
      name: identity.name,
      email: identity.email,
      simulated: identity.simulated === true,
      stage: identity.stage,
    },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
