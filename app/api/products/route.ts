/* nous allons implementer les principal focntion de GET ET POST  de nos products */

import  {NextRequest, NextResponse} from 'next/server'
import  {prisma} from '@/lib/prisma'
import { authenticate, requireRole } from '@/lib/middleware/auth'
import { url } from 'node:inspector'
import { parseSetCookie } from 'next/dist/compiled/@edge-runtime/cookies';
import { turborepoTraceAccess } from 'next/dist/build/turborepo-access-trace';

             /* FONCTION GET DES PRODUCTS*/
// la premiere fonction a pour role de recuperer les produits par les differents filtres //

export async function GET(request:NextRequest) {
    try{
        const  {searchParams} = new URL(request.url);
        const categoryId = searchParams.get('categorie');
        const search = searchParams.get('search');
        const minPrice = searchParams.get('minPrice');
        const maxPrice = searchParams.get('maxPrice');
        const page = parseInt(searchParams.get('page')|| '1');
        const limit = parseInt(searchParams.get('limit')|| '10');
        const skip = (page -1)* limit ;

        // nous allons construire les filtres 
        const where : any = {}

        // si l'id de la category n'est pas nul on recupere son id //
        if(categoryId && !isNaN(parseInt(categoryId))){
            where.id_categorie=parseInt(categoryId)
        }
        
      if (search) {
        where.OR = [
            {designation : { contains:search}},
            {description : { contains:search}}
        ];
      }
      // nous allons ajouter une condition pour la selection par prix //
      if(minPrice||maxPrice){
        where.prix_unitaire={};
        if (minPrice) where.prix_unitaire.gte = parseFloat(minPrice);
        if(maxPrice) where.prix_unitaire.lte = parseFloat(maxPrice);
      }
      // beaucoup plus simple a comprendre il s'agit de la partie qui va envoyer les produits en total y compris 
      // leur nombre et les partegera sous forme de liste par page donc deux informations //

      const  [products,total] = await Promise.all([
        prisma.pRODUIT.findMany({
            where,
            include: {
                CATEGORIE:{
                  select:{
                    id_categorie : true ,
                    Nom_categorie : true,
                  }
            },
            FOURNISSEUR:{
                select:{
                    id_fournisseur:true,
                    nom_societe : true,
                }
            }
            },
            orderBy: {
                designation: 'asc'
            },
            skip,
            take: limit
            }),
            prisma.pRODUIT.count({where})
      ]);

      return NextResponse.json({
        products,
        pagination : {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext:page* limit < total ,
            hasPrev: page > 1
        }
      });

    
    } catch (error) {
        console.error ('Erreur los de la récupération des  produits:', error);
        return NextResponse.json(
            {error : 'Erreur interne du serveur'},
            {status: 500}
        );
    }

}




                         /* DEUXIEME FONCTION D'AJOUT DES PRODUITS PAR L'ADMIN UNIQUEMENT ' */
// nous allons ajouter directement dans ce fichier la deuxieme fonction pour ajouter des produits //
export async function POST (request : NextRequest) {
    try{
        // on verife d'abord que la personne est connecté et a une session //

        const authResult = authenticate(request);
        if('error' in authResult) {
            return NextResponse.json(
                {error:authResult.error},
                {status:authResult.status}
            );
        }

        // nous allons agalement 'assureer que il s'agit de l'admin //

        const roleError = requireRole('ADMIN' , authResult.user);
        if(roleError){
            return NextResponse.json(
                {error : roleError.error},
                {status:403}

            );
        }

        // on recupere les données envoyer par l'admin a l'aide d'un body //
        const body = await request.json();
        const{
            designation,
            description,
            prix_unitaire,
            quantite_stock = 0,
            id_categorie ,
            id_fournisseur
        } = body ;

        // on valide les informations decortiqué //
        const errors : string[] = [];

        if (!designation || designation.trim().length < 2) {
            errors.push ('La désignation doit contenir au moins  2 caractères');
        }

        if(!prix_unitaire || isNaN(parseFloat(prix_unitaire)) || parseFloat(prix_unitaire) <= 0){
            errors.push('le prix unitaire doit etre un nombre positif');
        }

          if (quantite_stock < 0) {
      errors.push('La quantité en stock ne peut pas être négative');
    }
        if(!id_categorie || isNaN(parseInt(id_categorie))){
            errors.push('ID catégorie invalide ');
        }
        if(!id_fournisseur || isNaN(parseInt(id_fournisseur))){
            errors.push('ID  fournisseur invalide');
        }

        if (errors.length > 0){
            return NextResponse.json(
                {error : 'Erreur de validation', details : errors},
                {status:400}
            );
        }

    // on va verifer si la categorie existe  a la quelle il veut ajouter le produit en question */
    
    const categorie = await prisma.cATEGORIE.findUnique({
        where: {id_categorie:parseInt(id_categorie)}
    });
    if (!categorie) {
        return NextResponse.json(
            {error : 'Categorie non trouvée'},
            {status : 404}
        );
    }

    // on verifie le fournisseur egalement //
    const fournisseur = await prisma.fOURNISSEUR.findUnique({
        where: {id_fournisseur : parseInt(id_fournisseur)}
    });

    if(!fournisseur){
        return NextResponse.json(
            { error : 'Fournisseur on trouvé'},
            {status : 404}
        );
    }
 // la creation de l'object produit 
      const product = await prisma.pRODUIT.create({
        data:{
            designation:designation.trim(),
            description: description.trim(),
            prix_unitaire:parseFloat(prix_unitaire),
            id_categorie:parseInt(id_categorie),
            id_fournisseur:parseInt(id_fournisseur)
        },
        include:{
            CATEGORIE:{
                select:{
                id_categorie: true,
                Nom_categorie:true,
            }
        },
        FOURNISSEUR:{
            select:{
                id_fournisseur:true,
                nom_societe:true
            }
        }
    }
      });

      return NextResponse.json({
        message : 'Produit créé avec succès',
        product
      },{status:201 });
        
    }catch (error){
       console.error('Erreur lors de la création du produit :', error);
       return NextResponse.json(
        {error : 'Erreur interne  du serveur '},
        {status : 500}
       );
    }

}