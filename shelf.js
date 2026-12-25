const shelf = $('shelf'), navItems=document.querySelectorAll('header nav button');

const makeFilters=()=>({level:0,page:1,saved:false,query:'',genre:'',order:'recent'});
const filters={article:makeFilters(),story:makeFilters()};
let section='',shelfUI=filters.story;
const press=()=>section==='article';
const dateLabel=b=>b.date.split('-').reverse().join('/');
state.savedStories??=[];
const folded=s=>String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').trim();
const inShelf=b=>b!==lake&&b.type!=='article';
const libraryBooks=()=>press()?[...state.stories.filter(b=>b.type==='article').reverse(),...newsArticles]:[...state.stories.filter(inShelf).reverse(),...shelfStories,starter];
const isSaved=b=>state.savedStories.includes(b.id);
const countHan=b=>b.chapters.reduce((n,c)=>n+(c.zh.match(/\p{Script=Han}/gu)||[]).length,0);
const duration=b=>Math.max(1,Math.ceil(countHan(b)/32));
const levelOf=b=>b.hsk?'HSK '+b.hsk:'Cá nhân';

function enterShelf(key='story'){
 if(location.hash!=='#'+key)location.hash=key;
 else switchPage();
}
function leaveShelf(){
 if(section)history.replaceState(null,'',location.pathname+location.search);
 switchPage();
}
function setupShelf(){
 const news=press(), noun=news?'bài báo':'truyện';
 shelfUI=filters[section];
 shelf.classList.toggle('press',news);
 setupPaper(news);
 $('shelfLogo').hidden=news;
 $('pressLogo').hidden=$('sampleLake').hidden=!news;
 $('shelf-title').textContent=news?'Bài báo miễn phí':'Thư viện truyện';
 $('shelf-title').nextElementSibling.textContent=news?'Tin tiếng Trung theo trình độ HSK · Bản biên soạn để luyện dịch':'Truyện ngắn miễn phí từ nhiều nguồn';
 const search=$('searchStory');
 search.placeholder=news?'Tìm bài báo…':'Tìm tên truyện, tác giả…';
 search.setAttribute('aria-label',search.placeholder);
 search.value=shelfUI.query;
 const genre=$('genres');
 genre.setAttribute('aria-label',news?'Lọc theo chủ đề':'Lọc theo thể loại');
 genre.replaceChildren(new Option(news?'Chủ đề':'Thể loại',''));
 for(const g of new Set([...libraryBooks().map(b=>b.genre||'Cá nhân'),'Cá nhân']))genre.add(new Option(g,g));
 genre.value=shelfUI.genre;
 $('order').value=shelfUI.order;
 shelf.querySelector('.shelf-sub h2').lastChild.textContent=news?'Tin chọn lọc':'Kệ truyện minh họa';
 $('favorites').title='Chỉ hiện '+noun+' đã lưu';
 $('pageBar').setAttribute('aria-label','Trang '+noun);
}
function switchPage(){
 const route=location.hash.slice(1);
 section=Object.hasOwn(filters,route)?route:'';
 const active=!!section;
 shelf.hidden=!active;
 document.body.classList.toggle('in-shelf',active);
 document.body.classList.toggle('paper',press());
 ['','story','article'].forEach((k,i)=>navItems[i].classList.toggle('active',section===k));
 if(active){stop();setupShelf();renderShelf()}
 document.title=(active?$('shelf-title').textContent:'Phòng đọc & Dịch')+' · Chinese Novel Lab';
 window.scrollTo(0,0);
}
$('sampleLake').onclick=()=>selectBook(books.indexOf(lake));
function bookmark(b){
 state.savedStories=isSaved(b)?state.savedStories.filter(id=>id!==b.id):[...state.savedStories,b.id];
 if(save())msg((isSaved(b)?'Đã lưu ':'Đã bỏ lưu ')+(press()?'bài báo':'truyện'));
 renderShelf()
}
function preview(b){
 const index=books.indexOf(b),i=state.positions[b.id]||0;
 const hasDraft=i>0||b.chapters.some((c,n)=>state.answers[key(n,b)]?.trim());
 const source=b.url?'<a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer" class="origin">'+(press()?'Báo gốc · ':'Bản gốc · ')+esc(b.credit)+' '+shelfIcons.ExternalLink+'</a>':esc(b.credit?'Truyện của 纸间':'Bài do bạn thêm');
 const sample=state.mode==='zh-vi'?b.chapters[0].zh:b.chapters[0].vi;
 dialog(b.title,'<div class="preview">'+(b.cover?'<img src="'+b.cover+'" alt="">':'')+'<strong>'+esc(b.han||'')+'</strong><p>'+esc(levelOf(b))+' · '+countHan(b)+' chữ · '+b.chapters.length+' đoạn · '+duration(b)+' phút</p><div>'+source+(b.date?' · '+dateLabel(b)+' · '+esc(b.genre):'')+'</div><h3>Đọc thử</h3><p class="snippet" lang="'+(state.mode==='zh-vi'?'zh-CN':'vi')+'">'+esc(Array.from(sample).slice(0,170).join(''))+(sample.length>170?'…':'')+'</p><div class="choices"><button class="orange" id="startReading">'+(hasDraft?'Đọc tiếp · Đoạn '+(i+1):'Đọc & Dịch')+icons.ArrowRight+'</button><button id="savePreview"></button></div></div>');
 if(b.photo){
  const img=$('panel').querySelector('img');
  img.alt=b.photo.caption;
  img.insertAdjacentHTML('afterend',photoCaption(b.photo));
 }
 $('modal').scrollTop=0;
 $('startReading').onclick=()=>selectBook(index);
 const name=()=>$('savePreview').innerHTML=icons.Bookmark+(isSaved(b)?'Đã lưu':press()?'Lưu bài':'Lưu truyện');
 name();$('savePreview').onclick=()=>{bookmark(b);name()};
}
function card(b){
 const box=document.createElement('div');box.className='shelf-card';
 const art=b.cover||'covers/suzhou.webp';
 box.innerHTML='<button class="story-open" title="'+esc(b.title)+'" aria-label="Đọc thử '+esc(b.title)+'"><img class="cover" src="'+art+'" alt=""><span class="description"><b>'+esc(b.title)+'</b><span lang="zh-CN">'+esc(b.han||b.chapters[0].zh.slice(0,16))+'</span><span class="byline"><span>'+(press()?icons.Newspaper:'<img src="covers/books.webp" alt="">')+esc(b.credit||'Của tôi')+'</span>'+(b.date?'<time datetime="'+b.date+'">'+dateLabel(b)+'</time>':'')+'<span>'+shelfIcons.Clock3+duration(b)+' phút</span><span class="grade">'+esc(levelOf(b))+'</span><span class="readArrow">'+icons.ArrowRight+'</span></span></span></button><button class="flag" aria-pressed="'+isSaved(b)+'" aria-label="'+(isSaved(b)?'Bỏ lưu ':'Lưu ')+esc(b.title)+'">'+(isSaved(b)?shelfIcons.BookmarkCheck:icons.Bookmark)+'</button>';
 box.querySelector('.story-open').onclick=()=>preview(b);
 box.querySelector('.flag').onclick=()=>bookmark(b);
 return box;
}
function renderShelf(){
 const {level,saved}=shelfUI,q=folded($('searchStory').value),genre=$('genres').value;
 const items=libraryBooks();
 const matches=items.filter(b=>(!saved||isSaved(b))&&(!level||(level===7?b.hsk>=7:b.hsk===level))&&(!genre||genre===(b.genre||'Cá nhân'))&&folded([b.title,b.han,b.author,b.credit,b.genre,press()?b.chapters.map(c=>c.zh+' '+c.vi).join(' '):'',b.credit==='新华网'?'Tân Hoa Xã Xinhua':b.credit==='杭州日报'?'Nhật báo Hàng Châu':''].join(' ')).includes(q));
 const sort={easy:(a,b)=>(a.hsk||10)-(b.hsk||10),short:(a,b)=>countHan(a)-countHan(b),long:(a,b)=>countHan(b)-countHan(a),name:(a,b)=>a.title.localeCompare(b.title,'vi')}[$('order').value];
 if(sort)matches.sort(sort);
 const pages=Math.max(1,Math.ceil(matches.length/6));
 const page=shelfUI.page=Math.min(pages,shelfUI.page);
 $('favorites').setAttribute('aria-pressed',saved);$('favorites').innerHTML=icons.Bookmark+' Đã lưu ('+items.filter(isSaved).length+')';
 $('levels').querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',level===i));
 if(press()){renderPaper(matches);return}
 const grid=$('shelfGrid');grid.replaceChildren(...matches.slice((page-1)*6,page*6).map(card));
 if(!matches.length){
 const noun=press()?'bài báo':'truyện';
 grid.innerHTML='<div class="shelf-empty"><h3>Không tìm thấy '+noun+(saved?' đã lưu':'')+' phù hợp</h3><button>Hiện tất cả '+noun+'</button></div>';
 grid.querySelector('button').onclick=()=>{$('genres').value=$('searchStory').value='';shelfUI.saved=false;shelfUI.level=0;resetShelf()};
 }
 const bar=$('pageBar');bar.replaceChildren();
 function pageButton(label,html,target){const btn=document.createElement('button');btn.innerHTML=html;btn.setAttribute('aria-label',label);btn.disabled=target<1||target>pages;if(page===target)btn.setAttribute('aria-current','page');btn.onclick=()=>{shelfUI.page=target;renderShelf();window.scrollTo(0,0)};bar.append(btn)}
 pageButton('Trang trước',shelfIcons.ChevronLeft,page-1);
 for(let i=Math.max(1,Math.min(page-2,pages-4));i<=Math.min(pages,Math.max(5,page+2));i++)pageButton('Trang '+i,i,i);
 pageButton('Trang tiếp',icons.ChevronRight,page+1);
}
function resetShelf(){Object.assign(shelfUI,{page:1,query:$('searchStory').value,genre:$('genres').value,order:$('order').value});renderShelf()}
$('listIcon').innerHTML=shelfIcons.List;$('glass').innerHTML=shelfIcons.Search;$('dateIcon').innerHTML=shelfIcons.CalendarDays;


for(let i=0;i<=7;i++){
 const el=document.createElement('button');el.textContent=i===0?'Tất cả':i===7?'HSK 7–9':'HSK '+i;
 el.onclick=()=>{shelfUI.level=i;resetShelf()};$('levels').append(el)
}
$('searchStory').oninput=$('genres').onchange=$('order').onchange=resetShelf;
$('favorites').onclick=()=>{shelfUI.saved=!shelfUI.saved;resetShelf()};
initPaper();
window.addEventListener('hashchange',switchPage);
switchPage();
