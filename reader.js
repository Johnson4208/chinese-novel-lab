const $=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),pad=n=>String(n).padStart(2,'0');
const state=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
for(const k of ['answers','rich','finished','lex','dates','positions'])state[k]??={};
state.stories??=[];state.mode??='zh-vi';state.pin??=true;state.sound??=true;
const books=[lake,...shelfStories,starter,...newsArticles,...state.stories],today=()=>new Date().toLocaleDateString('sv-SE');
let book=books.find(b=>b.id===state.currentStoryId)||lake,pos=state.positions[book.id]||0,show=false,ch,cn,rate=1,voice=null,timer;
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));return true}catch{msg('Không thể lưu. Hãy sao chép bài trước khi rời trang.');return false}}
function msg(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3200)}
function key(i=pos,b=book){return b.id+':'+i+':'+state.mode}
function paintIcons(el=document){el.querySelectorAll('[data-i]').forEach(e=>{e.insertAdjacentHTML('afterbegin',icons[e.dataset.i]);e.removeAttribute('data-i')})}
function stop(){voice=null;window.speechSynthesis?.cancel();$('play').innerHTML=icons.Play+' Nghe đoạn này'}
function speak(){
 if(voice){stop();return}
 if(!window.speechSynthesis)return msg('Trình duyệt chưa hỗ trợ đọc văn bản.');
 let start=Number($('seek').value);if(start>=ch.zh.length)start=0;
 const u=voice=new SpeechSynthesisUtterance(ch.zh.slice(start));u.lang='zh-CN';u.rate=rate;
 u.onboundary=e=>{if(voice===u)$('seek').value=start+e.charIndex};
 u.onend=u.onerror=e=>{if(voice!==u)return;stop();$('seek').value=0;if(e.type==='error')msg('Không có giọng đọc tiếng Trung khả dụng.')};
 $('play').innerHTML=icons.Pause+' Tạm dừng';speechSynthesis.speak(u)
}
$('seek').onchange=()=>{if(voice){stop();speak()}};
function rateNext(){rate=rate===1?1.25:rate===1.25?.75:1;$('speed').textContent='Tốc độ '+(rate===1?'1.0':rate)+'×';if(voice){stop();speak()}}
function toggle(k){if(k==='sample')show=!show;else state[k]=!state[k];save();source()}
function source(){
 if(!state.sound)stop();
 $('audio').hidden=!cn||!state.sound;$('phon').hidden=!ch.py;
 for(const k of ['pin','sound','sample']){
 let on=k==='sample'?show:state[k];$(k).querySelector('em').textContent=on?'Bật':'Tắt';$(k).setAttribute('aria-pressed',on)}
 $('pin').hidden=!cn||!ch.py;$('sound').hidden=!cn;
 $('reference').textContent=show?(cn?ch.vi:ch.zh):'Bấm để xem sau khi tự dịch.';
 $('reference').onclick=()=>toggle('sample');
 $('text').lang=cn?'zh-CN':'vi';
 $('text').innerHTML=(cn?ch.zh:ch.vi).split('\n').map((line,n)=>{
 let py=ch.py?.split('\n')[n]?.split(' ')||[],j=0,out='';
 for(let i=0;i<line.length;){
 let w=cn?ch.words.findIndex(a=>line.startsWith(a[0],i)):-1,s=w<0?line[i]:ch.words[w][0];
 let html=Array.from(s).map(c=>{let p=/\p{Script=Han}/u.test(c)?py[j++]:null;return cn&&state.pin&&p?'<ruby>'+esc(c)+'<rt aria-hidden="true" data-pinyin="'+esc(p)+'"></rt></ruby>':esc(c)}).join('');
 out+=w<0?html:'<mark tabindex="0" role="button" onclick="if(!event.detail||window.getSelection()?.isCollapsed)defineWord('+w+')" onkeydown="if(event.key===\'Enter\')this.click()" title="'+esc(ch.words[w][2])+'">'+html+'</mark>';i+=s.length
 }return '<p>'+out+'</p>'
 }).join('');
 $('dictionary').innerHTML=(!cn&&!show)?'<button onclick="toggle(\'sample\')">Mở từ vựng và bản mẫu</button>':ch.words.map(([w,p,v,h],i)=>'<button class="word" onclick="remember('+i+')">'+icons[['Flower2','Leaf','Coffee','Mountain'][i%4]]+'<span><b>'+esc(w)+'</b> ('+esc(p)+') · '+esc(v)+(h?'<small>Hán Việt · '+esc(h)+'</small>':'')+'</span>'+icons[state.lex[w]?'Check':'Bookmark']+'</button>').join('')||'Đoạn này chưa có chú giải.';
 $('numbers').textContent='Đoạn '+pad(pos+1)+' / '+pad(book.chapters.length)+'  ·  '+Math.round(100*(pos+1)/book.chapters.length)+'%   ·  '+ch.words.filter(w=>state.lex[w[0]]).length+'/'+ch.words.length+' từ đã lưu';
}
function remember(i){const w=ch.words[i];if(state.lex[w[0]])delete state.lex[w[0]];else state.lex[w[0]]=w;save();source();msg(state.lex[w[0]]?'Đã lưu vào sổ từ vựng':'Đã bỏ lưu từ')}
function defineWord(i){dialog(ch.words[i][0],esc(ch.words[i].slice(1).join(' · '))+'<button onclick="remember('+i+');$(\'modal\').close()">'+(state.lex[ch.words[i][0]]?'Bỏ lưu':'Lưu vào sổ từ vựng')+'</button>')}
function clean(html){let t=document.createElement('template');t.innerHTML=html;function walk(node){return [...node.childNodes].map(n=>{if(n.nodeType===3)return esc(n.data);let tag=n.nodeName.toLowerCase();if(tag==='br')return '<br>';let inner=walk(n);return ['div','p','b','strong','u','i','em'].includes(tag)?'<'+tag+'>'+inner+'</'+tag+'>':inner}).join('')}return walk(t.content)}
function status(){
 const s=$('editor').innerText.trim(),n=cn?(s.match(/\S+/g)||[]).length:Array.from(s.replace(/\s/g,'')).length;
 $('count').textContent=(cn?'Số từ ':'Số chữ ')+n;$('saved').textContent=s?'Đã tự lưu ✓':'Tự động lưu';$('done').classList.toggle('selected',!!state.finished[key()]);$('done').innerHTML=icons.Check+(state.finished[key()]?' Đã dịch xong':' Đánh dấu xong');$('days').innerHTML=icons.Flame+Object.keys(state.dates).length+' ngày'
}
function draft(){let s=$('editor').innerText;state.answers[key()]=s;state.rich[key()]=clean($('editor').innerHTML);if(s.trim())state.dates[today()]=1;else delete state.finished[key()];status();if(!save())$('saved').textContent='Chưa lưu'}
$('editor').oninput=draft;$('editor').onpaste=e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
document.querySelector('.format').onmousedown=e=>e.preventDefault();
function fmt(k){$('editor').focus();document.execCommand(k);draft()}
function go(i){
 if(!book.chapters[i])return;stop();show=false;pos=i;state.currentStoryId=book.id;state.positions[book.id]=i;save();ch=book.chapters[i];cn=state.mode==='zh-vi';const total=book.chapters.length;
 document.body.classList.toggle('reading-paper',book.type==='article'||book===lake);
 $('seek').max=ch.zh.length;$('seek').value=0;
 let category=book===lake||book.type==='article'?'article':'story';
 $('breadcrumb').textContent='Thư viện　›　'+(category==='story'?'Thư viện truyện':'Bài báo miễn phí')+'　›';$('breadcrumb').onclick=()=>openPanel(category);
 $('title').textContent=book.title;$('detail').textContent=(ch.title||'Bài đọc luyện dịch')+'  ·  '+(book.level||'Bài cá nhân');
 $('bar').max=total;$('bar').value=i+1;$('picture').hidden=book!==lake&&!book.cover;
 const photo=book===lake?newsArticles.find(b=>b.id==='news-lotus'):book;
 $('picture').querySelector('img').src=photo.cover||'lake.webp';
 $('picture').querySelector('img').alt=book.cover?book.title:'Sen, thuyền và đình bên Tây Hồ';
 $('picture').querySelector('figcaption').textContent=book.cover?book.title:'Địa danh · Tây Hồ (Hàng Châu)';
 if(photo.photo){
  $('picture').querySelector('img').alt=photo.photo.caption;
  $('picture').querySelector('figcaption').innerHTML=photoCaption(photo.photo);
 }
 if(book.url)$('detail').innerHTML=esc(book.level)+(book.date?' · Biên soạn theo ':' · Phỏng theo ')+'<a class="origin" target="_blank" rel="noopener noreferrer" href="'+esc(book.url)+'">'+esc(book.credit)+' ↗</a>'+(book.date?' · '+book.date.split('-').reverse().join('/'):'');
 $('copyChinese').hidden=!cn;
 $('language').textContent=cn?'Văn bản tiếng Trung':'Văn bản tiếng Việt';$('writing').textContent='Bản dịch tiếng '+(cn?'Việt':'Trung')+' · Đoạn '+pad(i+1);
 $('editor').lang=cn?'vi':'zh-CN';$('editor').innerHTML=clean(state.rich[key()]||esc(state.answers[key()]||''));$('editor').scrollTop=0;
 $('cultureTitle').innerHTML=icons.Leaf+(book===lake?' Ghi chú văn hóa (Tây Hồ)':' Ghi chú đọc');
 $('hintButton').lastChild.textContent=book.type==='article'?'Gợi ý dịch':'Gợi ý văn học';
 $('note').textContent=book.note&&cn?book.note:book.type==='article'?'Xác định sự kiện, địa điểm và thời gian. Giữ nguyên các con số khi dịch.':book===lake?'Đoạn Kiều là cây cầu nổi tiếng bên Tây Hồ, gắn với truyền thuyết Bạch Xà.':'Chú ý cách nhân vật xưng hô và những chi tiết gợi thời gian, địa điểm.';
 $('back').innerHTML=icons.ArrowLeft+' Đoạn trước';$('back').disabled=i===0;$('next').disabled=i+1===total;$('next').innerHTML='Đoạn tiếp '+icons.ArrowRight;
 $('forward').innerHTML=icons.Save+(i+1===total?' Lưu bản dịch':' Lưu & chuyển đoạn →');
 $('dots').innerHTML=book.chapters.map((_,j)=>'<button aria-label="Đoạn '+(j+1)+'" onclick="go('+j+')" class="'+(j===i?'current':'')+'"></button>').join('')+'<br>Đoạn '+pad(i+1)+' / '+pad(total);
 document.body.style.setProperty('--scale',state.scale||1);source();status();document.querySelectorAll('article').forEach(a=>a.scrollTop=0);window.scrollTo(0,0)
}
function finish(){if(!$('editor').innerText.trim())return msg('Hãy viết bản dịch trước.');state.finished[key()]=!state.finished[key()];draft()}
function forward(){if(!$('editor').innerText.trim())return msg('Hãy viết bản dịch trước.');state.finished[key()]=true;draft();if(!save())return;if(pos+1<book.chapters.length)go(pos+1);else msg('Đã lưu đoạn cuối.')}
function complete(){let left=book.chapters.findIndex((_,i)=>!state.answers[key(i)]?.trim());if(left!==-1){go(left);return msg('Hãy dịch đoạn '+(left+1)+' để hoàn thành chương.')}book.chapters.forEach((_,i)=>state.finished[key(i)]=true);save();status();openPanel('stats')}
function dialog(t,html){$('heading').textContent=t;$('panel').innerHTML=html;$('modal').showModal()}
function selectBook(i){if(document.body.classList.contains('in-shelf'))leaveShelf();book=books[i];$('modal').close();go(state.positions[book.id]||0)}
function openPanel(k){
 if(k==='story'||k==='article')return enterShelf(k);
 if(k==='read'&&document.body.classList.contains('in-shelf'))return leaveShelf();
 if(k==='read'||k==='settings')return dialog('Cài đặt đọc','<label>Hướng dịch<select id="direction"><option value="zh-vi">Trung → Việt</option><option value="vi-zh" '+(!cn?'selected':'')+'>Việt → Trung</option></select></label><label>Cỡ chữ<input type="range" min="0.8" max="1.4" step="0.1" value="'+(state.scale||1)+'" id="size"></label><button class="green" onclick="applySettings()">Áp dụng</button>');

 if(k==='words')return dialog('Sổ từ vựng',Object.values(state.lex).map(w=>'<p>'+esc(w.join(' · '))+'</p>').join('')||'Chọn một từ ở cột tra cứu để lưu vào sổ.');
 if(k==='hint')return dialog(book.type==='article'?'Gợi ý dịch':'Gợi ý văn học',cn&&(ch.tip||book.note)?esc(ch.tip||book.note):'Hãy xác định chủ thể và hành động chính trước, sau đó thêm các chi tiết về thời gian và không gian.');
 if(k==='stats')return dialog('Tiến bộ · '+(cn?'Trung → Việt':'Việt → Trung'),books.map(b=>'<p>'+esc(b.title)+' · '+b.chapters.filter((_,i)=>state.finished[key(i,b)]).length+'/'+b.chapters.length+' đoạn hoàn thành</p>').join('')+'<p>'+Object.keys(state.dates).length+' ngày luyện dịch · '+Object.keys(state.lex).length+' từ đã lưu</p>');
 if(k==='news')return dialog('Thông báo',state.finished[key()]?'Bạn đã hoàn thành đoạn này.':state.answers[key()]?.trim()?'Bản dịch đang viết đã được lưu trên trình duyệt này.':'Chưa có thông báo mới.');
 dialog('Thêm truyện / bài báo','<form id="add"><label>Loại bài<select name="type"><option value="story">Truyện</option><option value="article">Bài báo</option></select></label><label>Tiêu đề<input required name="title"></label><label>Tiếng Trung<textarea required name="zh"></textarea></label><label>Tiếng Việt<textarea required name="vi"></textarea></label>Bài thêm chỉ lưu trong trình duyệt này.<button class="orange">Lưu và mở bài</button></form>');
 if(location.hash==='#article')$('add').elements.type.value='article';
 $('add').onsubmit=e=>{e.preventDefault();let d=Object.fromEntries(new FormData(e.target));if(![d.zh,d.vi,d.title].every(x=>x.trim()))return;let b={title:d.title,type:d.type,id:'story-'+Date.now(),chapters:[{zh:d.zh,vi:d.vi,words:[]}]};state.stories.push(b);books.push(b);selectBook(books.length-1)}
}
function applySettings(){state.mode=$('direction').value;state.scale=$('size').value;$('modal').close();go(pos)}
paintIcons();go(pos);


