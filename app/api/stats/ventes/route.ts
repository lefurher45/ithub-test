// app/api/stats/ventes/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@/lib/middleware/auth';

// GET - Statistiques des ventes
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
    const periode = searchParams.get('periode') || 'mois'; // mois, annee, semaine
    const dateDebut = searchParams.get('dateDebut');
    const dateFin = searchParams.get('dateFin');

    let whereCondition: any = {};
    let groupBy: any = {};

    if (dateDebut && dateFin) {
      whereCondition.date_fact = {
        gte: new Date(dateDebut),
        lte: new Date(dateFin)
      };
    }

    // Ventes par période
    let queryVentes = `
      SELECT 
        DATE(date_fact) as date,
        COUNT(DISTINCT id_commande) as nb_commandes,
        SUM(montant_ttc) as total_ventes
      FROM FACTURE
      WHERE 1=1
    `;
    const params: any[] = [];
    if (dateDebut) {
      queryVentes += ` AND date_fact >= ?`;
      params.push(new Date(dateDebut));
    }
    if (dateFin) {
      queryVentes += ` AND date_fact <= ?`;
      params.push(new Date(dateFin));
    }
    queryVentes += `
      GROUP BY DATE(date_fact)
      ORDER BY date DESC
      LIMIT 30
    `;
    const ventesParPeriode = await prisma.$queryRawUnsafe(queryVentes, ...params);

    // Ventes par mois
    let queryMois = `
      SELECT 
        YEAR(date_fact) as annee,
        MONTH(date_fact) as mois,
        COUNT(DISTINCT id_commande) as nb_commandes,
        SUM(montant_ttc) as total_ventes
      FROM FACTURE
      WHERE 1=1
    `;
    const paramsMois: any[] = [];
    if (dateDebut) {
      queryMois += ` AND date_fact >= ?`;
      paramsMois.push(new Date(dateDebut));
    }
    if (dateFin) {
      queryMois += ` AND date_fact <= ?`;
      paramsMois.push(new Date(dateFin));
    }
    queryMois += `
      GROUP BY YEAR(date_fact), MONTH(date_fact)
      ORDER BY annee DESC, mois DESC
      LIMIT 12
    `;
    const ventesParMois = await prisma.$queryRawUnsafe(queryMois, ...paramsMois);

    // Méthodes de paiement les plus utilisées
    const methodesPaiement = await prisma.facture.groupBy({
      by: ['methode_paiement'],
      where: whereCondition,
      _count: {
        id_facture: true
      },
      _sum: {
        montant_ttc: true
      }
    });

    // Ventes par catégorie
    let queryCategorie = `
      SELECT 
        c.Nom_categorie,
        COUNT(DISTINCT cmd.id_commande) as nb_commandes,
        SUM(cmd.quantite) as quantite_vendue,
        SUM(cmd.quantite * p.prix_unitaire) as total_ventes
      FROM contenir cmd
      JOIN PRODUIT p ON cmd.id_produit = p.id_produit
      JOIN CATEGORIE c ON p.id_categorie = c.id_categorie
      JOIN COMMANDE co ON cmd.id_commande = co.id_commande
      JOIN FACTURE f ON co.id_commande = f.id_commande
      WHERE co.statut_paiement = 'PAYE'
    `;
    const paramsCategorie: any[] = [];
    if (dateDebut) {
      queryCategorie += ` AND f.date_fact >= ?`;
      paramsCategorie.push(new Date(dateDebut));
    }
    if (dateFin) {
      queryCategorie += ` AND f.date_fact <= ?`;
      paramsCategorie.push(new Date(dateFin));
    }
    queryCategorie += `
      GROUP BY c.id_categorie, c.Nom_categorie
      ORDER BY total_ventes DESC
    `;
    const ventesParCategorie = await prisma.$queryRawUnsafe(queryCategorie, ...paramsCategorie);

    const serialize = (data: any) => JSON.parse(JSON.stringify(data, (_, value) =>
  typeof value === 'bigint' ? Number(value) : value
))

return NextResponse.json({
  ventes: {
    parJour: serialize(ventesParPeriode),
    parMois: serialize(ventesParMois),
    parCategorie: serialize(ventesParCategorie),
    methodesPaiement: methodesPaiement.map(m => ({
      methode: m.methode_paiement || 'Non spécifié',
      nbCommandes: Number(m._count.id_facture),
      totalVentes: Number(m._sum.montant_ttc) || 0
    }))
  }
})
} catch (error) {
    console.error('Erreur stats ventes:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}
