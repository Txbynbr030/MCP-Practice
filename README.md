# Txby portfolio landing page

Static HTML/CSS/JS (no build step). Open `index.html` or serve the folder.

Pages (built from the Figma file "MCP Practice", page "Portfolio – Txby"):
- `index.html` – landing page
- `projects.html` – all projects with filter chips (All · Product · Identity · Web)
- `cert-rep.html` – case study template (hero + facts, overview, chapters with sticky aside, gallery, more case studies)
- `sonotion.html` – case study built on the same template
- `novamind.html` – short case study (identity) on the same template
- `contact.html` – two-step project form (opens a prefilled email)
- `book-call.html` – intro call page with the booking calendar (slots prefill an email until a real cal.com link exists)

Header and footer are identical on every page; change them in all files.

Motion (from the DesignMe original):
- Entry: header unfold, hero eyebrow/title/subline/CTAs rise in sequence, hero carousel settles in
- Scroll reveal: text rises (14px), media unfolds (clip-path), stats count up
- Hero carousel: one set of three images every 5s, story bars below
- Case study cards: three slides per card with story bars, start when visible
- Logo roll swaps one cell at a time; tools marquee loops; announcement shine
- Respects prefers-reduced-motion
