// lib/jwt.ts  ici nous allons coder  le code qui va permettre a notre bakcend de pouvoir generer les token aux utilisateur pour une durrée de 1h a partir de notre cle secret  jwt_secret et qui va verifer si*/
// si cet token a ete genere par notre serveur //
// on importe la biblioteque jwt inportante pour gerer la generation de token //
import { Param } from '@prisma/client/runtime/client';
import jwt from 'jsonwebtoken';

/* ici nous allons mettre une condition qui pourra nous debuger en cas de jwt_secret non defni dans le .env je rappelle que ce fichier .env doit etre securisé et son contenu également */
if (!process.env.JWT_SECRET){
    throw new Error("JWT_SECRET non defini ! veuillez ajouter la clé secret dans le fichier .env");

}
// nous allons recupéré la valeur de la cle dans le fichier env et l'affecté dans JWT_SECRET//
const JWT_SECRET = process.env.JWT_SECRET

// ici nous allons definir la durée des Tokens par defaut pour s'assurer que une section ne dure pas trop longtemps donc deux temps 
const ACCESS_TOKEN_EXPIRES = '1h'; // access token court important  pour la section des api //
const REFRESH_TOKEN_EXPIRES = '30d'; // oblige notre client a se reconnecter après 30 jours pour empecher que une vole de session ne soit definitif //

// nous allons definir le payload qui va contenir les infomations utilisé pour se connecter par les utilisateurs 

// la fonction qui recupère les données du frontend //
export interface JwtPayload {
    userId : number;
    email : string ;
    role : 'CLIENT'| 'TECHNICIEN' | 'ADMIN';
}

// ici nous allons génére les  l'acces aux tokens //

/** 
*@Param payload - information a inclure dans le token 
*@return token signé avec JWT_SECRET 
*/
 export function generateAccessToken(payload: JwtPayload):string {
   return jwt.sign(payload,JWT_SECRET, {expiresIn: ACCESS_TOKEN_EXPIRES});
}

// ici nous allons genrer le token de refresh apres 30 jours //
/**
 *@param payload -information a inclure comme dans la génération du token
 *@returns token signé avec notre clé  
 */

export function generateRefreshToken(payload:JwtPayload):string{
    return jwt.sign(payload, JWT_SECRET, {expiresIn:REFRESH_TOKEN_EXPIRES});
}

//  nous allons implementer la fonction qui va verifié le token lors de la connexion //

/**
 * @param token -token reuc du client 
 * @returns JwtPayload si valide , null sinon 
 */
export function verifyToken(token:string): JwtPayload | null {
    try{
        // jwt.verify renvoie le payload si le token est valide 
        return jwt.verify(token , JWT_SECRET) as JwtPayload;
    }catch(error:any){
        // il envoie un log très utlie pour debugger //
        console.error('token invalide ou expiré:', error.message);
        return null ;
    }
}