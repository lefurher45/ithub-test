// app/api/forum/sujets/[id]/messages/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/middleware/auth';

// GET tous les messages d'un sujet (public)
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sujetId = parseInt(id);

    if (isNaN(sujetId)) {
      return NextResponse.json(
        { error: 'ID sujet invalide' },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { id_sujet: sujetId },
        include: {
          utilisateur: {
            select: {
              id_user: true,
              Nom_user: true,
              Prenom_user: true,
              role_type: true
            }
          }
        },
        orderBy: {
          date_publication: 'asc'
        },
        skip,
        take: limit
      }),
      prisma.message.count({ where: { id_sujet: sujetId } })
    ]);

    return NextResponse.json({
      messages,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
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

// POST ajouter un message (client, technicien, admin)
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sujetId = parseInt(id);

    if (isNaN(sujetId)) {
      return NextResponse.json(
        { error: 'ID sujet invalide' },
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

    const { user } = authResult;

    // Vérifier que le sujet existe
    const sujet = await prisma.sujet.findUnique({
      where: { id_sujet: sujetId }
    });

    if (!sujet) {
      return NextResponse.json(
        { error: 'Sujet non trouvé' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { contenu } = body;

    if (!contenu || contenu.trim().length < 1) {
      return NextResponse.json(
        { error: 'Le contenu du message est requis' },
        { status: 400 }
      );
    }

    const message = await prisma.message.create({
      data: {
        contenu: contenu.trim(),
        id_sujet: sujetId,
        id_user: user.userId
      },
      include: {
        utilisateur: {
          select: {
            id_user: true,
            Nom_user: true,
            Prenom_user: true,
            role_type: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Message ajouté avec succès',
      data: message
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}