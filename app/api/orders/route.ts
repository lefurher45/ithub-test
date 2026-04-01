// app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET toutes les commandes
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

    // Construire les filtres
    const where: any = {};

    // Si l'utilisateur n'est pas ADMIN, il ne voit que ses commandes
    if (user.role !== 'ADMIN') {
      where.id_user = user.userId;
    }

    if (statut) {
      where.statut_paiement = statut;
    }

    // Récupérer les commandes
    const [orders, total] = await Promise.all([
      prisma.commande.findMany({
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
          contenus: {
            include: {
              produit: {
                select: {
                  id_produit: true,
                  designation: true,
                  prix_unitaire: true
                }
              }
            }
          },
          facture: {
            select: {
              id_facture: true,
              num_fact: true,
              montant_ttc: true,
              methode_paiement: true
            }
          }
        },
        orderBy: {
          date_commande: 'desc'
        },
        skip,
        take: limit
      }),
      prisma.commande.count({ where })
    ]);

    // Calculer le total de chaque commande
    const ordersWithTotal = orders.map((order: typeof orders[number]) => {
      const total = order.contenus.reduce((sum: number, item: typeof order.contenus[number]) => {
        return sum + (item.produit.prix_unitaire * item.quantite);
      }, 0);

      return {
        ...order,
        total_commande: total
      };
    });

    return NextResponse.json({
      orders: ordersWithTotal,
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

// POST créer une commande (client seulement)
export async function POST(request: NextRequest) {
  try {
    // Authentifier
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    // Seuls les clients peuvent créer des commandes
    if (user.role !== 'CLIENT') {
      return NextResponse.json(
        { error: 'Seuls les clients peuvent créer des commandes' },
        { status: 403 }
      );
    }

    // Récupérer les données
    const body = await request.json();
    const { items } = body; // items: [{id_produit, quantite}]

    // Validation
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'La commande doit contenir au moins un produit' },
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

    // Vérifier les produits et le stock
    const productErrors: string[] = [];
    const productsToCheck: Array<{ product: typeof prisma.produit; quantite: number }> = [];

    for (const item of items) {
      if (!item.id_produit || !item.quantite || item.quantite <= 0) {
        productErrors.push(`Produit invalide: ${JSON.stringify(item)}`);
        continue;
      }

      const product = await prisma.produit.findUnique({
        where: { id_produit: item.id_produit }
      });

      if (!product) {
        productErrors.push(`Produit ID ${item.id_produit} non trouvé`);
        continue;
      }

      if (product.quantite_stock < item.quantite) {
        productErrors.push(`Stock insuffisant pour ${product.designation}. Disponible: ${product.quantite_stock}, Demandé: ${item.quantite}`);
        continue;
      }

      productsToCheck.push({
        product,
        quantite: item.quantite
      });
    }

    if (productErrors.length > 0) {
      return NextResponse.json(
        { error: 'Erreurs de validation', details: productErrors },
        { status: 400 }
      );
    }

    // Créer la commande avec transaction
    const result = await prisma.$transaction(async (tx: Omit<typeof prisma, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => {
      // 1. Créer la commande
      const newOrder = await tx.commande.create({
        data: {
          id_user: user.userId,
          statut_paiement: 'EN_ATTENTE'
        }
      });

      let total = 0;

      // 2. Ajouter les produits et mettre à jour le stock
      for (const { product, quantite } of productsToCheck) {
        await tx.contenir.create({
          data: {
            id_commande: newOrder.id_commande,
            id_produit: product.id_produit,
            quantite: quantite
          }
        });

        await tx.produit.update({
          where: { id_produit: product.id_produit },
          data: {
            quantite_stock: product.quantite_stock - quantite
          }
        });

        total += product.prix_unitaire * quantite;
      }

      // 3. Ajouter des points de fidélité (5% du total)
      const pointsGagnes = Math.floor(total * 0.05);
      await tx.client.update({
        where: { id_user: user.userId },
        data: {
          points_fidelite: {
            increment: pointsGagnes
          }
        }
      });

      // 4. Créer la facture
      const facture = await tx.facture.create({
        data: {
          num_fact: `FACT-${newOrder.id_commande}-${Date.now()}`,
          date_fact: new Date(),
          montant_ttc: total,
          methode_paiement: 'EN_ATTENTE',
          id_commande: newOrder.id_commande
        }
      });

      return {
        order: newOrder,
        facture,
        total,
        pointsGagnes
      };
    });

    // Récupérer les détails complets
    const orderWithDetails = await prisma.commande.findUnique({
      where: { id_commande: result.order.id_commande },
      include: {
        contenus: {
          include: {
            produit: {
              select: {
                id_produit: true,
                designation: true,
                prix_unitaire: true
              }
            }
          }
        },
        facture: true,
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
      message: 'Commande créée avec succès',
      order: orderWithDetails,
      total: result.total,
      points_gagnes: result.pointsGagnes,
      facture: result.facture
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}