// Only the base characters are text nodes. Keep paragraph breaks in plain-text copies.
const passage = $('text');
document.addEventListener('copy', event => {
 const selection = window.getSelection();
 if (!cn || !event.clipboardData || !selection?.rangeCount || selection.isCollapsed) return;
 const range = selection.getRangeAt(0);
 if (!passage.contains(range.commonAncestorContainer)) return;
 const lines = [];
 for (const paragraph of passage.children) {
   if (!range.intersectsNode(paragraph)) continue;
   const part = document.createRange();
   part.selectNodeContents(paragraph);
   if (paragraph.contains(range.startContainer)) part.setStart(range.startContainer, range.startOffset);
   if (paragraph.contains(range.endContainer)) part.setEnd(range.endContainer, range.endOffset);
   lines.push(part.toString());
 }
 if (lines.length) {
   event.clipboardData.setData('text/plain',lines.join('\n'));
   event.preventDefault();
 }
});
$('copyChinese').onclick = async () => {
 if (!cn) return;
 try {
   await navigator.clipboard.writeText(ch.zh);
   msg('Đã sao chép chữ Hán, không kèm pinyin.');
 } catch {
   const range = document.createRange();
   range.selectNodeContents(passage);
   const selection = window.getSelection();
   selection.removeAllRanges();
   selection.addRange(range);
   msg('Đã chọn đoạn tiếng Trung. Hãy dùng lệnh Sao chép trên thiết bị.');
 }
};

