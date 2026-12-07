
/* =========================================
   WORLDKEEPER - MAIN JAVASCRIPT
   ========================================= */

// Available database categories and their display icons.
const CATS = [
    'characters',
    'locations',
    'creatures',
    'items',
    'quests',
    'skills'
];

const ICON = {
    characters: '♙',
    locations: '⌖',
    creatures: '♧',
    items: '◇',
    quests: '▤',
    skills: '✦'
};

// Application state.
let view = 'dashboard';
let query = '';
let editing = null;

// Helper functions for working with page elements and text.
const $ = id => document.getElementById(id);

const title = s => s[0].toUpperCase() + s.slice(1);

// Escape special HTML characters before displaying record data.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
}[c]));


/* =========================================
   API AND NOTIFICATION FUNCTIONS
   ========================================= */

// Send requests to the Flask backend.
async function api(url, opt = {}) {
    let r = await fetch(url, {
        headers: {
            'Content-Type': 'application/json'
        },
        ...opt
    });

    let d = await r.json();

    if (!r.ok) {
        throw Error(d.error || 'Request failed');
    }

    return d;
}

// Display a temporary notification message.
function toast(s) {
    $('toast').textContent = s;
    $('toast').classList.add('show');

    clearTimeout(toast.t);

    toast.t = setTimeout(() => {
        $('toast').classList.remove('show');
    }, 2500);
}


/* =========================================
   NAVIGATION AND PAGE REFRESH
   ========================================= */

// Load the dashboard or selected category.
async function refresh() {
    let s = await api('/api/summary');

    // Build the category navigation buttons.
    $('nav').innerHTML = CATS.map(c => `
        <button class="nav ${view === c ? 'active' : ''}"
                data-view="${c}">
            ${ICON[c]}　${title(c)}
            <b>${s.counts[c]}</b>
        </button>
    `).join('');

    // Update the active navigation button.
    document.querySelector('[data-view="dashboard"]')
        .classList.toggle('active', view === 'dashboard');

    // Update the page heading.
    $('page-title').textContent =
        view === 'dashboard' ? 'Overview' : title(view);

    // Display the selected page.
    if (view === 'dashboard') {
        dashboard(s);
    } else {
        catalog();
    }
}


/* =========================================
   DASHBOARD
   ========================================= */

// Display the main dashboard and record statistics.
async function dashboard(s) {
    $('content').innerHTML = `
        <section class="hero">

            <small>THE WORLD IS YOURS TO BUILD</small>

            <h2>
                Every story starts<br>somewhere.
            </h2>

            <p>
                Keep your characters, places, creatures, quests,
                and ideas connected in one living archive.
            </p>

            <button class="cream" id="hero-add">
                ＋ Create your first entry
            </button>

        </section>

        <div class="section-head">
            <div>
                <small class="eyebrow">AT A GLANCE</small>
                <h2>Your world, so far</h2>
            </div>

            <span>${s.total} total records</span>
        </div>

        <!-- Category record counts -->
        <div class="stats">
            ${CATS.map(c => `
                <button class="stat" data-view="${c}">
                    <i>${ICON[c]}</i>
                    <b>${s.counts[c]}</b>
                    <small>${title(c)}</small>
                    <em>Explore →</em>
                </button>
            `).join('')}
        </div>

        <!-- Recently added records -->
        <div class="section-head">
            <div>
                <small class="eyebrow">LATEST ADDITIONS</small>
                <h2>Recently added</h2>
            </div>
        </div>

        <div class="recent">
            ${s.recent.map(r => `
                <button class="recent-row" data-open="${r.id}">
                    <i>${ICON[r.category]}</i>

                    <span>
                        <b>${esc(r.name)}</b>
                        <small>
                            ${title(r.category)} · ${esc(r.subtype || 'Entry')}
                        </small>
                    </span>

                    <time>
                        ${new Date(r.created_at).toLocaleDateString()}
                    </time>

                    →
                </button>
            `).join('') || `
                <p class="empty">
                    Your world is waiting. Add a record to begin.
                </p>
            `}
        </div>
    `;

    // Open the new record form from the dashboard.
    $('hero-add').onclick = () => form();
}


/* =========================================
   CATEGORY CATALOG
   ========================================= */

