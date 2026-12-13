const fs = require('fs');
const path = require('path');
const vm = require('vm');
const project = path.resolve(__dirname, '..');
const website = path.resolve(project, '..');
const output = path.join(project, 'data');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(website, 'wiki_data.js'), 'utf8') + '\nthis.source = { defaultItemsDb, defaultMobsDb, wikiData };', context);
const source = context.source;
const items = Object.assign({}, source.defaultItemsDb, JSON.parse(fs.readFileSync(path.join(website, 'items_db.json'), 'utf8')));
const recipes = JSON.parse(fs.readFileSync(path.join(website, 'creations.json'), 'utf8'));
const used = new Set();
for (const recipe of recipes) {
    used.add(recipe.result);
    for (const ingredient of recipe.ingredients) {
        used.add(ingredient.item);
    }
}
const mobKeys = ['kelinci', 'tupai', 'rusa', 'tikus', 'ular', 'harimau', 'beruang', 'penyihir_sute', 'kapten_hiu', 'jenderal_sangeo', 'jenderal_haepari', 'pangeran_cheongui'];
const mobRows = [];
for (const [key, mob] of Object.entries(source.defaultMobsDb)) {
    if (!mobKeys.includes(key) && !(Number(mob.boss) > 0 && mobRows.length < 15)) {
        continue;
    }
    const locations = [];
    const drops = new Set();
    for (const [location, data] of Object.entries(source.wikiData)) {
        if (data.mobs && data.mobs[key]) {
            locations.push({ name: location, coords: data.coords || null });
            data.mobs[key].forEach(item => { drops.add(item); used.add(item); });
        }
    }
    mobRows.push({ key, ...mob, locations, drops: [...drops] });
}
function image(file) {
    if (!fs.existsSync(file)) {
        return null;
    }
    return 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
}
const pictures = {};
const itemRows = {};
for (const key of used) {
    const meta = items[key] || { name: key.split('_').map(word => word[0].toUpperCase() + word.slice(1)).join(' '), type: 18, job: 0 };
    itemRows[key] = { key, ...meta };
    if (meta.icon !== undefined) {
        pictures['i' + meta.icon] = image(path.join(website, 'assets/all_item_aset', meta.icon + '.png'));
    }
}
for (const mob of mobRows) {
    const files = [mob.look + '_' + mob.color + '.png', mob.key + '.png', mob.look + '.png'];
    pictures['m' + mob.key] = files.map(file => image(path.join(website, 'assets/mobs', file))).find(Boolean) || null;
}
// Compact public wiki metadata only. No player records, credentials, or private server data.
const data = { recipes, items: itemRows, mobs: mobRows, pictures };
fs.writeFileSync(path.join(output, 'wiki-preview-data.json'), JSON.stringify(data));
console.log(JSON.stringify({ recipes: recipes.length, items: used.size, mobs: mobRows.length, imageBytes: JSON.stringify(pictures).length, missingPictures: Object.values(pictures).filter(value => !value).length }));

const fragment = path.join(project, 'src/nexia-wiki-preview.html');
const html = fs.readFileSync(fragment, 'utf8');
const block = /(<script type="application\/json" id="nw-data">)[\s\S]*?(<\/script>)/;
if (!block.test(html)) throw new Error('Expected public catalog data block');
const payload = JSON.stringify(data).replaceAll('</', '<\\/');
fs.writeFileSync(fragment, html.replace(block, (_, begin, end) => begin + payload + end));
