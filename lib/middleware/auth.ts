// ici nous allons implementer le code qui va s'occuper de la requete de conexxion avec requete et reponse 
// on import d'abord les les librairies importante pour gerer les requetes et les reponses  

import {NextRequest, NextResponse} from 'next/server';
import {verifyToken} from '@/lib/jwt';

               /* FONCTION DE REQUETE ENVOYER PAR LE CLIENT */

// cette fonction permettra de veriferir que le message envoyer par l'tuilisateur est une demande de conexion contenant un token valide avec un baer  au debut //

export function authenticate(request: NextRequest){
    const authHeader = request.headers.get('authorization');

    // si cette requete ne contient pas Baarer ' au debut donc elle est invalide //
    if(!authHeader || !authHeader.startsWith('Bearer ')) {
        return {error : 'Token manquant ou invalide',status :401}
    }

    // si ce header contient bien le token alors on va l'extraire et recuperer juste le token de l'utilisateur et l'affecté au payload //

    const token = authHeader.substring(7); //car 'Bearer  ' sont les 7 premières lettres 
    const payload = verifyToken(token);

    if (!payload) { // donc si le token ne correspond pas il refuse la connection immediatement //
        return {error : 'token invalide ou expiré', status : 401}
    }
    return {user:payload};
}

                 /* FONCTION  QUI VERIFIE LE DROIT DE L'UTILISATEUR CONNECTER OU L'ACCES//
/* cette fonction va permettre de verifer le droit et le role puis l'acces de du client en question ainsi que son identité  */

export function requireRole(role : 'ADMIN' | 'TECHNICIEN'| 'CLIENT', user:any){
    if (user.role !==role && user.role !== 'ADMIN'){
        return {error : 'Accès non autorisé',status : 403};
    }
    return null;
}