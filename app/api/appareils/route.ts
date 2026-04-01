// app/api/appareils/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET tous les appareils
// - ADMIN : voit tous les appareils
// - TECHNICIEN : voit tous les appareils (pour les réparations)
// - CLIENT : voit uniquement ses appareils
export async function GET(request: NextRequest) {
  try {
    // Authentifier l'utilisateur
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
    const clientId = searchParams.get('clientId');
    const search = searchParams.get('search');

    // Construire les filtres
    const where: any = {};

    // Permissions : CLIENT ne voit que ses appareils
    if (user.role === 'CLIENT') {
      where.id_user = user.userId;
    }

    // Filtrer par client (admin/technicien seulement)
    if (clientId && user.role !== 'CLIENT') {
      const clientIdNum = parseInt(clientId);
      if (!isNaN(clientIdNum)) {
        where.id_user = clientIdNum;
      }
    }

    // Recherche par marque, modèle ou numéro de série
    if (search) {
      where.OR = [
        { Marque: { contains: search, mode: 'insensitive' } },
        { Modele: { contains: search, mode: 'insensitive' } },
        { numero_serie: { contains: search, mode: 'insensitive' } }
      ];
    }

    // Récupérer les appareils avec pagination
    const [appareils, total] = await Promise.all([
      prisma.appareil.findMany({
        where,
        include: {
          client: {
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
          tickets: {
            select: {
              id_ticket: true,
              date_depot: true,
              statut_av: true,
              panne: true
            },
            orderBy: {
              date_depot: 'desc'
            },
            take: 5 // Derniers 5 tickets
          }
        },
        orderBy: {
          id_appareil: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.appareil.count({ where })
    ]);

    return NextResponse.json({
      appareils,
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
    console.error('Erreur lors de la récupération des appareils:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// POST créer un appareil (client seulement)
export async function POST(request: NextRequest) {
  try {
    // Authentifier l'utilisateur
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    // Seuls les clients peuvent enregistrer des appareils
    if (user.role !== 'CLIENT') {
      return NextResponse.json(
        { error: 'Seuls les clients peuvent enregistrer des appareils' },
        { status: 403 }
      );
    }

    // Récupérer les données
    const body = await request.json();
    const { Marque, Modele, numero_serie } = body;

    // Validation
    const errors: string[] = [];

    if (!Marque || Marque.trim().length < 2) {
      errors.push('La marque doit contenir au moins 2 caractères');
    }

    if (!Modele || Modele.trim().length < 1) {
      errors.push('Le modèle est obligatoire');
    }

    if (numero_serie && numero_serie.trim().length > 0) {
      // Vérifier si le numéro de série existe déjà
      const existingAppareil = await prisma.appareil.findUnique({
        where: { numero_serie: numero_serie.trim() }
      });

      if (existingAppareil) {
        errors.push('Ce numéro de série est déjà enregistré');
      }
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Erreur de validation', details: errors },
        { status: 400 }
      );
    }

    // Vérifier que le client existe
    const client = await prisma.client.findUnique({
      where: { id_user: user.userId }
    });

    if (!client) {
      return NextResponse.json(
        { error: 'Profil client non trouvé' },
        { status: 404 }
      );
    }

    // Créer l'appareil
    const appareil = await prisma.appareil.create({
      data: {
        Marque: Marque.trim(),
        Modele: Modele.trim(),
        numero_serie: numero_serie?.trim() || null,
        id_user: user.userId
      },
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
    });

    return NextResponse.json({
      message: 'Appareil enregistré avec succès',
      appareil
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de la création de l\'appareil:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}