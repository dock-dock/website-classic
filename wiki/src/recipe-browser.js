(() => {
  const root = document.getElementById('nexia-wiki-preview');
  const data = JSON.parse(document.getElementById('nw-data').textContent);
  const $ = selector => root.querySelector(selector);
  const labels = {recipes:'Resep Kreasi',items:'Item',mobs:'Monster & Drop'};
  const types = {0:'Bahan & lainnya',3:'Senjata',4:'Baju',5:'Tameng',6:'Topi',7:'Aksesori',12:'Crown',13:'Mantle',18:'Bahan & lainnya',24:'Mount'};
  const jobs = {0:'Semua job',1:'Warrior',2:'Rogue',3:'Mage',4:'Poet'};
  const jobSlugs = {'0':'umum','1':'warrior','2':'rogue','3':'mage','4':'poet'};
  const categorySlugs = {'3':'senjata','4':'baju','5':'tameng','6':'topi','7':'aksesori','12':'crown','13':'mantle','18':'bahan','24':'mount'};
  const equipmentTypes = [3,4,5,6,7,12,13,24];
  const state = {view:'recipes',query:'',filter:'all',job:'all',page:0,selected:'burgundy_shield',detailKind:'recipe'};
  const design = {spacing:12,icon:44};
  let pageSize = 12;
  function pageCapacity() {
    if (matchMedia('(max-width:750px)').matches) return 10;
    const top = $('.nw-workspace').getBoundingClientRect().top;
    const detailHeight = $('.nw-detail').getBoundingClientRect().height;
    const rowHeight = $('tbody tr')?.getBoundingClientRect().height || 70;
    const available = Math.max(600,innerHeight - Math.max(0,top) - 24,detailHeight);
    return Math.max(8,Math.min(32,Math.ceil((available - 90) / Math.max(48,rowHeight))));
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const item = key => data.items[key] || {key,name:String(key || '').replaceAll('_',' '),type:18,job:0};
  const cat = type => types[type] || 'Lainnya';
  const recipeSlug = key => item(key).name.toLocaleLowerCase('id').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

  function icon(key, mob = false) {
    const meta = mob ? data.mobs.find(row => row.key === key) : item(key);
    const src = data.pictures[mob ? 'm'+key : 'i'+meta.icon];
    return `<span class="nw-icon">${src ? `<img src="${src}" alt="">` : '<span aria-hidden="true">◇</span>'}</span>`;
  }

  function recipeIngredients(recipe) {
    const amounts = new Map();
    recipe.ingredients.forEach(row => amounts.set(row.item,(amounts.get(row.item) || 0)+Number(row.amount)));
    return [...amounts].map(([key,amount]) => ({key,amount}));
  }

  function contextParams() {
    const params = new URLSearchParams();
    if (state.job !== 'all') {
      params.set('job',jobSlugs[state.job]);
    }
    if (state.filter !== 'all') {
      params.set('kategori',categorySlugs[state.filter] || state.filter);
    }
    if (state.query) {
      params.set('query',state.query);
    }
    if (state.page > 0) {
      params.set('page',String(state.page));
    }
    if (state.selected) {
      params.set('resep',recipeSlug(state.selected));
    }
    return params;
  }

  function itemHref(key) {
    const context = contextParams().toString();
    const from = 'database.html'+(context ? '?'+context : '');
    return 'item.html?'+new URLSearchParams({item:key,from}).toString();
  }

  function itemLink(key, label = item(key).name, className = 'nw-text-link') {
    if (item(key).unavailable) return `<span class="${className}">${esc(label)}</span>`;
    return `<a class="${className}" href="${esc(itemHref(key))}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }

  function save() {
    const shell = document.getElementById('classic-wiki-prototype');
    if (window.NexiaWikiRoutes?.web && shell?.dataset.page === 'recipes') {
      const url = new URL(location.href);
      url.search = contextParams().toString();
      history.replaceState(history.state,'',url.href);
    }
    if (window.openai?.setWidgetState) {
      window.openai.setWidgetState({
        modelContent:{view:state.view,job:state.job,selected:state.selected,detailKind:state.detailKind},
        privateContent:{...state,mainPage:shell?.dataset.page || 'recipes'}
      }).catch(() => {});
    }
  }

  function restored(saved) {
    const value = saved?.privateContent;
    if (!value || !labels[value.view]) {
      return;
    }
    Object.assign(state,value);
    state.page = Math.max(0,Math.floor(Number(state.page) || 0));
    if (!['all','0','1','2','3','4'].includes(String(state.job))) {
      state.job = 'all';
    }
    state.job = String(state.job);
  }

  function restoreQuery() {
    const params = new URLSearchParams(location.search);
    const job = Object.keys(jobSlugs).find(key => jobSlugs[key] === params.get('job'));
    const filter = Object.keys(categorySlugs).find(key => categorySlugs[key] === params.get('kategori'));
    if (job !== undefined) {
      state.job = job;
    }
    if (filter !== undefined) {
      state.filter = filter;
    }
    if (params.has('query')) {
      state.query = params.get('query');
    }
    if (params.has('page')) {
      state.page = Math.max(0,Math.floor(Number(params.get('page')) || 0));
    }
    const selected = data.recipes.find(recipe => recipeSlug(recipe.result) === params.get('resep'));
    if (selected) {
      state.selected = selected.result;
      state.detailKind = 'recipe';
    }
  }

  function filtered() {
    const query = state.query.toLocaleLowerCase('id').trim();
    let rows = state.view === 'recipes' ? data.recipes : state.view === 'items' ? Object.values(data.items) : data.mobs;
    rows = rows.filter(row => {
      const meta = state.view === 'recipes' ? item(row.result) : row;
      const searchable = [meta.name,...(row.ingredients || []).map(ingredient => item(ingredient.item).name),
        ...(row.locations || []).map(location => location.name),...(row.drops || []).map(key => item(key).name)]
        .join(' ').toLocaleLowerCase('id');
      let categoryMatches = state.filter === 'all';
      if (!categoryMatches && state.view === 'mobs') {
        categoryMatches = state.filter === 'boss' ? Number(row.boss) > 0 : Number(row.boss) === 0;
      } else if (!categoryMatches) {
        categoryMatches = state.filter === '18'
          ? !equipmentTypes.includes(Number(meta.type)) : String(meta.type) === state.filter;
      }
      const jobMatches = state.view === 'mobs' || state.job === 'all' || String(meta.job) === state.job;
      return categoryMatches && jobMatches && searchable.includes(query);
    });
    return [...rows].sort((a,b) => {
      const first = state.view === 'recipes' ? item(a.result) : a;
      const second = state.view === 'recipes' ? item(b.result) : b;
      if (state.view === 'mobs') {
        return first.name.localeCompare(second.name,'id');
      }
      const firstType = equipmentTypes.indexOf(Number(first.type));
      const secondType = equipmentTypes.indexOf(Number(second.type));
      return Number(first.job)-Number(second.job)
        || (firstType < 0 ? 99 : firstType)-(secondType < 0 ? 99 : secondType)
        || first.name.localeCompare(second.name,'id');
    });
  }

  function inspection(key) {
    const stats = data.stats?.[key];
    if (!stats) {
      return '<p class="nw-detail-note">Stat lengkap belum tercatat. Buka detail item untuk melihat versi yang tersedia.</p>';
    }
    if (!equipmentTypes.includes(Number(stats.ItmType))) {
      return '<p class="nw-detail-note">Item bahan atau pendukung; tidak memiliki bonus stat equipment.</p>';
    }
    return window.NexiaWikiInspection.render(stats,item(key).name);
  }

  function sourceSummary(key) {
    const recipe = data.recipes.find(row => row.result === key);
    const sources = data.sources?.[key] || [];
    const ways = [];
    if (recipe) {
      ways.push('Kreasi');
    }
    if (sources.length) {
      ways.push('Drop monster');
    }
    const heading = `<div class="nw-source-summary"><strong>Cara mendapatkan</strong><span>${ways.length ? ways.join(' · ') : 'Belum tercatat'}</span></div>`;
    return heading+(sources.length
      ? `<p class="nw-source-locations">${sources.slice(0,3).map(source => esc(source.mob)+' — '+esc(source.location)).join('<br>')}${sources.length > 3 ? '<br>Lokasi lainnya tersedia pada detail item.' : ''}</p>`
      : '');
  }

  function renderDetail() {
    if (!state.selected) {
      $('.nw-detail').innerHTML = '<p class="nw-empty">Pilih kategori atau pencarian lain untuk melihat resep.</p>';
      return;
    }
    let kind = state.detailKind;
    const recipe = data.recipes.find(row => row.result === state.selected);
    const mob = data.mobs.find(row => row.key === state.selected);
    if ((kind === 'mob' && !mob) || (kind === 'recipe' && !recipe)) {
      kind = 'item';
    }
    const meta = kind === 'mob' ? mob : item(state.selected);
    let content = '';
    if (kind === 'recipe') {
      const ingredients = recipeIngredients(recipe);
      content = sourceSummary(state.selected)+inspection(state.selected)+(recipe?.notice ? `<div class="nw-detail-note">${esc(recipe.notice)}</div>` : '')
        +`<div class="nw-section-label"><span>Bahan yang dibutuhkan</span><span>${ingredients.length} jenis</span></div>
          <ul class="nw-ingredients">${ingredients.map(row => `<li>${icon(row.key)}${itemLink(row.key)}<span class="nw-qty">×${row.amount}</span></li>`).join('')}</ul>
          <div class="nw-detail-note"><strong>Kreasi di dalam game</strong>Buka menu Kreasi dengan Shift + I.</div>
          ${itemLink(state.selected,'Lihat stat & sumber item ↗','nw-detail-action')}`;
    } else if (kind === 'mob') {
      content = `<dl class="nw-facts"><div><dt>Level</dt><dd>${meta.level || '—'}</dd></div><div><dt>Jenis</dt><dd>${Number(meta.boss) > 0 ? 'Boss' : 'Monster'}</dd></div></dl>
        <div class="nw-section-label">Lokasi ditemukan</div>
        ${meta.locations.map(location => `<p>${esc(location.name)}</p>`).join('') || '<p>Lokasi belum tercatat.</p>'}
        <div class="nw-related"><div class="nw-section-label">Item drop</div><ul class="nw-ingredients">
        ${meta.drops.map(key => `<li>${icon(key)}${itemLink(key)}</li>`).join('') || '<li>Drop belum tercatat.</li>'}</ul></div>`;
    } else {
      const uses = data.recipes.filter(row => row.ingredients.some(ingredient => ingredient.item === state.selected));
      content = sourceSummary(state.selected)+inspection(state.selected)+(recipe?.notice ? `<div class="nw-detail-note">${esc(recipe.notice)}</div>` : '');
      if (recipe) {
        content += `<button type="button" class="nw-detail-action" data-recipe="${esc(state.selected)}">Lihat bahan kreasi →</button>`;
      }
      if (uses.length) {
        content += `<div class="nw-related"><div class="nw-section-label">Digunakan sebagai bahan</div>
          ${uses.map(row => `<button type="button" class="nw-text-link" data-recipe="${esc(row.result)}">${esc(item(row.result).name)} →</button>`).join('')}</div>`;
      }
      content += itemLink(state.selected,'Lihat stat & sumber item ↗','nw-detail-action');
    }
    const name = kind === 'mob' ? esc(meta.name) : itemLink(state.selected,meta.name,'nw-result-link');
    $('.nw-detail').innerHTML = `<div class="nw-detail-head">${icon(state.selected,kind === 'mob')}<div>
      <span class="nw-detail-kicker">${kind === 'recipe' ? 'Resep pilihan' : kind === 'mob' ? 'Catatan monster' : 'Informasi item'}</span>
      <h3>${name}</h3><p>${kind === 'mob' ? 'Monster & Drop' : esc(cat(meta.type))+' · '+esc(jobs[meta.job] || 'Job khusus')}</p>
      </div></div><div class="nw-detail-body">${content}</div>`;
  }

  function render() {
    root.style.setProperty('--nw-row-space',design.spacing+'px');
    root.style.setProperty('--nw-icon-size',design.icon+'px');
    root.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.view === state.view)));
    $('[data-current-section]').textContent = labels[state.view];
    $('[data-list-title]').textContent = labels[state.view];
    const jobPicker = $('[data-job-picker]');
    jobPicker.hidden = state.view === 'mobs';
    const jobOptions = [['all','Semua job','🌐'],['0','Umum','🧺'],['1','Warrior','⚔️'],['2','Rogue','🗡️'],['3','Mage','✨'],['4','Poet','🌿']];
    jobPicker.innerHTML = jobOptions.map(([job,name,icon]) => `<button type="button" data-job="${job}" aria-pressed="${state.job === job}"><span aria-hidden="true">${icon}</span>${name}</button>`).join('');
    $('input').placeholder = state.view === 'mobs' ? 'Cari monster, lokasi, atau item drop…' : 'Cari nama item atau bahan kreasi…';
    $('input').value = state.query;
    let options;
    if (state.view === 'mobs') {
      options = [['all','Semua monster'],['normal','Monster biasa'],['boss','Boss']];
    } else {
      const list = state.view === 'recipes' ? data.recipes.map(row => item(row.result)) : Object.values(data.items);
      const available = new Set(list.map(meta => Number(meta.type)));
      options = [['all','Semua kategori'],...equipmentTypes.filter(type => available.has(type)).map(type => [String(type),types[type]])];
      if ([...available].some(type => !equipmentTypes.includes(type))) {
        options.push(['18','Bahan & lainnya']);
      }
    }
    $('select').innerHTML = options.map(([value,label]) => `<option value="${value}">${label}</option>`).join('');
    if (!options.some(([value]) => value === state.filter)) {
      state.filter = 'all';
    }
    $('select').value = state.filter;
    const rows = filtered();
    if (!rows.length) {
      state.selected = null;
    } else if (state.view === 'recipes' && !rows.some(row => row.result === state.selected)) {
      state.selected = rows[0].result;
      state.detailKind = 'recipe';
    }
    renderDetail();
    const previousStart = state.page * pageSize;
    const nextSize = pageCapacity();
    if (nextSize !== pageSize) state.page = Math.floor(previousStart / nextSize);
    pageSize = nextSize;
    const maxPage = Math.max(0,Math.ceil(rows.length/pageSize)-1);
    state.page = Math.min(state.page,maxPage);
    const start = state.page*pageSize;
    const visible = rows.slice(start,start+pageSize);
    $('[data-result-count]').textContent = rows.length+(state.view === 'recipes' ? ' resep' : ' hasil');
    $('thead').innerHTML = `<tr><th>${state.view === 'mobs' ? 'Monster' : state.view === 'recipes' ? 'Hasil kreasi' : 'Nama item'}</th><th>${state.view === 'mobs' ? 'Level' : 'Kategori'}</th><th style="text-align:right">${state.view === 'recipes' ? 'Bahan' : state.view === 'mobs' ? 'Drop' : 'Job'}</th></tr>`;
    $('tbody').innerHTML = visible.map(row => {
      const mob = state.view === 'mobs';
      const key = state.view === 'recipes' ? row.result : row.key;
      const meta = mob ? row : item(key);
      const sub = mob ? row.locations[0]?.name || 'Lokasi belum tercatat' : jobs[meta.job] || 'Job khusus';
      const kind = state.view === 'recipes' ? 'recipe' : mob ? 'mob' : 'item';
      return `<tr data-selected="${state.selected === key}"><td><button type="button" class="nw-entry" data-pick="${esc(key)}" data-kind="${kind}">${icon(key,mob)}<span>${esc(meta.name)}<small>${esc(sub)}</small></span></button></td><td><span class="nw-tag">${mob ? meta.level || '—' : esc(cat(meta.type))}</span></td><td class="nw-number">${state.view === 'recipes' ? recipeIngredients(row).length+' jenis' : mob ? row.drops.length+' item' : esc(jobs[meta.job] || 'Khusus')}</td></tr>`;
    }).join('') || '<tr><td colspan="3" class="nw-empty">Tidak ada hasil. Coba job, kategori, atau pencarian lain.</td></tr>';
    $('[data-page-label]').textContent = rows.length ? `${start+1}–${Math.min(start+pageSize,rows.length)} dari ${rows.length} · Halaman ${state.page+1}/${maxPage+1}` : '0 hasil';
    $('[data-prev]').disabled = state.page === 0;
    $('[data-next]').disabled = state.page >= maxPage;
  }

  root.addEventListener('click',event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) {
      return;
    }
    if (button.dataset.job !== undefined) {
      state.job = button.dataset.job;
      state.page = 0;
    } else if (button.dataset.view) {
      state.view = button.dataset.view;
      state.page = 0;
      state.query = '';
      state.filter = 'all';
      state.job = 'all';
      state.detailKind = state.view === 'recipes' ? 'recipe' : state.view === 'mobs' ? 'mob' : 'item';
      state.selected = state.view === 'mobs' ? data.mobs[0].key : 'burgundy_shield';
    } else if (button.dataset.pick) {
      state.selected = button.dataset.pick;
      state.detailKind = button.dataset.kind;
    } else if (button.dataset.recipe) {
      state.selected = button.dataset.recipe;
      state.detailKind = 'recipe';
      state.job = 'all';
      state.filter = 'all';
      state.query = '';
    } else if (button.hasAttribute('data-prev')) {
      state.page--;
    } else if (button.hasAttribute('data-next')) {
      state.page++;
    } else if (button.classList.contains('nw-clear')) {
      state.query = '';
      state.filter = 'all';
      state.job = 'all';
      state.page = 0;
    } else if (button.classList.contains('nw-theme')) {
      root.style.colorScheme = getComputedStyle(root).colorScheme === 'dark' ? 'light' : 'dark';
    } else {
      return;
    }
    render();
    save();
  });
  $('input').addEventListener('input',event => {
    state.query = event.target.value;
    state.page = 0;
    render();
    save();
  });
  $('select').addEventListener('change',event => {
    state.filter = event.target.value;
    state.page = 0;
    render();
    save();
  });
  $('form').addEventListener('submit',event => event.preventDefault());
  root.addEventListener('classic:catalog-view',event => {
    const view = event.detail?.view;
    if (!['recipes','mobs'].includes(view)) {
      return;
    }
    const selected = event.detail?.selected;
    if (state.view === view && !selected) {
      render();
      return;
    }
    state.view = view;
    state.page = 0;
    state.query = '';
    state.filter = 'all';
    state.job = 'all';
    state.detailKind = view === 'mobs' ? 'mob' : 'recipe';
    const valid = view === 'mobs' ? data.mobs.some(row => row.key === selected) : data.recipes.some(row => row.result === selected);
    state.selected = valid ? selected : view === 'mobs' ? data.mobs[0].key : 'burgundy_shield';
    render();
  });
  let resizeFrame = 0;
  addEventListener('resize',() => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => { render(); save(); });
  });
  document.fonts?.ready.then(() => render());
  restored(window.openai?.widgetState);
  restoreQuery();
  render();
  addEventListener('openai:set_globals',event => {
    if (event.detail?.globals?.widgetState) {
      restored(event.detail.globals.widgetState);
      render();
    }
  });
  if (globalThis.Tweak) {
    const tweaks = new Tweak({container:root,onChange:render});
    tweaks.addSlider(design,'spacing',{label:'Jarak baris tabel',min:8,max:22,unit:'px'});
    tweaks.addSlider(design,'icon',{label:'Ukuran ikon item',min:28,max:46,unit:'px'});
  }
})();
