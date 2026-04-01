// app/api/tickets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET tous les tickets
export async function GET(request: NextRequest) {
  try {
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;
    const statut = searchParams.get('statut');
    const appareilId = searchParams.get('appareilId');
    const technicienId = searchParams.get('technicienId');

    // Construire les filtres
    const where: any = {};

    // Permissions selon le rôle
    if (user.role === 'CLIENT') {
      // Client : voir les tickets de ses appareils
      const clientAppareils = await prisma.appareil.findMany({
        where: { id_user: user.userId },
        select: { id_appareil: true }
      });
      const appareilIds = clientAppareils.map((a: { id_appareil: number }) => a.id_appareil);
      where.id_appareil = { in: appareilIds };
      
    } else if (user.role === 'TECHNICIEN') {
      // Technicien : voir ses tickets assignés + tickets non assignés
      where.OR = [
        { id_user_tech: user.userId },
        { id_user_tech: null }
      ];
    }
    // ADMIN : pas de restriction

    if (statut) {
      where.statut_av = statut;
    }

    if (appareilId && !isNaN(parseInt(appareilId))) {
      where.id_appareil = parseInt(appareilId);
    }

    if (technicienId && !isNaN(parseInt(technicienId)) && user.role !== 'CLIENT') {
      where.id_user_tech = parseInt(technicienId);
    }

    const [tickets, total] = await Promise.all([
      prisma.ticketReparation.findMany({
        where,
        include: {
          appareil: {
            include: {
              client: {
                include: {
                  utilisateur: {
                    select: {
                      id_user: true,
                      Nom_user: true,
                      Prenom_user: true,
                      Email_user: true,
                    }
                  }
                }
              }
            }
          },
          technicien: {
            include: {
              utilisateur: {
                select: {
                  id_user: true,
                  Nom_user: true,
                  Prenom_user: true,
                  Email_user: true
                }
              }
            }
          },
          besoins: {
            include: {
              produit: {
                select: {
                  id_produit: true,
                  designation: true,
                  prix_unitaire: true
                }
              }
            }
          }
        },
        orderBy: {
          date_depot: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.ticketReparation.count({ where })
    ]);

    return NextResponse.json({
      tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1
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

// POST créer un ticket (client seulement)
export async function POST(request: NextRequest) {
  try {
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    if (user.role !== 'CLIENT') {
      return NextResponse.json(
        { error: 'Seuls les clients peuvent créer des tickets' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id_appareil, panne } = body;

    if (!id_appareil) {
      return NextResponse.json(
        { error: 'L\'appareil est obligatoire' },
        { status: 400 }
      );
    }

    // Vérifier que l'appareil appartient au client
    const appareil = await prisma.appareil.findUnique({
      where: { id_appareil: parseInt(id_appareil) }
    });

    if (!appareil) {
      return NextResponse.json(
        { error: 'Appareil non trouvé' },
        { status: 404 }
      );
    }

    if (appareil.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Cet appareil ne vous appartient pas' },
        { status: 403 }
      );
    }

    // Créer le ticket
    const ticket = await prisma.ticketReparation.create({
      data: {
        id_appareil: parseInt(id_appareil),
        panne: panne || '',
        statut_av: 'EN_ATTENTE'
      },
      include: {
        appareil: {
          include: {
            client: {
              include: {
                utilisateur: {
                  select: {
                    Nom_user: true,
                    Prenom_user: true,
                    Email_user: true
                  }
                }
              }
            }
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Ticket créé avec succès',
      ticket
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}