# demo-plombier

Site de démonstration « site + assistant » pour un artisan plombier : **Ferrand Plomberie**, entreprise fictive à
Montbrézac (ville inventée). Le numéro de téléphone appartient à la plage réservée à la fiction par l'Arcep ; les avis
sont des exemples, signalés comme tels sur la page.

- `site/` : la page publiée, HTML, CSS et JavaScript sans étape de build, conçue d'abord pour le téléphone.
- L'assistant est la bulle de l'agent FAQ Automata (`ferrand-plomberie`, dépôt `agent-faq`) : il répond aux questions
  (tarifs, urgences, zone, devis, paiement, garanties) et reçoit les demandes « Être rappelé ».
- Le formulaire de devis envoie au même endroit (`POST /api/agents/ferrand-plomberie/requests`) : les demandes
  arrivent dans l'espace client de l'agent, page « Demandes ».
- Les questions fréquentes de la page ouvrent la bulle et posent la question (événements `automata-faq:ask`,
  `:callback`, voir le README d'agent-faq).
- Le numéro étant fictif, un tap sur « Appeler » ouvre une feuille qui explique ce que ferait le vrai site.

Moteurs de recherche : `site/robots.txt` ferme le site à tous les robots sauf `AutomataFAQBot`, le lecteur de
l'assistant (pas de balise `noindex` : le lecteur écarte les pages qui en portent une).

Publication : GitHub Pages par le workflow `.github/workflows/pages.yml` (dossier `site/`).

## Photos

Unsplash, licence gratuite (usage commercial permis, sans attribution obligatoire ; créditées en pied de page) :

| Fichier | Photo | Auteur |
|---|---|---|
| `artisan-*` | [jaP5ClBdIyU](https://unsplash.com/photos/jaP5ClBdIyU) | bhagya laxmi |
| `vanne-*` | [rmkGUywYGeA](https://unsplash.com/photos/rmkGUywYGeA) | Gabriel Vasiliu |
| `chaufferie-*` | [U0jpGKtMtWE](https://unsplash.com/photos/U0jpGKtMtWE) | Immo Wegmann |
| `pompe-a-chaleur-*` | [kblddocwPa0](https://unsplash.com/photos/kblddocwPa0) | alpha innotec |
| `salle-de-bain-*` | [6YEMkA-2ji8](https://unsplash.com/photos/6YEMkA-2ji8) | Peter Muniz |

Réduites et converties en WebP (800 et 1600 px) avec ffmpeg. Police : Archivo (Google Fonts, licence OFL),
auto-hébergée.
