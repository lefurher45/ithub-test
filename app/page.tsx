import logo from "./assets/logo.png"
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



function App() {

    const [isActive, setIsActive] = useState(false);
    const toggleMenu = () => {
    setIsActive(!isActive);
  };
  return (
    <>
    <div className="conteneur">
        <div className="logobar">
          <img className="logo" src={logo} alt="logo" width="100" />
            <h2>ITHubStore</h2>
            <button className="search">
                <img src={chercher} alt="explorer" className="search-icon" width="25"/> 
                <span className="search-text">Explorer nos produits</span>
            </button>
            <div className="Btn">
                <button className="btnpanier"><img src={panier} alt="panier" width="25" /></button>
                <button className="btnconnexion">Se connecter</button>
            </div>
        </div>

        <div className="navbar">
            <button id="burger-menu" className={`burger-menu ${isActive ? 'active' : ''}`} onClick={toggleMenu}>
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
                    <li><a href="#">Nouveautés</a></li>
                    <li><a href="#">Assistant IA</a></li>
                    <li><a href="#">Promotions</a></li>
                    <li><a href="#">Services</a></li>
                </ul>
            </nav>     
        </div>

        <div className="exposition">
            <h4>Votre Hub Technologique de Confiance</h4>
            <p>Découvrez les meilleurs PC, composants et accéssoires informatiques avec une communauté d'experts à votre écoute</p>
            <button><img src={communaute} alt="communaute" width="35" /> Rejoindre la communauté </button>
        </div>
    </div>
    <div className="Achat">
        <h3>Produits Populaires</h3>
        <p>Découvrez notre sélection des produits les plus appréciés par notre communauté</p>
        <div className="produit">
        <div className="card">
            <h4>PC portables</h4>
            <img src={PC} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        <div className="card">
          <h4>Smartphones</h4>
            <img src={telephone} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        <div className="card">
            <h4>TV</h4>
            <img src={TV} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        <div className="card">
            <h4>Périphériques</h4>
            <img src={peripherique} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        <div className="card">
            <h4>Composants</h4>
            <img src={composant} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        <div className="card">
            <h4>Image & Son</h4>
            <img src={ImageSon} alt="" />
            <button className="card-btn"><li><a href="#">Voir+</a></li></button>
        </div>
        </div>
    </div>
    <div className="text-decouvrir">
        <h2>A DECOUVRIR</h2> 
        <p>Conseils, inspirations, inovations</p>
    </div>
        
    <div className="decouvrir">
        <div className="box-decouvrir">
            <button> 
                <img src={gaming} alt="" />
                <li><a href="#"><h2>Gaming</h2></a></li>
            </button>
        </div>
        <div className="right-column">
            <div className="card-decouvrir">
                <button>
                    <img src={secondeVie} alt="" />
                    <li><a href="#"><h2>Seconde Vie</h2></a></li>
                </button>
            </div>
            <div className="card-decouvrir">
                <button>
                    <img src={montagePC} alt="" />
                    <li><a href="#"><h2>Montez votre PC</h2></a></li>
                </button>
            </div>
        </div>
    </div>
    </>
    )
}

export default App
