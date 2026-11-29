/**
 * Fichier : usePantryItems.ts
 * Rôle : charge la liste des produits de l'inventaire à l'ouverture d'une fenêtre
 * (choix d'un produit à relier à un ingrédient).
 */
import { useEffect, useState } from 'react';
import * as PantryRepository from '@/database/PantryRepository';
import type { PantryItem } from '@/types/Pantry';

/**
 * Recharge les produits chaque fois que la fenêtre devient visible.
 * @param visible vrai si la fenêtre est ouverte
 * @returns produits, null pendant le chargement (liste vide en cas d'erreur)
 */
export function usePantryItems(visible: boolean): PantryItem[] | null {
  const [items, setItems] = useState<PantryItem[] | null>(null);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    setItems(null);
    PantryRepository.findAll()
      .then((loaded) => {
        if (active) setItems(loaded);
      })
      .catch(() => {
        if (active) setItems([]);
      });
    // Évite une mise à jour après fermeture de la fenêtre
    return () => {
      active = false;
    };
  }, [visible]);
  return items;
}
