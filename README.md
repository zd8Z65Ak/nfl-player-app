Steelers roster viewer (static)

Files:
- `index.html` — main UI
- `style.css` — styling (Steelers colors)
- `app.js` — CSV parsing and rendering (no frameworks)
- `roster_info.csv` — data source (must remain in same folder)

How to run:
Open `index.html` in a browser. For best results serve the folder (so fetch can load the CSV):

Use a simple Python server:

```bash
python3 -m http.server 8000
# then open http://localhost:8000 in your browser
```

What it does:
- Presents a week dropdown populated from `roster_info.csv`.
- When a week is chosen it shows Offense / Defense / Special Teams sections with player headshots, names, positions and jersey numbers.
# nfl-player-app