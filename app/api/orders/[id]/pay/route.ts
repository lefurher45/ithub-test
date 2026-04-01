// app/api/orders/[id]/pay/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate } from '@/lib/middleware/auth';

// POST payer une commande (client seulement)
export async function POST(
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
        client: true,
        facture: true
      }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    if (order.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Cette commande ne vous appartient pas' },
        { status: 403 }
      );
    }

    if (order.statut_paiement !== 'EN_ATTENTE') {
      return NextResponse.json(
        { error: 'Cette commande ne peut pas être payée' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { methode_paiement } = body;

    const validMethodes = ['CARTE_BANCAIRE', 'PAYPAL', 'VIREMENT', 'ESPECES'];
    if (!methode_paiement || !validMethodes.includes(methode_paiement)) {
      return NextResponse.json(
        { error: 'Méthode de paiement invalide' },
        { status: 400 }
      );
    }

    // Mettre à jour la commande et la facture
    const [updatedOrder] = await prisma.$transaction([
      prisma.commande.update({
        where: { id_commande: orderId },
        data: { statut_paiement: 'PAYE' }
      }),
      prisma.facture.update({
        where: { id_commande: orderId },
        data: { methode_paiement }
      })
    ]);

    return NextResponse.json({
      message: 'Commande payée avec succès',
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