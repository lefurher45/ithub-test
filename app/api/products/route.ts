/* nous allons implementer les principal focntion de GET ET POST de nos products */

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { authenticate, requireRole } from '@/lib/middleware/auth'

/* FONCTION GET DES PRODUCTS */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categorie');
    const search = searchParams.get('search');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    // Construction des filtres
    const where: any = {}

    if (categoryId && !isNaN(parseInt(categoryId))) {
      where.id_categorie = parseInt(categoryId)
    }

    if (search) {
      where.OR = [
        { designation: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (minPrice || maxPrice) {
      where.prix_unitaire = {};
      if (minPrice) where.prix_unitaire.gte = parseFloat(minPrice);
      if (maxPrice) where.prix_unitaire.lte = parseFloat(maxPrice);
    }

    const [products, total] = await Promise.all([
      prisma.produit.findMany({
        where,
        include: {
          categorie: {
            select: {
              id_categorie: true,
              Nom_categorie: true,
            }
          },
        fournisseur: {
            select: {
              id_fournisseur: true,
              nom_societe: true,
            }
          },
          images: {  // ← AJOUT : inclure les images du produit
            select: {
              id: true,
              url: true
            }
          }
        },
        orderBy: {
          designation: 'asc'
        },
        skip,
        take: limit
      }),
      prisma.produit.count({ where })
    ]);

    return NextResponse.json({
      products,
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
    console.error('Erreur lors de la récupération des produits:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

/* DEUXIEME FONCTION D'AJOUT DES PRODUITS PAR L'ADMIN UNIQUEMENT */
export async function POST(request: NextRequest) {
  try {
    // Vérification de l'authentification
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    // Vérification du rôle admin
    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: 403 }
      );
    }

    // Récupération des données
    const body = await request.json();
    const {
      designation,
      description,
      prix_unitaire,
      quantite_stock = 0,
      id_categorie,
      id_fournisseur,
      images = []  // ← AJOUT : tableau des URLs d'images
    } = body;

    // Validation
    const errors: string[] = [];

    if (!designation || designation.trim().length < 2) {
      errors.push('La désignation doit contenir au moins 2 caractères');
    }

    if (!prix_unitaire || isNaN(parseFloat(prix_unitaire)) || parseFloat(prix_unitaire) <= 0) {
      errors.push('Le prix unitaire doit être un nombre positif');
    }

    if (quantite_stock < 0) {
      errors.push('La quantité en stock ne peut pas être négative');
    }

    if (!id_categorie || isNaN(parseInt(id_categorie))) {
      errors.push('ID catégorie invalide');
    }

    if (!id_fournisseur || isNaN(parseInt(id_fournisseur))) {
      errors.push('ID fournisseur invalide');
    }

    if (errors.length > 0) {
      return NextResponse.json(
        { error: 'Erreur de validation', details: errors },
        { status: 400 }
      );
    }

    // Vérification de la catégorie
    const categorie = await prisma.categorie.findUnique({
      where: { id_categorie: parseInt(id_categorie) }
    });

    if (!categorie) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      );
    }

    // Vérification du fournisseur
    const fournisseur = await prisma.fournisseur.findUnique({
      where: { id_fournisseur: parseInt(id_fournisseur) }
    });

    if (!fournisseur) {
      return NextResponse.json(
        { error: 'Fournisseur non trouvé' },
        { status: 404 }
      );
    }

    // Création du produit AVEC ses images (transaction)
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Créer le produit
      const newProduct = await tx.produit.create({
        data: {
          designation: designation.trim(),
          description: description?.trim() || null,
          prix_unitaire: parseFloat(prix_unitaire),
          quantite_stock: parseInt(quantite_stock),
          id_categorie: parseInt(id_categorie),
          id_fournisseur: parseInt(id_fournisseur)
        }
      });

      // 2. Créer les images associées
      if (images.length > 0) {
        await tx.image.createMany({
          data: images.map((url: string) => ({
            url: url,  // Note: le champ s'appelle 'url' dans ton modèle
            id_produit: newProduct.id_produit
          }))
        });
      }

      return newProduct;
    });

    // Récupérer le produit complet avec ses images et relations
    const productWithDetails = await prisma.produit.findUnique({
      where: { id_produit: result.id_produit },
      include: {
        categorie: {
          select: {
            id_categorie: true,
            Nom_categorie: true,
          }
        },
        fournisseur: {
          select: {
            id_fournisseur: true,
            nom_societe: true
          }
        },
        images: {  // ← AJOUT : inclure les images dans la réponse
          select: {
            id: true,
            url: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Produit créé avec succès',
      product: productWithDetails
    }, { status: 201 });

  } catch (error) {
    console.error('Erreur lors de la création du produit:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}