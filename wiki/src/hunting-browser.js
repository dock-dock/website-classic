(() => {
  const root = document.querySelector('[data-gd-hunting]');
  const data = JSON.parse(document.getElementById('ht-public-data').textContent);
  const find = selector => root.querySelector(selector);
  const normalize = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const make = (tag, text, name) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (name) element.className = name;
    return element;
  };
  const mapHref = key => {
    const url = new URL(window.NexiaWikiRoutes.href('maps'), location.href);
    url.searchParams.set('city', key);
    return url.href;
  };
  const regionHref = key => {
    const url = new URL(window.NexiaWikiRoutes.href('guide'), location.href);
    url.searchParams.set('tab', 'hunting');
    if (key !== 'all') url.searchParams.set('wilayah', key);
    return url.href;
  };
  let region = 'all', page = 0;
  const perPage = 8;
  const regions = new Map(data.regions.map(row => [row.key, row]));
  const levelText = values => values.length ? 'Lv. ' + values.join(' / ') : 'Area boss / quest';

  function areasDetail(cave) {
    const details = make('details', undefined, 'ht-floors');
    details.append(make('summary', '📍 ' + cave.areas.length + ' area · lihat lantai & monster'));
    const areas = make('div', undefined, 'ht-areas');
    for (const area of cave.areas) {
      const card = make('article');
      const link = make('a', '🗺️ ' + area.name);
      link.href = mapHref(area.mapKey);
      card.append(link, make('strong', area.recommended, 'ht-area-level'));
      card.append(make('small', 'Monster biasa: ' + levelText(area.monsterLevels)));
      const list = make('p', undefined, 'ht-monsters');
      for (const [index, mob] of area.monsters.entries()) {
        if (index) list.append(document.createTextNode(' · '));
        list.append(make('span', (mob.boss ? '👑 ' : '') + mob.name + ' (Lv. ' + mob.level + ')', mob.boss ? 'ht-boss' : ''));
      }
      card.append(list);
      areas.append(card);
    }
    details.append(areas);
    return details;
  }

  function render() {
    const query = normalize(find('[data-ht-search]').value.trim());
    const caves = data.caves.filter(cave => (region === 'all' || cave.group === region) &&
      normalize([cave.name, cave.mode, ...cave.areas.flatMap(area => [area.name, ...area.monsters.map(mob => mob.name)])].join(' ')).includes(query));
    const pages = Math.max(1, Math.ceil(caves.length / perPage));
    page = Math.min(page, pages - 1);
    find('[data-ht-count]').textContent = caves.length + ' goa / lokasi';
    find('[data-ht-page]').textContent = (page + 1) + ' / ' + pages;
    find('[data-ht-prev]').disabled = page === 0;
    find('[data-ht-next]').disabled = page + 1 === pages;
    const list = find('[data-ht-rows]');
    list.replaceChildren();
    for (const cave of caves.slice(page * perPage, (page + 1) * perPage)) {
      const row = make('tr'), name = make('td'), entry = make('td', cave.entry, 'ht-entry');
      const level = make('td', cave.recommended, 'ht-recommend'), action = make('td');
      name.append(make('strong', cave.icon + ' ' + cave.name), make('small', cave.mode));
      level.append(make('small', 'Monster biasa: ' + levelText(cave.monsterLevels)));
      if (cave.monsterLevels.includes(99) && cave.monsterLevels.some(value => value !== 99)) {
        level.append(make('small', 'Monster Lv. 99 memberi 0 EXP sebelum pemain Lv. 99.'));
      }
      if (cave.available && cave.mapKey) {
        const link = make('a', '🗺️ Lihat peta');
        link.href = mapHref(cave.mapKey);
        link.setAttribute('aria-label', 'Lihat peta ' + cave.name + ', ' + cave.mode);
        action.append(link);
      } else action.append(make('span', '🔒 Belum dibuka', 'ht-warn'));
      row.append(name, entry, level, action);
      list.append(row);
      if (cave.areas.length) {
        const detailRow = make('tr', undefined, 'ht-detail-row');
        const cell = make('td');
        cell.colSpan = 4;
        cell.append(areasDetail(cave));
        detailRow.append(cell);
        list.append(detailRow);
      }
    }
    if (!caves.length) {
      const row = make('tr'), cell = make('td', 'Tidak ada lokasi yang cocok. Coba nama goa, map, atau monster lainnya.');
      cell.colSpan = 4;
      row.append(cell);
      list.append(row);
    }
    for (const link of root.querySelectorAll('[data-ht-region]')) {
      if (link.dataset.htRegion === region) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const atlas = find('[data-ht-atlas]');
    const regionMap = regions.get(region)?.mapKey;
    atlas.hidden = !regionMap;
    if (regionMap) atlas.href = mapHref(regionMap);
  }

  for (const meta of [{key: 'all', name: 'Semua wilayah', icon: '🌍'}, ...data.regions]) {
    const count = data.caves.filter(row => meta.key === 'all' || row.group === meta.key).length;
    if (!count) continue;
    const link = make('a', meta.icon + ' ' + meta.name + ' · ' + count);
    link.dataset.htRegion = meta.key;
    link.href = regionHref(meta.key);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      region = meta.key;
      page = 0;
      find('[data-ht-search]').value = '';
      history.pushState({...history.state, cwPage: 'guide'}, '', link.href);
      render();
    });
    find('[data-ht-regions]').append(link);
  }
  find('[data-ht-search]').addEventListener('input', () => {page = 0; render();});
  find('[data-ht-prev]').addEventListener('click', () => {page = Math.max(0, page - 1); render();});
  find('[data-ht-next]').addEventListener('click', () => {page += 1; render();});
  function restore() {
    const key = new URLSearchParams(location.search).get('wilayah');
    region = regions.has(key) ? key : 'all';
    page = 0;
    find('[data-ht-search]').value = '';
    render();
  }
  document.getElementById('classic-guide-browser').addEventListener('classic:guide-open', restore);
  function check() {
    const player = Number(find('[data-ht-player]').value), monster = Number(find('[data-ht-monster]').value);
    const output = find('[data-ht-result]');
    output.className = '';
    if (!Number.isInteger(player) || !Number.isInteger(monster) || player < 1 || player > 99 || monster < 1 || monster > 99) {
      output.textContent = 'Isi kedua level dengan angka 1–99.';
      return;
    }
    let text = '100% EXP normal · tanpa penalti level', name = 'ht-good';
    if (player < 99 && monster === 99) {text = '0 EXP · monster Lv. 99 membutuhkan pemain Lv. 99'; name = 'ht-bad';}
    else if (player < 99 && monster - player >= 5) {text = '0,05% EXP normal · monster terlalu tinggi levelnya'; name = 'ht-bad';}
    else if (player < 99 && player - monster >= 29) {text = '50% EXP normal · monster terlalu rendah levelnya'; name = 'ht-warn';}
    output.textContent = text;
    output.className = name;
  }
  for (const selector of ['[data-ht-player]', '[data-ht-monster]']) find(selector).addEventListener('input', check);
  find('[data-ht-sute]').href = mapHref('map-660');
  restore();
  check();
})();
