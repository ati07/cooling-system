import { NextRequest } from 'next/server';
import { canAccessCompany, getSessionFromRequest } from '@/lib/auth';
import { subscribeActivityStream } from '@/lib/realtime-bus';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const companyId = req.nextUrl.searchParams.get('companyId') || 'all';
  if (companyId !== 'all' && !canAccessCompany(session, companyId)) {
    return new Response('Forbidden', { status: 403 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`));

      unsubscribe = subscribeActivityStream((event) => {
        if (session.role !== 'super_admin' && !session.companyIds.includes(event.companyId)) {
          return;
        }
        if (companyId !== 'all' && event.companyId !== companyId) {
          return;
        }
        controller.enqueue(encoder.encode(`event: activity\ndata: ${JSON.stringify(event)}\n\n`));
      });

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keep-alive\n\n`));
        } catch {
          // Closed
        }
      }, 20000);
    },
    cancel() {
      if (unsubscribe) unsubscribe();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
