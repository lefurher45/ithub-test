
import { useState } from 'react';
import { usePanier } from './PanierContext';


function PagePC() {
const { ajouterAuPanier } = usePanier();
const [notifs, setNotifs] = useState({});

    return(
    <>

    </>
    );
}

export default PagePC;