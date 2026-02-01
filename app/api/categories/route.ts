// il s'agit de creer la route qui va permettre de creer la route pour reucperer les categories mais aussi les creez //

import { NextRequest,NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/browser";
import { authenticate, requireRole } from '@/lib/middleware/auth';
import { prisma } from "@/lib/prisma";

                                /* FONCTION DE RECUPERATION ET DE CHARGEMENT DES CATEGORIES */
// cette fonction va permettre de recuperes les categories qui sont public //

export async function GET(request:NextRequest){
    try{
        const categories = await prisma.cATEGORIE.findMany({
            orderBy: {
            Nom_categorie : 'asc'
            }
        });
                return NextResponse.json(categories, { status: 200 });

    }catch (error)  {
        console.error('Erreur lors de la récupération des catégories:',error);
        return NextResponse.json(
            {error :'Erreur interne du serveur '},
            {status:500}
        );
    }
}


                       /* FONCTION  AUTORISANT LA CREATION DES CATEGORIES */
/* cette fonction permet de verifier le role de l'utilisateur avant de l'autoriser la creation de la categorie */

export async function POST(request : NextRequest) {
    try{
        // nous verifions l'authentification 
        const authResult = authenticate(request);
        if('error' in authResult){
            return NextResponse.json(
                {error : authResult.error},
                {status:authResult.status}
            );
        }

        // on verifie le role normalement seul l'admin peut creer */

        const roleError = requireRole('ADMIN',authResult.user);
        if(roleError){
            return NextResponse.json(
                {error : roleError.error},
                {status:roleError.status}
            );
        }

        // si c'est correct on recupère les données //

        const body = await request.json();
        const {Nom_categorie} = body;
        /// validation ///
        if (!Nom_categorie || Nom_categorie.trim().length < 2 ){
            return NextResponse.json(
                {error : 'Le nom de la catégorie doit contenir au moins 2 caractères'},
                {status : 400}
            );
        }

        // important de verifier l'existance effective de la catégorie //

        const existingCategory = await prisma.cATEGORIE.findFirst({
            where : {
                Nom_categorie : {
                    equals : Nom_categorie.trim(),
                }
            }
        });

        if (existingCategory) {
            return NextResponse.json(
                { error : 'Cette catégorie existe déjà'},
                { status : 409}
            );
        }


        // on creer la catégorie 

        const category = await prisma.cATEGORIE.create({
            data : {
                Nom_categorie : Nom_categorie.trim()
            }
        });

        return NextResponse.json({
            message : 'Catégrie créée avec succès',
            category 
        }, {status : 201});

    }catch (error){
        console.error('Erreur lors de la création de la catégorie:', error);
        return NextResponse.json(
            {error : "Erreur interne du serveur"},
            {status:500}
        );
    
        
        
    }
}