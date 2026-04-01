// app/api/orders/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET une commande spécifique
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = parseInt(id);

    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'ID commande invalide' },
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

    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId },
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
        contenus: {
          include: {
            produit: {
              select: {
                id_produit: true,
                designation: true,
                prix_unitaire: true,
                description: true
              }
            }
          }
        },
        facture: true
      }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier les permissions
    if (user.role !== 'ADMIN' && order.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    const total = order.contenus.reduce((sum: number, item: typeof order.contenus[number]) => {
      return sum + (item.produit.prix_unitaire * item.quantite);
    }, 0);

    return NextResponse.json({
      order: {
        ...order,
        total_commande: total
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

// PUT mettre à jour le statut de paiement (admin seulement)
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = parseInt(id);

    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'ID commande invalide' },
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
    const { statut_paiement, methode_paiement } = body;

    const validStatuses = ['EN_ATTENTE', 'PAYE', 'ANNULE', 'REMBOURSE'];
    if (!statut_paiement || !validStatuses.includes(statut_paiement)) {
      return NextResponse.json(
        { error: 'Statut de paiement invalide' },
        { status: 400 }
      );
    }

    // Mettre à jour la commande
    const updatedOrder = await prisma.commande.update({
      where: { id_commande: orderId },
      data: { statut_paiement }
    });

    // Si le paiement est validé, mettre à jour la facture
    if (statut_paiement === 'PAYE' && methode_paiement) {
      await prisma.facture.update({
        where: { id_commande: orderId },
        data: {
          methode_paiement: methode_paiement
        }
      });
    }

    return NextResponse.json({
      message: 'Statut de paiement mis à jour',
      order: updatedOrder
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE annuler une commande (admin ou client propriétaire)
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = parseInt(id);

    if (isNaN(orderId)) {
      return NextResponse.json(
        { error: 'ID commande invalide' },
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
    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId },
      include: {
        contenus: {
          include: {
            produit: true
          }
        }
      }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier permissions
    let canDelete = false;
    if (user.role === 'ADMIN') {
      canDelete = true;
    } else if (user.role === 'CLIENT' && order.id_user === user.userId) {
      canDelete = order.statut_paiement === 'EN_ATTENTE';
    }

    if (!canDelete) {
      return NextResponse.json(
        { error: 'Non autorisé à annuler cette commande' },
        { status: 403 }
      );
    }

    // Annuler la commande : remettre le stock et supprimer
    await prisma.$transaction(async (tx: any) => {
      // Remettre le stock
      for (const item of order.contenus) {
        await tx.produit.update({
          where: { id_produit: item.id_produit },
          data: {
            quantite_stock: {
              increment: item.quantite
            }
          }
        });
      }

      // Supprimer les items de la commande
      await tx.contenir.deleteMany({
        where: { id_commande: orderId }
      });

      // Supprimer la facture
      await tx.facture.deleteMany({
        where: { id_commande: orderId }
      });

      // Supprimer la commande
      await tx.commande.delete({
        where: { id_commande: orderId }
      });
    });

    return NextResponse.json({
      message: 'Commande annulée avec succès'
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}