const fs=require('fs');
const path=require('path');
const vm=require('vm');
const project=path.resolve(__dirname,'..');
const website=path.resolve(project,'..');
const base=JSON.parse(fs.readFileSync(path.join(project,'data/items-base.json'),'utf8'));
const context=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(website,'wiki_data.js'),'utf8')+'\nthis.publicWiki={defaultItemsDb,defaultMobsDb,wikiData};',context);
const wiki=context.publicWiki;
const names=Object.assign({},wiki.defaultItemsDb,JSON.parse(fs.readFileSync(path.join(website,'items_db.json'),'utf8')));
const sources={};
for(const [location,group] of Object.entries(wiki.wikiData)) {
    for(const [mobKey,items] of Object.entries(group.mobs||{})) {
        for(const item of items) {
            if(!sources[item]) sources[item]=[];
            sources[item].push({mob:wiki.defaultMobsDb[mobKey]?.name||mobKey,location,coords:group.coords||null});
        }
    }
}
const pictures={};
for(const [key,item] of Object.entries(base.equipment)) {
    names[key]={name:item.ItmDescription,type:item.ItmType,icon:item.ItmIcon,color:item.ItmIconColor,job:item.ItmPthId};
    if(fs.existsSync(path.join(website,'assets/all_item_aset',item.ItmIcon+'.png'))) pictures['i'+item.ItmIcon]='../assets/all_item_aset/'+item.ItmIcon+'.png';
    if(key!==item.ItmIdentifier) sources[key]=sources[item.ItmIdentifier]||[];
}
const payload={...base,keys:['burgundy_shield'],names,pictures,sources,recipes:JSON.parse(fs.readFileSync(path.join(website,'creations.json'),'utf8'))};
fs.writeFileSync(path.join(project,'data/items-public.js'),'window.NexiaWikiItemData='+JSON.stringify(payload).replaceAll('<','\\u003c')+';\n');
console.log(JSON.stringify({items:Object.keys(base.equipment).length,dropItems:Object.keys(sources).length}));
