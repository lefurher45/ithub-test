// app/api/stats/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET - Dashboard principal (admin seulement)
export async function GET(request: NextRequest) {
  try {
    // Authentification et vérification admin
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

    // Récupérer les statistiques de base en parallèle
    const [
      totalClients,
      totalTechniciens,
      totalProduits,
      totalCommandes,
      totalTickets,
      totalSujets,
      commandesEnAttente,
      ticketsEnCours,
      chiffreAffaires,
      pointsFideliteTotal
    ] = await Promise.all([
      // Nombre de clients
      prisma.client.count(),
      
      // Nombre de techniciens
      prisma.technicien.count(),
      
      // Nombre de produits
      prisma.produit.count(),
      
      // Nombre total de commandes
      prisma.commande.count(),
      
      // Nombre total de tickets
      prisma.ticketReparation.count(),
      
      // Nombre de sujets forum
      prisma.sujet.count(),
      
      // Commandes en attente de paiement
      prisma.commande.count({
        where: { statut_paiement: 'EN_ATTENTE' }
      }),
      
      // Tickets en cours
      prisma.ticketReparation.count({
        where: { statut_av: 'EN_COURS' }
      }),
      
      // Chiffre d'affaires total (commandes payées)
      prisma.facture.aggregate({
        where: {
          commande: {
            statut_paiement: 'PAYE'
          }
        },
        _sum: {
          montant_ttc: true
        }
      }),
      
      // Total des points de fidélité
      prisma.client.aggregate({
        _sum: {
          points_fidelite: true
        }
      })
    ]);

    // Récupérer les 5 dernières commandes
    const dernieresCommandes = await prisma.commande.findMany({
      take: 5,
      orderBy: { date_commande: 'desc' },
      include: {
        client: {
          include: {
            utilisateur: {
              select: {
                Nom_user: true,
                Prenom_user: true
              }
            }
          }
        },
        facture: true
      }
    });

    // Récupérer les 5 derniers tickets
    const derniersTickets = await prisma.ticketReparation.findMany({
      take: 5,
      orderBy: { date_depot: 'desc' },
      include: {
        appareil: true,
        technicien: {
          include: {
            utilisateur: {
              select: {
                Nom_user: true,
                Prenom_user: true
              }
            }
          }
        }
      }
    });

    // Récupérer les 5 derniers sujets forum
    const derniersSujets = await prisma.sujet.findMany({
      take: 5,
      orderBy: { date_creation: 'desc' },
      include: {
        messages: {
          take: 1,
          orderBy: { date_publication: 'desc' }
        },
        _count: {
          select: { messages: true }
        }
      }
    });

    return NextResponse.json({
      dashboard: {
        compteurs: {
          clients: totalClients,
          techniciens: totalTechniciens,
          produits: totalProduits,
          commandes: totalCommandes,
          commandesEnAttente: commandesEnAttente,
          tickets: totalTickets,
          ticketsEnCours: ticketsEnCours,
          sujetsForum: totalSujets
        },
        finances: {
          chiffreAffairesTotal: chiffreAffaires._sum.montant_ttc || 0,
          pointsFideliteTotal: pointsFideliteTotal._sum.points_fidelite || 0
        },
        dernieresActivites: {
          commandes: dernieresCommandes.map(cmd => ({
            id: cmd.id_commande,
            date: cmd.date_commande,
            client: `${cmd.client.utilisateur.Prenom_user} ${cmd.client.utilisateur.Nom_user}`,
            statut: cmd.statut_paiement,
            montant: cmd.facture?.montant_ttc || 0
          })),
          tickets: derniersTickets.map(ticket => ({
            id: ticket.id_ticket,
            date: ticket.date_depot,
            appareil: `${ticket.appareil.Marque} ${ticket.appareil.Modele}`,
            statut: ticket.statut_av,
            technicien: ticket.technicien ? 
              `${ticket.technicien.utilisateur.Prenom_user} ${ticket.technicien.utilisateur.Nom_user}` : 
              'Non assigné'
          })),
          sujets: derniersSujets.map(sujet => ({
            id: sujet.id_sujet,
            titre: sujet.titre_sujet,
            date: sujet.date_creation,
            nbReponses: sujet._count.messages
          }))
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