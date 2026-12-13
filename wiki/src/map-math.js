(() => {
  const math={
    fit(map,width,height,padding=20){return Math.min((width-padding*2)/map.width,(height-padding*2)/map.height);},
    world(point,view){return {x:(point.x-view.width/2)/view.zoom+view.x,y:(point.y-view.height/2)/view.zoom+view.y};},
    screen(point,view){return {x:(point.x-view.x)*view.zoom+view.width/2,y:(point.y-view.y)*view.zoom+view.height/2};},
    tile(point,map){if(point.x<0||point.y<0||point.x>=map.width||point.y>=map.height)return null;return {x:Math.floor(point.x/map.cell),y:Math.floor(point.y/map.cell)};},
    clamp(view,map){const halfX=view.width/(2*view.zoom),halfY=view.height/(2*view.zoom);view.x=halfX>=map.width/2 ? map.width/2 : Math.max(halfX,Math.min(map.width-halfX,view.x));view.y=halfY>=map.height/2 ? map.height/2 : Math.max(halfY,Math.min(map.height-halfY,view.y));return view;},
    zoomAt(view,next,anchor){const point=this.world(anchor,view);return {...view,zoom:next,x:point.x-(anchor.x-view.width/2)/next,y:point.y-(anchor.y-view.height/2)/next};}
  };
  if(typeof module!=='undefined'&&module.exports)module.exports=math;
  else window.NexiaMapMath=math;
})();
