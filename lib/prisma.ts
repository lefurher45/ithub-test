// lib/prisma.ts //
// il s'agit ici d'utiliser une seule instance pour prisma le principal module qui gère la relation avec la base de donnée//
import { PrismaClient } from '@prisma/client';

     /*  UNE VARIABLE GLOBAL POUR LES INSTANCES DU DEV*/
/* nous allons ajouter une variable global pour faire une seul instance avec le navigateur comme windw */
const globalForPrisma = globalThis as unknown as {
      prisma: PrismaClient | undefined ;
};

           /* LA FONCTION  QUI VA UTLISER UNE SEUL INSTANCE DE LA BASE DE DONNER POUR EVITER D'ARRIVER A LA LIMIT RAPIDEMENT */
//elle veirfie si la variable exite deja si elle n'existe pas elle creer une nouvelle //
export const prisma = globalForPrisma.prisma ?? new PrismaClient();

// mais elle n'aura pas  besoin en production donc elle l'applique si seulement nous somme en developpement //
if (process.env.NODE_ENV ! =='production') globalForPrisma.prisma = prisma;