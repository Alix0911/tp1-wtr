# TP1 WTR 

Dépôt Git : https://github.com/Alix0911/tp1-wtr

## Lancement

```bash
docker compose up --build -d
```

- Accueil : http://localhost:3000
- Suivi d'une commande : http://localhost:3000/order.html?id=1 (la commande doit exister)

Au premier lancement, la base contient 2 utilisateurs, 3 produits et aucune commande.
Les données sont enregistrées avec JsonDB dans `data/db.json` et sont conservées après un redémarrage.

## API REST

| Verbe | Route | Description | Succès | Erreurs |
|---|---|---|---|---|
| GET | `/users` | Liste des utilisateurs | 200 | |
| GET | `/products` | Liste des produits et de leur stock | 200 | |
| GET | `/orders` | Liste des commandes | 200 | |
| GET | `/orders/:id` | Détail d'une commande | 200 | 404 |
| POST | `/orders` | Crée une commande | 201 | 400, 404, 409 |
| PATCH | `/orders/:id` | Change le statut ou annule une commande | 200 | 400, 404, 409 |
| GET | `/stream` | Flux SSE global | 200 | |
| GET | `/orders/:id/stream` | Flux SSE d'une commande | 200 | 404 |
| GET | `/health` | Vérifie que le serveur répond | 200 | |

### GET /orders/:id

- `200` : la commande
- `404` : commande introuvable

### POST /orders

```bash
curl -i -X POST localhost:3000/orders -H "Content-Type: application/json" -d '{"userId":1,"productId":1,"quantity":2}'
```

Les trois champs doivent être des entiers positifs.

- `201` : commande créée avec le statut `preparing`, et stock diminué
- `400` : champ manquant ou invalide
- `404` : utilisateur ou produit introuvable
- `409` : stock insuffisant


### PATCH /orders/:id

```bash
curl -i -X PATCH localhost:3000/orders/1 -H "Content-Type: application/json" -d '{"status":"shipped"}'
```

Changements possibles :

| Statut actuel | Statuts possibles |
|---|---|
| `preparing` | `shipped`, `cancelled` |
| `shipped` | `delivered` |
| `delivered` | aucun |
| `cancelled` | aucun |

Pour annuler une commande, envoyer `{"status":"cancelled"}`. Son stock est rendu au produit
et la commande est conservée.

- `200` : commande modifiée
- `400` : statut manquant ou invalide
- `404` : commande introuvable
- `409` : changement de statut impossible (étape sautée, retour en arrière, annulation après expédition...)

### Livraison automatique

Une commande passe à `delivered` 20 secondes après son expédition. Elle peut aussi être passée à `delivered` avant avec `PATCH`.

Si le serveur redémarre, les livraisons en cours sont relancées. Le délai de 20 secondes
repart alors de zéro.

## Flux SSE

| Événement | Quand | Données | `/stream` | `/orders/:id/stream` |
|---|---|---|---|---|
| `order-state` | à la connexion | la commande | non | oui |
| `order-created` | création d'une commande | la commande | oui | non |
| `order-updated` | passage à `shipped` ou `delivered` | la commande | oui | oui |
| `order-cancelled` | annulation | la commande | oui | oui |
| `stock-updated` | variation du stock | le produit | oui | non |

- `/stream` envoie les événements de toutes les commandes et du stock.
- `/orders/:id/stream` n'envoie que les événements de la commande demandée. Le tri est fait par
  le serveur. Si la commande n'existe pas, il renvoie `404`.
- Un abonné est retiré quand sa connexion se ferme. Le nombre d'abonnés est affiché dans
  `docker compose logs`.

Pour voir les événements dans un terminal :

```bash
curl -N localhost:3000/stream
curl -N localhost:3000/orders/1/stream
```

## Fonctionnalités

- [x] F1 : données de départ et persistance avec JsonDB
- [x] F2 : création d'une commande et contrôle du stock
- [x] F3 : statuts dans l'ordre, sans retour en arrière
- [x] F4 : annulation et stock rendu
- [x] F5 : livraison automatique après 20 secondes
- [x] F6 : API REST et documentation
- [x] F7 : flux SSE des commandes et du stock
- [x] F8 : abonnés retirés à la déconnexion
- [x] F9 : page de suivi en direct
- [x] F10 : tri des événements fait par le serveur

## Bonus

- [ ] B1 : récupération des événements manqués
- [ ] B2 : fin du flux après livraison ou annulation
- [x] B3 : délai de reconnexion de 5 secondes
- [x] B4 : connexion maintenue derrière un proxy