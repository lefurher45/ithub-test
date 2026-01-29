// on va importer la librairie qui va permettre de hasher dans les deux sens le mot de passe de notre utilisateur 
import bycrypt from 'bcryptjs'


             /* PREMIERE FONCTION ASYNC*/

// la première fonction asynchrone qui va hasher le mot de passe a partir de 10 caratères au hazard //

export async function hashPassword(password: string):Promise<string>{
       const salt = await bycrypt.genSalt(10);
       return await bycrypt.hash(password,salt);
}

             /* DEUXIEmE FONCTION ASYN INVERSE*/
// la deuxieme fonction asynchrone qui va verifier le mot de passe correspondant dans la base de donnée //
export async function verifyPassword(password : string , hashedPassword : string ):Promise<boolean> {
    return await bycrypt.compare(password,hashedPassword);
}
