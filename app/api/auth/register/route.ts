 // il s'agit de la route de creation de compte avec l'authentification et le retour du token genéré //
                 /* IMPORT DES FONCTIONS ET LIBRAIRIES IMPORTANTE */

import {NextRequest, NextResponse} from 'next/server'
import {prisma} from '@/lib/prisma'
import { hashPassword } from '@/lib/auth'
import {generateAccessToken} from '@/lib/jwt'


                  /* FONCTION ASYN QUI VA RECUPERER LA REQUET ET EXTRAIRE LES DONNÉES */

/* cette fonction permettra de recuperer les les infomrations de la page soumis par le client lors de la creation
 et mettra par defaut client il veirfie egalement si l'utilisateur a remplie les informations necessaire*/

export async function POST(request:NextRequest){
    try{
        const body = await request.json();
        const {nom , prenom , email , password , role = 'CLIENT'} = body ;

        // on verifie si les champs sont remplies //

        if (!nom || !prenom || !email || !password){
            return NextResponse.json(
             {error : 'Tous les champs sont obligatoires'},
             {status : 400}
            );
        }
        // on verifie si l'utilisateur existe deja onc on demande à la base de donnée //

         const existingUser = await prisma.uTILISATEURS.findUnique({
        where:{Email_user:email}
          });

          /* si la requete est confirmé alors on admet que que ce email exist deja */

          if(existingUser){
            return NextResponse.json(
            {error : 'Cet email est déja utilisé'},
            {status : 409}
          );
          }
                             /*UTILISATION DE NOTRE FONCTION POUR HASHER LE MOT DE PASSE FOURNI PAR NOTRE UTILISATEUR */

            const hashedPassword = await hashPassword(password);

            // nous creons l'utilisateur avec la transaction 

            const user = await prisma.$transaction(async (tx: any) => {
                            /* creation de notre utilisateur principal */
                            
                            const newUser = await tx.uTILISATEURS.create({
                                data: {
                                    Nom_user: nom,
                                    Prenom_user: prenom,
                                    Email_user: email,
                                    user_password: hashedPassword,
                                    role_type: role as any,
                                }
                            });
                            /* on precise si il s'agit du client */
                            if(role === 'CLIENT'){
                                await tx.cLIENT.create({
                                    data: {
                                        id_user: newUser.id_user
                                    }
                                });
                            }

                            /* pour le technicien */
                            if(role === 'TECHNICIEN'){
                                await tx.tECHNICIEN.create({
                                    data: {
                                        id_user: newUser.id_user
                                    }
                                });
                            }
                            return newUser;
                        });
            /* nous allons généré le token important */
            const token = generateAccessToken({
                userId:user.id_user,
                email:user.Email_user,
                role:user.role_type as any
            });

            /* on doit enlever le mot de passe nous ne voulons pas exposer le mot de passe dont */

            const  {user_password, ... userWhitoutpPassword} = user;

            /* on informe notre utilisateur que le compte a bien été créer */
            return NextResponse.json({
                message:'Utilisateur crée avec succès',
                user:userWhitoutpPassword,
                token
            },{status:201});
    
    }catch (error){
        console.error('Erreur lors de l\'inscription:',error);
        return NextResponse.json(
            {error:'Erreur interne du serveur'},
            {status:500}
        );
    }
      
}