// Lightweight CSV parser (handles quoted values)
function parseCSV(text){
  const lines = text.split(/\r?\n/).filter(Boolean);
  const rows = [];
  for(const line of lines){
    const cells = [];
    let cur = '';
    let inQuotes = false;
    for(let i=0;i<line.length;i++){
      const ch = line[i];
      if(ch === '"'){
        if(inQuotes && line[i+1] === '"'){ cur += '"'; i++; }
        else inQuotes = !inQuotes;
        continue;
      }
      if(ch === ',' && !inQuotes){ cells.push(cur); cur = ''; continue; }
      cur += ch;
    }
    cells.push(cur);
    rows.push(cells);
  }
  const header = rows.shift().map(h => h.trim());
  return rows.map(r => Object.fromEntries(r.map((v,i)=>[header[i],v])));
}

async function loadCSV(){
  const res = await fetch('roster_info.csv');
  const txt = await res.text();
  return parseCSV(txt);
}

function uniqSorted(arr){ return Array.from(new Set(arr)).sort((a,b)=>+a - +b); }

function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text!==undefined) e.textContent = text; return e; }

function renderRoster(data, week){
  const filtered = data.filter(r => +r.week === +week);
  const sections = {
    'Offense': filtered.filter(r=>r.full_position === 'Offense'),
    'Defense': filtered.filter(r=>r.full_position === 'Defense'),
    'Special Teams': filtered.filter(r=>r.full_position === 'Special Teams')
  };

  for(const key of Object.keys(sections)){
    const container = document.querySelector(`.grid[data-section="${key}"]`);
    container.innerHTML = '';
    const players = sections[key];
    if(players.length === 0){ container.appendChild(el('div','empty','No players for this week')); continue; }
    players.sort((a,b)=> (a.jersey_number - b.jersey_number) || a.player_name.localeCompare(b.player_name));
    for(const p of players){
      const card = el('div','card');
      const img = document.createElement('img'); img.className='headshot'; img.src = p.headshot_url || '';
      img.alt = p.player_name;
      img.onerror = () => { img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="100%" height="100%" fill="%23090909"/><text x="50%" y="50%" fill="%23bbb" font-size="10" font-family="Arial" dominant-baseline="middle" text-anchor="middle">No+Img</text></svg>' }

      const meta = el('div','meta');
      meta.appendChild(el('div','name',p.player_name));
      meta.appendChild(el('div','pos',p.position));
      const num = el('div','num',p.jersey_number);
      card.appendChild(img);
      card.appendChild(meta);
      card.appendChild(num);
      container.appendChild(card);
    }
  }
}

document.addEventListener('DOMContentLoaded', async ()=>{
  const data = await loadCSV();
  const weeks = uniqSorted(data.map(d=>d.week));
  const sel = document.getElementById('weekSelect');
  sel.appendChild(new Option('Choose week',''));
  for(const w of weeks) sel.appendChild(new Option(w,w));

  sel.addEventListener('change', ()=>{
    if(!sel.value) return;
    renderRoster(data, sel.value);
  });

  // auto-select current week if available (pick highest)
  if(weeks.length) { sel.value = weeks[0]; renderRoster(data, sel.value); }
});
