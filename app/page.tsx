import React, { useState } from 'react';
import Image from 'next/image';

const logo = "/assets/logo.png";
const panier = "/assets/panier.png";
const chercher = "/assets/chercher.png";
const communaute = "/assets/communaute.png";
const PC = "/assets/PC.jpg";
const telephone = "/assets/telephone.jpg";
const TV = "/assets/TV.jpg";
const peripherique = "/assets/peripherique.jpg";
const composant = "/assets/composant.jpg";
const ImageSon = "/assets/ImageSon.jpg";
const gaming = "/assets/gaming.jpg";
const secondeVie = "/assets/secondeVie.jpg";
const montagePC = "/assets/montagePC.jpg";



function App() {

    const [isActive, setIsActive] = useState(false);
    const toggleMenu = () => {
    setIsActive(!isActive);
  };
  return (
    <>
    <div className="conteneur">
          <Image className="logo" src={logo} alt="logo" width={100} height={100} />
        <Image className="logo" src={logo} alt="logo" width={100} height={100} />
            <h2>ITHubStore</h2>
            <button className="search">
                <Image src={chercher} alt="explorer" className="search-icon" width={25} height={25} /> 
                <span className="search-text">Explorer nos produits</span>
            </button>
                <button className="btnpanier" aria-label="Voir le panier"><Image src={panier} alt="panier" width={25} height={25} /></button>
                <button className="btnpanier" aria-label="Voir le panier"><Image src={panier} alt="panier" width={25} height={25} /></button>
                <button className="btnconnexion">Se connecter</button>
            </div>

        <div className="navbar">
              <button id="burger-menu" className={`burger-menu ${isActive ? 'active' : ''}`} onClick={toggleMenu} title="Toggle menu">
                  <span className="line1"></span>
                  <span className="line2"></span>
                  <span className="line3"></span>
              </button>
  
            <nav className={`nav-container ${isActive ? 'active' : ''}`}>
            <div className="options">
                <select name="option" id="option-select" title="Sélectionner une catégorie de produits">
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
                <button aria-label="Rejoindre la communauté"><Image src={communaute} alt="communaute" width={35} height={35} /> Rejoindre la communauté </button>
                <button aria-label="Rejoindre la communauté"><Image src={communaute} alt="communaute" width={35} height={35} /> Rejoindre la communauté </button>
        </div>

        <div className="Achat">
        <h3>Produits Populaires</h3>
        <p>Découvrez notre sélection des produits les plus appréciés par notre communauté</p>
        <div className="card">
            <h4>PC portables</h4>
            <Image src={PC} alt="PC portables" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
        <div className="card">
          <h4>Smartphones</h4>
            <Image src={telephone} alt="Smartphones" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
        <div className="card">
            <h4>TV</h4>
            <Image src={TV} alt="TV" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
        <div className="card">
            <h4>Périphériques</h4>
            <Image src={peripherique} alt="Périphériques" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
        <div className="card">
            <h4>Composants</h4>
            <Image src={composant} alt="Composants" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
        <div className="card">
            <h4>Image & Son</h4>
            <Image src={ImageSon} alt="Image & Son" width={300} height={300} />
                <a className="card-btn" href="#">Voir+</a>
        </div>
    </div>

    <div className="text-decouvrir">
        <h2>A DECOUVRIR</h2> 
        <p>Conseils, inspirations, inovations</p>
    </div>
    
        <div className="box-decouvrir">
        <a className="decouvrir-item" href="#"> 
            <Image src={gaming} alt="Gaming" width={400} height={400} />
            <h2>Gaming</h2>
        </a>
        <div className="card-decouvrir">
            <a className="decouvrir-item" href="#">
                <Image src={secondeVie} alt="Seconde Vie" width={300} height={300} />
                <h2>Seconde Vie</h2>
            </a>
        </div>
        <div className="card-decouvrir">
            <a className="decouvrir-item" href="#">
                <Image src={montagePC} alt="Montez votre PC" width={300} height={300} />
                <h2>Montez votre PC</h2>
            </a>
        </div>
    </div>
    </>
    )
}

export default App