// Display records belonging to the selected category.
async function catalog() {

    let rows = await api('/api/records?' + new URLSearchParams({
        category: view,
        q: query
    }));

    $('content').innerHTML = `
        <div class="intro">

            <div>
                <small class="eyebrow">
                    WORLD DATABASE / ${view.toUpperCase()}
                </small>

                <h2>${title(view)}</h2>

                <p>
                    Browse, search, and manage the ${view} in your world.
                </p>
            </div>

            <button class="primary" id="cat-add">
                ＋ Add ${view.slice(0, -1)}
            </button>

        </div>

        <!-- Search bar and record count -->
        <div class="toolbar">

            <input
                id="search"
                placeholder="Search by name or details..."
                value="${esc(query)}"
            >

            <span>${rows.length} records</span>

        </div>

        <!-- Record cards -->
        <div class="cards">

            ${rows.map(r => `
                <article class="card">

                    <div class="card-top">
                        <i>${ICON[r.category]}</i>
                        <small>${esc(r.subtype || title(r.category))}</small>
                    </div>

                    <h3>${esc(r.name)}</h3>

                    <p>
                        ${esc(r.description || 'No description has been added yet.')}
                    </p>

                    <!-- Connected record shortcuts -->
                    <div class="chips">
                        ${r.relationships.slice(0, 3).map(x => `
                            <button data-open="${x.id}">
                                ${esc(x.name)}
                            </button>
                        `).join('')}
                    </div>

                    <!-- Record actions -->
                    <div class="card-foot">

                        <button class="link" data-open="${r.id}">
                            View details →
                        </button>

                        <span>
                            <button class="mini" data-edit="${r.id}">
                                ✎
                            </button>

                            <button class="mini" data-delete="${r.id}">
                                ×
                            </button>
                        </span>

                    </div>
                </article>
            `).join('') || `
                <p class="empty">
                    No records found. Try another search or add an entry.
                </p>
            `}

        </div>
    `;

    // Open the add-record form for this category.
    $('cat-add').onclick = () => form(null, view);

    // Update the catalog when the search changes.
    $('search').oninput = e => {
        query = e.target.value;
        catalog();
    };
}


/* =========================================
   RECORD DETAILS
   ========================================= */

// Display an individual record and its connections.
async function detail(id) {

    let r = await api('/api/records/' + id);

    // Format additional record attributes.
    let attrs = Object.entries(r.attributes)
        .filter(([k, v]) => v !== '')
        .map(([k, v]) => `
            <div class="detail-field">
                <small>${esc(title(k))}</small>
                <b>${esc(v)}</b>
            </div>
        `).join('');

    // Include both outgoing and incoming connections.
    let rels = [
        ...r.relationships,
        ...r.also_related_to
    ];

    $('content').innerHTML = `
        <button class="link" id="back">
            ← Back to ${title(r.category)}
        </button>

        <div class="detail">

            <!-- Main record information -->
            <section class="detail-main">

                <i>${ICON[r.category]}</i>

                <small class="eyebrow">
                    ${r.category.toUpperCase()} / ${esc(r.subtype)}
                </small>

                <h2>${esc(r.name)}</h2>

                <p>${esc(r.description)}</p>

                <button class="primary" data-edit="${r.id}">
                    Edit record
                </button>

                <button class="secondary" data-delete="${r.id}">
                    Delete
                </button>

                <div class="dates">
                    Created ${new Date(r.created_at).toLocaleDateString()}
                    ·
                    Updated ${new Date(r.updated_at).toLocaleDateString()}
                </div>

            </section>

            <!-- Additional details and connected records -->
            <aside class="detail-side">

                <small class="eyebrow">RECORD DETAILS</small>

                ${attrs || '<p>No extra details.</p>'}

                <small class="eyebrow">CONNECTED RECORDS</small>

                ${rels.map(x => `
                    <button class="connected" data-open="${x.id}">
                        ${ICON[x.category]}　${esc(x.name)}
                        <small>${esc(x.relationship)}</small>
                        →
                    </button>
                `).join('') || '<p>No connections yet.</p>'}

            </aside>

        </div>
    `;

    // Return to the record's category.
    $('back').onclick = () => {
        view = r.category;
        refresh();
    };
}


/* =========================================
   ADD AND EDIT RECORD FORM
   ========================================= */

