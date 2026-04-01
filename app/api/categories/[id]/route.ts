/*nous allons implementer le code qui va genrer la gestion d'une categorie */

import {NextRequest, NextResponse} from 'next/server';
import { prisma} from '@/lib/prisma';
import { authenticate  , requireRole} from '@/lib/middleware/auth';

// l'interface qui affiche les categorie fonctionne sur l'id donc en fonction de l'id //


                    /* FONCTION QUI PERMET LA CRECUPERATION DE LA CATEGORIE PAR L'ID */

export async function GET(request : NextRequest , {params }: { params: Promise<{ id: string }> }){
      try{
        // CORRECTION ICI: params est une Promise, on doit utiliser await

        const { id } = await params; // ← AJOUTEZ "await" ici
        const categoryId = parseInt(id);

        // on verifie si l'id saisie n'est pas nul //

        if(isNaN(categoryId)){
            return NextResponse.json(
                {error : 'ID invalide'},
                { status : 400}
            );
        }
        const category = await prisma.categorie.findUnique({
            where : { id_categorie : categoryId },
            include:{
                PRODUIT:{
                  select:{
                        id_produit: true ,
                        designation : true , 
                        prix_unitaire : true 
                    }
                }
            }
        });

        if(!category) {
            return NextResponse.json(
                { error : 'Categorie non trouvée'},
                { status : 404}
            );
        }

        return NextResponse.json(category, { status: 200 });

      } catch(error){
      console.error('Erreur lors de la récupération de la catégorie :', error);
      return NextResponse.json(
        { error : 'Erreur interne du serveur '},
        { status : 500}
      );
}
}





                           /* FONCTION QUI VA PERMETTRE DE MODIFIER ET METTRE A JOUR LA CATEGORIE */

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // CORRECTION: Await sur params
    const { id } = await params;
    const categoryId = parseInt(id);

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

    if (isNaN(categoryId)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { Nom_categorie } = body;

    // Validation
    if (!Nom_categorie || Nom_categorie.trim().length < 2) {
      return NextResponse.json(
        { error: 'Le nom de la catégorie doit contenir au moins 2 caractères' },
        { status: 400 }
      );
    }

    // Vérifier si la catégorie existe
    const existingCategory = await prisma.categorie.findUnique({
      where: { id_categorie: categoryId }
    });

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier si un autre nom existe déjà
    const duplicateCategory = await prisma.categorie.findFirst({
      where: {
        id_categorie: { not: categoryId },
        Nom_categorie: {
          equals: Nom_categorie.trim(),
        }
      }
    });

    if (duplicateCategory) {
      return NextResponse.json(
        { error: 'Ce nom de catégorie est déjà utilisé' },
        { status: 409 }
      );
    }

    // Mettre à jour la catégorie
    const updatedCategory = await prisma.categorie.update({
      where: { id_categorie: categoryId },
      data: {
        Nom_categorie: Nom_categorie.trim()
      }
    });

    return NextResponse.json({
      message: 'Catégorie mise à jour avec succès',
      category: updatedCategory
    }, { status: 200 });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de la catégorie:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE une catégorie (admin seulement)

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // CORRECTION: Await sur params
    const { id } = await params;
    const categoryId = parseInt(id);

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

    if (isNaN(categoryId)) {
      return NextResponse.json(
        { error: 'ID invalide' },
        { status: 400 }
      );
    }

    // Vérifier si la catégorie existe

    const existingCategory = await prisma.categorie.findUnique({
      where: { id_categorie: categoryId },
      include: {
        PRODUIT: {
          take: 1 // On vérifie juste s'il y a des produits
        }
      }
    });

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Catégorie non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier si la catégorie a des produits

    if (existingCategory.PRODUIT.length > 0) {
      return NextResponse.json(
        { error: 'Impossible de supprimer une catégorie contenant des produits' },
        { status: 400 }
      );
    }

    // Supprimer la catégorie
    
    await prisma.categorie.delete({
      where: { id_categorie: categoryId }
    });

    return NextResponse.json({
      message: 'Catégorie supprimée avec succès'
    }, { status: 200 });

  } catch (error) {
    console.error('Erreur lors de la suppression de la catégorie:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}