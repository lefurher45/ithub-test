// app/api/forum/sujets/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET un sujet avec ses messages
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

    const sujet = await prisma.sujet.findUnique({
      where: { id_sujet: sujetId },
      include: {
        messages: {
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
        },
        _count: {
          select: { messages: true }
        }
      }
    });

    if (!sujet) {
      return NextResponse.json(
        { error: 'Sujet non trouvé' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      sujet,
      pagination: {
        page,
        limit,
        total: sujet._count.messages,
        totalPages: Math.ceil(sujet._count.messages / limit)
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

// PUT modifier un sujet (admin seulement)
export async function PUT(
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

    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    const body = await request.json();
    const { titre_sujet } = body;

    if (!titre_sujet || titre_sujet.trim().length < 3) {
      return NextResponse.json(
        { error: 'Le titre doit contenir au moins 3 caractères' },
        { status: 400 }
      );
    }

    const sujet = await prisma.sujet.update({
      where: { id_sujet: sujetId },
      data: { titre_sujet: titre_sujet.trim() }
    });

    return NextResponse.json({
      message: 'Sujet modifié avec succès',
      sujet
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE supprimer un sujet (admin seulement)
export async function DELETE(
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

    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    // Supprimer d'abord les messages, puis le sujet
    await prisma.$transaction(async (tx: any) => {
      await tx.message.deleteMany({
        where: { id_sujet: sujetId }
      });
      await tx.sujet.delete({
        where: { id_sujet: sujetId }
      });
    });

    return NextResponse.json({
      message: 'Sujet supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}