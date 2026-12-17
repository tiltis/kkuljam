/* One plan of the island. The painter, the walkers, the gates between areas and
   the map all read the same land, water, roads and things from here. */
(() => {
  'use strict';
  const W=192,D=256;
  const rows=[['forest','hill','homes'],['cafe','square','garden'],['lake','meadow','shore']];
  const origin={};rows.forEach((row,j)=>row.forEach((id,i)=>{origin[id]={x:i*W,y:j*D};}));
  const order=rows.flat();

  /* Land and water, in island pixels. */
  const coast=[[0,750],[60,746],[100,752],[192,744],[260,738],[330,742],[384,734],[424,718],[464,690],[504,662],[544,624],[576,600]];
  const lake=[[72,632,58,46],[112,608,32,26],[40,662,34,28]];
  const stream={w:9,pts:[[64,676],[70,708],[64,734],[70,768]]};
  // Roads follow what they join. Width tells a main street from a lane or a forest trail.
  const roads=[
    {w:14,kind:'stone',pts:[[41,361],[49,369],[75,373],[112,374],[150,384],[192,394],[226,390],[250,386]]},
    {w:14,kind:'stone',pts:[[334,380],[384,374],[420,372],[450,370]]},
    {w:11,kind:'dirt',pts:[[322,358],[338,330],[340,296],[334,256],[330,232],[326,212]]},
    // A fork at the well: one branch winds up to a pair of houses, the other
    // turns down between the neighbours' two gardens. Keep the hill crossing.
    {w:10,kind:'dirt',pts:[[326,212],[354,204],[384,198],[407,200],[432,205],[452,203],[468,196],[478,177],[479,151],[465,130],[454,114],[456,97],[466,89]]},
    {w:7,kind:'lane',pts:[[420,83],[445,87],[466,89],[485,84],[504,89],[527,98],[546,96]]},
    {w:6,kind:'lane',pts:[[479,151],[497,157],[519,149],[533,134]]},
    {w:5,kind:'lane',pts:[[472,191],[494,198],[502,217],[514,226],[540,226]]},
    {w:9,kind:'dirt',pts:[[468,196],[470,226],[468,256],[470,290],[462,330],[452,366]]},
    {w:8,kind:'trail',pts:[[326,212],[298,200],[262,196],[236,180],[232,158],[252,132],[296,124],[326,128],[338,108],[326,90],[296,84],[286,82]]},
    {w:7,kind:'leaf',pts:[[141,381],[155,358],[157,347],[123,324],[118,299],[130,256],[118,230],[92,208],[72,180],[80,150],[112,126],[140,118],[166,108],[192,104],[212,118],[226,140],[232,158]]},
    {w:6,kind:'leaf',pts:[[140,118],[150,90],[146,64]]},
    {w:6,kind:'leaf',pts:[[72,180],[52,194],[42,204]]},
    {w:9,kind:'dirt',pts:[[150,384],[156,420],[148,460],[130,492],[118,512],[116,542],[132,572],[152,596],[159,631],[162,667],[161,700],[153,712],[118,717],[96,716]]},
    {w:9,kind:'plank',pts:[[100,717],[50,717]]},
    {w:8,kind:'lane',pts:[[54,716],[40,712],[24,700]]},
    {w:8,kind:'dirt',pts:[[152,596],[192,612],[226,606],[262,596],[286,590]]},
    {w:8,kind:'plank',pts:[[86,570],[86,612]]},
    {w:10,kind:'dirt',pts:[[288,422],[282,462],[288,512],[298,548],[286,590],[296,636],[299,658],[298,677],[301,697],[313,711],[330,713],[352,707],[384,708],[400,710]]},
    {w:8,kind:'trail',pts:[[296,636],[336,640],[384,652],[420,640],[452,616],[476,584],[486,548],[484,512],[484,488],[474,450],[458,410],[452,374]]},
    {w:9,kind:'plank',pts:[[466,676],[496,704],[510,718]]},
    {w:6,kind:'lane',pts:[[450,370],[424,346],[418,324]]},
    {w:6,kind:'lane',pts:[[450,372],[486,368]]},
    {w:6,kind:'sand',pts:[[400,710],[416,703],[438,692],[456,681],[466,676],[474,654],[490,641]]},
    {w:4,kind:'lane',pts:[[346,386],[356,400],[361,426]]},
    {w:5,kind:'lane',pts:[[150,384],[136,400],[115,423],[93,429],[68,434],[56,452],[51,475],[37,494]]},
    // The square's post walk runs up to the letter box and curves towards the oak.
    {w:8,kind:'lane',pts:[[266,362],[253,341],[251,325],[235,314]]},
    {w:4,kind:'lane',pts:[[240,317],[251,317],[262,318]]},
    {w:8,kind:'lane',pts:[[110,375],[97,363],[91,344],[90,325]]},
    // Short lanes that lead a main road into a resting place.
    {w:4,kind:'lane',pts:[[284,468],[268,465],[254,463]]},
    {w:4,kind:'lane',pts:[[289,490],[310,494],[330,486],[336,480]]},
    {w:4,kind:'lane',pts:[[118,548],[106,552],[92,556]]},
    {w:4,kind:'lane',pts:[[299,682],[287,694],[283,701]]},
    {w:4,kind:'lane',pts:[[236,602],[238,590],[240,582]]},
    {w:4,kind:'lane',pts:[[456,412],[444,414],[436,414]]},
    {w:4,kind:'lane',pts:[[476,452],[498,462],[518,468]]}
  ];
  const paved=[[292,384,58,38],[262,400,26,18],[322,394,26,18],[300,360,30,18],[450,372,16,12]];
  const terrace=[8,317,150,364],beds=[486,314,552,382];
  const rises=[[280,150,84,62],[276,112,66,46],[272,70,46,30]];
  const duff=[[18,34,40,48],[86,26,62,34],[176,30,30,44],[12,112,30,60],[46,112,26,34],[120,84,24,28],[180,82,22,30],[166,176,42,60],[136,196,26,34],[8,206,26,36],[66,240,26,20]];
  const glade=[84,142,30,22];
  const tall=[[238,560,30,16],[352,596,28,14],[232,668,26,14],[330,560,22,12]];
  // Small floors under the things that belong together: [x, y, rx, ry, floor]. A floor is
  // drawn after the roads, so a lane that reaches it simply runs into it.
  const pads=[
    [242,470,38,22,'flag'],[328,464,32,16,'soil'],[36,468,34,16,'moss'],[274,74,38,18,'flag'],[212,188,13,7,'cloth'],
    [50,560,46,17,'flag'],[265,708,36,11,'cloth'],[418,424,42,24,'soil'],[524,470,34,13,'flag'],[502,226,36,19,'flag'],
    [440,563,26,13,'cloth'],[361,96,24,13,'flag'],[235,308,26,12,'flag']
  ];
  // A ring of darker stones inside the paved floor of the square, around the basin.
  const inlays=[[292,384,34,22]];
  // Each part of the island has its own grass: a shift of the three greens, and the little
  // marks that lie in it. Weights fall off smoothly with distance so no tile edge shows.
  const zones=[
    {id:'forest',x:96,y:128,d:[-13,-10,-2],mark:'litter'},{id:'hill',x:288,y:128,d:[9,3,-16],mark:'chips'},
    {id:'homes',x:480,y:128,d:[4,-1,-7],mark:'clover'},{id:'cafe',x:96,y:384,d:[-5,0,4],mark:'clover'},
    {id:'square',x:288,y:384,d:[5,6,3],mark:'none'},{id:'garden',x:480,y:384,d:[-8,10,-3],mark:'bloom'},
    {id:'lake',x:96,y:640,d:[-11,1,9],mark:'moss'},{id:'meadow',x:288,y:640,d:[14,11,-17],mark:'dandelion'},
    {id:'shore',x:480,y:640,d:[13,8,-1],mark:'dune'}
  ];

  /* Things on the land: [sprite, x, y, width, height, {id, label, action, dest, who, v}].
     A 'spot' has no picture; it names a place to do something. 'v' picks a look or a
     facing: benches and chairs turn toward what they watch, trees and houses differ.
     Things that belong together sit together on one patch of ground (see pads). */
  // Addresses use the local coordinates of a district, including the points
  // from a doorstep to its path. Keep house:<id> stable for visits and gifts.
  const addresses={
    podo:['homes',14,10,46,45,[[43,69],[36,83]]],
    dot:['homes',133,36,40,39,[[158,86],[162,96]]],
    miyu:['homes',13,135,42,41,[[40,189],[48,205]]],
    jadu:['homes',143,165,42,41,[[168,217],[156,226]]],
    mugi:['garden',111,5,46,45,[[140,57],[118,57],[97,52],[86,47]]],
    bami:['square',5,63,44,43,[[32,116],[25,123],[21,133]]],
    nabi:['cafe',131,1,48,47,[[161,57],[146,68],[132,71],[123,68],[115,67]]],
    dori:['shore',114,27,44,43,[[141,80],[120,84],[92,76]]],
    tori:['forest',62,55,42,41,[[88,105],[101,113],[112,126]]],
    nunu:['hill',64,142,46,44,[[93,194],[84,196]]],
    bibi:['lake',111,153,42,41,[[137,201],[122,205],[100,205]]],
    sori:['meadow',118,142,44,43,[[145,191],[138,197],[130,201]]]
  };
  function district(id){return Object.hasOwn(addresses,id)?addresses[id][0]:null;}
  const things={
    square:[
      ['fir',0,7,27,37,{v:'b'}],['bush',5,36,19,13],
      ['postArbor',20,9,46,44,{id:'mailbox',label:'우체통',action:'mail'}],
      ['planter',14,44,12,12],['bush',57,35,20,13],
      ['oak',66,40,70,58,{id:'village-oak'}],
      ['bench',54,88,37,22,{id:'reading-bench',label:'느티나무 아래 벤치',action:'read'}],
      // The middle of the square: a basin to circle, with seats turned toward it.
      ['fountain',85,108,30,26,{id:'fountain',label:'광장 분수',action:'loaf'}],
      ['bench',63,108,24,22,{id:'bench',label:'분수 곁 벤치',action:'sit',v:'right'}],
      ['bench',115,104,24,22,{id:'plaza-bench-e',label:'분수 건너 벤치',action:'sit',v:'left'}],
      ['lamp',50,93,9,30],['lamp',154,86,9,30],['lamp',64,146,9,30],
      ['fir',164,10,29,44,{v:'c'}],['bush',160,48,19,12],
      ['cart',144,134,43,41,{id:'cart',label:'수레의 찻잔',action:'tea'}],
      ['marketCrate',142,165,12,11,{id:'facility-market'}],
      // South-west: one big oak, a bench in its shade and a lamp, on a small flagstone floor.
      ['oak',2,166,52,55,{id:'shade-oak',v:'flip'}],
      ['bench',50,202,37,22,{id:'lawn-bench',label:'잔디 벤치',action:'sit'}],
      ['lamp',100,196,9,30],['bush',6,234,22,14],['stone',64,236,16,9],
      // South-east: a fenced flower yard with a bench turned toward it.
      ['fenceRow',108,184,56,10,{id:'yard-fence'}],
      ['flowerBorder',112,194,47,26,{id:'square-border'}],
      ['planter',100,212,12,12],['planter',160,214,12,12],
      ['bench',163,196,24,22,{id:'yard-bench',label:'꽃 마당 벤치',action:'sit',v:'left'}],
      ['fir',150,226,28,30,{v:'young'}]],
    cafe:[
      ['oak',-16,10,54,46,{v:'flip'}],['teashop',14,9,93,66,{id:'teashop'}],
      ['stoop',82,64,17,9,{id:'cafe-step'}],['spot',90,55,0,0,{id:'cafe-door',label:'찻잔 카페 문',action:'travel',dest:'cafe-room'}],
      ['spot',38,58,0,0,{id:'teapot',label:'창가의 찻주전자',action:'tea'}],
      ['table',22,78,31,20,{id:'terrace',label:'나무 그늘 찻상',action:'tea'}],
      ['terraceChair',5,82,15,17,{id:'terrace-seat-w',label:'찻상 왼쪽 자리',action:'sit',v:'right'}],
      ['terraceChair',53,81,15,17,{id:'terrace-seat',label:'찻상 오른쪽 자리',action:'sit',v:'left'}],
      ['table',113,77,27,18,{id:'table',label:'바깥 탁자',action:'sit'}],
      ['terraceChair',96,81,15,17,{id:'terrace-seat-e',label:'탁자 왼쪽 자리',action:'sit',v:'right'}],
      ['terraceChair',141,80,15,17,{id:'terrace-seat-n',label:'탁자 오른쪽 자리',action:'sit',v:'left'}],
      ['counter',53,56,19,13,{id:'facility-kitchen'}],['thread',114,44,18,22,{id:'facility-tailor'}],
      ['herbPots',103,61,12,9],['signBoard',72,69,12,16,{id:'menu-board'}],['bush',0,107,18,12],
      ['lamp',130,88,9,30],['lamp',20,102,9,30],
      ['fir',164,58,26,40,{v:'a'}],
      ['oak',6,148,49,48,{id:'pear-tree'}],['herbBorder',62,140,50,28,{id:'cafe-herbs'}],
      ['bench',18,200,37,22,{id:'orchard-bench',label:'배나무 아래 벤치',action:'read'}],
      // A small vegetable patch with its scarecrow, south of the pear tree.
      ['vegBed',44,230,42,16,{id:'veg-patch'}],['scarecrow',90,222,14,26,{id:'scarecrow'}],
      ['oak',68,176,46,44,{v:'flip'}],['fir',164,188,28,44,{v:'b'}],['bush',168,238,20,13],['stone',98,238,16,9]],
    garden:[
      ['fir',-8,14,28,39,{v:'b'}],['glasshouse',6,17,55,46,{id:'greenhouse',label:'온실',action:'garden'}],
      ['seedCart',6,57,16,14,{id:'facility-florist'}],
      ['shed',161,26,29,23,{id:'tool-shed',label:'창고 처마 밑',action:'loaf'}],['fir',170,62,24,36,{v:'young'}],
      ['pump',88,84,12,14,{id:'pump'}],
      ['spot',133,86,0,0,{id:'flowers',label:'꽃밭',action:'garden'}],
      // Below the beds: two work yards, one for the west bed and one for the rose frame.
      ['flowerBorder',8,150,58,34,{id:'border-west',label:'초승달 꽃자리',action:'garden'}],
      ['fenceRow',8,138,58,10,{id:'bed-fence'}],['potStack',56,192,14,14],['barrow',26,190,24,16],
      ['herbBorder',122,140,56,36,{id:'border-east',label:'향기풀 화단',action:'garden'}],
      ['trellis',146,184,37,34,{id:'rose-frame',label:'덩굴 시렁',action:'loaf'}],
      ['bench',119,198,24,22,{id:'bower-bench',label:'꽃그늘 벤치',action:'sit',v:'right'}],
      ['planter',144,222,12,12],['planter',172,222,12,12],
      ['oak',-4,199,47,47,{id:'quince',v:'flip'}],['stone',166,238,18,10],['bush',60,234,20,13]],
    homes:[
      // A sheltered reading corner and a clothesline between the two forks.
      ['oak',73,3,49,47,{v:'flip'}],['fir',161,2,25,37,{v:'young'}],
      ['bush',0,55,15,11],['bench',65,53,37,22,{id:'porch-books',label:'책 그늘 벤치',action:'read'}],
      ['fenceRow',12,102,34,10],['herbBorder',10,110,45,20,{id:'violets'}],
      ['fir',101,98,26,39,{v:'b'}],['laundry',136,107,40,26,{id:'laundry-line',label:'빨랫줄'}],
      ['oak',56,138,31,35,{v:'flip'}],['bush',121,177,18,12],['planter',176,220,12,12],
      ['pump',112,208,12,14,{id:'well'}],['bench',90,226,35,22,{id:'lane-bench',label:'골목 벤치',action:'sit'}],
      ['bench',132,219,21,22,{id:'well-bench',label:'우물가 벤치',action:'sit',v:'left'}],
      ['fir',0,206,30,46,{v:'b'}],['stone',49,223,14,9],['planter',4,166,11,12],['lamp',80,214,9,30]],
    forest:[
      ['fir',-6,4,40,56,{v:'a'}],['fir',26,0,32,48,{v:'young'}],['oak',52,6,50,44],['fir',96,2,34,50,{v:'b'}],['fir',160,0,36,54,{v:'c'}],
      ['spot',146,68,0,0,{id:'canopy',label:'솔잎 그늘',action:'rain'}],
      ['fir',-8,70,38,56,{v:'c'}],['fir',25,80,34,52,{v:'a'}],['fir',112,60,30,46,{v:'young'}],['fir',168,56,28,44,{v:'b'}],
      ['fir',8,126,34,50,{v:'b'}],['bush',30,150,27,18,{id:'fern-wood'}],
      ['workbench',96,131,24,16,{id:'facility-bench'}],['stump',52,132,20,14,{id:'stump',label:'나이테 그루터기',action:'sit'}],
      ['log',88,160,22,10],
      ['oak',140,132,52,48,{v:'flip'}],['fir',120,168,34,52,{v:'a'}],['fir',158,186,36,56,{v:'c'}],['fir',148,210,30,44,{v:'young'}],
      ['fir',-10,176,32,48,{v:'b'}],['rockGroup',20,200,29,16,{id:'fern-seat',label:'이끼 낀 돌자리',action:'sit'}],
      ['fir',52,222,30,34,{v:'a'}],['stone',6,240,16,9]],
    hill:[
      ['fir',-6,10,34,46,{v:'b'}],['fir',150,6,31,44,{v:'c'}],['fir',170,24,24,35,{v:'young'}],
      // The star-watchers' deck on the top ledge: scope, a rock to lean on, a bench, a hut.
      ['rockGroup',30,62,34,17,{id:'lookout',label:'바람 드는 바위',action:'stars'}],
      ['scope',66,50,14,18,{id:'scope',label:'망원경',action:'stars'}],
      ['bench',86,58,37,19,{id:'bench',label:'언덕 벤치',action:'sit'}],
      ['shed',120,36,28,22,{id:'star-hut',label:'별지기 오두막',action:'stars'}],
      ['cairn',34,110,12,12],['cairn',150,128,12,12],
      ['rockGroup',4,160,30,16,{id:'cloud-rock',label:'구름 보는 바위',action:'loaf'}],
      ['fir',162,112,28,42,{v:'a'}],['bush',6,150,20,13],['stone',116,160,16,9],
      // A viewpoint on the east edge: a bench turned toward the roofs of the lane and a small cairn.
      ['bench',150,80,24,22,{id:'view-bench',label:'언덕 끝 벤치',action:'sit',v:'right'}],['cairn',177,76,12,12],
      ['fir',8,198,38,54,{v:'b'}],['fir',40,214,26,38,{v:'young'}],['oak',76,214,44,42,{id:'ridge-oak'}],['bush',170,232,18,12]],
    lake:[
      ['fir',-4,14,24,34,{v:'a'}],
      // The reading nook north of the water: hut, shelf, bench and a flagstone floor.
      ['shed',36,14,30,24,{id:'library-hut',label:'버드나무 책방',action:'read'}],['bookRack',70,28,16,15,{id:'facility-library'}],
      ['bench',28,50,37,21,{id:'willow-seat',label:'버드나무 독서 자리',action:'read'}],
      ['oak',136,0,58,54,{id:'willow-tree'}],
      ['spot',164,62,0,0,{id:'willow',label:'버드나무 아래',action:'loaf'}],
      ['spot',86,96,0,0,{id:'dock',label:'버드나무 잔교',action:'fish'}],
      ['boat',94,92,22,10],
      ['reeds',124,112,31,30,{id:'lake-rush'}],['reeds',2,96,19,25,{id:'lake-reed'}],
      // An orchard row down the east edge of the lake, a little uneven the way planted trees are.
      ['fruitTree',171,104,22,30,{id:'orchard-a'}],['fruitTree',166,132,22,30,{id:'orchard-b'}],['fruitTree',172,157,22,30,{id:'orchard-c'}],
      ['bridgeRail',49,199,50,7],['bridgePosts',49,208,50,6],
      ['bench',1,160,24,22,{id:'bridge-bench',label:'다리 건너 쉼터',action:'sit',v:'right'}],
      ['rockGroup',4,196,30,18,{id:'lake-stone'}],
      ['bush',164,176,22,14],['fir',164,196,26,38,{v:'c'}]],
    meadow:[
      ['oak',4,0,46,50,{v:'flip'}],['fir',150,0,34,46,{v:'twin'}],
      ['trellis',30,36,36,33,{id:'meadow-arch',label:'나팔꽃 아치',action:'loaf'}],
      ['herbBorder',126,48,49,27,{id:'meadow-herbs',label:'민들레 꽃자리',action:'loaf'}],['hive',176,52,14,16],
      ['bush',6,70,22,13],
      // A flower cart where the lanes cross, a picnic under the big oak, a bench on the dunes.
      ['cart',120,80,43,41,{id:'flower-stall',label:'들꽃 수레',action:'loaf',v:'rose'}],
      ['oak',16,128,52,55,{id:'meadow-oak'}],
      ['table',54,176,38,26,{id:'meadow-table',label:'풀밭 찻상',action:'tea'}],
      ['stool',44,194,10,10],['stool',94,192,10,10],
      ['rockGroup',165,142,24,13,{id:'meadow-rock'}],
      ['bench',138,202,37,19,{id:'meadow-bench',label:'바다 보는 벤치',action:'sit'}],
      ['rockGroup',98,212,26,13]],
    shore:[
      ['fir',2,6,26,38,{v:'b'}],['oak',157,1,36,36],['fir',170,22,24,36,{v:'young'}],
      ['bench',123,98,24,22,{id:'shore-bench',label:'모래길 벤치',action:'sit',v:'right'}],
      // A picnic lawn between the lane and the dunes: a blanket with a basket on it.
      ['basket',50,45,12,10,{id:'picnic-basket',label:'소풍 바구니',action:'loaf'}],
      ['bench',93,128,24,22,{id:'sea-bench',label:'바다 보는 벤치',action:'sit',v:'right'}],
      ['rockGroup',2,170,28,14,{id:'beach-stones',label:'햇볕 든 조약돌',action:'sit'}],
      ['reeds',148,84,31,30,{id:'rushes',label:'부들 숲',action:'loaf'}],
      ['reeds',22,152,25,26,{id:'shore-rush'}],
      ['brookSign',56,134,22,28,{id:'brook-sign',label:'물가 찻집 가는 길',action:'travel',dest:'brook'}],
      ['spot',124,204,0,0,{id:'pier',label:'나무 부두',action:'fish'}],
      ['tiePost',116,193,5,11],['boat',130,196,22,10],['crateStack',102,150,16,14],['bush',12,96,20,13]]
  };
  // Where a resident stands for the thing they are doing: [x, y, words to match, facing].
  // A station that starts with @ stands where the named thing is sat on; the rest are plain points.
  const stationRows={
    square:[[100,152,'광장 볕 분수 느티나무'],['@reading-bench','벤치 책 시집 풀잎'],[70,62,'우체통 봉투 편지'],[164,181,'수레 찻잔 쿠키 반죽'],[20,119,'화분 그늘'],[130,150,'난간 손수건 천'],[140,228,'꽃 화단'],[46,232,'잔디'],[92,186,'길'],['@lawn-bench','잔디 벤치 쉬 그늘'],['@bench','분수 벤치 앉']],
    cafe:[[64,251,'텃밭 채소 허수아비','up'],[36,70,'찻잎 찻주전자 잔','up'],['@terrace-seat-w','찻상 차'],['@terrace-seat','의자 쉬 찻자리 앉'],['@terrace-seat-e','탁자 접시'],[112,122,'길'],[86,172,'향기 풀 허브'],['@orchard-bench','배나무 벤치 책'],[152,150,'길'],['@terrace-seat-n','바깥 탁자 쉬']],
    garden:[[158,55,'창고 바람 볕','up'],[99,100,'물 물뿌리개 바질 화분','right'],[60,112,'길 이끼 돌담'],[34,68,'온실 모종','up'],[40,186,'꽃잎 꽃자리'],[150,182,'향기 풀'],['@bower-bench','벤치 시렁 책'],[92,196,'길'],[84,40,'길']],
    homes:[[84,198,'골목'],['@lane-bench','벤치'],[100,140,'골목'],[43,62,'문'],[158,82,'문'],[103,169,'길'],[40,184,'문'],[126,214,'우물 물'],[156,138,'빨래 바람 볕','up'],['@porch-books','책 읽기']],
    forest:[[84,146,'공터 솔잎 솔방울'],['@stump','그루터기'],[104,154,'통나무'],[146,72,'그늘 비'],[46,206,'돌 이끼'],[118,124,'숲길'],[92,206,'숲길'],[160,112,'숲길']],
    hill:[['@view-bench','벤치 마을 지붕 전망'],[84,92,'구름 하늘 수첩'],[72,80,'망원경 별'],['@bench','벤치'],[46,86,'바위 바람'],[100,140,'새순 양지'],[22,192,'그루터기 가방 구름'],[134,214,'길'],[70,198,'길']],
    lake:[[162,150,'열매 과일 나무'],[86,74,'잔교 유리 물'],['@willow-seat','벤치 책'],[164,64,'버드나무 그늘'],[84,50,'책방 서가'],[160,124,'물가 부들'],[118,210,'길'],[40,204,'다리'],[26,196,'돌']],
    meadow:[[96,82,'들길'],[48,72,'아치 나팔꽃'],[172,86,'민들레 꽃자리 들꽃'],[70,208,'찻상 풀밭'],['@meadow-bench','벤치 바다'],[110,130,'들길'],[30,100,'들길'],[126,214,'모래']],
    shore:[[56,60,'소풍 보자기 바구니 잔디 쉬'],[60,112,'길'],['@shore-bench','벤치 모래'],[44,196,'조약돌 돌 줄무늬'],['@sea-bench','부두 종이배 배'],[150,116,'부들 갈대 물길'],[102,40,'길'],[20,200,'모래 발'],[96,150,'물가']]
  };
  const stations={};
  const arrivals={square:[103,168],cafe:[100,148],garden:[66,116],homes:[93,157],forest:[84,148],hill:[134,216],lake:[122,66],meadow:[96,84],shore:[60,116]};

  // Add each cottage to the same feature list used for depth, doors and collision.
  const yards=[];
  for(const [who,[place,x,y,w,h,turns]] of Object.entries(addresses)){
    const doorX=x+Math.round(w*.62),doorY=y+h+2;
    things[place].push(['cottage',x,y,w,h,{id:'door-'+who,action:'travel',dest:'house:'+who,who}],
      ['stoop',doorX-4,y+h-5,9,7],['yard',x+Math.round(w*.75),y+h-9,10,9,{id:'yard-'+who,who}]);
    const at=origin[place];
    roads.push({w:5.5,kind:'lane',pts:[[doorX,doorY],...turns].map(([a,b])=>[at.x+a,at.y+b])});
    yards.push([at.x+doorX,at.y+doorY,13,5]);
  }

  /* Geometry */
  const hash=(x,y)=>{let h=(Math.imul(x,374761393)+Math.imul(y,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0;};
  const wob=(x,y)=>Math.sin(x*.37+y*.11)*.7+Math.sin(x*.09-y*.29)*.8;
  function prepare(road){
    const segs=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,run=0;
    for(let i=0;i<road.pts.length-1;i++){
      const [ax,ay]=road.pts[i],[bx,by]=road.pts[i+1],len=Math.hypot(bx-ax,by-ay);
      segs.push({ax,ay,vx:bx-ax,vy:by-ay,len,run});run+=len;
      x0=Math.min(x0,ax,bx);y0=Math.min(y0,ay,by);x1=Math.max(x1,ax,bx);y1=Math.max(y1,ay,by);
    }
    const pad=road.w/2+4;
    return {...road,segs,box:[x0-pad,y0-pad,x1+pad,y1+pad]};
  }
  const lanes=roads.map(prepare),brook=prepare(stream);
  // Distance from a point to a path, and how far along the path the nearest point lies.
  function reach(path,x,y){
    const b=path.box;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])return null;
    let best=1e9,along=0;
    for(const s of path.segs){
      const L=s.len*s.len;let t=L?((x-s.ax)*s.vx+(y-s.ay)*s.vy)/L:0;t=t<0?0:t>1?1:t;
      const d=Math.hypot(x-s.ax-s.vx*t,y-s.ay-s.vy*t);
      if(d<best){best=d;along=s.run+s.len*t;}
    }
    return [best,along];
  }
  function coastAt(x){
    let i=0;while(i<coast.length-2&&x>coast[i+1][0])i++;
    const [ax,ay]=coast[i],[bx,by]=coast[i+1];
    return ay+(by-ay)*(x-ax)/(bx-ax)+Math.sin(x*.13)*2.2+Math.sin(x*.041+1)*3;
  }
  const oval=(e,x,y)=>Math.hypot((x-e[0])/e[2],(y-e[1])/e[3]);
  const T={grass:0,light:1,shade:2,road:3,edge:4,step:5,pave:6,soil:7,water:8,deep:9,rim:10,rimShade:11,sea:12,foam:13,wet:14,sand:15,sandEdge:16,plank:17,plankGap:18,plankSide:19,duff:20,tall:21,rise:22,riseRim:25,glade:26,far:27,
    cobble:28,lane:29,leaf:30,trail:31,sandy:32,flag:33,moss:34,cloth:35,inlay:36};
  const wetKinds=new Set([T.water,T.deep,T.sea,T.foam,T.far]);
  // What each kind of road is made of, and what a small floor is made of.
  const ROAD={stone:T.cobble,dirt:T.road,lane:T.lane,leaf:T.leaf,trail:T.trail,sand:T.sandy,step:T.lane};
  const FLOOR={flag:T.flag,soil:T.soil,moss:T.moss,cloth:T.cloth};
  const roadKinds=new Set(Object.values(ROAD).concat([T.plank,T.plankGap,T.plankSide,T.step]));
  // Smooth value noise in [0,1]; gives soft, irregular patches instead of regular blots.
  const unit=(x,y)=>hash(x,y)/4294967295;
  function noise(x,y){
    const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    const a=unit(xi,yi),b=unit(xi+1,yi),c=unit(xi,yi+1),d=unit(xi+1,yi+1);
    return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;
  }
  function levelAt(x,y){let n=0;for(const r of rises)if(oval(r,x,y)+wob(x,y)*.03<1)n++;return n;}
  function kindAt(x,y){
    const n=wob(x,y);
    for(const p of lanes)if(p.kind==='plank'){
      const hit=reach(p,x,y);
      if(hit&&hit[0]<=p.w/2)return hit[0]>p.w/2-1.2?T.plankSide:Math.floor(hit[1])%4===3?T.plankGap:T.plank;
    }
    const sea=y-coastAt(x);
    if(sea>0)return sea<=1.6?T.foam:sea>26?T.far:T.sea;
    let rim=9;
    for(const e of lake){
      const v=oval(e,x,y)+n*.025,d=(v-1)*Math.min(e[2],e[3]);
      if(d<0)return d<-8?T.deep:T.water;
      rim=Math.min(rim,d);
    }
    const b=reach(brook,x,y);
    if(b){const d=b[0]-brook.w/2-n*.5;if(d<0)return T.water;rim=Math.min(rim,d);}
    const band=x>384?20:13;
    if(sea>-band-n)return sea>-3?T.wet:sea<-band-n+1.6?T.sandEdge:T.sand;
    if(rim<3)return T.rim;
    if(rim<4)return T.rimShade;
    let path=9,made='dirt';
    for(const p of lanes)if(p.kind!=='plank'){
      const hit=reach(p,x,y);if(!hit)continue;
      const d=hit[0]-p.w/2-n*(p.kind==='lane'?1.1:.7);
      if(d<path){path=d;made=p.kind||'dirt';}
    }
    if(path<0)return ROAD[made];
    for(const e of paved)if(oval(e,x,y)+n*.02<1){
      for(const r of inlays){const v=oval(r,x,y);if(v>.8&&v<1)return T.inlay;}
      return T.pave;
    }
    if(x>=terrace[0]&&x<terrace[2]&&y>=terrace[1]&&y<terrace[3]&&
       x+y>terrace[0]+terrace[1]+11&&x+y<terrace[2]+terrace[3]-12)return T.pave;
    if(path<1.2&&made!=='lane'&&made!=='sand')return T.edge;
    for(const e of pads)if(oval(e,x,y)+n*.04<1)return FLOOR[e[4]];
    if(yards.some(e=>Math.abs(y-e[1])<=e[3]&&oval(e,x,y)<1))return T.soil;
    if(x>=beds[0]&&x<beds[2]&&y>=beds[1]&&y<beds[3])return T.soil;
    const level=levelAt(x,y);
    if(level<3&&levelAt(x,y-4)>level)return T.riseRim;
    if(level)return T.rise+level-1;
    if(oval(glade,x,y)+n*.04<1)return T.glade;
    for(const e of duff)if(oval(e,x,y)+n*.05<1)return T.duff;
    for(const e of tall)if(oval(e,x,y)+n*.05<1)return T.tall;
    const patch=noise(x/30,y/30)*.65+noise(x/11,y/11)*.35;
    return patch>.7?T.light:patch<.27?T.shade:T.grass;
  }
  const maps=new Map();
  function terrain(place){
    let map=maps.get(place);
    if(!map){
      const o=origin[place];map=new Uint8Array(W*D);
      for(let y=0;y<D;y++)for(let x=0;x<W;x++)map[y*W+x]=kindAt(o.x+x+.5,o.y+y+.5);
      maps.set(place,map);
    }
    return map;
  }
  const clamp=(n,max)=>Math.max(0,Math.min(max,n));
  const dry=(place,x,y)=>!wetKinds.has(terrain(place)[clamp(Math.floor(y),D-1)*W+clamp(Math.floor(x),W-1)]);
  // The walk mask is addressed in exactly the same island texels as the painter.
  // Include the walker's sole only: tall leaves, awnings and roofs can overlap it.
  const walkMasks=new Map();
  function walkMask(place){
    if(walkMasks.has(place))return walkMasks.get(place);
    const mask=terrain(place).map(kind=>wetKinds.has(kind)?0:1);
    const rectangles=features(place).flatMap(f=>f.foot?[f.foot]:[]);
    if(place==='garden')for(let i=0;i<4;i++){
      const x=108+(i%2)*26,y=70+Math.floor(i/2)*18;rectangles.push([x,y+2,x+24,y+9]);
    }
    for(const [left,top,right,bottom] of rectangles){
      for(let y=clamp(top,D);y<clamp(bottom,D);y++)mask.fill(0,y*W+clamp(left,W),y*W+clamp(right,W));
    }
    walkMasks.set(place,mask);return mask;
  }
  function passable(place,x,y){
    return x>=0&&y>=0&&x<=W&&y<=D&&!!walkMask(place)[clamp(Math.floor(y),D-1)*W+clamp(Math.floor(x),W-1)];
  }
  function stand(place,x,y){
    x=clamp(Math.round(x),W);y=clamp(Math.round(y),D);
    if(passable(place,x,y))return {x,y};
    let best=Infinity,point=null;
    function check(nx,ny){const d=(nx-x)**2+(ny-y)**2;if(d<best&&passable(place,nx,ny)){best=d;point={x:nx,y:ny};}}
    for(let r=1;r<=Math.max(W,D)&&r*r<=best;r++){
      for(let i=-r;i<=r;i++){check(x+i,y-r);check(x+i,y+r);}
      for(let i=1-r;i<r;i++){check(x-r,y+i);check(x+r,y+i);}
    }
    return point;
  }
  // The player's feet are about ten pixels wide. Ground is roomy when it is open four pixels to either side, so the
  // walker never stands half over the water or inside a trunk. A plank keeps its full width: a pier is narrow.
  const plankKinds=new Set([T.plank,T.plankGap,T.plankSide]),footHalf=4;
  const wideMasks=new Map();
  function wideMask(place){
    if(wideMasks.has(place))return wideMasks.get(place);
    const base=walkMask(place),kinds=terrain(place),mask=new Uint8Array(W*D);
    for(let y=0;y<D;y++)for(let x=0;x<W;x++){
      const i=y*W+x;if(!base[i])continue;
      if(plankKinds.has(kinds[i])){mask[i]=1;continue;}
      let open=1;for(let d=1;d<=footHalf&&open;d++)open=base[y*W+clamp(x-d,W-1)]&&base[y*W+clamp(x+d,W-1)]?1:0;
      mask[i]=open;
    }
    wideMasks.set(place,mask);return mask;
  }
  const roomy=(place,x,y)=>x>=0&&y>=0&&x<=W&&y<=D&&!!wideMask(place)[clamp(Math.floor(y),D-1)*W+clamp(Math.floor(x),W-1)];
  // How far the nearest blocked ground is to the left or right, up to the half width of the feet.
  function sideRoom(place,x,y){
    const base=walkMask(place),row=clamp(Math.floor(y),D-1)*W,ix=clamp(Math.floor(x),W-1);
    for(let d=1;d<=footHalf;d++)if(!base[row+clamp(ix-d,W-1)]||!base[row+clamp(ix+d,W-1)])return d-1;
    return footHalf;
  }
  function clearWalk(place,a,b,mask=walkMask(place)){
    const at=p=>p.x>=0&&p.y>=0&&p.x<=W&&p.y<=D&&!!mask[clamp(Math.floor(p.y),D-1)*W+clamp(Math.floor(p.x),W-1)];
    if(!at(a)||!at(b))return false;
    const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy);
    let x=Math.floor(a.x),y=Math.floor(a.y);
    const open=(ix,iy)=>!!mask[clamp(iy,D-1)*W+clamp(ix,W-1)];
    const strideX=dx?1/Math.abs(dx):Infinity,strideY=dy?1/Math.abs(dy):Infinity;
    let tx=dx?((sx>0?x+1:x)-a.x)/dx:Infinity,ty=dy?((sy>0?y+1:y)-a.y)/dy:Infinity;
    // Visit every texel the sole crosses, including either neighbour of an exact
    // corner. Uniform sampling can slip through a narrow diagonal of water.
    while(Math.min(tx,ty)<1){
      if(Math.abs(tx-ty)<1e-9){if(!open(x+sx,y)||!open(x,y+sy))return false;x+=sx;y+=sy;tx+=strideX;ty+=strideY;}
      else if(tx<ty){x+=sx;tx+=strideX;}else{y+=sy;ty+=strideY;}
      if(!open(x,y))return false;
    }
    return true;
  }
  function step(place,from,x,y){
    x=clamp(x,W);y=clamp(y,D);
    if(!passable(place,from.x,from.y))return stand(place,from.x,from.y);
    const choices=[{x,y},{x,y:from.y},{x:from.x,y}];
    return choices.find(p=>clearWalk(place,from,p))||from;
  }
  // One step of the player. On roomy ground it stays on roomy ground. Set down on a rim (a seat by the water, a
  // doorstep against a wall) it may move along or away, never closer to the edge.
  function stepRoomy(place,from,x,y){
    x=clamp(x,W);y=clamp(y,D);
    if(!passable(place,from.x,from.y))return stand(place,from.x,from.y);
    const choices=[{x,y},{x,y:from.y},{x:from.x,y}];
    if(roomy(place,from.x,from.y))return choices.find(p=>clearWalk(place,from,p,wideMask(place)))||from;
    const room=sideRoom(place,from.x,from.y);
    return choices.find(p=>clearWalk(place,from,p)&&sideRoom(place,p.x,p.y)>=room)||from;
  }
  // Search on a four-pixel lattice when a straight walk is blocked. Start and end
  // attach to clear lattice points; smoothing uses the same feet and water mask.
  const cell=4,cols=W/cell+1,rowsHigh=D/cell+1;
  const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
  const xy=node=>({x:node%cols*cell,y:Math.floor(node/cols)*cell});
  function path(place,source,destination){
    const start=passable(place,source.x,source.y)?source:stand(place,source.x,source.y);
    const end=stand(place,destination.x,destination.y);
    if(!end||!start)return [];
    if(clearWalk(place,start,end))return [end];
    const total=cols*rowsHigh,cost=new Float64Array(total).fill(Infinity),parent=new Int32Array(total).fill(-1);
    const opened=new Set(),closed=new Uint8Array(total),estimate=new Float64Array(total);
    const cx=Math.round(start.x/cell),cy=Math.round(start.y/cell);
    for(let j=Math.max(0,cy-2);j<=Math.min(rowsHigh-1,cy+2);j++)for(let i=Math.max(0,cx-2);i<=Math.min(cols-1,cx+2);i++){
      const node=j*cols+i,p=xy(node);
      if(!clearWalk(place,start,p))continue;
      cost[node]=Math.hypot(start.x-p.x,start.y-p.y);estimate[node]=cost[node]+Math.hypot(end.x-p.x,end.y-p.y);opened.add(node);
    }
    let last=-1;
    while(opened.size){
      let best=Infinity,node=-1;
      for(const k of opened)if(estimate[k]<best){best=estimate[k];node=k;}
      opened.delete(node);closed[node]=1;
      const p=xy(node);
      if(Math.hypot(end.x-p.x,end.y-p.y)<=cell*3&&clearWalk(place,p,end)){last=node;break;}
      for(const [dx,dy] of dirs){
        const next={x:p.x+dx*cell,y:p.y+dy*cell};
        if(next.x<0||next.x>W||next.y<0||next.y>D)continue;
        const k=node+dx+dy*cols,d=cost[node]+(dx&&dy?cell*Math.SQRT2:cell);
        if(closed[k]||d>=cost[k]||!clearWalk(place,p,next))continue;
        cost[k]=d;estimate[k]=d+Math.hypot(end.x-next.x,end.y-next.y);parent[k]=node;opened.add(k);
      }
    }
    if(last<0)return [];
    const points=[end];for(let n=last;n>=0;n=parent[n])points.push(xy(n));points.reverse();
    const route=[];let from=start;
    for(let i=0;i<points.length;){
      let j=i;while(j+1<points.length&&clearWalk(place,from,points[j+1]))j++;
      from=points[j];route.push(from);i=j+1;
    }
    return route;
  }

  /* Where roads cross from one area to the next. */
  const crossings={};
  for(const p of lanes)for(const s of p.segs){
    const bx=s.ax+s.vx,by=s.ay+s.vy;
    for(const line of [W,2*W])if((s.ax<line)!==(bx<line)){
      const y=s.ay+s.vy*(line-s.ax)/s.vx,row=Math.floor(y/D);
      (crossings[rows[row][line/W-1]+'/east']??=[]).push({x:W,y:y-row*D});
      (crossings[rows[row][line/W]+'/west']??=[]).push({x:0,y:y-row*D});
    }
    for(const line of [D,2*D])if((s.ay<line)!==(by<line)){
      const x=s.ax+s.vx*(line-s.ay)/s.vy,col=Math.floor(x/W);
      (crossings[rows[line/D-1][col]+'/south']??=[]).push({x:x-col*W,y:D});
      (crossings[rows[line/D][col]+'/north']??=[]).push({x:x-col*W,y:0});
    }
  }
  const gates=(place,direction)=>crossings[place+'/'+direction]||[];

  /* Blocked ground under each thing, as a share of its picture: [left, right, top, bottom].
     A look can have its own ground, written key:look. */
  const feet={oak:[.4,.61,.83,.98],fir:[.34,.64,.88,1],cottage:[.16,.82,.6,.88],teashop:[.13,.84,.44,.875],glasshouse:[.09,.87,.57,.91],
    shed:[.14,.86,.43,.91],cart:[.14,.88,.88,1],bench:[.11,.89,.73,.91],mail:[.17,.83,.7,.96],bush:[.3,.67,.72,.94],stone:[.1,.9,.5,.95],
    marketCrate:[.1,.9,.65,1],terraceChair:[.2,.85,.79,.98],counter:[.1,.9,.65,1],thread:[.2,.85,.75,.95],postArbor:[.11,.89,.81,.98],
    seedCart:[.1,.85,.78,1],workbench:[.12,.88,.75,1],bookRack:[.1,.9,.75,1],herbPots:[.1,.85,.72,.96],tiePost:[.24,.75,.75,1],
    table:[.16,.84,.8,.95],chair:[.17,.83,.8,.93],rockGroup:[.2,.8,.63,1],reeds:[.1,.84,.7,.93],trellis:[.08,.92,.76,.94],
    flowerBorder:[.07,.93,.41,.88],herbBorder:[.07,.93,.42,.89],stump:[.1,.9,.45,.95],log:[.08,.92,.4,.9],scope:[.3,.7,.8,1],pump:[.1,.9,.6,1],
    fountain:[.08,.92,.52,.95],lamp:[.34,.66,.9,1],fenceRow:[0,1,.45,.9],planter:[.1,.9,.55,.95],hive:[.15,.85,.5,.95],cairn:[.15,.85,.55,.95],
    potStack:[.1,.9,.5,.95],barrow:[.1,.9,.55,.95],crateStack:[.08,.92,.5,.95],brookSign:[.3,.7,.78,.98],signBoard:[.2,.8,.7,.95],stool:[.15,.85,.5,.95],
    basket:[.1,.9,.5,.95],fruitTree:[.38,.62,.85,.98],vegBed:[.02,.98,.4,.9],scarecrow:[.35,.65,.8,.98],laundry:[0,1,.82,.98],
    'bench:left':[.08,.92,.78,.95],'bench:right':[.08,.92,.78,.95]};
  const made=new Map();
  function features(place){
    let list=made.get(place);if(list)return list;
    // the sign to the waterside tea house stands only where that 3D scene can be opened
    list=(things[place]||[]).filter(([key])=>key!=='brookSign'||window.Kkul3Village?.supported?.()===true).map(([key,x,y,width,height,more={}],i)=>{
      const variant=more.v||(key==='cottage'&&more.who)||'';
      const f=feet[key+':'+variant]||feet[key],foot=f?[Math.round(x+width*f[0]),Math.round(y+height*f[2]),Math.round(x+width*f[1]),Math.round(y+height*f[3])]:null;
      const feature={id:more.id||place+'-'+key+'-'+i,key,variant,x,y,width,height,foot,depth:foot?foot[3]:y+height,label:more.label||'',action:more.action||'',dest:more.dest,who:more.who};
      // Where people sit on this thing; worked out on first use, once the ground exists.
      Object.defineProperty(feature,'seats',{enumerable:true,get:()=>seatsOf(place,feature)});
      return feature;
    });
    made.set(place,list);return list;
  }

  /* Seats: every bench, stump, rock and chair that can be sat on.
     x,y is the sole of the first sitter, behind the front legs so the seat draws over the
     lower body; pair holds both places of two people; approach is open ground in front;
     lift is how far the sitter is raised above the ground in pixels. */
  const sittable=new Set(['bench','stump','terraceChair','rockGroup']);
  const seatCache=new Map();
  function seatsOf(place,f){
    const key=place+'/'+f.id;let got=seatCache.get(key);if(got)return got;
    got=[];
    if(f.foot&&sittable.has(f.key)&&(f.action==='sit'||f.action==='read')){
      const [l,t,r,b]=f.foot,cx=Math.round((l+r)/2),span=r-l,side=f.variant==='left'||f.variant==='right';
      let facing='down',pair,lift=3;
      if(f.key==='bench'&&side){facing=f.variant;pair=[{x:cx,y:t-1},{x:cx,y:t-7}];}
      else if(f.key==='bench')pair=[{x:Math.round(l+span*.3),y:t-1},{x:Math.round(l+span*.7),y:t-1}];
      else if(f.key==='terraceChair'){facing=side?f.variant:'down';lift=2;pair=[{x:cx,y:t-1},{x:cx,y:b+3}];}
      else if(f.key==='stump'){lift=4;pair=[{x:cx,y:t-1},{x:r+4,y:b-1}];}
      else{lift=2;pair=[{x:cx-7,y:t-1},{x:cx+7,y:t-1}];}
      got.push({id:f.id,feature:f.id,place,kind:f.key,variant:f.variant,x:pair[0].x,y:pair[0].y,facing,lift,pair,approach:{x:cx,y:b+3},label:f.label||'앉는 자리'});
    }
    seatCache.set(key,got);return got;
  }
  // Chairs in the tea room. They are drawn in village-art.js from these same numbers.
  const roomChairs={'cafe-room':[
    {id:'cafe-chair-west',x:135,y:54,label:'창가 찻자리'},{id:'cafe-chair',x:160,y:56,label:'창가 찻자리'}]};
  function seats(place){
    if(roomChairs[place]){
      const spots=roomChairs[place].map(c=>({x:c.x+12,y:c.y+20}));
      return roomChairs[place].map((c,i)=>({id:c.id,feature:c.id,place,kind:'chair',variant:'',x:spots[i].x,y:spots[i].y,facing:'down',lift:2,
        pair:[spots[i],spots[1-i]],approach:{x:spots[i].x,y:spots[i].y+6},label:c.label}));
    }
    return features(place).flatMap(f=>f.seats);
  }

  function placeStations(place){
    if(stations[place])return stations[place];
    stations[place]=(stationRows[place]||[]).map(row=>{
      if(typeof row[0]!=='string')return row;
      const seat=seatsOf(place,features(place).find(f=>'@'+f.id===row[0]));
      return seat.length?[seat[0].x,seat[0].y,row[1],seat[0].facing,true]:[96,128,row[1]];
    });
    return stations[place];
  }

  /* Painting */
  const still={pave:['#ebcda6','#e8c9a0','#e8c59c'],joint:'#d9b18b',paveTop:'#f2d8b2',soil:'#c79b70',soilRow:'#b78a61',water:'#85c3b9',deep:'#71b3ad',far:'#67a6a5',
    glint:'#9dc6be',spark:'#d0dfcb',rim:'#c6c6aa',rimShade:'#97a594',foam:'#e6eee0',wet:'#cdbf9c',sand:'#e3d6b3',sandDot:'#d4c5a1',shell:'#f3ead3',sandEdge:'#c7c69d',
    plank:'#b8946c',plankGap:'#8f7158',plankSide:'#7b6350',duff:'#819478',duffDot:'#899d82',duffDark:'#748870',step:'#cdb890',
    cobble:['#f1d7b3','#efd2ad','#f6dcb8'],cobbleJoint:'#dfc098',inlay:['#d2ae84','#dcba8c'],inlayJoint:'#c49c79',
    flag:['#d5ccb6','#cbc1a9','#dcd3be'],leafA:'#b98a56',leafB:'#a5673f',leafC:'#c9a56a',leafBase:'#8c7d65',sandy:'#e8dcb9',sandyDot:'#d3c4a0',
    clothA:'#d29f94',clothB:'#ecdfcb',clothEdge:'#a8736a',clothHem:'#8c5f59',cliff:'#8a7b68',cliffHi:'#a89984',cliffDark:'#74675a'};
  const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
  const mix=(a,b,t)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
  // The grass of each area, as a shift of the base greens; computed once per area.
  const zoneMaps=new Map();
  function zoneMap(place){
    let m=zoneMaps.get(place);if(m)return m;
    const o=origin[place],delta=new Int8Array(W*D*3),dom=new Uint8Array(W*D),share=new Uint8Array(W*D),weights=new Float64Array(zones.length);
    for(let y=0;y<D;y++)for(let x=0;x<W;x++){
      const gx=o.x+x,gy=o.y+y;let sum=0,best=0,index=0;
      for(let i=0;i<zones.length;i++){
        const z=zones[i],d2=((gx-z.x)**2+(gy-z.y)**2)/16900,w=Math.exp(-d2*1.25);
        weights[i]=w;sum+=w;if(w>best){best=w;index=i;}
      }
      let dr=0,dg=0,db=0;
      for(let i=0;i<zones.length;i++){const k=weights[i]/sum*1.0,d=zones[i].d;dr+=d[0]*k;dg+=d[1]*k;db+=d[2]*k;}
      const at=(y*W+x)*3;delta[at]=Math.round(dr);delta[at+1]=Math.round(dg);delta[at+2]=Math.round(db);
      dom[y*W+x]=index;share[y*W+x]=Math.round(best/sum*255);
    }
    m={delta,dom,share};zoneMaps.set(place,m);return m;
  }
  const bloomTones={봄:['#ecc9c5','#f1dfa3','#d9c6e3'],여름:['#f0cf8a','#ecc9c5','#e4e0cf'],가을:['#d9b27a','#c99a6c','#e5d2a0']};
  function mark(kind,h,left,gx,gy,season){
    switch(kind){
      case 'litter':return h%179===0?'#b09a62':null;
      case 'chips':return h%47===0||left%47===0?'#b9b19b':h%67===0?'#b8ae7e':null;
      case 'clover':return h%179===0?'#89ae76':h%223===0?'#ebe6d2':null;
      case 'bloom':{const set=bloomTones[season];return set&&h%37===0?set[(h>>8)%3]:null;}
      case 'moss':return h%107===0?'#8ab197':h%173===0?'#c8dbb1':null;
      case 'dandelion':{
        const clump=noise(gx/6,gy/6)>.7&&h%4===0;
        if(clump)return season==='겨울'?'#d9dcc8':season==='가을'?'#d9b45a':h%9===0?'#f2efdc':'#e8d36b';
        return null;
      }
      case 'dune':return h%31===0?'#dccfa6':h%97===0?'#a9b27c':null;
    }
    return null;
  }
  /* Small stamps on an 8 px lattice anchored in island pixels, so every tile reads the same
     stamp at a seam. Shapes are [dx, dy, colour slot]; each stamp stays inside one pixel of its anchor. */
  const STAMP={
    tuft:[[0,0,0],[0,-1,0],[-1,0,1],[1,-1,1]],
    clover:[[0,0,1],[-1,0,0],[1,0,0],[0,-1,0],[0,1,0]],
    cloverWhite:[[0,0,1],[-1,0,0],[1,0,0],[0,-1,2],[0,1,0]],
    pebble:[[0,0,0],[1,0,1],[0,1,2],[1,1,2]],
    litter:[[0,0,0],[1,0,0],[1,1,1]],
    petal:[[0,0,0],[1,0,1]]
  };
  // How much of each zone carries stamps, and how the kinds are shared between them.
  const STAMP_MIX={
    forest:{p:.5,kinds:[['tuft',.4],['litter',.75],['pebble',1]]},
    hill:{p:.42,kinds:[['pebble',.46],['tuft',.9],['clover',1]]},
    meadow:{p:.55,kinds:[['tuft',.45],['clover',.9],['pebble',1]]}
  };
  function zoneNearest(gx,gy){
    let best=0,sum=0,index=0;
    for(let i=0;i<zones.length;i++){
      const z=zones[i],w=Math.exp(-((gx-z.x)**2+(gy-z.y)**2)/16900*1.25);
      sum+=w;if(w>best){best=w;index=i;}
    }
    return best/sum*255>96?zones[index].id:null;
  }
  /* Settled snow, drawn the way a person would place it. Drifts are rounded masses at the foot of trees, bushes,
     fences, walls and house bases (a little to the lower right, where the shade is) and in stretches along the outer
     edge of paths; open walked ground keeps its grass. While it snows the picture turns round: snow everywhere,
     with grass showing through in rounded windows. Everything is worked out in island pixels, over a margin around
     the tile and from the things of every neighbouring tile, so a drift crosses a seam without a cut.
     The mask holds 0 (none), 1 body, 2 shade (lower right rim), 3 highlight (upper left rim). */
  const SNOW_M=10,snowMasks=new Map();
  const treeKeys=new Set(['oak','fir','fruitTree']),houseKeys=new Set(['cottage','teashop','shed','glasshouse']);
  const heapKeys=new Set(['bush','stone','rockGroup','cairn','stump','log','planter','hive','barrow','potStack','crateStack','marketCrate','herbPots','basket','stool',
    'table','counter','workbench','bookRack','seedCart','thread','scope','pump','signBoard','tiePost','brookSign','scarecrow','bench','cart','trellis','postArbor','laundry','terraceChair','lamp']);
  const bedKeys=new Set(['flowerBorder','herbBorder','vegBed']);
  let snowBlobs=null;
  function snowSources(){
    if(snowBlobs)return snowBlobs;
    const list=[];
    for(const place of order){
      const o=origin[place];
      for(const f of features(place)){
        const x=o.x+f.x,y=o.y+f.y,w=f.width,h=f.height,base=y+h,j=hash(x,y),k=f.key;
        const ft=f.foot?[o.x+f.foot[0],o.y+f.foot[1],o.x+f.foot[2],o.y+f.foot[3]]:null;
        const put=(cx,cy,rx,ry)=>list.push([cx,cy,rx*1.3,ry*1.2]);
        if(treeKeys.has(k)){
          put(x+w*.5+(j&3)-1,base-1,w*.62+5,5.5+h*.07);
          if(j&4)put(x+w*.86,base+3,w*.26+3,3.8);
          if(j&8)put(x+w*.1,base+2,w*.22+2,3.2);
          if(j&16)put(x+w*1.05,base-6,w*.14+2,4.5);
        }else if(houseKeys.has(k)&&ft){
          const l=ft[0],r=ft[2],b=ft[3],span=r-l;
          put(l+span*.26,b,span*.26,4.4);
          put(l+span*.92,b,span*.2,4);
          put(l-3,b-9,4,6.5);
        }else if(k==='fenceRow'&&ft){
          const l=ft[0],r=ft[2],b=ft[3],span=r-l;
          put(l+span*.3,b,span*.34,3.6);put(l+span*.86,b,span*.2,3.2);
        }else if(bedKeys.has(k)&&ft){
          put((ft[0]+ft[2])/2,ft[3],(ft[2]-ft[0])*.58,4);
        }else if(k==='lamp'){
          put(x+5.5,base-1,6.5,3);
        }else if(heapKeys.has(k)&&ft){
          const l=ft[0],r=ft[2],b=ft[3];
          put(l+(r-l)*.58,b-.5,(r-l)*.7+2.5,k==='bush'?4.4:3.4);
          if(k==='bush'&&(j&1))put(l-1,b-4,4,3.2);
        }
      }
    }
    snowBlobs=list;return list;
  }
  // The kind of ground at an island pixel, or -1 outside the island. A neighbour whose map is not built yet is read
  // pixel by pixel (only the margin of a tile asks), so the first winter scene does not build all nine maps.
  function kindAtPixel(gx,gy){
    const col=Math.floor(gx/W),row=Math.floor(gy/D);
    if(col<0||col>=rows[0].length||row<0||row>=rows.length)return -1;
    const map=maps.get(rows[row][col]);
    return map?map[(gy-row*D)*W+(gx-col*W)]:kindAt(gx+.5,gy+.5);
  }
  const snowKinds=new Set([T.grass,T.light,T.shade,T.glade,T.tall,T.rise,T.rise+1,T.rise+2]);
  // A drift needs whole shapes: a majority vote of the neighbours rounds corners and drops spurs and notches.
  function snowSmooth(S,E,RW,RH){
    const out=new Uint8Array(S.length);
    for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){
      const i=y*RW+x;if(!E[i])continue;
      let on=0,n=0;
      for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=RH)continue;
        for(let dx=-1;dx<=1;dx++){const xx=x+dx;if(xx<0||xx>=RW)continue;const q=yy*RW+xx;if(E[q]){n++;on+=S[q];}}}
      out[i]=on*2>n?1:on*2===n?S[i]:0;
    }
    return out;
  }
  // No pixel hangs by one side, no pixel is a pit in the drift, and no speck of snow stays on its own.
  function snowTidy(S,E,RW,RH,speck){
    for(let pass=0;pass<2;pass++)for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){
      const i=y*RW+x;if(!E[i])continue;
      const a=S[i-1]+S[i+1]+S[i-RW]+S[i+RW];
      if(S[i]&&a<=1)S[i]=0;else if(!S[i]&&a>=3)S[i]=1;
    }
    const seen=new Uint8Array(S.length),stack=[];
    for(let s=0;s<S.length;s++){
      if(!S[s]||seen[s])continue;
      const part=[s];seen[s]=1;stack.push(s);
      while(stack.length){
        const i=stack.pop(),x=i%RW,y=(i-x)/RW;
        for(const q of [x>0?i-1:-1,x<RW-1?i+1:-1,y>0?i-RW:-1,y<RH-1?i+RW:-1])if(q>=0&&S[q]&&!seen[q]){seen[q]=1;stack.push(q);part.push(q);}
      }
      if(part.length<speck)for(const i of part)S[i]=0;
    }
  }
  function snowMask(place,level){
    const key=place+level;let hit=snowMasks.get(key);if(hit)return hit;
    const o=origin[place],M=SNOW_M,RW=W+2*M,RH=D+2*M,gx0=o.x-M,gy0=o.y-M;
    const E=new Uint8Array(RW*RH),kind=new Int16Array(RW*RH),S=new Uint8Array(RW*RH);
    terrain(place);
    for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){const k=kindAtPixel(gx0+x,gy0+y);kind[y*RW+x]=k;E[y*RW+x]=snowKinds.has(k)?1:0;}
    // Drifts at the foot of things.
    for(const [cx,cy,rx,ry] of snowSources()){
      const x0=Math.max(0,Math.floor(cx-rx-gx0)),x1=Math.min(RW-1,Math.ceil(cx+rx-gx0)),y0=Math.max(0,Math.floor(cy-ry-gy0)),y1=Math.min(RH-1,Math.ceil(cy+ry-gy0));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=(gx0+x+.5-cx)/rx,v=(gy0+y+.5-cy)/ry;
        if(u*u+v*v<=1)S[y*RW+x]=1;
      }
    }
    // Pockets in the shaded grass: one chance per 20 px cell, kept off the open walked ground.
    for(let cy=Math.floor(gy0/20);cy<=Math.floor((gy0+RH)/20);cy++)for(let cx=Math.floor(gx0/20);cx<=Math.floor((gx0+RW)/20);cx++){
      const h=hash(cx*3+11,cy*5+7),px=cx*20+4+h%12,py=cy*20+4+(h>>5)%12;
      const k0=kindAtPixel(px,py),roll=(h>>10)%100,isRise=k0>=T.rise&&k0<T.rise+3;
      let foot=false;for(let d=1;d<=6&&!foot;d++)foot=kindAtPixel(px,py-d)===T.riseRim;
      // Open grass takes a pocket only close to something that would hold the snow.
      const nearSrc=()=>snowSources().some(b=>Math.abs(b[0]-px)<b[2]+20&&Math.abs(b[1]-py)<b[3]+14);
      // The hill takes a lens at each ledge foot and in its open steps; grass takes one near a source, and a few between.
      if(foot&&(k0===T.grass||k0===T.shade||k0===T.light||isRise)?roll<78:isRise?roll<46:k0===T.shade?roll>=38:k0===T.grass&&(roll<66&&nearSrc()||roll>=84)){}else continue;
      const rx=(foot?8:6)+(h>>14)%7,ry=3+(h>>18)%3;
      for(let y=Math.max(0,Math.floor(py-ry-gy0));y<=Math.min(RH-1,Math.ceil(py+ry-gy0));y++)for(let x=Math.max(0,Math.floor(px-rx-gx0));x<=Math.min(RW-1,Math.ceil(px+rx-gx0));x++){
        const u=(gx0+x+.5-px)/rx,v=(gy0+y+.5-py)/ry;if(u*u+v*v<=1)S[y*RW+x]=1;
      }
    }
    // Drifts leaning on the outer edge of paths: a lens on a loose lattice wherever grass runs close beside a path,
    // chosen by a slow noise so they come in small groups with long bare stretches between.
    const pathKind=new Uint8Array(64);for(const k of roadKinds)if(k!==T.plank&&k!==T.plankGap&&k!==T.plankSide)pathKind[k]=1;
    pathKind[T.edge]=pathKind[T.pave]=pathKind[T.inlay]=1;
    for(let cy=Math.floor((gy0+3)/10);cy<=Math.floor((gy0+RH-4)/10);cy++)for(let cx=Math.floor((gx0+3)/12);cx<=Math.floor((gx0+RW-4)/12);cx++){
      const h=hash(cx*17+5,cy*29+3),px=cx*12+h%12,py=cy*10+(h>>4)%10;
      if((h>>9)%100>=88||noise(px/17+3.3,py/17)<.28)continue;
      const lx=px-gx0,ly=py-gy0;if(lx<4||ly<4||lx>=RW-4||ly>=RH-4)continue;
      const k0=kind[ly*RW+lx];if(k0!==T.grass&&k0!==T.light&&k0!==T.shade)continue;
      let near=false;
      for(let dy=-3;dy<=3&&!near;dy++)for(let dx=-3;dx<=3;dx++){const k=kind[(ly+dy)*RW+lx+dx];if(k>=0&&pathKind[k]){near=true;break;}}
      if(!near)continue;
      const hx=px,hy=py;if(!snowSources().some(b=>Math.abs(b[0]-hx)<b[2]+22&&Math.abs(b[1]-hy)<b[3]+14))continue;
      const rx=5.5+(h>>14)%6,ry=2.6+((h>>18)%3)*.6;
      for(let y=Math.max(0,Math.floor(ly-ry));y<=Math.min(RH-1,Math.ceil(ly+ry));y++)for(let x=Math.max(0,Math.floor(lx-rx));x<=Math.min(RW-1,Math.ceil(lx+rx));x++){
        const u=(x+.5-lx-.5)/rx,v=(y+.5-ly-.5)/ry;if(u*u+v*v<=1)S[y*RW+x]=1;
      }
    }
    let cur=snowSmooth(S,E,RW,RH);
    if(level>1){
      // A snowing day: white everywhere but for rounded windows of grass in the open, away from the drifts.
      const calm=snowSmooth(snowSmooth(cur,E,RW,RH),E,RW,RH);
      const full=new Uint8Array(RW*RH);
      for(let y=0;y<RH;y++)for(let x=0;x<RW;x++){
        const i=y*RW+x;if(!E[i])continue;
        const g=noise((gx0+x)/11+9.1,(gy0+y)/11)*.7+noise((gx0+x)/4.6,(gy0+y)/4.6)*.3;
        full[i]=calm[i]||g<.6?1:0;
      }
      cur=snowSmooth(snowSmooth(full,E,RW,RH),E,RW,RH);
    }
    snowTidy(cur,E,RW,RH,level>1?8:14);
    const mask=new Uint8Array(W*D),at=(x,y)=>cur[y*RW+x];
    for(let y=0;y<D;y++)for(let x=0;x<W;x++){
      const X=x+M,Y=y+M;
      if(!at(X,Y))continue;
      const up=at(X,Y-1),left=at(X-1,Y),down=at(X,Y+1),right=at(X+1,Y);
      let t=1;
      if(!down||!right)t=2;
      else if((!up&&!left)||(!up&&!at(X-1,Y+1))||(!left&&!at(X+1,Y-1)))t=3;
      mask[y*W+x]=t;
    }
    snowMasks.set(key,mask);return mask;
  }
  function paint(ctx,place,tones,opts={}){
    let [grass,light,shade,earth,edge,chalk]=tones;
    const season=opts.season||'';
    // Settled snow shows all winter, a thicker cover while it falls.
    const snowLevel=opts.snow?2:season==='겨울'?1:0;
    const drift=snowLevel?snowMask(place,snowLevel):null;
    const SNOWC=[SNOW[0],SNOW[1],SNOW_HI];
    const o=origin[place],map=terrain(place),zm=zoneMap(place);
    const image=ctx.createImageData(W,D),data=image.data,cache=new Map();
    const put=(i,hex)=>{let c=cache.get(hex);if(!c){c=rgb(hex);cache.set(hex,c);}data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;};
    const clamp8=n=>n<0?0:n>255?255:n;
    const g0=rgb(mix(grass,grass,0)),l0=rgb(mix(grass,light,.55)),s0=rgb(mix(grass,shade,.55));
    const pale=mix(grass,light,.34),cool=mix(grass,shade,.31),gladeTone=mix(grass,light,.51);
    // The hill is dry ground in steps: warm earth under the grass, a stone face under each ledge.
    const warm=snowLevel?'#c3d0b6':'#c3b27c';
    const riseTone=[mix(grass,warm,.5),mix(light,warm,.6),mix(light,'#dccf9d',.6)];
    const dirt=mix(earth,'#e8b981',.26),dirtDot=mix(earth,'#ae8156',.21),laneBase=mix(earth,'#e6bb85',.24),laneGrass=mix(grass,shade,.25),
      trailBase=mix(earth,'#d6cdb2',.4),trailDot=mix(earth,'#a9a08a',.5),mossBase=mix(shade,'#5f7f66',.45),mossLight=mix(shade,'#8aa58a',.5);
    // The picnic blankets: a rounded rectangle inside the ellipse of its floor, painted over the cloth kind.
    const blankets=pads.filter(e=>e[4]==='cloth'&&e[0]>=o.x&&e[0]<o.x+W&&e[1]>=o.y&&e[1]<o.y+D).map(e=>{
      const ax=Math.round(e[2]*.9),ay=Math.round(e[3]*.86);
      return {left:e[0]-ax,right:e[0]+ax-1,top:e[1]-ay,bottom:e[1]+ay-1};
    });
    const inBlanket=(gx,gy)=>{
      if(!blankets.length)return false;
      const x=gx-o.x,y=gy-o.y;
      if(x<0||y<0||x>=W||y>=D||map[y*W+x]!==T.cloth)return false;
      return blankets.some(b=>gx>=b.left&&gx<=b.right&&gy>=b.top&&gy<=b.bottom);
    };
    const blanketOf=(gx,gy)=>blankets.find(b=>gx>=b.left&&gx<=b.right&&gy>=b.top&&gy<=b.bottom);
    // Stamp anchors, decided once per lattice cell.
    const cells=new Map();
    function cellStamp(cx,cy){
      const key=(cx+2)*4096+cy+2;let s=cells.get(key);if(s!==undefined)return s;
      s=null;
      const h=hash(cx*7+3,cy*13+5),ax=cx*8+1+h%6,ay=cy*8+1+(h>>5)%6;
      const zone=zoneNearest(ax,ay),dense=noise(ax/22,ay/22),mixing=STAMP_MIX[zone],roll=(h>>11)%1000/1000;
      const fits=shape=>STAMP[shape].every(p=>{
        const ix=ax+p[0]-o.x,iy=ay+p[1]-o.y;
        return ix<0||iy<0||ix>=W||iy>=D||map[iy*W+ix]===T.grass;
      });
      if(mixing&&roll<mixing.p*(.25+1.5*dense)){
        const pick=(h>>21)%100/100,kind=mixing.kinds.find(k=>pick<k[1])[0],shape=kind==='clover'&&(h>>6)%5===0?'cloverWhite':kind;
        if(fits(shape))s={ax,ay,shape};
      }else if(season==='가을'&&roll<.11*(.3+1.4*dense)&&fits('litter'))s={ax,ay,shape:'litter'};
      else if(season==='봄'&&roll<.09*(.3+1.4*dense)&&fits('petal'))s={ax,ay,shape:'petal'};
      cells.set(key,s);return s;
    }
    // Colours of each stamp shape, from the grass of this season.
    const clr=hex=>rgb(hex);
    const STAMP_COLORS={
      tuft:[clr(mix(grass,shade,.8)),clr(mix(grass,light,.9)),null],
      clover:[clr(mix(grass,'#5d9a66',.5)),clr(mix(grass,'#a9cf8a',.55)),null],
      cloverWhite:[clr(mix(grass,'#5d9a66',.5)),clr(mix(grass,'#a9cf8a',.55)),clr('#f0ecd9')],
      pebble:[clr('#c9c2ad'),clr('#a39d8a'),clr(mix(grass,'#44563f',.42))],
      litter:[clr(season==='가을'?'#c47a45':'#b39d63'),clr(season==='가을'?'#9d5f3a':'#8d7849'),null],
      petal:[clr('#f3dad6'),clr('#e3bcbd'),null]
    };
    function stampAt(gx,gy){
      const x0=Math.floor((gx-1)/8),x1=Math.floor((gx+1)/8),y0=Math.floor((gy-1)/8),y1=Math.floor((gy+1)/8);
      for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){
        const s=cellStamp(cx,cy);if(!s)continue;
        const dx=gx-s.ax,dy=gy-s.ay;
        for(const p of STAMP[s.shape])if(p[0]===dx&&p[1]===dy){const c=STAMP_COLORS[s.shape][p[2]];if(c)return c;}
      }
      return null;
    }
    const ledgeAt=(x,y)=>y>0&&map[(y-1)*W+x]===T.riseRim?2:y>1&&map[(y-2)*W+x]===T.riseRim?1:0;
    // Tall grass: small tufts on a jittered 5 px lattice, thinning toward the edge of the patch.
    const tallEdge=(gx,gy)=>{let r=9;for(const e of tall)r=Math.min(r,oval(e,gx+.5,gy+.5)+wob(gx+.5,gy+.5)*.05);return r;};
    const tallTuft=[[0,-2,2],[0,-1,0],[0,0,0],[-1,0,1],[1,-1,1]];
    const tallCells=new Map();
    function tallStamp(cx,cy){
      const key=(cx+2)*4096+cy+2;let s=tallCells.get(key);if(s!==undefined)return s;
      const h=hash(cx*11+1,cy*17+9),ax=cx*5+1+h%3,ay=cy*5+2+(h>>4)%3,r=tallEdge(ax,ay);
      s=h%100/100>Math.max(0,(r-.5)*1.7)?{ax,ay}:null;
      tallCells.set(key,s);return s;
    }
    const tallColors=[clr(mix(grass,'#4a7a52',.62)),clr(mix(grass,'#8cb46c',.55)),clr(mix(light,'#fffbe6',.4))];
    function tallAt(gx,gy){
      for(let cy=Math.floor(gy/5);cy<=Math.floor((gy+2)/5);cy++)for(let cx=Math.floor((gx-1)/5);cx<=Math.floor((gx+1)/5);cx++){
        const s=tallStamp(cx,cy);if(!s)continue;
        for(const p of tallTuft)if(gx-s.ax===p[0]&&gy-s.ay===p[1])return tallColors[p[2]];
      }
      return null;
    }
    const putRgb=(i,c)=>{data[i]=clamp8(c[0]);data[i+1]=clamp8(c[1]);data[i+2]=clamp8(c[2]);data[i+3]=255;};
    for(let y=0;y<D;y++)for(let x=0;x<W;x++){
      let k=map[y*W+x];
      const gx=o.x+x,gy=o.y+y,h=hash(gx,gy),left=hash(gx-1,gy),i=(y*W+x)*4,at=(y*W+x)*3;
      let c=grass;
      if(k===T.cloth&&blankets.length){
        const b=blanketOf(gx,gy);
        if(!b){k=T.grass;}
        else{
          // Checks start at the blanket's own corner, so every edge is cut on a whole check.
          const u=gx-b.left,v=gy-b.top,w=b.right-b.left,t=b.bottom-b.top;
          const edgeCell=!inBlanket(gx-1,gy)||!inBlanket(gx+1,gy)||!inBlanket(gx,gy-1)||!inBlanket(gx,gy+1);
          const check=(Math.floor(u/3)+Math.floor(v/3))%2===0?still.clothA:still.clothB,fold=Math.round(w*.64);
          if(edgeCell)c=!inBlanket(gx,gy+1)?still.clothHem:still.clothEdge;
          else if(u+v===fold&&v<=6)c='#f8f0e0';
          else if(u+v===fold+1&&v<=6)c=mix(check,'#8a6a60',.3);
          else if(!inBlanket(gx,gy+2))c=mix(check,'#8a5f58',.16);
          else c=check;
          put(i,c);continue;
        }
      }
      switch(k){
        case T.grass:case T.light:case T.shade:{
          const base=k===T.grass?g0:k===T.light?l0:s0;
          if(drift&&drift[y*W+x]){put(i,SNOWC[drift[y*W+x]-1]);continue;}
          let hex=null,stamp=null;
          if(k===T.grass&&zm.share[y*W+x]>96){
            const mk=zones[zm.dom[y*W+x]].mark;
            if(mk==='dandelion'||mk==='bloom'||mk==='clover'||mk==='moss'||mk==='dune')hex=mark(mk,h,left,gx,gy,season);
          }
          if(k===T.grass&&!hex)stamp=stampAt(gx,gy);
          if(hex)put(i,hex);
          else{
            let r=base[0]+zm.delta[at],g=base[1]+zm.delta[at+1],b=base[2]+zm.delta[at+2];
            if(stamp){r=stamp[0]+zm.delta[at];g=stamp[1]+zm.delta[at+1];b=stamp[2]+zm.delta[at+2];}
            else{
              if(k===T.light&&h%57===0||k===T.shade&&h%63===0){r=g0[0]+zm.delta[at];g=g0[1]+zm.delta[at+1];b=g0[2]+zm.delta[at+2];}
              else if(k===T.grass&&(h%113===0||left%113===0)){const t=h&64?pale:cool,q=cache.get(t)||(cache.set(t,rgb(t)),cache.get(t));r=q[0]+zm.delta[at];g=q[1]+zm.delta[at+1];b=q[2]+zm.delta[at+2];}
              // A soft shadow under the lip of a hill ledge and under a blanket.
              const sh=ledgeAt(x,y);
              if(sh){r*=sh>1?.84:.92;g*=sh>1?.86:.93;b*=sh>1?.88:.94;}
              else if(blankets.length&&(inBlanket(gx,gy-1)||inBlanket(gx,gy-2)||inBlanket(gx-1,gy-1))){const f=inBlanket(gx,gy-1)?.82:.91;r*=f;g*=f;b*=f+.03;}
            }
            data[i]=clamp8(r);data[i+1]=clamp8(g);data[i+2]=clamp8(b);data[i+3]=255;
          }
          continue;
        }
        case T.road:c=h%43===0||left%43===0?chalk:h%131===0?edge:h%37===0?dirtDot:dirt;break;
        case T.edge:c=edge;break;
        case T.step:c=still.step;break;
        case T.cobble:{const row=Math.floor(gy/5),width=8+row%3,u=gx+(row%2)*4;
          c=gy%5===4||u%width===0?still.cobbleJoint:still.cobble[hash(Math.floor(u/width),row)%3];break;}
        case T.inlay:{const row=Math.floor(gy/4),sx=(gx+(row%2)*3)%6;
          c=gy%4===3||sx===0?still.inlayJoint:still.inlay[hash(Math.floor((gx+(row%2)*3)/6),row)%2];break;}
        case T.lane:c=h%43===0?chalk:laneBase;break;
        case T.leaf:c=h%91===0?still.leafA:h%135===0?still.leafB:h%43===0?still.leafC:'#c29c71';break;
        case T.trail:c=h%11===0||left%11===0?trailDot:h%53===0?chalk:trailBase;break;
        case T.sandy:c=h%17===0?still.sandyDot:still.sandy;break;
        case T.flag:{const row=Math.floor(gy/6),sx=(gx+(row%2)*4)%8;
          c=gy%6===5||sx===0?laneGrass:still.flag[hash(Math.floor((gx+(row%2)*4)/8),row)%3];break;}
        case T.moss:c=h%7===0?mossLight:mossBase;break;
        case T.cloth:{const a=(Math.floor(gx/3)+Math.floor(gy/3))%2===0;c=a?still.clothA:still.clothB;break;}
        case T.pave:{const row=Math.floor(gy/8),sx=(gx+(row%2)*5)%11,sy=gy%8;
          c=sx===0||sy===7?still.joint:sy===0?still.paveTop:still.pave[hash(Math.floor((gx+(row%2)*5)/11),row)%3];break;}
        case T.soil:c=gy%4===3?still.soilRow:h%37===0?still.soilRow:still.soil;break;
        case T.water:c=h%67===0||left%67===0||hash(gx-2,gy)%67===0?still.glint:still.water;break;
        case T.deep:c=h%83===0||left%83===0?still.glint:still.deep;break;
        case T.sea:{const d=Math.floor(gy-coastAt(gx));c=d%9===5&&h%4?still.glint:h%211===0?still.spark:d>12?still.deep:still.water;break;}
        case T.far:c=h%97===0||left%97===0?still.water:still.far;break;
        case T.foam:c=still.foam;break;
        case T.rim:c=h%11===0?still.rimShade:still.rim;break;
        case T.rimShade:c=still.rimShade;break;
        case T.wet:c=still.wet;break;
        case T.sand:c=h%223===0?still.shell:h%13===0?still.sandDot:still.sand;break;
        case T.sandEdge:c=h%3===0?grass:still.sandEdge;break;
        case T.plank:c=still.plank;break;
        case T.plankGap:c=still.plankGap;break;
        case T.plankSide:c=still.plankSide;break;
        case T.duff:c=h%19===0||left%19===0?still.duffDot:h%53===0?still.duffDark:still.duff;break;
        case T.glade:
          if(drift&&drift[y*W+x]){c=SNOWC[drift[y*W+x]-1];break;}
          c=h%67===0?pale:gladeTone;break;
        case T.tall:{
          if(drift&&drift[y*W+x]){c=SNOWC[drift[y*W+x]-1];break;}
          const tuft=tallAt(gx,gy);
          if(tuft){putRgb(i,tuft);continue;}
          // Inside the patch the ground is a shade paler than the open grass; the rim fades back to grass.
          const e=tallEdge(gx,gy),base=e<.8?l0:g0;
          putRgb(i,[base[0]+zm.delta[at],base[1]+zm.delta[at+1],base[2]+zm.delta[at+2]]);continue;
        }
        case T.riseRim:{
          // A ledge face: a lit top row, two rows of stone, a dark foot.
          let up=0,down=0;
          while(up<4&&y-up-1>=0&&map[(y-up-1)*W+x]===T.riseRim)up++;
          while(down<4&&y+down+1<D&&map[(y+down+1)*W+x]===T.riseRim)down++;
          c=up===0?still.cliffHi:down===0?still.cliffDark:up===1&&h%3===0?still.cliffHi:h%11===0?still.cliffDark:still.cliff;
          if(snowLevel&&up===0)c=noise(gx/26+4.2,gy/40)>(snowLevel>1?.25:.34)?SNOW[0]:still.cliffHi;
          break;
        }
        default:{
          if(k>=T.rise&&k<T.rise+3){
            if(drift&&drift[y*W+x]){c=SNOWC[drift[y*W+x]-1];break;}
            c=h%37===0?shade:h%71===0?earth:riseTone[k-T.rise];
            // The ground above a ledge catches the light along its edge; below it falls into shadow.
            if(y+1<D&&map[(y+1)*W+x]===T.riseRim)c=mix(c,'#fff6d2',.38);
            else if(ledgeAt(x,y))c=mix(c,'#3d4a35',ledgeAt(x,y)>1?.2:.1);
          }else c=grass;
        }
      }
      put(i,c);
    }
    ctx.putImageData(image,0,0);
    // Baked into each ground tile once. Keep the steps flush with the walkable
    // lane and the planted border under the wall, away from the door hitbox.
    for(const [id,[area,x,y,w,h,turns]] of Object.entries(addresses)){
      if(area!==place)continue;
      const base=y+h,entry=x+Math.round(w*.62),[tx,ty]=turns[0];
      const petal=({miyu:'#b397c2',jadu:'#e2948a',mugi:'#95b174',dori:'#ffd37d',bibi:'#89bcb0'})[id]||'#f2d59f';
      const tuft=snowLevel?'#c6d9d6':season==='가을'?'#bf8d56':'#8fa86d';
      const pixel=(c,a,b,u=1,v=1)=>{ctx.fillStyle=c;ctx.fillRect(a,b,u,v);};
      for(let i=0;i<3;i++){
        const py=base+3+i*3;if(py>ty+1)break;
        const px=Math.round(entry+(tx-entry)*(py-base-2)/(ty-base-2))+(i%2?1:0);
        pixel('#ad936f',px-3,py,6,2);pixel(i%2?'#eed7b5':'#f3e3c4',px-3,py,6);
        pixel('#e4ccaa',px-2,py-1,4);
      }
      for(const offset of [0,5,9,15]){
        const px=x+offset,py=base+1+hash(x+offset,base)%2;
        pixel('#5c654449',px-1,py+1,7,2);
        pixel('#687f59',px,py,6,2);pixel(tuft,px+1,py-2,4,3);
        pixel(snowLevel?'#f9faf0':'#bbcb88',px+1,py-2,3);
        if(offset!==5)pixel(snowLevel?'#e6f1eb':petal,px+2,py-1,2,2);
      }
    }
  }
  // Small hand-made things that the sprite sheet does not hold.
  const SHADOW='#65756550';
  function sideChair(rect,oval,x,y,facing){
    // A chair seen from the side: the back stands on the far side from where it looks.
    const back=facing==='left'?x+11:x+2,seat=x+3;
    oval(SHADOW,x+1,y+13,13,4);
    rect('#795e4a',x+4,y+11,1,6);rect('#795e4a',x+11,y+11,1,6);
    rect('#a98561',seat,y+8,10,3);rect('#ceb18b',seat,y+8,10,1);
    rect('#8b6b54',back,y+1,2,10);rect('#bd9972',back,y+1,1,9);
  }
  function sideBench(rect,oval,x,y,facing,w,snow=0){
    // Seen from the side: a back on one edge, a seat reaching toward what it faces.
    const flip=facing==='left';
    const bar=(from,top,width,h,color)=>rect(color,flip?x+w-from-width:x+from,y+top,width,h);
    oval(SHADOW,x+1,y+17,w-2,5);
    bar(4,16,2,5,'#765d48');bar(w-6,16,2,5,'#765d48');bar(8,15,2,4,'#6b5441');
    bar(2,12,w-4,4,'#98775d');bar(2,12,w-4,1,'#ceb18b');bar(2,15,w-4,1,'#7b6350');
    bar(1,3,3,13,'#8f7053');bar(1,3,1,13,'#c6a27c');bar(2,2,2,1,'#a98561');
    bar(w-8,8,4,2,'#8f7053');bar(w-7,10,1,3,'#765d48');
    for(const a of [5,8,11])bar(a,4,1,8,'#7b6350');
    if(snow){
      bar(2,11,w-4,1,SNOW[0]);bar(2,12,w-4,1,SNOW[0]);bar(3,13,w-6,1,SNOW[1]);
      bar(1,2,3,2,SNOW[0]);bar(1,4,3,1,SNOW[1]);
    }
  }
  // Settled snow on small props: the same two tones as the ground, a thicker cover while it falls.
  const SNOW=['#f1f5f1','#c9d8df'],SNOW_HI='#fbfdfb',SNOW_EDGE='#9db5bf';
  // Snow on the top rows of a round crown, scanned like the oval brush: a cool outline row, then white.
  function frost(rect,x,y,w,h,depth){
    for(let row=0;row<depth;row++){
      const dy=(row+.5)*2/h-1,radius=w*Math.sqrt(1-dy*dy)/2;
      const a=Math.ceil(x+w/2-radius-.5)+(row?1:0),b=Math.ceil(x+w/2+radius-.5)-(row?1:0);
      if(b<=a)continue;
      if(row===depth-1){for(let k=a;k<b;k++)if((k*5+y)%7>1)rect(SNOW[1],k,y+row);}
      else rect(row?SNOW[0]:SNOW[1],a,y+row,b-a,1);
      // A darker cool pixel at both ends keeps the cap readable against settled snow on the ground.
      if(row&&b-a>3){rect(SNOW_EDGE,a,y+row);rect(SNOW_EDGE,b-1,y+row);}
    }
  }
  function draw(ctx,f,world){
    const {rect,oval:o,line}=KkuljamCompanions.pixelBrush(ctx),{x,y}=f;
    const snow=world?.season==='겨울'?(world.weather==='눈'?2:1):0;
    if(f.key==='stoop'){
      rect('#b6a18b',x,y+2,f.width,3);rect('#e5d4b7',x+1,y+2,f.width-2,1);
      rect('#948470',x,y+6,f.width,1);rect('#cfbba0',x+1,y+5,f.width-2,1);
    }else if(f.key==='postArbor'){
      // A single red collection box under a vine trellis. Leave open sky
      // between the uprights so this reads as a public stop, not a doorway.
      const r=(c,u,v,w,h)=>rect(c,x+u,y+v,w,h);
      const timber='#845d46',light='#e4b77e',ink='#84483e';
      o(SHADOW,x+3,y+37,42,7);
      for(const u of [5,37]){
        r(timber,u,7,4,35);r(light,u+1,8,2,31);
        r('#96664a',u-1,37,6,5);r('#cd9460',u-1,37,6,2);
      }
      for(const v of [4,10]){
        r(timber,1,v,44,4);r(light,2,v,42,2);
      }
      for(let u=4;u<44;u+=8){
        r(timber,u,2,4,13);r('#c4925d',u+1,3,2,11);
      }
      const autumn=world.season==='가을',winter=world.season==='겨울';
      for(const [u,v,w] of [[1,7,8],[0,3,14],[6,0,12],[13,3,11],[31,5,11],[37,8,9],[39,13,6]]){
        o(autumn?'#a56742':'#53785a',x+u,y+v,w,7);
        o(autumn?'#db9a51':'#88a768',x+u,y+v,w-1,5);
        o(winter?'#e6ecdc':autumn?'#ffd579':'#bfce7c',x+u+1,y+v,w-3,2);
      }
      if(!winter)for(const [u,v] of [[4,8],[11,4],[17,7],[35,8],[42,13]]){
        r('#ed947d',u,v,3,3);r('#ffebbb',u+1,v,1,2);
      }
      r(timber,20,30,6,12);r(light,21,32,2,9);
      r(timber,16,40,14,3);r('#bc8759',17,40,12,1);
      r(ink,13,21,20,15);r('#bb5041',14,22,18,13);r('#e57052',14,22,15,12);
      r(ink,12,20,22,3);r(ink,14,18,18,2);r(ink,17,17,12,1);
      r('#ee8764',13,20,20,2);r('#faad7f',15,19,15,1);
      r('#773e37',16,24,13,2);r('#ffc391',16,26,13,1);
      r('#fff0cd',18,28,9,5);
      if(snow){r(SNOW[0],17,16,12,2);r(SNOW[0],13,18,20,1);r(SNOW[1],14,19,18,1);}
      line('#c58768',[x+18,y+28,x+22,y+31,x+26,y+28]);
    }else if(f.key==='stump'){
      o('#65756550',x-1,y+8,22,6);o('#846e54',x,y+1,20,13);o('#c7a77b',x,y,20,6);o('#a08a66',x+6,y+1,7,2);rect('#6f5c48',x+3,y+9,1,3);rect('#6f5c48',x+15,y+8,1,4);
    }else if(f.key==='log'){
      o('#65756550',x+1,y+6,21,4);rect('#6f5e4d',x+3,y+2,17,7);rect('#8a735c',x+3,y+2,17,4);rect('#9c8468',x+4,y+2,14,1);
      o('#6f5e4d',x,y+1,7,8);o('#c7a77b',x+1,y+2,5,6);o('#a08a66',x+2,y+4,3,2);rect('#8ea27a',x+9,y+1,6,1);rect('#7d946f',x+13,y+2,3,1);
    }else if(f.key==='scope'){
      o('#65756550',x+1,y+15,12,3);line('#6f6253',[x+3,y+17,x+7,y+8]);line('#6f6253',[x+11,y+17,x+7,y+8]);rect('#806f60',x+6,y+7,2,10);
      line('#5f7a80',[x+1,y+9,x+11,y+3]);line('#789098',[x+1,y+8,x+11,y+2]);line('#9fb4b4',[x+2,y+7,x+10,y+2]);rect('#c3a179',x+11,y+1,2,3);rect('#5f7a80',x,y+8,2,3);
    }else if(f.key==='pump'){
      o('#65756550',x,y+11,12,3);o('#7a6858',x,y+8,12,6);o('#9dc6be',x+2,y+9,8,3);rect('#d0dfcb',x+4,y+10,3,1);
      rect('#5d7379',x+5,y+1,3,9);rect('#86a3a6',x+5,y+1,1,8);rect('#5d7379',x+8,y+4,3,2);line('#806f60',[x+5,y+2,x+1,y]);rect('#c3a179',x,y,2,1);
    }else if(f.key==='boat'){
      o('#6f9596',x,y+6,22,4);o('#7b6350',x,y+1,22,8);o('#a9825f',x+1,y+1,20,6);o('#d0ad82',x+3,y+2,16,3);rect('#8a6b55',x+9,y+2,4,3);rect('#e9dcc0',x+10,y+3,2,1);
    }else if(f.key==='bridgeRail'||f.key==='bridgePosts'){
      const rail=f.key==='bridgeRail';
      if(rail){line('#9f7b59',[x+2,y+2,x+24,y+4,x+47,y+2]);line('#cdab80',[x+2,y+1,x+24,y+3,x+47,y+1]);}
      for(const offset of [1,22,47]){rect('#765d48',x+offset,y,2,rail?7:4);rect('#cbab82',x+offset,y,2,1);}
    }else if(f.key==='tiePost'){
      rect('#896b52',x+1,y,3,10);rect('#c5a177',x,y,5,2);rect('#e5d3ad',x+1,y+3,4,2);
    }else if(f.key==='terraceChair'&&(f.variant==='left'||f.variant==='right')){
      sideChair(rect,o,x,y,f.variant);
    }else if(f.key==='terraceChair'){
      const a=x+3,b=x+f.width-4;
      line('#795e4a',[a,y+4,a+1,y+16]);line('#795e4a',[b,y+4,b-1,y+16]);
      rect('#a98561',a,y+3,b-a+1,4);rect('#ceb18b',a+1,y+3,b-a-1,1);
      o('#876851',a-1,y+9,b-a+3,4);o('#bd9972',a-1,y+8,b-a+3,3);
    }else if(f.key==='bench'){
      sideBench(rect,o,x,y,f.variant,f.width,snow);
    }else if(f.key==='fountain'){
      o(SHADOW,x+1,y+19,28,7);
      o('#9a8d78',x+1,y+11,28,13);o('#d5c9b0',x+1,y+9,28,12);o('#8dbab3',x+4,y+11,22,8);o('#b9d8cf',x+8,y+13,8,2);o('#a2c9c0',x+15,y+16,6,1);
      rect('#a79a83',x+5,y+21,20,2);
      rect('#b9ad97',x+13,y+3,4,10);rect('#e0d5bd',x+13,y+3,1,10);
      o('#c9bda5',x+9,y+2,12,5);o('#9fc8c0',x+11,y+3,8,2);rect('#e0d5bd',x+14,y,2,3);
      for(const [a,b] of [[11,7],[18,7],[9,9],[20,9],[13,10],[17,10]])rect('#d3e8e1',x+a,y+b);
    }else if(f.key==='lamp'){
      o(SHADOW,x+1,y+27,8,3);rect('#86715a',x+3,y+27,4,3);rect('#80634d',x+4,y+10,2,17);
      rect('#b3895f',x+4,y+11,1,15);rect('#8d6952',x+4,y+1,2,2);
      rect('#80644e',x+2,y+3,6,2);rect('#aa825b',x+1,y+4,8,1);
      rect('#927353',x+1,y+5,8,6);rect('#b1c2a4',x+2,y+5,6,5);rect('#e9e3bd',x+3,y+6,2,3);
      if(snow){rect(SNOW[0],x+2,y+2,6,2);rect(SNOW[0],x+4,y+1,2,1);rect(SNOW[1],x+1,y+4,3,1);}
    }else if(f.key==='fenceRow'){
      const w=f.width;
      rect('#7d6851',x,y+3,w,1);rect('#7d6851',x,y+6,w,1);
      for(let a=0;a<w-2;a+=4){rect('#957c61',x+a,y+1,3,8);rect('#d4b88f',x+a,y+1,2,6);rect('#e3cfab',x+a+1,y,1,1);}
      if(snow)for(let a=0;a<w-2;a+=4){rect(SNOW[0],x+a,y,3,2);rect(SNOW[1],x+a,y+2,3,1);}
    }else if(f.key==='planter'){
      o(SHADOW,x,y+9,12,4);rect('#a88164',x+1,y+6,10,6);rect('#c3a17a',x,y+5,12,2);rect('#8b6b54',x+1,y+10,10,2);
      o('#7f966c',x+1,y+1,10,6);o('#9eae76',x+3,y,6,4);
      rect('#e6b6aa',x+2,y+2,2,2);rect('#f0dca0',x+7,y+1,2,2);rect('#d3b4d0',x+9,y+3,2,2);
    }else if(f.key==='hive'){
      o(SHADOW,x,y+13,14,3);rect('#765d48',x+2,y+13,2,3);rect('#765d48',x+10,y+13,2,3);
      rect('#c9a85d',x+1,y+4,12,9);rect('#e0c27b',x+1,y+7,12,1);rect('#e0c27b',x+1,y+10,12,1);
      rect('#8f7053',x,y+2,14,3);rect('#b99a73',x+1,y+1,12,2);rect('#4a3b30',x+6,y+9,3,2);
      if(snow){rect(SNOW[0],x+1,y,12,2);rect(SNOW[1],x+2,y+2,10,1);}
    }else if(f.key==='cairn'){
      o(SHADOW,x,y+9,12,3);o('#a9a28f',x+1,y+7,10,5);o('#bdb6a2',x+3,y+3,7,5);o('#cfc8b4',x+4,y,4,4);rect('#9a9382',x+2,y+10,8,1);
      if(snow){rect(SNOW[0],x+4,y,4,2);rect(SNOW[1],x+3,y+2,5,1);}
    }else if(f.key==='potStack'){
      o(SHADOW,x,y+11,14,3);rect('#b0805f',x+1,y+8,6,6);rect('#a47552',x+7,y+8,6,6);rect('#c08f6a',x+4,y+3,6,6);
      rect('#d0a37b',x+1,y+8,6,1);rect('#d0a37b',x+7,y+8,6,1);rect('#d9b088',x+4,y+3,6,1);
      rect('#7f966c',x+5,y,4,3);rect('#9eae76',x+6,y,2,1);
    }else if(f.key==='barrow'){
      o(SHADOW,x+1,y+12,22,4);rect('#6f5e4d',x+5,y+10,2,6);line('#6f5e4d',[x+1,y+10,x+5,y+8]);
      rect('#a98561',x+2,y+3,16,2);rect('#8f7053',x+3,y+5,14,5);rect('#765d48',x+3,y+9,14,1);
      o('#e6b6aa',x+5,y,4,4);o('#9eae76',x+9,y+1,5,4);o('#f0dca0',x+13,y,3,3);
      o('#4a4239',x+17,y+8,7,7);o('#8f7053',x+19,y+10,3,3);
    }else if(f.key==='crateStack'){
      o(SHADOW,x,y+11,16,3);rect('#a98561',x+1,y+6,8,8);rect('#8f7053',x+8,y+7,7,7);rect('#c6a27c',x+1,y+6,8,1);rect('#c6a27c',x+8,y+7,7,1);
      rect('#765d48',x+1,y+9,8,1);rect('#765d48',x+8,y+10,7,1);rect('#b78e63',x+3,y+1,8,6);rect('#d0ad82',x+3,y+1,8,1);rect('#765d48',x+3,y+4,8,1);
    }else if(f.key==='brookSign'){
      o(SHADOW,x+4,y+25,14,3);o('#a9a28f',x+7,y+25,9,4);rect('#726454',x+10,y+6,3,20);rect('#b39773',x+10,y+9,1,16);
      rect('#776554',x,y+2,19,9);rect('#bb9972',x+1,y+3,17,7);rect('#d7bb91',x+1,y+3,17,1);
      if(snow){rect(SNOW[0],x,y+1,19,2);rect(SNOW[1],x+2,y+3,15,1);}
      rect('#776554',x+19,y+4,1,5);rect('#776554',x+20,y+5,1,3);rect('#776554',x+21,y+6,1,1);
      rect('#f1dbad',x+3,y+5,5,3);rect('#f1dbad',x+8,y+5,1,1);rect('#f1dbad',x+3,y+8,5,1);rect('#6b5a46',x+4,y+5,3,1);
      rect('#e6dcc0',x+11,y+5,5,1);rect('#e6dcc0',x+11,y+7,4,1);
      rect('#776554',x+3,y+12,15,6);rect('#a98561',x+4,y+13,13,4);rect('#776554',x+1,y+14,2,2);rect('#776554',x+2,y+13,1,4);
      rect('#e6dcc0',x+7,y+15,6,1);
    }else if(f.key==='basket'){
      o(SHADOW,x,y+7,12,3);rect('#8f6c4a',x+1,y+4,10,5);rect('#b88d5d',x+1,y+4,10,1);rect('#a07a52',x+2,y+6,8,1);rect('#7b5c40',x+1,y+8,10,1);
      line('#7b5c40',[x+2,y+4,x+3,y+1,x+8,y+1,x+9,y+4]);rect('#c98d82',x+3,y+3,3,2);rect('#efe3cc',x+6,y+3,3,2);
    }else if(f.key==='fruitTree'){
      o(SHADOW,x+3,y+25,16,5);rect('#7d6048',x+9,y+16,4,12);rect('#a0805f',x+9,y+16,1,12);rect('#65503d',x+11,y+19,1,8);
      o('#718a67',x+1,y+3,20,17);o('#7f966c',x+2,y+1,18,15);o('#9eae76',x+5,y,11,8);o('#8fa573',x+13,y+8,7,6);
      if(snow){
        // Bare of fruit in winter: a snow cap on the crown and a few twig ends showing through.
        for(const [a,b] of [[5,7],[13,6],[9,12],[16,12]]){rect('#6d5a49',x+a,y+b,1,2);rect('#6d5a49',x+a+1,y+b+1,1,1);}
        frost(rect,x+2,y+1,18,15,6);frost(rect,x+5,y,11,8,4);
      }else for(const [a,b] of [[5,6],[14,5],[9,11],[17,12],[4,13],[12,15]]){rect('#d98f78',x+a,y+b,3,3);rect('#efb5a0',x+a,y+b,1,1);}
    }else if(f.key==='vegBed'){
      const w=f.width;rect('#7d6851',x,y+13,w,2);rect('#b49b78',x,y+13,w,1);rect('#8e7658',x,y+4,w,9);rect('#a38a69',x,y+4,w,1);
      for(let a=2,n=0;a<w-3;a+=5,n++){
        const leaf=['#7f966c','#9eae76','#6f8a66'][n%3];
        rect('#7a644b',x+a,y+7,3,1);rect(leaf,x+a,y+3,3,4);rect(leaf,x+a+1,y+1,1,3);
        if(n%3===0)rect('#d9928a',x+a,y+7,3,2);else if(n%3===1)rect('#d7a367',x+a,y+7,3,2);
      }
    }else if(f.key==='scarecrow'){
      o(SHADOW,x+1,y+22,12,4);rect('#6f5e4d',x+6,y+8,2,17);rect('#8f7053',x,y+11,14,2);rect('#6f5e4d',x,y+12,14,1);
      rect('#7f9aa0',x+3,y+11,8,8);rect('#a9c0c0',x+3,y+11,8,1);rect('#d9b27c',x+5,y+14,3,3);rect('#c49560',x+5,y+16,3,1);
      o('#4f433a',x+2,y+2,10,9);o('#e3cfa0',x+3,y+3,8,8);rect('#4a3b30',x+5,y+6,1,1);rect('#4a3b30',x+8,y+6,1,1);rect('#a8736a',x+6,y+9,2,1);
      rect('#8f7053',x+1,y+3,12,2);rect('#a98561',x+4,y,6,4);rect('#6f5438',x+4,y+3,6,1);
      rect('#d4b86f',x-1,y+12,2,3);rect('#d4b86f',x+13,y+12,2,3);rect('#d4b86f',x+4,y+19,1,3);rect('#d4b86f',x+9,y+19,1,3);
    }else if(f.key==='laundry'){
      const w=f.width;o(SHADOW,x+1,y+22,w-2,4);
      for(const px of [x+1,x+w-3]){rect('#765d48',px,y+2,2,22);rect('#a98561',px,y+2,1,22);}
      line('#8c8272',[x+2,y+4,x+w/2,y+8,x+w-2,y+4]);
      rect('#c98d82',x+6,y+6,7,9);rect('#e6b6aa',x+6,y+6,7,1);rect('#c98d82',x+4,y+6,2,4);rect('#c98d82',x+13,y+6,2,4);
      rect('#efe3cc',x+17,y+8,6,13);rect('#d8c4a0',x+17,y+19,6,2);rect('#c9bba0',x+19,y+9,1,10);
      rect('#9dc6be',x+26,y+7,6,8);rect('#b9d8cf',x+26,y+7,6,1);
      rect('#d9b27c',x+34,y+6,2,5);rect('#c49560',x+34,y+10,3,2);
    }else if(f.key==='signBoard'){
      o(SHADOW,x,y+13,12,3);line('#6f5e4d',[x+2,y+15,x+4,y+4]);line('#6f5e4d',[x+9,y+15,x+7,y+4]);
      rect('#8f7053',x+1,y+3,10,9);rect('#4d5a54',x+2,y+4,8,7);rect('#f1dbad',x+4,y+6,4,3);rect('#f1dbad',x+8,y+7,1,1);rect('#f1dbad',x+4,y+9,4,1);
    }else if(f.key==='stool'){
      o(SHADOW,x,y+7,10,3);rect('#795e4a',x+2,y+5,1,5);rect('#795e4a',x+7,y+5,1,5);o('#a98561',x+1,y+2,8,4);o('#ceb18b',x+2,y+2,6,2);
    }else if(['workbench','counter','bookRack','seedCart','marketCrate','thread','herbPots'].includes(f.key)){
      const w=f.width,h=f.height;
      if(f.key==='herbPots'){
        for(const d of [0,6]){rect('#a88164',x+d,y+5,5,4);o('#7f966c',x+d,y+1,5,5);rect('#acc298',x+d+2,y,1,3);}
        return;
      }
      rect('#806950',x+2,y+h-6,2,6);rect('#806950',x+w-4,y+h-6,2,6);
      rect('#8f7053',x,y+h-8,w,5);rect('#c6a27c',x,y+h-8,w,1);
      if(f.key==='workbench'){line('#8f7763',[x+3,y+6,x+10,y+3]);rect('#92a4a1',x+8,y+1,4,4);rect('#b78e63',x+15,y+4,5,3);}
      if(f.key==='counter'||f.key==='marketCrate'){for(let d=2;d<w-3;d+=4)o('#c99861',x+d,y+h-11,5,4);rect('#e1be8b',x+4,y+h-11,2,1);}
      if(f.key==='thread'){for(let d=1;d<w-4;d+=4){rect('#ab8276',x+d,y+3,4,8);rect('#e0c5ac',x+d,y+4,4,2);}line('#7c6e62',[x+6,y+3,x+12,y]);}
      if(f.key==='seedCart'){for(const [d,c] of [[1,'#bd8b8f'],[6,'#d1af71'],[10,'#bba7b4']]){rect('#728969',x+d+1,y+2,1,6);o(c,x+d,y,4,3);}}
      if(f.key==='bookRack'){for(const [d,c] of [[1,'#aa8e78'],[5,'#859996'],[9,'#b99488']]){rect(c,x+d,y+2,4,6);rect('#dfcda6',x+d+1,y+3,2,1);}}
    }else if(f.key==='yard'){
      const w=f.who;
      if(w==='mugi'){rect('#b0805f',x,y+5,4,4);rect('#b0805f',x+5,y+6,3,3);o('#7d946f',x-1,y+1,6,5);o('#9eae76',x+4,y+3,5,4);}
      else if(w==='dot'){for(const [a,b,c] of [[0,4,'#9cc0bd'],[4,3,'#bdd2c4'],[7,5,'#86aeb0']]){rect(c,x+a,y+b,2,5-(b-3));rect('#e3ecdf',x+a,y+b,1,1);}}
      else if(w==='bami'){rect('#8a735c',x+1,y+6,7,3);rect('#efe3c6',x,y+3,8,3);rect('#d8c4a0',x,y+5,8,1);rect('#c98f84',x+3,y+4,2,1);}
      else if(w==='podo'){rect('#8c6f8f',x,y+6,8,2);rect('#b98a6a',x+1,y+4,7,2);rect('#7f9a94',x,y+2,8,2);rect('#efe3c6',x+1,y+3,6,1);}
      else if(w==='nabi'){rect('#8a735c',x,y+6,9,3);rect('#c9a57c',x,y+5,9,1);o('#d9b27c',x+1,y+3,3,3);o('#c79a66',x+5,y+3,3,3);}
      else if(w==='tori'){o('#875e43',x,y+5,4,4);o('#a67b4d',x+3,y+4,4,5);o('#875e43',x+6,y+6,3,3);rect('#70513e',x+3,y+4,4,1);}
      else if(w==='nunu'){o('#aebfc7',x,y+4,9,5);o('#d5e0e0',x+1,y+4,7,3);rect('#93a6b1',x+2,y+8,5,1);}
      else if(w==='sori'){o('#e7c3bd',x,y+5,4,4);o('#f3e3d6',x+4,y+6,3,3);rect('#c9a39c',x+1,y+7,2,1);rect('#d8c7a4',x+7,y+5,2,3);}
      else if(w==='dori'){o('#7a8f95',x,y+4,9,5);o('#9dc6be',x+1,y+5,7,3);rect('#efe3c6',x+3,y+3,3,3);rect('#d8c4a0',x+2,y+5,5,1);}
      else if(w==='bibi'){for(const [a,c] of [[0,'#9aa59a'],[3,'#b9c0ae'],[6,'#8fa9a2']])o(c,x+a,y+6,3,3);rect('#7fb39f',x+4,y+4,2,2);}
    }
  }

  window.KkulIsland=Object.freeze({rows,order,width:W,height:D,origin,terrain,kinds:T,dry,passable,clearWalk,stand,path,step,gates,features,district,stations:placeStations,
    arrival:place=>arrivals[place]||[96,128],snow:Object.freeze({body:'#f1f5f1',shade:'#c9d8df',high:'#fbfdfb'}),paint,draw,roads:lanes,coastAt,seats,roadKinds,zones,pads,roomChairs,roomy,stepRoomy});
})();
