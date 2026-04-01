import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import logo from "./assets/logo.png";
import panier from "./assets/panier.png";
import chercher from "./assets/chercher.png";
import communaute from "./assets/communaute.png";
import React, { useState } from 'react';
import PC from "./assets/PC.jpg";
import telephone from "./assets/telephone.jpg";
import TV from "./assets/TV.jpg";
import peripherique from "./assets/peripherique.jpg";
import composant from "./assets/composant.jpg";
import ImageSon from "./assets/ImageSon.jpg";
import gaming from "./assets/gaming.jpg";
import secondeVie from "./assets/secondeVie.jpg";
import montagePC from "./assets/montagePC.jpg";
import { Link } from 'react-router-dom';
import Login from './Login';
import Panier from './Panier';
import { PanierProvider, usePanier } from './PanierContext';
import PagePC           from './PagePC';
import PageTelephone    from './PageTelephone';
import PageTV           from './PageTV';
import PagePeripherique from './PagePeripherique';
import PageComposant    from './PageComposant';
import PageImageSon     from './PageImageSon';


// Bouton panier avec badge rouge
function BoutonPanier() {
    const { totalArticles } = usePanier();
    return (
        <div className="btnpanier-wrapper">
            <Link to="/panier" className="btnpanier">
                <img src={panier} alt="panier" width="25" />
            </Link>
            {totalArticles > 0 && (
                <span className="panier-badge">{totalArticles}</span>
            )}
        </div>
    );
}

function Home() {
    const [isActive, setIsActive] = useState(false);

    return (
        <>
            <div className="conteneur">
                <div className="logobar">
                    <img className="logo" src={logo} alt="logo" width="100" />
                    <h2>ITHubStore</h2>
                    <div className="search-container">
                        <input type="text" className="search-input" name="text" placeholder="Explorer nos produits" />
                        <img src={chercher} alt="explorer" className="search-icon" width="25" />
                    </div>
                    <div className="Btn">
                        <BoutonPanier />
                        <Link to="/login" className="btnconnexion">Se connecter</Link>
                    </div>
                </div>

                <div className="navbar">
                    <button
                        id="burger-menu"
                        className={`burger-menu ${isActive ? 'active' : ''}`}
                        onClick={() => setIsActive(!isActive)}
                    >
                        <span className="line1"></span>
                        <span className="line2"></span>
                        <span className="line3"></span>
                    </button>
                    <nav className={`nav-container ${isActive ? 'active' : ''}`}>
                        <div className="options">
                            <select name="option" id="option-select">
                                <option value="">Nos produits</option>
                                <option value="1">Informatique</option>
                                <option value="2">Connectiques</option>
                                <option value="3">Téléphonie</option>
                                <option value="4">Seconde vie</option>
                                <option value="5">Jeux & loisir</option>
                                <option value="6">Objets connectés</option>
                                <option value="7">Consommables</option>
                            </select>
                        </div>
                        <ul>
                            <Link to="/news"      className="nav-links">Nouveautés</Link>
                            <Link to="/assistant" className="nav-links">Assistant IA</Link>
                            <Link to="/promotion" className="nav-links">Promotions</Link>
                            <Link to="/service"   className="nav-links">Services</Link>
                        </ul>
                    </nav>
                </div>

                <div className="exposition">
                    <h4>Votre Hub Technologique de Confiance</h4>
                    <p>Découvrez les meilleurs PC, composants et accéssoires informatiques avec une communauté d'experts à votre écoute</p>
                    <Link to="/communaute" className="btn-communaute">
                        <img src={communaute} alt="communaute" width="35" /> Rejoindre la communauté
                    </Link>
                </div>
            </div>

            <div className="Achat">
                <h3>Produits Populaires</h3>
                <p>Découvrez notre sélection des produits les plus appréciés par notre communauté</p>
                <div className="produit">
                    <div className="card">
                        <h4>PC portables</h4>
                        <img src={PC} alt="" />
                        <Link to="/produits/pc" className="card-btn">Voir+</Link>
                    </div>
                    <div className="card">
                        <h4>Smartphones</h4>
                        <img src={telephone} alt="" />
                        <Link to="/produits/telephone" className="card-btn">Voir+</Link>
                    </div>
                    <div className="card">
                        <h4>TV</h4>
                        <img src={TV} alt="" />
                        <Link to="/produits/tv" className="card-btn">Voir+</Link>
                    </div>
                    <div className="card">
                        <h4>Périphériques</h4>
                        <img src={peripherique} alt="" />
                        <Link to="/produits/peripherique" className="card-btn">Voir+</Link>
                    </div>
                    <div className="card">
                        <h4>Composants</h4>
                        <img src={composant} alt="" />
                        <Link to="/produits/composant" className="card-btn">Voir+</Link>
                    </div>
                    <div className="card">
                        <h4>Image & Son</h4>
                        <img src={ImageSon} alt="" />
                        <Link to="/produits/image-son" className="card-btn">Voir+</Link>
                    </div>
                </div>
            </div>

            <div className="text-decouvrir">
                <h2>A DECOUVRIR</h2>
                <p>Conseils, inspirations, inovations</p>
            </div>

            <div className="decouvrir">
                <div className="box-decouvrir">
                    <Link to="/decouvrir/gaming">
                        <img src={gaming} alt="" />
                        <h2>Gaming</h2>
                    </Link>
                </div>
                <div className="right-column">
                    <div className="card-decouvrir">
                        <Link to="/decouvrir/seconde-vie">
                            <img src={secondeVie} alt="" />
                            <h2>Seconde Vie</h2>
                        </Link>
                    </div>
                    <div className="card-decouvrir">
                        <Link to="/decouvrir/montez-pc">
                            <img src={montagePC} alt="" />
                            <h2>Montez votre PC</h2>
                        </Link>
                    </div>
                </div>
            </div>
        </>
    );
}

function App() {
    return (
        <PanierProvider>
            <Router>
                <Routes>
                    <Route path="/"                         element={<Home />} />
                    <Route path="/Login"                    element={<Login />} />
                    <Route path="/Panier"                   element={<Panier />} />
                    <Route path="/produits/pc"              element={<PagePC />} />
                    <Route path="/produits/telephone"       element={<PageTelephone />} />
                    <Route path="/produits/tv"              element={<PageTV />} />
                    <Route path="/produits/peripherique"    element={<PagePeripherique />} />
                    <Route path="/produits/composant"       element={<PageComposant />} />
                    <Route path="/produits/image-son"       element={<PageImageSon />} />
                </Routes>
            </Router>
        </PanierProvider>
    );
}

export default App;
