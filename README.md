# MovieTime — Πτυχιακή

Το frontend είναι εφαρμογή React και το backend είναι REST API με Express και MongoDB. Άνοιξε τον φάκελο `ptyxiakh` στο VS Code. Οι εντολές εκτελούνται από εκεί.

## Πρώτη εγκατάσταση

```powershell
npm.cmd --prefix frontend ci
npm.cmd --prefix backend ci
```

Για νέα εγκατάσταση χρησιμοποίησε ως υποδείγματα τα `frontend/.env.example` και `backend/.env.example`. Οι τοπικές τιμές μπαίνουν στα `frontend/.env.local` και `backend/.env`. Τα μυστικά του server ανήκουν μόνο στο backend.

## Εκτέλεση σε δύο τερματικά

1. API στη θύρα 4000 με `npm.cmd --prefix backend run dev`
2. Ιστοσελίδα στη θύρα 3000 με `npm.cmd --prefix frontend start`

## Έλεγχοι

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix backend run build
npm.cmd --prefix frontend run build
```

## Δομή

- `frontend/src/pages` για τις σελίδες και `frontend/src/components` για κοινά στοιχεία με τα CSS τους.
- `frontend/src/Context`, `hooks`, `config`, `services` και `types` για κατάσταση, ρυθμίσεις, επικοινωνία και τύπους.
- `backend/src` για διαδρομές, ελεγκτές, μοντέλα, υπηρεσίες, middleware και ρυθμίσεις. Δες το [εγχειρίδιο του API](backend/README.md).
- Το Dockerfile της ρίζας χρησιμοποιεί ως πλαίσιο κατασκευής το `ptyxiakh`. Το Dockerfile του backend υποστηρίζει αυτόνομη κατασκευή από τον φάκελο `backend`.
- Τα `node_modules`, `build` και `dist` δημιουργούνται τοπικά και δεν ανήκουν στον πηγαίο κώδικα.
