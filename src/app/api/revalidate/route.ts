import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';

// Called by the admin CMS after any content mutation to flush ISR cache immediately.
// Usage: POST /api/revalidate  { "secret": "...", "paths": ["/", "/ac-repair-service-center-lucknow/"] }
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  const body = await req.json() as { secret?: string; paths?: string[] };

  if (secret && body.secret !== secret) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
  }

  const paths: string[] = Array.isArray(body.paths) && body.paths.length > 0
    ? body.paths
    : ['/'];

  for (const p of paths) {
    revalidatePath(p);
  }

  return NextResponse.json({ revalidated: true, paths });
}
