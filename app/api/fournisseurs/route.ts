// app/api/fournisseurs/route.ts (crée ce fichier rapidement)

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticate, requireRole } from '@//lib/middleware/auth';

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { nom_societe, contact_nom, email_fournisseur, telephone } = body;

    const fournisseur = await prisma.fournisseur.create({
      data: {
        nom_societe,
        contact_nom,
        email_fournisseur,
        telephone
      }
    });

    return NextResponse.json({
      message: 'Fournisseur créé',
      fournisseur
    }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const fournisseurs = await prisma.fournisseur.findMany();
    return NextResponse.json({ fournisseurs });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Erreur interne' },
      { status: 500 }
    );
  }
}