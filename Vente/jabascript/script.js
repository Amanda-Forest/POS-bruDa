
import { entete } from "../Pages/entete.js"
import { produits } from "../Donnees/db.js"



let codeHtml = ''
produits.forEach(function(produit){

codeHtml += `
  <div class="col-6 col-md-4 col-lg-3 mb-2">
    
   <div class="boite-interne h-100">
        <div class="bloc-imaj">
            <img src="${produit.image}" alt="Produit" class="imaj">
        </div>

        <div class="text-contenu">
           <h5 class="card-title fs-6 text-primary fw-bold">${produit.nom}</h5>
            <p class="card-text fs-6">${produit.Description}</p>
        </div>

        <div class="text-info p-1 text-prix -2">
          <span class ="bg-danger text-white p-1">Prix : </span>
          <span class="prix">$ ${(produit.PrixMoyen / 100).toFixed(2)}</span>
          <span class="d-none d-lg-inline text-muted"> - $ ${(produit.PrixMax / 100).toFixed(2)}</span>
        </div>

        <div class="blok-2">
            <button class="btn btn-warning my-4 js-bouton-action"
              data-produit-id="${produit.id}">
              Rechercher Plus...
            </button>
        </div>
    </div>

  </div>
`
})
    document.querySelector('#conteneur-nav').innerHTML= `${entete()}`
    //ann itilize DOM lan pou n mete l sou paj   pandan nap ajoute yon klas sou sa ki egziste a
    document.querySelector('#conteneur-produits').innerHTML = codeHtml
    //nou pral cheche bouton yo ki nan klas panier
  
   document.querySelectorAll('.js-bouton-action').forEach(function(bouton){
    bouton.addEventListener('click', function(){
        //conversion kebaCase to camelCase
        const produitId = bouton.dataset.produitId
        console.log(produitId)
    })
   })
