// app/api/forum/sujets/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET tous les sujets (public)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const [sujets, total] = await Promise.all([
      prisma.sujet.findMany({
        include: {
          messages: {
            take: 1,
            orderBy: { date_publication: 'desc' },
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
          },
          _count: {
            select: { messages: true }
          }
        },
        orderBy: {
          date_creation: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.sujet.count()
    ]);

    return NextResponse.json({
      sujets,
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

// POST créer un sujet (client, technicien, admin)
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
    const body = await request.json();
    const { titre_sujet, contenu } = body;

    if (!titre_sujet || titre_sujet.trim().length < 3) {
      return NextResponse.json(
        { error: 'Le titre doit contenir au moins 3 caractères' },
        { status: 400 }
      );
    }

    if (!contenu || contenu.trim().length < 1) {
      return NextResponse.json(
        { error: 'Le contenu du message est requis' },
        { status: 400 }
      );
    }

    // Créer le sujet et le premier message en transaction
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const sujet = await tx.sujet.create({
        data: {
          titre_sujet: titre_sujet.trim()
        }
      });

      const message = await tx.message.create({
        data: {
          contenu: contenu.trim(),
          id_sujet: sujet.id_sujet,
          id_user: user.userId
        }
      });

      return { sujet, message };
    });

    return NextResponse.json({
      message: 'Sujet créé avec succès',
      sujet: result.sujet,
      premierMessage: result.message
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}