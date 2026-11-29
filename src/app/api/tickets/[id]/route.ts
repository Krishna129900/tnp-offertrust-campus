import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const idx = store.tickets.findIndex((t) => t.id === id);

    if (idx === -1) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = store.tickets[idx];
    if (body.status) {
      ticket.status = body.status;
      if (body.status === 'Resolved') {
        ticket.resolvedAt = new Date().toISOString();
      }
    }

    addAuditRecord({
      action: `TICKET_${String(ticket.status).toUpperCase().replace(/\s+/g, '_')}`,
      entityType: 'HelpdeskTicket',
      entityId: ticket.id,
      performedBy: body.performedBy || 'TPO Dr. Meena Iyer',
      performedByRole: 'STAFF_TPO',
      details: `Escalated helpdesk ticket ${ticket.id} marked ${ticket.status}.`,
    });

    return NextResponse.json({ ticket });
  } catch (error) {
    console.error('[API] PUT /api/tickets/[id] error:', error);
    return NextResponse.json({ error: 'Failed to update ticket' }, { status: 500 });
  }
}
