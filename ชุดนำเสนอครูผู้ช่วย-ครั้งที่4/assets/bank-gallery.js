(() => {
  const kids=window.bankRoster;
  const slides=window.SLIDES_DATA;
  const fmt=n=>n.toLocaleString('th-TH');
  const size=8, pages=Math.ceil(kids.length/size);
  const projects=[
    ['virtue','inno-s3','ธนาคารความดี','คะแนน','คะแนนบวกสะสม'],
    ['waste','inno-s4','ธนาคารขยะ','ชิ้น','วัสดุรีไซเคิลที่รับฝาก'],
    ['savings','impact-savings','ธนาคารพอเพียง','ครั้ง','จำนวนครั้งที่ฝากเงิน']
  ];
  for(const [bank,anchor,title,unit,metric] of projects){
    const index=slides.findIndex(s=>s.key===anchor);
    if(index<0)continue;
    const items=Array.from({length:pages},(_,page)=>{
      const key='school-'+bank+'-'+(page+1);
      return {key,id:key,layout:'bank-gallery',bank,page,title,unit,metric,
        dataTitle:title+' · ทั้งโรงเรียน '+(page+1)+'/'+pages,
        section:'ด้านที่ 2  ·  ผลงานนักเรียนทั้งโรงเรียน',badge:'ข้อมูลสะสมถึง 20 ธ.ค. 2569  ·  02:00 น.',
        notes:title+' แสดง'+metric+' ชุดที่ '+(page+1)+' จาก '+pages+' ขีดหมายถึงไม่มีรายการในช่วงที่สรุป'};
    });
    slides.splice(index+1,0,...items);
  }
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  window.bankGallery=({bank,page,title,unit,metric})=>{
    const start=page*size, group=kids.filter((_,i)=>i%pages===page);
    const total=kids.reduce((sum,k)=>sum+k[bank],0);
    const participants=kids.filter(k=>k[bank]>0).length;
    const marks=Array.from({length:pages},(_,i)=>'<i class="'+(i===page?'current':'')+'"></i>').join('');
    const cards=group.map((k,i)=>{
      const name=escape(k.name), n=k[bank];
      const face=k.photo?'<img src="media/banks/'+k.photo+'" alt="">':'<span class="initial">'+escape(k.name.match(/[ก-ฮ]/)?.[0]||k.name[0])+'</span>';
      return `<article style="--order:${i}"><div class="portrait">${face}</div>
        <div class="student"><small>${escape(k.grade)}</small><strong>${name}</strong></div>
        <div class="amount"><b>${n?fmt(n):'—'}</b> ${n?unit:'ไม่มีรายการ'}</div></article>`;
    }).join('');
    return `<div class="school-bank ${bank}"><header><div><small>${metric}</small><h2>${title}</h2></div>
      <div class="bank-figure"><small>รวมทั้งโรงเรียน</small><b>${fmt(total)}</b> ${unit}</div>
      <div class="bank-figure"><small>นักเรียนที่มีรายการ</small><b>${participants}</b> / ${kids.length} คน</div></header>
      <div class="bank-cards">${cards}</div><footer>นักเรียนทุกระดับชั้น · คนที่ ${start+1}–${start+group.length} จาก ${kids.length} คน
      <div>${marks} ชุด ${page+1} / ${pages}</div></footer></div>`;
  };
})();
