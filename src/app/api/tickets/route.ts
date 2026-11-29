import { NextRequest, NextResponse } from 'next/server';
import { store, addAuditRecord } from '@/lib/data/store';
import { callGemmaViaOpenRouter } from '@/lib/openrouter';
import type { HelpdeskTicket, ChatMessage } from '@/lib/types';

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get('status');
  let tickets = store.tickets;
  if (status) {
    tickets = tickets.filter((t) => t.status === status);
  }
  return NextResponse.json({ tickets, total: tickets.length });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const chatHistory: ChatMessage[] = Array.isArray(body.chatHistory) ? body.chatHistory : [];
    const createdBy = body.createdBy || 'Campus User';
    const createdByRole = body.createdByRole || 'STUDENT';
    const lastUserMessage = [...chatHistory].reverse().find((m) => m.role === 'user')?.content || body.subject || 'Helpdesk inquiry';

    let aiSummary = body.aiSummary;
    let subject = body.subject;

    if (!aiSummary && chatHistory.length > 0) {
      const transcript = chatHistory.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
      const gemmaRes = await callGemmaViaOpenRouter([
        {
          role: 'system',
          content:
            'Summarize this campus placement helpdesk chat in 2 concise sentences for a TPO Staff officer. Also provide a short 6-word subject line. Return JSON: {"subject":"...","summary":"..."}',
        },
        { role: 'user', content: transcript },
      ]);
      if (gemmaRes?.content) {
        try {
          const match = gemmaRes.content.match(/\{[\s\S]*\}/);
          if (match) {
            const parsed = JSON.parse(match[0]);
            subject = subject || parsed.subject;
            aiSummary = parsed.summary;
          }
        } catch {
          // fallback below
        }
      }
    }

    const ticket: HelpdeskTicket = {
      id: `ticket-${String(store.tickets.length + 1).padStart(3, '0')}`,
      createdBy,
      createdByRole,
      subject: subject || `Escalated Query: ${lastUserMessage.slice(0, 52)}${lastUserMessage.length > 52 ? '...' : ''}`,
      aiSummary:
        aiSummary ||
        `Escalated by ${createdByRole} (${createdBy}). Key concern: "${lastUserMessage.slice(0, 180)}"`,
      chatHistory,
      status: 'Open',
      priority: body.priority || (createdByRole === 'TEACHER' ? 'High' : 'Medium'),
      createdAt: new Date().toISOString(),
    };

    store.tickets.unshift(ticket);

    addAuditRecord({
      action: 'HELPDESK_TICKET_ESCALATED',
      entityType: 'HelpdeskTicket',
      entityId: ticket.id,
      performedBy: createdBy,
      performedByRole: createdByRole,
      details: `Ticket ${ticket.id} escalated to TPO Staff: ${ticket.subject}`,
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    console.error('[API] POST /api/tickets error:', error);
    return NextResponse.json({ error: 'Failed to create ticket' }, { status: 500 });
  }
}
