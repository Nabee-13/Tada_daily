/* 기념일: 하루짜리, 기간(행사·여행), 반복(N년/N개월/N일마다)을 정할 수 있어요.
 * 기념일 탭에서 달력으로 보고 추가·수정하고, 달력 위젯의 "+ 기념일"로도 추가해요.
 * 달력 칸·일간 위·주간 요일 칸에도 떠요. "기념일 탭에서만 보기"를 켠 것만 다른 화면에서 빠져요. */
db.annivs=db.annivs||[];db.acats=db.acats||[];   // acats: 기념일 카테고리 [{id,name,color}], 기념일의 cat에 id   // [{id,n,from:"YYYY-MM-DD",to:""|"YYYY-MM-DD",ru:""|"y"|"m"|"d"(반복 단위),rn:간격,only,color}]
// 옛 형식 바꾸기: {y,m,d} → from/to, rep(매년 반복) → ru/rn
db.annivs.forEach(function(a){if(!a.from&&a.m){a.from=a.y+"-"+String(a.m).padStart(2,"0")+"-"+String(a.d).padStart(2,"0");a.to="";delete a.y;delete a.m;delete a.d}
 if(a.ru===undefined){a.ru=a.rep?"y":"";a.rn=1;delete a.rep}});
var DAY_MS=864e5;
function dd(k1,k2){return Math.round((Date.parse(k2)-Date.parse(k1))/DAY_MS)}   // 두 날짜 키 사이의 일수
function annivLen(a){return Math.max(1,dd(a.from,a.to||a.from)+1)}   // 며칠짜리인지
// k번째 반복(0=처음)의 시작 날짜 키. 개월·년은 그 달에 없는 날이면 말일로 맞춘다
function annivStartKey(a,k){var f=a.from.split("-"),rn=Math.max(1,+a.rn||1);if(!k)return a.from;
 if(a.ru==="d")return key(new Date(+f[0],+f[1]-1,+f[2]+k*rn));
 var m0=+f[1]-1+(a.ru==="y"?12:1)*rn*k,yy=+f[0]+Math.floor(m0/12),mm=((m0%12)+12)%12;return key(new Date(yy,mm,Math.min(+f[2],new Date(yy,mm+1,0).getDate())))}
// 날짜 dt 근처의 반복 번호 추정
function annivEst(a,dt){var rn=Math.max(1,+a.rn||1);if(a.ru==="d")return Math.floor(dd(a.from,key(dt))/rn);var f=a.from.split("-"),M=(dt.getFullYear()-+f[0])*12+dt.getMonth()-(+f[1]-1);return Math.floor(M/((a.ru==="y"?12:1)*rn))}
// 기념일 a가 날짜 dt에 걸리면 {i:몇 일째, n:전체 며칠}, 아니면 null
function annivPos(a,dt){var k=key(dt),n=annivLen(a);if(k<a.from)return null;
 if(!a.ru)return k<=addDays(a.from,n-1)?{i:dd(a.from,k)+1,n:n}:null;
 for(var q=annivEst(a,dt);q>=Math.max(0,annivEst(a,dt)-2);q--){var s=annivStartKey(a,q);if(k>=s&&k<=addDays(s,n-1))return{i:dd(s,k)+1,n:n}}
 return null}
// 그 날짜의 기념일 목록. all=true면 "기념일 탭에서만 보기"도 포함
function annivOn(dt,all){return db.annivs.filter(function(a){return(all||!a.only)&&annivPos(a,dt)})}
// 오늘 기준 가장 가까운 기념일 시점: {d:남은 일수, prog:진행 중이거나 오늘} / 지났으면 null
function annivWhen(a){var t=key(new Date()),n=annivLen(a);
 if(!a.ru){var e=addDays(a.from,n-1);return e<t?null:{d:dd(t,a.from),prog:a.from<=t}}
 var est=annivEst(a,new Date());for(var q=Math.max(0,est-2);q<Math.max(est+3,3);q++){var s=annivStartKey(a,q);if(addDays(s,n-1)>=t)return{d:dd(t,s),prog:s<=t}}return null}
