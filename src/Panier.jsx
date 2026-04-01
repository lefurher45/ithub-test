import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePanier } from './PanierContext';

const LIVRAISON_GRATUITE = 500000;
const FRAIS_LIVRAISON    = 1000;
const CODES_PROMO        = { ITHUB10: 0.10, PROMO15: 0.15, VIP20: 0.20 };

const MOYENS_PAIEMENT = [
    { label: "Flooz",      desc: "Moov Africa Togo", icone: "📱" },
    { label: "T-Money",    desc: "Togocom",           icone: "📲" },
    { label: "Wave",       desc: "Wave Mobile",       icone: "🌊" },
    { label: "Sama Money", desc: "Sama",              icone: "💳" },
    { label: "Virement",   desc: "UTB / BIA / BTCI",  icone: "🏦" },
    { label: "Visa / MC",  desc: "Carte bancaire",    icone: "💰" },
];

const fmt = (n) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n) + " FCFA";

function Panier() {
    const { items, modifierQuantite, supprimerDuPanier } = usePanier();
    const [coupon, setCoupon]             = useState("");
    const [codeApplique, setCodeApplique] = useState(null);
    const [msgCoupon, setMsgCoupon]       = useState({ texte: "", type: "" });
    const [suppression, setSuppression]   = useState(null);

    const sousTotal     = items.reduce((s, i) => s + i.prix * i.quantite, 0);
    const reste         = Math.max(0, LIVRAISON_GRATUITE - sousTotal);
    const progression   = Math.min(100, (sousTotal / LIVRAISON_GRATUITE) * 100);
    const livraison     = sousTotal >= LIVRAISON_GRATUITE ? 0 : FRAIS_LIVRAISON;
    const remise        = codeApplique ? sousTotal * CODES_PROMO[codeApplique] : 0;
    const total         = sousTotal - remise + livraison;
    const totalArticles = items.reduce((s, i) => s + i.quantite, 0);

    const handleSupprimer = (id) => {
        setSuppression(id);
        setTimeout(() => { supprimerDuPanier(id); setSuppression(null); }, 400);
    };

    const validerCoupon = () => {
        const code = coupon.trim().toUpperCase();
        if (CODES_PROMO[code]) {
            setCodeApplique(code);
            setMsgCoupon({ texte: `✓ -${Math.round(CODES_PROMO[code] * 100)}% appliqué !`, type: "success" });
        } else {
            setCodeApplique(null);
            setMsgCoupon({ texte: "Code invalide. Essayez ITHUB10", type: "error" });
        }
    };

    return (
        <div className="panier-page">

            {/* Fil d'ariane */}
            <div className="panier-breadcrumb">
                <Link to="/">Accueil</Link>
                <span className="breadcrumb-sep">›</span>
                <span>Mon Panier</span>
                {totalArticles > 0 && <span className="panier-compteur">{totalArticles}</span>}
            </div>

            {/* ── PANIER VIDE ── */}
            {items.length === 0 ? (
                <div className="panier-vide">
                    <span className="panier-vide-icone">🛒</span>
                    <h3>Votre panier est vide</h3>
                    <p>Parcourez nos produits et ajoutez vos coups de cœur !</p>
                    <Link to="/" className="btn-continuer">← Continuer mes achats</Link>
                </div>
            ) : (
                <div className="panier-layout">

                    {/* ── Articles ── */}
                    <div className="panier-articles">
                        <h3 className="panier-titre">Mon Panier</h3>
                        <p className="panier-sous-titre">
                            {totalArticles} article{totalArticles > 1 ? "s" : ""} dans votre panier
                        </p>
                        <div className="panier-separateur"></div>

                        {items.map(item => (
                            <div
                                key={item.id}
                                className={`panier-item${suppression === item.id ? " item-supprime" : ""}`}
                            >
                                <div className="item-image" style={{ backgroundColor: item.bg || "#f0f4f8" }}>
                                    <span>{item.emoji || "📦"}</span>
                                </div>
                                <div className="item-infos">
                                    <h4 className="item-nom">{item.nom}</h4>
                                    {item.variantes && (
                                        <div className="item-variantes">
                                            {Object.entries(item.variantes).map(([k, v]) => (
                                                <span className="variante-tag" key={k}>{k} : {v}</span>
                                            ))}
                                        </div>
                                    )}
                                    <span className="item-prix-unitaire">{fmt(item.prix)} / unité</span>
                                </div>
                                <div className="item-actions">
                                    <span className="item-sous-total">{fmt(item.prix * item.quantite)}</span>
                                    <div className="qty-controles">
                                        <button className="qty-btn" onClick={() => modifierQuantite(item.id, -1)}>−</button>
                                        <span className="qty-valeur">{item.quantite}</span>
                                        <button className="qty-btn" onClick={() => modifierQuantite(item.id, 1)}>+</button>
                                    </div>
                                    <button className="btn-supprimer" onClick={() => handleSupprimer(item.id)} title="Supprimer">
                                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="3 6 5 6 21 6"/>
                                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                                            <path d="M10 11v6M14 11v6"/>
                                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}

                        <Link to="/" className="btn-continuer btn-continuer-bas">← Continuer mes achats</Link>
                    </div>

                    {/* ── Résumé ── */}
                    <aside className="panier-sidebar">
                        <div className="resume-card">
                            <div className="resume-header">Résumé de la commande</div>
                            <div className="resume-body">

                                <div className="livraison-bloc">
                                    <p className="livraison-label">
                                        {reste === 0
                                            ? <>🎉 <strong>Livraison gratuite</strong> débloquée !</>
                                            : <>Plus que <strong>{fmt(reste)}</strong> pour la livraison gratuite</>
                                        }
                                    </p>
                                    <div className="barre-piste">
                                        <div className="barre-remplissage" style={{ width: `${progression}%` }} />
                                    </div>
                                </div>

                                <div className="resume-ligne">
                                    <span className="resume-label">Sous-total HT</span>
                                    <span className="resume-valeur">{fmt(sousTotal)}</span>
                                </div>
                                {codeApplique && (
                                    <div className="resume-ligne">
                                        <span className="resume-label">Réduction ({codeApplique})</span>
                                        <span className="resume-valeur valeur-vert">− {fmt(remise)}</span>
                                    </div>
                                )}
                                <div className="resume-ligne">
                                    <span className="resume-label">Frais de livraison</span>
                                    {livraison === 0
                                        ? <span className="resume-valeur valeur-vert">Gratuit ✓</span>
                                        : <span className="resume-valeur">{fmt(livraison)}</span>
                                    }
                                </div>

                                <div className="coupon-bloc">
                                    <span className="coupon-titre">Code promo</span>
                                    <div className="coupon-ligne">
                                        <input
                                            className="coupon-input"
                                            placeholder="Ex: ITHUB10"
                                            value={coupon}
                                            onChange={e => { setCoupon(e.target.value); setMsgCoupon({ texte: "", type: "" }); }}
                                            onKeyDown={e => e.key === "Enter" && validerCoupon()}
                                        />
                                        <button className="coupon-btn" onClick={validerCoupon}>Valider</button>
                                    </div>
                                    {msgCoupon.texte && (
                                        <p className={`coupon-msg coupon-${msgCoupon.type}`}>{msgCoupon.texte}</p>
                                    )}
                                </div>

                                <div className="resume-ligne resume-total">
                                    <span>Total TTC</span>
                                    <span className="total-montant">{fmt(total)}</span>
                                </div>

                                <button className="btn-commander">🔐 &nbsp;Passer la commande</button>

                                <div className="confiance-bloc">
                                    <p className="confiance-titre">Moyens de paiement acceptés</p>
                                    <div className="moyens-paiement">
                                        {MOYENS_PAIEMENT.map(m => (
                                            <div className="moyen-pay" key={m.label}>
                                                <span className="moyen-icone">{m.icone}</span>
                                                <div className="moyen-texte">
                                                    <strong>{m.label}</strong>
                                                    <small>{m.desc}</small>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="reassurances">
                                        <div className="reassurance-item"><span className="r-icone">🔒</span><span className="r-texte">Paiement<br/>sécurisé</span></div>
                                        <div className="reassurance-item"><span className="r-icone">↩️</span><span className="r-texte">Retours<br/>gratuits 30j</span></div>
                                        <div className="reassurance-item"><span className="r-icone">💬</span><span className="r-texte">Support<br/>24h / 7j</span></div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </aside>
                </div>
            )}
        </div>
    );
}

export default Panier;