// Open the form for creating or editing a record.
async function form(id = null, cat = view === 'dashboard' ? 'characters' : view) {

    editing = id;

    // Load existing record information when editing.
    let old = id ? await api('/api/records/' + id) : null;

    // Load available records for relationship selection.
    let all = await api('/api/records');

    $('modal').classList.remove('hidden');

    $('modal-title').textContent =
        old ? 'Edit record' : 'Add a record';

    // Populate the category dropdown.
    $('category').innerHTML = CATS.map(c => `
        <option value="${c}">${title(c)}</option>
    `).join('');

    $('category').value = old?.category || cat;

    // Populate the form fields.
    $('name').value = old?.name || '';
    $('subtype').value = old?.subtype || '';
    $('description').value = old?.description || '';

    let a = old?.attributes || {};

    $('age').value = a.age || '';
    $('role').value = a.role || a.rarity || '';
    $('location').value = a.location || a.habitat || '';
    $('status').value = a.status || a.category || '';

    // Display available records as relationship checkboxes.
    $('relations').innerHTML = all
        .filter(x => x.id !== id)
        .map(x => `
            <label>
                <input
                    type="checkbox"
                    value="${x.id}"
                    ${(old?.relationships || []).some(y => y.id === x.id) ? 'checked' : ''}
                >

                ${esc(x.name)}

                <small>${title(x.category)}</small>
            </label>
        `).join('') || `
            <small>Add records first to connect them.</small>
        `;
}


// Close the modal and reset the form.
function close() {
    $('modal').classList.add('hidden');
    $('form').reset();
    editing = null;
}


/* =========================================
   FORM SUBMISSION
   ========================================= */

// Save a new record or update an existing record.
$('form').onsubmit = async e => {

    e.preventDefault();

    // Collect additional record attributes.
    let attrs = {};

    [
        ['age', $('age').value],
        ['role', $('role').value],
        ['location', $('location').value],
        ['status', $('status').value]
    ].forEach(([k, v]) => {
        if (v.trim()) {
            attrs[k] = v.trim();
        }
    });

    // Build the record information sent to Flask.
    let payload = {
        category: $('category').value,
        name: $('name').value.trim(),
        subtype: $('subtype').value.trim(),
        description: $('description').value.trim(),
        attributes: attrs,

        // Collect selected record relationships.
        relationships: [
            ...$('relations').querySelectorAll('input:checked')
        ].map(x => ({
            target_id: +x.value,
            relationship: 'related'
        }))
    };

    try {

        let was = !!editing;

        // Send the appropriate create or update request.
        await api(
            was ? '/api/records/' + editing : '/api/records',
            {
                method: was ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            }
        );

        close();

        await refresh();

        toast(was ? 'Record updated' : 'Record added');

    } catch (err) {
        toast(err.message);
    }
};


/* =========================================
   DELETE RECORD
   ========================================= */

// Confirm and delete a selected record.
async function remove(id) {

    let r = await api('/api/records/' + id);

    if (!confirm(
        `Delete "${r.name}"? Its connections will also be removed. This cannot be undone.`
    )) {
        return;
    }

    await api('/api/records/' + id, {
        method: 'DELETE'
    });

    await refresh();

    toast('Record deleted');
}


/* =========================================
   GLOBAL EVENT LISTENERS
   ========================================= */

// Handle navigation, record opening, editing, and deletion.
document.addEventListener('click', async e => {

    let v = e.target.closest('[data-view]');
    let o = e.target.closest('[data-open]');
    let ed = e.target.closest('[data-edit]');
    let del = e.target.closest('[data-delete]');

    try {

        if (v) {

            // Change the current category.
            view = v.dataset.view;
            query = '';

            refresh();

        } else if (o) {

            // Open a record's detail page.
            detail(o.dataset.open);

        } else if (ed) {

            // Open the edit form.
            form(+ed.dataset.edit);

        } else if (del) {

            // Delete the selected record.
            remove(+del.dataset.delete);
        }

    } catch (err) {
        toast(err.message);
    }
});


/* =========================================
   MAIN BUTTON AND MODAL EVENTS
   ========================================= */

// Open the add-record form.
$('add').onclick = () => form();

// Close the modal using either button.
$('close').onclick = $('cancel').onclick = close;

// Close the modal when clicking outside its content.
$('modal').onclick = e => {
    if (e.target == $('modal')) {
        close();
    }
};


/* =========================================
   IMPORT DATABASE BACKUP
   ========================================= */

// Read and import a JSON backup file.
$('import-file').onchange = async e => {

    let f = e.target.files[0];

    if (!f) {
        return;
    }

    try {

        let d = JSON.parse(await f.text());

        // Warn before replacing the current database.
        if (!confirm(
            'Import replaces the current database. Export a backup first if you need to keep it. Continue?'
        )) {
            return;
        }

        let r = await api('/api/import', {
            method: 'POST',
            body: JSON.stringify(d)
        });

        // Return to the dashboard after importing.
        view = 'dashboard';
        query = '';

        await refresh();

        toast(r.message);

    } catch (err) {
        toast(err.message);

    } finally {
        // Allow the same file to be selected again.
        e.target.value = '';
    }
};


/* =========================================
   INITIAL APPLICATION LOAD
   ========================================= */

// Load the dashboard when the application starts.
refresh().catch(e => toast(e.message));
