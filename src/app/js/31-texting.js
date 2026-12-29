/* ---------- typed sentences: everyday texting lines, easiest first; a new one every 4th card ---------- */
const TXS=[
['好的','OK, sure','好'],['谢谢！','Thanks!','谢谢你|谢谢您|多谢'],['没事','It\'s nothing / I\'m fine','没事儿'],['再见','Bye','拜拜'],['晚安','Good night'],['早上好','Good morning'],['明天见','See you tomorrow'],['在吗？','Are you there?'],['我到了','I\'m here (I\'ve arrived)'],['你在哪儿？','Where are you?','你在哪里'],
['马上到','Almost there','我马上到|马上就到'],['等一下','Wait a moment','等等|等一等'],['我知道了','Got it','知道了'],['没问题','No problem','没有问题'],['不用谢','You\'re welcome','不客气'],['对不起','Sorry'],['没关系','It doesn\'t matter'],['你好吗？','How are you?'],['我很好','I\'m good','我挺好的'],['你呢？','And you?'],
['我也是','Me too','我也一样'],['太好了！','Great!','好极了'],['真的吗？','Really?'],['我不知道','I don\'t know','不知道'],['好久不见！','Long time no see!'],['你吃了吗？','Have you eaten?','你吃饭了吗'],['我吃了','I\'ve eaten','吃了|我吃过了|我吃饭了'],['不行','No, that won\'t work'],['可以吗？','Is that OK?','行吗|好吗'],['都可以','Either is fine','都行'],
['稍等','One moment','稍等一下'],['我看看','Let me have a look','我看一下|让我看看'],['你决定','You decide'],['随便','Whatever, up to you'],['发给我','Send it to me','发我'],['我在家','I\'m at home'],['我在路上','I\'m on my way','在路上'],['我在门口','I\'m at the door'],['你到了吗？','Have you arrived?','到了吗'],['到家了吗？','Are you home yet?','你到家了吗'],
['我到家了','I\'m home','到家了'],['我先走了','I\'m heading off first','我走了'],['我饿了','I\'m hungry'],['我请客','My treat'],['我有点儿累','I\'m a bit tired'],['早点休息','Get to bed early','早点儿休息'],['路上小心','Take care on the way'],['辛苦了','Thanks for your hard work'],['我想你了','I miss you','想你了'],['生日快乐！','Happy birthday!'],
['新年快乐！','Happy New Year!'],['祝你好运','Good luck'],['恭喜！','Congratulations!'],['你说得对','You\'re right'],['我同意','I agree'],['听起来不错','Sounds good'],['就这样吧','Let\'s leave it at that'],['你现在忙吗？','Are you busy now?','你忙吗'],['我在上班','I\'m at work'],['你今天有空吗？','Are you free today?'],
['我明天没空','I\'m not free tomorrow'],['我们几点见？','What time shall we meet?'],['下午三点怎么样？','How about 3 p.m.?'],['你几点到？','What time will you arrive?'],['我晚一点到','I\'ll be a bit late','我会晚一点到'],['你想吃什么？','What do you want to eat?'],['我们去喝咖啡吧','Let\'s go for a coffee'],['周末你想做什么？','What do you want to do this weekend?'],['给我打电话','Give me a call','打电话给我'],['一会儿打给你','I\'ll call you in a bit','一会儿给你打电话|等会儿打给你'],
['我现在不方便说话','I can\'t talk right now'],['我手机快没电了','My phone is almost out of battery','我的手机快没电了'],['不好意思，我迟到了','Sorry, I\'m late'],['你感觉怎么样？','How are you feeling?'],['好点了吗？','Are you feeling better?'],['别担心，我没事','Don\'t worry, I\'m fine'],['不好意思，刚看到','Sorry, I only just saw this'],['我一会儿回复你','I\'ll get back to you in a bit'],['你最近怎么样？','How have you been lately?','最近怎么样'],['我最近挺忙的','I\'ve been pretty busy lately','我最近很忙'],
['我们在哪儿见面？','Where shall we meet?'],['地址发我一下','Send me the address','把地址发给我'],['我已经出发了','I\'ve already set off'],['堵车了，可能要晚二十分钟','There\'s traffic, I might be twenty minutes late'],['你需要我带什么吗？','Do you need me to bring anything?'],['多少钱？我转给你','How much? I\'ll send you the money'],['你能帮我一个忙吗？','Can you do me a favour?','你能帮我个忙吗|你可以帮我一个忙吗'],['我们改天再约吧','Let\'s meet another day','改天再约吧'],['这个周末我有安排了','I already have plans this weekend'],['我很想去，但是我有事','I\'d love to go, but I have something on','我很想去，可是我有事'],
['你先吃吧，不用等我','Go ahead and eat, don\'t wait for me','你先吃，不用等我'],['我把照片发给你','I\'ll send you the photos','我发照片给你'],['你收到了吗？','Did you get it?','收到了吗'],['谢谢你的礼物，我很喜欢','Thanks for the present, I love it'],['有空的话一起吃饭吧','Let\'s eat together when you\'re free'],['今天下雨，记得带伞','It\'s raining today, remember an umbrella'],['我刚才在开会，没看到你的消息','I was in a meeting, I didn\'t see your message'],['我没听懂，你可以再说一遍吗？','I didn\'t understand, can you say it again?'],['你能说慢一点吗？','Can you speak a bit slower?','你可以说慢一点吗'],['我的中文不太好','My Chinese isn\'t very good','我中文不太好'],
['我正在学中文','I\'m learning Chinese','我在学中文'],['祝你一路顺风','Have a good trip']];
const txOn=()=>practice&&drillT?.[0]=='x:';
const txSt=k=>(S.tx||{})[k]||[0,0];
const txOk=k=>txSt(k)[0]>=2;
function txAdd(k,ok){const s=S.tx=S.tx||{};const v=s[k]||[0,0];s[k]=[ok?v[0]+1:0,v[1]+1];saveLocal()}
const txKeys=()=>TXS.map((_,i)=>'x:'+i);
const txDone=()=>txKeys().filter(txOk).length;
const txOf=k=>TXS[+k.slice(2)];
/* Learning: sentences seen but not yet right twice in a row, plus a few known ones; unseen ones come in order. */
function txInit(){const ks=txKeys(),seen=ks.filter(k=>txSt(k)[1]),nw=ks.filter(k=>!txSt(k)[1]);
 const fam=seen.filter(k=>!txOk(k)).concat(shuf(seen.filter(txOk)).slice(0,4));DG={fam:shuf(fam),nw,soon:[],n:0,last:null};if(!fam.length&&!nw.length)DG.fam=shuf(ks)}
