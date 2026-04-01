// app/api/tickets/[id]/assign/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// POST assigner un ticket à un technicien
export async function POST(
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

    // Seul ADMIN ou TECHNICIEN peut assigner
    if (authResult.user.role !== 'ADMIN' && authResult.user.role !== 'TECHNICIEN') {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id_user_tech } = body;

    if (!id_user_tech) {
      return NextResponse.json(
        { error: 'ID technicien requis' },
        { status: 400 }
      );
    }

    // Vérifier que le technicien existe
    const technicien = await prisma.technicien.findUnique({
      where: { id_user: parseInt(id_user_tech) },
      include: {
        utilisateur: true
      }
    });

    if (!technicien) {
      return NextResponse.json(
        { error: 'Technicien non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier que le ticket existe
    const ticket = await prisma.ticketReparation.findUnique({
      where: { id_ticket: ticketId }
    });

    if (!ticket) {
      return NextResponse.json(
        { error: 'Ticket non trouvé' },
        { status: 404 }
      );
    }

    // Assigner le ticket
    const updatedTicket = await prisma.ticketReparation.update({
      where: { id_ticket: ticketId },
      data: {
        id_user_tech: parseInt(id_user_tech),
        statut_av: 'EN_COURS' // Change automatiquement le statut
      },
      include: {
        technicien: {
          include: {
            utilisateur: true
          }
        }
      }
    });

    return NextResponse.json({
      message: `Ticket assigné à ${technicien.utilisateur.Prenom_user} ${technicien.utilisateur.Nom_user}`,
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