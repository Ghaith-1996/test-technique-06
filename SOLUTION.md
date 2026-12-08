# Réservations de salles

## Lancer l’API et la page

Prérequis : Node.js 20 ou plus récent. Version vérifiée avec Node.js 24, sans dépendance à installer.

```sh
node server.mjs
```

Ouvrir [http://localhost:3000](http://localhost:3000). Le serveur lit `rooms.json` au démarrage et sert l’API et la page sur le même port. La variable `PORT` permet de changer le port. Dans PowerShell, par exemple, exécuter `$env:PORT = '8080'` avant de démarrer le serveur.

## Lancer les tests

Les tests ajoutés démarrent leur propre serveur sur un port libre, avec des données en mémoire.

```sh
node --test test/api.test.mjs
```

Pour les tests fournis, garder le serveur lancé et exécuter dans un autre terminal :

```sh
node --test acceptance/public.test.mjs
```

Pour un autre port, définir `BASE_URL` avant de lancer les tests fournis. Par exemple, dans PowerShell : `$env:BASE_URL = 'http://localhost:8080'`.

## Choix d’implémentation

- `server.mjs` gère HTTP et le format des erreurs. `bookings.mjs` contient les validations et les opérations sur les réservations.
- Les dates sont vérifiées sur le calendrier et stockées comme des chaînes locales au format de l’énoncé. Une fois les dates validées, l’ordre des chaînes correspond à l’ordre chronologique.
- Deux créneaux d’une même salle se chevauchent si `débutA < finB` et `débutB < finA`. Les comparaisons strictes permettent à deux créneaux de se toucher. La vérification et l’ajout s’exécutent dans le même bloc synchrone, ce qui empêche deux requêtes concurrentes de réserver le même créneau dans le même processus.
- `GET /bookings` renvoie `200` avec `[]` lorsque les filtres ne correspondent à aucune réservation. Un `POST` qui vise une salle inexistante renvoie `404`.
- La page utilise HTML, CSS et JavaScript natifs. Une seule sélection pilote la liste et le formulaire. Les créations et annulations réussies rafraîchissent la liste, et les erreurs de l’API s’affichent à côté de l’action concernée.

## Limites

Les réservations sont conservées en mémoire dans un seul processus. Un redémarrage les efface. Les extensions optionnelles de stockage persistant et de calcul des disponibilités sont hors du périmètre de cette version.

## Utilisation de l’IA

OpenAI Codex a produit cette version de référence indépendante à partir de l’énoncé, en écrivant le code et les tests complémentaires, puis en vérifiant les parcours. Elle sert de point de comparaison pour la solution déjà réalisée par le candidat.
