/* 六七牌社 · pure rules and state transitions. Card id is unique, strength ignores suit. */
(function(root, factory){
  if(typeof module!=='undefined' && module.exports) module.exports=factory(require('./progress.js'));
  else root.DDZ=factory(root.Club);
})(this, function(Club){
'use strict';
const ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2','小王','大王'];
const SUITS=['♠','♥','♣','♦'];
const names={single:'单牌',pair:'对子',triple:'三张',t1:'三带一',t2:'三带一对',q1:'四带两张',q2:'四带两对',line:'顺子',pairs:'连对',plane:'飞机',p1:'飞机带单',p2:'飞机带对',bomb:'炸弹',rocket:'王炸'};
const rank=id=>id<52?id>>2:id-39;
const label=id=>(id<52?SUITS[id%4]:'')+ranks[rank(id)];
const sort=(cards)=>cards.slice().sort((a,b)=>rank(b)-rank(a)||(a%4)-(b%4));
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const empty=()=>new Array(15).fill(0);
function counts(cards){const c=empty();for(const id of cards)c[rank(id)]++;return c}
const shape=(type,high,n)=>({type,high,n});
const heavy=m=>m.type==='bomb'||m.type==='rocket';
function beats(a,b){
  if(!a)return false;
  if(!b)return true;
  if(b.type==='rocket')return false;
  if(a.type==='rocket')return true;
  if(a.type==='bomb'&&b.type!=='bomb')return true;
  return a.type===b.type && a.n===b.n && a.high>b.high;
}
function classify(cards){
  const n=cards.length;
  if(!n||n>20||new Set(cards).size!==n||cards.some(v=>!Number.isInteger(v)||v<0||v>53))return null;
  const c=counts(cards), by=[[],[],[],[],[]],active=[];
  for(let r=0;r<15;r++)if(c[r]){active.push(r);by[c[r]].push(r)}
  const k=active.length,top=active[k-1],single=by[1],pair=by[2],tri=by[3],quad=by[4];
  if(k===1)return shape(['','single','pair','triple','bomb'][n],top,n);
  if(n===2&&c[13]&&c[14])return shape('rocket',14,n);
  if(k===2&&tri.length===1&&n<=5)return shape(n===4?'t1':'t2',tri[0],n);
  if(k===3&&quad.length===1&&(single.length===2||pair.length===2))
    return shape(single.length?'q1':'q2',quad[0],n);
  if(top<12 && top-active[0]===k-1){
    if(k>=5&&single.length===k)return shape('line',top,n);
    if(k>=3&&pair.length===k)return shape('pairs',top,n);
    if(k>=2&&tri.length===k)return shape('plane',top,n);
  }
  if(tri.length>=2 && !quad.length && tri[tri.length-1]<12 && tri[tri.length-1]-tri[0]===tri.length-1){
    if(single.length+pair.length*2===tri.length)return shape('p1',tri[tri.length-1],n);
    if(!single.length&&pair.length===tri.length)return shape('p2',tri[tri.length-1],n);
  }
  return null;
}
// Exact enumeration by rank multiplicity. Equivalent suit permutations are collapsed.
function enumerate(c, target){
  const moves=[], take=empty();
  function put(type,high,n){
    const m=shape(type,high,n);
    if(!beats(m,target))return;
    const use=[];
    for(let j=0;j<15;j++)if(take[j])use.push(j,take[j]);
    m.use=use;
    moves.push(m);
  }
  function needs(type){return !target||target.type===type}
  function attachments(type,high,n,count,stride,allowPair){
    if(!needs(type)||target&&(n!==target.n||high<=target.high))return;
    const pool=[];
    for(let j=0;j<15;j++)if(!take[j]&&c[j]>=stride)pool.push(j);
    function visit(at,left){
      if(!left){put(type,high,n);return}
      if((pool.length-at)*(allowPair?2:1)<left)return;
      for(let i=at;i<pool.length;i++){
        const j=pool[i];
        take[j]=stride;
        visit(i+1,left-1);
        if(allowPair&&left>=2&&c[j]>=2){take[j]=2;visit(i+1,left-2)}
        take[j]=0;
      }
    }
    visit(0,count);
  }
  if(target&&target.type==='rocket')return moves;
  if(c[13]&&c[14]){take[13]=take[14]=1;put('rocket',14,2);take[13]=take[14]=0}
  for(let r=0;r<15;r++){
    const size=c[r];
    if(!size)continue;
    if(needs('single')){take[r]=1;put('single',r,1)}
    if(size>=2&&needs('pair')){take[r]=2;put('pair',r,2)}
    if(size>=3){
      take[r]=3;
      if(needs('triple'))put('triple',r,3);
      attachments('t1',r,4,1,1,false);
      attachments('t2',r,5,1,2,false);
    }
    if(size===4){
      take[r]=4;put('bomb',r,4);
      attachments('q1',r,6,2,1,false);
      attachments('q2',r,8,2,2,false);
    }
    take[r]=0;
  }
  for(let mult=1;mult<=3;mult++){
    const type=['','line','pairs','plane'][mult],min=[0,5,3,2][mult];
    if(target&&!needs(type)&&!(mult===3&&(needs('p1')||needs('p2'))))continue;
    for(let start=0;start<=12-min;start++){
      for(let r=start;r<12&&c[r]>=mult;r++){
        take[r]=mult;
        const len=r-start+1;
        if(len<min)continue;
        if(needs(type))put(type,r,len*mult);
        if(mult===3){
          if(len<=5)attachments('p1',r,len*4,len,1,true);
          if(len<=4)attachments('p2',r,len*5,len,2,false);
        }
      }
      take.fill(0);
    }
  }
  return moves;
}
function fits(c,m){
  for(let i=0;i<m.use.length;i+=2)if(c[m.use[i]]<m.use[i+1])return false;
  return true;
}
function adjust(c,m,sign){
  for(let i=0;i<m.use.length;i+=2)c[m.use[i]]+=sign*m.use[i+1];
}
function materialize(hand,m,prefer){
  const want=empty(), out=[];
  for(let i=0;i<m.use.length;i+=2)want[m.use[i]]=m.use[i+1];
  const ordered=prefer?hand.slice().sort((a,b)=>Number(prefer.has(b))-Number(prefer.has(a))):hand;
  for(const id of ordered)if(want[rank(id)]>0){want[rank(id)]--;out.push(id)}
  return orderedPlay(out,m);
}
function orderedPlay(cards,m){
  let core=0;
  if(['t1','t2','q1','q2'].includes(m.type))core=1;
  if(m.type==='p1'||m.type==='p2')core=m.n/(m.type==='p1'?4:5);
  const order=sort(cards);
  if(!core)return order;
  const isCore=id=>rank(id)<=m.high&&rank(id)>m.high-core;
  return order.filter(isCore).concat(order.filter(id=>!isCore(id)));
}
function shuffle(random=Math.random){
  const cards=list(54,i=>i);
  for(let i=53;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
  return cards;
}
function deal(options={},random=Math.random){
  const deck=shuffle(random),starter=Math.floor(random()*3);
  return {version:1,stage:'bid',hands:list(3,i=>sort(deck.slice(i*17,i*17+17))),kitty:deck.slice(51),turn:starter,starter,
    mode:options.mode==='score'?'score':'rob',level:[1,2].includes(options.level)?options.level:0,
    bids:[],caller:-1,leading:-1,highBid:0,rob:0,boss:-1,base:1,mult:1,bombs:0,
    top:null,leader:-1,passes:0,plays:[0,0,0],trick:1,history:[],winner:-1,result:null,revision:0};
}
// The first three decisions already follow the table clockwise (bottom, left, right).
// Rebuild the contenders from the log so an in-progress saved auction needs no extra state.
function robQueue(g){
  const candidates=g.bids.slice(0,3).filter(b=>b.value).map(b=>b.who);
  for(const b of g.bids.slice(3)){
    if(b.value)return [b.who]; // a second positive decision wins immediately
    candidates.shift();
  }
  return candidates;
}
function bidRound(g,index=g.bids.length){
  return g.mode==='rob'&&index>=3?2:1;
}
function bidLabel(g,index){
  const b=g.bids[index];
  if(g.mode==='score')return b.text;
  if(!b.value)return '放弃';
  // v1.0.1 recorded the same label for every positive bid.
  return index===g.bids.findIndex(x=>x.value)?'抢夺上位':'夺权';
}
function bidOptions(g){
  if(g.stage!=='bid')return [];
  if(g.mode==='score'){
    const out=[{value:0,text:'不叫'}];
    for(let score=g.highBid+1;score<=3;score++)out.push({value:score,text:score+' 分'});
    return out;
  }
  return [{value:0,text:'放弃'},{value:1,text:g.caller<0?'抢夺上位':'夺权'}];
}
function bid(g,who,value){
  if(g.stage!=='bid'||g.turn!==who)return false;
  const choice=bidOptions(g).find(b=>b.value===value);
  if(!choice)return false;
  if(value){
    if(g.caller<0)g.caller=who;
    else if(g.mode==='rob')g.rob++;
    g.leading=who;g.highBid=value;
  }
  g.bids.push({who,value,text:choice.text});g.revision++;
  Club.refresh(g);
  if(g.bids.length<3&&g.highBid!==3){g.turn=(who+1)%3;return true}
  if(g.caller<0){g.stage='redeal';return true}
  if(g.mode==='rob'){
    const remaining=robQueue(g);
    if(remaining.length>1){g.turn=remaining[0];return true}
    g.leading=remaining[0];
  }
  g.boss=g.leading;g.turn=g.boss;g.base=g.highBid;g.stage='play';
  g.hands[g.boss]=sort(g.hands[g.boss].concat(g.kitty));
  return true;
}
function check(g,who,cards){
  if(g.stage!=='play'||who!==g.turn)return '还没轮到你';
  if(!cards.length)return g.top?'':'首出必须出牌';
  if(cards.some(id=>g.hands[who].indexOf(id)<0))return '牌已不在手中';
  const m=classify(cards);
  if(!m)return '牌型不成立';
  if(!beats(m,g.top)){
    if(g.top.type==='rocket')return '王炸最大';
    if(g.top.type!==m.type||m.n!==g.top.n)return '请出'+g.top.n+'张的'+names[g.top.type]+'或炸弹';
    return '点数要更大';
  }
  return '';
}
function settle(g,who){
  const bossWins=who===g.boss;
  let spring='';
  if(bossWins&&g.plays.every((n,i)=>i===g.boss||n===0))spring='春天';
  else if(!bossWins&&g.plays[g.boss]===1)spring='反春';
  g.result=Club.calculate(g,bossWins,spring);
  g.mult=g.result.accounting.mult;
  g.winner=who;g.stage='end';g.turn=who;
}
function play(g,who,cards){
  if(!Array.isArray(cards)||check(g,who,cards))return false;
  g.revision++;
  if(!cards.length){
    g.history.push({who,cards:[],trick:g.trick});
    g.passes++;
    if(g.passes===2){g.turn=g.leader;g.passes=0;g.top=null;g.trick++}
    else g.turn=(who+1)%3;
    return true;
  }
  const m=classify(cards);
  const used=new Set(cards);
  g.hands[who]=g.hands[who].filter(x=>!used.has(x));
  g.leader=who;g.passes=0;g.plays[who]++;
  g.top=Object.assign(m,{who,cards:orderedPlay(cards,m),trick:g.trick});
  if(heavy(m)){g.bombs++;Club.refresh(g)}
  g.history.push(g.top);
  if(!g.hands[who].length)settle(g,who);else g.turn=(who+1)%3;
  return true;
}
function validate(g){
  try {
    if(!g||g.version!==1||!['bid','play','end','redeal'].includes(g.stage)||![0,1,2].includes(g.turn)||g.hands.length!==3||g.kitty.length!==3)return false;
    const played=[].concat(...g.history.map(x=>x.cards));
    const deck=[].concat(...g.hands,played,g.boss===-1?g.kitty:[]);
    if(deck.length!==54||new Set(deck).size!==54||deck.some(id=>!Number.isInteger(id)||id<0||id>=54))return false;
    if(g.top&&(!classify(g.top.cards)||g.top.who!==g.leader))return false;
    if(g.stage==='play')return g.hands.every(a=>a.length>0)&&g.boss>=0&&g.boss<=2;
    if(g.stage==='end')return g.hands[g.winner].length===0&&g.result.scores.reduce((a,b)=>a+b,0)===0;
    return g.boss===-1&&g.hands.every(a=>a.length===17);
  }catch(e){return false}
}
return {ranks,SUITS,names,rank,label,sort,list,empty,counts,shape,heavy,beats,classify,enumerate,fits,adjust,materialize,orderedPlay,shuffle,deal,robQueue,bidRound,bidLabel,bidOptions,bid,check,play,validate};
});;
/* Public profiles and deterministic tie-breaking for the two computer seats. */
(function(root,make){
 if(typeof module!=='undefined'&&module.exports)module.exports=make(require('./rules.js'));
 else root.PlayStyle=make(root.DDZ);
})(this,function(D){
'use strict';
const bySeat=[0,2,1,7,8,6,6,4,3,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,5,28,29,30,31,32,33,34,35];
const profiles=[
 {"name":"诀","type":"进攻","trait":"果决，喜欢接连领牌","bid":"积极","bidding":"有长牌可走、大牌可接，就敢跟着夺权","split":"肯拆小对补顺子，先把长牌打掉","bomb":"主动","bombing":"夺回牌权能连出两组，就愿意早炸","team":"队友领牌时先让，对手接走后立刻抢回来","key":"rush","call":0.84,"breaks":0.65,"long":0.82,"press":0.5,"fuse":0.77,"support":0.2},
 {"name":"庄方宜","type":"控场","trait":"沉着，要把关键一手攥在自己手里","bid":"审慎","bidding":"有大牌能收回牌权才争，复判更谨慎","split":"宁可缩短顺子，也要保住大对","bomb":"留到关键时","bombing":"大牌还能管住就先不炸，留给最后一次拦截","team":"队友只剩一两张时，先用大牌拦军阀，再换小牌","key":"control","call":-0.54,"breaks":-0.75,"long":-0.15,"press":0.57,"fuse":-0.83,"support":0.4},
 {"name":"洁尔佩塔","type":"协作","trait":"体贴，愿意把最后一手让给同伴","bid":"审慎","bidding":"手牌一般时更愿当拓荒者，牌很顺才争","split":"愿拆小对，给只剩一张的队友留小单","bomb":"看时机","bombing":"炸后能让下家的队友接牌，才愿意提前炸","team":"下家队友剩两张时，优先试出最小的对子","key":"assist","call":-0.81,"breaks":0.28,"long":0.06,"press":-0.42,"fuse":-0.13,"support":1},
 {"name":"陈千语","type":"进攻","trait":"爽快，别人出招就想接","bid":"积极","bidding":"手里有几张能压人的大单牌，就敢应战","split":"为接住关键一手，敢把中对拆成单牌","bomb":"看时机","bombing":"一般先用刚好能压住的牌，不轻易抬到炸弹","team":"军阀抢走队友的牌权时，优先接回来","key":"duel","call":0.76,"breaks":0.91,"long":0.15,"press":-0.38,"fuse":0.04,"support":0.28},
 {"name":"佩丽卡","type":"均衡","trait":"稳健，优势在谁手里就让谁打","bid":"适中","bidding":"沿用当前难度的夺权判断","split":"能少打一手才拆，代价相近就保留完整牌型","bomb":"看时机","bombing":"沿用当前难度的出炸判断","team":"保留现有配合习惯，作为同难度的对照","key":"standard","call":0,"breaks":0,"long":0,"press":0,"fuse":0,"support":0},
 {"name":"大潘","type":"豪放","trait":"豪爽，牌权一到手就想打大牌型","bid":"积极","bidding":"有炸弹或成片的连对，首轮更愿意抢","split":"优先凑能带走散牌的飞机或三带","bomb":"主动","bombing":"中盘炸回牌权后，趁势甩出手里张数最多的一组","team":"自己先压住军阀，抢到牌权再给队友送小牌","key":"feast","call":0.97,"breaks":0.72,"long":0.88,"press":0.13,"fuse":1,"support":0.17},
 {"name":"管理员","type":"战术","trait":"冷静，先想最后两手怎么走","bid":"适中","bidding":"先看自己能否重新拿到牌权，再决定复判","split":"拆完能留下整手可出的牌，才愿意拆","bomb":"看时机","bombing":"偏爱炸完只剩一手的局面","team":"看座次和剩余张数，决定谁更适合收尾","key":"route","call":0.02,"breaks":0.18,"long":0.27,"press":0.12,"fuse":0.06,"support":0.52},
 {"name":"小刻","type":"豪放","trait":"性急，总想一把打掉最多的牌","bid":"积极","bidding":"手牌整齐就想先抢，复判再看大牌","split":"为了多出一两张，肯把顺子两头的对子拆开","bomb":"主动","bombing":"拿回牌权能立刻甩出长牌就肯炸","team":"队友牌多时自己先跑，队友报单后才明显让牌","key":"sprint","call":0.82,"breaks":0.94,"long":1,"press":0.15,"fuse":0.8,"support":0.06},
 {"name":"米米诺","type":"协作","trait":"勤快，擅长替队友接下一手","bid":"适中","bidding":"有几副对子可以接牌时愿意争","split":"愿拆小三张成对，保留多次接牌的机会","bomb":"看时机","bombing":"军阀用大牌抢走节奏时，愿意出炸解围","team":"队友领出对子被压，自己接住后再领小对","key":"relay","call":0.03,"breaks":0.39,"long":0.3,"press":0.23,"fuse":0.06,"support":0.78},
 {"name":"祀","type":"战术","trait":"讲究效率，最烦零碎地出牌","bid":"适中","bidding":"长顺和三带牌多时愿意争，散牌多时收手","split":"肯拆对子给飞机带单，尽量减少剩余手数","bomb":"留到关键时","bombing":"炸完仍有很多小单时，宁愿先等","team":"自己只剩一两手时积极争先，否则让队友领牌","key":"efficiency","call":0.04,"breaks":0.83,"long":0.98,"press":-0.08,"fuse":-0.56,"support":0.17},
 {"name":"明河","type":"控场","trait":"从容，喜欢有进有退","bid":"审慎","bidding":"有两次拿回牌权的机会才愿意复判","split":"把连续点数尽量保住，习惯先清顺子外的杂牌","bomb":"留到关键时","bombing":"大牌耗尽后再动炸弹","team":"队友已经领出长牌时，尽量不打断","key":"flow","call":-0.58,"breaks":-0.75,"long":0.17,"press":-0.14,"fuse":-0.74,"support":0.5},
 {"name":"提弗洛斯","type":"控场","trait":"强势，喜欢把对手逼到出不起","bid":"积极","bidding":"大对和高单多时愿意争到底","split":"留住能压人的高对，必要时拆中对接单","bomb":"主动","bombing":"对手几次把牌权拿回去后，倾向直接炸断","team":"队友还没接手时，宁可用大牌逼军阀先过","key":"pressure","call":0.81,"breaks":0.33,"long":-0.22,"press":0.93,"fuse":0.69,"support":0.11},
 {"name":"噗切娜","type":"防守","trait":"护短，队友一受压就上前帮忙","bid":"审慎","bidding":"同样的牌力，更愿意当有同伴的拓荒者","split":"自己出牌时护对，替队友接牌时愿拆","bomb":"看时机","bombing":"军阀刚压住快出完的队友时，更舍得炸","team":"队友占先时跟着过，被军阀截住时积极补位","key":"protect","call":-0.76,"breaks":-0.35,"long":0.12,"press":0.15,"fuse":0.06,"support":0.77},
 {"name":"梨诺","type":"均衡","trait":"讲究节奏，喜欢有铺垫的收尾","bid":"适中","bidding":"有长牌开局，也有大牌收尾时更想抢","split":"优先保留能整组领出的连对，先处理散单","bomb":"留到关键时","bombing":"更喜欢把炸弹留到倒数一两手","team":"队友已打出大组合时主动让过，保留自己的整组牌","key":"rhythm","call":-0.06,"breaks":-0.66,"long":0.38,"press":-0.25,"fuse":-0.57,"support":0.51},
 {"name":"弭弗","type":"豪放","trait":"火爆，最看不得对手连着领牌","bid":"积极","bidding":"手里有硬牌时，别人先抢反而更想跟","split":"对手连着领牌时，敢拆大对压单","bomb":"主动","bombing":"对手刚夺回牌权又打出大牌时，最想直接炸","team":"替队友打断军阀，拿到牌权也愿意自己先走","key":"disrupt","call":0.7,"breaks":0.7,"long":0.01,"press":0.63,"fuse":0.94,"support":0.26},
 {"name":"卡缪","type":"控场","trait":"严密，喜欢封住对手的退路","bid":"适中","bidding":"能同时管住单牌和对子时才更愿复判","split":"留一张大单和一副大对，尽量不混作带牌","bomb":"留到关键时","bombing":"对手剩牌很少而常规牌压不住时才炸","team":"军阀剩一张就领对子，剩两张则偏向领三张或长牌","key":"deny","call":-0.03,"breaks":-0.42,"long":-0.03,"press":0.28,"fuse":-0.77,"support":0.31},
 {"name":"汤汤","type":"奇袭","trait":"机灵，专挑别人不愿接的牌打","bid":"适中","bidding":"首轮敢试，复判时若回手牌不足就放弃","split":"肯拆小对试单，手里留着另一种出法","bomb":"看时机","bombing":"对手刚交过大牌时，更愿意炸回去","team":"军阀上次没跟的牌型，优先再试一次","key":"probe","call":0.03,"breaks":0.56,"long":-0.1,"press":-0.14,"fuse":0.14,"support":0.48},
 {"name":"洛茜","type":"进攻","trait":"紧追不放，对手手牌越少越积极","bid":"积极","bidding":"能打出短而有力的几手牌时更想争","split":"前段少拆，对手剩三四张时敢拆对追击","bomb":"看时机","bombing":"对手接近出完时，出炸意愿迅速上升","team":"让队友先走，自己盯住快出完的军阀","key":"pursuit","call":0.67,"breaks":0.34,"long":0.27,"press":0.38,"fuse":0.16,"support":0.35},
 {"name":"莱万汀","type":"豪放","trait":"干脆，喜欢一次把局面打穿","bid":"积极","bidding":"有完整炸弹和后续长牌，复判也敢继续","split":"肯拆小牌拼长顺，但尽量保全炸弹和王炸","bomb":"主动","bombing":"对手亮出强牌而自己能接长牌时，愿用王炸破局","team":"队友稳稳领牌就让，一旦被截就争取直接扳回","key":"burst","call":0.72,"breaks":0.56,"long":0.62,"press":0.47,"fuse":0.89,"support":0.19},
 {"name":"伊冯","type":"豪放","trait":"爱玩，偏爱意外的大场面","bid":"适中","bidding":"有王炸或两组特别整齐的牌时更想参与","split":"喜欢把对子拆作飞机带单，找一次出很多张的机会","bomb":"主动","bombing":"手里有两种炸法且利弊相近时，偏爱王炸","team":"队友牌多时自己先打大组合，快收尾时才让路","key":"show","call":0.08,"breaks":0.79,"long":0.94,"press":0.12,"fuse":0.81,"support":0.3},
 {"name":"艾尔黛拉","type":"协作","trait":"温和，不愿浪费同伴的好牌","bid":"审慎","bidding":"有整组长牌又有大牌接手才愿意抢","split":"习惯留着小单和小对，方便稍后让牌","bomb":"留到关键时","bombing":"队友还能接手时尽量不用，危险时才救场","team":"队友已经领牌时，哪怕自己能便宜地接上也多半让过","key":"gentle","call":-0.77,"breaks":-0.29,"long":0.18,"press":-0.51,"fuse":-0.78,"support":0.96},
 {"name":"余烬","type":"防守","trait":"坚决，习惯留一道保险","bid":"审慎","bidding":"牌里有可靠的拦截手段才愿意争","split":"很少拆大对，优先保全炸弹和双王","bomb":"留到关键时","bombing":"非紧急时留住最后一炸，对手快出完时果断拦","team":"队友负责消牌，自己保留能压住军阀的大牌","key":"guard","call":-0.56,"breaks":-1,"long":-0.06,"press":-0.09,"fuse":-1,"support":0.54},
 {"name":"别礼","type":"防守","trait":"慢热，但决定动手就想收尾","bid":"审慎","bidding":"手里散牌太多时，哪怕有大牌也少抢","split":"先把零散的小牌处理掉，把三带和顺子留完整","bomb":"留到关键时","bombing":"比起中途抢先，更喜欢炸完直接领最后一手","team":"队友出牌顺利就不争，接手后争取自己一次收完","key":"patient","call":-0.62,"breaks":-0.79,"long":-0.28,"press":-0.23,"fuse":-0.8,"support":0.42},
 {"name":"黎风","type":"奇袭","trait":"灵活，擅长在单牌和对子间变招","bid":"适中","bidding":"同一副牌能拆出几种组合时就更想抢","split":"肯拆一对接单，特意保住另一对换路","bomb":"看时机","bombing":"先用普通牌换打法，实在拿不回牌权才炸","team":"军阀接过几次对子，自己拿回牌权就改打单牌","key":"switch","call":0.06,"breaks":0.69,"long":-0.13,"press":0.12,"fuse":0.07,"support":0.34},
 {"name":"骏卫","type":"协作","trait":"有条理，先看队友坐在哪一边","bid":"适中","bidding":"整齐的对子和连对能让他更愿意复判","split":"优先保留连对，尽量不拆成散单","bomb":"看时机","bombing":"炸回牌权后能马上交给下家队友时更积极","team":"下家是队友就领小牌，是军阀就先领难接的牌","key":"formation","call":0.02,"breaks":-0.59,"long":0.43,"press":0.15,"fuse":0.17,"support":0.88},
 {"name":"阿列什","type":"奇袭","trait":"耐心，喜欢先钓出大牌","bid":"审慎","bidding":"手里有小牌试探、也有大牌回收时才跟","split":"保留同一牌型的一小一大，先出小的","bomb":"留到关键时","bombing":"看到对手交过关键大牌，才更愿意用炸收回","team":"队友牌还多时先替他试探，队友报单时再递小牌","key":"bait","call":-0.64,"breaks":-0.34,"long":-0.39,"press":-0.48,"fuse":-0.62,"support":0.37},
 {"name":"弧光","type":"战术","trait":"精练，愿意为少走一步改牌型","bid":"适中","bidding":"更看重能否用很少几手走完","split":"两种顺子都能出时，优先选剩牌更整齐的一种","bomb":"看时机","bombing":"只有拿回牌权能明显缩短出牌过程才愿意炸","team":"自己剩牌不好走时，把简单的小牌留给队友接","key":"path","call":0.05,"breaks":0.19,"long":0.76,"press":-0.2,"fuse":0.02,"support":0.39},
 {"name":"艾维文娜","type":"均衡","trait":"善变，场上谁领先就配合谁","bid":"适中","bidding":"首轮随牌力，复判时更看重手里有多少大牌","split":"落后时肯拆对提速，领先时更愿意保住整组","bomb":"看时机","bombing":"对手比己方明显更接近出完时会主动提早炸","team":"比较自己和队友的余牌张数，让更接近出完的人主攻","key":"adapt","call":-0.03,"breaks":0.08,"long":0.14,"press":0.1,"fuse":0.12,"support":0.61},
 {"name":"昼雪","type":"防守","trait":"细心，专门替同伴挡危险的一手","bid":"审慎","bidding":"既有能守的大牌又有能走的长牌才抢","split":"愿拆一副大对拦住报单的军阀，炸弹尽量不拆","bomb":"留到关键时","bombing":"军阀快走完又压住队友时，优先用炸救场","team":"自己下家是报单军阀时，宁出大单也不递小单","key":"shield","call":-0.56,"breaks":-0.45,"long":0.1,"press":0.1,"fuse":-0.86,"support":0.68},
 {"name":"狼卫","type":"进攻","trait":"有耐性，等别人出过大牌再追","bid":"适中","bidding":"能保留一组有把握接回来的牌才跟","split":"前面让小牌先走，后面敢拆对追击","bomb":"看时机","bombing":"对手刚用高牌抢到牌权时，考虑马上炸回","team":"队友先逼军阀出大牌，自己负责接下去","key":"hunt","call":0.09,"breaks":0.31,"long":-0.15,"press":0.24,"fuse":0.24,"support":0.34},
 {"name":"赛希","type":"协作","trait":"周到，擅长替队友把节奏接回来","bid":"审慎","bidding":"三张多、有合适的带牌时才更愿意争","split":"保留单牌给三带一，不轻易拆三张","bomb":"留到关键时","bombing":"队友快出完却被截住时，才更愿意交炸","team":"接住军阀后，尝试恢复队友刚才主动领出的牌型","key":"repair","call":-0.57,"breaks":-0.58,"long":0.18,"press":-0.2,"fuse":-0.65,"support":0.91},
 {"name":"秋栗","type":"进攻","trait":"轻快，偏爱抢到开局的主动权","bid":"积极","bidding":"敢先抢，复判时更在意能否拿回牌权","split":"先拆低对凑顺子，后段转而保护大牌","bomb":"主动","bombing":"前几轮能炸回牌权、领出长牌时更愿意炸","team":"前段主动开路，队友牌更少时转为接应","key":"flash","call":0.88,"breaks":0.69,"long":0.74,"press":0.16,"fuse":0.79,"support":0.29},
 {"name":"安塔尔","type":"战术","trait":"节制，只在关键一步投入大牌","bid":"适中","bidding":"临界牌力时，手里多一张能回手的大牌才跟","split":"优先保留大牌作后手，不轻易当作附带牌打掉","bomb":"留到关键时","bombing":"炸完能把牌权交给快走完的队友，才会破例提前炸","team":"用刚好够大的牌接住军阀，把更强的牌留作备用","key":"precise","call":0.01,"breaks":-0.54,"long":0.02,"press":-0.33,"fuse":-0.61,"support":0.57},
 {"name":"卡契尔","type":"防守","trait":"硬朗，喜欢正面堵住对手","bid":"适中","bidding":"有几副大对子就更有底气争","split":"愿拆三张凑出大对，不轻易放掉对子这一关","bomb":"看时机","bombing":"能用普通大对防住就不用炸，压不住再动手","team":"当军阀紧跟在自己后面时，偏爱先出难接的大对","key":"block","call":0.15,"breaks":0.18,"long":0.16,"press":0.43,"fuse":0.08,"support":0.45},
 {"name":"埃特拉","type":"防守","trait":"沉得住气，喜欢攒成一整组再发力","bid":"审慎","bidding":"手里已有飞机、连对等大组合才想抢","split":"宁可先过，也尽量不拆已经成型的飞机","bomb":"留到关键时","bombing":"拿回牌权能打出积攒的整组牌时才更愿意炸","team":"队友领牌时耐心等，接过来后负责消掉大组牌","key":"build","call":-0.66,"breaks":-0.92,"long":0.7,"press":-0.25,"fuse":-0.73,"support":0.37},
 {"name":"萤石","type":"奇袭","trait":"大胆，爱在对手以为安全时突然加码","bid":"积极","bidding":"既有大单又有炸弹，散牌多也敢抢","split":"可以先拆一副小对试探，保住真正的强牌","bomb":"主动","bombing":"对手用高牌压住一轮后，倾向突然出炸反击","team":"队友领小牌时先让，军阀压上大牌再反击","key":"ambush","call":0.65,"breaks":0.46,"long":0.13,"press":0.42,"fuse":0.83,"support":0.15}
];
profiles.forEach(Object.freeze);
function get(id){return Number.isInteger(id)?profiles[bySeat[id]]:undefined}
function active(v){
 const a=(v.p===1||v.p===2)&&get(v.operator);
 return a&&a.key!=='standard'?a:null;
}
// Only the visible play log is passed in. No deck, other hands, or future random state.
function signals(history,p,boss){
 const mate=p===boss?-1:3-p-boss;
 let last='',passed='',friend='',high=false,hit=false,run=0,pairs=0,who=-1;
 const start=Math.max(0,history.length-12);
 for(let i=start;i<history.length;i++){
   const e=history[i],enemy=e.who!==p&&e.who!==mate;
   const prev=i>0?history[i-1]:null;
   const lead=!prev||prev.trick!==e.trick;
   if(!e.cards.length){
     if(enemy&&last)passed=last;
     continue;
   }
   last=e.type;
   if(e.who===mate&&lead)friend=last;
   if(enemy){
     if(mate>=0&&who===mate&&!lead)hit=true;
     high=e.high>=10;
     if(last==='pair')pairs++;
     run=who===e.who?run+1:1;
   }else if(lead){run=0;hit=false}
   who=e.who;
 }
 return {passed,friend,high,hit,run,pairs};
}
// The original difficulty provides the absolute evaluation and the random term.
// One bounded threshold shift, halved during the clockwise second round.
function shift(v,c,groups){
 const a=active(v);if(!a)return 0;
 const second=v.bidRound===2,follow=v.caller>=0;
 const big=c[12]+c[13]+c[14],high=big+(c[11]>0),rocket=c[13]&&c[14],bomb=rocket||c.includes(4);
 let suit=0;
 if(groups){
   let pairs=0,trips=0,singles=0;
   for(let i=0;i<=12;i++){pairs+=+(c[i]===2);trips+=+(c[i]===3);singles+=+(c[i]===1)}
   const line=groups.some(m=>m.type==='line'),pack=groups.some(m=>m.type==='pairs'||m.type==='plane');
   const large=c[10]>=2||c[11]>=2||c[12]>=2,flow=line||pack||trips>=2;
   switch(a.key){
    case 'rush':suit=line&&high?1:-.3;break;
    case 'control':suit=big||large?.66:-1;break;
    case 'assist':case 'gentle':case 'shield':suit=flow&&high?.9:-.75;break;
    case 'duel':case 'hunt':case 'precise':suit=big>=2?1:-.6;break;
    case 'feast':suit=bomb||pack?1:-.15;break;
    case 'route':case 'adapt':suit=high>=2?.85:-.85;break;
    case 'sprint':case 'path':case 'pursuit':suit=flow&&singles<=6?1:-.65;break;
    case 'relay':case 'formation':suit=pairs>=3||pack?1:-.56;break;
    case 'efficiency':suit=flow||trips&&singles<5?1:-.81;break;
    case 'flow':suit=high>=2?.5:-1;break;
    case 'pressure':suit=large&&high?1:-.35;break;
    case 'protect':suit=bomb&&high?.55:-.4;break;
    case 'rhythm':suit=flow&&big?1:-.55;break;
    case 'disrupt':suit=follow&&(big||bomb)?1:-.36;break;
    case 'deny':suit=large&&big?1:-.7;break;
    case 'probe':case 'flash':suit=second?(high>=2?.24:-1):.72;break;
    case 'burst':suit=bomb&&flow?1:-.57;break;
    case 'show':suit=rocket||pack||trips&&line?1:-.24;break;
    case 'guard':suit=bomb||big?.54:-1;break;
    case 'patient':suit=singles>=7?-1:.65;break;
    case 'switch':suit=pairs>=2&&flow?.95:-.44;break;
    case 'bait':suit=singles&&big?.65:-1;break;
    case 'repair':suit=trips&&(singles||pairs)?1:-.6;break;
    case 'block':suit=large?1:-.61;break;
    case 'build':suit=pack?1:-.75;break;
    case 'ambush':suit=big&&bomb?1:-.4;break;
   }
 }else{
   suit=(bomb?a.fuse:0)*.6+(big>=2?a.press:0)*.4;
 }
 const delta=(a.call*.74+suit*.38)*[.095,.11,.117][v.level];
 return delta*(second?.5:1);
}
function breaksBomb(m,c){
 if(D.heavy(m))return false;
 for(let i=0;i<m.use.length;i+=2){
   const r=m.use[i];if(c[r]===4||r>=13&&c[13]&&c[14])return true;
 }
 return false;
}
function left(v,m){
 const ids=D.materialize(v.hand,m);
 return v.hand.filter(id=>!ids.includes(id));
}
function strongest(v,m){
 if(m.type!=='single'&&m.type!=='pair')return false;
 for(let i=m.high+1;i<15;i++)if(v.outside[i]>=m.n)return false;
 return true;
}
function runSize(c,r,n){
 if(r>11||c[r]<n)return 0;
 let l=r,h=r;
 while(l>0&&c[l-1]>=n)l--;
 while(h<11&&c[h+1]>=n)h++;
 return h-l+1;
}
function longest(c){
 let streak=0,max=0;
 for(let i=0;i<12;i++){
  streak=c[i]>0?streak+1:0;
  if(streak>max)max=streak;
 }
 return max;
}
function lowFeed(c,n){
 for(let i=0;i<7;i++)if(c[i]>=n&&c[i]<4)return i;
 return -1;
}
function context(v){
 const {p,boss,sizes,hand}=v, next=(p+1)%3;
 const mate=p===boss?-1:3-p-boss,ally=mate>=0?sizes[mate]:99;
 const enemy=mate<0?Math.min(sizes[next],sizes[(p+2)%3]):sizes[boss];
 const early=(v.plays?v.plays[p]:0)<3, behind=Math.min(hand.length,ally)>enemy+2;
 return {next,mate,ally,enemy,near:mate===next,early,behind,log:v.signals||{}};
}
function heavyReply(v,a,t,c,can,pick){
 const {enemy,ally,near,early,behind,log}=t,k=a.key;
 const options=can.filter(D.heavy);
 if(!options.length)return pick;
 const m=pick||options[0],remain=v.hand.length-m.n;
 const tail=left(v,m),one=!!D.classify(tail);
 // Never postpone a protected finish. Never promote a bomb over a normal response.
 if(one&&pick)return pick;
 if(one&&(k==='route'||k==='patient'||k==='rhythm'||k==='path'||k==='efficiency'||a.fuse>.45))return m;
 if(enemy<=2||remain<=2)return pick;
 const after=D.counts(tail),long=longest(after)>=5||after.includes(3)&&remain<=7;
 const link=near&&ally<=2&&lowFeed(after,ally)>=0;
 const high=v.top.high>=10;
 let bias=a.fuse,condition=false;
 switch(k){
  case 'route':case 'patient':case 'path':case 'efficiency':bias=one?1:-.96;break;
  case 'rush':condition=long&&remain<=9;break;
  case 'sprint':condition=long;break;
  case 'feast':condition=remain<=8||long;break;
  case 'burst':condition=high&&long;break;
  case 'relay':case 'hunt':case 'probe':case 'ambush':case 'bait':condition=high||log.high;break;
  case 'pressure':case 'disrupt':condition=log.run>=2||log.hit&&high;break;
  case 'protect':case 'repair':case 'shield':condition=log.hit&&ally<=3;break;
  case 'formation':case 'assist':case 'precise':condition=link;break;
  case 'guard':case 'deny':case 'gentle':condition=enemy<=3;break;
  case 'flow':condition=!after[12]&&!after[13]&&!after[14];break;
  case 'build':condition=long&&remain<=8;break;
  case 'pursuit':condition=enemy<=4;break;
  case 'flash':condition=early&&long;break;
  case 'adapt':condition=behind;break;
  case 'rhythm':condition=remain<=4;break;
  case 'show':condition=options.length>1;break;
 }
 if(k==='show'&&pick&&options.length>1){
  const rocket=options.find(r=>r.type==='rocket');
  if(rocket&&rocket.rating-m.rating<=[5,4,2][v.level])return rocket;
 }
 if(condition)bias=Math.max(.89,bias+.4);
 else if(k!=='feast'&&k!=='show')bias-=.38;
 if(pick&&bias<-.62&&enemy>=4&&remain>=4&&ally>2)return null;
 if(!pick&&bias>=.83&&enemy<=[t.mate<0?3:4,5,4][v.level]&&remain<=[7,9,7][v.level]&&(condition||high))return m; // Ordinary cards could not cover this trick.
 return pick;
}
// Evaluate a move against the current hand only. Strategic signals use public
// events, never any determination of who holds a particular unseen card.
function preference(v,a,t,c,m){
 const {near,ally,enemy,early,behind,log}=t;
 const k=a.key,r=m.high,n=m.n,kind=m.type,lead=!v.top;
 const single=kind==='single',pair=kind==='pair',run=kind==='line'||kind==='pairs'||kind==='plane'||kind==='p1'||kind==='p2';
 const carry=kind==='t1'||kind==='t2'||kind==='p1'||kind==='p2',plane=kind==='plane'||kind==='p1'||kind==='p2';
 let splits=0,bigSplit=0,loose=0,crack=0,wing=0;
 for(let i=0;i<m.use.length;i+=2){
   const j=m.use[i],use=m.use[i+1];
   if(c[j]>use){splits++;if(j>=9)bigSplit++}
   if(c[j]===1&&j<9)loose++;
   if(carry&&j!==r&&use<3&&j>=10)wing++;
   if(k==='flow'&&runSize(c,j,1)>=5&&!run)crack++;
   if((k==='rhythm'||k==='formation')&&runSize(c,j,2)>=3&&kind!=='pairs')crack++;
   if(k==='build'&&runSize(c,j,3)>=2&&!plane)crack++;
 }
 const pace=(lead?Math.min(n-1,6)*.32+(run?.58:0):0),power=Math.min(1.6,r*.145);
 const feed=lead&&near&&ally<=2&&n===ally&&r<7;
 let score=a.long*pace+a.breaks*Math.min(splits,2)*1.25+a.press*power*1.15;
 score+=a.support*(feed?2.3:lead&&near&&n<=2&&r<=4?.6:0);
 if(a.breaks<0)score-=(bigSplit+wing)*1.1;
 if(crack)score-=2.2;
 switch(k){
 case 'rush':score+=run&&lead?1.6:!lead&&log.hit?.45:0;break;
 case 'control':score+=(pair&&r>=9&&lead?1.45:0)-bigSplit*1.2+(ally<=2&&!lead?power*1.5:0);break;
 case 'assist':score+=feed?3:(near&&r<4&&n<=2?.9:0);break;
 case 'duel':score+=!lead?(r===v.top.high+1?1.4:0)-power*1.4:single?.7:0;break;
 case 'feast':score+=plane?2:carry?1.5:0;break;
 case 'route':case 'path':case 'efficiency':
   if(v.level>0){
     let singles=0,groups=0;
     for(let i=0;i<m.use.length;i+=2){
       const j=m.use[i],rest=c[j]-m.use[i+1];
       singles+=+(c[j]===1)-+(rest===1);
       groups+=+(rest===0);
     }
     score+=groups*.35+singles*(k==='path'?.92:.64);
     if(k==='route'&&v.hand.length-n<=5&&D.classify(left(v,m)))score+=1.55;
   }
   if(k==='efficiency'&&carry)score+=1.55;
   break;
 case 'sprint':score+=lead?n*.49:0;break;
 case 'relay':score+=pair?(log.friend==='pair'?2.3:1.1):0;break;
 case 'flow':score+=!crack&&single&&loose?1.55:0;break;
 case 'pressure':score+=power*1.6-(pair?0:bigSplit*1.4);break;
 case 'protect':score+=log.hit&&!lead?splits*2.15+power:-splits*.72;break;
 case 'rhythm':score+=single&&loose?1.4:0;break;
 case 'disrupt':score+=log.run>=2?power*1.5+splits*.6:0;break;
 case 'deny':score-=wing*2;score+=(enemy<=3&&n>enemy?1.5:0);break;
 case 'probe':score+=lead&&kind===log.passed?2.7:single&&r<6?.8:0;break;
 case 'pursuit':score+=enemy<=4?1.24*(power+splits):-splits*.45;break;
 case 'burst':score+=run?1.25:log.hit?power*1.5:0;break;
 case 'show':score+=plane?2.35:carry?1.25:0;break;
 case 'gentle':score+=feed?2.4:ally<10&&lead&&r<4&&n<=2?-.85:0;break;
 case 'guard':score-=(r>=10?.94:0)+wing;break;
 case 'patient':score+=single&&loose?1.8:0;break;
 case 'switch':score+=log.pairs>=2&&single?2.1:pair?.8:0;break;
 case 'formation':score+=near?feed?2:n<=2&&r<6?1:0:power*1.1+(run?.86:0);break;
 case 'bait':score+=lead&&r<5&&n<=2&&c.slice(10).some(x=>x>=n)?1.6:0;break;
 case 'adapt':score+=behind?pace+splits:(ally<v.hand.length&&feed?1.6:0)-splits;break;
 case 'shield':score+=!near&&enemy<=3?power:0;break;
 case 'hunt':score+=log.high||enemy<=4?power+splits*.92:-power;break;
 case 'repair':score+=lead&&log.friend===kind?2.55:kind==='t1'?1.2:0;break;
 case 'flash':score+=early&&run?1.4:early?0:-bigSplit*1.6-power*.65;break;
 case 'precise':score-=power*1.1+wing*1.6;break;
 case 'block':score+=pair?(!near&&r>=8?2.5:1.2):0;break;
 case 'build':score+=plane?2.6:run?1.2:0;break;
 case 'ambush':score+=log.high&&!lead?power:lead&&single&&r<6?.95:0;break;
 }
 return score;
}
// A few short, visible opportunities are equivalent tactically even though the
// one-trick evaluation undervalues them (e.g. a small pair to the next ally).
function opportunity(v,a,t,c,can,pick){
 const {near,ally,enemy,log}=t,k=a.key;
 const safe=m=>!D.heavy(m)&&!breaksBomb(m,c);
 if(v.level===2)return undefined; // Retain the full-hand plan.
 if(!v.top){
   // Leading into a partner is meaningful only for a non-landlord.
   if(near&&ally<=2&&enemy>3&&v.hand.length>=6){
     if(k==='assist'||(k==='gentle'||k==='formation'||k==='adapt')&&v.hand.length>ally+5){
       const low=lowFeed(c,ally);
       if(low>=0)return can.find(m=>m.n===ally&&m.high===low&&safe(m));
     }
     if(k==='control'&&c[12]+c[13]+c[14]&&lowFeed(c,ally)>=0){
       return can.find(m=>m.type==='pair'&&m.high>=10&&c[m.high]===2);
     }
   }
   if(k==='rush'&&can[0].n<5&&v.hand.length>=8){
     return can.find(m=>m.type==='line'&&m.n>=6&&m.rating-can[0].rating<1&&safe(m));
   }
   return;
 }
 if(v.top.type==='single'&&v.level>0){
   if(k==='rush'&&longest(c)>=5){
     const winLead=can.find(m=>m.type==='single'&&m.high>=11&&c[m.high]===1&&safe(m)&&strongest(v,m));
     if(winLead&&longest(D.counts(left(v,winLead)))>=5)return winLead;
   }
   if(k==='duel'){
     const cheap=can.find(m=>m.type==='single'&&m.high===v.top.high+1&&c[m.high]===2&&m.high<10);
     if(cheap&&(!pick||cheap.rating-pick.rating<=3.1))return cheap;
   }
 }
 if(v.level>0&&!pick&&can[0].high<=11&&safe(can[0])&&
   ((log.hit&&['protect','rush','duel','relay','repair'].includes(k))||k==='pursuit'&&enemy<=4||k==='hunt'&&log.high))return can[0];
}
function select(v,can,pick,observe){
 const a=active(v);
 if(!a||!can.length||can[0].n===v.hand.length)return pick;
 const t=context(v),c=D.counts(v.hand),{enemy,ally,mate,near,log}=t;
 const first=can[0],k=a.key;
 // Only non-forced decisions contribute to the paired close-choice counter.
 function decision(m){if(observe)observe(m!==pick);return m}
 if(v.top&&v.leader===mate){
   if(!pick||enemy<=2||v.hand.length<=4)return pick;
   if(a.support>=.7||k==='flow'||k==='rhythm'||k==='patient')return decision(null);
   return decision(pick);
 }
 if(enemy<=2){
   // Never turn an interception into a pass. Use a safer lead if it is available.
   const immediate=v.top&&(enemy===1||v.sizes[v.leader]===enemy&&v.top.n===enemy);
   if(immediate&&!pick&&can.length===1&&(!near||v.passCount===1)&&!breaksBomb(first,c))return first;
   if(!v.top&&!near&&first.n===enemy&&v.level!==2){
     if(mate>=0&&(k==='deny'||k==='shield'&&enemy===1)){
       const safe=can.find(m=>m.n>enemy&&!D.heavy(m)&&!breaksBomb(m,c)&&m.rating-first.rating<=4);
       if(safe)return decision(safe);
     }
   }
   return pick;
 }
 if(D.heavy(first)){
   if(!v.top||v.hand.length-first.n<=2)return pick;
   return decision(heavyReply(v,a,t,c,can,pick));
 }
 if(breaksBomb(first,c))return pick;
 const move=opportunity(v,a,t,c,can,pick);
 if(move!==undefined)return decision(move);
 if(!pick)return null;
 if(v.top&&v.hand.length>=8&&first.high<10&&enemy>=5&&
   ((k==='build'&&first.use.some((r,i)=>!(i%2)&&runSize(c,r,3)>=2&&first.use[i+1]<3))||
    (k==='protect'&&mate>=0&&log.hit===false&&log.friend&&v.level!==2&&c[first.high]===2&&first.n===1&&ally>5)))return decision(null);
 // A lone landlord has more consecutive leads and no ally to correct a loose play.
 // Restrict changes there, especially when easy has no whole-hand evaluator.
 const limit=[mate<0?.069:.53,mate<0?.24:.89,.8][v.level],weight=[2.05,.72,.92][v.level];
 // Neighboring low singles or pairs of the same shape are often interchangeable.
 // Keep the original ordering if either move breaks a group or a straight.
 const low=first.high<=8&&first.n<=2&&c[first.high]===first.n&&runSize(c,first.high,1)<5&&runSize(c,first.high,2)<3;
 const window=low?[2.4,1.65,1.2][v.level]:limit;
 let chosen=pick,best=0,seen=false;
 for(let i=1;i<can.length;i++){
   const m=can[i],gap=m.rating-first.rating;
   if(gap>window)break;
   const alike=low&&m.type===first.type&&m.high<=8&&Math.abs(m.high-first.high)<=2&&c[m.high]===m.n&&runSize(c,m.high,1)<5&&runSize(c,m.high,2)<3;
   if(!alike&&gap>limit)continue;
   if(D.heavy(m)||breaksBomb(m,c))continue;
   if(!seen){best=weight*preference(v,a,t,c,first);seen=true}
   const stance=a.press-.46*a.support*(near?1:0)+(a.breaks>0?.2:-.17);
   const tilt=alike?stance*(m.high-first.high)*(mate<0?[.78,.19,.23]:[2.41,.91,.4])[v.level]:0;
   const value=weight*preference(v,a,t,c,m)-gap+tilt;
   if(value>best){best=value;chosen=m}
 }
 return seen?decision(chosen):pick;
}
return Object.freeze({get,signals,shift,select});
});;
/* Decision making accepts a single private hand + public information. */
(function(root,make){
 if(typeof module!=='undefined'&&module.exports)module.exports=make(require('./rules.js'),require('./styles.js'));
 else root.Brain=make(root.DDZ,root.PlayStyle);
})(this,function(D,Style){
'use strict';
const {rank,counts,enumerate,fits,adjust,heavy,materialize,list}=D;
function view(g,p){
 const hand=g.hands[p].slice(), exposed=[].concat(...g.history.map(x=>x.cards),hand);
 const outside=[4,4,4,4,4,4,4,4,4,4,4,4,4,1,1];
 for(const id of exposed)outside[rank(id)]--;
 const v={p,hand,level:g.level,sizes:g.hands.map(h=>h.length),boss:g.boss,top:g.top,leader:g.leader,
  mode:g.mode,passCount:g.passes,highBid:g.highBid,rob:g.rob,caller:g.caller,bidRound:D.bidRound(g),outside,plays:g.plays.slice()};
 if((p===1||p===2)&&g.personal===true&&g.seats){
   v.operator=g.seats[p];
   if(g.boss>=0)v.signals=Style.signals(g.history,p,g.boss);
 }
 return v;
}
function call(v,random=Math.random){
 const c=counts(v.hand);
 if(v.level===0){
   // Read only the big cards and obvious bombs. No run or shape evaluation.
   const big=c[14]*2.1+c[13]*1.5+c[12]+c[11]*.55+c[10]*.2;
   const feel=big+c.filter(n=>n===4).length*2.7+(random()-.5)*4.2+Style.shift(v,c);
   if(v.mode==='score'){
     const n=feel>=5.8?3:feel>=4.2?2:feel>=2.85?1:0;
     return n>v.highBid?n:0;
   }
   return Number(feel>=(v.caller<0?2.85:v.bidRound===2?4.7:3.65+v.rob*.35));
 }
 let score=c[14]*2.25+c[13]*1.45+c[12]*1.05+c[11]*.48+c[10]*.2;
 for(let i=0;i<=12;i++){
  if(c[i]===4)score+=3.3;
  if(c[i]===3)score+=.5;
 }
 if(c[14]&&c[13])score+=.85;
 const groups=enumerate(c);
 if(groups.some(m=>m.type==='line'&&m.n>=6))score+=.55;
 if(groups.some(m=>m.type==='plane'||m.type==='pairs'))score+=.65;
 score+=(random()-.5)*(v.level===1?1.6:.8);
 score+=Style.shift(v,c,groups);
 if(v.mode==='score'){
   const n=score>=6.2?3:score>=4.45?2:score>=3.15?1:0;
   return n>v.highBid?n:0;
 }
 return Number(score>=(v.caller<0?3.2:v.bidRound===2?5.45:4.25+v.rob*.45));
}
const key=c=>{let n=0;for(let i=14;i>=0;i--)n=5*n+c[i];return n};
function cost(m){
 if(m.type==='rocket')return 4.3;
 if(m.type==='bomb')return 4.8;
 const strength=m.high>=12?3+(m.high-12)*.7:m.high===11?2:m.high*.09;
 return 10-strength-(m.n>5?.8:0);
}
// Every decomposition has one move consuming the lowest nonempty rank.
// Search that subset only, reusing the remaining multiset's best cost.
function planner(c,moves,limit){
 const byRank=list(15,()=>[]),cache=new Map([[0,0]]);
 for(const m of moves)for(let i=0;i<m.use.length;i+=2)byRank[m.use[i]].push(m);
 byRank.forEach(a=>a.sort((a,b)=>b.n-a.n||a.high-b.high));
 let steps=0;
 function best(){
  const id=key(c);
  if(cache.has(id))return cache.get(id);
  let r=0;while(!c[r])r++;
  let val=Infinity;
  if(steps>limit){
   let val=0;
   for(let i=r;i<15;i++)if(c[i])val+=c[i]===4?5:10-(i>=12?3:0);
   return val;
  }
  steps++;
  for(const m of byRank[r]){
   if(!fits(c,m))continue;
   adjust(c,m,-1);
   const k=best()+cost(m);
   adjust(c,m,1);
   if(k<val)val=k;
   if(val<6||steps>limit)break;
  }
  cache.set(id,val);return val;
 }
 return best;
}
function splitPenalty(m,c){
 let val=0;
 for(let i=0;i<m.use.length;i+=2){
  const j=m.use[i],n=m.use[i+1];
  if(c[j]===4&&(n!==4||m.type!=='bomb'))val+=16;
  else if(c[j]===3&&n!==3)val+=2;
  else if(c[j]===2&&n===1)val+=1.3;
  if(j>12&&c[14]&&c[13]&&m.type!=='rocket')val+=11;
  if(j>=11&&j!==m.high&&['q1','q2','t1','t2','p1','p2'].indexOf(m.type)>=0)val+=j-9;
 }
 return val;
}
// Easy plays natural groups from the low end, without planning a route through
// the hand. Normal compares combinations for the current trick only.
function localMoves(v,level,random){
 const {p,boss,hand,top,sizes,leader}=v;
 const c=counts(hand),can=enumerate(c,top);
 const enemy=p===boss?Math.min(sizes[(p+1)%3],sizes[(p+2)%3]):sizes[boss];
 for(const m of can){
   if(m.n===hand.length){m.rating=-1000;continue}
   const split=splitPenalty(m,c);
   const run=m.type==='line'||m.type==='pairs'||m.type==='plane'||m.type==='p1'||m.type==='p2';
   const first=m.type==='p1'?m.high-m.n/4+1:m.type==='p2'?m.high-m.n/5+1:run?m.use[0]:m.high;
   const power=heavy(m)?18:m.high>=12?(m.high-11)*2.1:0;
   let score;
   if(!level){
     // A beginner often saves intact pairs, high cards and bombs for too long.
     score=power+split*1.85+(top?m.high*1.15:first*1.3);
     if(!top)score-=Math.min(5,m.n-1)*.68;
     if(m.type==='t1'||m.type==='t2')score-=1.5;
     if(run&&!top)score+=1.1;
     score+=random()*(top?3.4:5.7);
   }else{
     score=power+split*1.07+m.high*(top?.84:.50);
     if(!top){
       score-=Math.min(m.n,10)*1.58;
       if(run)score-=1.2;
       if(enemy===1&&m.type==='single')score+=5-m.high*.55;
     }else if(enemy===1&&leader===boss&&m.type==='single')score-=m.high*.72;
     score+=random()*(top?2.35:4.65);
   }
   m.rating=score;
 }
 return can.sort((a,b)=>a.rating-b.rating||b.n-a.n||a.high-b.high);
}
function analyze(v,level=v.level,random=Math.random){
 return level===2?plannedMoves(v,level,random):localMoves(v,level,random);
}
function plannedMoves(v,level,random){
 const {p,boss,hand,top,sizes,leader,outside}=v;
 const c=counts(hand),can=enumerate(c,top);
 if(!can.length)return [];
 if(can.length===1){can[0].rating=0;return can}
 const mate=p===boss?-1:3-p-boss;
 const next=(p+1)%3,after=(p+2)%3;
 const enemyMin=p===boss?Math.min(sizes[next],sizes[after]):sizes[boss];
 const danger=enemyMin<=2;
 const moves=top?enumerate(c):can;
 const optimum=planner(c,moves,level===2?6000:1500);
 for(const m of can){
  if(m.n===hand.length){m.rating=-999-(heavy(m)?5:0);continue}
  const penalty=splitPenalty(m,c);
  const remaining=hand.length-m.n;
  adjust(c,m,-1);
  let val=optimum();
  val+=penalty*.48;
  val+=m.high*(top?.63:.48);
  if(m.high>=12)val+=(m.high-11)*1.4;
  if(heavy(m))val+=danger?3:remaining<=3?5:14;
  if(!top){
    if(m.n>=5)val-=1.55;
    if(m.type==='q1'||m.type==='q2')val+=3.2;
    if(enemyMin<=2){
      if(m.n===enemyMin&&!heavy(m))val+=10+(12-m.high)*1.4;
      if(m.type==='single'&&enemyMin===1)val-=m.high*1.1;
    }
    if(mate===next&&sizes[mate]<=2&&sizes[mate]===m.n&&!heavy(m))val-=22-m.high*.55;
    if(mate===after&&sizes[mate]===m.n&&sizes[boss]>2&&m.high<7)val-=5;
  }else if(danger&&leader!==mate){
    if(m.high<=12&&!heavy(m))val-=m.high*.78;
    if(sizes[next]===m.n&&next!==mate)val-=m.high*.48;
  }
  // With one move left, take control when no unseen higher response can exist.
  if(level===2&&val<45){
    const close=remaining<=5||val<=15;
    if(close){
      const left=enumerate(c).some(x=>x.n===remaining);
      if(left){
        val-=7;
        if(heavy(m)||m.high>=12)val-=7;
        const need={single:1,pair:2,triple:3,t1:3,t2:3,bomb:4}[m.type];
        if(need&&!outside.some((n,r)=>r>m.high&&n>=need))val-=7;
      }
    }
  }
  val+=random()*(level===2?.02:.4);
  adjust(c,m,1);m.rating=val;
 }
 return can.sort((a,b)=>a.rating-b.rating||b.n-a.n||a.high-b.high);
}
function evaluate(v,random=Math.random,assisted=false){
 const {p,boss,hand,top,sizes,leader,level}=v;
 const mate=p===boss?-1:3-p-boss;
 if(top&&mate===leader&&v.passCount===1){
   const win=D.classify(hand);if(!D.beats(win,top))return {can:[],base:null};
 }
 const can=assisted?plannedMoves(v,1,random):analyze(v,level,random);
 return {can,base:can.length?baseChoice(v,can,random,assisted,mate):null};
}
function choose(v,random=Math.random,assisted=false,observe){
 const {can,base}=evaluate(v,random,assisted);
 const choice=assisted||v.operator===undefined?base:Style.select(v,can,base,observe);
 return choice?materialize(v.hand,choice):[];
}
function baseChoice(v,can,random,assisted,mate){
 const {p,boss,hand,top,sizes,leader,level}=v;
 const pick=can[0];
 if(!top||pick.n===hand.length)return pick;
 const next=(p+1)%3,enemyMin=p===boss?Math.min(sizes[next],sizes[(p+2)%3]):sizes[boss];
 if(level===0&&!assisted){
   if(leader===mate)return null;
   const remain=hand.length-pick.n;
   if(heavy(pick)&&remain>2&&enemyMin>1)return null;
   if(hand.length>5&&enemyMin>1){
     if(splitPenalty(pick,counts(hand))>=10)return null;
     if(pick.high>=11&&random()<.53)return null;
     if(pick.high>top.high+4&&random()<.4)return null;
   }
   return pick;
 }
 if(leader===mate){
  if(heavy(pick)||sizes[mate]<=3||top.high>=8||pick.high>=11||pick.n>=4)return null;
  if(!(enemyMin<=2||hand.length<=5||pick.high<=6&&hand.length<sizes[mate]))return null;
 }
 if(heavy(pick)&&enemyMin>2&&hand.length-pick.n>2){
  const left=hand.filter(id=>materialize(hand,pick).indexOf(id)<0);
  if(!D.classify(left)&&(enemyMin>4||hand.length>=10||leader===mate))return null;
 }
 if(enemyMin>4&&hand.length>6&&splitPenalty(pick,counts(hand))>=10)return null;
 if(!assisted&&level===1&&enemyMin>3&&hand.length>=7&&!heavy(pick)){
   // Prefer saving a high single or pair until the later tricks.
   if(pick.high>=12&&pick.n<=2&&random()<.31)return null;
   if(pick.high>=10&&pick.high-top.high>5&&random()<.32)return null;
 }
 return pick;
}
function hints(g,who=0){
 const v=view(g,who);
 return plannedMoves(v,1,()=>0).map(m=>materialize(v.hand,m));
}
return {view,call,analyze,evaluate,choose,hints};
});;
/* Six Seven Club · evaluate the two replies to a hypothetical lead together.
   Pure rank operations on the reader's public posterior. No live game state. */
(function(root,make){
 if(typeof module!=='undefined'&&module.exports)module.exports=make(require('./rules.js'));
 else root.ReplyOdds=make(root.DDZ);
})(this,function(D){
'use strict';
// Bits 0–14 are higher main ranks, 15–27 ordinary bombs, 28 the rocket.
// Attachment choices equivalent for testing existence collapse to a single bit.
const SAME=32767,BOMB=8191<<15,ROCKET=1<<28;
const kinds={
 single:[1],pair:[2],triple:[3],t1:[3,1,1],t2:[3,2,1],
 q1:[4,1,2],q2:[4,2,2],line:[1],pairs:[2],plane:[3],p1:[3,1],p2:[3,2]
};
function plan(m){
 const heavy=D.heavy(m),rule=kinds[m.type]||[0];
 const unit=rule[0],side=rule[1]||0;
 const width=m.type==='p1'?m.n/4:m.type==='p2'?m.n/5:
   ['line','pairs','plane'].includes(m.type)?m.n/unit:1;
 const wings=rule[2]||(side?width:0),cap=m.type==='single'?14:width>1?11:12;
 const big=m.type==='bomb',names=[];
 if(!heavy)for(let r=m.high+1;r<=cap;r++){
   const name=width>1?D.ranks[r-width+1]+'–'+D.ranks[r]:D.ranks[r];
   names.push({bit:1<<r,label:width>1?D.names[m.type]+' '+name:
     (m.type==='pair'?'对 ':m.type==='single'?'':unit===3?'三张 ':'四张 ')+name+(side?' 带牌':'')});
 }
 if(big){
   for(let r=m.high+1;r<13;r++)names.push({bit:1<<(r+15),label:D.ranks[r]+' 炸弹'});
 }else if(m.type!=='rocket')names.push({bit:BOMB,label:'普通炸弹'});
 if(m.type!=='rocket')names.push({bit:ROCKET,label:'王炸'});
 return {n:m.n,high:m.high,unit,side,width,wings,cap,big,rocket:m.type==='rocket',names,
   higher:big?BOMB:SAME,repeat:m.type==='p1',bombMin:big?m.high+1:0};
}
function mask(c,n,p){
 if(p.rocket||!n)return 0;
 let bits=n>=2&&c[13]&&c[14]?ROCKET:0;
 if(n>=4)for(let r=p.bombMin;r<13;r++)if(c[r]>=4)bits|=1<<(15+r);
 if(p.big||n<p.n)return bits;
 // Runs stop at A. A rank in the main run cannot also supply its own wing.
 // 飞机带单 accepts a pair as two wings; 四带两张 needs two distinct ranks.
 for(let high=p.high+1;high<=p.cap;high++){
   const low=high+1-p.width;
   let r=high;
   while(r>=low&&c[r]>=p.unit)r--;
   if(r>=low)continue;
   if(p.wings){
     let need=p.wings;
     for(let j=0;j<15&&need>0;j++){
       if(j>=low&&j<=high||c[j]<p.side)continue;
       need-=p.repeat&&c[j]>=2?2:1;
     }
     if(need>0)continue;
   }
   bits|=1<<high;
 }
 return bits;
}
function goesOut(bits,n,p){
 return !!((n===p.n&&(bits&SAME))||(n===4&&(bits&BOMB))||(n===2&&(bits&ROCKET)));
}
function tally(){
 return {weight:0,seen:0};
}
function add(x,hit,w){
 x.seen|=hit?2:1;
 if(hit)x.weight+=w;
}
function value(x,exact,min,max,total){
 const hard=min?1:!max?0:exact&&x.seen===2?1:exact&&x.seen===1?0:-1;
 return {p:hard<0?Math.max(0,Math.min(1,x.weight/total)):hard,hard};
}
function init(t,i,n,p){
 const bounds=t.limits[i];
 const low=mask(bounds.map(x=>x[0]),n,p),high=mask(bounds.map(x=>x[1]),n,p);
 return {n,low,high,can:tally(),normal:tally(),forced:tally(),finish:tally(),ways:p.names.map(tally)};
}
function accumulate(a,bits,w,p){
 const same=bits&p.higher;
 add(a.can,bits,w);add(a.normal,same,w);add(a.forced,bits&&!same,w);
 add(a.finish,goesOut(bits,a.n,p),w);
 for(let i=0;i<p.names.length;i++)add(a.ways[i],bits&p.names[i].bit,w);
}
function invert(x){return {p:1-x.p,hard:x.hard<0?-1:1-x.hard}}
function output(a,p,as){
 const lo=a.low,hi=a.high,can=as(a.can,lo,hi),normal=as(a.normal,lo&p.higher,hi&p.higher);
 const heavy=p.big?ROCKET:BOMB|ROCKET;
 const forced=as(a.forced,(lo&heavy)&&!(hi&p.higher),(hi&heavy)&&!(lo&p.higher));
 const finish=as(a.finish,goesOut(lo,a.n,p),goesOut(hi,a.n,p));
 return {can,normal,forced,none:invert(can),finish,
   ways:p.names.map((k,i)=>({label:k.label,bit:k.bit,...as(a.ways[i],lo&k.bit,hi&k.bit)}))};
}
// The same sample fixes BOTH opponents. Sum the union before averaging.
// A pass by the first opponent is never assumed, nor are any moves applied.
// Only hint batches opt into the scratch index. The same sample may be
// queried for several heights of one shape. Precompute its complete reply
// mask once, then discard lower ordinary bits. Bomb bits stay unchanged.
function replyIndex(moves){
 const groups=new Map();
 for(const m of moves){
   if(!m||D.heavy(m))continue;
   const id=m.type+'/'+m.n,group=groups.get(id);
   if(group){group.low=Math.min(group.low,m.high);group.high=Math.max(group.high,m.high)}
   else groups.set(id,{low:m.high,high:m.high});
 }
 for(const [k,x] of groups)if(x.low===x.high)groups.delete(k);
 return groups;
}
function* analyze(pool,m,index=null){
 const {rows,t,sizes,total,exact,boss}=pool,p=plan(m);
 const a=init(t,1,sizes[1],p),b=init(t,2,sizes[2],p);
 const group=index?.get(m.type+'/'+m.n);
 const build=!!group&&!group.bits,trim=~((1<<(p.high+1))-1);
 const raw=build?{...p,high:group.low}:p;
 const store=build?new Uint32Array(rows.length*2):group?.bits;
 const either=tally(),both=tally(),finish=tally(),free=tally(),right=D.empty();
 for(let i=0;i<rows.length;i++){
   const {left,w}=rows[i];
   let x,y;
   if(store&&!build){
     x=store[i*2]&trim;y=store[i*2+1]&trim;
   }else{
     for(let r=0;r<15;r++)right[r]=t.outside[r]-left[r];
     x=mask(left,a.n,raw);y=mask(right,b.n,raw);
     if(build){store[i*2]=x;store[i*2+1]=y;x&=trim;y&=trim}
   }
   accumulate(a,x,w,p);accumulate(b,y,w,p);
   add(either,x||y,w);add(both,x&&y,w);
   add(finish,goesOut(x,a.n,p)||goesOut(y,b.n,p),w);
   add(free,!x&&goesOut(y,b.n,p),w);
   if((i&63)===63)yield;
 }
 if(build)group.bits=store;
 const as=(x,min,max)=>value(x,exact,min,max,total);
 const seats=[null,output(a,p,as),output(b,p,as)];
 const union=as(either,a.low||b.low,a.high||b.high);
 const out=as(finish,goesOut(a.low,a.n,p)||goesOut(b.low,b.n,p),goesOut(a.high,a.n,p)||goesOut(b.high,b.n,p));
 return {seats,either:union,neither:invert(union),both:as(both,a.low&&b.low,a.high&&b.high),
   rightFree:as(free,!a.high&&goesOut(b.low,b.n,p),!a.low&&goesOut(b.high,b.n,p)),
   enemy:boss?seats[boss].can:union,enemyFinish:boss?seats[boss].finish:out};
}
return Object.freeze({plan,mask,goesOut,analyze,replyIndex});
});;
/* 六七牌社 · 公开信息下的牌权和残局。这个模块不接受牌局对象，也不使用游戏随机数。 */
(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make(require('./rules.js'),require('./reader-reply.js'),require('./styles.js'),require('./brain.js'));
 else root.CoachSearch=make(root.DDZ,root.ReplyOdds,root.PlayStyle,root.Brain);
})(this,function(D,R,Styles,Brain){
'use strict';
const {empty,counts,enumerate,adjust,heavy,beats}=D;
const bound=x=>Math.max(0,Math.min(1,x));
const count=c=>c.reduce((s,k)=>s+k,0);
function encode(c){let v=0;for(let i=14;i>=0;i--)v=5*v+c[i];return v}
function sub(c,m){const b=c.slice();adjust(b,m,-1);return b}
function takeKnown(known,m){
 const next=known.slice();
 for(let i=0;i<m.use.length;i+=2){
   const r=m.use[i];next[r]=Math.max(0,next[r]-m.use[i+1]);
 }
 return next;
}
function light(m){return m.type==='single'||m.type==='pair'}
function target(m){return m?m.type+','+m.high+','+m.n:'-'}
const clock=()=>typeof performance==='undefined'?Date.now():performance.now();
function effort(v,limit,options={}){
 const total=count(v.sizes),tier=limit<=4?0:limit<=8?1:2;
 const end=total<=12,alert=v.hand.length<=4||Math.min(v.sizes[1],v.sizes[2])<=2;
 const phase=end?2:total<=24?1:0;
 const depth=phase===0&&!alert?[1,2,3][tier]:[2,3,4][tier];
 // Fixed node limits keep the same public position reproducible. The runtime
 // also supplies a monotonic stop time so that a slow CPU returns a whole plan.
 const ms=[80,200,500][tier],start=clock();
 const cap=options.stopAt||Infinity;
 return {total,phase,alert,tier,depth,ms,
   nodes:end?[4500,14000,36000][tier]:alert?[360,900,2100][tier]:0,
   trials:[5,10,18][tier],stop:Math.min(cap,options.timed?start+ms*.89:Infinity),
   solveStop:Math.min(cap,options.timed?start+ms*.53:Infinity)};
}
// For a proposed lead, distinguish 'nobody can beat it' from 'nobody
// can even MATCH the control I am saving'. Equal ranks cannot overtake.
function inventory(v,pool){
 const c=counts(v.hand),out=pool.t.outside;
 const max=[1,2].map(p=>pool.t.limits[p].map(b=>b[1]));
 const hard=new Map();
 function sealed(m,strict=false){
   if(m.type==='rocket')return true;
   const plan=R.plan(strict?{...m,high:m.high-1}:m);
   return max.every((b,i)=>R.mask(b,v.sizes[i+1],plan)===0);
 }
 function quality(m){
   const key=target(m);
   if(hard.has(key))return hard.get(key);
   const safe=sealed(m);
   let higher=0;
   const graded=light(m)||['triple','t1','t2'].includes(m.type);
   if(graded)for(let r=m.high+1;r<15;r++)if(out[r]>=Math.min(m.n,3))higher++;
   const grade=safe?1:heavy(m)?.85:graded?Math.max(0,1-higher*.23)*.84:0;
   const item={safe,grade,high:m.high,type:m.type,n:m.n};
   hard.set(key,item);return item;
 }
 const groupCache=new Map();
 // Count one use of each three-of-a-kind. A chain consumes every rank in
 // its body. A kicker or a card spent in a run cannot be banked a second time.
 function tripleUses(hand,r){
   const id=encode(hand)*16+r;
   if(groupCache.has(id))return groupCache.get(id);
   const uses=[];
   function test(m,form,score){
     const q=quality(m);
     const ordinary=[1,2].some(p=>(!v.boss||p===v.boss)&&
       (R.mask(max[p-1],v.sizes[p],R.plan(m))&32767));
     const urgent=[1,2].some(p=>(!v.boss||p===v.boss)&&v.sizes[p]===m.n);
     const rating=score+(q.safe?.26:!ordinary?.2:0)+(urgent&&!ordinary?.16:0);
     uses.push({form,m,rating,q});
   }
   // Estimate usable replies with public ceiling counts, not identities.
   const trip=quality({type:'triple',high:r,n:3});
   const group=.82*trip.grade+(r>=11?.17:0);
   const unit=(type,n,side)=>({type,high:r,n,use:side?[r,3,side[0],side[1]]:[r,3]});
   test(unit('triple',3),'triple',group);
   for(const width of [1,2]){
     const wing=hand.findIndex((k,j)=>j!==r&&k>=width&&k<4);
     if(wing>=0)test(unit(width===1?'t1':'t2',3+width,[wing,width]),width===1?'t1':'t2',
       group+(wing<9?.15:.02)-(hand[wing]>width?.09:0));
   }
   const pair=quality({type:'pair',high:r,n:2}),one=quality({type:'single',high:r,n:1});
   const turns=Math.max(0,hand.filter(k=>k).length-1);
   const need=turns>=2?.87:.36;
   test({type:'pair',high:r,n:2,use:[r,3]},'pair+single',
       pair.grade*.85+one.grade*need+(r>=11?.19:0));
   for(const k of [3,2,1]){
     if(r>11)continue;
     let lo=r,hi=r;
     while(lo&&hand[lo-1]>=k)lo--;
     while(hi<11&&hand[hi+1]>=k)hi++;
     const len=hi-lo+1;
     if(len<[0,5,3,2][k])continue;
     const use=[];
     for(let j=lo;j<=hi;j++)use.push(j,k);
     const m={type:['','line','pairs','plane'][k],high:hi,n:k*len,use};
     test(m,m.type,.19+.12*k+.07*(len-2)+(k===1?pair.grade*.68:k===2?one.grade*.43:0));
   }
   uses.sort((a,b)=>b.rating-a.rating);
   groupCache.set(id,uses);
   return uses;
 }
 function value(hand){
   let total=0,weak=0,loose=0;
   const keep=[],trips=[];
   function add(type,r,n){
     const q=quality({type,high:r,n});
     if(q.grade>.44||r>=11||type==='bomb'){
       total+=q.grade+.13*(r>=11)+.8*(type==='bomb');
       keep.push(q);
     }
     return q;
   }
   const rocket=hand[13]&&hand[14];
   if(rocket){total+=1.9;keep.push(quality({type:'rocket',high:14,n:2}))}
   const free=hand.includes(3)?hand.slice():hand;
   if(free!==hand){
     if(rocket)free[13]=free[14]=0;
     for(let r=12;r>=0;r--){
       if(free[r]!==3)continue;
       const choices=tripleUses(free,r);
       // Do not spend a bomb or a higher control as a wing. When two
       // groups compete for the same cards, only the first can claim them.
       const best=choices.find(x=>{
         for(let j=0;j<x.m.use.length;j+=2){
           const w=x.m.use[j],k=x.m.use[j+1];
           if(w!==r&&(free[w]===4||w>=11||free[w]===3&&k<3))return false;
         }
         return true;
       });
       trips.push({rank:r,form:best.form,value:best.rating,options:choices.map(x=>x.form)});
       total+=best.rating;
       if(best.q.safe||best.q.grade>.44)keep.push(best.q);
       adjust(free,best.m,-1);
       // The pair/single split or leftover from a line is already priced.
       free[r]=0;
     }
   }
   for(let r=14;r>=0;r--){
     if(!free[r]||rocket&&r>=13)continue;
     if(free[r]===4){add('bomb',r,4);continue}
     const q=add(free[r]===2?'pair':'single',r,free[r]);
     if(free[r]===1&&q.grade<.45&&r<11){loose++;weak+=1-r/17}
   }
   return {total,weak,loose,keep,trips};
 }
 // A whole reply which beats every possible overcall, followed by at
 // most one hand, works for BOTH branches (two passes or an overcall).
 function recapture(a){
   if(a.pass||a.last||a.win||a.part.steps>2||a.odds?.enemyFinish.hard!==0)return null;
   for(const m of a.part.route){
     if(!beats(m,a.m)||!sealed(m,true))continue;
     const tail=a.part.route.find(k=>k!==m);
     const low=!!tail&&beats(m,tail)&&max.every((hand,i)=>{
       if(v.boss&&v.boss!==i+1)return true;
       const plan=R.plan(tail);
       return !R.goesOut(R.mask(hand,v.sizes[i+1],plan),v.sizes[i+1],plan);
     });
     return {control:m,last:tail||null,low};
   }
   return null;
 }
 // Sufficient certificate over the union of all feasible same-shape replies.
 // If either seat can finish on the way to our control, the route is invalid.
 // Upper bounds overestimate the possible replies. No sampled deal is a proof.
 function conditional(a,routes){
   if(a.last||a.pass||a.verdict||a.part.steps>2||heavy(a.m))return null;
   const check=R.plan(a.m),ordinary=[],bombs=[];
   let replies=0;
   for(let i=0;i<2;i++){
     const n=v.sizes[i+1],bits=R.mask(max[i],n,check),same=bits&check.higher;
     if(same&&n===a.m.n&&(!v.boss||i+1===v.boss))return null;
     if(same)ordinary.push(i+1);
     if(bits&~check.higher)bombs.push(i+1);
     replies|=same;
   }
   if(!bombs.length)return null;
   const secure=(m,strict)=>{
     if(heavy(m))return true;
     const test=R.plan(strict?{...m,high:m.high-1}:m);
     return max.every((hand,i)=>!(R.mask(hand,v.sizes[i+1],test)&test.higher));
   };
   for(const route of routes){
     if(route.length>2)continue;
     const ctl=route.find(m=>replies?beats(m,a.m)&&secure(m,true):route.length===1||secure(m,false));
     if(!ctl)continue;
     const k=route.indexOf(ctl),tail=route.length===2?route[1-k]:null;
     return {control:ctl,last:tail,ordinary,bombs,replies};
   }
   return null;
 }
 return {initial:value(c),value,quality,recapture,sealed,conditional};
}

// The public state carries my counts, the combined outside ranks, seat
// sizes and any unspent public kitty. Passing places no hard constraint.
// Each observed play shrinks this information set. In particular, a later
// choice at seat 0 is shared across ALL still-consistent hidden deals.
function publicSolver(v,pool,plan){
 const memo=new Map(),listCache=new Map(),boss=v.boss;
 const stateKey=s=>encode(s.me)+'/'+encode(s.other)+'/'+encode(s.known)+'/'+s.sizes[1]+'/'+s.turn+'/'+s.leader+'/'+s.passes+'/'+target(s.top);
 let nodes=0,stopped=false,coverage=0;
 const cut={out:0,cut:true},yes={out:1},no={out:-1},mixed={out:0};
 const ours=p=>(p===boss)===(boss===0);
 const left=pool.t.known[boss]||empty();
 const initial={me:counts(v.hand),other:pool.t.outside.slice(),known:boss?left.slice():empty(),
    sizes:v.sizes.slice(),turn:0,top:v.top,leader:v.leader,passes:v.passes};
 function child(s,m){
   const p=s.turn;
   if(!m){
     if(s.passes)return {...s,top:null,turn:s.leader,leader:-1,passes:0};
     return {...s,turn:(p+1)%3,passes:1};
   }
   const sizes=s.sizes.slice();sizes[p]-=m.n;
   // If the same rank can spend an exposed or a hidden card, keep the
   // larger set of future deals. This cannot create a spurious proof.
   return {me:p?s.me:sub(s.me,m),other:p?sub(s.other,m):s.other,
     known:p===boss&&boss?takeKnown(s.known,m):s.known,
     turn:(p+1)%3,top:m,leader:p,passes:0,sizes};
 }
 function choices(s){
   const p=s.turn,h=p?s.other:s.me,n=s.sizes[p];
   const id=encode(h)+'/'+target(s.top);
   let bank=listCache.get(id);
   if(!bank){
     bank=enumerate(h,s.top).sort((a,b)=>b.n-a.n||Number(heavy(a))-Number(heavy(b))||a.high-b.high);
     listCache.set(id,bank);
   }
   if(!p)return {moves:bank};
   const owned=p===boss,other=boss&&!owned;
   const min=owned?s.known:empty(),free=owned?n-count(min):n;
   // Every possible rank-group reply, including split pairs, wings, bombs
   // and rocket. Public cards belonging to the other seat cannot be used.
   const moves=bank.filter(m=>{
     if(m.n>n)return false;
     let need=0;
     for(let j=0;j<m.use.length;j+=2){
       const r=m.use[j],k=m.use[j+1];
       if(other&&k>h[r]-s.known[r])return false;
       need+=Math.max(0,k-min[r]);
     }
     return need<=free;
   });
   return {moves,min,free};
 }
 // A loss certificate needs a refutation for EVERY possible hand of the
 // player to move. Different hands may use different refutations. An
 // uncovered hand makes the result undecided, never an assumed loss.
 function covered(s,q,replies){
   if(!replies.length)return false;
   if(replies.includes(null))return true;
   const h=s.other,chosen=q.min.slice();
   if(replies.some(m=>D.fits(chosen,m)))return true;
   const avail=h.map((a,r)=>a-s.known[r]);
   const suffix=[0];for(let i=0;i<15;i++)suffix.push(suffix[i]+avail[i]);
   function visit(i,n){
     // Giving up on coverage only withholds a loss certificate.
     if((++coverage&255)===0&&clock()>=plan.solveStop){stopped=true;return false}
     if(!n)return replies.some(m=>D.fits(chosen,m));
     for(;i>=0&&!avail[i];i--){}
     if(i<0)return false;
     for(let j=Math.min(n,avail[i]);j>=Math.max(0,n-suffix[i]);j--){
       chosen[i]+=j;const ok=visit(i-1,n-j);chosen[i]-=j;
       if(!ok)return false;
     }
     return true;
   }
   return visit(14,q.free);
 }
 function* solve(s){
   if(stopped)return cut;
   const p=s.turn,n=s.sizes[p];
   const key=stateKey(s);
   const hit=memo.get(key);if(hit)return hit;
   if(nodes>=plan.nodes){stopped=true;return cut}
   if((++nodes&63)===0){
     yield;
     if(clock()>=plan.solveStop){stopped=true;return cut}
   }
   const q=choices(s),team=ours(p);
   let allWin=true,allLose=true,any=false;
   const refutations=[];
   const save=x=>{if(!x.cut)memo.set(key,x);return x};
   // At own seats we search an observable strategy. A teammate is neither
   // controlled by the advisor nor presumed to know our hand. Require every
   // teammate reply for an unconditional certificate.
   for(let i=s.top?-1:0;i<q.moves.length;i++){
     const m=i===-1?null:q.moves[i];
     const result=m&&m.n===n?(team?yes:no):yield* solve(child(s,m));
     if(result.cut)return cut;
     any=true;
     allWin=allWin&&result.out===1;
     allLose=allLose&&result.out===-1;
     if(!p&&result.out===1)return save({out:1,pick:m});
     if(!team&&result.out===-1){
       if(!m)return save(no);
       refutations.push(m);
     }
     if(p&&team&&!allWin&&!allLose)return save(mixed);
   }
   if(!any)return save(mixed);
   if(allWin)return save(yes);
   if(allLose||!team&&covered(s,q,refutations))return save(no);
   return save(mixed);
 }
 function* inspect(a){
   if(a.last)return 1;
   if(!plan.nodes||stopped||clock()>=plan.solveStop)return null;
   const after=child(initial,a.pass?null:a.m);
   const result=yield* solve(after);
   if(result.cut)return null;
   if(result.out===1&&!a.pass){
     const back=child(child(after,null),null);
     const lead=memo.get(stateKey(back));
     if(lead?.pick)a.again=lead.pick;
     // A concrete continuation for the explanation must come from a
     // certified subtree, including BOTH public actions prior to our turn.
     for(const first of [null,...choices(after).moves]){
       if(clock()>=plan.solveStop||a.example)break;
       if(first&&first.n===after.sizes[1])continue;
       const mid=child(after,first);
       for(const second of [null,...choices(mid).moves]){
         if(!first&&!second||second&&second.n===mid.sizes[2])continue;
         const answer=memo.get(stateKey(child(mid,second)));
         if(answer?.out===1&&answer.pick!==undefined){
           a.example={first,second,answer:answer.pick};break;
         }
       }
     }
   }
   return result.out;
 }
 return {inspect,used:()=>nodes,cut:()=>stopped};
}

// A rollout uses exactly one hand for each simulated actor, public sizes
// and the last play. Never feed the full deal to that actor's decision.
// Rank-only policies are deterministic, including a same-view continuation
// of our own hand after different simulated deals show the same actions.
function simulator(v,pool,plan){
 const cache=new Map(),boss=v.boss,level=pool.level??1,per=pool.style||null;
 const profiles=[null,...[1,2].map(p=>per?Styles.get(per[p]):null)];
 const zero=counts(v.hand);
 function moves(c,t){
   const k=encode(c)+'|'+target(t);
   let all=cache.get(k);
   if(!all){all=enumerate(c,t);if(cache.size<3600)cache.set(k,all)}
   return all;
 }
 function policy(p,c,sizes,top,leader,passes){
   const all=moves(c,top);
   if(!all.length)return null;
   const n=sizes[p],mate=p===boss?-1:3-p-boss,next=(p+1)%3;
   const ally=top&&leader===mate,near=mate===next,low=mate<0?Math.min(sizes[next],sizes[(p+2)%3]):sizes[boss];
   const style=profiles[p],skill=p===0?2:level,press=style?.press||0,support=style?.support||0;
   const urgent=low<=2,shut=urgent&&top&&top.n===low;
   let best=-1e6,chosen=null;
   for(let i=0;i<all.length;i++){
     const m=all[i];
     if(m.n===n)return m;
     const bomb=heavy(m);
     let penalty=0;
     for(let j=0;j<m.use.length;j+=2){
       const r=m.use[j],lost=c[r]-m.use[j+1];
       if(lost)penalty+=c[r]===4?18:c[r]===3?6:3;
       if(r>=13&&c[13]&&c[14]&&m.type!=='rocket')penalty+=18;
     }
     let val=m.n*(2.5+(style?.long||0)*.28)-m.high*(top?.62:.38)-penalty*(1-(style?.breaks||0)*.16);
     if(m.high>=11&&m.n<=2)val-=(m.high-10)*1.1;
     if(bomb)val-=(urgent?5:18)-(style?.fuse||0)*3;
     if(!top){
       if(urgent&&low===m.n&&!bomb)val-=18-1.1*m.high;
       if(mate>=0&&near&&sizes[mate]===m.n&&m.n<=2&&!bomb)val+=11-m.high*.4+support*2;
     }else if(urgent&&!ally&&skill){
       if(low===m.n||leader===boss&&sizes[boss]===1)val+=m.high*1.35;
       if(shut&&bomb)val+=7;
     }
     if(val>best){chosen=m;best=val}
   }
   if(!top)return chosen;
   if(ally&&(passes||sizes[mate]<=2||!shut||skill===0))return null;
   if(ally&&shut&&!heavy(chosen)&&chosen.high<10)return null;
   if(!urgent&&n-chosen.n>=3){
     const threshold=-8.9-.9*skill-press*1.8;
     if(heavy(chosen)&&n>chosen.n+2&&(style?.fuse||0)<.75)return null;
     if(best<threshold)return null;
   }
   return chosen;
 }
 // Coarse end-of-horizon evaluation only. Not a reported win probability.
 function burden(c,n,hasLead){
   let groups=0,spares=0,links=0,pairs=0,locks=0,run=0;
   for(let i=0;i<15;i++){
     const k=c[i];if(!k){run=0;continue}
     groups++;if(k===1&&i<9)spares++;if(k===2)pairs++;
     if(i<12&&++run>=5)links+=run===5?2.1:.55;
     if(k===4)locks+=1.25;
     if(i>=11)locks+=[.25,.56,.75,1.05][i-11];
   }
   return Math.max(.18,groups+spares*.22+(n-groups)*.05-Math.min(links,groups*.55)
      -Math.min(locks,groups*.6)-Math.min(pairs,2)*.09-(hasLead?.83:0));
 }
 function rankHand(c){
   const ids=[];
   for(let r=14;r>=0;r--)for(let i=0;i<c[r];i++)ids.push(r>=13?r+39:r*4+i);
   return ids;
 }
 // Match the seat's real evaluate -> style choice on a hypothetical hand.
 // The aggregate outside pool is reconstructed from public discards. Neither
 // a third hand nor its allocation is passed to the player making a choice.
 function real(p,c,sizes,top,leader,passes,open,plays,history,sample,turn){
   if(top&&!moves(c,top).length)return null;
   const view={p,hand:rankHand(c),level:p?level:2,sizes:sizes.slice(),boss,top,leader,
     passCount:passes,plays:plays.slice(),mode:v.mode,outside:open.map((n,r)=>n-c[r])};
   if(p&&per){view.operator=per[p];view.signals=Styles.signals(history,p,boss)}
   // Common random numbers, indexed by actor and that actor's own decision
   // count. A long branch cannot advance the stream of another candidate.
   let state=(Math.imul(sample+1,0x846ca68b)^Math.imul(turn+1,0x1b873593)^p*8191)>>>0;
   const random=p?()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296):()=>.5;
   const {can,base}=Brain.evaluate(view,random);
   return view.operator===undefined?base:Styles.select(view,can,base);
 }
 function play(a,left,sample,deep){
   const hands=[zero.slice(),left.slice(),pool.t.outside.map((k,r)=>k-left[r])],sizes=v.sizes.slice();
   const open=deep?zero.map((n,r)=>n+pool.t.outside[r]):null;
   const plays=pool.plays?.slice()||[0,0,0],turns=[0,0,0],history=deep&&per?(pool.recent||[]).slice():[];
   let trick=(history[history.length-1]?.trick||1)+Number(!v.top);
   let p=0,top=v.top,leader=v.leader,passes=v.passes,rounds=0,recaptured=0,retained=0;
   let took=0,spent=0,opposed=0,decided=0,winner=-1,returned=0;
   let first=null,second=null,example=null;
   let normal=0,bomb=0,declined=0,able=0,held=0,ally=0,immediate=0,partnerLead=0,enemyLead=0;
   const enemy=p=>(p===boss)!==(boss===0);
   // Check the first two responses with real actors. In short endings
   // continue with the real policy. In broad openings use the rank policy
   // beyond their immediate exchange to keep the worker budget predictable.
   for(let step=0;step<3*(plan.total+1)&&rounds<plan.depth;step++){
     const modeled=deep&&(step<=2||plan.total<=17||sizes[p]<=6||rounds===0&&sizes[p]<=10);
     const m=!step?(a.pass?null:a.m):modeled?
       real(p,hands[p],sizes,top,leader,passes,open,plays,history,sample,turns[p]++):
       policy(p,hands[p],sizes,top,leader,passes);
     if(!a.pass&&rounds===0){
       if(step===1)first=m;
       if(step===2)second=m;
       if(step===3&&top)example={first,second,answer:m};
     }
     if(step>0&&step<=2&&rounds===0&&p){
       if(enemy(p)){
         const can=moves(hands[p],top);
         if(can.length)able=1;
         if(!m&&can.length)declined=1;
         if(m&&heavy(m))bomb=1;
         else if(can.some(heavy))held=1;
         if(m&&!heavy(m))normal=1;
         if(m&&m.n===sizes[p])immediate=1;
       }else if(m)ally=1;
     }
     if(deep&&per)history.push({who:p,cards:m?m.use:[],trick,type:m?.type,high:m?.high});
     if(m){
       if(step&&rounds===0&&p&&enemy(p))opposed=1;
       if(heavy(m))spent++;
       if(deep)adjust(open,m,-1);
       adjust(hands[p],m,-1);sizes[p]-=m.n;plays[p]++;
       if(!sizes[p]){winner=p;decided=1;break}
       top=m;leader=p;passes=0;
     }else if(++passes===2){
       p=leader;top=null;passes=0;leader=-1;rounds++;trick++;
       if(p===0){
         if(!took)retained=1;
         if(took||opposed)recaptured=1;
         if(rounds===1)returned=1;
       }else if(enemy(p)){took=1;if(rounds===1)enemyLead=1}
       else if(rounds===1)partnerLead=1;
       continue;
     }
     p=(p+1)%3;
   }
   let utility,net=0,won=0;
   if(decided){
     utility=won=Number(!enemy(winner));
     const spring=winner===boss?plays.every((k,i)=>i===boss||!k):plays[boss]===1;
     net=(2*utility-1)*Math.min(16,(pool.mult||1)*2**(spent+Number(spring)));
   }else{
     const b=hands.map((c,i)=>burden(c,sizes[i],i===(top?leader:p)));
     const gap=Math.min(b[(boss+1)%3],b[(boss+2)%3])-b[boss];
     utility=bound(.5+(boss===0?gap:-gap)*.12);
   }
   return {utility,net,decided,won,estimate:decided?0:utility,retained,recaptured,returned,opposed,
     rounds,example,normal,bomb,declined,able,held,ally,immediate,partnerLead,enemyLead};
 }
 function* run(set,deep=false){
   if(!set.length)return {trials:0,depth:0};
   const totals=set.map(()=>({utility:0,net:0,decided:0,won:0,estimate:0,retained:0,recaptured:0,returned:0,opposed:0,
     rounds:0,normal:0,bomb:0,declined:0,able:0,held:0,ally:0,immediate:0,partnerLead:0,enemyLead:0}));
   const paired=set.map(()=>[]);
   const responses=set.map(()=>new Map());
   const broad=plan.total>32&&level===2&&!plan.alert;
   const maximum=!deep?plan.trials:broad?[2,4,6][plan.tier]:[4,8,12][plan.tier];
   const rows=pool.rows,exact=pool.exact&&rows.length<=maximum;
   const samples=exact?rows.length:maximum;
   const picks=[];
   let index=0,acc=rows[0].w,n=0,weight=0;
   for(let i=0;i<samples;i++){
     const point=(i+.5)*pool.total/samples;
     if(exact)index=i;
     else while(acc<point&&index+1<rows.length)acc+=rows[++index].w;
     picks.push(index);
   }
   // Visit every stratum once, including on small evidence batches.
   let stride=Math.max(1,Math.floor(samples*.4));
   const gcd=(a,b)=>b?gcd(b,a%b):a;
   while(gcd(stride,samples)>1)stride++;
   for(let i=0;i<samples;i++){
     if(clock()>=plan.stop)break;
     const j=picks[exact?i:((samples>>1)+i*stride)%samples];
     const results=[];
     for(let k=0;k<set.length;k++){
       if(deep||(k&3)===0){yield;if(clock()>=plan.stop)break}
       results.push(play(set[k],rows[j].left,i,deep));
     }
     // Never rank different moves using different samples after a timeout.
     if(results.length!==set.length)break;
     const w=exact?rows[j].w:1;
     for(let k=0;k<set.length;k++){
       paired[k].push({id:j,weight:w,won:results[k].won,decided:results[k].decided});
       const example=results[k].example;
       if(example){
         const id=[example.first,example.second,example.answer].map(x=>x?x.use.join('.'):'-').join('/');
         const seen=responses[k].get(id)||{example,weight:0};
         seen.weight+=w;responses[k].set(id,seen);
       }
       for(const attr in totals[k])totals[k][attr]+=w*results[k][attr];
     }
     weight+=w;n++;
   }
   if(weight>0&&(n===samples||!exact&&n>=3)){
     for(let k=0;k<set.length;k++){
       for(const name in totals[k])totals[k][name]/=weight;
       if(deep){
         set[k].audit=totals[k];
         set[k].paired=paired[k];
         set[k].auditComplete=n===samples;
       }else set[k].sim=totals[k];
       const response=[...responses[k].values()].sort((x,y)=>y.weight-x.weight)[0];
       if(deep)set[k].example=null;
       if(response&&response.weight>=.14*weight)set[k].example=response.example;
     }
     return {trials:n,depth:plan.depth,shortened:n<samples};
   }
   return {trials:0,depth:0,shortened:true};
 }
 return {run};
}
return Object.freeze({inventory,publicSolver,effort,simulator});
});;
/* Six Seven Club · on-demand advice for seat zero. No game mutation, host access or RNG. */
(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make(require('./rules.js'),require('./reader-reply.js'),require('./coach-search.js'));
 else root.DealCoach=make(root.DDZ,root.ReplyOdds,root.CoachSearch);
})(this,function(D,R,Search){
'use strict';
const {counts,enumerate,fits,adjust,materialize,heavy,ranks}=D;
const cap=x=>Math.max(0,Math.min(1,x));
const key=m=>m.type+'/'+m.high+'/'+m.n;
const powers=Array.from({length:15},(_,i)=>5**i);
function code(c){let v=0;for(let i=0;i<15;i++)v+=c[i]*powers[i];return v}
function mcode(m){let v=0;for(let i=0;i<m.use.length;i+=2)v+=m.use[i+1]*powers[m.use[i]];return v}
// Nothing from an opponent other than their public size crosses this boundary.
// The reader independently owns the public kitty, bidding and play history.
function view(g){
 const t=g.top;
 return {hand:D.sort(g.hands[0]),sizes:[g.hands[0].length,g.hands[1].length,g.hands[2].length],
   boss:g.boss,mode:g.mode,leader:t?g.leader:-1,passes:t?g.passes:0,
   top:t?{type:t.type,n:t.n,high:t.high}:null};
}
function effort(mode,budget,local){
 const limit=mode===1?4:mode===2?8:mode===3?16:budget<1000?4:budget<2400?8:16;
 return local?Math.min(limit,8):limit;
}
function compact(m){return {type:m.type,high:m.high,n:m.n,use:m.use}}
function moveSort(a,b){return b.n-a.n||Number(heavy(a))-Number(heavy(b))||a.high-b.high||a.id-b.id}
// Exact cover over rank counts. A partition must cover any chosen pivot.
// Search all legal wings once, share subproblems among alternative leads.
// On an unusually expensive hand we return a playable upper bound, marked as such.
function partitioner(all,limit=950000){
 const bank=new Map(),by=Array.from({length:15},()=>[]),memo=new Map();
 let visits=0;
 const zero={steps:0,route:[],exact:true};
 for(const m of all){
   m.id=mcode(m);bank.set(m.id,m);
   for(let i=0;i<m.use.length;i+=2)by[m.use[i]].push(m);
 }
 for(const xs of by)xs.sort(moveSort);
 const order=Array.from({length:15},(_,i)=>i).sort((a,b)=>by[a].length-by[b].length||b-a);
 const greedy=(c,id)=>{
   const work=c.slice(),route=[];
   while(id){
     const m=bank.get(id)||by[order.find(i=>work[i])].find(x=>fits(work,x));
     route.push(m);id-=m.id;adjust(work,m,-1);
   }
   return {steps:route.length,route,exact:route.length<=2};
 };
 function* solve(c,id=code(c)){
   if(!id)return zero;
   const whole=bank.get(id);
   if(whole)return {steps:1,route:[whole],exact:true};
   const cached=memo.get(id);if(cached)return cached;
   if(visits>limit)return greedy(c,id);
   const pivot=order.find(i=>c[i]>0);
   let best=null,exact=true;
   for(const m of by[pivot]){
     if((++visits&2047)===0)yield;
     if(visits>limit){exact=false;break}
     if(!fits(c,m))continue;
     const sub=id-m.id;
     if(best&&best.steps===3&&!bank.has(sub))continue;
     adjust(c,m,-1);
     const rest=yield* solve(c,sub);
     adjust(c,m,1);
     if(!rest.exact)exact=false;
     if(!best||rest.steps+1<best.steps)best={steps:rest.steps+1,route:[m,...rest.route],exact:true};
     if(best.steps===2)break;
   }
   if(!best)best=greedy(c,id);
   best.exact=best.steps<=2||exact;
   memo.set(id,best);
   return best;
 }
 // Generate alternatives by fixing one complete combination and solving
 // the disjoint remainder. The bank is populated by the same legal move
 // enumerator as play(). Rank subtraction never shares a card across groups.
 const focus=all.filter(m=>m.n>=3||heavy(m)).sort((x,y)=>
   Number(chain(y))-Number(chain(x))||y.n-x.n||x.high-y.high||x.id-y.id);
 function lowWings(seq){
   const groups=seq.slice();
   for(let i=0;i<groups.length;i++){
     const m=groups[i];
     if(m.type!=='t1'&&m.type!=='t2')continue;
     const w=m.use[m.use[0]===m.high?2:0],n=m.n-3;
     let k=-1;
     for(let j=0;j<groups.length;j++){
       const q=groups[j];
       if(q.n===n&&q.high!==m.high&&q.high<w&&!heavy(q)&&(k<0||q.high<groups[k].high))k=j;
     }
     if(k<0)continue;
     const alt=bank.get(m.id+groups[k].id-powers[w]*n),spare=bank.get(powers[w]*n);
     if(alt&&spare){groups[i]=alt;groups[k]=spare}
   }
   return groups;
 }
 function* routes(c,part,width,s,inv){
   const choices=[],known=new Set(),id=code(c);
   let cost=0;
   function consider(seq){
     if(seq.length>part.steps+1)return;
     const key=seq.map(m=>m.id).sort((a,b)=>a-b).join('/');
     if(known.has(key))return;
     known.add(key);
     const extra=seq.length>part.steps;
     const mark=routeQuality(seq,s);
     // A longer route must buy an additional safe control, a block or a
     // viable hand-off. Never report the longer route as the minimum.
     if(extra){
       const previous=choices[0].route,added=seq.filter(m=>!previous.includes(m));
       const saved=seq.filter(m=>inv.quality(m).safe).length-previous.filter(m=>inv.quality(m).safe).length;
       const block=s.danger&&previous.every(m=>m.n===s.low)&&added.some(m=>m.n!==s.low);
       const handoff=s.mate===1&&s.mateSize<=2&&added.some(m=>m.n===s.mateSize&&m.high<=6&&!heavy(m));
       if(saved<=0&&!block&&!handoff)return;
       mark.reason=saved>0?'control':block?'block':'feed';
     }
     choices.push({route:seq,mark});
     choices.sort((a,b)=>a.route.length-b.route.length||b.mark.value-a.mark.value);
     if(choices.length>width)choices.pop();
   }
   consider(lowWings(part.route));
   if(!part.steps||part.steps===1||!part.exact)return choices;
   // Once an all-in-one move has been found the remaining depth is one.
   // Use a budget for alternate *structures*, separate from proof search.
   const maxProbes=width*3+3;
   for(const m of focus){
     if(cost>=maxProbes||visits>=limit)break;
     if(part.route.includes(m)||!fits(c,m))continue;
     cost++;
     const sub=id-m.id,whole=bank.get(sub);
     let rest=whole?{steps:1,route:[whole]}:memo.get(sub);
     if(!rest){
       if(cost>width+1&&!chain(m))continue;
       adjust(c,m,-1);rest=yield* solve(c,sub);adjust(c,m,1);
     }
     if(rest.steps<=part.steps)consider(lowWings([m,...rest.route]));
   }
   // Splitting a high group deliberately may give a second hold. This
   // branch is also useful for handing a partner their last single/pair.
   if(choices.length<width){
     for(const m of part.route){
       if(choices.length===width)break;
       if(m.n<2||heavy(m))continue;
       for(let i=0;i<m.use.length;i+=2){
         const r=m.use[i],cut=bank.get(powers[r]),rest=bank.get(m.id-powers[r]);
         if(cut&&rest){const seq=part.route.slice();seq.splice(seq.indexOf(m),1,rest,cut);consider(seq)}
       }
     }
   }
   return choices;
 }
 return {solve,routes,visited:()=>visits};
}
function chain(m){return m.type==='line'||m.type==='pairs'||m.type==='plane'||m.type==='p1'||m.type==='p2'}
function routeQuality(route,s){
 const pairs=[],runs=[];
 let loose=0,high=0,points=0;
 for(const m of route){
   if(m.type==='single'){
     if(m.high<9){loose++;points-=1.1-.07*m.high}
     else if(m.high>=11){high++;points+=.42*(m.high-10)}
   }else if(m.type==='pair'){
     pairs.push(m.high);points+=(m.high-5)*.27;
   }else if(chain(m)){
     runs.push(m);
     points+=.6+.17*m.n+(m.type==='pairs'?.85:m.type==='line'?0:1.05);
   }else if(heavy(m))points+=2.3;
   else if(m.type==='t1'||m.type==='t2'){
     const wing=m.use[m.use[0]===m.high?2:0];
     points+=.2-.09*wing-Math.max(0,wing-9)*.73;
   }
   if(s.danger&&s.low===m.n&&!heavy(m))points-=(14-m.high)*.05;
 }
 return {loose,high,pairs:pairs.sort((a,b)=>b-a),runs,value:points};
}
function reserve(c){
 let bombs=0;for(let r=0;r<13;r++)bombs+=+(c[r]===4);
 return {bombs,rocket:!!(c[13]&&c[14]),two:c[12],ace:c[11],big:c[14],small:c[13],
   value:bombs*4.5+(c[13]&&c[14]?5.2:c[13]*1.2+c[14]*2.3)+c[12]*1.28+c[11]*.56};
}
function longest(c,mult){
 let x=0,long=0;
 for(let i=0;i<12;i++){x=c[i]>=mult?x+1:0;long=Math.max(long,x)}
 return long;
}
function damage(c,rem,m,chains,reused=[]){
 let penalty=0,split='',rank=-1;
 const add=(cost,name,r)=>{if(cost>penalty){split=name;rank=r;penalty=cost}};
 if(c[13]&&c[14]&&m.type!=='rocket'&&(!rem[13]||!rem[14]))add(1,'王炸',-1);
 for(let i=0;i<m.use.length;i+=2){
   const r=m.use[i],n=m.use[i+1];
   if(reused.some(x=>x.rank===r))continue;
   if(c[r]===4&&m.type!=='bomb')add(n===4?.73:1,'炸弹',r);
   else if(c[r]===3&&n<3)add(.56,'三张',r);
   else if(c[r]===2&&n===1)add(.27,'对子',r);
 }
 const along=m.type==='line'?1:m.type==='pairs'?2:['plane','p1','p2'].includes(m.type)?3:0;
 for(let i=1;i<=3;i++){
   const minimum=[0,5,3,2][i];
   // Playing a complete run of pairs also consumes its two straights intact.
   const intact=along===i||along>i&&R.plan(m).width>=minimum;
   if(chains[i]>=minimum&&!intact&&longest(rem,i)<minimum)add([0,.34,.45,.66][i],['','顺子','连对','飞机'][i],-1);
 }
 return {penalty,split,rank};
}
function reassess(a,choices,c,rem,best,s){
 const m=a.m,first=choices[0],min=choices.filter(x=>x.route.length===a.part.steps);
 a.options=choices;
 a.part={...a.part,route:first.route};
 const retained=min.flatMap(x=>x.mark.runs),reused=[];
 const {pairs,loose,value}=first.mark;
 let wingCost=0;
 if(m){
   const target=R.plan(m);
   for(let i=0;i<m.use.length;i+=2){
     const r=m.use[i],k=m.use[i+1];
     if(target.side&&(r>m.high||r<=m.high-target.width)){
       wingCost+=k*(.38*r+.7*Math.max(0,r-9));
       if(r>=13)wingCost+=4;
     }
     if(c[r]<=k||c[r]===4)continue;
     const run=retained.find(q=>q.type==='line'&&r<=q.high&&r>q.high-q.n||
       q.type==='pairs'&&r<=q.high&&r>q.high-q.n/2);
     if(run&&a.part.steps===best)reused.push({rank:r,spent:k,left:rem[r],run});
   }
   if(a.penalty&&a.penalty<.7&&a.part.steps===best){
     const splitRun=['飞机','连对','顺子'].includes(a.split);
     const clean=reused.length&&!splitRun&&reused.some(x=>x.rank===a.rank);
     if(clean){
       // With the surplus now in a real run, only charge any *other*
       // structure that was lost. A standalone triple loss is not a cost.
       const other=damage(c,rem,m,[0,1,2,3].map(x=>x?longest(c,x):0),reused);
       Object.assign(a,other);
     }else if(splitRun&&!loose)a.penalty*=.65;
   }
 }
 const seq=retained.filter(q=>q.type==='pairs').sort(moveSort)[0];
 const alt=choices.find(x=>x.mark.reason);
 const long=retained.filter(q=>q.type==='line').sort(moveSort)[0];
 a.structure={pairs,reused,loose,run:seq||long||retained[0]||null,extra:alt?.mark.reason||''};
 // Compare the usefulness of the actual remainder even on minimum-turn
 // ties. Reusing a trip's surplus and keeping high pairs are distinct gains.
 const flex=(seq?.n||0)*.54+Math.min(2,min.length-1)*.34+(alt?.mark.reason ? .45:0);
 a.shapeScore=Math.min(7,Math.max(-5,.8*value))+flex+reused.length*.75-wingCost;
}
function sides(v){
 const mate=v.boss?3-v.boss:0,enemy=v.boss?[v.boss]:[1,2],low=Math.min(...enemy.map(p=>v.sizes[p]));
 return {mate,enemy,low,mateSize:mate?v.sizes[mate]:0,teammateLead:!!(mate&&v.top&&v.leader===mate),danger:low<=2};
}
function upper(pool,p,m){
 const shape=R.plan(m),bits=R.mask(pool.t.limits[p].map(b=>b[1]),pool.sizes[p],shape);
 return {beat:!!bits,out:R.goesOut(bits,pool.sizes[p],shape)};
}
function locked(pool,m){
 return !upper(pool,1,m).beat&&!upper(pool,2,m).beat;
}
function proof(pool,route){
 const safe=[],last=[];
 for(const m of route)(locked(pool,m)?safe:last).push(m);
 return last.length<=1?[...safe,...last]:null;
}
function descriptor(v,s,c,chains,m,part,rem,limits){
 const damageInfo=damage(c,rem,m,chains),stock=reserve(rem);
 const blocked=limits.every(o=>!o.beat),blocks=s.enemy.every(p=>!limits[p-1].out);
 const feed=s.mate&&m.n===v.sizes[s.mate]&&!heavy(m);
 const last=m.n===v.hand.length;
 const lowCost=1-m.high/16;
 const control=stock.value-Number(heavy(m))*1.2;
 const shape=1-part.steps*.155+Math.min(m.n,10)*.014;
 const base=(last?1e5:0)+(blocked&&part.steps===1?600:0)+
   (s.danger&&blocks?25:0)+((s.mate===1&&feed)?6:0)+
   25*shape+11*(1-damageInfo.penalty)+Math.min(8,control*1.5)+(heavy(m)?-8:0)+
   (s.danger?m.high*.36:lowCost*4)+(blocked?6:0);
 return {m,stock,...damageInfo,feed:!!feed,last,blocked,blocks,part,base};
}
// Shortlist by reply shape for odds, but score each attachment against its own remainder.
function shortlist(all,limit,s){
 const ordered=all.slice().sort((a,b)=>b.base-a.base||moveSort(a.m,b.m));
 const picked=new Set();
 function take(a){if(a&&!a.last&&picked.size<limit)picked.add(key(a.m))}
 const next=f=>take(ordered.find(f));
 next(a=>!a.last);
 next(a=>a.verdict===1);
 next(a=>a.blocked&&a.part.steps===1);
 next(a=>a.blocks&&!heavy(a.m));
 if(s.danger)next(a=>a.blocks);
 next(a=>a.feed);
 const light=ordered.filter(a=>!heavy(a.m)&&!a.last);
 if(light.length){
   take(light.reduce((a,b)=>b.m.high<a.m.high?b:a));
   take(light.reduce((a,b)=>b.m.high>a.m.high?b:a));
 }
 if(s.danger||ordered.some(a=>a.part.steps<=1))next(a=>heavy(a.m));
 for(const a of ordered)take(a);
 return picked;
}
// The seven columns follow the reviewed early / middle / ending scorecard:
// projected outcome, initiative, shape, loose lows, partner, denial, reply.
const WEIGHTS=[[15,20,20,15,10,10,10],[25,20,15,10,10,15,5],[40,20,10,5,10,12,3]];
function evaluate(v,s,a,best,inv,pool,phase){
 if(a.last){a.win=true;a.verdict=1;a.score=10000;return}
 const {m,odds:o,part,sim}=a;
 const stock=a.control,old=inv.initial;
 const partner=s.mate===1?o.seats[1].finish:s.mate===2?o.rightFree:null;
 const feed=partner?.p||0;
 const enemy=o.enemy.p,finish=o.enemyFinish.p;
 a.give=partner?.hard===1&&(s.mate===1||o.enemy.hard===0);
 const playable=part.steps===1;
 const light=m.type==='single'||m.type==='pair';
 const power=inv.quality(m);
 const exposed=stock.loose>=1&&stock.total<.45&&old.total>.5;
 const controlPrice=old.total?cap((old.total-stock.total)/old.total):0;
 const high=light&&(m.high>=11||power.grade>.6);
 const tidy=cap(1-(part.steps-best)*.35-.52*a.penalty+Math.min(9,m.n)*.018);
 const pressure=cap(.55+((old.weak-stock.weak)*.5)-a.penalty*.38+(light?.17*(1-m.high/14):.1));
 const now=sim?sim.returned:1-enemy;
 const regain=sim?sim.recaptured:0;
 const control=cap(.48*(1-controlPrice)+.17*cap(stock.total/1.4)+.15*regain+
   (playable?.56:s.danger?.34:.12)*now+.14*(1-m.high/14));
 const team=s.teammateLead?(v.sizes[s.mate]<=2?0:.18):cap(.39+.61*feed);
 const danger=cap(1-finish-(s.low===m.n&&!heavy(m)?.15*enemy:0));
 const w=WEIGHTS[phase];
 const marks=[sim?.utility??.5,control,tidy,pressure,team,danger,1-enemy];
 let score=0;
 for(let i=0;i<7;i++)score+=w[i]*marks[i];
 if(!s.mate)score+=w[4]*(.45*control+.35*marks[0]+.2*danger-team);
 // Scoring is a tie-breaker, never a reason to throw a winning deal.
 if(sim)score+=Math.max(-.75,Math.min(.75,(a.audit||sim).net/16*.75));
 score+=auditScore(a);
 if(!playable&&!s.danger)score+=(a.shapeScore||0)-Math.min(4,part.steps-best)*4.8;
 if(playable)score+=7+12*(1-enemy);
 if(!v.top)score+=Math.min(9,m.n)*.68;
 if(heavy(m))score-=s.danger?2:playable?3:16;
 if(a.penalty>=.99&&!playable&&!s.danger)score-=13;
 if(!s.danger&&!playable&&high)score-=5+5*controlPrice+(exposed?7:0);
 if(!s.danger&&light&&!playable)score-=(m.high-(v.top?.high??0))*.46;
 if(s.teammateLead&&v.sizes[s.mate]<=2&&!s.danger)score-=13;
 if(s.mate===1&&a.feed&&!v.top&&m.high<8)score+=2;
 if(feed)score+=feed*(s.mate===1?45:36);
 if(s.danger&&m.n===s.low&&enemy>.01)score-=9;
 if(s.danger&&!s.teammateLead&&o.enemy.hard===0)score+=15;
 if(s.danger&&light&&!s.teammateLead&&s.low===1)score+=m.high*.52;
 score-=finish*(s.danger?136:90);
 // A direct threat takes precedence over average shape. With the ally
 // sitting first we still allow a public, certain hand-off.
 if(o.enemyFinish.hard===1&&!a.give)score-=350;
 // A short exit can safely concede the first trick to an ordinary reply.
 // Prefer keeping the stronger single when the same control covers both paths.
 if(a.condition&&!s.teammateLead&&!a.give&&a.verdict!==-1){
   const x=a.condition,threat=s.enemy.reduce((p,i)=>Math.max(p,
     o.seats[i].ways.reduce((n,w)=>n+(w.bit>=32768?w.p:0),0)),0);
   const bonus=(part.steps===1?86:61)*Math.max(.14,1-.84*cap(threat));
   score+=bonus*(s.danger?.48:1);
 }
 if(a.give)score+=1700;
 if(a.verdict===-1)score=-2400+score*.5-(heavy(m)&&pool.mult<16?35:0);
 else if(a.win||a.verdict===1){
   score=8100-part.steps*40+m.n*.5-m.high*.12-a.penalty;
   if(a.win)score+=300;
   if(heavy(m)&&(pool.mult||1)<16)score+=2;
 }
 a.score=score;
}
function evaluatePass(a,s){
 let value=a.base;
 if(a.sure||a.receiver)value=8390;
 else if(a.sim)value+=26*(a.sim.utility-.5)+auditScore(a);
 if(a.verdict===1)value=a.sure?8440:8420;
 if(a.verdict===-1)value=-2400+Math.min(90,value)*.5;
 if(a.forced)value=8000;
 a.score=value;
}
function dominates(a,b){
 if(!a.auditComplete||!b.auditComplete||a.paired.length<10||a.paired.length!==b.paired.length)return false;
 const buckets=[0,0],distinct=new Set();
 let mass=0,unresolved=0,net=0;
 for(let i=0;i<a.paired.length;i++){
   const x=a.paired[i],y=b.paired[i];
   if(x.id!==y.id||x.weight!==y.weight)return false;
   mass+=x.weight;distinct.add(x.id);
   if(!x.decided||!y.decided){unresolved+=x.weight;continue}
   const d=x.weight*(x.won-y.won);
   buckets[i%2]+=d;net+=d;
 }
 // Both halves must favor the same move, even discounting every
 // unsettled pair as a potential reversal in the combined comparison.
 return distinct.size>=8&&mass>0&&buckets.every(n=>n>0)&&net>unresolved+.08*mass;
}
function classifyPlan(a,top,s,partial){
 if(a.verdict===1||a.win)return 'win';
 if(a.verdict===-1)return 'loss';
 if(a.sure||a.receiver||a.give)return 'assist';
 if(a.condition)return 'conditional';
 if(a.forced)return 'neutral';
 if(a.odds?.enemyFinish.hard===1||a.pass&&!a.friend&&a.leadOut>.9&&a.returns)return 'lossRisk';
 if(!a.pass&&s.danger&&!s.teammateLead&&a.odds?.enemyFinish.hard===0&&a.blocks&&a.intercepts)return 'intercept';
 if(top&&a.advantage&&!partial)return 'edge';
 if(top&&a.close&&!partial)return 'close';
 return 'neutral';
}
function auditScore(a){
 const t=a.audit;
 if(!t)return 0;
 const coverage=t.decided;
 const volume=Math.min(1,a.paired.length/7);
 // Only settled games earn point credit. The horizon estimate stays
 // separate and carries less influence than a paired terminal result.
 return volume*(16*(t.won-.5*coverage)+4*(t.estimate-.5*(1-coverage))
   +1.6*(t.returned+t.partnerLead-t.enemyLead)-8*t.immediate);
}
// Respect a cheap substitute with the same number of residual hands.
// Do not protect a king at the expense of an immediate finish or block.
function preferSmall(set,s){
 if(s.danger||s.teammateLead)return;
 // Dominance applies only when the lead, response ceiling and pay-off
 // agree. A smaller opener can keep the larger exit card in reserve.
 for(const a of set){
   const x=a.condition;
   if(!x?.last||a.verdict||a.give||a.m.type!=='single'||x.last.type!=='single')continue;
   for(const b of set){
     const y=b.condition;
     if(!y?.last||b.verdict||b.give||b.m.type!==a.m.type||b.m.high>=a.m.high)continue;
     if(x.control.id!==y.control.id||x.last.id!==b.m.id||y.last.id!==a.m.id)continue;
     if(x.replies===y.replies&&x.bombs.join()==y.bombs.join())a.score=Math.min(a.score,b.score-.5);
   }
 }
 // Keep stoppers when an equally short route sheds a loose card.
 // A cheap reply that destroys a straight or misses a last-card block
 // is not interchangeable. If every cheap reply breaks the hand, compare
 // declining the trick before spending the only reliable way back in.
 const singles=set.filter(a=>!a.pass&&!a.last&&a.m.type==='single'&&a.verdict!==-1);
 const pass=set.find(a=>a.pass&&!a.forced&&a.verdict!==-1);
 for(const a of singles){
   if(a.m.high<11||a.verdict||a.condition||a.give||a.feed||a.part.steps<=1)continue;
   const low=singles.filter(b=>b!==a&&b.m.high<10&&!b.penalty&&b.part.steps<=a.part.steps&&
     b.odds.enemyFinish.hard===0&&!b.give&&!b.feed).sort((x,y)=>y.score-x.score)[0];
   if(low&&!dominates(a,low)){
     a.score=Math.min(a.score,low.score-.65);
   }else if(!low&&pass&&s.low>5&&a.part.steps>=3&&!pass.receiver&&pass.leadOut<.08){
     const expensive=a.m.high>=12&&a.control.total<1.1||a.penalty>0;
     const few=a.control.loose+(a.structure?.loose||0);
     if(!a.control.keep.some(q=>q.safe)&&expensive&&!dominates(a,pass)){
       a.score-=Math.min(9,4+few);
       if(a.part.steps>=4&&pass.part.steps<=a.part.steps+1&&pass.sim?.utility>=a.sim?.utility-.035){
         pass.score=Math.max(pass.score,a.score+.45);
       }
     }
   }
 }
 const small=set.filter(a=>!a.pass&&!a.last&&!a.penalty&&a.m.type==='single'&&a.verdict!==-1);
 if(!small.length)return;
 for(const a of small){
   if(a.verdict===1||a.condition||a.give||a.part.steps<2||a.feed||a.odds.enemyFinish.p>0)continue;
   const cheap=small.filter(b=>b.m.high<a.m.high&&b.part.steps<=a.part.steps&&b.odds.enemyFinish.hard===0&&!b.give)
     .sort((b,c)=>b.m.high-c.m.high)[0];
   if(!cheap)continue;
   const price=a.control.total+.35<cheap.control.total;
   // Even when more than one control is held, spending one early must
   // buy a real positional gain. A single promising sample is not enough.
   const gain=a.sim&&cheap.sim?a.sim.utility-cheap.sim.utility:0;
   const lastControl=price&&a.control.total<.45;
   const spendEarly=price&&a.m.high>=11&&cheap.control.loose<a.control.loose&&
     !a.sim?.decided&&a.part.steps>2&&gain<.18;
   if(cheap.verdict!==1&&a.control.loose>=1&&(lastControl||spendEarly)){
     a.score=Math.min(a.score,cheap.score-1);
   }
 }
}
function rankCards(c){
 const out=[];
 for(let r=0;r<15;r++)for(let j=0;j<c[r];j++)out.push(r>=13?r+39:4*r+j);
 return out;
}
function* passChoice(v,s,pool,order,any,original,pack){
 if(!v.top)return null;
 // With one prior pass this is a return of the lead. Otherwise the next
 // seat has one opportunity to beat the current play before a new trick.
 const p=v.leader,friend=s.teammateLead;
 let passPlay=null;
 if(!v.passes)passPlay=yield* R.analyze(pool,v.top);
 let leadOut=0,hasNoOut=false;
 const c=D.empty();
 if(v.sizes[p]<=8){
   for(let i=0;i<pool.rows.length;i++){
     const row=pool.rows[i];
     for(let j=0;j<15;j++)c[j]=p===1?row.left[j]:pool.t.outside[j]-row.left[j];
     if(D.classify(rankCards(c)))leadOut+=row.w;
     else hasNoOut=true;
     if((i&127)===127)yield;
   }
   leadOut=cap(leadOut/pool.total);
 }
 const returns=v.passes===1;
 const seat1=passPlay?.seats[1];
 const danger1=seat1&&s.enemy.includes(1)?seat1.finish.p:0;
 const outInOne=v.sizes[p]===1||pool.exact&&v.sizes[p]<=8&&!hasNoOut;
 const sure=friend&&(returns||seat1.can.hard===0)&&outInOne;
 const lostNow=returns?!friend&&outInOne:s.mate!==1&&seat1.finish.hard===1;
 const available=order.filter(a=>!heavy(a.m));
 const onlyHeavy=any&&!available.length;
 const pricey=any&&available.every(a=>a.penalty>=.55||a.m.high>=12&&a.m.n<=2);
 let score=friend?(returns?112:79):29;
 if(!any)score=8000;
 else if(sure)score=9800;
 else if(friend){
   if(v.sizes[p]<=2)score+=22;
   if(!returns)score-=danger1*165+(s.danger?20:0);
   if(!returns&&v.sizes[p]===1)score+=18;
   if(!returns&&s.low<=2&&seat1.finish.hard===1)score=-200;
 }else{
   if(onlyHeavy)score=pack.steps<=2?37:80;
   else if(pricey)score=pack.steps<=2?33:56;
   if(!returns&&s.mate===1){
     score+=seat1.can.p*9+seat1.finish.p*86;
     if(seat1.finish.hard===1)score=9600;
   }
   const imminent=leadOut*(returns?1:s.mate===1?1-seat1.can.p:1);
   score-=Math.max(danger1,imminent)*151;
   if(s.low<=2)score-=40;
   if(returns&&v.sizes[p]===1)score=-260;
 }
 return {pass:true,score,part:pack,stock:original,penalty:0,split:'',rank:-1,
   forced:!any,sure,returns,friend,lead:p,verdict:lostNow?-1:sure&&v.sizes[p]===1?1:undefined,leadOut,onlyHeavy,pricey,danger1,
   receiver:s.mate===1&&seat1?.finish.hard===1,passOdds:seat1?{can:seat1.can,finish:seat1.finish}:null};
}
// Leave-one-pass-out comparison on the same weighted pool. Evidence is
// attached only to the actual probability of a larger same-type response.
function* evidence(pool,a,s){
 const data=pool.evidence;
 if(!data||!a.odds||heavy(a.m)||!data.events.length||(!pool.exact&&data.ess<80))return null;
 const {events,factors,power}=data,plan=R.plan(a.m);
 const j=events.findIndex(e=>s.enemy.includes(e.who)&&!e.ally&&e.top.type===a.m.type&&e.top.n===a.m.n);
 if(j<0)return null;
 const e=events[j],p=e.who,c=D.empty();
 let before=0,total=0;
 for(let i=0;i<pool.rows.length;i++){
   const row=pool.rows[i],w=row.w*Math.exp(-power*factors[i*events.length+j]);
   total+=w;
   for(let k=0;k<15;k++)c[k]=p===1?row.left[k]:pool.t.outside[k]-row.left[k];
   if(R.mask(c,pool.sizes[p],plan)&plan.higher)before+=w;
   if((i&255)===255)yield;
 }
 before=cap(before/total);
 const after=a.odds.seats[p].normal.p;
 return before-after>=.04?{seat:p,trick:e.trick,before,after,type:e.top.type,high:e.top.high}:null;
}
function cardInfo(m,hand){
 return {m:compact(m),cards:materialize(hand,m)};
}
function row(v,a){
 const route=a.route||a.part.route;
 const item={stock:a.stock,damage:a.penalty,split:a.split,rank:a.rank,steps:a.part.steps,
   exact:a.part.exact,route:route.map(compact)};
 if(a.pass){
   for(const k of ['pass','forced','sure','returns','friend','lead','leadOut','onlyHeavy','pricey','danger1','receiver','passOdds'])item[k]=a[k];
   item.cards=[];return item;
 }
 return {...item,...cardInfo(a.m,v.hand),win:!!a.win,last:a.last,evidence:a.evidence||null};
}
function* recommend(v,pool,limit=8,cached={},settings={}){
 if(!pool?.rows||v.boss<0||!v.hand.length||!pool.total)throw Error('No current distribution');
 const budget=Search.effort(v,limit,settings);
 const c=counts(v.hand),all=enumerate(c),legalMoves=all.filter(m=>D.beats(m,v.top)),s=sides(v),initial=reserve(c);
 const plan=partitioner(all),pack=yield* plan.solve(c),candidates=[],chains=[0,1,2,3].map(k=>k?longest(c,k):0);
 if(pack.steps<=3&&pack.exact&&!budget.alert){budget.alert=true;budget.depth=Math.max(budget.depth,2+budget.tier)}
 const limits=new Map(),results={},rankId=code(c),width=[2,4,6][budget.tier];
 const opts=limit===4?2:3;
 let i=0;
 for(const m of legalMoves){
   const k=key(m);
   if(!limits.has(k))limits.set(k,[upper(pool,1,m),upper(pool,2,m)]);
   adjust(c,m,-1);
   const part=yield* plan.solve(c,rankId-m.id);
   adjust(c,m,1);
   const rem=c.slice();adjust(rem,m,-1);
   const a=descriptor(v,s,c,chains,m,part,rem,limits.get(k));
   // A guaranteed continuation cannot be buried under cheap responses.
   if(a.blocked&&proof(pool,part.route))a.base+=5000;
   candidates.push(a);
   if((++i&31)===0)yield;
 }
 const pass=yield* passChoice(v,s,pool,candidates,candidates.length>0,initial,pack);
 const inv=Search.inventory(v,pool);
 const solver=Search.publicSolver(v,pool,budget);
 if(pass){pass.base=pass.score;pass.control=inv.initial}
 const priority=candidates.slice().sort((a,b)=>b.base-a.base||moveSort(a.m,b.m));
 for(const a of priority){
   if(a.last){a.verdict=1;continue}
   const known=a.blocked&&proof(pool,a.part.route);
   if(known){a.verdict=1;a.win=true;a.route=known}
 }
 // When little is left, solve all root actions before the probability
 // shortlist. A forced win outside the ordinary shortlist must still surface.
 const sorted=priority.slice();
 if(pass)sorted.unshift(pass);
 if(budget.nodes&&budget.total<=12){
   for(const a of sorted){
     if(a.verdict)continue;
     const x=yield* solver.inspect(a);
     if(x===null)break;
     a.verdict=x;
     if(x===1&&!a.pass)a.base+=3700;
   }
 }
 const picked=shortlist(candidates,limit,s);
 const rankable=candidates.filter(a=>a.last||picked.has(key(a.m)));
 const best=rankable.reduce((n,x)=>Math.min(n,x.part.steps),100);
 const replyIndex=R.replyIndex(rankable.filter(x=>!x.last&&!cached[key(x.m)]).map(x=>x.m));
 for(const a of rankable){
   const rem=c.slice();adjust(rem,a.m,-1);
   if(!a.last){
     const routes=yield* plan.routes(rem,a.part,width,s,inv);
     reassess(a,routes,c,rem,best,s);
     const k=key(a.m);
     if(!results[k])results[k]=cached[k]||(yield* R.analyze(pool,a.m,replyIndex));
     a.odds=results[k];
     // An incomplete tree must never promote a move that certainly lets
     // an enemy empty their hand immediately. An intervening ally might
     // still cover, so require that seat to have no reply in that order.
     if(a.odds.enemyFinish.hard===1&&(s.mate!==1||a.odds.seats[1].can.hard===0))a.verdict=-1;
     const direct=a.odds.either.hard===0&&proof(pool,a.part.route);
     if(direct){a.win=true;a.verdict=1;a.route=direct}
     a.retake=inv.recapture(a);
     if(a.retake)a.verdict=1;
     if(v.hand.length<=4||pack.steps<=3)a.condition=inv.conditional(a,routes.map(x=>x.route));
   }
   a.control=inv.value(rem);
   if(a.options){
     // A low card is not stranded if it can be carried in a minimum
     // decomposition. Count only the loose singles of ONE complete route.
     let best=a.control.weak;
     for(const x of a.options){
       if(x.route.length!==a.part.steps)continue;
       let weak=0,loose=0;
       for(const q of x.route)if(q.type==='single'&&q.high<11&&inv.quality(q).grade<.45){weak+=1-q.high/17;loose++}
       if(weak<best){a.control.weak=best=weak;a.control.loose=loose}
     }
   }
   evaluate(v,s,a,best,inv,pool,budget.phase);
 }
 if(pass){
   const choices=yield* plan.routes(c,pass.part,width,s,inv);
   reassess(pass,choices,c,c,best,s);
   evaluatePass(pass,s);rankable.push(pass)
 }
 const compare=(a,b)=>b.score-a.score||Number(!!a.pass)-Number(!!b.pass)||moveSort(a.m,b.m);
 preferSmall(rankable,s);rankable.sort(compare);
 const clip=m=>m?compact(m):null;
 function packet(sim,partial=false){
   const top=[],rest=[],shapes=new Set();
   const first=rankable[0];
   for(const a of rankable){
     const k=a.pass?'pass':key(a.m);
     const wing=first.m&&a.m&&k===key(first.m)&&a.m.type==='t2';
     if(top.length<opts&&(!shapes.has(k)||wing)){
       // Compare a different body with the SAME kicker whenever possible.
       const parallel=first.m?.type==='t1'&&a.m?.type==='t1'&&first.m.high!==a.m.high?
         rankable.find(b=>b.m?.type==='t1'&&b.m.high===a.m.high&&b.m.id-3*powers[b.m.high]===first.m.id-3*powers[first.m.high]&&b.verdict===a.verdict&&b.part.steps===a.part.steps&&b.score>=a.score-3):null;
       if(parallel&&parallel!==a){rest.push(a);continue}
       top.push(a);shapes.add(k)
     }
     else rest.push(a);
   }
   while(top.length<opts&&rest.length)top.push(rest.shift());
   if(s.danger)for(const a of top)if(!a.pass&&a.blocks){
     a.intercepts=rankable.some(b=>b.odds?.enemyFinish.p>.01||b.pass&&!b.friend&&b.leadOut>.5);
   }
   const others=candidates.filter(a=>!a.last&&!picked.has(key(a.m))).sort((a,b)=>b.base-a.base||moveSort(a.m,b.m));
   const unique=v.boss?(v.mode==='rob'?'军阀':'地主'):'敌方';
   const output=(a,i)=>{
     const item=row(v,a);
     if(!a.control)return {...item,verdict:a.verdict??null,quality:a.verdict===1?'win':a.verdict===-1?'loss':'other'};
     const safe=a.control.keep.find(m=>m.safe);
     const again=a.again||null;
     return {...item,verdict:a.verdict??null,quality:classifyPlan(a,i===0,s,partial||sim.shortened),give:!!a.give,
       behavior:a.audit?{samples:a.paired.length,coverage:a.audit.decided,normal:a.audit.normal,bomb:a.audit.bomb,
         held:a.audit.held,declined:a.audit.declined,able:a.audit.able,ally:a.audit.ally,immediate:a.audit.immediate,
         regained:a.audit.recaptured,returned:a.audit.returned,partnerLead:a.audit.partnerLead,enemyLead:a.audit.enemyLead,
         wins:a.audit.won,estimate:a.audit.estimate,complete:!!a.auditComplete}:null,
       structure:a.structure?{...a.structure,run:clip(a.structure.run),reused:a.structure.reused.map(x=>({...x,run:clip(x.run)}))}:null,
       variants:!partial&&a.options?.map(x=>({route:x.route.map(compact),reason:x.mark.reason||''})),
       triples:a.control.trips,keep:a.control.keep.slice(0,4),anchor:safe||null,loose:a.control.loose,
       again:clip(again),example:a.example?{first:clip(a.example.first),second:clip(a.example.second),answer:clip(a.example.answer)}:null,
       condition:a.condition&&!a.verdict?{...a.condition,control:clip(a.condition.control),last:clip(a.condition.last)}:null,
       retake:a.retake?{control:clip(a.retake.control),last:clip(a.retake.last),low:a.retake.low}:null,
       projection:a.sim?{regain:a.sim.recaptured>.48,returns:a.sim.returned>.6,
         outlook:a.sim.utility>.63?'better':a.sim.utility<.35?'worse':'balanced'}:null};
   };
   return {items:[...top,...rest,...others].map(output),count:top.length,odds:results,initial,baseSteps:pack.steps,
     baseExact:pack.exact,checked:picked.size,legal:legalMoves.length,limit,side:s,enemyLabel:unique,
     strategy:{phase:budget.phase,nodes:solver.used(),bounded:solver.cut(),...sim,partial}};
 }
 if(settings.progress&&rankable.length>1)settings.progress(packet({trials:0,depth:0},true));
 // Only targeted, bounded exploration when a player is about to finish
 // but there are many unseen cards. Sound closed-form checks run above.
 if(budget.alert&&budget.total>12&&budget.total<=19&&rankable.length<=14){
   for(const a of rankable){
     if(a.verdict)continue;
     const x=yield* solver.inspect(a);
     if(x===null)break;
     a.verdict=x;
   }
 }
 const set=[],targets=new Set();
 for(const a of rankable){
   if(a.last||a.forced||a.win||a.verdict===1||a.verdict===-1)continue;
   const shape=a.pass?'pass':key(a.m);
   if(!targets.has(shape)&&set.length<limit){set.push(a);targets.add(shape)}
 }
 // Attachments have different remainders. Compare additional alternatives
 // if capacity remains, without reusing a forecast for a different wing.
 for(const a of rankable){
   if(set.length>=limit)break;
   if(!a.last&&!a.verdict&&!a.forced&&!set.includes(a))set.push(a);
 }
 const bot=Search.simulator(v,pool,budget);
 const sim=yield* bot.run(set);
 function rerank(){
   for(const a of rankable){
     if(a.pass)evaluatePass(a,s);
     else evaluate(v,s,a,best,inv,pool,budget.phase);
   }
   preferSmall(rankable,s);rankable.sort(compare);
 }
 rerank();
 // Recheck competing lines on the same allocations, reserving space for
 // a pass and same-body kickers. No action inherits another one's forecast.
 const lead=rankable[0],audit=[];
 if(!lead.last&&!lead.verdict&&!lead.receiver&&!lead.sure&&!lead.forced&&!lead.give){
   const capacity=budget.total>32&&!budget.alert?[3,4,5][budget.tier]:[3,4,6][budget.tier];
   function take(a){
     if(a&&audit.length<capacity&&!a.last&&!a.forced&&!a.verdict&&!audit.includes(a))audit.push(a);
   }
   take(lead);
   if(lead.m&&R.plan(lead.m).side){
     const like=rankable.filter(a=>a.m&&key(a.m)===key(lead.m));
     if(lead.m.type==='t2')like.slice(0,3).forEach(take);
     else take(rankable.find(a=>a.m&&a.m.type===lead.m.type&&a.m.high!==lead.m.high));
   }
   if(pass)take(pass);
   for(const a of rankable)take(a);
 }
 if(audit.length>1&&!sim.shortened){
   const checked=yield* bot.run(audit,true);
   sim.reviews=checked.trials;sim.reviewed=audit.length;
   sim.shortened=!!(sim.shortened||checked.shortened);
   rerank();
 }
 if(!sim.shortened){
   const top=rankable[0],second=rankable[1];
   if(top&&second&&top.score<1000&&top.verdict!==-1){
      top.close=top.score-second.score<2.6;
      if(!top.close&&dominates(top,second)){
        // A third equally viable but unreviewed route defeats the label.
        top.advantage=rankable.slice(2).every(a=>a.verdict===-1||top.score-a.score>=9||dominates(top,a));
      }
   }
 }
 const tested=new Set();
 for(const a of rankable){
   if(tested.size>=opts)break;
   const k=a.pass?'pass':key(a.m);
   if(tested.has(k))continue;
   tested.add(k);
   if(!a.pass&&!a.last)a.evidence=yield* evidence(pool,a,s);
 }
 if(settings.inspect)settings.inspect(rankable);
 return packet(sim);
}
function instant(v){
 // Terminal hands must never wait on an estimator or get blocked by a busy worker.
 const m=D.classify(v.hand);
 if(!D.beats(m,v.top))return null;
 const all=enumerate(counts(v.hand),v.top).sort((a,b)=>b.n-a.n||a.high-b.high);
 const winner=all.find(x=>x.n===v.hand.length);
 if(!winner)return null;
 const item={...cardInfo(winner,v.hand),stock:reserve(D.empty()),damage:0,split:'',rank:-1,steps:0,route:[],exact:true,win:true,last:true,verdict:1,quality:"win",keep:[],loose:0};
 return {items:[item,...all.filter(x=>x!==winner).map(x=>({...cardInfo(x,v.hand),quality:'other'}))],count:1,odds:{},initial:reserve(counts(v.hand)),baseSteps:1,
   baseExact:true,checked:0,legal:all.length,side:sides(v),enemyLabel:v.boss?(v.mode==='rob'?'军阀':'地主'):'敌方'};
}
return Object.freeze({view,effort,key,partitioner,recommend,instant,rankCards});
});;
/* Six Seven Club · posterior over joint hidden allocations. No host/RNG access. */
(function(root,make){
 if(typeof module!=='undefined'&&module.exports)module.exports=make(require('./rules.js'),require('./styles.js'),require('./reader-reply.js'));
 else root.CardReader=make(root.DDZ,root.PlayStyle,root.ReplyOdds);
})(this,function(D,Styles,Replies){
'use strict';
const {rank,counts,empty,list}=D, sum=a=>a.reduce((x,y)=>x+y,0);
const choose=[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]];
const ranges=[1,2], descending=a=>a.slice().sort((x,y)=>y-x);
// This is the ONLY boundary with live state. An opponent can be a length-only
// object. Even for a replay, do not copy deck order, seed or hidden kitty.
function visible(g,behavior=true){
 const shown=g.boss>=0,history=g.history.map(h=>({who:h.who,cards:descending(h.cards),trick:h.trick}));
 const hand=descending(g.hands[0]),sizes=[hand.length,g.hands[1].length,g.hands[2].length];
 return {hand,sizes,boss:g.boss,kitty:shown?descending(g.kitty):[],mode:g.mode,level:g.level,
   bidders:g.bids.map(b=>({who:b.who,value:b.value})),history,
   style:behavior&&g.personal?[null,g.seats[1],g.seats[2]]:null,behavior:!!behavior};
}
function table(v){
 const spent=new Set(v.history.flatMap(h=>h.cards)),shown=new Set([...spent,...v.hand]);
 const held=[[],[],[]];
 if(v.boss>=0)held[v.boss]=v.kitty.filter(x=>!spent.has(x));
 const known=held.map(counts),pool=[],outside=empty();
 for(let id=0;id<54;id++)if(!shown.has(id)){
   outside[rank(id)]++;
   if(!v.kitty.includes(id))pool.push(id);
 }
 const free=counts(pool),slots=ranges.map(p=>v.sizes[p]-held[p].length);
 const limits=[null];
 for(const p of ranges){
   const have=slots[p-1],other=slots[2-p];
   limits.push(free.map((n,r)=>[known[p][r]+Math.max(0,n-other),known[p][r]+Math.min(have,n)]));
 }
 return {outside,held,known,free,pool,slots,limits};
}
function longest(c,n){
 let a=0,m=0;
 for(let i=0;i<12;i++){a=c[i]>=n?a+1:0;if(a>m)m=a}
 return m;
}
// Only the existence and lengths of these groups enter Brain.call / Styles.shift.
function bidLikelihood(c,e){
 const {v,b}=e, easy=v.level===0;
 let center,width,cuts,limit;
 if(easy){
   center=c[14]*2.1+c[13]*1.5+c[12]+c[11]*.55+c[10]*.2+c.filter(n=>n===4).length*2.7+Styles.shift(v,c);
   width=4.2;cuts=[0,2.85,4.2,5.8];limit=v.caller<0?2.85:v.bidRound===2?4.7:3.65+v.rob*.35;
 }else{
   center=c[14]*2.25+c[13]*1.45+c[12]*1.05+c[11]*.48+c[10]*.2;
   for(let r=0;r<13;r++)center+=c[r]===4?3.3:c[r]===3?.5:0;
   if(c[13]&&c[14])center+=.85;
   const line=longest(c,1),pairs=longest(c,2),plane=longest(c,3),groups=[];
   if(line>=5)groups.push({type:'line',n:line});
   if(pairs>=3)groups.push({type:'pairs',n:pairs*2});
   if(plane>=2)groups.push({type:'plane',n:plane*3});
   if(line>=6)center+=.55;
   if(plane>=2||pairs>=3)center+=.65;
   center+=Styles.shift(v,c,groups);
   width=v.level===1?1.6:.8;cuts=[0,3.15,4.45,6.2];limit=v.caller<0?3.2:v.bidRound===2?5.45:4.25+v.rob*.45;
 }
 const below=t=>Math.max(0,Math.min(1,.5+(t-center)/width));
 if(v.mode==='rob')return b.value?1-below(limit):below(limit);
 return b.value?(b.value===3?1:below(cuts[b.value+1]))-below(cuts[b.value]):below(cuts[v.highBid+1]);
}
// Each event retains counts of cards played by that seat FROM this point
// on. Adding them to a candidate reconstructs what it held at that instant.
function evidence(v){
 const sizes=v.sizes.slice(),tail=[empty(),empty(),empty()],out=[];
 let last=null;
 const publicLog=v.history.map((a,i)=>{
   if(a.cards.length)last=Object.assign(D.classify(a.cards),{who:a.who,at:i});
   return {...a,play:a.cards.length?last:null,top:last};
 });
 for(let i=publicLog.length-1;i>=0;i--){
   const a=publicLog[i],p=a.who;
   sizes[p]+=a.cards.length;
   for(const id of a.cards)tail[p][rank(id)]++;
   if(!p)continue;
   const prev=publicLog[i-1],top=prev&&a.trick===prev.trick?prev.top:null;
   if(!a.play&&!top)continue;
   const ally=!!top&&v.boss!==p&&v.boss!==top.who;
   const enemy=p===v.boss?Math.min(sizes[0],sizes[3-p]):sizes[v.boss];
   const style=v.style?Styles.get(v.style[p]):null;
   out.push({p,kind:a.play?'move':'pass',index:i,trick:a.trick,top,ally,enemy,
     passed:!!prev&&!prev.play,leaderSize:top?sizes[top.who]:0,move:a.play,used:a.cards,
     size:sizes[p],level:v.level,style:style&&style.key!=='standard'?style:null,tail:tail[p].slice()});
 }
 for(const id of v.kitty)tail[v.boss][rank(id)]--;
 let caller=-1,rob=0,highBid=0;
 v.bidders.forEach((b,i)=>{
   const p=b.who;
   if(p)out.push({p,kind:'bid',index:i,b,tail:tail[p].slice(),
     v:{mode:v.mode,p,level:v.level,highBid,caller,rob,bidRound:v.mode==='rob'&&i>=3?2:1,operator:v.style?v.style[p]:undefined}});
   if(b.value){if(caller<0)caller=p;else if(v.mode==='rob')rob++;highBid=b.value}
 });
 return out;
}
function split(m,c){
 let why=0;
 for(let i=0;i<m.use.length;i+=2){
   const r=m.use[i],n=m.use[i+1];
   if(r>=13&&c[13]&&c[14])return 6;
   if(c[r]===4&&n<4)return 5;
   if(c[r]===3&&n<3)why=Math.max(why,4);
   else if(c[r]===2&&n<2)why=Math.max(why,1);
   if(r>=12||n>2)continue;
   for(let k=1;k<=2;k++)if(c[r]>=k&&c[r]-n<k&&m.type!==(k===1?'line':'pairs')){
     let lo=r,hi=r;
     while(lo>0&&c[lo-1]>=k)lo--;
     while(hi<11&&c[hi+1]>=k)hi++;
     const len=k===1?5:3;
     if(hi-lo+1>=len&&hi-r<len&&r-lo<len)why=Math.max(why,k+1);
   }
 }
 return why;
}
// Disjoint explanations describe what a reply would have cost, never its
// hidden intent. Keep a small likelihood for unusual decisions. Return the
// chance of this pass, not the chance of owning a card.
function passModel(c,e){
 const can=D.enumerate(c,e.top);
 if(!can.length)return {prob:1,why:0};
 const {ally,enemy,size,style,level,top}=e;
 const easy=level===0,urgent=enemy<=2,keep=size>6&&enemy>4;
 let best=Infinity,pick=null,cost=0,plain=false;
 for(const m of can){
   if(m.n===size)return {prob:.012,why:ally?1:D.heavy(m)?2:10};
   if(D.heavy(m))continue;
   plain=true;
   const k=split(m,c);
   const rating=m.high*(easy?1.15:.84)+(m.high>=12?(m.high-11)*2.1:0)+
    (k>=5?16:k===4?2:k===1?1.3:k?.25:0)*(easy?1.85:1.07);
   if(rating<best){best=rating;pick=m;cost=k}
 }
 if(ally){
   const defer=e.passed||easy||top.high>=8||e.leaderSize<=3||!plain||pick.high>=11||pick.n>=4;
   return {prob:defer?1:Math.min(1,.89+(style?style.support*.09:0)),why:1};
 }
 if(!plain){
   const n=can[0].n;
   let prob=size-n<=2||urgent?.04:easy?.97:keep?.97:.72;
   if(style&&!urgent&&size-n>2)prob-=style.fuse*.16;
   return {prob:Math.min(1,Math.max(.025,prob)),why:2};
 }
 const r=pick.high,high=r>=11;
 let prob=0;
 if(cost>=5&&(easy?size>5&&enemy>1:keep))prob=1;
 else if(easy&&size>5&&enemy>1)prob=1-(high?.47:1)*(r>top.high+4?.6:1);
 else if(level===1&&enemy>3&&size>=7)prob=1-(r>=12&&pick.n<=2?.69:1)*(r>=10&&r-top.high>5?.68:1);
 if(cost&&cost<5&&!urgent)prob=Math.max(prob,.08);
 if(style&&!urgent){
   if(cost&&cost<=4)prob-=style.breaks*.065;
   if(high&&prob>0&&prob<1)prob-=style.press*.07;
   if(style.key==='build'&&cost===4&&size>=8)prob=Math.max(prob,.52);
 }
 return {prob:Math.min(1,Math.max(level===2?.035:.02,prob)),why:cost?cost+2:high?9:10};
}
// A played card is hard evidence. Its timing is weak evidence only: a
// player may overtake with a high card while still holding a cheaper one.
function moveLog(c,e){
 const {move:m,top,ally,style}=e;
 if(e.size<=m.n+1||ally||D.heavy(m)||m.n>3||m.type==='rocket')return 0;
 let val=0;
 if(top&&top.type===m.type&&e.enemy>2){
   for(let r=top.high+1;r<m.high;r++)if(c[r]===m.n){val-=e.level===0?.42:.75;break}
 }
 const n=c[m.high];
 if(n>m.n)val-=n===4||m.high>12&&c[13]&&c[14]?1.6:(e.level===0?.54:.30)-(style?style.breaks*.12:0);
 if(!top&&m.n===1&&e.size>6&&longest(c,1)>=5)val-=e.level===0?.03:.14;
 return val;
}

// Count rank vectors only up to the current budget. When we can visit all
// of them, each vector represents a product of binomial suit multiplicities.
function space(t,max){
 const n=t.slots[0],left=t.free,suffix=Array(16).fill(0),ways=[Array(n+1).fill(0)];ways[0][0]=1;
 for(let i=14;i>=0;i--){
   suffix[i]=suffix[i+1]+left[i];
   const row=[],last=ways[ways.length-1];
   for(let k=0;k<=n;k++){
     let s=0;for(let j=0;j<=Math.min(k,left[i]);j++)s+=last[k-j];
     row.push(Math.min(max+1,s));
   }
   ways.push(row);
 }
 const number=ways[15][n],a=t.known[1].slice();
 function* visit(i,need,prior){
   if(i===15){yield [a.slice(),prior];return}
   for(let k=Math.max(0,need-suffix[i+1]);k<=Math.min(need,left[i]);k++){
     a[i]=t.known[1][i]+k;
     yield* visit(i+1,need-k,prior*choose[left[i]][k]);
   }
 }
 return {number,all:()=>visit(0,n,1)};
}
function randomFor(key){
 let h=2166136261;for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
 return ()=>{
   let a=h=(h+0x6d2b79f5)|0;
   a=Math.imul(a^(a>>>15),a|1);
   a^=a+Math.imul(a^(a>>>7),a|61);
   return ((a^(a>>>14))>>>0)/4294967296;
 };
}
function handKey(c){
 let k=0;for(let i=0;i<15;i++)k=5*k+c[i];return k;
}
function session(){return {key:'',perms:[],memo:new Map()}}
function prepare(v,t,cache){
 const original=[...t.pool,...v.history.flatMap(e=>e.who?e.cards.filter(id=>!v.kitty.includes(id)):[])].sort((a,b)=>a-b);
 const key=JSON.stringify([original,v.boss,v.kitty,v.mode,v.level,v.style,v.behavior,v.bidders]);
 if(key!==cache.key){
   cache.key=key;cache.memo.clear();cache.perms.length=0;
   // Keep the same draws across styles and behavioral settings. A decision
   // can change likelihoods but can never change the random prior itself.
   cache.random=randomFor(JSON.stringify(original));
 }
 // Project a persistent set of random orders onto today's unplayed deck.
 // A newly exposed card only forces a replacement in incompatible deals.
 const available=new Uint8Array(54);for(const id of t.pool)available[id]=1;
 function draw(k){
   if(!cache.perms[k]){
     const deck=Uint8Array.from(original);
     for(let i=deck.length-1;i>0;i--){
       const j=Math.floor(cache.random()*(i+1)),tmp=deck[i];deck[i]=deck[j];deck[j]=tmp;
     }
     cache.perms.push(deck);
   }
   let need=t.slots[0];const c=t.known[1].slice();
   for(const id of cache.perms[k]){
     if(!need)break;
     if(available[id]){c[rank(id)]++;need--}
   }
   return [c,1];
 }
 return draw;
}
function logsFor(e,cache,n){
 // A cached judgement belongs to an exact public situation and a hypothesized
 // rank vector THEN. Reuse it only when both match. Do not compound old weights.
 const id=JSON.stringify([e.kind,e.p,e.index,e.size,e.enemy,e.top,e.ally,e.passed,e.leaderSize,e.move,e.b]);
 let memo=cache.memo.get(id);
 if(!memo){
   if(cache.memo.size>=32)cache.memo.delete(cache.memo.keys().next().value);
   memo=new Map();cache.memo.set(id,memo);
 }
 const cap=Math.max(200,Math.floor(40000/n));
 const tmp=empty();
 return (hand)=>{
   for(let r=0;r<15;r++)tmp[r]=hand[r]+e.tail[r];
   const k=handKey(tmp),cached=memo.get(k);
   if(cached!==undefined)return cached;
   let result;
   if(e.kind==='bid'){
     const p=bidLikelihood(tmp,e);
     // Uncertain actions (including a possible old practice setting) never
     // remove a legal hand. Bidding is evaluated BEFORE picking up the kitty.
     result={log:Math.log(.012+.988*p)};
   }else if(e.kind==='move')result={log:moveLog(tmp,e)};
   else{
     const m=passModel(tmp,e);
     result={log:Math.log(m.prob),why:m.why};
   }
   if(memo.size<cap)memo.set(k,result);
   return result;
 };
}
function emptyStats(){
 return {dist:list(15,()=>[0,0,0,0,0]),all:8191,any:0,combos:{big:0,small:0,rocket:0,bomb:0,heavy:0,two:0,twos:0,threeTwos:0,aces:0,line:0,pairs:0,plane:0,finish:0}};
}
const names=Object.keys(emptyStats().combos);
function whole(c){
 const a=[];
 for(let r=0;r<15;r++)for(let j=0;j<c[r];j++)a.push(r>12?r+39:r*4+j);
 return !!D.classify(a);
}
function collect(row,c,w,n){
 const o=row.combos;
 let line=0,pairs=0,trips=0,bomb=false,straight=false,sequence=false,plane=false;
 for(let r=0;r<15;r++){
   const a=c[r];row.dist[r][a]+=w;if(a===4)bomb=true;
   if(r>=12)continue;
   line=a?line+1:0;pairs=a>=2?pairs+1:0;trips=a>=3?trips+1:0;
   if(line>=5)straight=true;if(pairs>=3)sequence=true;if(trips>=2)plane=true;
 }
 const rocket=c[13]&&c[14];
 const flags=(c[14]?1:0)|(c[13]?2:0)|(rocket?4:0)|(bomb?8:0)|(bomb||rocket?16:0)|
    (c[12]?32:0)|(c[12]>=2?64:0)|(c[12]>=3?128:0)|(c[11]>=2?256:0)|
    (straight?512:0)|(sequence?1024:0)|(plane?2048:0)|(n&&n<=5&&whole(c)?4096:0);
 row.all&=flags;row.any|=flags;
 for(let i=0;i<names.length;i++)if(flags&(1<<i))o[names[i]]+=w;
}
// No behavior weighting: use exact hypergeometric marginals, even when a
// complete joint enumeration would require millions of rank vectors.
function plainMarginals(t,p,row){
 const N=t.pool.length,H=t.slots[p-1],fixed=t.known[p];
 const falling=(x,k)=>{let y=1;for(let i=0;i<k;i++)y*=x-i;return y};
 for(let r=0;r<15;r++){
   const n=t.free[r],d=row.dist[r];d.fill(0);
   for(let j=0;j<=n;j++)d[j+fixed[r]]=choose[n][j]*falling(H,j)*falling(N-H,n-j)/falling(N,n);
 }
 const o=row.combos,dist=row.dist;
 o.big=dist[14][1];o.small=dist[13][1];
 o.rocket=!o.big||!o.small?0:fixed[13]||fixed[14]?o.big*o.small:falling(H,2)/falling(N,2);
 o.two=1-dist[12][0];o.twos=sum(dist[12].slice(2));o.threeTwos=sum(dist[12].slice(3));o.aces=sum(dist[11].slice(2));
 // Count ordinary ranks with at most three of each, then append the two
 // jokers. This keeps P(any bomb) a true union rather than summing marginals.
 let ways=Array(H+1).fill(0);ways[0]=1;
 for(let r=0;r<13;r++){
   const n=t.free[r],next=Array(H+1).fill(0);
   for(let j=0;j<=n&&j+fixed[r]<4;j++)for(let h=j;h<=H;h++)next[h]+=choose[n][j]*ways[h-j];
   ways=next;
 }
 let denom=1,clear=0,safe=0;
 for(let i=1;i<=H;i++)denom=denom*(N-i+1)/i;
 for(let a=0;a<=t.free[13];a++)for(let b=0;b<=t.free[14];b++){
   const m=ways[H-a-b]||0;clear+=m;
   if(!((fixed[13]+a)&&(fixed[14]+b)))safe+=m;
 }
 o.bomb=1-clear/denom;o.heavy=1-safe/denom;
}
// Hard bounds from public identities, sizes and impossible groups. A rare
// event missed by random draws does not turn into a mathematical exclusion.
function certainty(t,p,n){
 const a=t.limits[p],slots=t.slots[p-1],known=t.known[p];
 const at=(r,m)=>a[r][0]>=m?1:a[r][1]<m?0:-1;
 const group=(i,j,k)=>{
   let need=0;
   for(let r=i;r<=j;r++){
     if(a[r][1]<k)return 0;
     need+=Math.max(0,k-known[r]);
   }
   if(need>slots)return 0;
   return need===0?1:-1;
 };
 const run=(len,k)=>{
   let maybe=0;
   for(let i=0;i<=12-len;i++){const x=group(i,i+len-1,k);if(x===1)return 1;if(x===-1)maybe=-1}
   return maybe;
 };
 const bomb=run(1,4)===0?at(12,4):at(12,4)===1?1:run(1,4);
 const rocket=group(13,14,1);
 return {big:at(14,1),small:at(13,1),rocket,bomb,heavy:bomb===1||rocket===1?1:bomb===0&&rocket===0?0:-1,
   two:at(12,1),twos:at(12,2),threeTwos:at(12,3),aces:at(11,2),line:run(5,1),pairs:run(3,2),plane:run(2,3),finish:n===1?1:-1};
}

function* compute(v,budget,cache=session(),hold=null){
 if(v.boss<0)throw Error('unrevealed');
 const t=table(v);
 if(t.slots.some(n=>n<0)||sum(t.slots)!==t.pool.length)throw Error('counts');
 budget=Math.max(1,Math.min(5000,budget|0));
 const draw=prepare(v,t,cache),s=space(t,budget),exact=s.number<=budget;
 const all=exact?s.all():null,count=exact?s.number:budget;
 const evs=v.behavior?evidence(v):[],passes=[];
 const checks=evs.map(e=>{
   const evalAt=logsFor(e,cache,evs.length);
   if(e.kind==='pass'){
     const ref=passes.length;
     passes.push({index:e.index,who:e.p,trick:e.trick,top:e.top,ally:e.ally,why:Array(11).fill(0),
       prior:[0,0,0,0],without:0,after:[0,0,0,0],seen:0});
     return {p:e.p,evalAt,ref};
   }
   return {p:e.p,evalAt,ref:-1};
 });
 const nPass=passes.length;
 const rows=[],right=empty(),why=new Uint8Array(nPass*count),factors=new Float64Array(nPass*count);
 let peak=-Infinity;
 for(let i=0;i<count;i++){
   const [left,mult]=exact?all.next().value:draw(i);
   for(let r=0;r<15;r++)right[r]=t.outside[r]-left[r];
   let log=0;
   for(const op of checks){
     const result=op.evalAt(op.p===1?left:right);
     log+=result.log;
     if(op.ref>=0){
       const slot=nPass*i+op.ref;why[slot]=result.why;factors[slot]=result.log;
     }
   }
   rows.push({left,mult,log});if(log>peak)peak=log;
   if((i&15)===15)yield;
 }
 // Temper the whole likelihood only for severe sample collapse. The prior
 // always retains the correct multiplicity. No duplicated evidence or
 // repeated multiplication upon re-opening the panel.
 let total=0,ess=0,power=1;
 for(let attempt=0;attempt<5;attempt++){
   let squares=0;total=0;
   for(const a of rows){a.w=a.mult*Math.exp((a.log-peak)*power);total+=a.w;squares+=a.w*a.w}
   ess=total*total/squares;
   if(exact||ess>=Math.min(80,count*.07)||attempt===4)break;
   power*=.72;
 }
 const seats=[null,emptyStats(),emptyStats()];
 for(let i=0;i<count;i++){
   const {left,w}=rows[i],q=w/total;
   for(let r=0;r<15;r++)right[r]=t.outside[r]-left[r];
   collect(seats[1],left,q,v.sizes[1]);collect(seats[2],right,q,v.sizes[2]);
   for(let j=0;j<nPass;j++){
     const e=passes[j],where=nPass*i+j,k=why[where];
     e.why[k]+=q;e.seen|=1<<k;
     // Remove just this pass from the posterior, keeping later public cards
     // constant. This is not a claim to know the exact reasoning of a player.
     const c=e.who===1?left:right,prior=q*Math.exp(-power*factors[where]);
     e.without+=prior;
     if(c[13]&&c[14]){e.prior[0]+=prior;e.after[0]+=q}
     if(c[14]){e.prior[1]+=prior;e.after[1]+=q}
     if(c[13]){e.prior[2]+=prior;e.after[2]+=q}
     if(c.includes(4)){e.prior[3]+=prior;e.after[3]+=q}
   }
   if((i&63)===63)yield;
 }
 for(const e of passes){
   e.prior=e.prior.map(x=>x/e.without);
   delete e.without;
 }
 for(const p of ranges){
   const a=seats[p];
   a.certain=certainty(t,p,v.sizes[p]);
   if(exact)names.forEach((k,i)=>{
     if(k==='finish'&&v.sizes[p]>5)return;
     a.certain[k]=a.all&(1<<i)?1:a.any&(1<<i)?-1:0;
   });
   delete a.all;delete a.any;
   if(!v.behavior)plainMarginals(t,p,a);
   for(const k of names)if(a.certain[k]>=0)a.combos[k]=a.certain[k];
 }
 // Retain only the current set of weighted allocations inside the worker.
 // Nothing in it crosses the bridge, enters storage or affects the game RNG.
 if(hold)Object.assign(hold,{rows,t,sizes:v.sizes,total,exact,boss:v.boss,level:v.level,style:v.style,
   // Public-only inputs to the simulated actors. They never change the posterior.
   plays:[0,1,2].map(p=>v.history.filter(h=>h.who===p&&h.cards.length).length),
   recent:v.style?v.history.slice(-13).map(h=>({...h,...(h.cards.length?D.classify(h.cards):null)})):[],
   mult:Math.min(16,(v.mode==="rob"?2**Math.max(0,v.bidders.filter(b=>b.value).length-1):Math.max(1,...v.bidders.map(b=>b.value)))*
    2**v.history.filter(h=>(h.cards.length===4||h.cards.length===2)&&D.heavy(D.classify(h.cards)||{})).length),
   evidence:nPass?{events:passes,power,factors,ess}:null});
 return {count,exact,ess:Math.floor(ess+.000001),power,seats,passes};
}
function solve(v,budget,cache){
 const work=compute(v,budget,cache);
 let step;do{step=work.next()}while(!step.done);
 return step.value;
}
// Cooperatively cancellable batches also work on WebViews without Workers.
function pump(work,current,done,fail,ms,delay=0){
 function slice(){
   if(!current())return;
   try{
     const start=performance.now();
     do{
       const next=work.next();
       if(next.done){done(next.value);return}
     }while(performance.now()-start<ms);
     setTimeout(slice,delay);
   }catch(err){fail(err)}
 }
 setTimeout(slice,0);
}
function serve(scope){
 const cache=session();
 let id=0,seq=0,coachSeq=0,hold=null;
 scope.onmessage=({data})=>{
   if(data.kind==='coach'){
     if(data.id!==id)return;
     coachSeq=data.seq;
     if(!data.context)return;
     const token={id,seq:coachSeq,kind:'coach'},start=performance.now();
     if(!hold?.rows){scope.postMessage({...token,error:true});return}
     pump(DealCoach.recommend(data.context,hold,data.limit,data.cached,{timed:true,progress:result=>{
       scope.postMessage({...token,preview:true,result});
     }}),()=>id===data.id&&coachSeq===data.seq,
       result=>scope.postMessage({...token,result,ms:performance.now()-start}),
       ()=>scope.postMessage({...token,error:true}),8);
     return;
   }
   if(data.kind==='pick'){
     if(data.id!==id)return;
     seq=data.seq;
     if(!data.target)return;
     const token={id,seq,kind:'pick'},start=performance.now();
     if(!hold?.rows){scope.postMessage({...token,error:true});return}
     pump(Replies.analyze(hold,data.target),()=>id===data.id&&seq===data.seq,
       result=>scope.postMessage({...token,result,ms:performance.now()-start}),
       ()=>scope.postMessage({...token,error:true}),12);
     return;
   }
   id=data.id;
   hold=data.keep?{}:null;
   if(!data.view)return;
   const start=performance.now();
   pump(compute(data.view,data.budget,cache,hold),()=>id===data.id,
       result=>scope.postMessage({id,result,ms:performance.now()-start}),
       ()=>scope.postMessage({id,error:true}),30);
 };
}
return Object.freeze({visible,table,session,compute,solve,pump,serve,bidLikelihood,analyze:Replies?.analyze});
});;
self.CardReader.serve(self);
