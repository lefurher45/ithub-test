// app/api/forum/messages/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// PUT modifier un message (admin ou auteur)
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const messageId = parseInt(id);

    if (isNaN(messageId)) {
      return NextResponse.json(
        { error: 'ID message invalide' },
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

    const existingMessage = await prisma.message.findUnique({
      where: { id_message: messageId }
    });

    if (!existingMessage) {
      return NextResponse.json(
        { error: 'Message non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier permissions (admin ou auteur du message)
    if (user.role !== 'ADMIN' && existingMessage.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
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

    const message = await prisma.message.update({
      where: { id_message: messageId },
      data: { contenu: contenu.trim() },
      include: {
        utilisateur: {
          select: {
            id_user: true,
            Nom_user: true,
            Prenom_user: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Message modifié avec succès',
      data: message
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE supprimer un message (admin ou auteur)
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const messageId = parseInt(id);

    if (isNaN(messageId)) {
      return NextResponse.json(
        { error: 'ID message invalide' },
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

    const existingMessage = await prisma.message.findUnique({
      where: { id_message: messageId }
    });

    if (!existingMessage) {
      return NextResponse.json(
        { error: 'Message non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier permissions (admin ou auteur)
    if (user.role !== 'ADMIN' && existingMessage.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
      );
    }

    await prisma.message.delete({
      where: { id_message: messageId }
    });

    return NextResponse.json({
      message: 'Message supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}