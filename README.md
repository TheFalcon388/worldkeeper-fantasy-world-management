# Worldkeeper — Fantasy World Management

A local browser-based fantasy world organizer backed by a SQLite relational database.

## Run on Windows
1. Extract this folder.
2. Open PowerShell or Command Prompt in `Worldkeeper_Final_Project`.
3. (Recommended) Create a virtual environment: `py -m venv .venv`
4. Activate it: `.venv\\Scripts\\activate`
5. Install dependencies: `py -m pip install -r requirements.txt`
6. Start the app: `py app.py`
7. Open http://127.0.0.1:5000 in your browser.

The app creates `worldkeeper.db` automatically on first launch and loads 16 fictional starter records if the database is empty. Stop the server with Ctrl+C.

## Included features
- Overview dashboard with category totals and actual date-sorted recent additions.
- Characters, Locations, Creatures, Items, Quests, and Skills.
- Search, add, edit, delete, and full detail views.
- Clickable relationships between records.
- SQLite tables with primary keys, foreign keys, indexes, and cascading relationship deletion.
- JSON backup export and validated import with a replacement confirmation.
- Responsive interface for smaller screens.

## Database design
`records` stores each world entry with a category constraint, primary key, name, type, description, attributes, and timestamps. `relationships` stores connections between records using foreign keys. Additional category-specific fields are stored as JSON in the `attributes` column, while the record identities and connections remain relational. The app enables SQLite foreign-key enforcement on each connection.

This is a local senior-project prototype; it does not include accounts, cloud hosting, or multi-user permissions. Keep exported backups somewhere safe.

## Project files
- `app.py` — Flask API, SQLite schema, seed data, validation, import/export.
- `templates/index.html` — page structure and record form.
- `static/app.js` — navigation, dashboard, catalog, detail views, CRUD, relationships.
- `static/styles.css` — theme, layout, responsive styles.
- `requirements.txt` — Python dependency.

## Store and share on GitHub

1. Create a repository on GitHub named `worldkeeper-fantasy-world-management`.
2. Choose **Public** if you want anyone with the link to view and download it, or **Private** if access should be limited to people you invite.
3. Upload the project files (including this README and `.gitignore`) to the repository. Do not upload your local `worldkeeper.db`, `.venv` folder, or personal files.
4. To run a downloaded copy, follow the Windows setup steps above. The app will create a fresh local database automatically.

The `.gitignore` file excludes local databases, Python cache files, virtual environments, and environment-variable files from Git commits. GitHub stores the source code; it does not run or host this Flask application by itself.
