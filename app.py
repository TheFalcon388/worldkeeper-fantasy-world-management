from flask import Flask, render_template, request, jsonify, send_file
import sqlite3, json, io
from pathlib import Path
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parent
DB=ROOT/'worldkeeper.db'
app=Flask(__name__)
CATS=['characters','locations','creatures','items','quests','skills']

def stamp(): return datetime.now(timezone.utc).isoformat(timespec='seconds')
def conn():
    c=sqlite3.connect(DB); c.row_factory=sqlite3.Row; c.execute('PRAGMA foreign_keys=ON'); return c

def init_db():
    with conn() as c:
        c.executescript('''CREATE TABLE IF NOT EXISTS records(
          id INTEGER PRIMARY KEY AUTOINCREMENT, category TEXT NOT NULL CHECK(category IN ('characters','locations','creatures','items','quests','skills')),
          name TEXT NOT NULL COLLATE NOCASE, subtype TEXT DEFAULT '', description TEXT DEFAULT '', attributes TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS relationships(
          id INTEGER PRIMARY KEY AUTOINCREMENT, source_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE,
          target_id INTEGER NOT NULL REFERENCES records(id) ON DELETE CASCADE, relationship TEXT NOT NULL DEFAULT 'related',
          UNIQUE(source_id,target_id,relationship), CHECK(source_id<>target_id));
          CREATE INDEX IF NOT EXISTS idx_category_name ON records(category,name);
          CREATE INDEX IF NOT EXISTS idx_rel_source ON relationships(source_id);''')
        if c.execute('SELECT COUNT(*) FROM records').fetchone()[0]==0: seed(c)

def seed(c):
    rows=[
    ('characters','Vivian','Person','Pet shop keeper',{'age':'54','role':'Pet shop keeper','location':"Vivian's Pet Shop"}),
    ('characters','Stina','Person','Inn owner',{'age':'55','role':'Inn owner','location':'The Hearth & Thistle'}),
    ('characters','Thorne','Person','Wizard',{'age':'99','role':'Wizard','location':'Lakeside Hut'}),
    ('characters','Madox','Person','Magician',{'age':'76','role':'Magician','location':'Briar Glen'}),
    ('characters','Master Steg','Person','Warrior mentor',{'age':'65','role':'Warrior mentor','location':'Forge of the Blade'}),
    ('locations','Briar Glen','Settlement','A quiet village with its own stories.',{}),
    ('locations',"Vivian's Pet Shop",'Shop','A shop for unusual and magical companions.',{}),
    ('locations','The Hearth & Thistle','Inn','A welcoming inn for travelers.',{}),
    ('locations','Forge of the Blade','Workshop','A place to train and craft weapons.',{}),
    ('locations','Lakeside Hut','Home','A secluded hut beside the lake.',{}),
    ('creatures','Mossfox','Forest creature','A small moss-covered fox with bright eyes.',{'habitat':'Briar Glen'}),
    ('items','Moonleaf','Herbal item','A rare leaf with a faint silver glow.',{'rarity':'Uncommon','owner':'Vivian'}),
    ('quests','Meet the Townspeople','Introduction','Get to know the people of Briar Glen.',{'status':'Not Started'}),
    ('skills','Combat','Ability','Training in defensive and offensive techniques.',{'category':'Physical'}),
    ('skills','Creature Care','Ability','Understanding and caring for magical creatures.',{'category':'Craft'}),
    ('skills','Knowledge','Ability','Researching lore, history, and magical subjects.',{'category':'Mental'})]
    ids={}
    for cat,n,t,d,a in rows:
        cur=c.execute('INSERT INTO records(category,name,subtype,description,attributes,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',(cat,n,t,d,json.dumps(a),stamp(),stamp())); ids[n]=cur.lastrowid
    links=[('Vivian',"Vivian's Pet Shop",'works at'),('Stina','The Hearth & Thistle','runs'),('Thorne','Lakeside Hut','lives at'),('Madox','Briar Glen','lives in'),('Master Steg','Forge of the Blade','teaches at'),('Vivian','Stina','knows'),('Thorne','Madox','knows'),('Mossfox','Briar Glen','lives in'),('Moonleaf','Vivian','owned by'),('Meet the Townspeople','Vivian','features'),('Meet the Townspeople','Stina','features'),('Meet the Townspeople','Thorne','features')]
    for a,b,r in links: c.execute('INSERT OR IGNORE INTO relationships(source_id,target_id,relationship) VALUES(?,?,?)',(ids[a],ids[b],r))

def item(c,row):
    x=dict(row); x['attributes']=json.loads(x.pop('attributes') or '{}')
    x['relationships']=[dict(z) for z in c.execute('SELECT r.id,r.category,r.name,rel.relationship FROM relationships rel JOIN records r ON r.id=rel.target_id WHERE rel.source_id=? ORDER BY r.name',(x['id'],))]
    return x

def valid(d):
    if not isinstance(d,dict) or d.get('category') not in CATS: return 'Choose a valid category.'
    if not str(d.get('name','')).strip() or len(str(d.get('name','')).strip())>100: return 'A name is required (100 characters maximum).'
    if not isinstance(d.get('attributes',{}),dict) or not isinstance(d.get('relationships',[]),list): return 'Record details or relationships are invalid.'
    return None

def save_links(c,rid,rels):
    for x in rels:
        try: tid=int(x.get('target_id'))
        except (ValueError,TypeError): continue
        if tid!=rid and c.execute('SELECT id FROM records WHERE id=?',(tid,)).fetchone():
            c.execute('INSERT OR IGNORE INTO relationships(source_id,target_id,relationship) VALUES(?,?,?)',(rid,tid,str(x.get('relationship','related'))[:60] or 'related'))

