
import { useState } from 'react';
import { usePanier } from './PanierContext';


function PageComposant() {
const { ajouterAuPanier } = usePanier();
const [notifs, setNotifs] = useState({});

    return(
    <>

    </>
    );
}

export default PageComposant;