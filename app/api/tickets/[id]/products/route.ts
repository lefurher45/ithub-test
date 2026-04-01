// app/api/tickets/[id]/products/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';
import { PrismaClient } from '@prisma/client';

// GET - Récupérer tous les produits utilisés dans un ticket
export async function GET(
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

    const products = await prisma.necessiter.findMany({
      where: { id_ticket: ticketId },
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
    });

    return NextResponse.json({ products });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// POST - Ajouter un produit utilisé dans le ticket (technicien/admin)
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

    // Vérifier que c'est un technicien ou admin
    if (authResult.user.role !== 'ADMIN' && authResult.user.role !== 'TECHNICIEN') {
      return NextResponse.json(
        { error: 'Seuls les techniciens peuvent ajouter des produits' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id_produit, quantite_utilisee = 1 } = body;

    if (!id_produit) {
      return NextResponse.json(
        { error: 'ID produit requis' },
        { status: 400 }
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

    // Vérifier que le produit existe
    const product = await prisma.produit.findUnique({
      where: { id_produit: parseInt(id_produit) }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier le stock
    if (product.quantite_stock < quantite_utilisee) {
      return NextResponse.json(
        { error: `Stock insuffisant. Disponible: ${product.quantite_stock}` },
        { status: 400 }
      );
    }

    // Ajouter le produit et mettre à jour le stock (transaction)
    const result = await prisma.$transaction(async (tx: PrismaClient) => {
      // Vérifier si le produit est déjà utilisé dans ce ticket
      const existing = await tx.necessiter.findUnique({
        where: {
          id_ticket_id_produit: {
            id_ticket: ticketId,
            id_produit: parseInt(id_produit)
          }
        }
      });

      if (existing) {
        // Mettre à jour la quantité
        await tx.necessiter.update({
          where: {
            id_ticket_id_produit: {
              id_ticket: ticketId,
              id_produit: parseInt(id_produit)
            }
          },
          data: {
            quantite_utilisee: existing.quantite_utilisee + quantite_utilisee
          }
        });
      } else {
        // Ajouter le produit
        await tx.necessiter.create({
          data: {
            id_ticket: ticketId,
            id_produit: parseInt(id_produit),
            quantite_utilisee: quantite_utilisee
          }
        });
      }

      // Mettre à jour le stock
      await tx.produit.update({
        where: { id_produit: parseInt(id_produit) },
        data: {
          quantite_stock: product.quantite_stock - quantite_utilisee
        }
      });

      return { product, quantite_utilisee };
    });

    return NextResponse.json({
      message: `Produit ${result.product.designation} ajouté avec succès`,
      quantite: result.quantite_utilisee
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT - Modifier la quantité d'un produit utilisé
export async function PUT(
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

    if (authResult.user.role !== 'ADMIN' && authResult.user.role !== 'TECHNICIEN') {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id_produit, quantite_utilisee } = body;

    if (!id_produit || !quantite_utilisee || quantite_utilisee <= 0) {
      return NextResponse.json(
        { error: 'ID produit et quantité valide requis' },
        { status: 400 }
      );
    }

    // Vérifier que l'entrée existe
    const existing = await prisma.necessiter.findUnique({
      where: {
        id_ticket_id_produit: {
          id_ticket: ticketId,
          id_produit: parseInt(id_produit)
        }
      }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Produit non trouvé dans ce ticket' },
        { status: 404 }
      );
    }

    // Mettre à jour la quantité
    const updated = await prisma.necessiter.update({
      where: {
        id_ticket_id_produit: {
          id_ticket: ticketId,
          id_produit: parseInt(id_produit)
        }
      },
      data: {
        quantite_utilisee: quantite_utilisee
      }
    });

    return NextResponse.json({
      message: 'Quantité mise à jour',
      product: updated
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un produit du ticket
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ticketId = parseInt(id);
    const { searchParams } = new URL(request.url);
    const id_produit = parseInt(searchParams.get('id_produit') || '');

    if (isNaN(ticketId) || isNaN(id_produit)) {
      return NextResponse.json(
        { error: 'ID ticket ou ID produit invalide' },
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

    if (authResult.user.role !== 'ADMIN' && authResult.user.role !== 'TECHNICIEN') {
      return NextResponse.json(
        { error: 'Non autorisé' },
        { status: 403 }
      );
    }

    // Récupérer la quantité avant suppression pour remettre en stock
    const existing = await prisma.necessiter.findUnique({
      where: {
        id_ticket_id_produit: {
          id_ticket: ticketId,
          id_produit: id_produit
        }
      }
    });

    if (!existing) {
      return NextResponse.json(
        { error: 'Produit non trouvé dans ce ticket' },
        { status: 404 }
      );
    }

    // Supprimer et remettre en stock
    await prisma.$transaction(async (tx: PrismaClient) => {
      await tx.necessiter.delete({
        where: {
          id_ticket_id_produit: {
            id_ticket: ticketId,
            id_produit: id_produit
          }
        }
      });

      await tx.produit.update({
        where: { id_produit: id_produit },
        data: {
          quantite_stock: {
            increment: existing.quantite_utilisee
          }
        }
      });
    });

    return NextResponse.json({
      message: 'Produit retiré du ticket, stock restauré'
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}