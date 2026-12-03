# Test technique · Stage développement

> **Durée visée : 2 h 30 à 3 h, 4 h maximum.** Langage et outils au choix.

## Le contexte

Un studio créatif met plusieurs salles à la disposition de ses équipes : une salle de réunion, un studio photo, une grande salle pour les présentations… Aujourd'hui, les réservations se font dans un tableur partagé, et les doubles réservations sont fréquentes.

Votre mission, en deux parties :

1. une petite **API** qui gère les réservations et empêche les conflits ;
2. une **page web** toute simple pour s'en servir.

## En bref

- **Langage et framework au choix.** Prenez ce que vous maîtrisez le mieux.
- **Stockage :** en mémoire, c'est parfait. Une base de données (SQLite, PostgreSQL…) est un bonus.
- L'API écoute sur le port **3000**, ou sur celui de la variable d'environnement `PORT`.
- Les salles sont chargées au démarrage depuis [`rooms.json`](rooms.json). Pas besoin d'API pour créer ou modifier des salles.
- **Commencez par l'API**, c'est la priorité. S'il vous manque quelque chose au bout de 4 h, remettez ce que vous avez et expliquez dans `SOLUTION.md` ce qui manque. Une solution partielle mais propre vaut mieux qu'une solution complète bâclée.

## Pour commencer

1. **Forkez ce dépôt** sur votre compte GitHub : bouton « Fork » en haut à droite de [github.com/OZEX-ca/test-technique-06](https://github.com/OZEX-ca/test-technique-06).
2. **Clonez votre fork** et travaillez dedans : tout votre code va dans ce dépôt.
3. **Faites des commits au fil de l'eau** et poussez-les sur votre fork.
4. Quand vous avez terminé, **envoyez-nous le lien de votre fork** en répondant au courriel qui vous a transmis ce test. Pas besoin d'ouvrir de *pull request*.

---

## Partie 1 · L'API (environ 1 h 30)

### Conventions

| | |
|---|---|
| Format | JSON en entrée et en sortie |
| Date-heure | `YYYY-MM-DDTHH:mm`, heure locale, sans fuseau horaire. Exemple : `2031-03-12T09:30` |
| Date | `YYYY-MM-DD`. Exemple : `2031-03-12` |
| Identifiants | format libre (chaîne ou nombre) |

Astuce : dans une page web, `<input type="date">` et `<input type="time">` produisent exactement ces formats (`2031-03-12` et `09:30`).

Toutes les erreurs ont la même forme :

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "Ce créneau est déjà réservé."
  }
}
```

| Statut | `code` | Quand |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Données invalides |
| 404 | `NOT_FOUND` | Salle ou réservation inexistante |
| 409 | `CONFLICT` | Le créneau chevauche une réservation existante |

Le `message` est libre : il doit aider un humain à comprendre le problème. Votre page web l'affichera.

### Les ressources

**Salle** (fournie dans `rooms.json`)

```json
{ "id": "atelier", "name": "L'Atelier", "capacity": 8 }
```

**Réservation**

```json
{
  "id": "b7c1e0d2",
  "roomId": "atelier",
  "title": "Rétro du sprint 12",
  "organizer": "Camille",
  "attendees": 5,
  "start": "2031-03-12T09:00",
  "end": "2031-03-12T10:30"
}
```

### Les endpoints

| Méthode | Route | Succès | Erreurs possibles |
|---|---|---|---|
| `GET` | `/rooms` | `200` : la liste des salles | |
| `GET` | `/bookings?roomId=…&date=…` | `200` : la liste des réservations | |
| `POST` | `/bookings` | `201` : la réservation créée, avec son `id` | 400, 404, 409 |
| `DELETE` | `/bookings/:id` | `204` (corps vide) | 404 |

- **`GET /bookings`** : deux filtres optionnels et combinables, `roomId` (une salle) et `date` (les réservations qui commencent ce jour-là). Le résultat est **trié par heure de début**.
- **`POST /bookings`** : le corps contient tous les champs de la réservation sauf `id`. La réponse renvoie la réservation complète, `id` compris.
- **`DELETE /bookings/:id`** : annule la réservation. Elle disparaît des listes et son créneau redevient libre.

### Les règles

Une réservation est refusée avec `400 VALIDATION_ERROR` si :

1. un champ manque : `roomId`, `title`, `organizer`, `attendees`, `start` et `end` sont obligatoires, et `title` et `organizer` ne peuvent pas être vides ;
2. `attendees` n'est pas un nombre entier entre 1 et la capacité de la salle ;
3. `start` ou `end` n'est pas au bon format, ou `end` n'est pas après `start` ;
4. elle ne tient pas dans une même journée, entre 08:00 et 18:00.

Si la salle n'existe pas : `404 NOT_FOUND`.

Et la règle la plus importante : **deux réservations d'une même salle ne peuvent pas se chevaucher** (`409 CONFLICT`). Une réservation qui finit à 10:00 et une autre qui commence à 10:00 ne se chevauchent pas.

### Les tests fournis

Le dossier `acceptance/` contient des tests qui appellent votre API en HTTP. Ils fonctionnent quel que soit votre langage : il faut seulement Node.js 18 ou plus récent pour les lancer.

```bash
# votre API doit être démarrée
node --test acceptance/public.test.mjs

