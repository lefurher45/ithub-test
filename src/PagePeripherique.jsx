
import { useState } from 'react';
import { usePanier } from './PanierContext';


function PagePeripherique() {
const { ajouterAuPanier } = usePanier();
const [notifs, setNotifs] = useState({});

    return(
    <>

    </>
    );
}

export default PagePeripherique;