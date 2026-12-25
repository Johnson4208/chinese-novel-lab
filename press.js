// News and fiction share the reader, search input, sort menu and saved IDs.
function photoCaption(photo) {
 const {license,caption,src,name}=photo;
 const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>';
 const licenseLink=license==='pd'?'Phạm vi công cộng':license==='zero'
   ?link('https://creativecommons.org/publicdomain/zero/1.0/','CC0')
   :link('https://creativecommons.org/licenses/'+license+'/','CC '+license.toUpperCase().replace('/',' '));
 return '<span class="photoLine">Ảnh tư liệu · '+esc(caption)+' '+link(src,name)+' · '+licenseLink+'</span>';
}
function initPaper(){
 for(let i=1;i<=7;i++)$('paperLevel').add(new Option(i===7?'HSK 7–9':'HSK '+i,i));
 $('paperLevel').onchange=()=>{shelfUI.level=+$('paperLevel').value;resetShelf()};
 $('credits').onclick=()=>{
  dialog('Nguồn ảnh', '<div class="photoIndex"><p>Ảnh tư liệu từ Wikimedia Commons được thu nhỏ, chuyển sang WebP và cắt theo khung hiển thị. Nhấn tên tác giả để mở ảnh gốc.</p>'+
  newsArticles.map(b=>'<div><b>'+esc(b.title)+'</b>'+photoCaption(b.photo)+'</div>').join('')+'</div>');
  $('modal').scrollTop=0;
 };
}
function setupPaper(active){
 for(const id of ['mast','paperNav','paperFoot'])$(id).hidden=!active;
 const search=shelf.querySelector('.shelf-search'),sort=$('order').parentElement;
 (active?$('paperTools'):shelf.querySelector('.shelf-head')).append(search);
 (active?$('paperTools'):shelf.querySelector('.savedTools')).append($('favorites'));
 (active?$('paperSelects'):shelf.querySelector('.shelf-order')).append(sort);
 if(!active)return;
 const date=new Date();
 $('issueDate').textContent=date.toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'});
 $('issueDate').dateTime=today();
 const topics=['',...new Set(newsArticles.map(b=>b.genre))];
 if(state.stories.some(b=>b.type==='article'))topics.push('Cá nhân');
 $('topics').replaceChildren(...topics.map(topic=>{
   const btn=document.createElement('button');
   btn.textContent=topic||'Trang nhất';
   btn.dataset.topic=topic;
   btn.onclick=()=>{
     if(!topic)resetPaper();
     else {$('genres').value=topic;resetShelf()}
     btn.scrollIntoView({block:'nearest',inline:'nearest'});
   };
   return btn;
 }));
}
function resetPaper(){
 $('searchStory').value=$('genres').value='';
 $('order').value='recent';
 shelfUI.level=0;shelfUI.saved=false;resetShelf();
}
function pressItem(b,kind){
 const box=document.createElement('div');
 box.className='dispatch '+kind+(!b.cover?' plain':'');
 const opener=document.createElement('button');
 opener.className='readItem';
 opener.setAttribute('aria-label','Đọc thử '+b.title);
 const media=b.cover?'<img '+(kind==='brief'?'loading="lazy"':'')+' src="'+esc(b.cover)+'" alt="'+esc('Ảnh tư liệu · '+b.photo.caption)+'">':'';
 const lead=kind==='lead';
 const chinese=b.han?'<span class="subHan" lang="zh-CN">'+esc(b.han)+'</span>':'';
 const topic='<span class="beat">'+esc(b.genre||'Cá nhân')+'</span>';
 const info='<span class="pubInfo">'+(b.date?'<time datetime="'+b.date+'">'+dateLabel(b)+'</time>':'')+
   '<span>'+esc(levelOf(b))+'</span><span>'+duration(b)+' phút</span></span>';
 const credit=lead?'<span class="wire">'+(b.credit==='新华网'?'Tân Hoa Xã':esc(b.credit||''))+'</span>':'';
 const description=lead&&b.photo?.summary?'<span class="standfirst">'+esc(b.photo.summary)+'</span>':'';
 opener.innerHTML=media+'<span class="copy"><span class="kicker">'+topic+credit+'</span><span class="headline">'+esc(b.title)+'</span>'+chinese+description+info+'</span>';
 opener.onclick=()=>preview(b);
 const flag=document.createElement('button');
 flag.className='pressMark';
 flag.setAttribute('aria-label',(isSaved(b)?'Bỏ lưu ':'Lưu ')+b.title);
 flag.setAttribute('aria-pressed',isSaved(b));
 flag.innerHTML=isSaved(b)?shelfIcons.BookmarkCheck:icons.Bookmark;
 flag.onclick=()=>bookmark(b);
 box.append(opener,flag);
 if(lead){const details=document.createElement("div");details.className="leadPhoto";details.innerHTML=photoCaption(b.photo);box.append(details);}
 return box;
}
function renderPaper(matches){
 $('paperLevel').value=shelfUI.level;
 const {genre,query,saved,level,order}=shelfUI;
 const home=!genre&&!query.trim()&&!saved&&!level&&order==='recent';
 for(const btn of $('topics').children)btn.setAttribute('aria-pressed',btn.dataset.topic===genre&&(!!genre||home));
 const grid=$('shelfGrid');
 grid.replaceChildren();
 $('pageBar').replaceChildren();
 const column=(label,kind,items)=>{
   const group=document.createElement('section');
   group.className=kind+'Group';
   if(label){
    const title=document.createElement('h2');
    title.textContent=label;group.append(title);
   }
   for(const b of items)group.append(pressItem(b,kind));
   return group;
 };
 if(home){
  const front=document.createElement('div');
  front.className='front';
  const [lead,ice,air,...others]=newsArticles;
  front.append(column('','lead',[lead]),column('','side',[ice,air]),column('Dòng tin','ticker',others.slice(0,4)));
  grid.append(front,column('Đọc thêm','brief',others.slice(4)));
  const personal=matches.filter(b=>!newsArticles.includes(b));
  if(personal.length)grid.append(column('Bài báo của tôi','brief',personal));
 }else{
  const title=[saved?'Bài đã lưu':'',genre,level?(level===7?'HSK 7–9':'HSK '+level):''].filter(Boolean).join(' · ')||'Kết quả';
  const section=column(title+' ('+matches.length+')','brief',matches);
  const reset=document.createElement('button');
  reset.className='paperReset';reset.textContent='Về trang nhất';reset.onclick=resetPaper;
  section.querySelector('h2').append(reset);
  if(!matches.length)section.insertAdjacentHTML('beforeend','<p class="noNews">'+(saved?'Không có bài đã lưu phù hợp.':'Không có bài phù hợp. Hãy thử một chủ đề hoặc trình độ khác.')+'</p>');
  grid.append(section);
 }
}