# si elle écoute sur une autre adresse
BASE_URL=http://localhost:8080 node --test acceptance/public.test.mjs
```

Ils utilisent des dates tirées au hasard dans le futur : vous pouvez les relancer sans redémarrer votre API.

⚠️ Ils ne couvrent **pas** toutes les règles. Pour l'évaluation, nous utiliserons une suite plus complète : écrivez aussi vos propres tests.

---

## Partie 2 · L'interface (environ 1 h)

Une seule page web qui permet de :

1. **choisir une salle et une date** ;
2. **voir les réservations** de cette salle ce jour-là, dans l'ordre, avec les heures, le titre et l'organisateur ;
3. **créer une réservation** : titre, organisateur, nombre de participants, heure de début, heure de fin ;
4. **annuler une réservation** ;
5. **afficher clairement le résultat** : un message de confirmation quand ça marche, et le message d'erreur de l'API quand ça échoue (par exemple, un créneau déjà pris).

La liste se met à jour après une création ou une annulation, sans recharger la page.

- **Technologie :** du HTML, du CSS et du JavaScript simples suffisent, c'est même ce qu'on vous conseille. React, Vue, Svelte… sont acceptés si vous êtes à l'aise avec.
- **Le plus simple :** faire servir la page par votre API (un fichier statique sur `/`). Si vous lancez l'interface à part, pensez à autoriser CORS sur l'API.
- **Design :** pas attendu. Propre et lisible, c'est parfait.
- Pas de tests automatisés attendus pour l'interface.

---

## Ce que vous nous remettez

Le lien de **votre fork**, qui contient :

1. **le code** de l'API et de l'interface ;
2. **vos tests** pour l'API ;
3. un fichier **`SOLUTION.md`** à la racine, qui explique :
   - comment lancer l'API, l'interface et vos tests ;
   - vos choix et ce qui manque ;
   - si vous avez utilisé des outils d'IA : lesquels, et pour quoi faire.

Laissez ce README tel quel : c'est l'énoncé.

L'historique de vos commits nous aide à comprendre votre démarche : faites-en au fil de l'eau, avec des messages parlants. Un seul gros commit à la fin nous en dit beaucoup moins.

## Bonus, s'il vous reste du temps

Rien de tout ça n'est attendu.

- **Disponibilités** : `GET /rooms/:id/availability?date=YYYY-MM-DD` renvoie les plages libres de la salle entre 08:00 et 18:00, et l'interface les affiche. Par exemple, avec des réservations de 09:00 à 10:30 et de 13:00 à 14:00 :

  ```json
  {
    "roomId": "atelier",
    "date": "2031-03-12",
    "free": [
      { "start": "2031-03-12T08:00", "end": "2031-03-12T09:00" },
      { "start": "2031-03-12T10:30", "end": "2031-03-12T13:00" },
      { "start": "2031-03-12T14:00", "end": "2031-03-12T18:00" }
    ]
  }
  ```

  Une journée complète renvoie `"free": []`. Si `date` manque : 400. Si la salle n'existe pas : 404.
- **Base de données** avec un script de création du schéma.
- **Interface soignée** : vue de la journée en frise horaire, vérification des champs avant l'envoi…

## Ce qu'on regarde

1. **L'API marche** : le contrat et les règles sont respectés.
2. **L'interface est utilisable** : on peut réserver et annuler sans se poser de questions, et les erreurs sont claires.
3. **Le code est clair** : on s'y retrouve facilement.
4. **L'API est testée**, surtout les cas limites.
5. **Votre démarche** se comprend : l'historique des commits et vos explications dans `SOLUTION.md`.

## Les outils d'IA

Ils sont permis : c'est un outil de travail comme un autre. Mais le code que vous remettez doit être le vôtre. Après la remise, lors d'un court échange (environ 30 minutes), on vous demandera de nous présenter votre solution, d'expliquer vos choix et d'y faire une petite modification en direct.

## Une question ?

Répondez simplement au courriel qui vous a transmis ce test. Si un point vous semble ambigu, vous pouvez aussi faire un choix raisonnable et l'expliquer dans `SOLUTION.md`.

Bon code !
