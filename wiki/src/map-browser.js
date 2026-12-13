(() => {
  const root = document.getElementById('classic-map-browser');
  const data = JSON.parse(document.getElementById('map-public-data').textContent);
  const math = window.NexiaMapMath;
  const get = selector => root.querySelector(selector);
  const canvas = get('[data-map-canvas]');
  const mini = get('[data-map-mini]');
  const context = canvas.getContext('2d');
  const miniContext = mini.getContext('2d');
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const featured = [
    {mapId:1001,title:'Buya'},
    {mapId:2000,title:'Kugnae'},
    {mapId:5000,title:'Hutan Belantara'},
    {mapId:2500,title:'Nagnang'},
    {mapId:3800,title:'Kaming'},
    {mapId:6010,title:'Kota Jepang'},
    {mapId:3001,title:'Mistik Nexia'},
    {mapId:8000,title:'Mistik Nexia II'},
    {mapId:4000,title:'Artic Land'},
    {mapId:4001,title:'Jalur Utara'},
    {mapId:30401,title:'Padang Nan Luas'}
  ];
  const areaIcons = {1001:'🏯',2000:'🏰',5000:'🌳',2500:'⛩️',3800:'🏕️',6010:'🌸',3001:'🌀',8000:'🔮',4000:'❄️',4001:'🧭',30401:'🌾'};
  const japanAreas = [
    {mapId:6010,name:'Kota Jepang',icon:'🌸'},
    {mapId:6011,name:'Ruang Roh Iga Ninja',icon:'👻'},
    {mapId:6012,name:'Ruang Botol Iga Ninja',icon:'🧪'},
    {mapId:6013,name:'Ruang Iblis Iga Ninja',icon:'👹'},
    {mapId:6014,name:'Ruang Bunga Iga Ninja',icon:'🌸'},
    {mapId:6015,name:'Ruang Buas Iga Ninja',icon:'🐾'},
    {mapId:6002,name:'Pelabuhan',icon:'⛵'},
    {mapId:6001,name:'Pantai Barat Jepang',icon:'🌅'},
    {mapId:6003,name:'Pantai Timur Jepang',icon:'🌊'},
    {mapId:6006,name:'Hutan Jepang',icon:'🌲'},
    {mapId:6100,name:'Istana Naga',icon:'🐉'},
    {mapId:6101,name:'Kamar Raja Naga',icon:'👑'},
    {mapId:6111,name:'Gua Pangeran Cheongui',icon:'⚔️'},
    {mapId:6121,name:'Gua Jenderal Ubur-Ubur',icon:'💧'},
    {mapId:6131,name:'Gua Jenderal Ikan Buntal',icon:'🐡'},
    {mapId:6141,name:'Gua Jenderal Putri Duyung',icon:'🧜'},
    {mapId:6151,name:'Gua Jenderal Gurita',icon:'🐙'},
    {mapId:6161,name:'Gua Jenderal Kuda Laut',icon:'🌊'},
    {mapId:6171,name:'Gua Jenderal Kepiting',icon:'🦀'},
    {mapId:6181,name:'Gua Jenderal Hiu',icon:'🦈'}
  ];
  const mapsById = new Map(data.maps.map(row => [row.mapId,row]));
  const title = row => featured.find(area => area.mapId === row.mapId)?.title || row.name;
  const destinationTitle = portal => portal.options ? portal.name : (mapsById.has(portal.mapId) ? title(mapsById.get(portal.mapId)) : portal.name);
  const trail = [];
  const state = {
    key:'buya', selected:null, portal:null, portalQuery:'', portalPage:0,
    grid:false, markers:true, npcs:true, libraryQuery:'', libraryPage:0
  };
  let view = {width:800,height:530,zoom:.1,x:0,y:0};
  let dpr = 1;
  let drag = null;
  let pending = false;
  let active = false;
  let requestedPoint = null;
  const overview = new Map();
  const tiles = new Map();
  const map = () => data.maps.find(row => row.key === state.key);

  function schedule() {
    if (pending) {
      return;
    }
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      if (active) {
        draw();
      }
    });
  }

  function picture(url, store) {
    if (!store.has(url)) {
      const entry = {image:new Image(),ready:false,time:performance.now()};
      store.set(url,entry);
      entry.image.onload = () => {
        entry.ready = true;
        if (store.get(url) === entry) {
          schedule();
        }
      };
      entry.image.onerror = () => {
        entry.failed = true;
        if (url === map().overview) {
          get('[data-map-error]').textContent = 'Gambar map gagal dimuat. Periksa folder aset Wiki.';
        }
      };
      entry.image.src = url;
    }
    const entry = store.get(url);
    entry.time = performance.now();
    return entry;
  }

  function resize(reset = false) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      return;
    }
    view.width = rect.width;
    view.height = rect.height;
    dpr = Math.min(2,devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    if (reset) {
      view.zoom = math.fit(map(),view.width,view.height);
      view.x = map().width / 2;
      view.y = map().height / 2;
    }
    math.clamp(view,map());
    schedule();
  }

  function setZoom(zoom, anchor = {x:view.width / 2,y:view.height / 2}) {
    const fit = math.fit(map(),view.width,view.height);
    view = math.zoomAt(view,Math.max(fit,Math.min(4,zoom)),anchor);
    math.clamp(view,map());
    get('[data-map-choice]').hidden = true;
    schedule();
  }

  function showPoint(x,y,portal = null,focus = false) {
    state.selected = {x,y};
    state.portal = portal;
    get('[data-map-x]').value = x;
    get('[data-map-y]').value = y;
    get('[data-map-selected]').textContent = 'X '+x+' · Y '+y+(portal ? ' · '+destinationTitle(portal) : '');
    get('[data-map-error]').textContent = '';
    get('[data-map-destination]').innerHTML = portal
      ? '<strong>🚪 '+escape(destinationTitle(portal))+'</strong>'+(portal.options ? '<p>Pilih jalur goa. Syarat masuk tetap berlaku dalam game.</p><button type="button" data-map-open-choice>🧭 Pilih tujuan</button>' : '<br>Tujuan: X '+portal.toX+' · Y '+portal.toY+npcDescription(portal)+'<button type="button" data-map-go-destination>🗺️ Lihat Peta →</button>')
      : '';
    if (focus) {
      view.x = (x + .5) * map().cell;
      view.y = (y + .5) * map().cell;
      view.zoom = Math.max(.5,view.zoom);
      math.clamp(view,map());
    }
    renderChoice(portal);
    schedule();
  }

  function renderChoice(portal) {
    const panel = get('[data-map-choice]');
    panel.hidden = !portal;
    get('[data-map-tooltip]').hidden = true;
    if (!portal) {
      return;
    }
    const choices = portal.options
      ? portal.options.map((option,index) => '<button type="button" data-map-route="'+index+'"'+(option.available === false ? ' disabled' : '')+'>'+escape(option.icon || '🚪')+' '+escape(option.name)+(option.available === false ? ' · 🔒' : ' →')+'</button>'+(option.note ? '<small>'+escape(option.note)+'</small>' : '')).join('')
      : (portal.note ? '<small>'+escape(portal.note)+'</small>' : '')+'<button type="button" data-map-go-destination>🗺️ Lihat Peta →</button>';
    panel.innerHTML = '<button type="button" class="mp-choice-close" data-map-close-choice aria-label="Tutup pilihan portal">×</button><strong>'+escape(portal.icon || '🚪')+' '+escape(destinationTitle(portal))+'</strong><span>Portal · X '+portal.x+' · Y '+portal.y+'</span>'+choices;
    positionChoice();
  }

  function positionChoice() {
    const panel = get('[data-map-choice]');
    if (panel.hidden || !state.portal) {
      return;
    }
    const point = pointScreen(state.portal);
    const width = panel.offsetWidth || 230;
    const height = panel.offsetHeight || (state.portal.options ? 275 : 145);
    const left = point.x + 14 + width <= view.width - 8 ? point.x + 14 : point.x - width - 14;
    const top = point.y + 14 + height <= view.height - 8 ? point.y + 14 : point.y - height - 14;
    panel.style.left = Math.max(8,Math.min(left,view.width - width - 8))+'px';
    panel.style.top = Math.max(8,Math.min(top,view.height - height - 8))+'px';
  }

  function followPortal(destination = state.portal) {
    if (destination?.available === false || destination?.options) {
      return;
    }
    const target = destination ? mapsById.get(destination.mapId) : null;
    if (!target) {
      return;
    }
    trail.push({key:state.key,view:{...view},selected:state.selected && {...state.selected}});
    changeMap(target.key);
    showPoint(destination.toX,destination.toY,null,true);
  }

  function goBack() {
    const previous = trail.pop();
    if (!previous) {
      return;
    }
    changeMap(previous.key);
    view = {...view,x:previous.view.x,y:previous.view.y,zoom:previous.view.zoom};
    math.clamp(view,map());
    if (previous.selected) {
      showPoint(previous.selected.x,previous.selected.y);
    }
    schedule();
  }

  function portalRows() {
    const query = state.portalQuery.toLowerCase().trim();
    return map().portals.map((row,index) => ({...row,index})).filter(row => {
      return (destinationTitle(row)+' '+row.x+' '+row.y).toLowerCase().includes(query);
    });
  }

  function renderPortals() {
    const rows = portalRows();
    const pages = Math.max(1,Math.ceil(rows.length / 6));
    state.portalPage = Math.max(0,Math.min(state.portalPage,pages - 1));
    get('[data-map-portal-count]').textContent = map().portals.length+' pintu';
    get('[data-map-portals]').innerHTML = rows.slice(state.portalPage * 6,state.portalPage * 6 + 6).map(row => {
      return '<button type="button" class="mp-portal-button" data-map-portal="'+row.index+'">'+escape(row.icon || '🚪')+' '+escape(destinationTitle(row))+'<small>📍 X '+row.x+' · Y '+row.y+'</small></button>';
    }).join('') || '<p class="mp-note">Tidak ada portal yang cocok.</p>';
    get('[data-map-portal-page]').textContent = (state.portalPage + 1)+' / '+pages;
    get('[data-map-portal-prev]').disabled = state.portalPage === 0;
    get('[data-map-portal-next]').disabled = state.portalPage >= pages - 1;
  }

  function libraryRows() {
    const query = state.libraryQuery.toLocaleLowerCase('id').trim();
    return featured.map(area => mapsById.get(area.mapId)).filter(Boolean).filter(row => {
      return (title(row)+' '+row.name).toLocaleLowerCase('id').includes(query);
    });
  }

  function renderLibrary() {
    const rows = libraryRows();
    const pages = Math.max(1,Math.ceil(rows.length / 12));
    state.libraryPage = Math.max(0,Math.min(state.libraryPage,pages - 1));
    get('[data-map-library-count]').textContent = rows.length+' map';
    get('[data-map-library]').innerHTML = rows.slice(state.libraryPage * 12,state.libraryPage * 12 + 12).map(row => {
      return '<button type="button" data-map-city="'+row.key+'" aria-pressed="'+(row.key === state.key)+'"><span class="mp-area-icon" aria-hidden="true">'+areaIcons[row.mapId]+'</span><strong>'+escape(title(row))+'</strong></button>';
    }).join('') || '<p>Tidak ada map yang cocok.</p>';
    get('[data-map-library-page]').textContent = (state.libraryPage + 1)+' / '+pages;
    get('[data-map-library-prev]').disabled = state.libraryPage === 0;
    get('[data-map-library-next]').disabled = state.libraryPage >= pages - 1;
    get('[data-map-library-pages]').hidden = pages <= 1;
  }

  function renderRegion() {
    const id = map().mapId;
    const japan = (id >= 6001 && id <= 6020) || (id >= 6100 && id <= 6190);
    get('[data-map-region]').hidden = !japan;
    get('[data-map-region-areas]').innerHTML = japan ? japanAreas.filter(area => mapsById.has(area.mapId)).map(area => {
      const row = mapsById.get(area.mapId);
      return '<button type="button" data-map-area="'+row.key+'" aria-pressed="'+(row.key === state.key)+'"><span class="mp-area-icon" aria-hidden="true">'+area.icon+'</span><strong>'+escape(area.name)+'</strong></button>';
    }).join('') : '';
  }

  function renderHunting() {
    const node = get('[data-map-hunting]');
    const guide = map().hunting;
    node.hidden = !guide;
    node.replaceChildren();
    if (!guide) return;
    const title = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = (guide.icon || '🏹') + ' ' + guide.mode;
    const recommendation = document.createElement('strong');
    recommendation.textContent = guide.recommended;
    title.append(heading, recommendation);
    if (guide.monsterLevels.length) {
      const levels = document.createElement('p');
      levels.textContent = 'Monster biasa: Lv. ' + guide.monsterLevels.join(' / ');
      title.append(levels);
    }
    const entry = document.createElement('div');
    const label = document.createElement('strong');
    label.className = 'mp-entry';
    label.textContent = '🚪 ' + guide.entry;
    entry.append(label);
    if (guide.note) {
      const note = document.createElement('p');
      note.textContent = guide.note;
      entry.append(note);
    }
    const footer = document.createElement('footer');
    const text = document.createElement('span');
    text.textContent = guide.mode === 'Ruang quest' ? 'Panduan quest dan lokasi pintu masuk.' : 'Rentang hunting mengacu pada penalti level, bukan jaminan kekuatan karakter. Pada Lv. 99, penalti selisih level tidak berlaku. ';
    const link = document.createElement('a');
    const url = new URL(window.NexiaWikiRoutes.href('guide'), location.href);
    url.searchParams.set('tab', 'hunting');
    link.href = url.href;
    link.textContent = '📖 Syarat goa & aturan EXP';
    footer.append(text, link);
    node.append(title, entry, footer);
  }

  function changeMap(key) {
    if (!data.maps.some(row => row.key === key)) {
      return;
    }
    state.key = key;
    state.selected = null;
    state.portal = null;
    state.portalQuery = '';
    state.portalPage = 0;
    get('[data-map-current]').textContent = title(map());
    renderHunting();
    get('[data-map-back]').disabled = !trail.length;
    get('[data-map-size]').textContent = map().columns+' × '+map().rows+' petak';
    get('[data-map-original]').href = map().original;
    get('[data-map-x]').max = map().columns - 1;
    get('[data-map-y]').max = map().rows - 1;
    get('[data-map-x]').value = '';
    get('[data-map-y]').value = '';
    get('[data-map-selected]').textContent = 'Klik petak, portal, atau titik NPC.';
    get('[data-map-destination]').innerHTML = '';
    get('[data-map-error]').textContent = '';
    get('[data-map-portal-search]').value = '';
    get('[data-map-tooltip]').hidden = true;
    get('[data-map-choice]').hidden = true;
    for (const [url] of overview) {
      if (url !== map().overview) {
        overview.delete(url);
      }
    }
    tiles.clear();
    picture(map().overview,overview);
    renderLibrary();
    renderRegion();
    renderPortals();
    resize(true);
  }

  function pointScreen(row) {
    return math.screen({x:(row.x + .5) * map().cell,y:(row.y + .5) * map().cell},view);
  }

  function markerRows() {
    const rows = [];
    if (state.markers) {
      rows.push(...map().portals.map(row => ({...row,kind:'portal'})));
    }
    if (state.npcs) {
      rows.push(...(map().npcs || []).map(row => ({...row,kind:'npc'})));
    }
    return rows;
  }

  function markerAt(point) {
    let nearest = null;
    let distance = 11;
    for (const row of markerRows()) {
      const p = pointScreen(row);
      const next = Math.hypot(p.x - point.x,p.y - point.y);
      if (next < distance) {
        nearest = row;
        distance = next;
      }
    }
    return nearest;
  }

  function npcDescription(portal) {
    const names = portal.destinationNpcs || [];
    if (!names.length) {
      return '';
    }
    return '<small class="mp-npc-names">NPC: '+escape(names.slice(0,3).join(', '))+(names.length > 3 ? '…' : '')+'</small>';
  }

  function npcIcon(marker) {
    return {bank:'🏦',shop:'🛒',repair:'⚒️',npc:'👤'}[marker.role || 'npc'];
  }

  function hover(point) {
    const tooltip = get('[data-map-tooltip]');
    const marker = drag || !get('[data-map-choice]').hidden ? null : markerAt(point);
    tooltip.hidden = !marker;
    if (!marker) {
      return;
    }
    tooltip.dataset.kind = marker.kind;
    if (marker.kind === 'npc') {
      const art = marker.portrait ? '<img src="'+escape(marker.portrait)+'" alt="">' : npcIcon(marker);
      tooltip.innerHTML = '<div class="mp-npc-hover"><div class="mp-npc-avatar">'+art+'</div><div><small>NPC</small><strong>'+escape(marker.name)+'</strong><span>📍 X '+marker.x+' · Y '+marker.y+'</span></div></div>';
    } else {
      tooltip.innerHTML = '<strong>'+escape(marker.icon || '🚪')+' '+escape(destinationTitle(marker))+'</strong><span>📍 X '+marker.x+' · Y '+marker.y+'</span>'+(marker.options ? '<small>Klik untuk memilih jalur goa.</small>' : '<small>Tujuan: X '+marker.toX+' · Y '+marker.toY+'</small>'+npcDescription(marker));
    }
    tooltip.style.left = Math.max(8,Math.min(point.x + 14,view.width - 270))+'px';
    tooltip.style.top = Math.max(8,Math.min(point.y + 14,view.height - 160))+'px';
  }

  function draw() {
    const m = map();
    const ctx = context;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle = '#100e0a';
    ctx.fillRect(0,0,view.width,view.height);
    ctx.save();
    ctx.translate(view.width / 2,view.height / 2);
    ctx.scale(view.zoom,view.zoom);
    ctx.translate(-view.x,-view.y);
    ctx.imageSmoothingEnabled = view.zoom < 1;
    const preview = picture(m.overview,overview);
    if (preview.ready) {
      ctx.drawImage(preview.image,0,0,m.width,m.height);
    }
    if (state.grid) {
      const step = view.zoom > .7 ? 1 : 10;
      ctx.strokeStyle = '#d9bc6466';
      ctx.lineWidth = .6 / view.zoom;
      ctx.beginPath();
      for (let x = 0; x <= m.columns; x += step) {
        ctx.moveTo(x * m.cell,0);
        ctx.lineTo(x * m.cell,m.height);
      }
      for (let y = 0; y <= m.rows; y += step) {
        ctx.moveTo(0,y * m.cell);
        ctx.lineTo(m.width,y * m.cell);
      }
      ctx.stroke();
    }
    if (state.selected) {
      ctx.fillStyle = '#ffdf6b22';
      ctx.strokeStyle = '#ffe29a';
      ctx.lineWidth = 2 / view.zoom;
      ctx.fillRect(state.selected.x * m.cell,state.selected.y * m.cell,m.cell,m.cell);
      ctx.strokeRect(state.selected.x * m.cell,state.selected.y * m.cell,m.cell,m.cell);
    }
    ctx.restore();
    for (const row of markerRows()) {
      const point = pointScreen(row);
      if (point.x < 0 || point.y < 0 || point.x > view.width || point.y > view.height) {
        continue;
      }
      ctx.beginPath();
      ctx.arc(point.x,point.y,row.kind === 'npc' ? 4.5 : 4,0,Math.PI * 2);
      ctx.fillStyle = row.kind === 'npc' ? '#71beef' : '#eac87b';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = row.kind === 'npc' ? '#183958' : '#342411';
      ctx.stroke();
    }
    get('[data-map-zoom]').textContent = Math.round(view.zoom * 100)+'%';
    mini.width = 160;
    mini.height = 160;
    const mc = miniContext;
    mc.fillStyle = '#130f0a';
    mc.fillRect(0,0,160,160);
    const scale = Math.min(160 / m.width,160 / m.height);
    const dx = (160 - m.width * scale) / 2;
    const dy = (160 - m.height * scale) / 2;
    if (preview.ready) {
      mc.drawImage(preview.image,dx,dy,m.width * scale,m.height * scale);
    }
    const tl = math.world({x:0,y:0},view);
    mc.strokeStyle = '#ffe097';
    mc.lineWidth = 2;
    mc.strokeRect(dx + tl.x * scale,dy + tl.y * scale,view.width / view.zoom * scale,view.height / view.zoom * scale);
    positionChoice();
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    return {x:event.clientX - rect.left,y:event.clientY - rect.top};
  }

  canvas.addEventListener('pointerdown',event => {
    const p = pointer(event);
    drag = {x:p.x,y:p.y,cx:view.x,cy:view.y,moved:false};
    get('[data-map-choice]').hidden = true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event => {
    const p = pointer(event);
    const cell = math.tile(math.world(p,view),map());
    get('[data-map-cursor]').textContent = cell ? 'X '+cell.x+' · Y '+cell.y : '';
    hover(p);
    if (!drag) {
      return;
    }
    const dx = p.x - drag.x;
    const dy = p.y - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) {
      drag.moved = true;
    }
    if (drag.moved) {
      view.x = drag.cx - dx / view.zoom;
      view.y = drag.cy - dy / view.zoom;
      math.clamp(view,map());
      schedule();
    }
  });
  canvas.addEventListener('pointerleave',() => {
    get('[data-map-tooltip]').hidden = true;
  });
  canvas.addEventListener('pointerup',event => {
    if (drag && !drag.moved) {
      const p = pointer(event);
      const cell = math.tile(math.world(p,view),map());
      const marker = markerAt(p);
      if (marker) {
        showPoint(marker.x,marker.y,marker.kind === 'portal' ? marker : null);
        if (marker.kind === 'npc') {
          get('[data-map-selected]').textContent = 'NPC · '+marker.name+' · X '+marker.x+' · Y '+marker.y;
        }
      } else if (cell) {
        showPoint(cell.x,cell.y);
      }
    }
    drag = null;
  });
  canvas.addEventListener('pointercancel',() => {
    drag = null;
  });
  canvas.addEventListener('dblclick',event => {
    const marker = markerAt(pointer(event));
    if (!marker || marker.kind !== 'portal') {
      return;
    }
    event.preventDefault();
    if (marker.options) {
      const available = marker.options.filter(route => route.available !== false);
      if (available.length === 1) {
        followPortal(available[0]);
      } else {
        showPoint(marker.x,marker.y,marker);
      }
      return;
    }
    followPortal(marker);
  });
  canvas.addEventListener('wheel',event => {
    if (!event.ctrlKey) {
      return;
    }
    event.preventDefault();
    setZoom(view.zoom * (event.deltaY < 0 ? 1.2 : 1 / 1.2),pointer(event));
  },{passive:false});
  mini.addEventListener('click',event => {
    const rect = mini.getBoundingClientRect();
    const m = map();
    const scale = Math.min(160 / m.width,160 / m.height);
    const x = (event.clientX - rect.left) * 160 / rect.width;
    const y = (event.clientY - rect.top) * 160 / rect.height;
    view.x = (x - (160 - m.width * scale) / 2) / scale;
    view.y = (y - (160 - m.height * scale) / 2) / scale;
    view.zoom = Math.max(view.zoom,math.fit(m,view.width,view.height) * 2);
    math.clamp(view,m);
    schedule();
  });

  root.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) {
      return;
    }
    if (button.dataset.mapCity) {
      trail.length = 0;
      changeMap(button.dataset.mapCity);
    } else if (button.dataset.mapArea) {
      if (button.dataset.mapArea !== state.key) {
        trail.push({key:state.key,view:{...view},selected:state.selected && {...state.selected}});
        changeMap(button.dataset.mapArea);
      }
    } else if (button.hasAttribute('data-map-back')) {
      goBack();
    } else if (button.hasAttribute('data-map-close-choice')) {
      get('[data-map-choice]').hidden = true;
    } else if (button.hasAttribute('data-map-open-choice') && state.portal) {
      renderChoice(state.portal);
    } else if (button.dataset.mapRoute !== undefined && state.portal?.options) {
      const route = state.portal.options[Number(button.dataset.mapRoute)];
      if (route) {
        followPortal(route);
      }
    } else if (button.hasAttribute('data-map-plus')) {
      setZoom(view.zoom * 1.35);
    } else if (button.hasAttribute('data-map-minus')) {
      setZoom(view.zoom / 1.35);
    } else if (button.hasAttribute('data-map-fit')) {
      resize(true);
    } else if (button.hasAttribute('data-map-native')) {
      setZoom(1);
    } else if (button.dataset.mapPortal !== undefined) {
      const row = map().portals[Number(button.dataset.mapPortal)];
      showPoint(row.x,row.y,row,true);
    } else if (button.hasAttribute('data-map-portal-prev')) {
      state.portalPage--;
      renderPortals();
    } else if (button.hasAttribute('data-map-portal-next')) {
      state.portalPage++;
      renderPortals();
    } else if (button.hasAttribute('data-map-library-prev')) {
      state.libraryPage--;
      renderLibrary();
    } else if (button.hasAttribute('data-map-library-next')) {
      state.libraryPage++;
      renderLibrary();
    } else if (button.hasAttribute('data-map-go-destination')) {
      followPortal();
    }
  });
  get('[data-map-jump]').addEventListener('submit',event => {
    event.preventDefault();
    const rawX = get('[data-map-x]').value;
    const rawY = get('[data-map-y]').value;
    const x = Number(rawX);
    const y = Number(rawY);
    if (String(rawX).trim() === '' || String(rawY).trim() === '' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= map().columns || y >= map().rows) {
      get('[data-map-error]').textContent = 'Koordinat di luar batas peta.';
      return;
    }
    showPoint(x,y,null,true);
  });
  for (const [selector,field] of [['[data-map-grid]','grid'],['[data-map-markers]','markers'],['[data-map-npcs]','npcs']]) {
    get(selector).addEventListener('change',event => {
      state[field] = event.target.checked;
      get('[data-map-tooltip]').hidden = true;
      schedule();
    });
  }
  get('[data-map-portal-search]').addEventListener('input',event => {
    state.portalQuery = event.target.value;
    state.portalPage = 0;
    renderPortals();
  });
  get('[data-map-library-search]').addEventListener('input',event => {
    state.libraryQuery = event.target.value;
    state.libraryPage = 0;
    renderLibrary();
  });
  root.addEventListener('classic:map-open',() => {
    active = true;
    resize(view.x === 0);
    if (requestedPoint) {
      const point = requestedPoint;
      requestedPoint = null;
      showPoint(point.x,point.y,null,true);
      get('[data-map-selected]').textContent = point.label+' · X '+point.x+' · Y '+point.y;
      get('[data-map-current]').scrollIntoView({block:'start'});
    }
    schedule();
  });
  new ResizeObserver(() => {
    if (active) {
      resize(view.x === 0);
    }
  }).observe(canvas);
  const params = new URLSearchParams(location.search);
  const requested = data.maps.find(row => row.key === params.get('city') || String(row.mapId) === params.get('map'));
  if (requested) {
    state.key = requested.key;
  }
  changeMap(state.key);
  if (requested && params.has('x') && params.has('y')) {
    const x = Number(params.get('x'));
    const y = Number(params.get('y'));
    if (Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < requested.columns && y < requested.rows) {
      const npc = (requested.npcs || []).find(row => row.x === x && row.y === y && row.name === params.get('npc'));
      requestedPoint = {x,y,label:npc ? 'NPC · '+npc.name : 'Titik quest'};
    }
  }
})();