function md2(k){return(+k.slice(5,7))+"/"+(+k.slice(8,10))}
// 날짜·반복 설명: "11/24~11/26 · 매년" / "3/1 · 100일마다"
function annivDate(a){var s=md2(a.from)+(a.to&&a.to!==a.from?"~"+md2(a.to):""),rn=+a.rn||1;
 return s+(a.ru?" · "+(rn===1?(a.ru==="y"?"매년":a.ru==="m"?"매월":"매일"):rn+(a.ru==="y"?"년":a.ru==="m"?"개월":"일")+"마다"):"")}

// 기념일 카테고리 한 개 추가/수정 팝업 (c가 null이면 새로). 끝나면 back(새로 만든 카테고리 id)를 부른다
function openAcat(c,back){var ov=$("ov");ov.hidden=false;ov.innerHTML="";var card=el("div","card"),st={color:c?c.color:PAL[0]},nm=el("input"),sw=el("div","sw");nm.placeholder="카테고리 이름 (예: 가족, 여행)";nm.value=c?c.name:"";nm.maxLength=12;
 var draw=function(){sw.innerHTML="";PAL.forEach(function(x){var q=el("span",x===st.color?"on":"");q.style.background=x;q.onclick=function(){st.color=x;draw()};sw.appendChild(q)})};draw();
 var b=el("div","btns"),cc=el("button",null,"취소"),ok=el("button",null,"저장");ok.style.background="var(--ac)";ok.style.color="#fff";cc.onclick=function(){back()};
 ok.onclick=function(){var n=nm.value.trim();if(!n){nm.focus();return}var id=c?c.id:Math.random().toString(36).slice(2);if(c){c.name=n;c.color=st.color}else db.acats.push({id:id,name:n,color:st.color});save();back(id)};
 if(c){var del=el("button","del","삭제");del.onclick=function(){ask("'"+c.name+"' 카테고리를 삭제할까요? 이 카테고리의 기념일은 미분류가 돼요.",function(){db.acats=db.acats.filter(function(q){return q!==c});db.annivs.forEach(function(a){if(a.cat===c.id)a.cat=""});if(aFilt===c.id)aFilt="all";save();back()})};b.appendChild(del)}
 b.append(cc,ok);card.append(el("b",null,c?"카테고리 수정":"카테고리 추가"),nm,el("span","sub","색"),sw,b);ov.appendChild(card);ov.onclick=function(e){if(e.target===ov)ov.hidden=true}}
function acatOf(id){return db.acats.filter(function(c){return c.id===id})[0]||null}
// 카테고리 목록 관리 팝업 (누르면 수정, + 추가)
function openAcatList(){var ov=$("ov");ov.hidden=false;ov.innerHTML="";var card=el("div","card"),back=function(){openAcatList();render()};card.appendChild(el("b",null,"기념일 카테고리"));
 db.acats.forEach(function(c){var r=el("button","arow"),d=el("i");d.style.background=c.color;r.append(d,el("span","an1",c.name),el("span","sub",db.annivs.filter(function(a){return a.cat===c.id}).length+"개"));r.onclick=function(){openAcat(c,back)};card.appendChild(r)});
 if(!db.acats.length)card.appendChild(el("span","sub","아직 없어요."));
 var b=el("div","btns"),ad=el("button",null,"+ 추가"),cl=el("button",null,"닫기");ad.onclick=function(){openAcat(null,back)};cl.onclick=function(){ov.hidden=true};b.append(ad,cl);card.appendChild(b);ov.appendChild(card);ov.onclick=function(e){if(e.target===ov)ov.hidden=true}}

