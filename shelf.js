const shelf = $('shelf'), navItems=document.querySelectorAll('header nav button');
const shelfUI={level:0,page:1,saved:false};
state.savedStories??=[];
const folded=s=>String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').trim();
const inShelf=b=>b!==lake&&b.type!=='article';
const libraryBooks=()=>[...state.stories.filter(inShelf).reverse(),...shelfStories,starter];
const isSaved=b=>state.savedStories.includes(b.id);
const countHan=b=>b.chapters.reduce((n,c)=>n+(c.zh.match(/\p{Script=Han}/gu)||[]).length,0);
const duration=b=>Math.max(1,Math.ceil(countHan(b)/32));
const levelOf=b=>b.hsk?'HSK '+b.hsk:'Cá nhân';
function enterShelf(){
 if(location.hash!=='#story')location.hash='story';
 switchPage();
}
function leaveShelf(){
 if(location.hash==='#story')history.replaceState(null,'',location.pathname+location.search);
 switchPage();
}
function switchPage(){
 const active=location.hash==='#story';
 shelf.hidden=!active;
 document.body.classList.toggle('in-shelf',active);
 navItems[0].classList.toggle('active',!active);
 navItems[1].classList.toggle('active',active);
 document.title=(active?'Thư viện truyện':'Phòng đọc & Dịch')+' · Chinese Novel Lab';
 if(active){stop();renderShelf()}
 window.scrollTo(0,0);
}
function bookmark(b){
 state.savedStories=isSaved(b)?state.savedStories.filter(id=>id!==b.id):[...state.savedStories,b.id];
 if(save())msg(isSaved(b)?'Đã lưu truyện':'Đã bỏ lưu truyện');
 renderShelf()
}
function preview(b){
 const index=books.indexOf(b),i=state.positions[b.id]||0;
 const hasDraft=i>0||b.chapters.some((c,n)=>state.answers[key(n,b)]?.trim());
 const source=b.url?'<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer" class="origin">Bản gốc · '+esc(b.credit)+' '+shelfIcons.ExternalLink+'</a>':esc(b.credit?'Truyện của 纸间':'Bài do bạn thêm');
 const sample=state.mode==='zh-vi'?b.chapters[0].zh:b.chapters[0].vi;
 dialog(b.title,'<div class="preview">'+(b.cover?'<img src="'+b.cover+'" alt="">':'')+'<strong>'+esc(b.han||'')+'</strong><p>'+esc(levelOf(b))+' · '+countHan(b)+' chữ · '+b.chapters.length+' đoạn · '+duration(b)+' phút</p><div>'+source+'</div><h3>Đọc thử</h3><p class="snippet" lang="'+(state.mode==='zh-vi'?'zh-CN':'vi')+'">'+esc(Array.from(sample).slice(0,170).join(''))+(sample.length>170?'…':'')+'</p><div class="choices"><button class="orange" id="startReading">'+(hasDraft?'Đọc tiếp · Đoạn '+(i+1):'Đọc & Dịch')+icons.ArrowRight+'</button><button id="savePreview"></button></div></div>');
 $('startReading').onclick=()=>selectBook(index);
 const name=()=>$('savePreview').innerHTML=icons.Bookmark+(isSaved(b)?'Đã lưu':'Lưu truyện');
 name();$('savePreview').onclick=()=>{bookmark(b);name()};
}
function card(b){
 const box=document.createElement('div');box.className='shelf-card';
 const art=b.cover||'covers/suzhou.webp';
 box.innerHTML='<button class="story-open" aria-label="Đọc thử '+esc(b.title)+'"><img class="cover" src="'+art+'" alt=""><span class="description"><b>'+esc(b.title)+'</b><span lang="zh-CN">'+esc(b.han||b.chapters[0].zh.slice(0,16))+'</span><span class="byline"><span><img src="covers/books.webp" alt="">'+esc(b.credit||'Của tôi')+'</span><span>'+shelfIcons.Clock3+duration(b)+' phút</span><span class="grade">'+esc(levelOf(b))+'</span><span class="readArrow">'+icons.ArrowRight+'</span></span></span></button><button class="flag" aria-pressed="'+isSaved(b)+'" aria-label="'+(isSaved(b)?'Bỏ lưu ':'Lưu ')+esc(b.title)+'">'+(isSaved(b)?shelfIcons.BookmarkCheck:icons.Bookmark)+'</button>';
 box.querySelector('.story-open').onclick=()=>preview(b);
 box.querySelector('.flag').onclick=()=>bookmark(b);
 return box;
}
function renderShelf(){
 const {level,saved}=shelfUI,q=folded($('searchStory').value),genre=$('genres').value;
 const matches=libraryBooks().filter(b=>(!saved||isSaved(b))&&(!level||(level===7?b.hsk>=7:b.hsk===level))&&(!genre||genre===(b.genre||'Cá nhân'))&&folded([b.title,b.han,b.author,b.credit].join(' ')).includes(q));
 const sort={easy:(a,b)=>(a.hsk||10)-(b.hsk||10),short:(a,b)=>countHan(a)-countHan(b),long:(a,b)=>countHan(b)-countHan(a),name:(a,b)=>a.title.localeCompare(b.title,'vi')}[$('order').value];
 if(sort)matches.sort(sort);
 const pages=Math.max(1,Math.ceil(matches.length/6));
 const page=shelfUI.page=Math.min(pages,shelfUI.page);
 $('favorites').setAttribute('aria-pressed',saved);$('favorites').innerHTML=icons.Bookmark+' Đã lưu ('+state.savedStories.length+')';
 $('levels').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',level===i));
 const grid=$('shelfGrid');grid.replaceChildren(...matches.slice((page-1)*6,page*6).map(card));
 if(!matches.length){
 grid.innerHTML='<div class="shelf-empty"><h3>'+(saved?'Không có truyện đã lưu phù hợp':'Không tìm thấy truyện phù hợp')+'</h3><button>Hiện tất cả truyện</button></div>';
 grid.querySelector('button').onclick=()=>{$('genres').value=$('searchStory').value='';shelfUI.saved=false;shelfUI.level=0;resetShelf()};
 }
 const bar=$('pageBar');bar.replaceChildren();
 function pageButton(label,html,target){const btn=document.createElement('button');btn.innerHTML=html;btn.setAttribute('aria-label',label);btn.disabled=target<1||target>pages;if(page===target)btn.setAttribute('aria-current','page');btn.onclick=()=>{shelfUI.page=target;renderShelf();window.scrollTo(0,0)};bar.append(btn)}
 pageButton('Trang trước',shelfIcons.ChevronLeft,page-1);
 for(let i=Math.max(1,Math.min(page-2,pages-4));i<=Math.min(pages,Math.max(5,page+2));i++)pageButton('Trang '+i,i,i);
 pageButton('Trang tiếp',icons.ChevronRight,page+1);
}
function resetShelf(){shelfUI.page=1;renderShelf()}
$('listIcon').innerHTML=shelfIcons.List;$('glass').innerHTML=shelfIcons.Search;$('dateIcon').innerHTML=shelfIcons.CalendarDays;
$('genres').add(new Option('Thể loại',''));
for(const g of [...new Set([...shelfStories.map(b=>b.genre),'Cá nhân'])])$('genres').add(new Option(g,g));
for(let i=0;i<=7;i++){
 const el=document.createElement('button');el.textContent=i===0?'Tất cả':i===7?'HSK 7–9':'HSK '+i;
 el.onclick=()=>{shelfUI.level=i;resetShelf()};$('levels').append(el)
}
$('searchStory').oninput=$('genres').onchange=$('order').onchange=resetShelf;
$('favorites').onclick=()=>{shelfUI.saved=!shelfUI.saved;resetShelf()};
window.addEventListener('hashchange',switchPage);
switchPage();
