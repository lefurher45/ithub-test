// app/api/stats/produits/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET - Produits les plus vendus et stock
export async function GET(request: NextRequest) {
  try {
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

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const dateDebut = searchParams.get('dateDebut');
    const dateFin = searchParams.get('dateFin');

    let whereCondition: any = {};

    if (dateDebut && dateFin) {
      whereCondition.commande = {
        date_commande: {
          gte: new Date(dateDebut),
          lte: new Date(dateFin)
        }
      };
    }

    // Produits les plus vendus
    const produitsPlusVendus = await prisma.contenir.groupBy({
      by: ['id_produit'],
      where: whereCondition,
      _sum: {
        quantite: true
      },
      orderBy: {
        _sum: {
          quantite: 'desc'
        }
      },
      take: limit
    });

    // Récupérer les détails des produits
    const produitsDetails = await Promise.all(
      produitsPlusVendus.map(async (item) => {
        const produit = await prisma.produit.findUnique({
          where: { id_produit: item.id_produit },
          include: {
            categorie: true,
            images: {
              take: 1
            }
          }
        });
        return {
          ...produit,
          totalVendu: item._sum.quantite
        };
      })
    );

    // Produits avec stock faible (< 5)
    const stockFaible = await prisma.produit.findMany({
      where: {
        quantite_stock: {
          lt: 5
        }
      },
      include: {
        categorie: true
      },
      orderBy: {
        quantite_stock: 'asc'
      }
    });

    // Produits en rupture de stock
    const ruptureStock = await prisma.produit.findMany({
      where: {
        quantite_stock: 0
      },
      include: {
        categorie: true
      }
    });

    // Valeur du stock total
    const valeurStockTotal = await prisma.produit.aggregate({
      _sum: {
        quantite_stock: true
      }
    });

    const valeurStockTotalMontant = await prisma.produit.findMany({
      select: {
        quantite_stock: true,
        prix_unitaire: true
      }
    });

    const valeurStock = valeurStockTotalMontant.reduce((sum, p) => {
      return sum + (p.quantite_stock * Number(p.prix_unitaire));
    }, 0);

    return NextResponse.json({
      produits: {
        plusVendus: produitsDetails,
        stockFaible: stockFaible,
        ruptureStock: ruptureStock,
        stock: {
          totalUnites: valeurStockTotal._sum.quantite_stock || 0,
          valeurTotale: valeurStock
        }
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