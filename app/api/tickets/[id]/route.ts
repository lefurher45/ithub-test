// app/api/tickets/[id]/status/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/middleware/auth';

// PATCH - Changer le statut d'un ticket
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ticketId = parseInt(id);

    if (isNaN(ticketId)) {
      return NextResponse.json(
        { error: 'ID ticket invalide' },
        { status: 400 }
      );
    }

    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const body = await request.json();
    const { statut } = body;

    const validStatuses = ['EN_ATTENTE', 'EN_COURS', 'TERMINE', 'ANNULE'];
    if (!statut || !validStatuses.includes(statut)) {
      return NextResponse.json(
        { error: 'Statut invalide. Valeurs possibles: EN_ATTENTE, EN_COURS, TERMINE, ANNULE' },
        { status: 400 }
      );
    }

    // Vérifier les permissions
    const ticket = await prisma.ticketReparation.findUnique({
      where: { id_ticket: ticketId }
    });

    if (!ticket) {
      return NextResponse.json(
        { error: 'Ticket non trouvé' },
        { status: 404 }
      );
    }

    let canUpdate = false;

    if (authResult.user.role === 'ADMIN') {
      canUpdate = true;
    } else if (authResult.user.role === 'TECHNICIEN') {
      canUpdate = ticket.id_user_tech === authResult.user.userId;
    }

    if (!canUpdate) {
      return NextResponse.json(
        { error: 'Non autorisé à modifier ce ticket' },
        { status: 403 }
      );
    }

    const updatedTicket = await prisma.ticketReparation.update({
      where: { id_ticket: ticketId },
      data: { statut_av: statut }
    });

    return NextResponse.json({
      message: `Statut du ticket mis à jour : ${statut}`,
      ticket: updatedTicket
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}