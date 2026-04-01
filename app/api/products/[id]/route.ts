// app/api/products/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET un produit par ID (public)
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    const product = await prisma.produit.findUnique({
      where: { id_produit: productId },
      include: {
        categorie: {
          select: {
            id_categorie: true,
            Nom_categorie: true
          }
        },
        fournisseur: {
          select: {
            id_fournisseur: true,
            nom_societe: true,
            contact_nom: true,
            email_fournisseur: true,
            telephone: true
          }
        },
        images: {  // ← AJOUT : inclure les images
          select: {
            id: true,
            url: true
          }
        }
      }
    });

    if (!product) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    return NextResponse.json({ product });

  } catch (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT mettre à jour un produit (admin seulement)
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Vérifier l'authentification
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    // Vérifier le rôle
    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    const { id } = await context.params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      designation,
      description,
      prix_unitaire,
      quantite_stock,
      id_categorie,
      id_fournisseur,
      images  // ← AJOUT : tableau des URLs d'images à remplacer
    } = body;

    // Vérifier si le produit existe
    const existingProduct = await prisma.produit.findUnique({
      where: { id_produit: productId }
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    // Validation partielle
    const updateData: any = {};

    if (designation !== undefined) {
      if (designation.trim().length < 2) {
        return NextResponse.json(
          { error: 'La désignation doit contenir au moins 2 caractères' },
          { status: 400 }
        );
      }
      updateData.designation = designation.trim();
    }

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    if (prix_unitaire !== undefined) {
      const prix = parseFloat(prix_unitaire);
      if (isNaN(prix) || prix <= 0) {
        return NextResponse.json(
          { error: 'Le prix unitaire doit être un nombre positif' },
          { status: 400 }
        );
      }
      updateData.prix_unitaire = prix;
    }

    if (quantite_stock !== undefined) {
      const quantite = parseInt(quantite_stock);
      if (isNaN(quantite) || quantite < 0) {
        return NextResponse.json(
          { error: 'La quantité en stock doit être un nombre positif ou zéro' },
          { status: 400 }
        );
      }
      updateData.quantite_stock = quantite;
    }

    if (id_categorie !== undefined) {
      const categorieId = parseInt(id_categorie);
      if (isNaN(categorieId)) {
        return NextResponse.json(
          { error: 'ID catégorie invalide' },
          { status: 400 }
        );
      }

      const categorie = await prisma.categorie.findUnique({
        where: { id_categorie: categorieId }
      });

      if (!categorie) {
        return NextResponse.json(
          { error: 'Catégorie non trouvée' },
          { status: 404 }
        );
      }

      updateData.id_categorie = categorieId;
    }

    if (id_fournisseur !== undefined) {
      const fournisseurId = parseInt(id_fournisseur);
      if (isNaN(fournisseurId)) {
        return NextResponse.json(
          { error: 'ID fournisseur invalide' },
          { status: 400 }
        );
      }

      const fournisseur = await prisma.fournisseur.findUnique({
        where: { id_fournisseur: fournisseurId }
      });

      if (!fournisseur) {
        return NextResponse.json(
          { error: 'Fournisseur non trouvé' },
          { status: 404 }
        );
      }

      updateData.id_fournisseur = fournisseurId;
    }

    // Mise à jour en transaction si images fournies
    const updatedProduct = await prisma.$transaction(async (tx: any) => {
      // 1. Mettre à jour le produit
      const product = await tx.produit.update({
        where: { id_produit: productId },
        data: updateData
      });

      // 2. Si des images sont fournies, remplacer toutes les images
      if (images !== undefined) {
        // Supprimer les anciennes images
        await tx.image.deleteMany({
          where: { id_produit: productId }
        });

        // Ajouter les nouvelles images
        if (images.length > 0) {
          await tx.image.createMany({
            data: images.map((url: string) => ({
              url: url,
              id_produit: productId
            }))
          });
        }
      }

      return product;
    });

    // Récupérer le produit complet avec ses relations
    const productWithDetails = await prisma.produit.findUnique({
      where: { id_produit: productId },
      include: {
        cATEGORIE: {
          select: {
            id_categorie: true,
            Nom_categorie: true
          }
        },
        fOURNISSEUR: {
          select: {
            id_fournisseur: true,
            nom_societe: true
          }
        },
        iMAGE: {
          select: {
            id: true,
            url: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Produit mis à jour avec succès',
      product: productWithDetails
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du produit:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE un produit (admin seulement)
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    // Vérifier l'authentification
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    // Vérifier le rôle
    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    const { id } = await context.params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    // Vérifier si le produit existe
    const existingProduct = await prisma.produit.findUnique({
      where: { id_produit: productId }
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier si le produit est utilisé dans des commandes
    const inCommands = await prisma.contenir.findFirst({
      where: { id_produit: productId }
    });

    if (inCommands) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un produit présent dans des commandes' },
        { status: 400 }
      );
    }

    // Vérifier si le produit est utilisé dans des tickets de réparation
    const inTickets = await prisma.necessiter.findFirst({
      where: { id_produit: productId }
    });

    if (inTickets) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un produit utilisé dans des réparations' },
        { status: 400 }
      );
    }

    // Supprimer le produit en transaction (supprimer d'abord les images)
    await prisma.$transaction(async (tx: any) => {
      // 1. Supprimer les images associées
      await tx.image.deleteMany({
        where: { id_produit: productId }
      });

      // 2. Supprimer le produit
      await tx.produit.delete({
        where: { id_produit: productId }
      });
    });

    return NextResponse.json({
      message: 'Produit supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression du produit:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}