/* nous allons implementer le code qui s'occupe de la connexion de notre utilisateur déja enregistrer */
/* les importations importantes */

import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/browser";
import { verifyPassword } from "@/lib/auth";
import { generateAccessToken } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import { error } from "console";

                       /* FONCTION DE RECUPERATION DES INFO ENVOYER PAR LE FRONTEND */
// nous allons recuperer l'emailet le mot de passe entrer par notre utilisateur qui veut se connecter  donc nous allons etudier cela //
export async function POST(request:NextRequest) {
    try{
        const body = await request.json();
        const {email , password } = body;

        /* on verifie que l'utilisateur a bien entrer les informations */

        if (!email || !password){
            return NextResponse.json(
                {error : 'Email et mot de passe sont obligatoires '},
                {status:400}
            );
        }

        // il va chercher l'utilisateur dans la base de donnée //

        const user = await prisma.uTILISATEURS.findUnique({
            where:{Email_user:email}
        });
        if (!user){
            return NextResponse.json(
                {error:'Email ou mot de passe incorrect'},
                {status:401}
            );
        }

        // on verifie le mot de passe

        const isValidPassword = await verifyPassword(password, user.user_password);
        
        if (!isValidPassword){
            return NextResponse.json(
                {error : 'Email ou mot de passe incorrect'},
                {status:401}
            );
        }
        /* nous allons génére le token qui va permettre et autorisé la connexion*/

      const token = generateAccessToken({
        userId: user.id_user,
        email: user.Email_user,
        role: user.role_type as any 
    });

    /* on va retourner la reponse au navigateur */
    
    const {user_password, ...userWithoutPassword} = user ;
    return NextResponse.json({
        message:'connexion réussie',
        user:userWithoutPassword,
        token
    });

    }catch(error){
        console.error('Erreur lors de la connexion',error);
        return NextResponse.json(
            {error : 'Erreur interne du serveur'},
            {status:500}
        );
    }
}