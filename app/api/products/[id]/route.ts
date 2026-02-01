// app/api/products/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole }  from '@/lib/middleware/auth'

interface Params {
  params: {
    id: string;
  };
}

// GET un produit par ID (public)
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    const product = await prisma.pRODUIT.findUnique({
      where: { id_produit: id },
      include: {
        CATEGORIE: {
          select: {
            id_categorie: true,
            Nom_categorie: true
          }
        },
        FOURNISSEUR: {
          select: {
            id_fournisseur: true,
            nom_societe: true,
            contact_nom: true,
            email_fournisseur: true,
            telephone: true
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

    return NextResponse.json({
      product
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du produit:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT mettre à jour un produit (admin seulement)
export async function PUT(request: NextRequest, { params }: Params) {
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

    const id = parseInt(params.id);
    if (isNaN(id)) {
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
      id_fournisseur
    } = body;

    // Vérifier si le produit existe
    const existingProduct = await prisma.pRODUIT.findUnique({
      where: { id_produit: id }
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    // Validation partielle (seulement les champs fournis)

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

      // Vérifier que la catégorie existe

      const categorie = await prisma.cATEGORIE.findUnique({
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

      // Vérifier que le fournisseur existe

      const fournisseur = await prisma.fOURNISSEUR.findUnique({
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

    // Mettre à jour le produit

    const updatedProduct = await prisma.pRODUIT.update({
      where: { id_produit: id },
      data: updateData,
      include: {
        CATEGORIE: {
          select: {
            id_categorie: true,
            Nom_categorie: true
          }
        },
        FOURNISSEUR: {
          select: {
            id_fournisseur: true,
            nom_societe: true
          }
        }
      }
    });

    return NextResponse.json({
      message: 'Produit mis à jour avec succès',
      product: updatedProduct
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

export async function DELETE(request: NextRequest, { params }: Params) {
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

    const id = parseInt(params.id);
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    // Vérifier si le produit existe

    const existingProduct = await prisma.pRODUIT.findUnique({
      where: { id_produit: id }
    });

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Produit non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier si le produit est utilisé dans des commandes

    const inCommands = await prisma.contenir.findFirst({
      where: { id_produit: id }
    });

    if (inCommands) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un produit présent dans des commandes' },
        { status: 400 }
      );
    }

    // Vérifier si le produit est utilisé dans des tickets de réparation

    const inTickets = await prisma.necessiter.findFirst({
      where: { id_produit: id }
    });

    if (inTickets) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un produit utilisé dans des réparations' },
        { status: 400 }
      );
    }

    // Supprimer le produit
    
    await prisma.pRODUIT.delete({
      where: { id_produit: id }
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