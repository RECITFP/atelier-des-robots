(function(root){'use strict';
const prefix='atelier.projects.v1.';
function read(storage,key){const raw=storage.getItem(prefix+key);if(!raw)return {version:1,active:null,items:[]};const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.items)||data.items.some(x=>!x.id||!x.name||!x.doc?.state))throw Error('Liste de projets illisible.');return data;}
function write(storage,key,data){storage.setItem(prefix+key,JSON.stringify(data));}
function add(data,doc,name,id){const item={id,name:name.trim().slice(0,60)||'Mon projet',updated:new Date().toISOString(),doc};data.items.push(item);data.active=id;return item;}
root.RobotProjects={read,write,add};if(typeof module!=='undefined')module.exports=root.RobotProjects;
})(globalThis);
