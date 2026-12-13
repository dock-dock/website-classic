const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..');
const website = path.resolve(root, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/equipment-public-data.json'), 'utf8'));
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(website, 'wiki_data.js'), 'utf8') + '\nthis.publicWiki = { defaultItemsDb, defaultMobsDb, wikiData };', context);
const wiki = context.publicWiki;
const names = Object.assign({}, wiki.defaultItemsDb, JSON.parse(fs.readFileSync(path.join(website, 'items_db.json'), 'utf8')));
data.recipes = JSON.parse(fs.readFileSync(path.join(website, 'creations.json'), 'utf8'));
const needed = new Set(data.keys);
data.recipes.forEach(recipe => {
    needed.add(recipe.result);
    recipe.ingredients.forEach(row => needed.add(row.item));
});
data.sources = {};
data.pictures = {};
function image(file) {
    return fs.existsSync(file) ? 'data:image/png;base64,' + fs.readFileSync(file).toString('base64') : null;
}
for (const key of needed) {
    const item = names[key];
    if (item) data.pictures['i' + item.icon] = image(path.join(website, 'assets/all_item_aset', item.icon + '.png'));
    const drops = [];
    for (const [location, group] of Object.entries(wiki.wikiData)) {
        for (const [mobKey, items] of Object.entries(group.mobs || {})) {
            if (!items.includes(key)) continue;
            const mob = wiki.defaultMobsDb[mobKey];
            drops.push({ mob: mob?.name || mobKey.replaceAll('_', ' '), location, coords: group.coords || null, level: mob?.level || null });
        }
    }
    data.sources[key] = drops;
}
data.names = {};
for (const key of needed) {
    data.names[key] = names[key] || { name: key.replaceAll('_', ' '), type: 18, job: 0 };
}
for (const [key, row] of Object.entries(data.equipment)) {
    data.names[key] = { name: row.ItmDescription, type: row.ItmType, icon: row.ItmIcon, color: row.ItmIconColor, job: row.ItmPthId };
    data.pictures['i' + row.ItmIcon] = image(path.join(website, 'assets/all_item_aset', row.ItmIcon + '.png'));
}
const file = path.join(root, 'src/nexia-equip-prototype.html');
const html = fs.readFileSync(file, 'utf8');
const payload = JSON.stringify(data).replaceAll('</', '<\\/');
const block = /(<script type="application\/json" id="eq-public-data">)[\s\S]*?(<\/script>)/;
if (!block.test(html)) throw new Error('Expected public equipment data block');
fs.writeFileSync(file, html.replace(block, (_, begin, end) => begin + payload + end));
console.log(JSON.stringify({ items: data.keys.length, recipes: data.recipes.length, bytes: fs.statSync(file).size, sourceLinks: Object.values(data.sources).flat().length }));
