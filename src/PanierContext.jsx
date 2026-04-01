
import { createContext, useContext, useState } from 'react';

const PanierContext = createContext();

export function PanierProvider({ children }) {
    const [items, setItems] = useState([]);

    // Ajouter un produit (ou incrémenter s'il existe déjà)
    const ajouterAuPanier = (produit) => {
        setItems(prev => {
            const existe = prev.find(i => i.id === produit.id);
            if (existe) {
                return prev.map(i =>
                    i.id === produit.id
                        ? { ...i, quantite: i.quantite + 1 }
                        : i
                );
            }
            return [...prev, { ...produit, quantite: 1 }];
        });
    };

    // Modifier la quantité d'un article (+1 ou -1)
    const modifierQuantite = (id, delta) => {
        setItems(prev =>
            prev.map(i =>
                i.id === id ? { ...i, quantite: Math.max(1, i.quantite + delta) } : i
            )
        );
    };

    // Supprimer un article du panier
    const supprimerDuPanier = (id) => {
        setItems(prev => prev.filter(i => i.id !== id));
    };

    // Nombre total d'articles (pour le badge)
    const totalArticles = items.reduce((s, i) => s + i.quantite, 0);

    return (
        <PanierContext.Provider value={{
            items,
            ajouterAuPanier,
            modifierQuantite,
            supprimerDuPanier,
            totalArticles,
        }}>
            {children}
        </PanierContext.Provider>
    );
}

export function usePanier() {
    return useContext(PanierContext);
}
