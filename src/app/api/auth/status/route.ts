import { NextRequest, NextResponse } from 'next/server';
import { readStore } from '@/db';
import { getSessionFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const store = await readStore();
  const session = getSessionFromRequest(req);
  const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  const hasClaimedAdmin = store.users.some((u) => u.role === 'super_admin' && u.isActive);

  return NextResponse.json({
    needsInitialClaim: !hasClaimedAdmin && !hasEnvPasscode,
    hasEnvPasscode,
    authenticated: Boolean(session),
    user: session
      ? {
          userId: session.userId,
          email: session.email,
          name: session.name,
          role: session.role,
          companyIds: session.companyIds,
        }
      : null,
  });
}
