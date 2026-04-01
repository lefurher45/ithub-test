import logo from "./assets/logo.png";
import { Link } from 'react-router-dom';



function Login() {
    
    return (
       
        <>
            <div className="login-logo">
                <img className="logo" src={logo} alt="logo" width="100" />
                <h2>ITHubStore</h2>                                
            </div>
            <div className='login-container'>
                <div className="login-text">
                    <h1>Identifiez-vous</h1>
                </div>
                    <h3>Connectez-vous avec votre adresse email et votre mot de passe pour accéder à votre espace client.</h3>
                
                <input type="email" className="login-input" placeholder="Email" />
                <input type="password" className="login-input" placeholder="Mot de passe" />
                <Link to="#" className="login-forget">Mot de passe oublié?</Link>
                <input type="checkbox" id="option-login" name="option" />
                <label htmlFor="option">Rester connecté</label> <br />
                <Link to="#" className="login-connexion">Connexion</Link>
            </div>   
        </>
    );
}

export default Login;



