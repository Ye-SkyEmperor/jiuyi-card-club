'use strict';
const scope=new URL(self.registration.scope);
const CACHE='liuqi-card-club-743d9c7d84e00c'+(scope.pathname==='/liuqi-card-club/'?'':':'+scope.pathname);
const known=new Set(["club.svg","disclaimer.html","fonts.txt","points-lines.js","r/05870d18f15d50e270e3.webp","r/05a2860db67a9a1085da.webp","r/05cc4550c758b74f70cb.webp","r/06630c908fda9babe3e6.webp","r/06d9dd9eaeefba6ed18f.webp","r/075120317c1c5b25ae6e.webp","r/0b3040678b8c5ba147aa.webp","r/0d9d87beb26bed0e6eac.webp","r/119b79ba53eb1e48018f.webp","r/129254dd04daf7d2b2b4.webp","r/133804c038cd05c598b3.webp","r/15d33d07e797d6a62f9d.webp","r/17c4697109b912830123.webp","r/185bfddbb924f6006147.webp","r/1a814e62aee35337e810.webp","r/1b70345ee97160f1b0cc.webp","r/1b73ec354be808a71248.webp","r/1e376695c2fc7328e6e0.webp","r/1f6515936f3363c1f404.webp","r/2037ae03beedde29046c.webp","r/24b231d3150b7e9d6efa.webp","r/2530fe01e1798b35c289.webp","r/26fe0f20240aaf4c663e.webp","r/273683d363139349d6e0.webp","r/285ee1f8e812eb6f07b7.webp","r/28c93f1fd094af09e6b1.webp","r/2ab89f629eaf0bd379bd.webp","r/2aeb87cd774fc3ca6680.webp","r/2afcc5cbb8c122ecf7bf.webp","r/2c94482bf6a8c8624caa.webp","r/2e5a8ec6140243342e39.webp","r/2f08878540c9ff232812.mp3","r/30622a4a689e2ed202ad.svg","r/338f75092dc53d9aafc8.woff2","r/34b07758f64c8c2eacaf.bin","r/3623639a84d2391bc79b.webp","r/372b408e631fdd73bad7.woff2","r/386b908c26422d7fb0e4.webp","r/3a1c110a6480ba5b8e20.webp","r/3ac84f5f425538904deb.webp","r/3b22abf615922df01f0c.webp","r/3c4ee7954f0529159c3b.webp","r/3f0a34b15cc3053f991d.webp","r/41ce30eaa3b8a1c54524.webp","r/42aaa24d3b64a5d68f14.svg","r/453751fc9ac954f0cfc2.webp","r/4e0ca76500ac266dca77.webp","r/4e66cc6fe7475054a384.webp","r/517fb6e701d60de5f0ca.webp","r/5508ef1b49a0191140db.webp","r/57f15971904867d2a29d.webp","r/58971a12e3377b7c0a24.webp","r/599bee66a73ea53ef1fd.woff2","r/60b609b2eea5099cffbb.webp","r/6386e2f1fe24a447c49b.webp","r/68e96e5b3c519f365329.webp","r/6a6f8334e6f9b2b1ec2c.webp","r/6bd9487060f3f6ecc622.webp","r/70472b5c46687ae085ee.webp","r/70c73d083f5ca527bbaf.webp","r/7130423bcffe04065127.woff2","r/7342da453b363cb3ccb7.webp","r/75b79ae5e3594d8f0430.webp","r/76160a69cfb4221c839c.bin","r/7673e2ebd8a007b773c7.webp","r/7917ab6b1bdc0ef3c032.webp","r/79594fe256d3f6fbfa9f.webp","r/7cfb43094b050b7a2171.webp","r/7edb63bedf5df608f8ad.ogg","r/7f982df69b91d0deb6f4.webp","r/80d58c69a9a055bcd3d1.webp","r/88238afeab45a9a50c22.webp","r/88702f26b1f27e51181b.webp","r/8c73250fbbb8c1b7a670.webp","r/8d90bf4ee8df02b5444e.webp","r/8f8529223a6feb4a46df.webp","r/91ffb590adfae094223e.webp","r/94b44ade8c4120fd2cb3.webp","r/965474212c7f7ed1660e.bin","r/97786f3ce91be5de7bba.webp","r/9baa3f4ca1d702614e0e.webp","r/9cb0e3d0524dfaa0841d.webp","r/9d64b51f42364aec9001.webp","r/9e3e88b33e4da8037ec2.webp","r/a0327bcb24a1be30d7a3.webp","r/a2478e08b4b789c265e9.webp","r/a5c05d57cf4674703014.webp","r/a5c3d0bfff210c71e5d9.webp","r/a82f29294c6d349e8be1.webp","r/a9275af8b9d11b8d4925.webp","r/aafe06b59303ea701c26.webp","r/aba862a57e3c8cef3736.webp","r/ae0ba93c02f2219e0b7b.webp","r/af12734f4372a25d87dc.webp","r/b39bf21350fe762adc5c.webp","r/b57923bff599074acaa1.webp","r/b761ba2170aeb7a1fa4a.webp","r/b7de47852920bcb141ae.webp","r/bc93c0b6c734f2d3b5f4.webp","r/c195df8792928dffabb1.webp","r/c2cb894f34599d757f64.webp","r/c40d192794a7023ec77a.svg","r/c7298c4155d1844f4523.webp","r/c808d39f0a4fc571a5c0.webp","r/c85ed08d4116f5444a0c.webp","r/ccabac2443fa57a7d17f.webp","r/ce7300834b2bd5102ca1.webp","r/d3ceb827550f07da97c1.bin","r/d421ff6ea8f2f053ebf4.webp","r/d4cfd01251c03794e413.webp","r/d5287086865d9de549bf.webp","r/d613d927d7c41b5d31a0.webp","r/d7028ccaa65f4ce2cac3.webp","r/d85182a99e8bfdb65881.webp","r/dd5613d962381f52b1d0.webp","r/e2255e10fecebc7bdc0e.webp","r/e5b3b921ede4c089c0c7.mp3","r/e8dbbc03b682b34efc1e.webp","r/ea211c569c4f6e61c7ad.webp","r/edcc1ddf3170d3a3baf6.webp","r/f16025df1ce195cdf090.webp","r/f453a337097457c329c2.woff2","r/f50b6e286edaff625516.webp","r/f5cded0287307c90a544.webp","r/f76bef3f95d340166ba1.webp","r/f896a1e7a8ff7d4b600a.webp","r/ff260911c81ed9b21e48.webp","reader.js","table.css","table.js","index.html"].map(file=>new URL(file,scope).href));
const index=new URL('index.html',scope).href;
const SHELL={"club.svg":"fb382f457e70d297073868e663bf630f388bea8c944c3fbc8518a16b98761597","disclaimer.html":"01d7ed141731b9549f601396b0dbd9f7deead7599fd59cd4a137af4ba468f7a8","fonts.txt":"7d7750ae29108196d783a85c5c5f44ac66f54a095916e2e2438ee2c0583d3774","points-lines.js":"85ca94b85d3f873f099934d6066e5497c87e800020a742e983c8320ac5a52f0b","reader.js":"0de14d3f7b6be8c6d71cc6518035f58da85b6fb236df2c7abe835d1d8ab0dbbe","table.css":"79ba26a7b33927e011e5e29efff4e015ee68bc3f79590e962824c3a9887b8ebb","table.js":"5c197fb55091952484f41099ed00625ea160a096ebfde9ba7425b7ecebebb34b","index.html":"f8918de7005d0c5b84ade73d5c00a29b5052d01cedcba0f2eca7a49c60e7369e"};
// The old registration may still serve an offline tab. Its cache remains read-only.
const formerScope=new URL('/jiuyi-card-club/',scope);
const formerVersions=[['jiuyi-card-club-72742ef0ca60bb',135],['jiuyi-card-club-8bac02ea391be1',135],['jiuyi-card-club-5203534485ddba',135],['jiuyi-card-club-80568dc5304d35',133]];
const previousVersions=[['liuqi-card-club-873c95d81ad249',134],['liuqi-card-club-275e000e1fec6a',137],['liuqi-card-club-73b366c1967bcf',137],['liuqi-card-club-1b43df6b4aa73b',136],['liuqi-card-club-ad1de652b0c37a',136],['liuqi-card-club-294e48905883be',136],['liuqi-card-club-8ebf71ded53cde',136],['liuqi-card-club-7a836e9f680907',136],['liuqi-card-club-8d9e20de485480',136],['liuqi-card-club-8616e056648ddf',136],['liuqi-card-club-bd65f9221c0a26',136],['liuqi-card-club-3dc5b546e28ccb',135],['liuqi-card-club-8f400aecbe2a43',135],['liuqi-card-club-156b69f64dddd9',135],['liuqi-card-club-4212c0a0ca0b04',135]];
// v2.2.2 still used a single unscoped key. savedVersion checks all URLs.
previousVersions.unshift(['liuqi-card-club-4a6f4663b5bbdb',134]);
async function savedVersion(name,count,base=scope){
 if(!await caches.has(name))return null;
 const bucket=await caches.open(name),keys=await bucket.keys();
 if(keys.length!==count||!keys.every(k=>k.url.startsWith(base.href))||!await bucket.match(new URL('index.html',base).href))return null;
 return {bucket,base};
}
async function verified(response,file){
 if(!response||!response.ok||response.type==='opaque')return false;
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
 const hex=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
 return SHELL[file]?hex===SHELL[file]:file.startsWith('r/'+hex.slice(0,20)+'.');
}
// Upgrade only a complete, explicitly saved offline copy. Fetch the delta
// before switching workers. An interrupted update keeps the old game playable.
async function migrate(){
 let old=null;
 for(const [name,count] of previousVersions){
   old=await savedVersion(name,count);
   if(old)break;
 }
 if(!old&&scope.pathname==='/liuqi-card-club/'){
   for(const [name,count] of formerVersions){
     old=await savedVersion(name,count,formerScope);
     if(old)break;
   }
 }
 if(!old)return;
 const next=await caches.open(CACHE);
 const list=Array.from(known).filter(url=>url!==index);let cursor=0;
 async function transfer(url){
   const file=url.slice(scope.href.length);
   if(await verified(await next.match(url),file))return;
   let res=await old.bucket.match(new URL(file,old.base).href);
   if(!await verified(res,file)){
     res=await fetch(url+'?update='+encodeURIComponent(CACHE),{cache:'reload',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
     if(!await verified(res,file))throw Error('Incomplete game update');
   }else if(old.base.href!==scope.href){
     // Rebase relative CSS imports and resource URLs onto the new scope.
     const headers=new Headers(res.headers);
     headers.delete('content-encoding');
     headers.delete('content-length');
     res=new Response(res.body,{headers});
   }
   await next.put(url,res);
 }
 async function copy(){while(cursor<list.length)await transfer(list[cursor++])}
 const results=await Promise.allSettled([copy(),copy(),copy()]);
 const failed=results.find(r=>r.status==='rejected');
 if(failed)throw failed.reason;
 await transfer(index);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 try{await migrate()}catch(err){
   // A new path has no active worker yet. Enable manual resume via the save panel
   // even when storage is full or connectivity was lost during the copy.
   if(self.registration.active)throw err;
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim();
 if(!await caches.has(CACHE))return;
 const now=new Set((await (await caches.open(CACHE)).keys()).map(k=>k.url));
 if(!Array.from(known).every(k=>now.has(k)))return;
 for(const [name,count] of previousVersions)if(await savedVersion(name,count))await caches.delete(name);
})()));
self.addEventListener('fetch',e=>{
 const req=e.request;
 if(req.method!=='GET'||req.headers.has('range'))return;
 const u=new URL(req.url);
 if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 u.search='';u.hash='';
 const url=u.href===scope.href?index:u.href;
 if(!known.has(url))return;
 e.respondWith((async()=>{
   try{
     const snap=await caches.match(url,{cacheName:CACHE});
     if(snap)return snap;
   }catch(err){}
   return fetch(req);
 })());
});