// 기념일 추가/수정 팝업 (a가 null이면 새로 만든다. dk는 새로 만들 때 기본 날짜. pre는 카테고리 추가 후 다시 열 때 입력하던 값)
function openAnniv(a,dk,pre){var ov=$("ov");ov.hidden=false;ov.innerHTML="";var card=el("div","card"),isNew=!a,v=pre||(a?{n:a.n,from:a.from,to:a.to||"",ru:a.ru||"",rn:a.rn||1,only:!!a.only,color:a.color,cat:a.cat||""}:{n:"",from:dk||key(cur),to:"",ru:"y",rn:1,only:false,color:"#e5484d",cat:aFilt!=="all"?aFilt:""}),st={color:v.color};
 var nm=el("input");nm.placeholder="이름 (예: 생일, 제주 여행)";nm.value=v.n;nm.maxLength=20;
 var cr=el("div","row"),cs=el("select"),cn=el("button","sm","＋"),ce=el("button","sm","✎");cn.title="카테고리 추가";ce.title="카테고리 관리";cs.style.flex="1";
 var o0=el("option",null,"카테고리 없음");o0.value="";cs.appendChild(o0);db.acats.forEach(function(c){var o=el("option",null,c.name);o.value=c.id;cs.appendChild(o)});cs.value=v.cat;
 var cur0=function(){return{n:nm.value,from:f.value,to:t.value,ru:un.value,rn:num.value,only:on.checked,color:st.color,cat:cs.value}};
 cn.onclick=function(){var snap=cur0();openAcat(null,function(id){snap.cat=id||snap.cat;if(id){var c=acatOf(id);if(c)snap.color=c.color}openAnniv(a,dk,snap)})};
 ce.onclick=function(){var snap=cur0();openAcatList2(function(){openAnniv(a,dk,snap)})};
 cr.append(cs,cn,ce);
 var f=el("input"),t=el("input");f.type=t.type="date";f.value=v.from;t.value=v.to||"";
 var rl=el("div","row2");rl.append(f,t);
 var rr=el("div","row"),num=el("input"),un=el("select");num.type="number";num.min=1;num.max=999;num.value=v.rn;num.style.flex="0 0 80px";
 [["","반복 안 함"],["y","년마다"],["m","개월마다"],["d","일마다"]].forEach(function(p){var o=el("option",null,p[1]);o.value=p[0];un.appendChild(o)});un.value=v.ru;un.style.flex="1";
 var sh=function(){num.hidden=!un.value};un.onchange=sh;sh();rr.append(num,un);
 var l2=el("label","opt"),on=el("input");on.type="checkbox";on.checked=v.only;l2.append(on,document.createTextNode("기념일 탭에서만 보기 (일간·주간·월간에는 안 떠요)"));
 var sw=el("div","sw"),draw=function(){sw.innerHTML="";PAL.forEach(function(c){var x=el("span",c===st.color?"on":"");x.style.background=c;x.onclick=function(){st.color=c;draw()};sw.appendChild(x)})};draw();
 cs.onchange=function(){var c=acatOf(cs.value);if(c){st.color=c.color;draw()}};   // 카테고리를 고르면 그 색이 기본으로
 var b=el("div","btns"),cc=el("button",null,"취소"),ok=el("button",null,"저장");ok.style.background="var(--ac)";ok.style.color="#fff";
 cc.onclick=function(){ov.hidden=true};
 ok.onclick=function(){var n=nm.value.trim();if(!n){nm.focus();return}if(!f.value){tell("시작 날짜를 골라 주세요.");return}
  if(t.value&&t.value<f.value){tell("종료일이 시작일보다 빨라요.");return}
  var rn=Math.max(1,Math.min(999,Math.round(+num.value||1)));
  var o={id:a?a.id:Math.random().toString(36).slice(2),n:n,from:f.value,to:t.value&&t.value!==f.value?t.value:"",ru:un.value,rn:rn,only:on.checked,color:st.color,cat:cs.value};
  if(a)db.annivs[db.annivs.findIndex(function(q){return q.id===a.id})]=o;else db.annivs.push(o);save();ov.hidden=true;render()};
 b.append(cc);if(!isNew){var del=el("button","del","삭제");del.onclick=function(){ask("'"+a.n+"' 기념일을 삭제할까요?",function(){db.annivs=db.annivs.filter(function(q){return q.id!==a.id});save();ov.hidden=true;render()})};b.prepend(del)}b.append(ok);
 card.append(el("b",null,isNew?"기념일 추가":"기념일 수정"),nm,el("span","sub","카테고리"),cr,el("span","sub","시작일 · 종료일 (하루짜리면 종료일은 비워 두세요)"),rl,el("span","sub","반복 (예: 1년마다, 100일마다, 3개월마다)"),rr,l2,el("span","sub","표시 색"),sw,b);
 ov.appendChild(card);ov.onclick=function(e){if(e.target===ov)ov.hidden=true}}
