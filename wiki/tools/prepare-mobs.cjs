const fs = require('fs');
const path = require('path');
const vm = require('vm');
const project = path.resolve(__dirname, '..');
const website = path.resolve(project, '..');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(website, 'wiki_data.js'), 'utf8') + '\nthis.wiki = { defaultItemsDb, defaultMobsDb, wikiData };', context);
const source = context.wiki;
const items = Object.assign({}, source.defaultItemsDb, JSON.parse(fs.readFileSync(path.join(website, 'items_db.json'), 'utf8')));
const recipes = JSON.parse(fs.readFileSync(path.join(website, 'creations.json'), 'utf8'));
const regions = [
    {key:'buya',name:'Buya',emoji:'🏯'},
    {key:'kugnae',name:'Kugnae',emoji:'🏰'},
    {key:'belantara',name:'Belantara',emoji:'🌲'},
    {key:'mistik',name:'Mistik',emoji:'🔮'},
    {key:'pk',name:'Mistik PK',emoji:'⚔️'},
    {key:'mistik2',name:'Mistik II',emoji:'🌙'},
    {key:'jepang',name:'Jepang',emoji:'⛩️'},
    {key:'kutub',name:'Kutub',emoji:'❄️'},
    {key:'perampok',name:'Gunung Perampok',emoji:'⛰️'},
    {key:'padang',name:'Padang Nan Luas',emoji:'🌾'},
    {key:'lainnya',name:'Lainnya',emoji:'🧭'}
];
function regionFor(name) {
    const lower = name.toLowerCase();
    if (lower.includes('buya')) return 'buya';
    if (lower.includes('kugnae') || lower.includes('kuburan')) return 'kugnae';
    if (lower.includes('belantara')) return 'belantara';
    if (lower.includes('mistik nexia ii')) return 'mistik2';
    if (lower.includes('pk')) return 'pk';
    if (lower.includes('mistik nexia')) return 'mistik';
    if (lower.includes('jepang')) return 'jepang';
    if (lower.includes('kutub') || lower.includes('artic')) return 'kutub';
    if (lower.includes('padang')) return 'padang';
    if (lower.includes('perampok')) return 'perampok';
    return 'lainnya';
}
const mobs = {};
const imageFiles = {};
const locations = [];
const usedItems = new Set();
for (const [key, meta] of Object.entries(source.defaultMobsDb)) {
    mobs[key] = {key,...meta,locations:[],drops:[]};
    const candidates = [meta.look + '_' + meta.color + '.png',key + '.png',meta.look + '.png'];
    imageFiles['mob:' + key] = candidates.map(name => path.join(website,'assets/mobs',name)).find(name => fs.existsSync(name)) || null;
}
for (const [name, group] of Object.entries(source.wikiData)) {
    const key = 'location-' + locations.length;
    const row = {key,name,region:regionFor(name),coords:group.coords || null,mobs:Object.keys(group.mobs || {}),dropMap:group.mobs || {}};
    locations.push(row);
    for (const [mobKey, drops] of Object.entries(group.mobs || {})) {
        if (!mobs[mobKey]) throw new Error('Unknown public mob: ' + mobKey);
        mobs[mobKey].locations.push(key);
        for (const item of drops) {
            if (!mobs[mobKey].drops.includes(item)) mobs[mobKey].drops.push(item);
            usedItems.add(item);
        }
    }
}
const itemRows = {};
for (const key of usedItems) {
    itemRows[key] = {key,...(items[key] || {name:key.replaceAll('_',' '),type:18,icon:null,job:0})};
    const file = path.join(website,'assets/all_item_aset',itemRows[key].icon + '.png');
    imageFiles['item:' + key] = fs.existsSync(file) ? file : null;
}
const recipeRows = recipes.map(row => ({result:row.result,ingredients:row.ingredients}));
const recipeNames = {};
for (const row of recipes) {
    recipeNames[row.result] = items[row.result]?.name || row.result.replaceAll('_',' ');
}
const activeRegions = regions.filter(region => locations.some(location => location.region === region.key));
const publicData = {asOf:'6 November 2026',regions:activeRegions,locations,mobs:Object.values(mobs),items:itemRows,recipes:recipeRows,recipeNames};
fs.writeFileSync(path.join(project,'data/mobs-public-base.json'),JSON.stringify(publicData));
fs.writeFileSync(path.join(project,'data/mob-image-inputs.json'),JSON.stringify(imageFiles));
console.log(JSON.stringify({mobs:publicData.mobs.length,locations:locations.length,regions:activeRegions.length,dropItems:usedItems.size,missingImages:Object.values(imageFiles).filter(value=>!value).length}));
