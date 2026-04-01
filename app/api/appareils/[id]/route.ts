// app/api/appareils/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET un appareil spécifique
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const appareilId = parseInt(id);

    if (isNaN(appareilId)) {
      return NextResponse.json(
        { error: 'ID appareil invalide' },
        { status: 400 }
      );
    }

    // Authentifier l'utilisateur
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    // Récupérer l'appareil
    const appareil = await prisma.appareil.findUnique({
      where: { id_appareil: appareilId },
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
        tickets: {
          include: {
            technicien: {
              include: {
                utilisateur: {
                  select: {
                    Nom_user: true,
                    Prenom_user: true
                  }
                }
              }
            },
            besoins: {
              include: {
                produit: {
                  select: {
                    id_produit: true,
                    designation: true,
                    prix_unitaire: true
                  }
                }
              }
            }
          },
          orderBy: {
            date_depot: 'desc'
          }
        }
      }
    });

    if (!appareil) {
      return NextResponse.json(
        { error: 'Appareil non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier les permissions
    let hasAccess = false;

    if (user.role === 'ADMIN') {
      hasAccess = true;
    } else if (user.role === 'TECHNICIEN') {
      hasAccess = true; // Les techniciens peuvent voir tous les appareils pour les réparations
    } else if (user.role === 'CLIENT') {
      hasAccess = appareil.id_user === user.userId;
    }

    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Accès non autorisé' },
        { status: 403 }
      );
    }

    return NextResponse.json({ appareil });

  } catch (error) {
    console.error('Erreur lors de la récupération de l\'appareil:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT mettre à jour un appareil (client propriétaire ou admin)
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const appareilId = parseInt(id);

    if (isNaN(appareilId)) {
      return NextResponse.json(
        { error: 'ID appareil invalide' },
        { status: 400 }
      );
    }

    // Authentifier l'utilisateur
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    const { user } = authResult;

    // Vérifier si l'appareil existe
    const existingAppareil = await prisma.appareil.findUnique({
      where: { id_appareil: appareilId }
    });

    if (!existingAppareil) {
      return NextResponse.json(
        { error: 'Appareil non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier les permissions
    let canUpdate = false;

    if (user.role === 'ADMIN') {
      canUpdate = true;
    } else if (user.role === 'CLIENT') {
      canUpdate = existingAppareil.id_user === user.userId;
    }

    if (!canUpdate) {
      return NextResponse.json(
        { error: 'Vous n\'êtes pas autorisé à modifier cet appareil' },
        { status: 403 }
      );
    }

    // Récupérer les données
    const body = await request.json();
    const { Marque, Modele, numero_serie } = body;

    // Validation
    const updateData: any = {};

    if (Marque !== undefined) {
      if (Marque.trim().length < 2) {
        return NextResponse.json(
          { error: 'La marque doit contenir au moins 2 caractères' },
          { status: 400 }
        );
      }
      updateData.Marque = Marque.trim();
    }

    if (Modele !== undefined) {
      if (Modele.trim().length < 1) {
        return NextResponse.json(
          { error: 'Le modèle est obligatoire' },
          { status: 400 }
        );
      }
      updateData.Modele = Modele.trim();
    }

    if (numero_serie !== undefined) {
      if (numero_serie.trim().length > 0) {
        // Vérifier si le numéro de série existe déjà pour un autre appareil
        const existingSerial = await prisma.appareil.findFirst({
          where: {
            numero_serie: numero_serie.trim(),
            id_appareil: { not: appareilId }
          }
        });

        if (existingSerial) {
          return NextResponse.json(
            { error: 'Ce numéro de série est déjà utilisé' },
            { status: 409 }
          );
        }
        updateData.numero_serie = numero_serie.trim();
      } else {
        updateData.numero_serie = null;
      }
    }

    // Mettre à jour l'appareil
    const updatedAppareil = await prisma.appareil.update({
      where: { id_appareil: appareilId },
      data: updateData,
      include: {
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
      message: 'Appareil mis à jour avec succès',
      appareil: updatedAppareil
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour de l\'appareil:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE supprimer un appareil (admin seulement)
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const appareilId = parseInt(id);

    if (isNaN(appareilId)) {
      return NextResponse.json(
        { error: 'ID appareil invalide' },
        { status: 400 }
      );
    }

    // Authentifier l'utilisateur
    const authResult = authenticate(request);
    if ('error' in authResult) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    // Vérifier le rôle (admin seulement)
    const roleError = requireRole('ADMIN', authResult.user);
    if (roleError) {
      return NextResponse.json(
        { error: roleError.error },
        { status: roleError.status }
      );
    }

    // Vérifier si l'appareil existe
    const existingAppareil = await prisma.appareil.findUnique({
      where: { id_appareil: appareilId },
      include: {
        tickets: {
          take: 1
        }
      }
    });

    if (!existingAppareil) {
      return NextResponse.json(
        { error: 'Appareil non trouvé' },
        { status: 404 }
      );
    }

    // Vérifier si l'appareil a des tickets
    if (existingAppareil.tickets.length > 0) {
      return NextResponse.json(
        { error: 'Impossible de supprimer un appareil qui a des tickets de réparation' },
        { status: 400 }
      );
    }

    // Supprimer l'appareil
    await prisma.appareil.delete({
      where: { id_appareil: appareilId }
    });

    return NextResponse.json({
      message: 'Appareil supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression de l\'appareil:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}