// 기념일 팝업 안에서 카테고리 관리 → 끝나면 done()으로 돌아간다
function openAcatList2(done){var ov=$("ov");ov.hidden=false;ov.innerHTML="";var card=el("div","card"),again=function(){openAcatList2(done)};card.appendChild(el("b",null,"기념일 카테고리"));
 db.acats.forEach(function(c){var r=el("button","arow"),d=el("i");d.style.background=c.color;r.append(d,el("span","an1",c.name));r.onclick=function(){openAcat(c,again)};card.appendChild(r)});
 var b=el("div","btns"),ad=el("button",null,"+ 추가"),bk=el("button",null,"돌아가기");ad.onclick=function(){openAcat(null,again)};bk.onclick=done;b.append(ad,bk);card.appendChild(b);ov.appendChild(card)}

var anM=null,aFilt="all";   // 이 탭에서 보는 달(1일) / 카테고리 필터("all" 또는 카테고리 id, ""=미분류)
function aVis(a){return aFilt==="all"||(a.cat||"")===aFilt}
// 그 달에 걸리는 기념일(필터 적용): [{a,s:첫 날,e:마지막 날}] (날짜 순)
function annivInMonth(y,m){var last=new Date(y,m+1,0).getDate(),by={};
 for(var d=1;d<=last;d++){annivOn(new Date(y,m,d),true).forEach(function(a){if(!aVis(a))return;var o=by[a.id]||(by[a.id]={a:a,s:d,e:d});o.e=d})}
 return Object.keys(by).map(function(k){return by[k]}).sort(function(x,y){return x.s-y.s})}
