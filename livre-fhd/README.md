# FHD, le livre de Fate's Hand

`lignes/<genre>.json` est la source du contenu Fate's Hand : ce qu'on choisit, possède, lance ou rencontre. Les règles (Destiny, points de
compétence, outils, arcanes) restent dans le moteur, posé par-dessus le SRD.

| Pour | Faire |
| --- | --- |
| Vérifier que tout dit la même chose | `python3 livre-fhd/livre.py verifie ../fhpc` |
| Changer une espèce, une langue, un sort, une gemme, un catalyst | corriger la ligne, puis `python3 livre-fhd/livre.py verse ../fhpc` |
| Changer une sous-classe, un don, un objet, un Dark Ritual | corriger la ligne **et** son chapitre : `verifie` refuse tant qu'ils diffèrent |
| Refaire les tables de la fiche | `python3 outils/regles.py FHPC FH-PHB` (tronc partagé de la fiche), qui lit ce livre |

Chaque ligne a la forme d'un livre de l'étagère (`fh-layer/1`). En plus : `de` dit la couche du builder d'où elle vient, `avec` ce que d'autres
couches disent d'elle, `subclass_only` la sous-classe qu'un sort demande.

`verse` écrit aussi `src/tools/livre-fhd.json` dans fhpc : les générateurs des espèces, des langues et des gemmes du builder posent les lignes
du livre par-dessus les leurs, et le livre gagne. Les catalystes viennent encore de l'atelier du site (`soulforge-data.js`).

Pas encore ici : les monstres (à valider, et jamais dans un dépôt public) et le lore (pas décidé). Les essences et les soulgems n'ont pas de
liste : elles se font en jeu, le livre tient les gemmes et les catalysts dont elles sortent.

Ce dossier est public : ni personnage de la table, ni secret de campagne, ni ligne d'un livre acheté.
