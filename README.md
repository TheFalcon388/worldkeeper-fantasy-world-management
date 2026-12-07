# Worldkeeper 
### Fantasy World Management

A web application for creating and organizing your own fantasy world. Keep track of characters, locations, creatures, items, quests, and skills all in one place.

## Features

- **Dashboard** – View an overview of your world and its records.
- **Characters** – Create and manage characters.
- **Locations** – Keep track of towns, buildings, and regions.
- **Creatures** – Organize creatures and their information.
- **Items** – Keep track of important objects and equipment.
- **Quests** – Create and manage quests.
- **Skills** – Organize abilities and skills.
- **Search** – Find records across categories.
- **Relationships** – Connect records to other parts of your world.
- **Import / Export** – Save and load world data using JSON files.

## Built With

- Python
- Flask
- SQLite
- JavaScript
- HTML
- CSS

## Getting Started

### Requirements
- Python 3.10 or newer
- pip

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/TheFalcon388/Worldkeeper-Fantasy-World-Management.git
```

**2. Open the project folder**

```bash
cd Worldkeeper-Fantasy-World-Management
```

**3. Create a virtual environment**

```bash
py -m venv .venv
```

**4. Activate the environment (Windows)**

```powershell
.venv\Scripts\activate
```

**5. Install dependencies**

```bash
py -m pip install -r requirements.txt
```

**6. Run the application**

```bash
py app.py
```

Open your browser and visit:

`http://127.0.0.1:5000`

## Database

Worldkeeper uses SQLite for local data storage.

- `records` – Stores characters, locations, creatures, items, quests, and skills.
- `relationships` – Stores connections between records.

The database is automatically created and populated with starter data when the application runs for the first time.

Each local installation has its own database.

## Project Structure

```text
Worldkeeper/
├── app.py
├── requirements.txt
├── README.md
├── static/
│   ├── app.js
│   └── styles.css
└── templates/
    └── index.html
```

## Future Plans

- User accounts and multiple world profiles
- Character and creature image uploads
- More detailed relationship options
- Additional customization
- Cloud hosting and shared access



---
