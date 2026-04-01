// app/api/stats/tickets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET - Statistiques des tickets
export async function GET(request: NextRequest) {
  try {
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    const { searchParams } = new URL(request.url);
    const dateDebut = searchParams.get('dateDebut');
    const dateFin = searchParams.get('dateFin');

    let whereCondition: any = {};

    if (dateDebut && dateFin) {
      whereCondition.date_depot = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin)
      };
    }

    // Tickets par statut
    const ticketsParStatut = await prisma.ticketReparation.groupBy({
      by: ['statut_av'],
      where: whereCondition,
      _count: {
        id_ticket: true
      }
    });

    // Temps moyen de résolution des tickets
    const tempsMoyenResolution = await prisma.$queryRaw<Array<{ heures_moyennes: number | null }>>`
      SELECT 
        AVG(TIMESTAMPDIFF(HOUR, date_depot, date_fin)) as heures_moyennes
      FROM (
        SELECT t.id_ticket, t.date_depot, MAX(m.date_publication) as date_fin
        FROM TICKET_REPARATION t
        LEFT JOIN necessiter n ON t.id_ticket = n.id_ticket
        LEFT JOIN MESSAGE m ON t.id_ticket = m.id_message
        WHERE t.statut_av = 'TERMINE'
        GROUP BY t.id_ticket, t.date_depot
      ) as temps_resolution
    `;

    // Tickets par technicien
    const ticketsParTechnicien = await prisma.technicien.findMany({
      include: {
        utilisateur: {
          select: {
            Nom_user: true,
            Prenom_user: true
          }
        },
        tickets: {
          where: whereCondition,
          select: {
            id_ticket: true,
            statut_av: true
          }
        }
      }
    });

    // Tickets par marque d'appareil
    let ticketsParMarqueQuery = `
      SELECT 
        a.Marque,
        COUNT(t.id_ticket) as nb_tickets,
        SUM(CASE WHEN t.statut_av = 'TERMINE' THEN 1 ELSE 0 END) as termines
      FROM APPAREIL a
      JOIN TICKET_REPARATION t ON a.id_appareil = t.id_appareil
      WHERE 1=1
    `;
    
    if (dateDebut) {
      ticketsParMarqueQuery += ` AND t.date_depot >= '${new Date(dateDebut).toISOString()}'`;
    }
    if (dateFin) {
      ticketsParMarqueQuery += ` AND t.date_depot <= '${new Date(dateFin).toISOString()}'`;
    }
    
    ticketsParMarqueQuery += ` GROUP BY a.Marque ORDER BY nb_tickets DESC`;
    
    const ticketsParMarque = await prisma.$queryRawUnsafe(ticketsParMarqueQuery);

    // Pannes les plus fréquentes
    const pannesFrequentes = await prisma.ticketReparation.groupBy({
      by: ['panne'],
      where: whereCondition,
      _count: {
        id_ticket: true
      },
      orderBy: {
        _count: {
          id_ticket: 'desc'
        }
      },
      take: 10
    });

    return NextResponse.json({
      tickets: {
        parStatut: ticketsParStatut,
        parTechnicien: ticketsParTechnicien.map(t => ({
          id: t.id_user,
          nom: `${t.utilisateur.Prenom_user} ${t.utilisateur.Nom_user}`,
          totalTickets: t.tickets.length,
          ticketsTermines: t.tickets.filter(tk => tk.statut_av === 'TERMINE').length
        })),
        parMarque: ticketsParMarque,
        pannesFrequentes: pannesFrequentes,
        tempsMoyenResolution: tempsMoyenResolution[0]?.heures_moyennes || 0
      }
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}