// app/api/orders/[id]/items/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET - Récupérer tous les items d'une commande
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

    // Vérifier que la commande existe et que l'utilisateur y a accès
    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    if (user.role !== 'ADMIN' && order.id_user !== user.userId) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    // Récupérer les items
    const items = await prisma.contenir.findMany({
      where: { id_commande: orderId },
      include: {
        produit: {
          select: {
            id_produit: true,
            designation: true,
            prix_unitaire: true,
            description: true,
            images: {
              select: {
                id: true,
                url: true
              },
              take: 1
            }
          }
        }
      }
    });

    const total = items.reduce((sum: number, item: typeof items[0]) => {
      return sum + (item.produit.prix_unitaire * item.quantite);
    }, 0);

    return NextResponse.json({
      items,
      total,
      count: items.length
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// POST - Ajouter un produit à une commande existante (admin seulement)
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

    // Seul ADMIN peut ajouter des produits après création
    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    const body = await request.json();
    const { id_produit, quantite } = body;

    if (!id_produit || !quantite || quantite <= 0) {
      return NextResponse.json(
        { error: 'ID produit et quantité valide requis' },
        { status: 400 }
      );
    }

    // Vérifier que la commande existe
    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier que la commande n'est pas déjà payée
    if (order.statut_paiement === 'PAYE') {
      return NextResponse.json(
        { error: 'Impossible de modifier une commande déjà payée' },
        { status: 400 }
      );
    }

    // Vérifier le produit et le stock
    const product = await prisma.produit.findUnique({
      where: { id_produit }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    if (product.quantite_stock < quantite) {
      return NextResponse.json(
        { error: `Stock insuffisant. Disponible: ${product.quantite_stock}` },
        { status: 400 }
      );
    }

    // Vérifier si le produit est déjà dans la commande
    const existingItem = await prisma.contenir.findUnique({
      where: {
        id_commande_id_produit: {
          id_commande: orderId,
          id_produit: id_produit
        }
      }
    });

    if (existingItem) {
      return NextResponse.json(
        { error: 'Ce produit est déjà dans la commande. Utilisez PUT pour modifier la quantité.' },
        { status: 400 }
      );
    }

    // Ajouter le produit à la commande avec transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // Ajouter à la commande
      await tx.contenir.create({
        data: {
          id_commande: orderId,
          id_produit: id_produit,
          quantite: quantite
        }
      });

      // Mettre à jour le stock
      await tx.produit.update({
        where: { id_produit: id_produit },
        data: {
          quantite_stock: product.quantite_stock - quantite
        }
      });

      // Recalculer le total
      const allItems = await tx.contenir.findMany({
        where: { id_commande: orderId },
        include: {
          produit: {
            select: {
              prix_unitaire: true
            }
          }
        }
      });

      const newTotal = allItems.reduce((sum: number, item: typeof allItems[0]) => {
        return sum + (item.produit.prix_unitaire * item.quantite);
      }, 0);

      // Mettre à jour la facture
      await tx.facture.update({
        where: { id_commande: orderId },
        data: {
          montant_ttc: newTotal
        }
      });

      return { newTotal };
    });

    return NextResponse.json({
      message: 'Produit ajouté à la commande avec succès',
      newTotal: result.newTotal
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT - Modifier la quantité d'un produit dans la commande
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

    const { user } = authResult;

    // Vérifier que la commande existe
    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier les permissions (admin ou client propriétaire si commande non payée)
    let canModify = false;
    if (user.role === 'ADMIN') {
      canModify = true;
    } else if (user.role === 'CLIENT' && order.id_user === user.userId) {
      canModify = order.statut_paiement === 'EN_ATTENTE';
    }

    if (!canModify) {
      return NextResponse.json(
        { error: 'Non autorisé à modifier cette commande' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id_produit, quantite } = body;

    if (!id_produit || !quantite || quantite < 0) {
      return NextResponse.json(
        { error: 'ID produit et quantité valide requis' },
        { status: 400 }
      );
    }

    // Vérifier que l'item existe
    const existingItem = await prisma.contenir.findUnique({
      where: {
        id_commande_id_produit: {
          id_commande: orderId,
          id_produit: id_produit
        }
      },
      include: {
        produit: true
      }
    });

    if (!existingItem) {
      return NextResponse.json(
        { error: 'Produit non trouvé dans cette commande' },
        { status: 404 }
      );
    }

    // Si quantite = 0, supprimer l'item
    if (quantite === 0) {
      // Similaire à DELETE, on appelle la suppression
      const deleteResult = await prisma.$transaction(async (tx: any) => {
        // Remettre le stock
        await tx.produit.update({
          where: { id_produit: id_produit },
          data: {
            quantite_stock: {
              increment: existingItem.quantite
            }
          }
        });

        // Supprimer l'item
        await tx.contenir.delete({
          where: {
            id_commande_id_produit: {
              id_commande: orderId,
              id_produit: id_produit
            }
          }
        });

        // Recalculer le total
        const allItems = await tx.contenir.findMany({
          where: { id_commande: orderId },
          include: {
            produit: {
              select: {
                prix_unitaire: true
              }
            }
          }
        });

        const newTotal = allItems.reduce((sum: number, item: typeof allItems[0]) => {
          return sum + (item.produit.prix_unitaire * item.quantite);
        }, 0);

        // Mettre à jour la facture
        await tx.facture.update({
          where: { id_commande: orderId },
          data: {
            montant_ttc: newTotal
          }
        });

        return { newTotal, removed: true };
      });

      return NextResponse.json({
        message: 'Produit retiré de la commande',
        newTotal: deleteResult.newTotal
      });
    }

    // Sinon, modifier la quantité
    const result = await prisma.$transaction(async (tx: any) => {
      // Calculer la différence de quantité
      const diffQuantite = quantite - existingItem.quantite;

      // Mettre à jour la quantité dans la commande
      await tx.contenir.update({
        where: {
          id_commande_id_produit: {
            id_commande: orderId,
            id_produit: id_produit
          }
        },
        data: {
          quantite: quantite
        }
      });

      // Mettre à jour le stock
      if (diffQuantite > 0) {
        // On ajoute plus de produits -> on enlève du stock
        const product = await tx.produit.findUnique({
          where: { id_produit: id_produit }
        });

        if (product && product.quantite_stock < diffQuantite) {
          throw new Error(`Stock insuffisant pour ${product.designation}`);
        }

        await tx.produit.update({
          where: { id_produit: id_produit },
          data: {
            quantite_stock: {
              decrement: diffQuantite
            }
          }
        });
      } else if (diffQuantite < 0) {
        // On réduit la quantité -> on remet en stock
        await tx.produit.update({
          where: { id_produit: id_produit },
          data: {
            quantite_stock: {
              increment: Math.abs(diffQuantite)
            }
          }
        });
      }

      // Recalculer le total
      const allItems = await tx.contenir.findMany({
        where: { id_commande: orderId },
        include: {
          produit: {
            select: {
              prix_unitaire: true
            }
          }
        }
      });

      const newTotal = allItems.reduce((sum: number, item: typeof allItems[0]) => {
        return sum + (item.produit.prix_unitaire * item.quantite);
      }, 0);

      // Mettre à jour la facture
      await tx.facture.update({
        where: { id_commande: orderId },
        data: {
          montant_ttc: newTotal
        }
      });

      return { newTotal, diffQuantite };
    });

    const message = result.diffQuantite > 0
      ? `Quantité augmentée de ${result.diffQuantite}`
      : result.diffQuantite < 0
        ? `Quantité réduite de ${Math.abs(result.diffQuantite)}`
        : 'Quantité inchangée';

    return NextResponse.json({
      message: `Produit mis à jour: ${message}`,
      newTotal: result.newTotal
    });

  } catch (error) {
    console.error('Erreur:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erreur interne du serveur';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un produit de la commande
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orderId = parseInt(id);
    const { searchParams } = new URL(request.url);
    const id_produit = parseInt(searchParams.get('id_produit') || '');

    if (isNaN(orderId) || isNaN(id_produit)) {
      return NextResponse.json(
        { error: 'ID commande ou ID produit invalide' },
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

    // Vérifier que la commande existe
    const order = await prisma.commande.findUnique({
      where: { id_commande: orderId }
    });

    if (!order) {
      return NextResponse.json(
        { error: 'Commande non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier les permissions
    let canModify = false;
    if (user.role === 'ADMIN') {
      canModify = true;
    } else if (user.role === 'CLIENT' && order.id_user === user.userId) {
      canModify = order.statut_paiement === 'EN_ATTENTE';
    }

    if (!canModify) {
      return NextResponse.json(
        { error: 'Non autorisé à modifier cette commande' },
        { status: 403 }
      );
    }

    // Vérifier que l'item existe
    const existingItem = await prisma.contenir.findUnique({
      where: {
        id_commande_id_produit: {
          id_commande: orderId,
          id_produit: id_produit
        }
      }
    });

    if (!existingItem) {
      return NextResponse.json(
        { error: 'Produit non trouvé dans cette commande' },
        { status: 404 }
      );
    }

    // Supprimer l'item avec transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // Remettre le stock
      await tx.produit.update({
        where: { id_produit: id_produit },
        data: {
          quantite_stock: {
            increment: existingItem.quantite
          }
        }
      });

      // Supprimer l'item
      await tx.contenir.delete({
        where: {
          id_commande_id_produit: {
            id_commande: orderId,
            id_produit: id_produit
          }
        }
      });

      // Recalculer le total
      const allItems = await tx.contenir.findMany({
        where: { id_commande: orderId },
        include: {
          produit: {
            select: {
              prix_unitaire: true
            }
          }
        }
      });

      const newTotal = allItems.reduce((sum: number, item: typeof allItems[0]) => {
        return sum + (item.produit.prix_unitaire * item.quantite);
      }, 0);

      // Mettre à jour la facture
      await tx.facture.update({
        where: { id_commande: orderId },
        data: {
          montant_ttc: newTotal
        }
      });

      return { newTotal };
    });

    return NextResponse.json({
      message: 'Produit retiré de la commande avec succès',
      newTotal: result.newTotal
    });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}