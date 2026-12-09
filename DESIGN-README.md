# Design: libro stampato + libro digitale

## Obiettivo
1. **PDF da stampare**: disegni solo di Paola, bianco e nero a matita. I bambini devono poter colorare.
2. **Libro digitale gemello**: stesse pagine, più easter egg, effetti di scroll e 3D.
   Più avanti i personaggi avranno versioni 3D (solo nel digitale).

## Regole fisse (valgono più di qualsiasi skill)
- Stampa: nessun colore sui disegni, nessuna modifica a colori/opacità dei PNG (si può solo ritagliare/scalare).
- Le zone di scrittura devono stampare su bianco (le pagine scure vanno bene solo a schermo).
- Palette coerente: una per capitolo. Si può aggiungere un colore o ritoccarla leggermente, mai stravolgerla.
- Niente cerchi concentrici negli angoli: usare linee/nastri sotto box, carte, tabelle.
- Inglese americano; niente scritte "DSA"/"104" dove le vedono i bambini.
- Effetti 3D/scroll/easter egg: **solo nel digitale**, sempre con `prefers-reduced-motion` rispettato e buona resa su telefono.
- Immagini: mai generarne senza chiedere prima.

## Skill installate (cartella `.claude/skills/`)
| Skill | A cosa serve |
|---|---|
| `frontend-design` (Anthropic) | Piano di design (font, colori, layout) prima del codice |
| `impeccable` | Rivede le pagine e toglie l'effetto "fatto dall'AI". Comandi: `/impeccable init`, poi "bolder", "quieter", "polish" |
| `animate`, `choreograph`, `improve-animations`, `review-animations`, `animation-performance`, ... (Emil Kowalski) | Movimento fluido per pulsanti, pop-up, giochi |
| `gsap-*` (GSAP ufficiale) | Animazioni di scroll, sezioni "pinned", parallasse |
| `threejs-*` | 3D nel digitale, oggetti che seguono il mouse (per i personaggi 3D) |

Non installate (per ora): Taste, UI UX Pro Max, ThreeUI, Meng To.
Nota: `write-swift`, `mobile-native` non servono qui, si possono cancellare.

## Primo passo dopo la riapertura
1. `/impeccable init` e rispondere alle domande usando le regole sopra.
   Così Impeccable conosce palette, stile a matita e vincoli di stampa.
2. Provare su UNA spread.

## Prompt modelli
**Riprogettare una spread (stampa + digitale)**
> Riprogetta la spread [id] nello stile del capitolo [nome]. Prima mostrami un piano: palette (anche 1 colore nuovo o ritocco leggero),
> font, layout. Non toccare i miei disegni. Aspetta il mio OK. Poi applica e rivedi con Impeccable.

**Aggiungere un effetto al digitale**
> Solo nella versione digitale della spread [id], aggiungi [effetto di scroll / easter egg / 3D]. Usa GSAP (o Three.js).
> Deve sparire in stampa, rispettare "reduce motion" e funzionare su telefono.

**Easter egg**
> Proponi 3 easter egg per la spread [id], coerenti con il tema. Nascosti, solo digitale, senza spoiler per i bambini.

## Tre controlli prima di condividere
1. Aprire sul telefono (il 3D pesante può rallentare).
2. Attivare "reduce motion" nel sistema e ricaricare: tutto deve funzionare.
3. Stampare l'anteprima in bianco e nero: disegni e scritture devono essere ancora ottimi.

## Sicurezza
Le skill sono istruzioni di terze parti con accesso ampio. Installate da repo noti (Anthropic, GreenSock, Emil Kowalski, CloudAI-X, Paul Bakaus), senza hook di Impeccable (`--no-hooks`).
Se un comando fallisce guardare il README del repo.

## Reinstallare
```
npx skills add anthropics/skills --skill frontend-design --agent claude-code -y
npx skills add greensock/gsap-skills --agent claude-code -y --all
npx skills add emilkowalski/skills --agent claude-code -y --all
npx skills add cloudai-x/threejs-skills --agent claude-code -y --all
npx impeccable install --yes --project --providers=claude --no-hooks
```