function whenTxt(w){return w?(w.prog&&w.d<0?"진행 중":w.d===0?"D-day":"D-"+w.d):"지남"}
// 기념일 탭: 가장 가까운 기념일 한 개, 카테고리 필터, 달력 + 월별 블록, 옆(폰은 달력 아래)에 선택한 달의 목록
function renderAnn(){var b=$("anP");b.innerHTML="";if(!anM)anM=new Date(cur.getFullYear(),cur.getMonth(),1);var y=anM.getFullYear(),mo=anM.getMonth();
 // 가장 가까운 기념일 하나
 var nx0=db.annivs.filter(aVis).map(function(q){return{a:q,w:annivWhen(q)}}).filter(function(q){return q.w}).sort(function(x,y){return x.w.d-y.w.d})[0];
 if(nx0){var nt=el("div","achip",nx0.a.n+" · "+whenTxt(nx0.w)+" ("+annivDate(nx0.a)+")");nt.style.borderColor=nt.style.color=nx0.a.color;nt.style.marginBottom="12px";nt.style.display="inline-block";b.appendChild(nt)}
 // 카테고리 필터
 var fb=el("div","row afl"),mk=function(id,name,color){var c=el("button","chip"+(aFilt===id?" on":""));if(color){var d=el("i");d.style.background=color;c.appendChild(d)}c.appendChild(document.createTextNode(name));c.onclick=function(){aFilt=id;renderAnn()};fb.appendChild(c)};
 mk("all","전체");db.acats.forEach(function(c){mk(c.id,c.name,c.color)});if(db.annivs.some(function(a){return!a.cat})&&db.acats.length)mk("","미분류");
 var mg=el("button","sm","카테고리 관리");mg.onclick=openAcatList;fb.appendChild(mg);b.appendChild(fb);
 // 달력
 var cal=el("div","anc"),hd=el("div","row"),tt=el("b",null,y+"년 "+(mo+1)+"월"),pv=el("button","sm","‹"),nx=el("button","sm","›"),td=el("button","sm","오늘"),ad=el("button","sm","+ 기념일");tt.style.flex="1";
 pv.onclick=function(){anM=new Date(y,mo-1,1);renderAnn()};nx.onclick=function(){anM=new Date(y,mo+1,1);renderAnn()};td.onclick=function(){anM=null;renderAnn()};ad.onclick=function(){openAnniv(null,key(new Date(y,mo,1)))};
 hd.append(tt,td,pv,nx,ad);var g=el("div","mo");DN.forEach(function(n){g.appendChild(el("div","hd",n))});
 calDays(y,mo).forEach(function(cd){var dt=cd.dt,k=key(dt),box=el("div","md"+(cd.out?" out":"")+(k===key(new Date())?" tdy":""));box.appendChild(el("span","n",String(dt.getDate())));
  if(!cd.out)annivOn(dt,true).filter(aVis).forEach(function(a){var p=annivPos(a,dt),s=el("span","an"+(p.n>1?" rg":"")+(a.only?" only":""),a.n);s.style.color=a.color;if(p.n>1)s.style.background=a.color+"26";s.title=a.n+(p.n>1?" ("+p.i+"/"+p.n+"일째)":"");s.onclick=function(e){e.stopPropagation();openAnniv(a)};box.appendChild(s)});
  box.onclick=function(){openAnniv(null,k)};g.appendChild(box)});
 cal.append(hd,g);
 // 선택한 달의 목록 (옆 블록)
 var ls=el("div","ans syncbox"),L=annivInMonth(y,mo);ls.appendChild(el("b",null,(mo+1)+"월 기념일"+(L.length?" ("+L.length+")":"")));
 L.forEach(function(q){var a=q.a,r=el("button","arow"),d=el("i"),c=acatOf(a.cat);d.style.background=a.color;
  var sub=annivDate(a)+(c?" · "+c.name:"")+(a.only?" · 여기서만":"");
  r.append(d,el("span","an1",a.n),el("span","sub",sub),el("span","dd",whenTxt(annivWhen(a))));r.onclick=function(){openAnniv(a)};ls.appendChild(r)});
 if(!L.length)ls.appendChild(el("span","sub","이 달에는 기념일이 없어요. 달력의 빈 칸을 눌러 추가해요."));
 var wrap=el("div","anl");wrap.append(cal,annivMonths(),ls);b.appendChild(wrap)}
// 월별 블록: 1월~12월 12칸, 각 달의 기념일을 나열 (달 이름을 누르면 달력과 목록이 그 달로)
function annivMonths(){var y=anM.getFullYear(),w=el("div","anm syncbox"),hd=el("div","row"),pv=el("button","sm","‹"),nx=el("button","sm","›"),tt=el("b",null,y+"년 월별 기념일"),g=el("div","amg"),nowM=new Date();tt.style.flex="1";
 pv.onclick=function(){anM=new Date(y-1,anM.getMonth(),1);renderAnn()};nx.onclick=function(){anM=new Date(y+1,anM.getMonth(),1);renderAnn()};hd.append(tt,pv,nx);w.appendChild(hd);
 for(var m=0;m<12;m++)(function(m){var L=annivInMonth(y,m),c=el("div","amc"+(nowM.getFullYear()===y&&nowM.getMonth()===m?" now":"")+(anM.getMonth()===m?" sel":"")),h=el("button","amh",(m+1)+"월");
  h.onclick=function(){anM=new Date(y,m,1);renderAnn()};if(L.length){var n=el("span","amn",String(L.length));h.appendChild(n)}c.appendChild(h);
  L.forEach(function(q){var r=el("button","ami"),d=el("i");d.style.background=q.a.color;r.append(d,el("span","amd",q.s===q.e?q.s+"일":q.s+"~"+q.e+"일"),el("span","amt",q.a.n));r.onclick=function(){openAnniv(q.a)};c.appendChild(r)});
  if(!L.length)c.appendChild(el("span","sub","-"));g.appendChild(c)})(m);
 w.appendChild(g);return w}
