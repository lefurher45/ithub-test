/* nous allons implementer la route qui va recuperer les info de l'utilisateur a partir du token */
// on fait les imports //

import { NextRequest, NextResponse } from "next/server";
import { Prisma} from "@/app/generated/prisma/browser";
import { authenticate } from "@/lib/middleware/auth";
import { prisma } from "@/lib/prisma";

                       /* ON IMPLEMENTE LA FONCTION PRINCIPAL  QUI VA  RECEVOIR LA REQUETE */
// cette fonction permet de recupere la requete envoyé par le client */

export async function GET(request : NextRequest){
    try {
        // on verifie l'authentifiaction de l'utilisateur 

        const authResut = authenticate(request);

        if ('error'  in authResut) {
            return NextResponse.json(
                {error : authResut.error},
                {status:authResut.status}
            );
        }
        const {user} = authResut;
        // on recupère les informations de l'utlisateur //

        const userData = await prisma.uTILISATEURS.findUnique({
            where:{id_user:user.userId},
            select: {
                id_user:true,
                Nom_user:true,
                Prenom_user:true,
                Email_user:true,
                role_type:true,

                // on va unclure les données du role aussi //

              CLIENT:user.role === 'CLIENT',
                TECHNICIEN: user.role === 'TECHNICIEN' || user.role === 'ADMIN'
            }
        });

        /* si il y'a rien dans la base pour ce utilisateur on doit informer */
        
        if(!userData) {
            return NextResponse.json(
                {error : "L'utilisateur non trouvé"},
                {status : 404}
            );
        }
        return NextResponse.json({
            user:userData
        });
    }catch (error) {
        console.error("L'Erreur lors de la récupération du profil :", error);
        return NextResponse.json(
            {error : "L'erreur interne du serveur"},
            {status : 500}
        );
    }
} 