@app.get('/')
def home(): return render_template('index.html')
@app.get('/api/summary')
def summary():
    with conn() as c:
        counts={k:c.execute('SELECT COUNT(*) FROM records WHERE category=?',(k,)).fetchone()[0] for k in CATS}
        recent=[item(c,r) for r in c.execute('SELECT * FROM records ORDER BY created_at DESC,id DESC LIMIT 6')]
        return jsonify(counts=counts,total=sum(counts.values()),recent=recent)
@app.get('/api/records')
def records():
    cat=request.args.get('category'); q=request.args.get('q','').strip()
    if cat and cat not in CATS:return jsonify(error='Unknown category'),400
    sql='SELECT * FROM records WHERE 1=1'; args=[]
    if cat:sql+=' AND category=?';args.append(cat)
    if q:
        sql+=' AND (name LIKE ? OR subtype LIKE ? OR description LIKE ? OR attributes LIKE ?)';args += [f'%{q}%']*4
    with conn() as c:return jsonify([item(c,r) for r in c.execute(sql+' ORDER BY name COLLATE NOCASE',args)])
@app.get('/api/records/<int:rid>')
def detail(rid):
    with conn() as c:
        r=c.execute('SELECT * FROM records WHERE id=?',(rid,)).fetchone()
        if not r:return jsonify(error='Record not found'),404
        x=item(c,r);x['also_related_to']=[dict(z) for z in c.execute('SELECT r.id,r.category,r.name,rel.relationship FROM relationships rel JOIN records r ON r.id=rel.source_id WHERE rel.target_id=?',(rid,))]
        return jsonify(x)
@app.post('/api/records')
def create():
    d=request.get_json(silent=True) or {}; e=valid(d)
    if e:return jsonify(error=e),400
    with conn() as c:
        try:
            t=stamp();cur=c.execute('INSERT INTO records(category,name,subtype,description,attributes,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',(d['category'],d['name'].strip(),d.get('subtype',''),d.get('description',''),json.dumps(d.get('attributes',{})),t,t));save_links(c,cur.lastrowid,d.get('relationships',[]));return jsonify(id=cur.lastrowid),201
        except sqlite3.IntegrityError:return jsonify(error='Could not save this record. Check its details.'),400
@app.put('/api/records/<int:rid>')
def update(rid):
    d=request.get_json(silent=True) or {};e=valid(d)
    if e:return jsonify(error=e),400
    with conn() as c:
        if not c.execute('SELECT id FROM records WHERE id=?',(rid,)).fetchone():return jsonify(error='Record not found'),404
        try:
            c.execute('UPDATE records SET category=?,name=?,subtype=?,description=?,attributes=?,updated_at=? WHERE id=?',(d['category'],d['name'].strip(),d.get('subtype',''),d.get('description',''),json.dumps(d.get('attributes',{})),stamp(),rid));c.execute('DELETE FROM relationships WHERE source_id=?',(rid,));save_links(c,rid,d.get('relationships',[]));return jsonify(message='Updated')
        except sqlite3.IntegrityError:return jsonify(error='Could not update relationships.'),400
@app.delete('/api/records/<int:rid>')
def delete(rid):
    with conn() as c:
        cur=c.execute('DELETE FROM records WHERE id=?',(rid,))
        if not cur.rowcount:return jsonify(error='Record not found'),404
        return jsonify(message='Deleted')
@app.get('/api/export')
def export():
    with conn() as c:
        out=[]
        for r in c.execute('SELECT * FROM records ORDER BY id'):
            x=dict(r);x['attributes']=json.loads(x['attributes']);x['relationships']=[dict(z) for z in c.execute('SELECT target_id,relationship FROM relationships WHERE source_id=?',(x['id'],))];out.append(x)
    payload={'format':'worldkeeper-sqlite-v1','records':out,'exported_at':stamp()}
    return send_file(io.BytesIO(json.dumps(payload,indent=2).encode()),mimetype='application/json',as_attachment=True,download_name='worldkeeper-backup.json')
@app.post('/api/import')
def import_backup():
    d=request.get_json(silent=True) or {}; rows=d.get('records')
    if not isinstance(rows,list) or len(rows)>5000:return jsonify(error='Backup must contain a records list (maximum 5,000).'),400
    for r in rows:
        if not isinstance(r,dict) or valid({'category':r.get('category'),'name':r.get('name'),'attributes':r.get('attributes',{}),'relationships':r.get('relationships',[]) }):return jsonify(error='Import stopped: a record has invalid fields.'),400
    with conn() as c:
        try:
            c.execute('DELETE FROM relationships');c.execute('DELETE FROM records');ids={}
            for r in rows:
                cur=c.execute('INSERT INTO records(category,name,subtype,description,attributes,created_at,updated_at) VALUES(?,?,?,?,?,?,?)',(r['category'],r['name'].strip(),r.get('subtype',''),r.get('description',''),json.dumps(r.get('attributes',{})),r.get('created_at') or stamp(),stamp()));ids[r.get('id')]=cur.lastrowid
            for r in rows:
                for rel in r.get('relationships',[]):
                    if ids.get(r.get('id')) and ids.get(rel.get('target_id')):c.execute('INSERT OR IGNORE INTO relationships(source_id,target_id,relationship) VALUES(?,?,?)',(ids[r['id']],ids[rel['target_id']],rel.get('relationship','related')))
        except Exception:
            c.rollback();return jsonify(error='Import failed; database transaction was rolled back.'),400
    return jsonify(message=f'Imported {len(rows)} records.')

if __name__=='__main__':
    init_db();print('Worldkeeper: http://127.0.0.1:5000');app.run(host='127.0.0.1',port=5000,debug=False)