function txQuiz(k){const [zh,en,al]=txOf(k);return {mode:'ime',zh,en,tgt:[...zh].filter(ch=>HAN.test(ch)).join(''),alts:al?al.split('|'):[],comp:[],val:'',hint:false,tx:1}}
const txSw=()=>curMode()=='py'?`<span class="seg sm" id="txs"><button data-tx="w" class="${txOn()?'':'on'}">Words</button><button data-tx="s" class="${txOn()?'on':''}">Sentences</button></span>`:'';
/* Typed answers: besides the given sentence, accept common variants (哪里/哪儿, 一点儿/一点), listed alternatives,
   and a time phrase on either side of a pronoun subject (我今天… / 今天我…). Other orders stay wrong: Chinese order carries meaning. */
const hanOnly=x=>[...x].filter(ch=>HAN.test(ch)).join('');
const VNORM=[['哪里','哪儿'],['这里','这儿'],['那里','那儿'],['一点儿','一点'],['有点儿','有点'],['事儿','事'],['一会','一会儿'],['一会儿儿','一会儿']];
const vnorm=x=>VNORM.reduce((a,[f,t])=>a.split(f).join(t),hanOnly(x));
const SUBJ=new Set(['我','你','他','她','它','我们','你们','他们','她们','咱们','大家']);
const TIMEW=new Set(['今天','明天','昨天','后天','现在','最近','周末','这个周末','刚才','一会儿','等会儿','上午','下午','晚上','早上','中午','今年','明年','去年','以后','以前','今晚','明晚','这周','下周','上周','星期天','周日']);
const isTime=t=>TIMEW.has(t)||/^[一二三四五六七八九十两几半0-9]+(点|点钟|号|月|分)?$/.test(t)||/^[点半分号]$/.test(t)||t=='这个';
function timeSwap(zh){const t=seg(hanOnly(zh)).filter(x=>HAN.test(x));const out=[];
 const run=i=>{let j=i;while(j<t.length&&isTime(t[j]))j++;return t.slice(i,j).some(x=>TIMEW.has(x)||/点|号/.test(x))?j:i};
 if(SUBJ.has(t[0])){const j=run(1);if(j>1)out.push([...t.slice(1,j),t[0],...t.slice(j)].join(''))}
 {const j=run(0);if(j>0&&SUBJ.has(t[j]))out.push([t[j],...t.slice(0,j),...t.slice(j+1)].join(''))}
 return out}
function imeVars(q){if(q.vars)return q.vars;const base=[q.zh,...(q.alts||[])];q.vars=[...new Set(base.flatMap(x=>[hanOnly(x),...timeSwap(x)]))];return q.vars}
const imeRight=q=>{const got=vnorm(q.comp.join(''));return !!got&&imeVars(q).some(v=>vnorm(v)==got)};
