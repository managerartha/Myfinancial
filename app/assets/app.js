
/* ===================== DATA (dimuat dari server) ===================== */
const LOGO_D='assets/logo-dark.webp';
let KAS=[],COA=[],TRX=[],TRF=[],PLT=[],INV=[],KW=[],PD=[],PES=[];
const BKAT={komisi:['5-1109','Komisi pemasaran'],perlengkapan:['5-1108','Perlengkapan peserta'],honor:['5-1101','Honor instruktur'],venue:['5-1102','Sewa venue'],konsumsi:['5-1103','Konsumsi peserta'],modul:['5-1104','Modul & ATK'],sertifikat:['5-1105','Sertifikat'],marketing:['5-1106','Marketing pelatihan'],transport:['5-1107','Transport & akomodasi']};
const pad3=n=>String(n).padStart(3,'0');
const paid=x=>x.bayar.filter(b=>b.verif!==false).reduce((s,b)=>s+b.n,0);
const invNoP=x=>'INV/'+x.plt.slice(4)+'/'+pad3(x.no);
/* Invoice peserta: 1 invoice penuh, atau invoice DP + invoice pelunasan. PPh 23 2% dipotong dari tiap invoice. Pembayaran dialokasikan berurutan. */
function pesInvs(x){const f=x.pph23?0.98:1,b=invNoP(x);let rem=paid(x);
 const parts=x.dpInv?[['DP',x.dpInv,b+'-DP'],['Pelunasan',x.harga-x.dpInv,b+'-PL']]:[['Penuh',x.harga,b]];
 return parts.map(([j,g,no],ix)=>{const pot=ix===parts.length-1?(+x.pot||0):0,net=Math.round(g*f)-pot,pd=Math.min(rem,net);rem-=pd;return{no,jenis:j,gross:g,net,pph:g-Math.round(g*f),pot,paid:pd}})}
const netTot=x=>pesInvs(x).reduce((s,i)=>s+i.net,0);
const pesSt=x=>{const p=paid(x);return p>=netTot(x)?'Lunas':p>0?'DP':'Belum bayar'};
const pendVerif=()=>PES.reduce((s,x)=>s+x.bayar.filter(b=>!b.verif).length,0);
function syncPes(){PLT.forEach(p=>{const n=PES.filter(x=>x.plt===p.kode&&!x.batal).length;if(PES.some(x=>x.plt===p.kode))p.peserta=n})}

/* ===================== AKSES PER PERAN ===================== */
const ROLES={
 'Direktur':{nama:'Pak Hendra',views:'*',approve:true,cair:false,kelola:true},
 'General Manager':{nama:'',views:['peserta','referral','pelatihan','margin','rab','persediaan','pengguna'],approve:false,cair:false,kelola:false},
 'Admin Keuangan':{nama:'Dimas',views:'*',approve:false,cair:true,kelola:true}};
let ROLE='';
const MENU=[
 ['Utama',[['dashboard','Ringkasan','']]],
 ['Kas',[['arus-kas','Arus Kas','01'],['transfer','Perpindahan Dana','02'],['coa','Akun COA','03'],['mutasi','Download Mutasi','07'],['kelola-kas','Kelola Kas','']]],
 ['Pelatihan',[['peserta','Peserta & Pembayaran','13'],['referral','Sumber & Referral',''],['pelatihan','Batch, Rekap & Laba Rugi','04·11'],['margin','Margin Pelatihan','12'],['rab','Kalkulator RAB','09'],['persediaan','Persediaan Perlengkapan','']]],
 ['Dokumen',[['invoice','Invoice','05'],['piutang','Piutang',''],['kuitansi','Kuitansi','06'],['pengajuan','Pengajuan Dana','08'],['utang','Utang Vendor','']]],
 ['Laporan',[['laporan','Neraca & Laba Rugi','10']]],
 ['Pengaturan',[['pengguna','Pengguna & Akses',''],['pengaturan','Pengaturan','']]]];
const TITLES={referral:['Sumber & Referral','Siapa yang mendatangkan pemasukan terbanyak, per tahun, bulan, atau batch'],persediaan:['Persediaan Perlengkapan','Beli gelondongan, bebankan ke batch sesuai jumlah yang dipakai'],pengguna:['Pengguna & Akses','Kelola akun, peran, dan password pengguna sistem'],pengaturan:['Pengaturan','Profil perusahaan, saldo awal, dan cadangan data'],utang:['Utang Vendor','Tagihan dari vendor yang harus dibayar'],piutang:['Piutang','Peserta dan perusahaan yang belum melunasi tagihan'],'kelola-kas':['Kelola Kas','Tambah, ubah nama, arsipkan, atau hapus kas'],dashboard:['Ringkasan','Posisi kas dan hal yang perlu ditindaklanjuti'],peserta:['Peserta & Pembayaran','Data peserta per batch, DP, pelunasan, dan bukti transfer'],'arus-kas':['Arus Kas','Semua uang masuk dan keluar dari semua kas, bisa difilter'],transfer:['Perpindahan Dana','Pindah saldo antar kas, otomatis tercatat di kedua sisi'],coa:['Akun COA','Tambah dan atur akun sendiri, plus rekap pergerakan tiap akun di tiap kas'],mutasi:['Download Mutasi','Rekening koran per kas dengan saldo berjalan'],pelatihan:['Batch, Rekap & Laba Rugi Pelatihan','Buat batch baru, lalu pantau pendapatan, biaya, dan laba tiap batch'],margin:['Margin Pelatihan','Per bulan dan per pelatihan'],rab:['Kalkulator RAB','Rencana anggaran biaya, langsung terlihat margin dan titik impas'],invoice:['Invoice','Buat invoice dengan nomor otomatis'],kuitansi:['Kuitansi','Bukti terima pembayaran dengan terbilang otomatis'],pengajuan:['Pengajuan Dana','Ajukan, setujui, lalu cairkan'],laporan:['Neraca & Laba Rugi','Laporan keuangan perusahaan']};
const can=v=>{const r=ROLES[ROLE].views;return r==='*'||r.includes(v)};

/* ===================== UTIL ===================== */
const $=id=>document.getElementById(id);
const rp=n=>(n<0?'−':'')+'Rp '+Math.abs(Math.round(n)).toLocaleString('id-ID');
const nn=n=>n?Math.round(n).toLocaleString('id-ID'):'–';
const jt=n=>(n/1e6).toLocaleString('id-ID',{maximumFractionDigits:1})+' jt';
const pct=(a,b)=>b?(a/b*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'–';
const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const BLNF=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const tg=s=>{const[y,m,d]=s.split('-');return d+' '+BLN[+m-1]+' '+y};
const tgF=s=>{const[y,m,d]=s.split('-');return +d+' '+BLNF[+m-1]+' '+y};
const kasN=id=>esc((KAS.find(k=>k.id===id)||{}).nama||id||'');
const coaN=c=>esc((COA.find(x=>x[0]===c)||[,c])[1]||'');
const pltN=c=>esc((PLT.find(p=>p.kode===c)||{}).nama||'');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let today=new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
function terbilang(n){n=Math.floor(Math.abs(n));const s=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
 const f=n=>n<12?s[n]:n<20?f(n-10)+' belas':n<100?f(Math.floor(n/10))+' puluh '+f(n%10):n<200?'seratus '+f(n-100):n<1000?f(Math.floor(n/100))+' ratus '+f(n%100):
  n<2000?'seribu '+f(n-1000):n<1e6?f(Math.floor(n/1000))+' ribu '+f(n%1000):n<1e9?f(Math.floor(n/1e6))+' juta '+f(n%1e6):f(Math.floor(n/1e9))+' miliar '+f(n%1e9);
 const r=f(n).replace(/\s+/g,' ').trim();return r?r.charAt(0).toUpperCase()+r.slice(1)+' rupiah':'Nol rupiah'}
function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,3200)}
const opt=(v,l,sel)=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(l)}</option>`;
const kasOpts=(sel,all)=>(all?opt('','Semua kas',sel):'')+KAS.filter(k=>!k.arsip||all||k.id===sel).map(k=>opt(k.id,k.nama+(k.arsip?' (arsip)':''),sel)).join('');
const pltOpts=(sel,all)=>(all?opt('',all,sel):'')+PLT.map(p=>opt(p.kode,p.kode+' · '+p.nama,sel)).join('');

/* ===================== LOGIKA INTI ===================== */
function allTrx(){
 const rows=TRX.map(t=>({...t,jenis:t.masuk>0?'masuk':'keluar',_t:t}));
 TRF.forEach(t=>{
  rows.push({tgl:t.tgl,kas:t.dari,coa:KAS.find(k=>k.id===t.ke).coa,ket:'Transfer ke '+kasN(t.ke)+' · '+t.ket,plt:'',masuk:0,keluar:t.n,jenis:'transfer',_f:t});
  rows.push({tgl:t.tgl,kas:t.ke,coa:KAS.find(k=>k.id===t.dari).coa,ket:'Transfer dari '+kasN(t.dari)+' · '+t.ket,plt:'',masuk:t.n,keluar:0,jenis:'transfer',_f:t});
 });
 PES.forEach(x=>{const p=PLT.find(q=>q.kode===x.plt);x.bayar.forEach(b=>{if(b.verif===false)return;
  rows.push({tgl:b.tgl,kas:b.kas,coa:'1-1301',ket:b.jenis+' peserta '+x.nama+' · '+(p?p.nama:''),plt:x.plt,masuk:b.n,keluar:0,jenis:'masuk',_p:x.id})})});
 return rows.sort((a,b)=>a.tgl<b.tgl?-1:a.tgl>b.tgl?1:0);
}
const saldo=(id,upto)=>(+(KAS.find(k=>k.id===id)||{awal:0}).awal||0)+allTrx().filter(t=>t.kas===id&&(!upto||t.tgl<=upto)).reduce((s,t)=>s+t.masuk-t.keluar,0);
const totalKas=()=>KAS.reduce((s,k)=>s+saldo(k.id),0);
const pltPend=p=>pltJalan(p)?batchRevenue(p):0;
const pltBiaya=p=>pltJalan(p)?batchCost(p).total+abatTotal(p.kode):0;

/* ===================== NAV ===================== */
function renderNav(){
 const bd={pengajuan:PD.filter(p=>p.status==='Diajukan').length,peserta:pendVerif(),piutang:piutangRows().filter(r=>r.late>0).length};
 $('nav').innerHTML=MENU.map(([g,items])=>{
  const vis=items.filter(i=>can(i[0]));if(!vis.length)return'';
  return `<div class="grp">${g}</div>`+vis.map(([id,l,n])=>`<a href="#${id}" class="${cur()===id?'on':''}"><span>${l}</span>${bd[id]?`<span class="badge">${bd[id]}</span>`:`<span class="n">${n}</span>`}</a>`).join('');
 }).join('');
}
function cur(){const h=location.hash.slice(1);return TITLES[h]&&can(h)?h:'dashboard'}
function setRole(r){ROLE=r;toast('Sekarang melihat sebagai '+r+'. Menu menyesuaikan hak akses.');render()}
function render(){
 if(!CUR){$('app').hidden=true;$('login').hidden=false;$('login').innerHTML=loginView();return}
 $('app').hidden=false;$('login').hidden=true;toggleMenu(false);
 const v=cur();renderNav();const me=meUser();$('me').innerHTML=`<b>${esc(me.nama)}</b><small>${me.peran}</small>`;
 $('title').textContent=TITLES[v][0];$('subtitle').textContent=TITLES[v][1];
 $('view').innerHTML=VIEWS[v]();
 renderBell();if(v==='invoice')invPreview();if(v==='peserta'){if(lcOpen==='pindah')pmHint(selPes);if(lcOpen==='batal')btHint()}if(v==='pelatihan'&&rsK)rsHint(rsK);if(v==='pengguna')sigInit();if(v==='pelatihan'&&pltOpen)renderCal();if(v==='rab')rabCalc();if(v==='kuitansi')kwPreview();
}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});

/* ===================== VIEWS ===================== */
const VIEWS={};
const F={kas:'',jenis:'',bln:'',plt:'',q:''};
let addOpen=false;

VIEWS.dashboard=()=>{
 const tr=allTrx().filter(t=>t.tgl.startsWith(thisYM())&&t.jenis!=='transfer'),BL=BLN[+thisYM().slice(5)-1];
 const mIn=tr.reduce((s,t)=>s+t.masuk,0),mOut=tr.reduce((s,t)=>s+t.keluar,0);
 const bd=bulanData(),nov=bd[bd.length-1];
 const pend=PD.filter(p=>p.status==='Diajukan'),inv=INV.filter(i=>i.status!=='Lunas');
 return ` <div class="grid g4">
  <div class="card kpi"><span class="l">Total saldo ${KAS.filter(k=>!k.arsip).length} kas</span><span class="v">${rp(totalKas())}</span><span class="d">per ${tg(today)}</span></div>
  <div class="card kpi"><span class="l">Pemasukan ${BL}</span><span class="v in">${rp(mIn)}</span><span class="d">di luar transfer antar kas</span></div>
  <div class="card kpi"><span class="l">Pengeluaran ${BL}</span><span class="v out">${rp(mOut)}</span><span class="d">di luar transfer antar kas</span></div>
  <div class="card kpi"><span class="l">Margin pelatihan ${BL}</span><span class="v">${pct(nov.pend-nov.biaya,nov.pend)}</span><span class="d">laba kotor ${rp(nov.pend-nov.biaya)}</span></div>
 </div>
 ${spendCard()}
 <div class="card"><h2>Saldo per kas <small>klik untuk lihat arus kasnya</small></h2>
  <div class="grid g4">${KAS.filter(k=>!k.arsip).map(k=>`<a class="kas" href="#arus-kas" onclick="F.kas='${k.id}';F.bln=''"><span class="t"><span>${esc(k.nama)}</span><span class="mono">${k.coa}</span></span><span class="v">${rp(saldo(k.id))}</span></a>`).join('')}</div>
 </div>
 <div class="grid g2">
  <div class="card"><h2>Perlu tindakan</h2>
   ${(()=>{const lw=piutangRows().filter(r=>r.late>0);return lw.length?`<div class="pd"><div class="t"><span>${lw.length} tagihan lewat jatuh tempo</span><b class="num">${rp(lw.reduce((s,r)=>s+r.sisa,0))}</b></div><div class="row"><span class="pill p-out">Perlu ditagih</span><a class="btn sm" href="#piutang" onclick="PF={st:'',src:'',plt:'',due:'lewat',q:''}">Buka piutang</a></div></div>`:''})()}
   ${pendVerif()?`<div class="pd"><div class="t"><span>${pendVerif()} bukti transfer peserta menunggu verifikasi</span></div><div class="row"><span class="pill p-warn">Cek mutasi bank</span><a class="btn sm" href="#peserta">Buka</a></div></div>`:''}
   ${pend.map(p=>`<div class="pd"><div class="t"><span><span class="mono mut">${p.no}</span> ${esc(p.judul)}</span><b class="num">${rp(p.n)}</b></div><div class="row"><span class="pill p-warn">Menunggu persetujuan</span><span class="mut" style="font-size:12px">${esc(p.oleh)} · butuh ${tg(p.butuh)}</span><a class="btn sm" href="#pengajuan">Buka</a></div></div>`).join('')}
   ${inv.map(i=>`<div class="pd"><div class="t"><span><span class="mono mut">${i.no}</span> ${esc(i.klien)}</span><b class="num">${rp(invTotal(i))}</b></div><div class="row"><span class="pill p-out">Piutang</span><span class="mut" style="font-size:12px">jatuh tempo ${tg(i.jt)}</span><a class="btn sm" href="#invoice">Buka</a></div></div>`).join('')}
  </div>
  <div class="card"><h2>Pendapatan vs biaya pelatihan <small>6 bulan</small></h2>${barChart(bd)}</div>
 </div>`;
};

VIEWS['arus-kas']=()=>{
 const _all=allTrx(),_sal=new Map();{const run={};let tot=KAS.reduce((s,k)=>s+(+k.awal||0),0);KAS.forEach(k=>run[k.id]=+k.awal||0);_all.forEach(t=>{const d=t.masuk-t.keluar;run[t.kas]=(run[t.kas]||0)+d;tot+=d;_sal.set(t,F.kas?run[t.kas]:tot)})}
 let rows=_all.filter(t=>(!F.kas||t.kas===F.kas)&&(!F.jenis||t.jenis===F.jenis)&&(!F.bln||t.tgl.startsWith(F.bln))&&(!F.plt||t.plt===F.plt)&&(!F.coa||t.coa===F.coa)&&(!F.q||(t.ket+coaN(t.coa)).toLowerCase().includes(F.q.toLowerCase())));
 const sIn=rows.reduce((s,t)=>s+t.masuk,0),sOut=rows.reduce((s,t)=>s+t.keluar,0);
 const jp={masuk:'<span class="pill p-in">Masuk</span>',keluar:'<span class="pill p-out">Keluar</span>',transfer:'<span class="pill p-tr">Transfer</span>'};
 return `<div class="card"><div class="filters">
   <div class="field"><label for="f-kas">Kas</label><select id="f-kas" onchange="F.kas=this.value;render()">${kasOpts(F.kas,1)}</select></div>
   <div class="field"><label for="f-jenis">Jenis</label><select id="f-jenis" onchange="F.jenis=this.value;render()">${opt('','Semua',F.jenis)+opt('masuk','Masuk',F.jenis)+opt('keluar','Keluar',F.jenis)+opt('transfer','Transfer antar kas',F.jenis)}</select></div>
   <div class="field"><label for="f-bln">Periode</label><select id="f-bln" onchange="F.bln=this.value;render()">${opt('','Semua periode',F.bln)+monthOpts(F.bln)}</select></div>
   <div class="field"><label for="f-plt">Pelatihan</label><select id="f-plt" onchange="F.plt=this.value;render()">${pltOpts(F.plt,'Semua pelatihan')}</select></div>
   <div class="field" style="flex:1;min-width:160px"><label for="f-q">Cari keterangan / akun</label><input id="f-q" value="${esc(F.q)}" placeholder="mis. honor, sewa, Kalbe" onchange="F.q=this.value;render()"></div>
   ${ROLES[ROLE].cair?`<button class="btn pri" onclick="addOpen=!addOpen;render()">${addOpen?'Tutup form':'+ Catat transaksi'}</button>`:''}
  </div></div>
  ${addOpen?trxNewForm():''}
  <div class="sum"><span>${rows.length} transaksi</span><span>Masuk <b class="in">${rp(sIn)}</b></span><span>Keluar <b class="out">${rp(sOut)}</b></span><span>Selisih <b>${rp(sIn-sOut)}</b></span></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kas</th><th>Jenis</th><th>Akun</th><th>Keterangan</th><th>Pelatihan</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num" title="${F.kas?'Saldo '+esc(kasN(F.kas))+' setelah transaksi ini':'Total saldo semua kas setelah transaksi ini'}">${F.kas?'Saldo':'Saldo semua kas'}</th><th></th></tr></thead><tbody>
  ${rows.slice().reverse().map(t=>`<tr><td class="num">${tg(t.tgl)}</td><td>${kasN(t.kas)}</td><td>${jp[t.jenis]}</td><td><span class="mono">${t.coa}</span> ${coaN(t.coa)}</td><td style="min-width:220px">${esc(t.ket)}${trxFiles(t)}</td><td class="mono">${t.plt||'–'}</td><td class="num in">${nn(t.masuk)}</td><td class="num out">${nn(t.keluar)}</td><td class="num"><b>${nn(_sal.get(t))}</b></td><td>${trxAct(t)}</td></tr>`).join('')||'<tr><td colspan="10" class="mut">Tidak ada transaksi untuk filter ini.</td></tr>'}
  </tbody></table></div>`;
};
function addTrx(){
 const n=parseInt(($('n-n').value||'').replace(/\D/g,''))||0,ket=$('n-ket').value.trim();
 if(!n||!ket){$('n-err').textContent='Isi nominal dan keterangan dulu.';return}
 {const le=lockErr($('n-tgl').value);if(le){$('n-err').textContent=le;return}}
 const j=$('n-jenis').value,kas=$('n-kas').value;
 if(j==='keluar'&&saldo(kas)<n){$('n-err').textContent='Saldo '+kasN(kas)+' tidak cukup ('+rp(saldo(kas))+').';return}
 TRX.push({tgl:$('n-tgl').value,kas,coa:$('n-coa').value,ket,plt:$('n-plt').value,masuk:j==='masuk'?n:0,keluar:j==='keluar'?n:0});
 addOpen=false;toast('Transaksi tersimpan. Saldo '+kasN(kas)+' sekarang '+rp(saldo(kas))+'.');render();
}

VIEWS.transfer=()=>`<div class="split">
 <div class="card"><h2>Pindahkan dana</h2>${ROLES[ROLE].cair?'':'<p class="note">Perpindahan dana diinput oleh Admin Keuangan.</p>'}<div class="form" ${ROLES[ROLE].cair?'':'hidden'}>
  <div class="field"><label for="t-dari">Dari kas</label><select id="t-dari" onchange="trfHint()">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select></div>
  <div class="field"><label for="t-ke">Ke kas</label><select id="t-ke" onchange="trfHint()">${kasOpts((KAS.filter(k=>!k.arsip)[1]||{}).id)}</select></div>
  <div class="field"><label for="t-n">Nominal (Rp)</label><input id="t-n" inputmode="numeric" placeholder="0" oninput="trfHint()"></div>
  <div class="field"><label for="t-tgl">Tanggal</label><input type="date" id="t-tgl" value="${today}"></div>
  <div class="field full"><label for="t-ket">Keterangan</label><input id="t-ket" placeholder="mis. Isi kas pelatihan Desember"></div>
  <div class="full note" id="t-hint"></div>
  <div class="full row"><button class="btn pri" onclick="doTrf()">Pindahkan</button><span class="err" id="t-err"></span></div>
 </div></div>
 <div class="card"><h2>Riwayat perpindahan dana <small>${TRF.length} transaksi</small></h2>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Dari</th><th>Ke</th><th>Keterangan</th><th class="num">Nominal</th></tr></thead><tbody>
  ${TRF.slice().sort((a,b)=>a.tgl<b.tgl?1:-1).map(t=>`<tr${t.id===trfEd?' class="sel"':''}><td class="num">${tg(t.tgl)}</td><td>${kasN(t.dari)}</td><td>${kasN(t.ke)}</td><td>${esc(t.ket)}</td><td class="num">${nn(t.n)}${ROLES[ROLE].cair&&!lockErr(t.tgl)?`<div><button class="btn sm" style="margin-top:4px" onclick="trfEd='${t.id}';trxEd=null;render();window.scrollTo(0,0)">Ubah</button></div>`:''}</td></tr>`).join('')}
  </tbody></table></div></div></div>
 <div class="note">Setiap perpindahan dana dicatat sebagai dua baris di Arus Kas (keluar di kas asal, masuk di kas tujuan) dan tidak dihitung sebagai pendapatan atau biaya.</div>`;
function trfHint(){if(!$('t-dari'))return;const d=$('t-dari').value,k=$('t-ke').value,n=parseInt(($('t-n').value||'').replace(/\D/g,''))||0;
 $('t-hint').innerHTML=`Saldo ${kasN(d)}: <b>${rp(saldo(d))}</b> → <b>${rp(saldo(d)-n)}</b><br>Saldo ${kasN(k)}: <b>${rp(saldo(k))}</b> → <b>${rp(saldo(k)+n)}</b>`}
function doTrf(){const d=$('t-dari').value,k=$('t-ke').value,n=parseInt(($('t-n').value||'').replace(/\D/g,''))||0;{const le=lockErr($('t-tgl').value);if(le){$('t-err').textContent=le;return}}
 if(d===k){$('t-err').textContent='Kas asal dan tujuan tidak boleh sama.';return}
 if(!n){$('t-err').textContent='Isi nominal dulu.';return}
 if(saldo(d)<n){$('t-err').textContent='Saldo '+kasN(d)+' tidak cukup.';return}
 TRF.push({tgl:$('t-tgl').value,dari:d,ke:k,n,ket:$('t-ket').value||'Perpindahan dana'});toast('Dana '+rp(n)+' dipindahkan dari '+kasN(d)+' ke '+kasN(k)+'.');render();trfHint()}
const _tr=VIEWS.transfer;VIEWS.transfer=()=>{setTimeout(trfHint);return _tr()};

let coaBln='';
VIEWS.coa=()=>{
 const rows=allTrx().filter(t=>!coaBln||t.tgl.startsWith(coaBln));
 const codes=[...new Set(rows.map(t=>t.coa))].sort();
 const cell=(c,k)=>rows.filter(t=>t.coa===c&&t.kas===k).reduce((s,t)=>s+t.masuk-t.keluar,0);
 return `${coaManage()}<div class="card"><h2>Rekap COA per kas <small>angka = masuk − keluar pada periode</small></h2>
  <div class="filters" style="margin-bottom:12px"><div class="field"><label for="c-bln">Periode</label><select id="c-bln" onchange="coaBln=this.value;render()">${opt('','Semua periode',coaBln)+monthOpts(coaBln)}</select></div></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Akun</th>${KAS.map(k=>`<th class="num">${k.nama.replace('Bank ','')}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
  ${codes.map(c=>{const vals=KAS.map(k=>cell(c,k.id)),tot=vals.reduce((a,b)=>a+b,0);
   return `<tr><td style="white-space:nowrap"><span class="mono">${c}</span> ${coaN(c)}</td>${vals.map((v,i)=>`<td class="num ${v>0?'in':v<0?'out':'mut'}">${v?`<a href="javascript:void 0" class="bb-link" style="color:inherit" onclick="F.kas='${KAS[i].id}';F.coa='${c}';F.bln=coaBln;F.jenis='';F.plt='';F.q='';location.hash='arus-kas'">${nn(Math.abs(v))+(v<0?' (−)':'')}</a>`:'–'}</td>`).join('')}<td class="num"><b><a href="javascript:void 0" class="bb-link" style="color:inherit" onclick="F.kas='';F.coa='${c}';F.bln=coaBln;F.jenis='';F.plt='';F.q='';location.hash='arus-kas'">${rp(tot)}</a></b></td></tr>`}).join('')}
  </tbody></table></div><p class="mut" style="font-size:12.5px;margin:10px 0 0">Klik angka untuk melihat rincian transaksinya di Arus Kas.</p></div>
`;
};

const M={kas:'',dari:'',sd:''};
VIEWS.mutasi=()=>{
 const prev=new Date(M.dari);prev.setDate(prev.getDate()-1);const pv=prev.toISOString().slice(0,10);
 const awal=saldo(M.kas,pv);let run=awal;
 const rows=allTrx().filter(t=>t.kas===M.kas&&t.tgl>=M.dari&&t.tgl<=M.sd);
 const sIn=rows.reduce((s,t)=>s+t.masuk,0),sOut=rows.reduce((s,t)=>s+t.keluar,0);
 return `<div class="card"><div class="filters">
  <div class="field"><label for="m-kas">Kas</label><select id="m-kas" onchange="M.kas=this.value;render()">${kasOpts(M.kas)}</select></div>
  <div class="field"><label for="m-dari">Dari</label><input type="date" id="m-dari" value="${M.dari}" onchange="M.dari=this.value;render()"></div>
  <div class="field"><label for="m-sd">Sampai</label><input type="date" id="m-sd" value="${M.sd}" onchange="M.sd=this.value;render()"></div>
  <div class="row" style="margin-left:auto"><button class="btn" onclick="dl('Excel (.xlsx)')">Unduh Excel</button><button class="btn" onclick="dl('PDF')">Unduh PDF</button><button class="btn" onclick="dl('CSV')">Unduh CSV</button></div>
 </div></div>
 <div class="grid g4"><div class="card kpi"><span class="l">Saldo awal</span><span class="v">${rp(awal)}</span></div><div class="card kpi"><span class="l">Total masuk</span><span class="v in">${rp(sIn)}</span></div><div class="card kpi"><span class="l">Total keluar</span><span class="v out">${rp(sOut)}</span></div><div class="card kpi"><span class="l">Saldo akhir</span><span class="v">${rp(awal+sIn-sOut)}</span></div></div>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Akun</th><th class="num">Debit (masuk)</th><th class="num">Kredit (keluar)</th><th class="num">Saldo</th></tr></thead><tbody>
 <tr><td class="num">${tg(M.dari)}</td><td><b>Saldo awal</b></td><td></td><td></td><td></td><td class="num"><b>${nn(awal)}</b></td></tr>
 ${rows.map(t=>{run+=t.masuk-t.keluar;return `<tr><td class="num">${tg(t.tgl)}</td><td style="min-width:220px">${esc(t.ket)}</td><td class="mono">${t.coa}</td><td class="num in">${nn(t.masuk)}</td><td class="num out">${nn(t.keluar)}</td><td class="num">${nn(run)}</td></tr>`}).join('')}
 </tbody><tfoot><tr><td colspan="3">Saldo akhir ${tg(M.sd)}</td><td class="num">${nn(sIn)}</td><td class="num">${nn(sOut)}</td><td class="num">${nn(awal+sIn-sOut)}</td></tr></tfoot></table></div>`;
};
function dl(f){toast('Di versi final tombol ini mengunduh mutasi '+kasN(M.kas)+' sebagai '+f+'. Di prototipe unduhan belum aktif.')}

let selPlt='',pF={bln:'',tipe:'',th:'',q:''};
const stPill={Selesai:'p-acc',Berjalan:'p-warn',Persiapan:'p-mut'};
VIEWS.pelatihan=()=>{
 const ps=PLT.filter(p=>(!pF.bln||shareIn(p,pF.bln)>0)&&(!pF.tipe||p.tipe===pF.tipe)&&(!pF.th||(p.mulai||p.bln).startsWith(pF.th))&&(!pF.q||(p.kode+' '+p.nama+' '+PES.filter(x=>x.plt===p.kode).map(x=>x.nama).join(' ')).toLowerCase().includes(pF.q.toLowerCase())));
 const tp=ps.reduce((s,p)=>s+pltPend(p),0),tb=ps.reduce((s,p)=>s+pltBiaya(p),0),tpes=ps.reduce((s,p)=>s+p.peserta,0);
 const p=PLT.find(x=>x.kode===selPlt);const pend=pltPend(p),bi=pltBiaya(p),lb=pend-bi;
 const linked=allTrx().filter(t=>t.plt===p.kode);
 return `<div class="card"><div class="filters">
  <div class="field"><label for="p-bln">Bulan</label><select id="p-bln" onchange="pF.bln=this.value;render()">${opt('','Semua',pF.bln)+[...new Set(PLT.flatMap(pltMonths))].sort().map(b=>opt(b,BLNF[+b.slice(5)-1]+' '+b.slice(0,4),pF.bln)).join('')}</select></div>
  <div class="field"><label for="p-th">Tahun</label><select id="p-th" onchange="pF.th=this.value;render()">${opt('','Semua',pF.th)+[...new Set(PLT.map(p=>(p.mulai||p.bln).slice(0,4)))].sort().reverse().map(t=>opt(t,t,pF.th)).join('')}</select></div>
  <div class="field" style="min-width:150px"><label for="p-q">Cari batch / peserta</label><input id="p-q" value="${esc(pF.q)}" placeholder="nama batch, kode, atau nama peserta" onchange="pF.q=this.value;render()"></div>
  <div class="field"><label for="p-tipe">Tipe</label><select id="p-tipe" onchange="pF.tipe=this.value;render()">${opt('','Publik & IHT',pF.tipe)+opt('Publik','Publik',pF.tipe)+opt('IHT','In-House (IHT)',pF.tipe)}</select></div>
  <div class="sum" style="margin-left:auto"><span>${ps.length} pelatihan</span><span>${tpes} peserta</span><span>Pendapatan <b>${rp(tp)}</b></span><span>Margin <b>${pct(tp-tb,tp)}</b></span></div>
  <button class="btn pri" onclick="pltOpen=!pltOpen;pltEditK=null;render()">${pltOpen&&!pltEditK?'Tutup form':'+ Batch baru'}</button>
 </div></div>
 ${pltOpen?pltForm():''}
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kode</th><th>Pelatihan</th><th>Tipe</th><th>Jadwal</th><th class="num">Peserta</th><th class="num">Pendapatan</th><th class="num">Biaya</th><th class="num">Laba</th><th class="num">Margin</th><th>Status</th></tr></thead><tbody>
 ${ps.map(x=>{const a=pltPend(x),b=pltBiaya(x);return `<tr class="click ${x.kode===selPlt?'sel':''}" onclick="selPlt='${x.kode}';render()"><td class="mono">${x.kode}</td><td>${esc(x.nama)}</td><td>${x.tipe}</td><td style="white-space:nowrap">${x.tgl}</td><td class="num">${x.peserta}</td>${pltJalan(x)?`<td class="num">${nn(a)}</td><td class="num">${nn(b)}</td><td class="num"><b>${nn(a-b)}</b></td><td class="num">${b?pct(a-b,a):'–'}</td>`:'<td colspan="4" class="mut" style="text-align:center;font-size:12.5px">belum berjalan</td>'}<td><span class="pill ${stPill[x.status]}">${x.status}</span></td></tr>`}).join('')}
 </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${tpes}</td><td class="num">${nn(tp)}</td><td class="num">${nn(tb)}</td><td class="num">${nn(tp-tb)}</td><td class="num">${pct(tp-tb,tp)}</td><td></td></tr></tfoot></table></div>
 <div class="split">
  <div class="card"><h2><span>Laba rugi: ${esc(p.nama)} <small class="mono">${p.kode}</small></span><span class="row"><button class="btn sm" onclick="pltOpen=true;pltEditK='${p.kode}';render();window.scrollTo(0,0)">Ubah data batch</button><button class="btn sm danger" onclick="pltDel('${p.kode}')">Hapus batch</button></span></h2>
   ${p.status!=='Selesai'?`<div class="row" style="margin:-4px 0 10px"><button class="btn sm" onclick="rsK=rsK==='${p.kode}'?null:'${p.kode}';render()">${rsK===p.kode?'Tutup jadwal ulang':'Jadwalkan ulang batch'}</button></div>`:''}
   ${rsK===p.kode?rsPanel(p):''}
   <div class="mut" style="font-size:12.5px;margin:-6px 0 10px">${p.tipe==='IHT'&&p.klien?esc(p.klien)+' · ':''}${p.tgl}${p.lokasi?' · '+esc(p.lokasi):''}${p.kuota?' · kuota '+p.kuota+' peserta':''}</div>
   ${PES.some(q=>q.plt===p.kode)?`<a class="btn sm" href="#peserta" onclick="selBatch='${p.kode}';selPes=null" style="display:inline-block;margin-bottom:10px;text-decoration:none">Lihat ${p.peserta} peserta & pembayarannya</a>`:''}
   ${pltJalan(p)?'':`<div class="note" style="margin:0 0 10px">Batch ini belum berjalan (mulai ${p.mulai?tg(p.mulai):p.tgl}). Laba rugi tampil setelah batch dimulai. Biaya yang sudah dibayar di muka tetap tercatat dan akan ikut dihitung saat batch berjalan.</div>`}<div ${pltJalan(p)?'':'hidden'}>
   <table class="tbl lr"><tbody>
    <tr class="sub"><td>Pendapatan</td><td class="num">${rp(pend)}</td></tr>
    <tr class="ind"><td>${p.tipe==='IHT'?p.peserta+' peserta × '+rp(p.harga):PES.filter(x=>x.plt===p.kode&&!x.batal&&paid(x)>0).length+' dari '+p.peserta+' peserta (yang sudah DP/bayar)'} <span class="mono mut">${p.tipe==='IHT'?'4-1102':'4-1101'}</span></td><td class="num">${nn(pend)}</td></tr>
    <tr class="sub"><td>Biaya langsung pelatihan</td><td class="num">${rp(bi)}</td></tr>
    ${batchCost(p).lines.concat(abatLines(p.kode)).map(x=>`<tr class="ind"><td>${esc(x.l)} <span class="mono mut">${x.a}</span></td><td class="num">${nn(x.v)}</td></tr>`).join('')||'<tr class="ind"><td class="mut">Belum ada biaya tercatat. Biaya masuk ke sini dari transaksi, pengajuan dana, atau utang yang diberi kode batch ini.</td><td></td></tr>'}
    ${ROLES[ROLE].cair||ROLE==='General Manager'?`<tr class="ind"><td colspan="2"><a class="btn sm" style="text-decoration:none" href="#persediaan" onclick="invForm='pakai';usePlt='${p.kode}'">+ Pakai barang dari persediaan</a></td></tr>`:''}
    <tr class="grand"><td>Laba pelatihan</td><td class="num ${lb>=0?'in':'out'}">${rp(lb)}</td></tr>
   </tbody></table>
   <div class="grid g3" style="margin-top:14px"><div class="kpi"><span class="l">Margin</span><span class="v">${bi?pct(lb,pend):'–'}</span></div><div class="kpi"><span class="l">Biaya / peserta</span><span class="v">${p.peserta?jt(bi/p.peserta):'–'}</span></div><div class="kpi"><span class="l">Laba / peserta</span><span class="v">${p.peserta?jt(lb/p.peserta):'–'}</span></div></div></div>
   ${(p.jadwalLama||[]).length?`<div class="note" style="margin-top:14px"><b>Riwayat jadwal ulang:</b><br>${p.jadwalLama.map(j=>tg(j.tgl)+' · '+esc(j.dari)+' → '+esc(j.ke)+' · '+esc(j.alasan)).join('<br>')}</div>`:''}
   <h2 style="margin-top:18px">Jadwal & pembagian per bulan <small>${pltDays(p).length} hari${p.hari?' · tanggal dipilih':' · rentang tanggal'}</small></h2>
   <div class="mut" style="font-size:12.5px;margin-bottom:8px">${fmtDaysS(pltDays(p))}</div>
   ${splitTbl(p,true)}
  </div>
  <div class="card"><h2>Transaksi kas terkait <small>diambil otomatis dari Arus Kas</small></h2>
   <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kas</th><th class="num">Masuk</th><th class="num">Keluar</th></tr></thead><tbody>
   ${linked.map(t=>`<tr><td class="num">${tg(t.tgl)}</td><td>${esc(t.ket)}</td><td>${kasN(t.kas)}</td><td class="num in">${nn(t.masuk)}</td><td class="num out">${nn(t.keluar)}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">Belum ada transaksi.</td></tr>'}
   </tbody></table></div>
   <p class="note" style="margin:12px 0 0">Laba rugi pelatihan dihitung dari transaksi yang diberi kode pelatihan. Biaya yang dicatat tanpa kode pelatihan masuk ke beban operasional perusahaan.</p>
  </div></div>`;
};

function barChart(d){
 const W=560,H=230,L=44,B=28,Tp=18,max=Math.max(1e8,Math.ceil(Math.max(0,...d.map(x=>x.pend))/1e8)*1e8),sy=v=>H-B-(v/max)*(H-B-Tp);
 const gw=(W-L-8)/d.length,bw=Math.min(22,gw/3.2);
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik pendapatan dan biaya pelatihan per bulan">`;
 for(let v=0;v<=max;v+=1e8){s+=`<line x1="${L}" x2="${W-4}" y1="${sy(v)}" y2="${sy(v)}" stroke="var(--line)"/><text x="${L-6}" y="${sy(v)+4}" text-anchor="end" font-size="10.5" fill="var(--muted)">${v/1e6}</text>`}
 d.forEach((x,i)=>{const cx=L+gw*i+gw/2;
  s+=`<rect x="${cx-bw-1}" y="${sy(x.pend)}" width="${bw}" height="${sy(0)-sy(x.pend)}" fill="var(--accent)" rx="2"/>`;
  s+=`<rect x="${cx+1}" y="${sy(x.biaya)}" width="${bw}" height="${sy(0)-sy(x.biaya)}" fill="var(--bar2)" rx="2"/>`;
  s+=`<text x="${cx}" y="${sy(x.pend)-5}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink)">${pct(x.pend-x.biaya,x.pend)}</text>`;
  s+=`<text x="${cx}" y="${H-9}" text-anchor="middle" font-size="11" fill="var(--muted)">${x.l}</text>`});
 return `<div class="chart">${s}</svg></div><div class="legend"><span><i style="background:var(--accent)"></i>Pendapatan (juta Rp)</span><span><i style="background:var(--bar2)"></i>Biaya langsung</span><span>Angka di atas batang = margin</span></div>`;
}
VIEWS.margin=()=>{
 const bd=bulanData(),done=PLT.filter(p=>pltBiaya(p)>0).map(p=>({...p,pend:pltPend(p),b:pltBiaya(p)})).map(p=>({...p,m:(p.pend-p.b)/p.pend})).sort((a,b)=>b.m-a.m);
 const tot=bd.reduce((s,x)=>[s[0]+x.pend,s[1]+x.biaya],[0,0]);
 return `<div class="grid g3"><div class="card kpi"><span class="l">Margin rata-rata 6 bulan</span><span class="v">${pct(tot[0]-tot[1],tot[0])}</span><span class="d">laba kotor ${rp(tot[0]-tot[1])}</span></div>
  <div class="card kpi"><span class="l">Margin tertinggi</span><span class="v">${pct(done[0].m,1)}</span><span class="d">${esc(done[0].nama)}</span></div>
  <div class="card kpi"><span class="l">Margin terendah</span><span class="v">${pct(done[done.length-1].m,1)}</span><span class="d">${esc(done[done.length-1].nama)}</span></div></div>
 <div class="grid g2">
  <div class="card"><h2>Margin per bulan</h2>${barChart(bd)}
   <div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Bulan</th><th class="num">Pendapatan</th><th class="num">Biaya</th><th class="num">Laba kotor</th><th class="num">Margin</th></tr></thead><tbody>
   ${bd.map(x=>`<tr><td>${x.l} ${x.k.slice(0,4)}</td><td class="num">${nn(x.pend)}</td><td class="num">${nn(x.biaya)}</td><td class="num">${nn(x.pend-x.biaya)}</td><td class="num"><b>${pct(x.pend-x.biaya,x.pend)}</b></td></tr>`).join('')}
   </tbody></table></div></div>
  <div class="card"><h2>Margin per pelatihan <small>semua batch yang sudah ada biayanya</small></h2>
   ${done.map(p=>`<div class="hbar"><span class="nm" title="${esc(p.nama)}">${esc(p.nama)}</span><div class="trk"><div class="fill" style="width:${(p.m*100).toFixed(1)}%"></div></div><b class="num">${pct(p.m,1)}</b></div>`).join('')}
   <p class="note" style="margin:12px 0 0">Margin = (pendapatan − biaya langsung) ÷ pendapatan. Batang penuh = 100%. Gaji dan sewa kantor tidak dibebankan ke pelatihan.</p>
  </div></div>`;
};

/* ---------- RAB ---------- */
const RAB_TPL={
 publik:{nama:'K3 Umum Batch 12',peserta:30,harga:4500000,rows:[['Honor instruktur','honor',2,'orang',3,4500000],['Sewa ruang kelas hotel','venue',1,'paket',3,6000000],['Coffee break & makan siang','konsumsi',35,'pax',3,150000],['Modul & ATK','modul',30,'set',1,200000],['Sertifikat Kemnaker','sertifikat',30,'lembar',1,300000],['Iklan Meta & Google','marketing',1,'paket',1,4000000]]},
 iht:{nama:'IHT 5S & Kaizen, PT Contoh',peserta:25,harga:2400000,rows:[['Honor instruktur','honor',1,'orang',2,5000000],['Transport & hotel trainer','transport',1,'paket',1,3500000],['Modul & ATK','modul',25,'set',1,150000],['Sertifikat','sertifikat',25,'lembar',1,50000]]}};
let RAB=JSON.parse(JSON.stringify(RAB_TPL.publik));
VIEWS.rab=()=>`<div class="card"><div class="filters">
  <div class="field"><label for="r-tpl">Mulai dari template</label><select id="r-tpl" onchange="RAB=JSON.parse(JSON.stringify(RAB_TPL[this.value]));render()">${opt('publik','Pelatihan publik 3 hari')+opt('iht','In-house 2 hari')}</select></div>
  <div class="field" style="flex:1;min-width:180px"><label for="r-nama">Nama pelatihan</label><input id="r-nama" value="${esc(RAB.nama)}" oninput="RAB.nama=this.value"></div>
  <div class="field"><label for="r-pes">Target peserta</label><input id="r-pes" type="number" min="1" value="${RAB.peserta}" style="width:110px" oninput="RAB.peserta=+this.value;rabCalc()"></div>
  <div class="field"><label for="r-hrg">Harga / peserta (Rp)</label><input id="r-hrg" type="number" min="0" step="50000" value="${RAB.harga}" style="width:150px" oninput="RAB.harga=+this.value;rabCalc()"></div>
 </div></div>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Item biaya</th><th>Kategori</th><th class="num">Qty</th><th>Satuan</th><th class="num">Frek. (hari)</th><th class="num">Harga satuan</th><th class="num">Jumlah</th><th></th></tr></thead><tbody>
 ${RAB.rows.map((r,i)=>`<tr><td><input aria-label="Item" value="${esc(r[0])}" oninput="RAB.rows[${i}][0]=this.value" style="width:200px"></td>
  <td><select aria-label="Kategori" onchange="RAB.rows[${i}][1]=this.value">${Object.entries(BKAT).map(([k,v])=>opt(k,v[1],r[1])).join('')}</select></td>
  <td><input aria-label="Qty" type="number" min="0" value="${r[2]}" style="width:70px" oninput="RAB.rows[${i}][2]=+this.value;rabCalc()"></td>
  <td><input aria-label="Satuan" value="${esc(r[3])}" style="width:80px" oninput="RAB.rows[${i}][3]=this.value"></td>
  <td><input aria-label="Frekuensi" type="number" min="0" value="${r[4]}" style="width:70px" oninput="RAB.rows[${i}][4]=+this.value;rabCalc()"></td>
  <td><input aria-label="Harga satuan" type="number" min="0" step="10000" value="${r[5]}" style="width:120px" oninput="RAB.rows[${i}][5]=+this.value;rabCalc()"></td>
  <td class="num" id="r-row-${i}"></td><td><button class="btn sm danger" onclick="RAB.rows.splice(${i},1);render()" aria-label="Hapus baris">Hapus</button></td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="6"><button class="btn sm" onclick="RAB.rows.push(['Item baru','modul',1,'paket',1,0]);render()">+ Tambah baris</button></td><td class="num" id="r-tot"></td><td></td></tr></tfoot></table></div>
 <div class="grid g4" id="r-sum"></div>
 <div class="card"><h2>Langkah berikutnya</h2><div class="row"><button class="btn pri" onclick="rabToPd()">Ajukan dana dari RAB ini</button><span class="mut" style="font-size:12.5px">Membuat pengajuan dana sebesar total biaya, menunggu persetujuan Direktur.</span></div></div>`;
function rabCalc(){let t=0;RAB.rows.forEach((r,i)=>{const j=r[2]*r[4]*r[5];t+=j;const c=$('r-row-'+i);if(c)c.textContent=nn(j)});
 $('r-tot').innerHTML='<b>'+rp(t)+'</b>';const pend=RAB.peserta*RAB.harga,lb=pend-t,bep=RAB.harga?Math.ceil(t/RAB.harga):0;
 $('r-sum').innerHTML=`<div class="card kpi"><span class="l">Proyeksi pendapatan</span><span class="v">${rp(pend)}</span><span class="d">${RAB.peserta} × ${rp(RAB.harga)}</span></div>
 <div class="card kpi"><span class="l">Total biaya (RAB)</span><span class="v">${rp(t)}</span><span class="d">${RAB.peserta?jt(t/RAB.peserta):'–'} per peserta</span></div>
 <div class="card kpi"><span class="l">Proyeksi laba</span><span class="v ${lb>=0?'in':'out'}">${rp(lb)}</span><span class="d">margin ${pct(lb,pend)}</span></div>
 <div class="card kpi"><span class="l">Titik impas</span><span class="v">${bep} peserta</span><span class="d">${bep>RAB.peserta?'<span class="out">di atas target peserta</span>':'aman, di bawah target'}</span></div>`;}
function rabToPd(){const t=RAB.rows.reduce((s,r)=>s+r[2]*r[4]*r[5],0);const no=pdNo();
 PD.unshift({no,tgl:today,judul:'Dana pelaksanaan '+RAB.nama+' (dari RAB)',oleh:meUser().nama+' ('+ROLE+')',plt:'',kas:(KAS.find(k=>!k.arsip)||{}).id||'',coa:'1-1401',n:t,butuh:addDays(today,7),status:'Diajukan',rinci:RAB.rows.map(r=>r[0]+': '+rp(r[2]*r[4]*r[5])).join('; ')});
 toast('Pengajuan '+no+' dibuat ('+rp(t)+').');location.hash='pengajuan'}

/* ---------- INVOICE ---------- */
const nextInv=()=>seqNo('INV/'+today.slice(0,4)+'/'+today.slice(5,7)+'/',INV.map(i=>i.no));
let ID={klien:'',alamat:'',plt:'',desk:'',qty:1,harga:0,ppn:false,pph23:false,jt:'',src:''};
const invTotal=i=>Math.round(i.qty*i.harga*(i.ppn?1.11:1)-(i.pph23?i.qty*i.harga*0.02:0))-(+i.pot||0);
VIEWS.invoice=()=>{const canMake=ROLES[ROLE].cair;
 return `<div class="split">
 <div class="card"><h2>${canMake?'Buat invoice':'Invoice'} <small>nomor otomatis: <span class="mono">${nextInv()}</span></small></h2>
 ${canMake?`<div class="form">
  <div class="field full"><label for="i-klien">Klien</label><input id="i-klien" value="${esc(ID.klien)}" oninput="ID.klien=this.value;invPreview()"></div>
  <div class="field full"><label for="i-alamat">Alamat</label><input id="i-alamat" value="${esc(ID.alamat)}" oninput="ID.alamat=this.value;invPreview()"></div>
  <div class="field full"><label for="i-plt">Pelatihan</label><select id="i-plt" onchange="invPlt(this.value)">${pltOpts(ID.plt)}</select></div>
  <div class="field full"><label for="i-desk">Deskripsi</label><input id="i-desk" value="${esc(ID.desk)}" oninput="ID.desk=this.value;invPreview()"></div>
  <div class="field"><label for="i-qty">Jumlah peserta / qty</label><input id="i-qty" type="number" min="1" value="${ID.qty}" oninput="ID.qty=+this.value;invPreview()"></div>
  <div class="field"><label for="i-harga">Harga satuan (Rp)</label><input id="i-harga" type="number" min="0" value="${ID.harga}" oninput="ID.harga=+this.value;invPreview()"></div>
  <div class="field"><label for="i-jt">Jatuh tempo</label><input id="i-jt" type="date" value="${ID.jt}" oninput="ID.jt=this.value;invPreview()"></div>
  <div class="field"><label for="i-src">Klien didapat dari</label><select id="i-src" onchange="ID.src=this.value;if(!potOk(this.value))ID.pot=0;render()">${srcOpts(ID.src||'','Pilih CS / alumni / marketing…')}</select></div>
  ${potOk(ID.src)?`<div class="field"><label for="i-pot">Fee rekom dipotong di invoice (Rp)</label><input id="i-pot" inputmode="numeric" value="${ID.pot||''}" placeholder="kosongkan kalau tidak dipotong" oninput="ID.pot=readFileNum('i-pot');ID.potNm=srcN(ID.src);invPreview()"></div>`:''}
  <div class="field"><label for="i-pph">Potong PPh 23 (2%)</label><select id="i-pph" onchange="ID.pph23=this.value==='1';invPreview()">${opt('0','Tidak',ID.pph23?'1':'0')+opt('1','Ya',ID.pph23?'1':'0')}</select></div>
  <div class="full row"><button class="btn pri" onclick="saveInv()">Simpan invoice</button></div></div>`:'<p class="note">Invoice dibuat oleh Admin Keuangan. Peran ini hanya bisa melihat.</p>'}
 </div>
 <div class="doc" id="i-prev"></div></div>
 ${(()=>{const A=allInv(),L=A.filter(i=>!invF||i.src===invF);return `<div class="card"><h2><span>Daftar invoice <select aria-label="Sumber invoice" onchange="invF=this.value;render()" style="font-size:12.5px">${opt('','Semua invoice',invF)+opt('Korporat','Klien korporat',invF)+opt('Peserta','Per peserta (otomatis)',invF)}</select></span><small>${L.length} invoice · sisa piutang ${rp(L.filter(i=>i.status!=='Lunas').reduce((s,i)=>s+invTotal(i)-(i.paid||0),0))}</small></h2>
 <div class="tbl-wrap" style="max-height:520px;overflow-y:auto"><table class="tbl"><thead><tr><th>Nomor</th><th>Tanggal</th><th>Klien / peserta</th><th>Pelatihan</th><th class="num">Total</th><th class="num">Dibayar</th><th>Jatuh tempo</th><th>Status</th><th></th></tr></thead><tbody>
 ${L.map(i=>`<tr><td class="mono">${i.no}</td><td class="num">${tg(i.tgl)}</td><td>${esc(i.klien)}</td><td class="mono">${i.plt}</td><td class="num">${nn(invTotal(i))}</td><td class="num">${i.src==='Peserta'?nn(i.paid):i.status==='Lunas'?nn(invTotal(i)):'–'}</td><td class="num">${tg(i.jt)}</td><td><span class="pill ${i.status==='Lunas'?'p-in':i.status==='Sebagian'?'p-tr':'p-warn'}">${i.status}</span></td>
 <td>${i.src==='Peserta'?`<a class="btn sm" style="text-decoration:none" href="#peserta" onclick="selBatch='${i.plt}';selPes='${i.pes}';docTab='inv'">Buka peserta</a>`:i.status!=='Lunas'&&can('kuitansi')?`<div class="row"><select id="lk-${i._ix}" aria-label="Kas penerima">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select><button class="btn sm pri" onclick="lunasi(${i._ix})">Catat pelunasan</button></div>${invEdBtns(i._ix)}`:i.src==='Korporat'&&invUnpaidOk(INV[i._ix])?`<button class="btn sm danger" onclick="invUnpay(${i._ix})">Batalkan pelunasan</button>`:''}</td></tr>`).join('')}
 </tbody></table></div>
 <p class="note" style="margin:12px 0 0">Invoice peserta dibuat otomatis saat peserta didaftarkan atau diimpor. Untuk invoice korporat, saat pelunasan dicatat sistem otomatis menambah uang masuk ke kas, mengakui pendapatan, dan membuat kuitansi bernomor.</p></div>`})()}`};
let invF='';
function invPlt(v){ID.plt=v;const p=PLT.find(x=>x.kode===v);ID.desk='Pelatihan '+p.nama;ID.harga=p.harga;render()}
function invDoc(i,no){const sub=i.qty*i.harga,ppn=i.ppn?sub*0.11:0,pph=i.pph23?Math.round(sub*0.02):0,pot=+i.pot||0,tot=sub+ppn-pph-pot;
 return `<div class="hd"><div class="co"><img src="${LOGO_D}" alt="${co('nama')||'Logo perusahaan'}" style="height:40px;width:auto;display:block;margin-bottom:6px"><div>${co('alamat')}</div><div>${co('npwp')?'NPWP '+co('npwp')+' · ':''}Non-PKP</div></div><div><h3>${i.judul||'INVOICE'}</h3><div class="mono" style="text-align:right">${no}</div></div></div>
 <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><div style="color:#777">${i.src==='Peserta'?'Ditagihkan kepada (nama peserta)':'Ditagihkan kepada'}</div><b>${esc(i.klien)}</b><div>${esc(i.alamat)}</div></div>
 <div style="text-align:right"><div>Tanggal: ${tgF(i.tgl||today)}</div><div>Jatuh tempo: <b>${tgF(i.jt)}</b></div><div>Ref: ${i.plt}</div></div></div>
 <table><thead><tr><th>Deskripsi</th><th style="text-align:right">Qty</th><th style="text-align:right">Harga</th><th style="text-align:right">Jumlah</th></tr></thead>
 <tbody><tr><td>${esc(i.desk)}${i.src==='Peserta'?`<div style="color:#777">Atas nama peserta: ${esc(i.klien)}</div>`:''}${i.ket?`<div style="color:#777">${esc(i.ket)}</div>`:''}</td><td style="text-align:right">${i.qty}</td><td style="text-align:right">${nn(i.harga)}</td><td style="text-align:right">${nn(sub)}</td></tr></tbody></table>
 <table class="tot"><tr><td style="text-align:right">Subtotal</td><td style="text-align:right;width:140px">${rp(sub)}</td></tr>${i.ppn?`<tr><td style="text-align:right">PPN 11%</td><td style="text-align:right">${rp(ppn)}</td></tr>`:''}${pph?`<tr><td style="text-align:right">PPh 23 (2%) dipotong pemberi kerja</td><td style="text-align:right">(${rp(pph)})</td></tr>`:''}${pot?`<tr><td style="text-align:right">Potongan fee rekomendasi${i.potNm?' ('+esc(i.potNm)+')':''}</td><td style="text-align:right">(${rp(pot)})</td></tr>`:''}<tr><td style="text-align:right"><b>${pph||pot?'Jumlah yang dibayarkan':'Total'}</b></td><td style="text-align:right"><b>${rp(tot)}</b></td></tr>${i.paid!=null?`<tr><td style="text-align:right">Sudah dibayar</td><td style="text-align:right">${rp(i.paid)}</td></tr><tr><td style="text-align:right"><b>Sisa tagihan</b></td><td style="text-align:right"><b>${rp(tot-i.paid)}</b></td></tr>`:''}</table>
 ${i.paid!=null&&i.paid>=tot?'<div class="stamp">LUNAS</div>':''}
 <div class="terb">Terbilang: ${terbilang(tot)}</div>
 ${pph?'<div style="margin-top:8px;color:#555">Mohon kirimkan bukti potong PPh 23 ke bagian keuangan kami.</div>':''}
 <div style="margin-top:12px;color:#555">Pembayaran ke: ${co('bank')||'(isi rekening di Pengaturan)'}</div>
 <div class="sign"><div>${sigBlock(i.by,'Hormat kami,')}</div></div>`}
function invPreview(){const e=$('i-prev');if(e)e.innerHTML=invDoc({...ID,by:meUser().id},nextInv())}
function saveInv(){if(!ID.klien.trim()){toast('Isi nama klien dulu.');return}if(!ID.src){toast('Pilih dari siapa klien ini didapat (CS, alumni, atau marketing).');return}const no=nextInv();INV.unshift({...ID,no,tgl:today,status:'Belum Lunas',baru:1,by:meUser().id});toast('Invoice '+no+' tersimpan.');render()}
function lunasi(ix){const i=INV[ix],kas=$('lk-'+ix).value,n=invTotal(i),p=PLT.find(x=>x.kode===i.plt);
 i.status='Lunas';const no='KW/2026/11/'+String(32+KW.filter(k=>k.baru).length).padStart(3,'0');
 TRX.push({tgl:today,kas,coa:p&&p.tipe==='IHT'?'4-1102':'4-1101',ket:'Pelunasan '+i.no+', '+i.klien,plt:i.plt,masuk:n,keluar:0});
 KW.unshift({no,tgl:today,dari:i.klien,untuk:i.desk+' ('+i.no+')',n,kas,baru:1,by:meUser().id});selKw=0;
 toast('Lunas. '+rp(n)+' masuk ke '+kasN(kas)+', kuitansi '+no+' dibuat.');render()}

/* ---------- KUITANSI ---------- */
let selKw=0,kwF='',KWL=[];
VIEWS.kuitansi=()=>(KWL=kwList(),selKw>=KWL.length&&(selKw=0),`<div class="split">
 <div class="card"><h2>Daftar kuitansi <select aria-label="Sumber kuitansi" onchange="kwF=this.value;selKw=0;render()" style="font-size:12.5px">${opt('','Semua sumber',kwF)+opt('Korporat','Korporat & manual',kwF)+opt('Peserta','Per peserta (otomatis)',kwF)}</select></h2>
  <div class="tbl-wrap" style="max-height:440px;overflow-y:auto"><table class="tbl"><thead><tr><th>Nomor</th><th>Dari</th><th class="num">Nominal</th></tr></thead><tbody>
  ${KWL.map((k,i)=>`<tr class="click ${i===selKw?'sel':''}" onclick="selKw=${i};render()"><td class="mono">${k.no}<div class="mut" style="font-family:var(--f-ui)">${tg(k.tgl)}</div></td><td>${esc(k.dari)}</td><td class="num">${nn(k.n)}</td></tr>`).join('')}
  </tbody></table></div>
  <h2 style="margin-top:18px">Buat kuitansi manual</h2><div class="form">
   <div class="field full"><label for="k-dari">Diterima dari</label><input id="k-dari" placeholder="mis. Budi Santoso"></div>
   <div class="field full"><label for="k-untuk">Untuk pembayaran</label><input id="k-untuk" placeholder="mis. Biaya pelatihan Public Speaking"></div>
   <div class="field"><label for="k-n">Nominal (Rp)</label><input id="k-n" inputmode="numeric" placeholder="0"></div>
   <div class="field"><label for="k-kas">Masuk ke kas</label><select id="k-kas">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select></div>
   <div class="field full"><label for="k-coa">Dicatat sebagai</label><select id="k-coa">${COA.filter(c=>/^[47]/.test(c[0])&&coaActive(c)&&c[0]!=='4-1103').map(c=>opt(c[0],c[0]+' '+c[1],'7-1101')).join('')}</select></div>
   <div class="full row"><button class="btn pri" onclick="saveKw()">Buat kuitansi</button><span class="err" id="k-err"></span></div></div>
 </div>
 <div class="doc" id="k-prev"></div></div>`);
function kwPreview(){const k=KWL[selKw];if(k)$('k-prev').innerHTML=kwDoc(k)}
function kwDoc(k){return `<div class="kw"><div class="hd" style="margin-bottom:6px"><div class="co"><img src="${LOGO_D}" alt="${co('nama')||'Logo perusahaan'}" style="height:40px;width:auto;display:block;margin-bottom:6px"><div>${co('alamat')}</div></div><div><h3>KUITANSI</h3><div class="mono" style="text-align:right">${k.no}</div></div></div>
 <div class="line"><span>Telah terima dari</span><b>${esc(k.dari)}</b></div>
 <div class="line"><span>Uang sejumlah</span><i>${terbilang(k.n)}</i></div>
 <div class="line"><span>Untuk pembayaran</span><span>${esc(k.untuk)}</span></div>
 <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap"><span class="amt">${rp(k.n)},-</span>
 <div style="text-align:center;width:180px">${sigBlock(k.by,(co('kota')||'Jakarta')+', '+tgF(k.tgl))}</div></div></div>`}
function saveKw(){const n=parseInt(($('k-n').value||'').replace(/\D/g,''))||0,d=$('k-dari').value.trim(),u=$('k-untuk').value.trim();
 if(!n||!d||!u){$('k-err').textContent='Lengkapi nama, keperluan, dan nominal.';return}
 const no='KW/2026/11/'+String(32+KW.filter(k=>k.baru).length).padStart(3,'0');const kas=$('k-kas').value;
 KW.unshift({no,tgl:today,dari:d,untuk:u,n,kas,baru:1,by:meUser().id});TRX.push({tgl:today,kas,coa:'4-1101',ket:'Penerimaan: '+u+' ('+d+')',plt:'',masuk:n,keluar:0});selKw=0;toast('Kuitansi '+no+' dibuat dan tercatat di arus kas.');render()}

/* ---------- PENGAJUAN ---------- */
let pdF='';
const ST=['Diajukan','Disetujui','Dicairkan'];
function steps(s){if(s==='Ditolak')return `<div class="steps"><span class="s done"><span class="dot"></span>Diajukan</span><span class="bar done"></span><span class="s rej"><span class="dot"></span>Ditolak</span></div>`;
 const ix=ST.indexOf(s);return `<div class="steps">${ST.map((x,i)=>`${i?`<span class="bar ${i<=ix?'done':''}"></span>`:''}<span class="s ${i<=ix?'done':''}"><span class="dot"></span>${x==='Diajukan'?'Diajukan':x}</span>`).join('')}</div>`}
VIEWS.pengajuan=()=>{const r=ROLES[ROLE];const list=PD.filter(p=>!pdF||p.status===pdF);
 return `<div class="split">
 <div class="card"><h2>Form pengajuan dana</h2><div class="form">
  ${pdNewForm()}
 </div>
 <div class="flow" style="margin-top:14px"><span>Diajukan pemohon</span><i>→</i><span>Disetujui Direktur</span><i>→</i><span>Dicairkan Admin Keuangan</span><i>→</i><span>Otomatis masuk Arus Kas</span></div></div>
 <div class="card"><h2>Daftar pengajuan <select aria-label="Filter status" onchange="pdF=this.value;render()" style="font-size:12.5px">${opt('','Semua status',pdF)+['Diajukan','Disetujui','Dicairkan','Ditolak'].map(s=>opt(s,s,pdF)).join('')}</select></h2>
 ${list.map(p=>{const i=PD.indexOf(p);return pdEd===p.no&&pdEdOk(p)?pdEdForm(p):`<div class="pd"><div class="t"><span><span class="mono mut">${p.no}</span> <b>${esc(p.judul)}</b></span><b class="num">${rp(p.n)}</b></div>
  <div class="mut" style="font-size:12.5px">${esc(p.oleh)} · ${tg(p.tgl)} · dari ${kasN(p.kas)} · ${p.plt?p.plt:'operasional'} · butuh ${tg(p.butuh)}</div>
  ${pdRinciHtml(p)}
  <div class="row" style="justify-content:space-between">${steps(p.status)}<div class="row">
   ${p.status==='Diajukan'&&r.approve?`<button class="btn sm pri" onclick="pdSet(${i},'Disetujui')">Setujui</button><button class="btn sm danger" onclick="pdSet(${i},'Ditolak')">Tolak</button>`:''}
   ${p.status==='Disetujui'&&r.cair?`<button class="btn sm pri" onclick="pdCair(${i})">Cairkan dana</button>`:''}
   ${p.status==='Diajukan'&&!r.approve?'<span class="pill p-warn">Menunggu persetujuan</span>':''}
   ${pdEdOk(p)?`<button class="btn sm" onclick="pdEdOpen('${p.no}')">Ubah</button>`:''}
   ${pdUnOk(p)?`<button class="btn sm danger" onclick="pdUn='${pdUn===p.no?'':p.no}';render()">${pdUn===p.no?'Tutup':'Batalkan pencairan'}</button>`:''}
  </div></div>${pdUn===p.no&&pdUnOk(p)?pdUnPanel(p):''}</div>`}).join('')||'<p class="mut">Tidak ada pengajuan dengan status ini.</p>'}
 </div></div>
 <p class="note">Coba ganti peran di kanan atas: hanya Direktur yang bisa menyetujui, Admin Keuangan mencairkan dana, General Manager bisa mengajukan dan memantau.</p>`};
function savePd(){const n=parseInt(($('d-n').value||'').replace(/\D/g,''))||0,j=$('d-judul').value.trim();
 if(!n||!j){$('d-err').textContent='Isi keperluan dan nominal.';return}
 const no=pdNo();
 PD.unshift({no,tgl:today,judul:j,oleh:meUser().nama+' ('+ROLE+')',plt:$('d-plt').value,kas:$('d-kas').value,coa:$('d-coa').value,n,butuh:$('d-butuh').value,status:'Diajukan',rinci:$('d-rinci').value||'–'});
 toast('Pengajuan '+no+' terkirim ke Direktur.');render()}
function pdSet(i,s){PD[i].status=s;if(s==='Ditolak'&&PD[i].komisi)PD[i].komisi.forEach(id=>{const k=KOM.find(q=>q.id===id);if(k){k.status='Dicatat';delete k.pd}});toast(PD[i].no+' '+s.toLowerCase()+'.');render()}
function pdCair(i){const p=PD[i];if(saldo(p.kas)<p.n){toast('Saldo '+kasN(p.kas)+' tidak cukup. Pindahkan dana dulu.');return}
 p.status='Dicairkan';if(p.komisi)p.komisi.forEach(id=>{const k=KOM.find(q=>q.id===id);if(!k)return;k.status='Dibayar';k.bayar=today;TRX.push({tgl:today,kas:p.kas,coa:'2-1103',ket:'Bayar komisi '+srcN(k.src)+': '+k.label+' ('+p.no+')',plt:k.plt,masuk:0,keluar:k.n})});
 else TRX.push({tgl:today,kas:p.kas,coa:p.coa,ket:'Pencairan '+p.no+': '+p.judul,plt:p.plt,masuk:0,keluar:p.n});
 if(p.refund){const x=PES.find(q=>q.id===p.refund);if(x&&x.batal)Object.assign(x.batal,{cair:today,cairBy:meUser().id,rf:'RF/'+x.plt.slice(4)+'/'+pad3(x.no)})}
 toast('Dana '+rp(p.n)+' dicairkan dari '+kasN(p.kas)+' dan tercatat di arus kas.');render()}

/* ---------- LAPORAN ---------- */
let lapTab='lr',lapBln='';
VIEWS.laporan=()=>`<div class="tabs"><button class="${lapTab==='lr'?'on':''}" onclick="lapTab='lr';render()">Laba Rugi</button><button class="${lapTab==='nr'?'on':''}" onclick="lapTab='nr';render()">Neraca</button><button class="${lapTab==='aset'?'on':''}" onclick="lapTab='aset';render()">Aset Tetap</button><button class="${lapTab==='tutup'?'on':''}" onclick="lapTab='tutup';render()">Tutup Buku</button></div>
 ${lapTab==='aset'?asetView():lapTab==='tutup'?tutupView():lapTab==='lr'?lrView():neracaView()}`;

/* ---------- KELOLA KAS ---------- */
let kasEdit=null,kasDelAsk=null;
const kasCnt=id=>allTrx().filter(t=>t.kas===id).length+PD.filter(p=>p.kas===id).length;
function nextKasCoa(j){const pre=j==='Tunai'?'1-11':'1-12';const n=COA.filter(c=>c[0].startsWith(pre)).map(c=>+c[0].slice(4)).reduce((a,b)=>Math.max(a,b),0)+1;return pre+String(n).padStart(2,'0')}
VIEWS['kelola-kas']=()=>{const r=ROLES[ROLE],act=KAS.filter(k=>!k.arsip).length,ars=KAS.length-act;
 const actions=(k,i)=>{if(!r.kelola)return'';const c=kasCnt(k.id);
  if(kasDelAsk===i)return `<div class="row"><span class="out" style="font-size:12.5px">Hapus kas ini?</span><button class="btn sm danger" onclick="kasDel(${i})">Ya, hapus</button><button class="btn sm" onclick="kasDelAsk=null;render()">Batal</button></div>`;
  return `<div class="row"><button class="btn sm" onclick="kasEdit=${i};kasDelAsk=null;render()">Ubah</button>${k.arsip?`<button class="btn sm" onclick="kasArsip(${i},false)">Aktifkan lagi</button>`:c?`<button class="btn sm" onclick="kasArsip(${i},true)" title="Kas yang sudah punya transaksi diarsipkan, bukan dihapus">Arsipkan</button>`:`<button class="btn sm danger" onclick="kasDelAsk=${i};render()">Hapus</button>`}</div>`};
 return `<div class="card"><h2>Daftar kas <small>${act} aktif${ars?' · '+ars+' diarsipkan':''}</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kode akun</th><th>Nama kas</th><th>Jenis</th><th>No. rekening</th><th class="num">Saldo awal</th><th class="num">Saldo sekarang</th><th class="num">Transaksi</th><th></th></tr></thead><tbody>
 ${KAS.map((k,i)=>kasEdit===i?`<tr class="sel"><td class="mono">${k.coa}</td><td><input id="ke-nama" aria-label="Nama kas" value="${esc(k.nama)}" style="width:190px"></td><td>${k.jenis}</td><td><input id="ke-rek" aria-label="No. rekening" value="${esc(k.rek)}" style="width:150px"></td><td><input id="ke-awal" aria-label="Saldo awal" inputmode="numeric" value="${k.awal}" style="width:120px"></td><td class="num">${nn(saldo(k.id))}</td><td class="num">${kasCnt(k.id)}</td><td><div class="row"><button class="btn sm pri" onclick="kasSave(${i})">Simpan</button><button class="btn sm" onclick="kasEdit=null;render()">Batal</button></div></td></tr>`
 :`<tr><td class="mono">${k.coa}</td><td><b class="${k.arsip?'mut':''}">${esc(k.nama)}</b>${k.arsip?' <span class="pill p-mut">diarsipkan</span>':''}</td><td>${k.jenis}</td><td class="mono">${esc(k.rek||'–')}</td><td class="num">${nn(k.awal)}</td><td class="num">${nn(saldo(k.id))}</td><td class="num">${kasCnt(k.id)}</td><td>${actions(k,i)}</td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="5">Total saldo</td><td class="num">${nn(totalKas())}</td><td></td><td></td></tr></tfoot></table></div></div>
 ${r.kelola?`<div class="card"><h2>Tambah kas baru</h2><div class="form">
  <div class="field"><label for="kn-nama">Nama kas</label><input id="kn-nama" placeholder="mis. Bank BSI Operasional"></div>
  <div class="field"><label for="kn-jenis">Jenis</label><select id="kn-jenis">${opt('Bank','Bank')+opt('Tunai','Tunai')}</select></div>
  <div class="field"><label for="kn-rek">No. rekening (opsional)</label><input id="kn-rek"></div>
  <div class="field"><label for="kn-awal">Saldo awal (Rp)</label><input id="kn-awal" inputmode="numeric" placeholder="0"></div>
  <div class="full row"><button class="btn pri" onclick="kasAdd()">Tambah kas</button><span class="err" id="kn-err"></span></div></div></div>`:'<p class="note">Hanya Admin Keuangan dan Direktur yang bisa menambah, mengubah, atau menghapus kas.</p>'}
 <p class="note">Kode akun dibuat otomatis (1-11xx untuk tunai, 1-12xx untuk bank) dan langsung masuk ke COA, arus kas, mutasi, dan neraca. Kas yang belum punya transaksi bisa dihapus. Kas yang sudah punya transaksi diarsipkan supaya riwayatnya tetap utuh, dan saldonya harus dipindahkan dulu sampai nol.</p>`};
function kasAdd(){const nm=$('kn-nama').value.trim(),e=$('kn-err');if(!nm){e.textContent='Isi nama kas.';return}
 if(KAS.some(k=>k.nama.toLowerCase()===nm.toLowerCase())){e.textContent='Nama kas sudah dipakai.';return}
 const j=$('kn-jenis').value,coa=nextKasCoa(j),id='K'+Date.now().toString(36);
 KAS.push({id,nama:nm,coa,awal:readFileNum('kn-awal'),jenis:j,rek:$('kn-rek').value.trim()});COA.push([coa,nm,'Aset']);COA.sort((a,b)=>a[0]<b[0]?-1:1);
 toast('Kas '+nm+' ditambahkan dengan kode akun '+coa+'.');render()}
function kasSave(i){const k=KAS[i],nm=$('ke-nama').value.trim();if(!nm){toast('Nama kas tidak boleh kosong.');return}
 k.nama=nm;k.rek=$('ke-rek').value.trim();k.awal=readFileNum('ke-awal');const c=COA.find(x=>x[0]===k.coa);if(c)c[1]=nm;
 kasEdit=null;toast('Kas '+nm+' diperbarui.');render()}
function kasArsip(i,on){const k=KAS[i];if(on&&saldo(k.id)!==0){toast('Saldo '+k.nama+' masih '+rp(saldo(k.id))+'. Pindahkan dulu ke kas lain lewat menu Perpindahan Dana.');return}
 k.arsip=on;toast(k.nama+(on?' diarsipkan. Riwayat transaksinya tetap tersimpan.':' aktif lagi.'));render()}
function kasDel(i){const k=KAS[i];if(kasCnt(k.id)){toast('Kas ini sudah punya transaksi, jadi hanya bisa diarsipkan.');kasDelAsk=null;render();return}
 KAS.splice(i,1);const c=COA.findIndex(x=>x[0]===k.coa);if(c>=0)COA.splice(c,1);kasDelAsk=null;toast('Kas '+k.nama+' dihapus.');render()}

/* ---------- ASET TETAP (input manual) ---------- */
let ASET=[];
function asetView(){const r=ROLES[ROLE],ed=r.kelola,t=k=>ASET.reduce((s,a)=>s+a[k],0);
 const inp=(i,f,v,w,type)=>ed?`<input aria-label="${f}" ${type==='num'?'inputmode="numeric"':type==='date'?'type="date"':''} value="${esc(v)}" style="width:${w}px" onchange="asetSet(${i},'${f}',this.value)">`:(type==='num'?nn(v):type==='date'?tg(v):esc(v));
 return `<div class="card"><h2>Daftar aset tetap <small>diisi manual · penyusutan per bulan otomatis masuk ke beban di Laba Rugi</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama aset</th><th>Kategori</th><th>Tgl perolehan</th><th class="num">Harga perolehan</th><th class="num">Penyusutan / bulan</th><th class="num">Akumulasi penyusutan</th><th class="num">Nilai buku</th>${ed?'<th></th>':''}</tr></thead><tbody>
 ${ASET.map((a,i)=>`<tr><td>${inp(i,'nama',a.nama,210)}</td><td>${inp(i,'kat',a.kat,150)}</td><td>${inp(i,'tgl',a.tgl,140,'date')}</td><td class="num">${inp(i,'harga',a.harga,120,'num')}</td><td class="num">${inp(i,'susut',a.susut,110,'num')}</td><td class="num">${inp(i,'akum',a.akum,120,'num')}</td><td class="num"><b>${nn(a.harga-a.akum)}</b></td>${ed?`<td><button class="btn sm danger" onclick="ASET.splice(${i},1);render()">Hapus</button></td>`:''}</tr>`).join('')||'<tr><td colspan="8" class="mut">Belum ada aset tetap.</td></tr>'}
 </tbody><tfoot><tr><td colspan="3">${ed?'<button class="btn sm" onclick="ASET.push({nama:\'Aset baru\',kat:\'Peralatan kantor\',tgl:today,harga:0,susut:0,akum:0});render()">+ Tambah aset</button>':'Total'}</td><td class="num">${nn(t('harga'))}</td><td class="num">${nn(t('susut'))}</td><td class="num">${nn(t('akum'))}</td><td class="num">${nn(t('harga')-t('akum'))}</td>${ed?'<td></td>':''}</tr></tfoot></table></div>
 <p class="note" style="margin:12px 0 0">Angka di sini langsung dipakai neraca (Aset Tetap dan Akumulasi Penyusutan) dan laba rugi (Beban Penyusutan per bulan). Perhitungan penyusutan otomatis bisa ditambahkan nanti kalau dibutuhkan.</p></div>`}
function asetSet(i,f,v){ASET[i][f]=['harga','susut','akum'].includes(f)?(parseInt(String(v).replace(/\D/g,''))||0):v;render()}

/* ---------- PIUTANG ---------- */
let PF={st:'',src:'',plt:'',due:'',q:''},pGrp='tagihan';
const daysLate=jt=>Math.round((new Date(today)-new Date(jt))/864e5);
const stLbl={Selesai:'Sudah selesai',Berjalan:'Sedang berlangsung',Persiapan:'Belum mulai'};
function piutangRows(){return allInv().filter(i=>i.status!=='Lunas').map(i=>{const p=PLT.find(q=>q.kode===i.plt)||{},x=i.pes?PES.find(q=>q.id===i.pes):null,tot=invTotal(i),dib=i.paid||0;
 return {...i,tot,dib,sisa:tot-dib,pst:p.status,pnama:p.nama||'',inst:x?x.inst:i.klien,late:daysLate(i.jt)}}).filter(r=>r.sisa>0)}
const latePill=d=>d>0?`<span class="pill p-out">Telat ${d} hari</span>`:d===0?'<span class="pill p-warn">Jatuh tempo hari ini</span>':`<span class="pill p-mut">${-d} hari lagi</span>`;
const bukaBtn=r=>r.src==='Peserta'?`<a class="btn sm" style="text-decoration:none" href="#peserta" onclick="selBatch='${r.plt}';selPes='${r.pes}';docTab='i0'">Buka</a>`:`<a class="btn sm" style="text-decoration:none" href="#invoice" onclick="invF='Korporat'">Buka</a>`;
VIEWS.piutang=()=>{
 const all=piutangRows(),L=all.filter(r=>(!PF.st||r.pst===PF.st)&&(!PF.src||r.src===PF.src)&&(!PF.plt||r.plt===PF.plt)&&(!PF.due||(PF.due==='lewat'?r.late>0:r.late<=0))&&(!PF.q||(r.klien+' '+r.inst).toLowerCase().includes(PF.q.toLowerCase())));
 const sum=a=>a.reduce((s,r)=>s+r.sisa,0),lw=L.filter(r=>r.late>0),deb=new Set(L.map(r=>r.inst==='Perorangan'?r.klien:r.inst)).size;
 const B=[['Belum jatuh tempo',r=>r.late<=0,'var(--bar2)'],['Telat 1–30 hari',r=>r.late>0&&r.late<=30,'var(--warn)'],['Telat 31–60 hari',r=>r.late>30&&r.late<=60,'var(--out)'],['Telat > 60 hari',r=>r.late>60,'var(--ink)']].map(([l,f,c])=>[l,sum(L.filter(f)),c]),tot=sum(L)||1;
 const pltList=[...new Set(all.map(r=>r.plt))];
 let body;
 if(pGrp==='tagihan')body=`<table class="tbl"><thead><tr><th>Nama di invoice</th><th>Instansi</th><th>Pelatihan</th><th>Invoice</th><th class="num">Tagihan</th><th class="num">Dibayar</th><th class="num">Sisa</th><th>Jatuh tempo</th><th></th></tr></thead><tbody>
  ${L.sort((a,b)=>b.late-a.late).map(r=>`<tr><td><b>${esc(r.klien)}</b><div class="mut" style="font-size:12px">${r.src==='Peserta'?'Peserta':'Klien korporat'}</div></td><td>${esc(r.inst)}</td><td style="min-width:170px">${r.pnama?esc(r.pnama):`<span class="mut">${r.awal?'Tagihan sistem lama':esc(r.desk||'–')}</span>`}${r.pst?`<div><span class="pill ${stPill[r.pst]}">${stLbl[r.pst]}</span></div>`:''}</td><td class="mono" style="white-space:nowrap">${r.no}</td><td class="num">${nn(r.tot)}</td><td class="num">${nn(r.dib)}</td><td class="num out"><b>${nn(r.sisa)}</b></td><td style="white-space:nowrap">${tg(r.jt)}<div>${latePill(r.late)}</div></td><td><div class="row" style="flex-wrap:nowrap">${bukaBtn(r)}${ptgDelBtn(r)}</div></td></tr>`).join('')||'<tr><td colspan="9" class="mut">Tidak ada piutang untuk filter ini.</td></tr>'}
  </tbody><tfoot><tr><td colspan="6">Total ${L.length} tagihan</td><td class="num">${nn(sum(L))}</td><td colspan="2"></td></tr></tfoot></table>`;
 else if(pGrp==='perusahaan'){const g={};L.forEach(r=>{const k=r.inst==='Perorangan'?r.klien+' (perorangan)':r.inst;(g[k]=g[k]||[]).push(r)});
  body=`<table class="tbl"><thead><tr><th>Perusahaan / pembayar</th><th>Peserta / invoice</th><th>Pelatihan</th><th class="num">Sisa piutang</th><th>Paling telat</th></tr></thead><tbody>
  ${Object.entries(g).sort((a,b)=>sum(b[1])-sum(a[1])).map(([k,rs])=>`<tr><td><b>${esc(k)}</b></td><td style="font-size:12.5px">${rs.map(r=>esc(r.klien)+' · <span class="mono">'+r.no+'</span>').join('<br>')}</td><td style="font-size:12.5px">${[...new Set(rs.map(r=>r.pnama))].map(esc).join('<br>')}</td><td class="num out"><b>${nn(sum(rs))}</b></td><td>${latePill(Math.max(...rs.map(r=>r.late)))}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">Tidak ada piutang untuk filter ini.</td></tr>'}
  </tbody><tfoot><tr><td colspan="3">${Object.keys(g).length} pembayar</td><td class="num">${nn(sum(L))}</td><td></td></tr></tfoot></table>`}
 else{const g={};L.forEach(r=>(g[r.plt]=g[r.plt]||[]).push(r));
  body=`<table class="tbl"><thead><tr><th>Kode</th><th>Pelatihan</th><th>Status</th><th class="num">Tagihan belum lunas</th><th class="num">Lewat jatuh tempo</th><th class="num">Sisa piutang</th><th></th></tr></thead><tbody>
  ${Object.entries(g).map(([k,rs])=>{const p=PLT.find(q=>q.kode===k)||{};return `<tr><td class="mono">${k}</td><td>${esc(p.nama||'')}</td><td><span class="pill ${stPill[p.status]}">${stLbl[p.status]}</span></td><td class="num">${rs.length}</td><td class="num">${nn(sum(rs.filter(r=>r.late>0)))}</td><td class="num out"><b>${nn(sum(rs))}</b></td><td><button class="btn sm" onclick="PF.plt='${k}';pGrp='tagihan';render()">Lihat rincian</button></td></tr>`}).join('')||'<tr><td colspan="7" class="mut">Tidak ada piutang untuk filter ini.</td></tr>'}
  </tbody><tfoot><tr><td colspan="5">${Object.keys(g).length} pelatihan</td><td class="num">${nn(sum(L))}</td><td></td></tr></tfoot></table>`}
 return `<div class="card"><div class="filters">
  <div class="field"><label for="pf-st">Status pelatihan</label><select id="pf-st" onchange="PF.st=this.value;render()">${opt('','Semua',PF.st)+opt('Selesai','Sudah selesai',PF.st)+opt('Berjalan','Sedang berlangsung',PF.st)+opt('Persiapan','Belum mulai',PF.st)}</select></div>
  <div class="field"><label for="pf-src">Jenis tagihan</label><select id="pf-src" onchange="PF.src=this.value;render()">${opt('','Peserta & korporat',PF.src)+opt('Peserta','Peserta',PF.src)+opt('Korporat','Klien korporat',PF.src)}</select></div>
  <div class="field"><label for="pf-due">Jatuh tempo</label><select id="pf-due" onchange="PF.due=this.value;render()">${opt('','Semua',PF.due)+opt('lewat','Sudah lewat',PF.due)+opt('belum','Belum jatuh tempo',PF.due)}</select></div>
  <div class="field"><label for="pf-plt">Pelatihan</label><select id="pf-plt" onchange="PF.plt=this.value;render()">${opt('','Semua pelatihan',PF.plt)+pltList.map(k=>opt(k,k+' · '+pltN(k),PF.plt)).join('')}</select></div>
  <div class="field" style="flex:1;min-width:160px"><label for="pf-q">Cari nama / perusahaan</label><input id="pf-q" value="${esc(PF.q)}" placeholder="mis. Kalbe, Siti" onchange="PF.q=this.value;render()"></div>
  ${PF.st||PF.src||PF.due||PF.plt||PF.q?`<button class="btn" onclick="PF={st:'',src:'',plt:'',due:'',q:''};render()">Hapus filter</button>`:''}
 </div></div>
 <div class="grid g4">
  <div class="card kpi"><span class="l">Total piutang</span><span class="v out">${rp(sum(L))}</span><span class="d">${L.length} tagihan belum lunas</span></div>
  <div class="card kpi"><span class="l">Lewat jatuh tempo</span><span class="v">${rp(sum(lw))}</span><span class="d">${lw.length} tagihan perlu ditagih</span></div>
  <div class="card kpi"><span class="l">Belum jatuh tempo</span><span class="v">${rp(sum(L)-sum(lw))}</span><span class="d">${L.length-lw.length} tagihan</span></div>
  <div class="card kpi"><span class="l">Jumlah pembayar</span><span class="v">${deb}</span><span class="d">perusahaan / perorangan</span></div>
 </div>
 <div class="card"><h2>Umur piutang <small>dihitung dari jatuh tempo invoice, per ${tg(today)}</small></h2>
  <div style="display:flex;height:14px;border-radius:4px;overflow:hidden;background:var(--surface-2)">${B.map(b=>b[1]?`<div title="${b[0]}: ${rp(b[1])}" style="width:${(b[1]/tot*100).toFixed(2)}%;background:${b[2]}"></div>`:'').join('')}</div>
  <div class="grid g4" style="margin-top:10px">${B.map(b=>`<div class="kpi"><span class="l"><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${b[2]};margin-right:6px"></i>${b[0]}</span><span class="v" style="font-size:16px">${rp(b[1])}</span></div>`).join('')}</div>
 </div>
 <div class="row" style="justify-content:space-between"><div class="tabs" style="border:0">${[['tagihan','Per tagihan'],['perusahaan','Per perusahaan'],['pelatihan','Per pelatihan']].map(([k,l])=>`<button class="${pGrp===k?'on':''}" onclick="pGrp='${k}';render()">${l}</button>`).join('')}</div>
  <div class="row"><button class="btn sm" onclick="copyTagih()">Salin daftar tagihan</button><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh daftar piutang sebagai Excel. Di prototipe unduhan belum aktif.')">Unduh Excel</button></div></div>
 <div class="tbl-wrap">${body}</div>
 <p class="note">Piutang diambil otomatis dari invoice korporat dan invoice peserta yang belum lunas. Sisa tagihan peserta yang dipotong PPh 23 sudah dihitung dari nilai setelah potongan. Begitu pembayaran dicatat, tagihan otomatis hilang dari daftar ini.</p>`};
function copyTagih(){const L=piutangRows().filter(r=>(!PF.st||r.pst===PF.st)&&(!PF.src||r.src===PF.src)&&(!PF.plt||r.plt===PF.plt)&&(!PF.due||(PF.due==='lewat'?r.late>0:r.late<=0)));
 const t=L.map(r=>`${r.klien} (${r.inst}) · ${r.pnama} · ${r.no} · sisa ${rp(r.sisa)} · jatuh tempo ${tg(r.jt)}`).join('\n');
 const fb=()=>toast('Browser menolak menyalin. Pilih teks di tabel secara manual.');try{navigator.clipboard.writeText(t).then(()=>toast(L.length+' tagihan disalin. Bisa ditempel ke WhatsApp atau email.'),fb)}catch(e){fb()}}

/* ---------- BUAT / UBAH BATCH PELATIHAN ---------- */
let pltOpen=false,pltEditK=null;
const fmtRange=(a,b)=>{const[ya,ma,da]=a.split('-'),[yb,mb,db]=(b||a).split('-');return ma===mb&&ya===yb?(+da===+db?+da:+da+'–'+ +db)+' '+BLN[+ma-1]+' '+ya:+da+' '+BLN[+ma-1]+' – '+ +db+' '+BLN[+mb-1]+' '+yb};
const autoSt=(a,b)=>today<a?'Persiapan':today<=(b||a)?'Berjalan':'Selesai';
function nextPltKode(mulai){const pre='PLT-'+mulai.slice(2,4)+mulai.slice(5,7)+'-';return pre+String(PLT.filter(p=>p.kode.startsWith(pre)).length+1).padStart(2,'0')}
function pltForm(){const e=pltEditK?PLT.find(p=>p.kode===pltEditK):null,v=(k,d)=>e&&e[k]!=null?e[k]:d;
 if(BF.key!==(pltEditK||'new')){calInit(e);BF.key=pltEditK||'new'}
 return `<div class="card"><h2>${e?'Ubah batch '+e.kode:'Buat batch pelatihan baru'} <small>${e?'perubahan harga normal tidak mengubah harga peserta yang sudah terdaftar':'kode batch dibuat otomatis dari bulan mulai'}</small></h2>
 ${e?'':`<div class="filters" style="margin-bottom:12px"><div class="field" style="min-width:260px"><label for="b-copy">Salin dari batch sebelumnya (opsional)</label><select id="b-copy" onchange="pltCopy(this.value)">${opt('','Mulai dari kosong')+PLT.map(p=>opt(p.kode,p.kode+' · '+p.nama)).join('')}</select></div></div>`}
 <div class="form">
  <div class="field full"><label for="b-nama">Nama pelatihan & batch</label><input id="b-nama" value="${esc(v('nama',''))}" placeholder="mis. K3 Umum Batch 13"></div>
  <div class="field"><label for="b-tipe">Tipe</label><select id="b-tipe" onchange="$('b-klienw').hidden=this.value!=='IHT'">${opt('Publik','Publik (peserta daftar sendiri)',v('tipe','Publik'))+opt('IHT','In-house (IHT) untuk satu perusahaan',v('tipe','Publik'))}</select></div>
  <div class="field" id="b-klienw" ${v('tipe','Publik')==='IHT'?'':'hidden'}><label for="b-klien">Perusahaan klien (IHT)</label><input id="b-klien" value="${esc(v('klien',''))}" placeholder="mis. PT Kalbe Farma Tbk"><label for="b-pes" style="margin-top:8px">Jumlah peserta (sesuai kontrak)</label><input id="b-pes" type="number" min="1" value="${v('peserta',20)}"><label for="b-src" style="margin-top:8px">Klien didapat dari</label><select id="b-src">${srcOpts(v('src',''),'Pilih CS / alumni / marketing…')}</select></div>
  <div class="field full"><label for="b-mode">Cara mengatur jadwal</label><select id="b-mode" onchange="setMode(this.value)">${opt('rentang','Rentang tanggal: semua hari dari mulai sampai selesai dihitung, termasuk Sabtu & Minggu',BF.mode)+opt('custom','Pilih tanggal sendiri di kalender',BF.mode)}</select></div>
  <div class="field"><label for="b-mulai">Tanggal mulai</label><input type="date" id="b-mulai" value="${v('mulai',addDays(today,14))}" oninput="renderCal()"></div>
  <div class="field"><label for="b-selesai">Tanggal selesai</label><input type="date" id="b-selesai" value="${v('selesai',addDays(today,16))}" oninput="renderCal()"></div>
  <div class="full" id="b-rentang" hidden></div>
  <div class="full upbox" id="b-custom" ${BF.mode==='custom'?'':'hidden'}><div class="mut" style="font-size:12.5px">Klik tanggal untuk memilih atau membatalkannya. Sabtu dan Minggu ditandai merah. Tanggal mulai–selesai di atas bisa dipakai untuk mengisi cepat.</div>
   <div class="row"><button class="btn sm" type="button" onclick="calFromRange()">Isi dari tanggal mulai–selesai</button><button class="btn sm" type="button" onclick="calNoWeekend()">Buang Sabtu & Minggu</button><button class="btn sm" type="button" onclick="BF.hari.clear();renderCal()">Kosongkan</button></div>
   <div id="b-cal"></div></div>
  <div class="full note" id="b-sum"></div>
  <div class="field"><label for="b-harga">Harga normal per peserta (Rp)</label><input id="b-harga" inputmode="numeric" value="${v('harga','')}" placeholder="mis. 4500000"></div>
  <div class="field"><label for="b-kuota">Target / kuota peserta</label><input id="b-kuota" type="number" min="1" value="${v('kuota',30)}"></div><div class="field"><label for="b-skema">Skema (fee marketing)</label><select id="b-skema" onchange="const k=fmSk(this.value);if(k)$('b-tmin').value=k.target">${opt('','Pilih skema…',v('skema',''))+fmSet().skema.map(k=>opt(k.id,k.nama,v('skema',''))).join('')}</select></div><div class="field"><label for="b-tmin">Target minimal peserta (fee marketing)</label><input id="b-tmin" type="number" min="0" value="${v('targetMin','')}" placeholder="10, 13, atau 15"></div>
  <div class="field full"><label for="b-lok">Lokasi</label><input id="b-lok" value="${esc(v('lokasi',''))}" placeholder="mis. Hotel Santika Premiere, Jakarta / Online (Zoom)"></div>
  <div class="full row"><button class="btn pri" onclick="pltSave()">${e?'Simpan perubahan':'Buat batch'}</button><button class="btn" onclick="pltOpen=false;pltEditK=null;BF.key=null;render()">Batal</button><span class="err" id="b-err"></span></div>
  <div class="full note">Pendapatan dan biaya batch dibagi ke tiap bulan sesuai jumlah hari pelatihan di bulan itu. Status dihitung otomatis dari tanggal: <b>Belum mulai</b> sebelum tanggal mulai, <b>Sedang berlangsung</b> selama pelatihan, <b>Sudah selesai</b> setelah tanggal selesai. Setelah batch dibuat, peserta bisa diupload di menu Peserta & Pembayaran, dan RAB bisa dibuat untuk batch ini.</div>
 </div></div>`}
function pltCopy(k){if(!k)return;const s=PLT.find(p=>p.kode===k);const m=s.nama.match(/^(.*Batch )(\d+)$/);
 $('b-nama').value=m?m[1]+(+m[2]+1):s.nama+' (baru)';$('b-tipe').value=s.tipe;$('b-klienw').hidden=s.tipe!=='IHT';$('b-harga').value=s.harga;$('b-kuota').value=s.kuota||s.peserta||30;if(s.lokasi)$('b-lok').value=s.lokasi;
 toast('Nama, tipe, harga, dan kuota disalin dari '+s.nama+'. Tinggal atur tanggalnya.')}
function pltSave(){const nm=$('b-nama').value.trim(),h=readFileNum('b-harga'),e=$('b-err'),tipe=$('b-tipe').value,days=curDays(),cus=BF.mode==='custom';
 if(!nm){e.textContent='Isi nama pelatihan.';return}
 if(!days.length){e.textContent=cus?'Pilih minimal satu tanggal pelatihan di kalender.':'Isi tanggal mulai dan selesai (selesai tidak boleh sebelum mulai).';return}
 const a=days[0],b=days[days.length-1];
 if(!h){e.textContent='Isi harga normal per peserta.';return}if(tipe==='IHT'&&!$('b-klien').value.trim()){e.textContent='Isi nama perusahaan klien untuk IHT.';return}if(tipe==='IHT'&&!$('b-src').value){e.textContent='Pilih siapa yang membawa klien IHT ini.';return}
 const d={...(tipe==='IHT'?{peserta:+$('b-pes').value||0}:{}),nama:nm,tipe,klien:$('b-klien').value.trim(),src:tipe==='IHT'?$('b-src').value:'',mulai:a,selesai:b,hari:cus?days:null,tgl:cus?fmtDaysS(days):fmtRange(a,b),bln:a.slice(0,7),harga:h,kuota:+$('b-kuota').value||0,skema:$('b-skema')?$('b-skema').value:'',targetMin:$('b-tmin')?(+$('b-tmin').value||0):0,lokasi:$('b-lok').value.trim(),status:autoSt(a,b)};
 if(pltEditK){Object.assign(PLT.find(p=>p.kode===pltEditK),d);toast('Batch '+pltEditK+' diperbarui.');selPlt=pltEditK}
 else{const kode=nextPltKode(a);PLT.push({kode,peserta:0,biaya:{},...d});selPlt=kode;selBatch=kode;toast('Batch '+kode+' · '+nm+' dibuat.')}
 pltOpen=false;pltEditK=null;BF.key=null;render()}

/* ---------- JADWAL BATCH & PENGAKUAN PER HARI ---------- */
const addDay=s=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)};
const rangeDays=(a,b)=>{const r=[];for(let d=a;d<=b&&r.length<400;d=addDay(d))r.push(d);return r};
const dow=s=>new Date(s+'T00:00:00Z').getUTCDay();
const pltDays=p=>p.hari&&p.hari.length?p.hari:(p.mulai?rangeDays(p.mulai,p.selesai||p.mulai):[]);
const shareIn=(p,ym)=>{const d=pltDays(p);return d.length?d.filter(x=>x.startsWith(ym)).length/d.length:(p.bln===ym?1:0)};
const shareTo=(p,dt)=>{const d=pltDays(p);return d.length?d.filter(x=>x<=dt).length/d.length:0};
const pltMonths=p=>{const d=pltDays(p);return d.length?[...new Set(d.map(x=>x.slice(0,7)))]:[p.bln]};
const blnL=ym=>BLN[+ym.slice(5)-1]+' '+ym.slice(0,4);
/* versi sederhana: kelompokkan per bulan, tiap bulan berisi rentang hari berturut-turut */
function fmtDaysS(ds){const byM={};ds.forEach(d=>{(byM[d.slice(0,7)]=byM[d.slice(0,7)]||[]).push(+d.slice(8))});
 return Object.entries(byM).map(([m,arr])=>{const parts=[];arr.forEach(n=>{const l=parts[parts.length-1];if(l&&l[1]+1===n)l[1]=n;else parts.push([n,n])});
  return parts.map(([a,b])=>a===b?a:a+'–'+b).join(', ')+' '+blnL(m)}).join(' · ')}
function splitTbl(p,withMoney){const d=pltDays(p),ms=pltMonths(p),pe=pltPend(p),bi=pltBiaya(p);
 return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bulan</th><th class="num">Hari</th><th class="num">Porsi</th>${withMoney?'<th class="num">Pendapatan</th><th class="num">Biaya</th><th class="num">Laba</th>':''}</tr></thead><tbody>
 ${ms.map(m=>{const n=d.filter(x=>x.startsWith(m)).length,f=d.length?n/d.length:1;return `<tr><td>${blnL(m)}</td><td class="num">${n}</td><td class="num">${pct(f,1)}</td>${withMoney?`<td class="num">${nn(pe*f)}</td><td class="num">${nn(bi*f)}</td><td class="num"><b>${nn((pe-bi)*f)}</b></td>`:''}</tr>`}).join('')}
 </tbody>${withMoney?`<tfoot><tr><td>Total</td><td class="num">${d.length}</td><td class="num">100%</td><td class="num">${nn(pe)}</td><td class="num">${nn(bi)}</td><td class="num">${nn(pe-bi)}</td></tr></tfoot>`:''}</table></div>`}

/* kalender pilih tanggal (seperti LMS) */
let BF={mode:'rentang',hari:new Set(),ym:''};
function calInit(e){BF={mode:e&&e.hari?'custom':'rentang',hari:new Set(e?pltDays(e):[]),ym:(e&&e.mulai||addDays(today,14)).slice(0,7)}}
function calMove(n){let[y,m]=BF.ym.split('-').map(Number);m+=n;if(m<1){m=12;y--}if(m>12){m=1;y++}BF.ym=y+'-'+String(m).padStart(2,'0');renderCal()}
function calTog(d){BF.hari.has(d)?BF.hari.delete(d):BF.hari.add(d);renderCal()}
function calFromRange(){const a=$('b-mulai').value,b=$('b-selesai').value;if(!a||!b||b<a){toast('Isi tanggal mulai dan selesai yang benar dulu.');return}rangeDays(a,b).forEach(d=>BF.hari.add(d));BF.ym=a.slice(0,7);renderCal()}
function calNoWeekend(){[...BF.hari].forEach(d=>{if([0,6].includes(dow(d)))BF.hari.delete(d)});renderCal()}
function setMode(m){BF.mode=m;$('b-rentang').hidden=m!=='rentang';$('b-custom').hidden=m!=='custom';renderCal()}
function curDays(){if(BF.mode==='custom')return[...BF.hari].sort();const a=$('b-mulai')&&$('b-mulai').value,b=$('b-selesai')&&$('b-selesai').value;return a&&b&&b>=a?rangeDays(a,b):[]}
function renderCal(){const el=$('b-cal');if(el&&BF.mode==='custom'){const[y,m]=BF.ym.split('-').map(Number),first=BF.ym+'-01',n=new Date(Date.UTC(y,m,0)).getUTCDate(),off=(dow(first)+6)%7;
  let h=`<div class="row" style="justify-content:space-between;margin-bottom:6px"><button class="btn sm" type="button" onclick="calMove(-1)" aria-label="Bulan sebelumnya">‹</button><b>${BLNF[m-1]} ${y}</b><button class="btn sm" type="button" onclick="calMove(1)" aria-label="Bulan berikutnya">›</button></div><div class="cal">`;
  h+=['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(d=>`<span class="cal-h">${d}</span>`).join('')+'<span></span>'.repeat(off);
  for(let i=1;i<=n;i++){const d=BF.ym+'-'+String(i).padStart(2,'0'),we=[0,6].includes(dow(d));h+=`<button type="button" class="cal-d ${BF.hari.has(d)?'on':''} ${we?'we':''}" aria-pressed="${BF.hari.has(d)}" onclick="calTog('${d}')">${i}</button>`}
  el.innerHTML=h+'</div>'}
 const s=$('b-sum');if(!s)return;const ds=curDays();if(!ds.length){s.innerHTML='<span class="mut">Belum ada tanggal pelatihan.</span>';return}
 const we=ds.filter(d=>[0,6].includes(dow(d))).length,ms=[...new Set(ds.map(d=>d.slice(0,7)))];
 s.innerHTML=`<b>${ds.length} hari pelatihan</b>${we?' (termasuk '+we+' hari Sabtu/Minggu)':''}: ${fmtDaysS(ds)}<br>Pembagian pendapatan & biaya: ${ms.map(m=>{const c=ds.filter(d=>d.startsWith(m)).length;return `<b>${blnL(m)}</b> ${c} hari (${pct(c/ds.length,1)})`}).join(' · ')}`}

/* ---------- PENGGUNA & AKSES ---------- */
let USERS=[];
let AUDIT=[];
let uEdit=null,uAdd=false;
const ROLE_DESC={'Direktur':'Melihat semua, menyetujui pengajuan dana, mengunci saldo awal, kelola pengguna','General Manager':'Melihat semua menu dan laporan, mengajukan dana, membuat RAB dan batch','Admin Keuangan':'Input transaksi, peserta, pembayaran, invoice, kuitansi, pencairan dana, kelola kas'};
const meUser=()=>USERS.find(u=>u.id===CUR)||USERS.find(u=>u.peran===ROLE&&u.aktif)||USERS[0];
const nowStr=()=>today+' '+new Date().toTimeString().slice(0,5);
function audit(t){AUDIT.unshift([nowStr(),meUser().nama,t])}
VIEWS.pengguna=()=>{const boss=ROLE==='Direktur',me=meUser(),R=Object.keys(ROLES);
 const PERM=[['Lihat semua menu & laporan',()=>true],['Input transaksi, transfer, peserta & pembayaran',r=>ROLES[r].cair],['Buat invoice & kuitansi',r=>ROLES[r].cair],['Buat batch, RAB & ajukan dana',r=>r!=='Direktur'||true],
  ['Setujui / tolak pengajuan dana',r=>ROLES[r].approve],['Cairkan dana',r=>ROLES[r].cair],['Kelola kas & aset tetap',r=>ROLES[r].kelola],['Migrasi data dari Kledo',r=>ROLES[r].kelola],['Kunci saldo awal',r=>r==='Direktur'],['Kelola pengguna & hak akses',r=>r==='Direktur']];
 return `<div class="split">
 <div class="card"><h2>Akun saya <small>${esc(me.email)}</small></h2>
  <div class="kpi"><span class="v" style="font-size:18px">${esc(me.nama)}</span><span class="d"><span class="pill p-acc">${me.peran}</span> · login terakhir ${me.login}</span></div>
  <h2 style="margin-top:16px">Tanda tangan <small>dipakai otomatis di invoice & kuitansi yang kamu buat</small></h2>
  ${me.ttd?`<div class="row" style="gap:14px"><div style="background:#fff;border:1px solid var(--line);border-radius:6px;padding:6px 12px"><img src="${me.ttd}" alt="Tanda tangan tersimpan" style="height:56px;display:block"></div><button class="btn sm danger" onclick="sigDel()">Hapus</button></div><div class="mut" style="font-size:12px;margin-top:6px">Gambar ulang di bawah untuk mengganti.</div>`:'<div class="mut" style="font-size:12.5px">Belum ada tanda tangan. Dokumen akan menampilkan kolom tanda tangan kosong.</div>'}
  <canvas id="sig-c" width="560" height="170" style="width:100%;max-width:380px;aspect-ratio:560/170;background:#fff;border:1.5px dashed var(--line);border-radius:6px;touch-action:none;cursor:crosshair;display:block;margin-top:8px" aria-label="Kotak untuk menggambar tanda tangan"></canvas>
  <div class="row" style="margin-top:8px"><button class="btn sm pri" onclick="sigSave()">Simpan tanda tangan</button><button class="btn sm" onclick="sigClear()">Bersihkan</button><label class="btn sm" for="sig-f">Unggah gambar (PNG/JPG)</label><input type="file" id="sig-f" accept="image/png,image/jpeg" hidden onchange="sigUpload(this.files[0])"></div>
  <h2 style="margin-top:16px">Ganti password</h2><div class="form">
   <div class="field full"><label for="pw-old">Password lama</label><input type="password" id="pw-old" autocomplete="current-password"></div>
   <div class="field"><label for="pw-new">Password baru</label><input type="password" id="pw-new" autocomplete="new-password"></div>
   <div class="field"><label for="pw-new2">Ulangi password baru</label><input type="password" id="pw-new2" autocomplete="new-password"></div>
   <div class="full row"><button class="btn pri" onclick="gantiPw()">Simpan password</button><span class="err" id="pw-err"></span></div>
   <div class="full mut" style="font-size:12px">Minimal 8 karakter, campuran huruf dan angka.</div></div>
 </div>
 <div class="card"><h2>Hak akses per peran</h2>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Yang bisa dilakukan</th>${R.map(r=>`<th style="text-align:center">${r}</th>`).join('')}</tr></thead><tbody>
  ${PERM.map(([l,f])=>`<tr><td>${l}</td>${R.map(r=>`<td style="text-align:center">${f(r)?'<span class="in" aria-label="ya">✓</span>':'<span class="mut" aria-label="tidak">–</span>'}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div></div></div>
 <div class="card"><h2>Pengguna <small>${USERS.filter(u=>u.aktif).length} aktif · ${USERS.filter(u=>!u.aktif).length} nonaktif</small>${boss?`<button class="btn pri sm" onclick="uAdd=!uAdd;uEdit=null;render()">${uAdd?'Tutup form':'+ Tambah pengguna'}</button>`:''}</h2>
  ${uAdd&&boss?`<div class="upbox" style="margin-bottom:14px"><div class="form">
   <div class="field"><label for="un-nama">Nama lengkap</label><input id="un-nama"></div>
   <div class="field"><label for="un-email">Email (untuk login)</label><input id="un-email" type="email"></div>
   <div class="field"><label for="un-peran">Peran</label><select id="un-peran" onchange="$('un-desc').textContent=ROLE_DESC[this.value]">${R.map(r=>opt(r,r,'Admin Keuangan')).join('')}</select></div>
   <div class="field"><label>Hak akses peran ini</label><div class="mut" style="font-size:12.5px;padding-top:6px" id="un-desc">${ROLE_DESC['Admin Keuangan']}</div></div>
   <div class="full row"><button class="btn pri" onclick="addUser()">Buat akun</button><span class="err" id="un-err"></span></div>
   <div class="full mut" style="font-size:12px">Sistem membuat password sementara. Pengguna wajib menggantinya saat login pertama.</div></div></div>`:''}
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Status</th><th>Login terakhir</th>${boss?'<th></th>':''}</tr></thead><tbody>
  ${USERS.map(u=>uEdit===u.id?`<tr class="sel"><td><input id="ue-nama" aria-label="Nama" value="${esc(u.nama)}" style="width:170px"></td><td><input id="ue-email" aria-label="Email" value="${esc(u.email)}" style="width:180px"></td><td><select id="ue-peran" aria-label="Peran">${R.map(r=>opt(r,r,u.peran)).join('')}</select></td><td>${u.aktif?'<span class="pill p-in">Aktif</span>':'<span class="pill p-mut">Nonaktif</span>'}</td><td class="num">${u.login}</td><td><div class="row"><button class="btn sm pri" onclick="saveUser(${u.id})">Simpan</button><button class="btn sm" onclick="uEdit=null;render()">Batal</button></div></td></tr>`
  :`<tr><td><b class="${u.aktif?'':'mut'}">${esc(u.nama)}</b>${u.id===me.id?' <span class="pill p-acc">kamu</span>':''}</td><td class="mono">${esc(u.email)}</td><td>${u.peran}</td><td>${u.aktif?'<span class="pill p-in">Aktif</span>':'<span class="pill p-mut">Nonaktif</span>'}</td><td class="num">${u.login}</td>
   ${boss?`<td><div class="row"><button class="btn sm" onclick="uEdit=${u.id};uAdd=false;render()">Ubah</button><button class="btn sm" onclick="resetPw(${u.id})">Reset password</button>${u.id===me.id?'':`<button class="btn sm ${u.aktif?'danger':''}" onclick="togUser(${u.id})">${u.aktif?'Nonaktifkan':'Aktifkan'}</button>`}</div></td>`:''}</tr>`).join('')}
  </tbody></table></div>
  ${boss?'':'<p class="note" style="margin:12px 0 0">Hanya Direktur yang bisa menambah pengguna, mengubah peran, mereset password, dan menonaktifkan akun.</p>'}
  <p class="note" style="margin:12px 0 0">Akun tidak dihapus, hanya dinonaktifkan. Dengan begitu riwayat siapa mencatat apa tetap utuh, dan akun yang nonaktif tidak bisa login lagi.</p></div>
 <div class="card"><h2>Log aktivitas <small>siapa melakukan apa, untuk pemeriksaan</small></h2>
  <div class="tbl-wrap" style="max-height:320px;overflow-y:auto"><table class="tbl"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th></tr></thead><tbody>
  ${AUDIT.map(a=>`<tr><td class="num">${a[0]}</td><td style="white-space:nowrap">${esc(a[1])}</td><td>${esc(a[2])}</td></tr>`).join('')}
  </tbody></table></div>
  <p class="note" style="margin:12px 0 0">Di versi final semua aktivitas tercatat otomatis: transaksi, perubahan data, persetujuan, login, dan perubahan hak akses.</p></div>`};
function gantiPw(){const o=$('pw-old').value,n=$('pw-new').value,n2=$('pw-new2').value,e=$('pw-err');
 if(!o){e.textContent='Isi password lama.';return}if(n.length<8||!/[a-zA-Z]/.test(n)||!/\d/.test(n)){e.textContent='Password baru minimal 8 karakter dengan huruf dan angka.';return}
 if(n!==n2){e.textContent='Ulangan password baru tidak sama.';return}audit('Mengganti password sendiri');toast('Password diganti. Gunakan password baru di login berikutnya.');render()}
function addUser(){const nm=$('un-nama').value.trim(),em=$('un-email').value.trim().toLowerCase(),pr=$('un-peran').value,e=$('un-err');
 if(!nm){e.textContent='Isi nama.';return}if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){e.textContent='Email tidak valid.';return}
 if(USERS.some(u=>u.email===em)){e.textContent='Email sudah dipakai akun lain.';return}
 USERS.push({id:Date.now(),nama:nm,email:em,peran:pr,aktif:true,login:'belum pernah'});audit('Membuat akun '+nm+' sebagai '+pr);uAdd=false;
 toast('Akun '+nm+' dibuat. Di versi final password sementara ditampilkan sekali untuk diberikan ke pengguna.');render()}
function saveUser(id){const u=USERS.find(x=>x.id===id),pr=$('ue-peran').value,nm=$('ue-nama').value.trim();if(!nm){toast('Nama tidak boleh kosong.');return}
 if(u.peran==='Direktur'&&pr!=='Direktur'&&USERS.filter(x=>x.aktif&&x.peran==='Direktur').length===1){toast('Harus ada minimal satu Direktur aktif.');return}
 if(pr!==u.peran)audit('Mengubah peran '+u.nama+' dari '+u.peran+' menjadi '+pr);Object.assign(u,{nama:nm,email:$('ue-email').value.trim(),peran:pr});uEdit=null;toast('Data '+nm+' disimpan.');render()}
function resetPw(id){const u=USERS.find(x=>x.id===id);audit('Mereset password '+u.nama);toast('Password '+u.nama+' direset. Di versi final password sementara ditampilkan sekali untuk diberikan ke pengguna.');render()}
function togUser(id){const u=USERS.find(x=>x.id===id);u.aktif=!u.aktif;audit((u.aktif?'Mengaktifkan':'Menonaktifkan')+' akun '+u.nama);toast('Akun '+u.nama+(u.aktif?' aktif lagi.':' dinonaktifkan dan tidak bisa login.'));render()}

/* ---------- PERSEDIAAN PERLENGKAPAN PESERTA ---------- */
/* Pembelian gelondongan dicatat sebagai persediaan (aset). Saat dipakai batch, nilainya pindah jadi biaya batch itu dengan harga rata-rata. */
let ITEMS=[];
let MOV=[];
const itemN=id=>(ITEMS.find(i=>i.id===id)||{}).nama||id;
const pltUse=p=>MOV.filter(m=>m.jenis==='pakai'&&m.plt===p.kode);
const useVal=m=>-m.qty*m.harga;
const nilaiPersediaan=()=>ITEMS.reduce((s,i)=>s+i.stok*i.avg,0);
let invTab='stok',invForm='';
VIEWS.persediaan=()=>{const r=ROLES[ROLE],canBuy=r.cair,canUse=r.cair||ROLE==='General Manager',low=ITEMS.filter(i=>i.stok<i.min);
 const totUse=MOV.filter(m=>m.jenis==='pakai').reduce((s,m)=>s+useVal(m),0);
 return `<div class="grid g4">
  <div class="card kpi"><span class="l">Nilai persediaan</span><span class="v">${rp(nilaiPersediaan())}</span><span class="d">masuk neraca sebagai aset</span></div>
  <div class="card kpi"><span class="l">Jenis barang</span><span class="v">${ITEMS.length}</span><span class="d">${ITEMS.reduce((s,i)=>s+i.stok,0).toLocaleString('id-ID')} unit di gudang</span></div>
  <div class="card kpi"><span class="l">Sudah dibebankan ke batch</span><span class="v">${rp(totUse)}</span><span class="d">dari ${new Set(MOV.filter(m=>m.plt).map(m=>m.plt)).size} batch</span></div>
  <div class="card kpi"><span class="l">Stok menipis</span><span class="v ${low.length?'out':''}">${low.length}</span><span class="d">${low.map(i=>esc(i.nama)).join(', ')||'semua aman'}</span></div>
 </div>
 <div class="card"><div class="row" style="justify-content:space-between">
  <div class="tabs" style="border:0">${[['stok','Stok barang'],['kartu','Kartu stok (riwayat)']].map(([k,l])=>`<button class="${invTab===k?'on':''}" onclick="invTab='${k}';render()">${l}</button>`).join('')}</div>
  <div class="row">${canBuy?`<button class="btn ${invForm==='beli'?'':'pri'}" onclick="invForm=invForm==='beli'?'':'beli';render()">${invForm==='beli'?'Tutup':'Catat pembelian'}</button>`:''}${canUse?`<button class="btn ${invForm==='pakai'?'':'pri'}" onclick="invForm=invForm==='pakai'?'':'pakai';render()">${invForm==='pakai'?'Tutup':'Pakai untuk batch'}</button>`:''}${canBuy?`<button class="btn" onclick="invForm=invForm==='opname'?'':'opname';render()">${invForm==='opname'?'Tutup':'Stock opname'}</button>`:''}</div></div>
 ${invForm==='beli'?`<div class="upbox" style="margin-top:12px"><b>Catat pembelian gelondongan</b><div class="form">
  <div class="field"><label for="iv-src">Sumber</label><select id="iv-src" onchange="$('iv-kasw').hidden=$('iv-tglw').hidden=this.value==='awal'">${opt('beli','Dibeli (uang keluar dari kas)')+opt('awal','Stok awal saat mulai pakai sistem')}</select></div>
  <div class="field"><label for="iv-item">Barang</label><select id="iv-item" onchange="$('iv-neww').hidden=this.value!=='_new'">${ITEMS.map(i=>opt(i.id,i.nama)).join('')+opt('_new','+ Barang baru…')}</select></div>
  <div class="field" id="iv-neww" ${ITEMS.length?'hidden':''}><label for="iv-new">Nama barang baru, satuan & dibebankan ke</label><div class="row"><input id="iv-new" placeholder="mis. Topi safety" style="flex:1"><input id="iv-sat" placeholder="pcs" style="width:70px"><select id="iv-kat" aria-label="Dibebankan ke">${opt('perlengkapan','Perlengkapan peserta')+opt('modul','Modul & ATK')}</select></div></div>
  <div class="field"><label for="iv-qty">Jumlah dibeli</label><input id="iv-qty" type="number" min="1" placeholder="100"></div>
  <div class="field"><label for="iv-hrg">Harga per satuan (Rp)</label><input id="iv-hrg" inputmode="numeric" placeholder="85000"></div>
  <div class="field" id="iv-kasw"><label for="iv-kas">Dibayar dari kas</label><select id="iv-kas">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select></div>
  <div class="field" id="iv-tglw"><label for="iv-tgl">Tanggal</label><input type="date" id="iv-tgl" value="${today}"></div>
  <div class="full row"><button class="btn pri" onclick="invBeli()">Simpan pembelian</button><span class="err" id="iv-err"></span></div>
  <div class="full mut" style="font-size:12px">Pembelian tidak langsung jadi biaya. Uangnya keluar dari kas dan nilainya masuk persediaan. Biaya baru diakui saat barang dipakai batch.</div></div></div>`:''}
 ${invForm==='pakai'?`<div class="upbox" style="margin-top:12px"><b>Pakai untuk batch</b><div class="form">
  <div class="field"><label for="iu-plt">Batch</label><select id="iu-plt">${PLT.filter(p=>p.status!=='Selesai').concat(PLT.filter(p=>p.status==='Selesai')).map(p=>opt(p.kode,p.kode+' · '+p.nama,usePlt)).join('')}</select></div>
  <div class="field"><label for="iu-tgl">Tanggal keluar gudang</label><input type="date" id="iu-tgl" value="${today}"></div>
  <div class="full"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Barang</th><th class="num">Stok</th><th class="num">Harga rata-rata</th><th class="num">Dipakai</th></tr></thead><tbody>
  ${ITEMS.map(i=>`<tr><td>${esc(i.nama)}</td><td class="num">${i.stok} ${i.satuan}</td><td class="num">${nn(i.avg)}</td><td class="num"><input id="iu-${i.id}" aria-label="Jumlah ${esc(i.nama)}" type="number" min="0" max="${i.stok}" placeholder="0" style="width:80px" oninput="invUseSum()"></td></tr>`).join('')}
  </tbody></table></div></div>
  <div class="full row"><button class="btn sm" type="button" onclick="invFillPes()">Isi sesuai jumlah peserta</button><span class="mut" style="font-size:12.5px" id="iu-sum">Total dibebankan ke batch: Rp 0</span></div>
  <div class="full row"><button class="btn pri" onclick="invPakai()">Keluarkan dari gudang</button><span class="err" id="iu-err"></span></div></div></div>`:''}
 ${invForm==='opname'?`<div class="upbox" style="margin-top:12px"><b>Stock opname</b> <span class="mut" style="font-size:12.5px">Isi jumlah hasil hitung fisik. Selisih dicatat sebagai beban, bukan biaya batch.</span><div class="form">
  <div class="field"><label for="io-item">Barang</label><select id="io-item">${ITEMS.map(i=>opt(i.id,i.nama+' (tercatat '+i.stok+' '+i.satuan+')')).join('')}</select></div>
  <div class="field"><label for="io-fis">Jumlah fisik</label><input id="io-fis" type="number" min="0"></div>
  <div class="field full"><label for="io-ket">Alasan selisih</label><input id="io-ket" placeholder="mis. 2 ransel rusak kena air"></div>
  <div class="full row"><button class="btn pri" onclick="invOpname()">Simpan hasil opname</button><span class="err" id="io-err"></span></div></div></div>`:''}
 </div>
 ${invTab==='stok'?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Barang</th><th>Dibebankan ke</th><th class="num">Stok</th><th class="num">Harga rata-rata</th><th class="num">Nilai stok</th><th class="num">Batas minimum</th><th>Status</th></tr></thead><tbody>
  ${ITEMS.map(i=>`<tr><td><b>${esc(i.nama)}</b></td><td>${BKAT[i.kat][1]} <span class="mono mut">${BKAT[i.kat][0]}</span></td><td class="num">${i.stok.toLocaleString('id-ID')} ${i.satuan}</td><td class="num">${nn(i.avg)}</td><td class="num">${nn(i.stok*i.avg)}</td><td class="num">${i.min}</td><td>${i.stok<i.min?'<span class="pill p-warn">Menipis, segera beli</span>':'<span class="pill p-in">Aman</span>'}</td></tr>`).join('')}
  </tbody><tfoot><tr><td colspan="4">Total nilai persediaan</td><td class="num">${nn(nilaiPersediaan())}</td><td colspan="2"></td></tr></tfoot></table></div>`
 :`<div class="tbl-wrap" style="max-height:480px;overflow-y:auto"><table class="tbl"><thead><tr><th>Tanggal</th><th>Barang</th><th>Jenis</th><th>Keterangan</th><th class="num">Masuk</th><th class="num">Keluar</th><th class="num">Harga</th><th class="num">Nilai</th><th></th></tr></thead><tbody>
  ${MOV.slice().sort((a,b)=>a.tgl<b.tgl?1:-1).map(m=>`<tr><td class="num">${tg(m.tgl)}</td><td>${esc(itemN(m.item))}</td><td>${m.jenis==='beli'?'<span class="pill p-in">Pembelian</span>':m.jenis==='pakai'?'<span class="pill p-tr">Dipakai batch</span>':'<span class="pill p-warn">Opname</span>'}</td><td>${m.jenis==='pakai'?'<span class="mono">'+m.plt+'</span> '+esc(pltN(m.plt)):esc(m.ket||'')}</td><td class="num in">${m.qty>0?m.qty:''}</td><td class="num out">${m.qty<0?-m.qty:''}</td><td class="num">${nn(m.harga)}</td><td class="num">${nn(Math.abs(m.qty*m.harga))}</td><td>${movUndoBtn(m)}</td></tr>`).join('')}
  </tbody></table></div>`}
 <p class="note">Harga rata-rata dihitung ulang setiap ada pembelian baru. Contoh: stok 48 ransel × Rp 85.000, lalu beli 100 ransel × Rp 90.000, maka harga rata-rata jadi Rp 88.378. Barang yang dipakai batch dibebankan dengan harga rata-rata saat itu.</p>`};
let usePlt='';
function invUseSum(){let t=0;ITEMS.forEach(i=>{t+=(+$('iu-'+i.id).value||0)*i.avg});$('iu-sum').textContent='Total dibebankan ke batch: '+rp(t)}
function invFillPes(){const p=PLT.find(x=>x.kode===$('iu-plt').value),n=p.peserta||p.kuota||0;ITEMS.forEach(i=>{if(i.kat==='perlengkapan'||(i.kat==='modul'&&p.nama.includes('K3 Umum')))$('iu-'+i.id).value=Math.min(n,i.stok)});invUseSum();toast('Diisi '+n+' per barang sesuai jumlah peserta '+p.nama+'. Ubah kalau perlu.')}
function invBeli(){if(lockErr($('iv-tgl').value)){$('iv-err').textContent=lockErr($('iv-tgl').value);return}const e=$('iv-err'),q=+$('iv-qty').value||0,h=readFileNum('iv-hrg'),kas=$('iv-kas').value;let id=$('iv-item').value;
 if(id==='_new'){const nm=$('iv-new').value.trim();if(!nm){e.textContent='Isi nama barang baru.';return}id='I'+Date.now().toString(36);ITEMS.push({id,nama:nm,satuan:$('iv-sat').value.trim()||'pcs',kat:'perlengkapan',stok:0,avg:0,min:0})}
 if(!q||!h){e.textContent='Isi jumlah dan harga per satuan.';return}if(saldo(kas)<q*h){e.textContent='Saldo '+kasN(kas)+' tidak cukup.';return}
 const i=ITEMS.find(x=>x.id===id),na=Math.round((i.stok*i.avg+q*h)/(i.stok+q));i.avg=na;i.stok+=q;
 const tgl=$('iv-tgl').value;MOV.push({tgl,item:id,jenis:'beli',qty:q,harga:h,kas,ket:'Beli '+q+' '+i.satuan+' '+i.nama});
 TRX.push({tgl,kas,coa:'1-1601',ket:'Beli '+q+' '+i.satuan+' '+i.nama+' (masuk persediaan)',plt:'',masuk:0,keluar:q*h});
 invForm='';toast('Pembelian '+q+' '+i.satuan+' '+i.nama+' dicatat. Harga rata-rata sekarang '+rp(na)+'.');render()}
function invPakai(){const p=$('iu-plt').value,tgl=$('iu-tgl').value,e=$('iu-err');if(lockErr(tgl)){e.textContent=lockErr(tgl);return}let t=0,n=0;
 for(const i of ITEMS){const q=+$('iu-'+i.id).value||0;if(q>i.stok){e.textContent='Stok '+i.nama+' hanya '+i.stok+'.';return}}
 ITEMS.forEach(i=>{const q=+$('iu-'+i.id).value||0;if(!q)return;i.stok-=q;MOV.push({tgl,item:i.id,jenis:'pakai',qty:-q,harga:i.avg,plt:p});t+=q*i.avg;n++});
 if(!n){e.textContent='Isi jumlah minimal satu barang.';return}usePlt=p;invForm='';toast(rp(t)+' dibebankan ke '+pltN(p)+'. Stok gudang berkurang.');render()}
function invOpname(){const id=$('io-item').value,i=ITEMS.find(x=>x.id===id),f=$('io-fis').value,e=$('io-err');if(f===''){e.textContent='Isi jumlah fisik.';return}
 const d=+f-i.stok;if(!d){invForm='';toast('Stok '+i.nama+' sudah sesuai catatan.');render();return}if(!$('io-ket').value.trim()){e.textContent='Tulis alasan selisih.';return}
 MOV.push({tgl:today,item:id,jenis:'opname',qty:d,harga:i.avg,ket:$('io-ket').value.trim()});i.stok+=d;invForm='';toast('Stok '+i.nama+' disesuaikan '+(d>0?'+':'')+d+'. '+(d<0?'Selisih '+rp(-d*i.avg)+' dicatat sebagai beban.':''));render()}

/* ---------- TANDA TANGAN PEMILIK AKUN ---------- */
const SIG_DEMO='data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100"><path d="M20 70 C 40 20, 60 20, 62 55 S 80 85, 95 45 S 120 20, 128 60 C 132 80, 150 30, 170 50 S 200 70, 215 40 C 225 25, 240 60, 280 35" fill="none" stroke="#10233A" stroke-width="3" stroke-linecap="round"/><path d="M40 82 L 250 78" fill="none" stroke="#10233A" stroke-width="1.5" stroke-linecap="round"/></svg>');
const userBy=id=>USERS.find(u=>u.id===id)||USERS.find(u=>u.peran==='Admin Keuangan'&&u.aktif)||USERS.find(u=>u.id===CUR)||USERS[0]||{nama:'',peran:'',ttd:null};
function sigBlock(by,pre){const u=userBy(by||3);return `${pre}<div class="sp" style="display:flex;align-items:center;justify-content:center">${u.ttd?`<img src="${u.ttd}" alt="Tanda tangan ${esc(u.nama)}" style="max-height:54px;max-width:170px">`:''}</div><b>${esc(u.nama)}</b><div style="color:#777">${u.peran}</div>`}
let sigDraw=false,sigDirty=false;
function sigInit(){const c=$('sig-c');if(!c)return;const x=c.getContext('2d');x.lineWidth=2.4;x.lineCap='round';x.lineJoin='round';x.strokeStyle='#10233A';sigDirty=false;
 const pos=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};
 c.onpointerdown=e=>{sigDraw=true;sigDirty=true;c.setPointerCapture(e.pointerId);const[a,b]=pos(e);x.beginPath();x.moveTo(a,b)};
 c.onpointermove=e=>{if(!sigDraw)return;const[a,b]=pos(e);x.lineTo(a,b);x.stroke()};
 c.onpointerup=c.onpointercancel=()=>{sigDraw=false}}
function sigClear(){const c=$('sig-c');c.getContext('2d').clearRect(0,0,c.width,c.height);sigDirty=false}
function sigSave(){if(!sigDirty){toast('Gambar tanda tangan dulu di kotak putih.');return}meUser().ttd=$('sig-c').toDataURL('image/png');audit('Memperbarui tanda tangan');toast('Tanda tangan disimpan. Dipakai otomatis di invoice dan kuitansi yang kamu buat.');render()}
function sigUpload(f){if(!f)return;if(!/^image\/(png|jpeg)$/.test(f.type)){toast('File harus PNG atau JPG.');return}if(f.size>1048576){toast('Ukuran gambar maksimal 1 MB.');return}
 const rd=new FileReader();rd.onload=()=>{meUser().ttd=rd.result;audit('Mengunggah gambar tanda tangan');toast('Tanda tangan diunggah. Gunakan PNG berlatar transparan supaya rapi di dokumen.');render()};rd.readAsDataURL(f)}
function sigDel(){delete meUser().ttd;audit('Menghapus tanda tangan');toast('Tanda tangan dihapus. Dokumen akan menampilkan kolom tanda tangan kosong.');render()}

/* ---------- KELOLA AKUN COA ---------- */
const COA_GRP=[['1','Aset'],['2','Liabilitas'],['3','Ekuitas'],['4','Pendapatan'],['5','HPP Pelatihan'],['6','Beban Operasional'],['7','Pendapatan Lain-lain'],['8','Beban Lain-lain']];
const COA_SYS=new Set(['2-1103','5-1109','3-1301','2-1202','4-1103','1-1301','1-1401','1-1402','1-1501','1-1601','1-2101','1-2201','2-1101','2-1201','2-1301','2-1302','3-1101','3-1201','4-1101','4-1102','5-1101','5-1102','5-1103','5-1104','5-1105','5-1106','5-1107','5-1108','6-1106','6-1107']);
let COA_OFF=new Set(),COA_CUSTOM=new Set(),coaEdit=null,coaAdd=false,coaQ='',coaG='',coaDelAsk=null;
const coaUse=c=>allTrx().filter(t=>t.coa===c).length+PD.filter(p=>p.coa===c).length;
const isKasCoa=c=>KAS.some(k=>k.coa===c);
const coaActive=c=>!COA_OFF.has(c[0]);
function nextCoa(pfx){const ns=COA.filter(c=>c[0][0]===pfx&&/^\d-\d{4}$/.test(c[0])).map(c=>+c[0].slice(2));return pfx+'-'+(ns.length?Math.max(...ns)+1:1101)}
const custTrx=ym=>allTrx().filter(t=>t.tgl.startsWith(ym)&&COA_CUSTOM.has(t.coa)&&t.jenis!=='transfer');
function coaManage(){const r=ROLES[ROLE],ed=r.kelola,L=COA.filter(c=>(!coaG||c[0][0]===coaG)&&(!coaQ||(c[0]+' '+c[1]).toLowerCase().includes(coaQ.toLowerCase())));
 const badge=c=>isKasCoa(c[0])?'<span class="pill p-mut">Akun kas</span>':COA_SYS.has(c[0])?'<span class="pill p-mut">Akun sistem</span>':COA_CUSTOM.has(c[0])?'<span class="pill p-acc">Dibuat sendiri</span>':'';
 const act=c=>{if(!ed)return'';const k=c[0],u=coaUse(k);
  if(isKasCoa(k))return '<a class="btn sm" style="text-decoration:none" href="#kelola-kas">Atur di Kelola Kas</a>';
  if(coaDelAsk===k)return `<div class="row"><span class="out" style="font-size:12.5px">Hapus akun ini?</span><button class="btn sm danger" onclick="coaDel('${k}')">Ya, hapus</button><button class="btn sm" onclick="coaDelAsk=null;render()">Batal</button></div>`;
  return `<div class="row"><button class="btn sm" onclick="coaEdit='${k}';coaAdd=false;render()">Ubah nama</button>${COA_SYS.has(k)?'':COA_OFF.has(k)?`<button class="btn sm" onclick="coaTog('${k}')">Aktifkan</button>`:u?`<button class="btn sm" onclick="coaTog('${k}')" title="Akun yang sudah dipakai tidak bisa dihapus">Nonaktifkan</button>`:`<button class="btn sm danger" onclick="coaDelAsk='${k}';render()">Hapus</button>`}</div>`};
 return `<div class="card"><h2>Bagan akun (Chart of Accounts) <small>${COA.length} akun · ${COA_OFF.size} nonaktif</small>${ed?`<button class="btn pri sm" onclick="coaAdd=!coaAdd;coaEdit=null;render()">${coaAdd?'Tutup form':'+ Tambah akun'}</button>`:''}</h2>
 ${coaAdd&&ed?`<div class="upbox" style="margin-bottom:14px"><div class="form">
  <div class="field"><label for="ca-grp">Kelompok akun</label><select id="ca-grp" onchange="$('ca-kode').value=nextCoa(this.value)">${COA_GRP.map(([p,g])=>opt(p,p+' · '+g,'6')).join('')}</select></div>
  <div class="field"><label for="ca-kode">Kode akun</label><input id="ca-kode" value="${nextCoa('6')}" class="mono"></div>
  <div class="field full"><label for="ca-nama">Nama akun</label><input id="ca-nama" placeholder="mis. Biaya Perjalanan Dinas"></div>
  <div class="full row"><button class="btn pri" onclick="coaSave()">Simpan akun</button><span class="err" id="ca-err"></span></div>
  <div class="full mut" style="font-size:12px">Kode diisi otomatis dengan nomor berikutnya di kelompok itu, dan boleh diubah. Format X-NNNN, angka depannya harus sesuai kelompok. Akun baru langsung bisa dipilih di Arus Kas dan Pengajuan Dana, dan otomatis masuk Laba Rugi atau Neraca sesuai kelompoknya.</div></div></div>`:''}
 <div class="filters" style="margin-bottom:12px">
  <div class="field"><label for="cg">Kelompok</label><select id="cg" onchange="coaG=this.value;render()">${opt('','Semua kelompok',coaG)+COA_GRP.map(([p,g])=>opt(p,p+' · '+g,coaG)).join('')}</select></div>
  <div class="field" style="flex:1;min-width:160px"><label for="cq">Cari akun</label><input id="cq" value="${esc(coaQ)}" placeholder="kode atau nama" onchange="coaQ=this.value;render()"></div></div>
 <div class="tbl-wrap" style="max-height:560px;overflow-y:auto"><table class="tbl"><thead><tr><th>Kode</th><th>Nama akun</th><th>Kelompok</th><th class="num">Dipakai</th><th>Status</th>${ed?'<th></th>':''}</tr></thead><tbody>
 ${L.map(c=>coaEdit===c[0]?`<tr class="sel"><td class="mono">${c[0]}</td><td><input id="ce-nama" aria-label="Nama akun" value="${esc(c[1])}" style="width:230px"></td><td>${c[2]}</td><td class="num">${coaUse(c[0])}</td><td>${badge(c)}</td><td><div class="row"><button class="btn sm pri" onclick="coaRename('${c[0]}')">Simpan</button><button class="btn sm" onclick="coaEdit=null;render()">Batal</button></div></td></tr>`
 :`<tr><td class="mono ${coaActive(c)?'':'mut'}">${c[0]}</td><td class="${coaActive(c)?'':'mut'}">${esc(c[1])}</td><td>${c[2]}</td><td class="num">${coaUse(c[0])||'–'}</td><td>${coaActive(c)?'':'<span class="pill p-warn">Nonaktif</span> '}${badge(c)}</td>${ed?`<td>${act(c)}</td>`:''}</tr>`).join('')||'<tr><td colspan="6" class="mut">Tidak ada akun yang cocok.</td></tr>'}
 </tbody></table></div>
 <p class="note" style="margin:12px 0 0"><b>Akun sistem</b> dipakai otomatis oleh fitur lain (piutang, persediaan, PPh 23, pendapatan pelatihan, dan sebagainya). Namanya boleh diubah, tapi akunnya tidak bisa dinonaktifkan. Akun yang <b>sudah dipakai transaksi</b> tidak bisa dihapus, hanya dinonaktifkan, supaya laporan lama tetap utuh. Akun nonaktif tidak muncul lagi di pilihan akun.${ed?'':' Hanya Admin Keuangan dan Direktur yang bisa menambah atau mengubah akun.'}</p></div>`}
function coaSave(){const g=$('ca-grp').value,k=$('ca-kode').value.trim(),nm=$('ca-nama').value.trim(),e=$('ca-err');
 if(!/^[1-8]-\d{4}$/.test(k)){e.textContent='Format kode harus X-NNNN, misalnya 6-1108.';return}
 if(k[0]!==g){e.textContent='Kode untuk kelompok ini harus diawali angka '+g+'.';return}
 if(COA.some(c=>c[0]===k)){e.textContent='Kode '+k+' sudah dipakai akun lain.';return}
 if(!nm){e.textContent='Isi nama akun.';return}if(COA.some(c=>c[1].toLowerCase()===nm.toLowerCase())){e.textContent='Nama akun sudah ada.';return}
 COA.push([k,nm,COA_GRP.find(x=>x[0]===g)[1]]);COA.sort((a,b)=>a[0]<b[0]?-1:1);COA_CUSTOM.add(k);coaAdd=false;audit('Menambah akun COA '+k+' '+nm);toast('Akun '+k+' '+nm+' ditambahkan.');render()}
function coaRename(k){const nm=$('ce-nama').value.trim();if(!nm){toast('Nama akun tidak boleh kosong.');return}const c=COA.find(x=>x[0]===k);audit('Mengubah nama akun '+k+' dari '+c[1]+' menjadi '+nm);c[1]=nm;coaEdit=null;toast('Nama akun '+k+' diubah.');render()}
function coaTog(k){COA_OFF.has(k)?COA_OFF.delete(k):COA_OFF.add(k);audit((COA_OFF.has(k)?'Menonaktifkan':'Mengaktifkan')+' akun '+k);toast('Akun '+k+(COA_OFF.has(k)?' dinonaktifkan. Riwayat transaksinya tetap ada di laporan.':' aktif lagi.'));render()}
function coaDel(k){if(coaUse(k)||COA_SYS.has(k)){toast('Akun ini tidak bisa dihapus.');return}const i=COA.findIndex(c=>c[0]===k);audit('Menghapus akun '+k+' '+COA[i][1]);COA.splice(i,1);COA_CUSTOM.delete(k);coaDelAsk=null;toast('Akun '+k+' dihapus.');render()}

/* ---------- LOGIN ---------- */
let CUR=null,loginTry=0,bellOpen=false;
const DEMO_PW='demo1234';
function loginView(){const demo=[...new Map(USERS.filter(u=>u.aktif).map(u=>[u.peran,u])).values()];
 return `<div class="login-card">
 <img src="${LOGO_D}" alt="Artha Safety Indonesia" style="width:250px;max-width:100%;display:block;margin:0 auto 8px">
 <div style="text-align:center;color:var(--muted);margin-bottom:20px">Sistem keuangan perusahaan</div>
 <form onsubmit="event.preventDefault();doLogin()" style="display:flex;flex-direction:column;gap:12px" novalidate>
  <div class="field"><label for="lg-email">Email</label><input id="lg-email" type="email" autocomplete="username" placeholder="nama@perusahaan.id"></div>
  <div class="field"><label for="lg-pw">Password</label><div class="row" style="flex-wrap:nowrap"><input id="lg-pw" type="password" autocomplete="current-password" style="flex:1"><button type="button" class="btn sm" onclick="const i=$('lg-pw');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'Lihat':'Sembunyikan'">Lihat</button></div></div>
  <label class="row" for="lg-rem" style="font-size:13px"><input type="checkbox" id="lg-rem"> Ingat saya di perangkat ini</label>
  <button class="btn pri" type="submit" style="padding:10px;font-size:14px">Masuk</button>
  <div class="err" id="lg-err" role="alert"></div>
  <button type="button" class="linkbtn" onclick="toast('Hubungi Direktur untuk reset password. Kamu akan diberi password sementara yang wajib diganti saat login.')">Lupa password?</button>
 </form>
 <div class="note" style="margin-top:16px"><b>Khusus demo prototipe.</b> Klik salah satu akun untuk mengisi otomatis (password ${DEMO_PW}):
  <div class="row" style="margin-top:8px">${demo.map(u=>`<button class="btn sm" type="button" onclick="$('lg-email').value='${u.email}';$('lg-pw').value='${DEMO_PW}'">${u.peran}</button>`).join('')}</div></div></div>`}
function doLogin(){const em=$('lg-email').value.trim().toLowerCase(),pw=$('lg-pw').value,e=$('lg-err');
 if(loginTry>=5){e.textContent='Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.';return}
 if(!em||!pw){e.textContent='Isi email dan password.';return}
 const u=USERS.find(x=>x.email===em);
 if(!u||pw!==DEMO_PW){loginTry++;e.textContent='Email atau password salah.'+(loginTry>=3?' Sisa '+(5-loginTry)+' percobaan.':'');return}
 if(!u.aktif){e.textContent='Akun ini dinonaktifkan. Hubungi Direktur.';return}
 loginTry=0;CUR=u.id;ROLE=u.peran;u.login=nowStr();audit('Login');
 if(location.hash&&location.hash!=='#dashboard')location.hash='dashboard';
 const R=reminders();bellOpen=R.some(x=>x.lv==='high');render();
 toast('Selamat datang, '+u.nama.split(' ')[0]+'.'+(R.length?' Ada '+R.length+' pengingat untukmu.':''))}
function logout(){audit('Logout');CUR=null;bellOpen=false;if(location.hash)location.hash='';render()}
function toggleMenu(o){document.querySelector('.side').classList.toggle('open',o);$('scrim').hidden=!o;$('menu-btn').setAttribute('aria-expanded',o)}

/* ---------- UTANG VENDOR (untuk pengingat pembayaran) ---------- */
let UTANG=[];
function bayarUtang(id){const u=UTANG.find(x=>x.id===id);if(saldo('BCA')<u.n){toast('Saldo Bank BCA Operasional tidak cukup.');return}
 TRX.push({tgl:today,kas:'BCA',coa:'2-1101',ket:'Bayar utang '+u.vendor+': '+u.ket,plt:'',masuk:0,keluar:u.n});u.lunas=true;u.tglBayar=today;audit('Membayar utang '+u.vendor+' '+rp(u.n));
 toast('Utang '+u.vendor+' '+rp(u.n)+' dibayar dari Bank BCA Operasional dan tercatat di arus kas.');render()}

/* ---------- LONCENG PENGINGAT ---------- */
function reminders(){const r=[],R=ROLES[ROLE],fin=R.cair||ROLE==='Direktur';
 const pr=piutangRows(),lw=pr.filter(x=>x.late>0).sort((a,b)=>b.late-a.late),soon=pr.filter(x=>x.late<=0&&x.late>=-7);
 if(lw.length)r.push({lv:'high',t:lw.length+' piutang lewat jatuh tempo',d:lw.slice(0,3).map(x=>esc(x.klien)+' · sisa '+rp(x.sisa)+' · telat '+x.late+' hari').join('<br>')+(lw.length>3?'<br>dan '+(lw.length-3)+' lainnya':''),go:"PF={st:'',src:'',plt:'',due:'lewat',q:''};location.hash='piutang'",btn:'Lihat piutang'});
 if(soon.length)r.push({lv:'mid',t:soon.length+' piutang jatuh tempo dalam 7 hari',d:'Total '+rp(soon.reduce((s,x)=>s+x.sisa,0))+'. Kirim pengingat ke peserta atau perusahaannya.',go:"PF={st:'',src:'',plt:'',due:'belum',q:''};location.hash='piutang'",btn:'Lihat'});
 PLT.filter(p=>p.mulai&&!p.batal&&daysLate(p.mulai)<=0&&daysLate(p.mulai)>=-14).forEach(p=>{const nb=PES.filter(x=>x.plt===p.kode&&!x.batal&&paid(x)===0);if(nb.length)r.push({lv:'mid',t:nb.length+' peserta '+esc(p.nama)+' belum DP',d:'Pelatihan mulai '+tg(p.mulai)+' ('+(-daysLate(p.mulai))+' hari lagi): '+nb.map(x=>esc(x.nama)).join(', '),go:`selBatch='${p.kode}';selPes='${nb[0].id}';location.hash='peserta'`,btn:'Lihat peserta'})});
 if(R.approve){const w=PD.filter(p=>p.status==='Diajukan');if(w.length)r.push({lv:'high',t:w.length+' pengajuan dana menunggu persetujuanmu',d:w.map(p=>esc(p.judul)+' · '+rp(p.n)).join('<br>'),go:"location.hash='pengajuan'",btn:'Tinjau'})}
 if(R.cair){const a=PD.filter(p=>p.status==='Disetujui');if(a.length)r.push({lv:'high',t:a.length+' pengajuan sudah disetujui, belum dicairkan',d:a.map(p=>esc(p.judul)+' · '+rp(p.n)+' · butuh '+tg(p.butuh)).join('<br>'),go:"location.hash='pengajuan'",btn:'Cairkan'})}
 if(fin){UTANG.filter(u=>!u.lunas).forEach(u=>{const d=daysLate(u.jt);if(d<-14)return;r.push({lv:d>0?'high':'mid',t:(d>0?'Utang lewat jatuh tempo: ':'Pembayaran jatuh tempo: ')+esc(u.vendor),d:esc(u.ket)+' · '+rp(u.n)+' · '+(d>0?'telat '+d+' hari':d===0?'hari ini':(-d)+' hari lagi ('+tg(u.jt)+')'),go:"location.hash='utang'",btn:'Lihat utang'})});
  {const pm=prevMonthEnd(today);if(+today.slice(8)<=20)r.push({lv:'mid',t:'Setor PPh 21 & PPh 23 masa '+BLNF[+pm.slice(5,7)-1],d:'Batas setor 15 '+BLNF[+today.slice(5,7)-1]+' · batas lapor 20 '+BLNF[+today.slice(5,7)-1]+' '+today.slice(0,4),go:'',btn:''})}}
 const low=ITEMS.filter(i=>i.stok<i.min);if(low.length&&(R.cair||ROLE==='General Manager'))r.push({lv:'low',t:'Stok perlengkapan menipis',d:low.map(i=>esc(i.nama)+' sisa '+i.stok+' '+i.satuan+' (minimum '+i.min+')').join('<br>'),go:"invTab='stok';location.hash='persediaan'",btn:'Lihat stok'});
 return r.filter(x=>{const m=/location\.hash='([a-z-]+)'/.exec(x.go||'');return !m||can(m[1])}).sort((a,b)=>({high:0,mid:1,low:2}[a.lv]-{high:0,mid:1,low:2}[b.lv]))}
function renderBell(){const R=reminders(),n=$('bell-n'),hi=R.some(x=>x.lv==='high');
 n.hidden=!R.length;n.textContent=R.length;n.classList.toggle('hi',hi);$('bell').classList.toggle('ring',hi);$('bell').setAttribute('aria-expanded',bellOpen);
 const p=$('bell-panel');p.hidden=!bellOpen;if(!bellOpen)return;
 p.innerHTML=`<div class="bp-h"><b>Pengingat</b><span class="mut">${R.length} hal perlu perhatian</span></div>`+(R.map(x=>`<div class="bp-i lv-${x.lv}"><div class="bp-t">${x.t}</div><div class="bp-d">${x.d}</div>${x.btn?`<button class="btn sm ${x.lv==='high'?'pri':''}" onclick="bellOpen=false;${x.go};render()">${x.btn}</button>`:''}</div>`).join('')||'<div class="bp-i"><div class="bp-d">Tidak ada pengingat. Semua aman.</div></div>')}
function toggleBell(){bellOpen=!bellOpen;renderBell()}
document.addEventListener('click',e=>{if(bellOpen&&!e.target.closest('.bell-wrap')){bellOpen=false;renderBell()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(bellOpen){bellOpen=false;renderBell()}toggleMenu(false)}});

/* ---------- PENGGUNAAN DANA (dashboard) ---------- */
const SPEND_CAT=[['Operasional batch (biaya pelatihan)',t=>t.coa[0]==='5'],['Gaji karyawan',t=>t.coa==='6-1101'],['Marketing umum',t=>t.coa==='6-1104'],['Operasional kantor',t=>t.coa[0]==='6'],['Pembelian perlengkapan (stok)',t=>t.coa==='1-1601'],['Pembayaran utang vendor',t=>t.coa==='2-1101'],['Komisi CS, alumni & marketing',t=>t.coa==='2-1103'],['Aset tetap',t=>t.coa==='1-2101'],['Lainnya',()=>true]];
let spBln='';
function spendBy(ym){const g=SPEND_CAT.map(([l])=>[l,0,0]);allTrx().filter(t=>t.jenis!=='transfer'&&t.keluar>0&&t.tgl.startsWith(ym)).forEach(t=>{const i=SPEND_CAT.findIndex(([,f])=>f(t));g[i][1]+=t.keluar;g[i][2]++});return g}
function spendCard(){const ms=[...new Set(allTrx().map(t=>t.tgl.slice(0,7)))].sort(),pi=ms.indexOf(spBln),prev=pi>0?spendBy(ms[pi-1]):null;
 const g=spendBy(spBln),tot=g.reduce((s,x)=>s+x[1],0),L=g.map((x,i)=>[...x,prev?prev[i][1]:0]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),max=L.length?L[0][1]:1;
 return `<div class="card"><h2><span>Penggunaan dana terbesar <select aria-label="Bulan" onchange="spBln=this.value;render()" style="font-size:12.5px">${ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),spBln)).join('')}</select></span><small>uang keluar dari semua kas, tanpa transfer antar kas</small></h2>
 ${L.length?`<div class="sp-top">Terbesar bulan ini: <b>${L[0][0]}</b>, ${rp(L[0][1])} (${pct(L[0][1],tot)} dari total ${rp(tot)})</div>
 <div class="sp">${L.map((x,i)=>{const d=prev&&x[3]?(x[1]-x[3])/x[3]:null;return `<div class="sp-row"><span class="sp-n">${x[0]}<small>${x[2]} transaksi${d===null?(prev?' · baru bulan ini':''):(Math.abs(d)<0.0005?' · sama dengan bulan lalu':` · ${d>0?'naik':'turun'} ${pct(Math.abs(d),1)} dari bulan lalu`)}</small></span>
  <div class="sp-trk"><div class="sp-fill${i===0?' top':''}" style="width:${Math.max(1.5,x[1]/max*100).toFixed(1)}%"></div></div><span class="sp-v"><b>${jt(x[1])}</b><small>${pct(x[1],tot)}</small></span></div>`}).join('')}</div>`:'<p class="mut">Belum ada uang keluar di bulan ini.</p>'}
 <p class="note" style="margin:12px 0 0">Operasional batch = semua biaya yang diberi kode pelatihan (honor, venue, konsumsi, sertifikat, dll.). Operasional kantor = sewa kantor, listrik & internet, biaya bank, dan beban kantor lain. Pembelian perlengkapan dihitung saat uangnya keluar, walau pemakaiannya dibebankan ke batch belakangan.</p></div>`}

/* ---------- PILIH BATCH: FILTER & ARSIP ---------- */
/* Data tidak pernah dihapus. Batch yang sudah selesai dan semua tagihannya lunas masuk "arsip": tidak muncul di pilihan harian, tapi tetap bisa dicari dan dibuka. */
let BP={st:'aktif',th:'',q:''};
const pltPiutang=k=>PES.filter(x=>x.plt===k&&!x.batal).reduce((s,x)=>s+Math.max(0,netTot(x)-paid(x)),0);
const isArsip=p=>p.status==='Selesai'&&pltPiutang(p.kode)<=0;
function batchList(){return PLT.filter(p=>(BP.st==='semua'||(BP.st==='aktif'?!isArsip(p):isArsip(p)))&&(!BP.th||(p.mulai||p.bln).startsWith(BP.th))&&(!BP.q||(p.kode+' '+p.nama).toLowerCase().includes(BP.q.toLowerCase()))).sort((a,b)=>(a.mulai||a.bln)<(b.mulai||b.bln)?1:-1)}
function batchPick(){const l=batchList();if(l.length&&!l.some(b=>b.kode===selBatch)){selBatch=l[0].kode;selPes=null;lcOpen=''}render()}
const stLbl2=p=>isArsip(p)?'Arsip':p.status==='Selesai'?'Selesai, ada piutang':p.status==='Berjalan'?'Berlangsung':'Akan datang';
function batchPicker(){const l=batchList(),cur=PLT.find(p=>p.kode===selBatch),list=l.some(b=>b.kode===selBatch)?l:[cur,...l],ths=[...new Set(PLT.map(p=>(p.mulai||p.bln).slice(0,4)))].sort().reverse();
 return `<div class="field"><label for="bp-st">Tampilkan</label><select id="bp-st" onchange="BP.st=this.value;batchPick()">${opt('aktif','Perlu dikelola',BP.st)+opt('arsip','Arsip (selesai & lunas)',BP.st)+opt('semua','Semua batch',BP.st)}</select></div>
 <div class="field"><label for="bp-th">Tahun</label><select id="bp-th" onchange="BP.th=this.value;batchPick()">${opt('','Semua',BP.th)+ths.map(t=>opt(t,t,BP.th)).join('')}</select></div>
 <div class="field" style="min-width:150px"><label for="bp-q">Cari batch</label><input id="bp-q" value="${esc(BP.q)}" placeholder="nama atau kode" onchange="BP.q=this.value;batchPick()"></div>
 <div class="field" style="flex:1;min-width:230px"><label for="b-plt">Batch pelatihan <span class="mut">· ${l.length} cocok</span></label><select id="b-plt" onchange="selBatch=this.value;selPes=null;upRows=null;setOpen=false;lcOpen='';render()">${list.map(p=>opt(p.kode,p.kode+' · '+p.nama+' · '+p.tgl+' · '+stLbl2(p),selBatch)).join('')}</select></div>`}

/* ---------- PINDAH BATCH (per peserta) ---------- */
let lcOpen='';
const nextNoFor=k=>PES.filter(x=>x.plt===k).reduce((m,x)=>Math.max(m,x.no),0)+1;
function mkKw(x){x.kwSeq=(x.kwSeq||0)+1;return 'KW/'+x.plt.slice(4)+'/'+pad3(x.no)+'-'+x.kwSeq}
function pindahPanel(x){const tl=PLT.filter(q=>q.kode!==x.plt&&q.status!=='Selesai').sort((a,b)=>(a.status==='Persiapan'?0:1)-(b.status==='Persiapan'?0:1)||((a.mulai||'')<(b.mulai||'')?-1:1));
 if(!tl.length)return '<div class="upbox" style="margin-top:10px">Belum ada batch lain yang akan datang. Buat batch baru dulu di menu Batch, lalu pindahkan peserta ke sana.</div>';
 return `<div class="upbox" style="margin-top:10px"><b>Pindah ke batch lain</b><div class="form">
 <div class="field full"><label for="pm-to">Batch tujuan</label><select id="pm-to" onchange="pmHint('${x.id}')">${tl.map(q=>opt(q.kode,q.kode+' · '+q.nama+' · '+q.tgl+' · '+stLbl2(q))).join('')}</select></div>
 <div class="field"><label for="pm-hrg">Harga di batch tujuan</label><select id="pm-hrg" onchange="pmHint('${x.id}')">${opt('lama','Tetap harga lama ('+rp(x.harga)+')')+opt('baru','Ikut harga batch tujuan')}</select></div>
 <div class="field"><label for="pm-al">Alasan pindah</label><input id="pm-al" placeholder="mis. bentrok jadwal kerja"></div>
 <div class="full note" id="pm-hint"></div>
 <div class="full row"><button class="btn pri" onclick="doPindah('${x.id}')">Pindahkan peserta</button><span class="err" id="pm-err"></span></div></div></div>`}
function pmCalc(x){const q=PLT.find(p=>p.kode===$('pm-to').value),h=$('pm-hrg').value==='baru'?q.harga:x.harga,f=x.pph23?.98:1,dp=x.dpInv&&x.dpInv<h?x.dpInv:0;return {q,h,dp,net:Math.round(dp*f)+Math.round((h-dp)*f)}}
function pmHint(id){const x=PES.find(p=>p.id===id),el=$('pm-hint');if(!el)return;const c=pmCalc(x),pd=paid(x);
 el.innerHTML=`Pembayaran yang sudah masuk <b>${rp(pd)}</b> ikut pindah ke ${esc(c.q.nama)}. Invoice lama <span class="mono">${pesInvs(x).map(v=>v.no).join(', ')}</span> dibatalkan dan diganti invoice baru. Kuitansi yang sudah terbit tetap berlaku.<br>Tagihan di batch baru <b>${rp(c.net)}</b>, sisa yang harus dibayar <b>${rp(Math.max(0,c.net-pd))}</b>.${pd>c.net?` <span class="out">Pembayaran lebih besar dari tagihan baru. Kelebihan ${rp(pd-c.net)} perlu di-refund lewat pembatalan sebagian.</span>`:''}`}
function doPindah(id){const x=PES.find(p=>p.id===id),c=pmCalc(x),e=$('pm-err'),al=$('pm-al').value.trim();
 if(!al){e.textContent='Tulis alasan pindah.';return}if(paid(x)>c.net){e.textContent='Pembayaran melebihi tagihan di batch tujuan.';return}
 const from=x.plt,old=pesInvs(x).map(v=>v.no);(x.riwayat=x.riwayat||[]).push({tgl:today,t:'Pindah dari '+from+' ('+pltN(from)+') ke '+c.q.kode+' ('+c.q.nama+')',ket:al,inv:old});
 x.plt=c.q.kode;x.no=nextNoFor(c.q.kode);x.harga=c.h;x.dpInv=c.dp;delete x.jt;delete x.jtDp;x.kwSeq=0;syncPes();
 audit('Memindahkan '+x.nama+' dari '+from+' ke '+c.q.kode);lcOpen='';selBatch=c.q.kode;selPes=x.id;docTab='i0';BP.st='aktif';
 toast(x.nama+' dipindah ke '+c.q.nama+'. Invoice baru '+pesInvs(x).map(v=>v.no).join(' & ')+' terbit, pembayaran '+rp(paid(x))+' ikut pindah.');render()}

/* ---------- BATAL & REFUND ---------- */
function batalPanel(x){const pd=paid(x);
 return `<div class="upbox" style="margin-top:10px;border-color:var(--out)"><b>Batalkan pendaftaran ${esc(x.nama)}</b><div class="form">
 <div class="field"><label for="bt-al">Alasan</label><select id="bt-al">${['Peserta berhalangan','Peserta mengundurkan diri','Batch dibatalkan perusahaan','Lainnya'].map(a=>opt(a,a)).join('')}</select></div>
 <div class="field"><label for="bt-ket">Catatan</label><input id="bt-ket" placeholder="opsional"></div>
 ${pd?`<div class="field"><label for="bt-pol">Uang yang sudah dibayar (${rp(pd)})</label><select id="bt-pol" data-pd="${pd}" onchange="btHint()">${opt('penuh','Dikembalikan penuh')+opt('potong','Dikembalikan, dipotong biaya administrasi')+opt('hangus','Tidak dikembalikan (hangus)')}</select></div>
 <div class="field" id="bt-potw" hidden><label for="bt-pot">Potongan administrasi (Rp)</label><input id="bt-pot" inputmode="numeric" value="${Math.round(pd*0.1)}" oninput="btHint()"><div class="row" style="margin-top:4px">${[10,25,50].map(q=>`<button type="button" class="btn sm" onclick="$('bt-pot').value=${Math.round(pd*q/100)};btHint()">${q}%</button>`).join('')}</div></div>
 <div class="field" id="bt-kasw"><label for="bt-kas">Refund dari kas</label><select id="bt-kas">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select></div>
 <div class="field" id="bt-rekw"><label for="bt-rek">Rekening tujuan refund</label><input id="bt-rek" placeholder="mis. BCA 1234567890 a.n. ${esc(x.nama)}"></div>
 <div class="full note" id="bt-hint"></div>`:'<div class="full note">Peserta belum membayar, jadi tidak ada uang yang perlu dikembalikan. Invoice-nya dibatalkan dan tidak masuk piutang lagi.</div>'}
 <div class="full row"><button class="btn danger" id="bt-go" onclick="this.hidden=true;$('bt-cf').hidden=false">Batalkan pendaftaran</button>
  <span class="row" id="bt-cf" hidden><span class="out" style="font-size:13px">Yakin membatalkan ${esc(x.nama)}?</span><button class="btn pri" style="background:var(--out);border-color:var(--out)" onclick="doBatal('${x.id}')">Ya, batalkan</button><button class="btn" onclick="$('bt-cf').hidden=true;$('bt-go').hidden=false">Tidak</button></span><span class="err" id="bt-err"></span></div>
 </div></div>`}
function btCalc(){const s=$('bt-pol');if(!s)return{pd:0,ref:0,hg:0};const pd=+s.dataset.pd,pol=s.value,ref=pol==='penuh'?pd:pol==='potong'?Math.max(0,pd-readFileNum('bt-pot')):0;return{pd,ref,hg:pd-ref,pol}}
function btHint(){const el=$('bt-hint');if(!el)return;const c=btCalc();$('bt-potw').hidden=c.pol!=='potong';$('bt-kasw').hidden=$('bt-rekw').hidden=!c.ref;
 el.innerHTML=`Dikembalikan ke peserta: <b>${rp(c.ref)}</b>${c.ref?'. Sistem membuat <b>pengajuan refund</b> yang perlu disetujui Direktur, lalu dicairkan Admin Keuangan.':''}<br>Menjadi pendapatan pembatalan: <b>${rp(c.hg)}</b>${c.hg?' (masuk laba rugi di bagian pendapatan lain-lain)':''}.`}
function doBatal(id){const x=PES.find(p=>p.id===id),p=PLT.find(q=>q.kode===x.plt),c=btCalc(),e=$('bt-err');
 if(c.ref&&!$('bt-rek').value.trim()){e.textContent='Isi rekening tujuan refund.';$('bt-cf').hidden=true;$('bt-go').hidden=false;return}
 x.batal={tgl:today,alasan:$('bt-al').value,ket:$('bt-ket').value.trim(),dibayar:c.pd,refund:c.ref,hangus:c.hg,by:meUser().id};
 if(c.ref){const no=pdNo();Object.assign(x.batal,{kas:$('bt-kas').value,rek:$('bt-rek').value.trim(),pd:no});
  PD.unshift({no,tgl:today,judul:'Refund pembatalan: '+x.nama+' ('+p.nama+')',oleh:meUser().nama+' ('+ROLE+')',plt:x.plt,kas:x.batal.kas,coa:'2-1202',n:c.ref,butuh:addDays(today,3),status:'Diajukan',rinci:'Dibayar '+rp(c.pd)+', potongan '+rp(c.hg)+'. Transfer ke '+x.batal.rek,refund:x.id})}
 KOM=KOM.filter(k=>!(k.ref===x.id&&k.status==='Dicatat'));syncPes();audit('Membatalkan pendaftaran '+x.nama+' ('+p.kode+')'+(c.ref?', refund '+rp(c.ref):''));lcOpen='';
 toast(x.nama+' dibatalkan.'+(c.ref?' Pengajuan refund '+rp(c.ref)+' dikirim ke Direktur.':'')+(c.hg?' '+rp(c.hg)+' dicatat sebagai pendapatan pembatalan.':''));render()}
function undoBatal(id){const x=PES.find(p=>p.id===id),q=x.batal.pd&&PD.find(p=>p.no===x.batal.pd);if(q&&q.status==='Dicairkan'){toast('Refund sudah dicairkan, pembatalan tidak bisa diurungkan.');return}
 if(q)PD.splice(PD.indexOf(q),1);delete x.batal;syncPes();audit('Mengaktifkan lagi pendaftaran '+x.nama);toast(x.nama+' aktif lagi di batch ini.'+(q?' Pengajuan refund '+q.no+' dihapus.':''));render()}
const refSt=x=>{if(!x.batal.refund)return x.batal.dibayar?'<span class="pill p-mut">Tidak ada refund</span>':'<span class="pill p-mut">Belum bayar</span>';const q=PD.find(p=>p.no===x.batal.pd);
 return x.batal.cair?'<span class="pill p-in">Sudah dikembalikan '+tg(x.batal.cair)+'</span>':!q?'<span class="pill p-mut">–</span>':q.status==='Ditolak'?'<span class="pill p-out">Refund ditolak Direktur</span>':q.status==='Disetujui'?'<span class="pill p-tr">Disetujui, menunggu dicairkan</span>':'<span class="pill p-warn">Menunggu persetujuan Direktur</span>'};
function batalTable(LB){return `<div class="card"><h2>Pendaftaran dibatalkan <small>${LB.length} peserta · tidak dihitung di tagihan dan pendapatan</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Peserta</th><th>Tanggal batal</th><th>Alasan</th><th class="num">Sudah dibayar</th><th class="num">Dikembalikan</th><th class="num">Hangus</th><th>Status refund</th></tr></thead><tbody>
 ${LB.map(q=>`<tr class="click ${q.id===selPes?'sel':''}" onclick="selPes='${q.id}';docTab='i0';lcOpen='';render()"><td><b class="mut">${esc(q.nama)}</b><div class="mut" style="font-size:12px">${esc(q.inst)}</div></td><td class="num">${tg(q.batal.tgl)}</td><td>${esc(q.batal.alasan)}</td><td class="num">${nn(q.batal.dibayar)}</td><td class="num">${nn(q.batal.refund)}</td><td class="num">${nn(q.batal.hangus)}</td><td>${refSt(q)}</td></tr>`).join('')}
 </tbody></table></div></div>`}
function rfDoc(x,p){const b=x.batal;return `<div class="kw"><div class="hd" style="margin-bottom:6px"><div class="co"><img src="${LOGO_D}" alt="${co('nama')||'Logo perusahaan'}" style="height:40px;width:auto;display:block;margin-bottom:6px"><div>${co('alamat')}</div></div><div><h3 style="font-size:15px">BUKTI PENGEMBALIAN DANA</h3><div class="mono" style="text-align:right">${b.rf}</div></div></div>
 <div class="line"><span>Dibayarkan kepada</span><b>${esc(x.nama)}${x.inst&&x.inst!=='Perorangan'?' ('+esc(x.inst)+')':''}</b></div>
 <div class="line"><span>Uang sejumlah</span><i>${terbilang(b.refund)}</i></div>
 <div class="line"><span>Untuk</span><span>Pengembalian dana pembatalan pelatihan ${esc(p.nama)} (${p.kode}). Sudah dibayar ${rp(b.dibayar)}${b.hangus?', potongan administrasi '+rp(b.hangus):''}.</span></div>
 <div class="line"><span>Ditransfer ke</span><span>${esc(b.rek)} · dari ${kasN(b.kas)}</span></div>
 <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap"><span class="amt">${rp(b.refund)},-</span>
 <div style="text-align:center;width:180px">${sigBlock(b.cairBy,(co('kota')||'Jakarta')+', '+tgF(b.cair))}</div></div></div>`}
function batalDetail(x,p,r){const b=x.batal,kws=kwAll().filter(k=>k.pes===x.id).reverse(),tabs=[...kws.map((k,i)=>['k'+i,'Kuitansi '+(i+1)]),...(b.cair?[['rf','Bukti refund']]:[])];
 if(!tabs.some(t=>t[0]===docTab))docTab=tabs.length?tabs[0][0]:'';const k=docTab[0]==='k'&&kws[+docTab.slice(1)];
 return `<div class="split"><div class="card"><h2>${esc(x.nama)} <span class="pill p-out">Dibatalkan</span></h2>
  <div class="mut" style="font-size:12.5px;margin-bottom:10px">${esc(x.inst)} · ${esc(p.nama)} · dibatalkan ${tg(b.tgl)} oleh ${esc(userBy(b.by).nama)}</div>
  <table class="tbl lr"><tbody>
   <tr><td>Alasan</td><td>${esc(b.alasan)}${b.ket?' · '+esc(b.ket):''}</td></tr>
   <tr><td>Sudah dibayar</td><td class="num">${rp(b.dibayar)}</td></tr>
   <tr><td>Dikembalikan ke peserta</td><td class="num">${rp(b.refund)}</td></tr>
   <tr><td>Hangus (pendapatan pembatalan)</td><td class="num">${rp(b.hangus)}</td></tr>
   <tr><td>Status refund</td><td>${refSt(x)}${b.pd?' <span class="mono mut">'+b.pd+'</span>':''}</td></tr>
   <tr><td>Invoice dibatalkan</td><td class="mono">${pesInvs(x).map(v=>v.no).join(', ')}</td></tr>
  </tbody></table>
  ${b.pd&&!b.cair?`<p class="note" style="margin:12px 0 0">Refund diproses lewat Pengajuan Dana: Direktur menyetujui, lalu Admin Keuangan mencairkan. Setelah dicairkan, bukti pengembalian dana terbit otomatis.</p>`:''}
  ${(x.riwayat||[]).length?'<h2 style="margin-top:14px">Riwayat</h2>'+x.riwayat.map(h=>`<div class="mut" style="font-size:12.5px">${tg(h.tgl)} · ${esc(h.t)}${h.ket?' · '+esc(h.ket):''}</div>`).join(''):''}
  ${r.cair&&!b.cair?`<div class="row" style="margin-top:12px"><button class="btn" onclick="undoBatal('${x.id}')">Urungkan pembatalan</button></div>`:''}
 </div>
 <div class="card">${tabs.length?`<div class="tabs" style="margin-bottom:12px">${tabs.map(([t,l])=>`<button class="${docTab===t?'on':''}" onclick="docTab='${t}';render()">${l}</button>`).join('')}</div><div class="doc">${docTab==='rf'?rfDoc(x,p):k?kwDoc(k):''}</div>`:'<p class="mut" style="margin:0">Tidak ada dokumen. Peserta belum pernah membayar.</p>'}</div></div>`}

/* ---------- JADWAL ULANG BATCH ---------- */
let rsK=null;
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const diffDays=(a,b)=>Math.round((new Date(b+'T00:00:00Z')-new Date(a+'T00:00:00Z'))/864e5);
function rsPanel(p){return `<div class="upbox" style="margin-bottom:12px"><b>Jadwalkan ulang batch ini</b>
 <div class="mut" style="font-size:12.5px">Jadwal sekarang: ${p.tgl} (${pltDays(p).length} hari). Semua tanggal pelatihan digeser bersamaan, jadi pola harinya tetap sama.</div>
 <div class="form"><div class="field"><label for="rs-new">Tanggal mulai baru</label><input type="date" id="rs-new" value="${addDays(p.mulai,7)}" oninput="rsHint('${p.kode}')"></div>
 <div class="field"><label for="rs-al">Alasan</label><input id="rs-al" placeholder="mis. kuota peserta belum terpenuhi"></div>
 <div class="full note" id="rs-hint"></div>
 <div class="full row"><button class="btn pri" onclick="doRs('${p.kode}')">Simpan jadwal baru</button><button class="btn" onclick="rsK=null;render()">Batal</button><span class="err" id="rs-err"></span></div></div></div>`}
function rsNew(p){const n=$('rs-new').value;if(!n)return null;const d=diffDays(p.mulai,n),days=pltDays(p).map(x=>addDays(x,d));return{d,days,tgl:p.hari?fmtDaysS(days):fmtRange(days[0],days[days.length-1])}}
function rsHint(k){const p=PLT.find(q=>q.kode===k),el=$('rs-hint');if(!el)return;const c=rsNew(p);if(!c){el.textContent='Pilih tanggal mulai baru.';return}
 const ps=PES.filter(x=>x.plt===k&&!x.batal),ms=[...new Set(c.days.map(d=>d.slice(0,7)))];
 el.innerHTML=`Jadwal baru: <b>${c.tgl}</b> (${c.d>0?'mundur':'maju'} ${Math.abs(c.d)} hari).<br><b>${ps.length} peserta</b> otomatis ikut ke jadwal baru, termasuk pembayaran ${rp(ps.reduce((s,x)=>s+paid(x),0))} yang sudah masuk. Jatuh tempo invoice pelunasan ikut berubah.<br>Pembagian pendapatan per bulan: ${ms.map(m=>blnL(m)+' '+pct(c.days.filter(d=>d.startsWith(m)).length/c.days.length,1)).join(' · ')}.<br>Kode batch <span class="mono">${k}</span> tetap, jadi invoice dan kuitansi lama tetap nyambung. Peserta yang tidak bisa ikut jadwal baru bisa dipindah ke batch lain atau dibatalkan dengan refund.`}
function doRs(k){const p=PLT.find(q=>q.kode===k),c=rsNew(p),e=$('rs-err'),al=$('rs-al').value.trim();
 if(!c){e.textContent='Pilih tanggal mulai baru.';return}if(!c.d){e.textContent='Tanggalnya sama dengan jadwal sekarang.';return}if(!al){e.textContent='Tulis alasan jadwal ulang.';return}
 const old=p.tgl;if(p.hari)p.hari=c.days;p.mulai=c.days[0];p.selesai=c.days[c.days.length-1];p.tgl=c.tgl;p.bln=p.mulai.slice(0,7);p.status=autoSt(p.mulai,p.selesai);
 (p.jadwalLama=p.jadwalLama||[]).push({tgl:today,dari:old,ke:p.tgl,alasan:al});PES.filter(x=>x.plt===k&&x.jt).forEach(x=>x.jt=addDays(x.jt,c.d));
 audit('Menjadwalkan ulang '+k+' dari '+old+' ke '+p.tgl);rsK=null;toast(p.nama+' dijadwalkan ulang ke '+p.tgl+'. '+PES.filter(x=>x.plt===k&&!x.batal).length+' peserta ikut pindah jadwal.');render()}

/* ---------- SUMBER PENDAFTARAN & REFERRAL ---------- */
let SRC=[];
const SRC_J=['CS','Alumni','Marketing freelance','Langsung'];
const srcN=id=>(SRC.find(s=>s.id===id)||{}).nama||'Belum tercatat';
const srcJ=id=>(SRC.find(s=>s.id===id)||{}).jenis||'Belum tercatat';
const srcOpts=(sel,blank)=>(blank?opt('',blank,sel):'')+SRC_J.map(j=>`<optgroup label="${j}">${SRC.filter(s=>s.jenis===j&&(s.aktif||s.id===sel)).map(s=>opt(s.id,s.nama,sel)).join('')}</optgroup>`).join('');
const srcMatch=v=>{v=String(v||'').trim().toLowerCase();if(!v)return'';const s=SRC.find(s=>s.nama.toLowerCase()===v||s.id.toLowerCase()===v)||SRC.find(s=>s.nama.toLowerCase().startsWith(v));return s?s.id:null};
/* semua pemasukan pelatihan dipetakan ke sumbernya */
function srcRows(){const r=[],P=k=>PLT.find(q=>q.kode===k);
 PES.forEach(x=>{const p=P(x.plt);r.push({src:x.src||'',tgl:p.mulai||p.bln+'-01',plt:x.plt,jenis:'Peserta',ref:x.id,label:x.nama+(x.inst&&x.inst!=='Perorangan'?' · '+x.inst:''),peserta:x.batal?0:1,nilai:x.batal?0:x.harga,dibayar:x.batal?0:Math.min(paid(x),netTot(x)),batal:x.batal?1:0,pes:x.id})});
 PLT.filter(p=>p.tipe==='IHT').forEach(p=>{const inv=INV.filter(i=>i.plt===p.kode);r.push({src:p.src||'',tgl:p.mulai,plt:p.kode,jenis:'In-house',ref:'IHT:'+p.kode,label:p.klien||p.nama,peserta:p.peserta,nilai:pltPend(p),dibayar:inv.filter(i=>i.status==='Lunas').reduce((s,i)=>s+invTotal(i),0),batal:0,iht:1})});
 INV.filter(i=>{const p=P(i.plt);return p&&p.tipe!=='IHT'}).forEach(i=>{const p=P(i.plt);r.push({src:i.src||'',tgl:p.mulai,plt:i.plt,jenis:'Korporat',ref:'INV:'+i.no,label:i.klien+' · '+i.qty+' peserta',peserta:i.qty,nilai:i.qty*i.harga,dibayar:i.status==='Lunas'?invTotal(i):0,batal:0})});
 PLT.filter(p=>p.tipe!=='IHT'&&!PES.some(x=>x.plt===p.kode)).forEach(p=>{const k=INV.filter(i=>i.plt===p.kode).reduce((s,i)=>s+i.qty,0),n=p.peserta-k;if(n>0)r.push({src:'',tgl:p.mulai,plt:p.kode,jenis:'Data lama',label:n+' peserta (dicatat sebagai total, sebelum ada data per peserta)',peserta:n,nilai:n*p.harga,dibayar:n*p.harga,batal:0})});
 return r}
let RF={mode:'tahun',th:'',bln:'',plt:'',jenis:'',urut:'nilai'},selSrc=null,srcAdd=false;
function srcFiltered(){return srcRows().filter(x=>RF.mode==='tahun'?x.tgl.startsWith(RF.th):RF.mode==='bulan'?x.tgl.startsWith(RF.bln):x.plt===RF.plt)}
VIEWS.referral=()=>{const R=srcFiltered(),ed=ROLES[ROLE].kelola||ROLE==='General Manager';
 const months=[...new Set(srcRows().map(x=>x.tgl.slice(0,7)))].sort().reverse(),years=[...new Set(months.map(m=>m.slice(0,4)))];if(!RF.plt)RF.plt=(PLT[PLT.length-1]||{}).kode||'';
 const g={};R.forEach(x=>{const k=x.src||'';const o=g[k]=g[k]||{src:k,nilai:0,dibayar:0,peserta:0,iht:0,batal:0,items:[]};o.nilai+=x.nilai;o.dibayar+=x.dibayar;o.peserta+=x.peserta;o.iht+=x.iht||0;o.batal+=x.batal;o.items.push(x)});
 const key=RF.urut;let list=Object.values(g).filter(o=>o.src&&(!RF.jenis||srcJ(o.src)===RF.jenis)).sort((a,b)=>b[key]-a[key]);const none=g[''];
 const tot=R.reduce((s,x)=>s+x.nilai,0),tercatat=tot-(none?none.nilai:0),max=list.length?list[0][key]:1;
 const perJ=SRC_J.map(j=>[j,Object.values(g).filter(o=>o.src&&srcJ(o.src)===j).reduce((s,o)=>s+o.nilai,0)]).concat([['Belum tercatat',none?none.nilai:0]]);
 const per=RF.mode==='tahun'?'tahun '+RF.th:RF.mode==='bulan'?blnL(RF.bln):pltN(RF.plt);
 const det=selSrc!==null&&g[selSrc];
 return `<div class="card"><div class="filters">
  <div class="field"><label for="rf-mode">Periode</label><select id="rf-mode" onchange="RF.mode=this.value;selSrc=null;render()">${opt('tahun','Per tahun',RF.mode)+opt('bulan','Per bulan',RF.mode)+opt('batch','Per batch',RF.mode)}</select></div>
  ${RF.mode==='tahun'?`<div class="field"><label for="rf-th">Tahun</label><select id="rf-th" onchange="RF.th=this.value;render()">${years.map(y=>opt(y,y,RF.th)).join('')}</select></div>`
  :RF.mode==='bulan'?`<div class="field"><label for="rf-bln">Bulan</label><select id="rf-bln" onchange="RF.bln=this.value;render()">${months.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),RF.bln)).join('')}</select></div>`
  :`<div class="field" style="min-width:240px"><label for="rf-plt">Batch</label><select id="rf-plt" onchange="RF.plt=this.value;render()">${PLT.slice().reverse().map(p=>opt(p.kode,p.kode+' · '+p.nama,RF.plt)).join('')}</select></div>`}
  <div class="field"><label for="rf-j">Jenis sumber</label><select id="rf-j" onchange="RF.jenis=this.value;render()">${opt('','Semua',RF.jenis)+SRC_J.map(j=>opt(j,j,RF.jenis)).join('')}</select></div>
  <div class="field"><label for="rf-u">Urutkan menurut</label><select id="rf-u" onchange="RF.urut=this.value;render()">${opt('nilai','Nilai pemasukan',RF.urut)+opt('dibayar','Uang sudah masuk',RF.urut)+opt('peserta','Jumlah peserta',RF.urut)}</select></div>
  <div class="row" style="margin-left:auto"><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh peringkat sebagai Excel untuk bahan program reward.')">Unduh Excel</button></div>
 </div></div>
 <div class="grid g4">
  <div class="card kpi"><span class="l">Total pemasukan pelatihan</span><span class="v">${rp(tot)}</span><span class="d">${per}</span></div>
  <div class="card kpi"><span class="l">Kontributor teratas</span><span class="v" style="font-size:18px">${list.length?esc(srcN(list[0].src)):'–'}</span><span class="d">${list.length?rp(list[0].nilai)+' · '+list[0].peserta+' peserta':''}</span></div>
  <div class="card kpi"><span class="l">Sumber yang menyumbang</span><span class="v">${list.length}</span><span class="d">dari ${SRC.filter(s=>s.aktif).length} sumber aktif</span></div>
  <div class="card kpi"><span class="l">Sumber tercatat</span><span class="v ${none&&none.nilai/tot>0.2?'out':''}">${pct(tercatat,tot)}</span><span class="d">${none?rp(none.nilai)+' belum tercatat sumbernya':'semua pemasukan sudah tercatat'}</span></div>
 </div>
 <div class="card"><h2>Pemasukan per jenis sumber <small>${per}</small></h2>
  <div class="sp">${perJ.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map((x,i,a)=>`<div class="sp-row"><span class="sp-n">${x[0]}</span><div class="sp-trk"><div class="sp-fill${i===0&&x[0]!=='Belum tercatat'?' top':''}" style="width:${(x[1]/a[0][1]*100).toFixed(1)}%"></div></div><span class="sp-v"><b>${jt(x[1])}</b><small>${pct(x[1],tot)}</small></span></div>`).join('')}</div></div>
 <div class="card"><h2>Peringkat kontributor <small>klik nama untuk melihat rinciannya</small></h2>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th class="num">#</th><th>Nama</th><th>Jenis</th><th class="num">Peserta</th><th class="num">Batch IHT</th><th class="num">Nilai pemasukan</th><th class="num">Uang sudah masuk</th><th class="num">Komisi</th><th style="min-width:140px"></th></tr></thead><tbody>
  ${list.map((o,i)=>`<tr class="click ${selSrc===o.src?'sel':''}" onclick="selSrc='${o.src}';render()"><td class="num">${i<3?`<span class="pill p-acc">${i+1}</span>`:i+1}</td><td><b>${esc(srcN(o.src))}</b>${o.batal?`<div class="mut" style="font-size:12px">${o.batal} peserta batal, tidak dihitung</div>`:''}</td><td>${srcJ(o.src)}</td><td class="num">${o.peserta}</td><td class="num">${o.iht||'–'}</td><td class="num"><b>${nn(o.nilai)}</b></td><td class="num">${nn(o.dibayar)}</td><td class="num">${nn(komOf(o.items))}</td><td><div class="sp-trk"><div class="sp-fill${i===0?' top':''}" style="width:${(o[key]/max*100).toFixed(1)}%"></div></div></td></tr>`).join('')||'<tr><td colspan="9" class="mut">Belum ada pemasukan dengan sumber tercatat di periode ini.</td></tr>'}
  ${none&&!RF.jenis?`<tr class="click ${selSrc===''?'sel':''}" onclick="selSrc='';render()"><td class="num">–</td><td class="mut"><b>Belum tercatat</b><div style="font-size:12px">data lama atau sumber belum diisi</div></td><td class="mut">–</td><td class="num mut">${none.peserta}</td><td class="num mut">${none.iht||'–'}</td><td class="num mut">${nn(none.nilai)}</td><td class="num mut">${nn(none.dibayar)}</td><td class="num mut">–</td><td></td></tr>`:''}
  </tbody></table></div>
  <p class="note" style="margin:12px 0 0">Nilai pemasukan = harga yang ditagihkan (setelah diskon, sebelum potongan PPh 23). Peserta yang batal tidak dihitung. Uang sudah masuk = pembayaran yang sudah diterima. Komisi diisi bebas dalam Rupiah oleh Admin Keuangan di rincian tiap orang, dicatat sebagai biaya batch, lalu dibayar lewat pengajuan dana yang disetujui Direktur. Periode mengikuti tanggal mulai batch. Batch in-house dihitung untuk orang yang membawa klien perusahaannya.</p></div>
 ${det?`<div class="card"><h2>Rincian: ${esc(srcN(det.src))} <small>${per} · ${det.items.length} catatan</small></h2>${det.src?komSummary(det):''}
  <div class="tbl-wrap" style="max-height:420px;overflow-y:auto"><table class="tbl"><thead><tr><th>Batch</th><th>Jenis</th><th>Peserta / klien</th><th class="num">Nilai</th><th class="num">Sudah masuk</th><th>Status</th><th class="num">Komisi (Rp)</th></tr></thead><tbody>
  ${det.items.sort((a,b)=>a.tgl<b.tgl?1:-1).map(x=>`<tr><td style="white-space:nowrap"><span class="mono">${x.plt}</span><div class="mut" style="font-size:12px">${esc(pltN(x.plt))}</div></td><td>${x.jenis}</td><td>${esc(x.label)}${x.pes&&ed?` <button class="btn sm" onclick="event.stopPropagation();selBatch='${x.plt}';selPes='${x.pes}';location.hash='peserta'">Buka</button>`:''}</td><td class="num">${nn(x.nilai)}</td><td class="num">${nn(x.dibayar)}</td><td>${x.batal?'<span class="pill p-out">Batal</span>':x.dibayar>=x.nilai*0.98?'<span class="pill p-in">Lunas</span>':x.dibayar?'<span class="pill p-tr">Sebagian</span>':'<span class="pill p-warn">Belum bayar</span>'}</td><td class="num">${komCell(x,det.src)}</td></tr>`).join('')}
  </tbody></table></div></div>`:''}
 <div class="card"><h2>Daftar CS, alumni & marketing <small>${SRC.filter(s=>s.aktif).length} aktif</small>${ed?`<button class="btn pri sm" onclick="srcAdd=!srcAdd;render()">${srcAdd?'Tutup form':'+ Tambah sumber'}</button>`:''}</h2>
  ${srcAdd&&ed?`<div class="upbox" style="margin-bottom:12px"><div class="form">
   <div class="field"><label for="sr-nama">Nama</label><input id="sr-nama" placeholder="mis. Hadi Pranoto"></div>
   <div class="field"><label for="sr-j">Jenis</label><select id="sr-j">${SRC_J.map(j=>opt(j,j,'Marketing freelance')).join('')}</select></div>
   <div class="field full"><label for="sr-ket">Keterangan / kontak</label><input id="sr-ket" placeholder="mis. Alumni K3 Batch 7, 0812-xxxx"></div>
   <div class="full row"><button class="btn pri" onclick="srcSave()">Simpan</button><span class="err" id="sr-err"></span></div></div></div>`:''}
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Jenis</th><th>Keterangan</th><th class="num">Total sepanjang waktu</th><th>Status</th>${ed?'<th></th>':''}</tr></thead><tbody>
  ${SRC.map(s=>`<tr><td><b class="${s.aktif?'':'mut'}">${esc(s.nama)}</b></td><td>${s.jenis}</td><td class="mut">${esc(s.ket||'')}</td><td class="num">${nn(srcRows().filter(x=>x.src===s.id).reduce((a,x)=>a+x.nilai,0))}</td><td>${s.aktif?'<span class="pill p-in">Aktif</span>':'<span class="pill p-mut">Nonaktif</span>'}</td>${ed?`<td><button class="btn sm" onclick="srcTog('${s.id}')">${s.aktif?'Nonaktifkan':'Aktifkan'}</button></td>`:''}</tr>`).join('')}
  </tbody></table></div>
  <p class="note" style="margin:12px 0 0">Sumber yang dinonaktifkan tidak muncul lagi di pilihan saat mendaftarkan peserta, tapi riwayat kontribusinya tetap tersimpan.</p></div>`};
function srcSave(){const nm=$('sr-nama').value.trim(),e=$('sr-err');if(!nm){e.textContent='Isi nama.';return}if(SRC.some(s=>s.nama.toLowerCase()===nm.toLowerCase())){e.textContent='Nama sudah ada di daftar.';return}
 SRC.push({id:'S'+Date.now().toString(36),nama:nm,jenis:$('sr-j').value,ket:$('sr-ket').value.trim(),aktif:true});srcAdd=false;audit('Menambah sumber pendaftaran '+nm);toast(nm+' ditambahkan ke daftar sumber.');render()}
function srcTog(id){const s=SRC.find(x=>x.id===id);s.aktif=!s.aktif;toast(s.nama+(s.aktif?' aktif lagi.':' dinonaktifkan. Riwayatnya tetap tersimpan.'));render()}

/* ---------- KOMISI (nominal Rupiah, diisi bebas oleh keuangan) ---------- */
/* Komisi dicatat sebagai biaya batch (5-1109) saat dicatat, dan sebagai Utang Komisi (2-1103) sampai dibayar lewat pengajuan dana yang disetujui Direktur. */
let KOM=[];
const pltKom=p=>KOM.filter(k=>k.plt===p.kode);
const komOf=items=>items.reduce((s,x)=>s+KOM.filter(k=>k.ref===x.ref).reduce((a,k)=>a+k.n,0),0);
function komCell(x,src){const k=KOM.find(q=>q.ref===x.ref);
 if(!x.ref||x.batal||!src||srcJ(src)==='Langsung')return k?nn(k.n):'<span class="mut">–</span>';
 if(k&&k.status!=='Dicatat')return nn(k.n)+'<div>'+(k.status==='Dibayar'?'<span class="pill p-in">Dibayar '+tg(k.bayar)+'</span>':'<span class="pill p-warn">Diajukan</span>')+'</div>';
 return ROLES[ROLE].cair?`<input aria-label="Komisi untuk ${esc(x.label)}" inputmode="numeric" value="${k?k.n:''}" placeholder="0" style="width:110px;text-align:right" onclick="event.stopPropagation()" onchange="setKom('${x.ref}',this.value)">`:(k?nn(k.n):'<span class="mut">–</span>')}
function setKom(ref,val){const x=srcRows().find(r=>r.ref===ref),n=parseInt(String(val).replace(/\D/g,''))||0,k=KOM.find(q=>q.ref===ref);
 if(k&&k.status!=='Dicatat'){toast('Komisi ini sudah diajukan atau dibayar, tidak bisa diubah.');return}
 if(!n){if(k){KOM=KOM.filter(q=>q!==k);audit('Menghapus komisi '+srcN(x.src)+' untuk '+x.label);toast('Komisi dihapus.')}render();return}
 if(k){audit('Mengubah komisi '+srcN(x.src)+' untuk '+x.label+' dari '+rp(k.n)+' menjadi '+rp(n));k.n=n}
 else{KOM.push({id:'K'+Date.now().toString(36),ref,src:x.src,plt:x.plt,n,tgl:today,status:'Dicatat',label:x.label});audit('Mencatat komisi '+srcN(x.src)+' '+rp(n)+' untuk '+x.label)}
 toast('Komisi '+rp(n)+' untuk '+srcN(x.src)+' dicatat sebagai biaya batch '+x.plt+'.');render()}
function komSummary(det){const all=KOM.filter(k=>k.src===det.src),s=st=>all.filter(k=>k.status===st).reduce((a,k)=>a+k.n,0),bel=s('Dicatat');
 if(srcJ(det.src)==='Langsung')return '';
 return `<div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="sum"><span>Komisi belum diajukan <b>${rp(bel)}</b></span><span>Menunggu persetujuan <b>${rp(s('Diajukan'))}</b></span><span>Sudah dibayar <b class="in">${rp(s('Dibayar'))}</b></span></div>
 ${ROLES[ROLE].cair&&bel?`<button class="btn pri sm" onclick="ajukanKom('${det.src}')">Ajukan pembayaran komisi ${rp(bel)}</button>`:''}</div>
 ${ROLES[ROLE].cair?'<p class="mut" style="font-size:12.5px;margin:-4px 0 10px">Isi nominal komisi di kolom paling kanan, lalu ajukan. Pembayaran tetap lewat persetujuan Direktur.</p>':''}`}
function ajukanKom(src){const L=KOM.filter(k=>k.src===src&&k.status==='Dicatat');if(!L.length){toast('Tidak ada komisi yang belum diajukan.');return}
 const n=L.reduce((s,k)=>s+k.n,0),no=pdNo();
 PD.unshift({no,tgl:today,judul:'Komisi '+srcN(src)+' ('+L.length+' item)',oleh:meUser().nama+' ('+ROLE+')',plt:'',kas:(KAS.find(k=>!k.arsip)||{}).id||'',coa:'2-1103',n,butuh:addDays(today,7),status:'Diajukan',rinci:L.map(k=>k.label+' ('+k.plt+'): '+rp(k.n)).join('; '),komisi:L.map(k=>k.id)});
 L.forEach(k=>{k.status='Diajukan';k.pd=no});audit('Mengajukan pembayaran komisi '+srcN(src)+' '+rp(n));toast('Pengajuan '+no+' komisi '+srcN(src)+' '+rp(n)+' dikirim ke Direktur.');render()}

/* ---------- LAPORAN: LABA RUGI PER BULAN/TAHUN, NERACA PER TANGGAL ---------- */
let nrD='today',nrCmp='',nrCustom='';
const sumV=o=>Object.values(o).reduce((a,b)=>a+b,0);
function lrCalc(per){const mons=Object.keys(OPEX).filter(k=>k.startsWith(per)).sort(),R={pub:0,iht:0,hpp:{},op:{},lain:{},lintas:[],mons};
 const add=(o,c,v)=>o[c]=(o[c]||0)+v;
 mons.forEach(ym=>{PLT.map(p=>({p,f:shareIn(p,ym)})).filter(x=>x.f>0).forEach(x=>{const v=pltPend(x.p)*x.f;if(x.p.tipe==='IHT')R.iht+=v;else R.pub+=v;
   Object.entries(x.p.biaya).forEach(([k,b])=>add(R.hpp,BKAT[k][0],b*x.f));pltUse(x.p).forEach(m=>add(R.hpp,BKAT[(ITEMS.find(i=>i.id===m.item)||{kat:'perlengkapan'}).kat][0],useVal(m)*x.f));
   pltKom(x.p).forEach(k=>add(R.hpp,'5-1109',k.n*x.f));if(x.f<1&&mons.length===1)R.lintas.push(x)});
  custTrx(ym).forEach(t=>{const v=t.keluar-t.masuk;if(t.coa[0]==='5')add(R.hpp,t.coa,v);else if(t.coa[0]==='6')add(R.op,t.coa,v);else if(/[478]/.test(t.coa[0]))add(R.lain,t.coa,-v)});
  Object.entries(OPEX[ym]).forEach(([c,v])=>{if(c!=='6-1106')add(R.op,c,v)});add(R.op,'6-1106',ASET.reduce((s,a)=>s+a.susut,0));
  const opn=MOV.filter(m=>m.jenis==='opname'&&m.tgl.startsWith(ym)&&m.qty<0).reduce((s,m)=>s-m.qty*m.harga,0);if(opn)add(R.op,'6-1107',opn);
  PES.filter(x=>x.batal&&x.batal.hangus&&x.batal.tgl.startsWith(ym)).forEach(x=>add(R.lain,'4-1103',x.batal.hangus))});
 R.pend=R.pub+R.iht;R.tHpp=sumV(R.hpp);R.tOp=sumV(R.op);R.lln=sumV(R.lain);R.lk=R.pend-R.tHpp;R.lo=R.lk-R.tOp;R.pph=Math.max(0,Math.round((R.lo+R.lln)*0.22));R.lb=R.lo+R.lln-R.pph;return R}
const paidTo=(x,D)=>x.bayar.filter(b=>b.verif&&b.tgl<=D).reduce((s,b)=>s+b.n,0);
function nrcAt(D){if(D<DATA_MULAI)return null;const now=D>=today;
 const kas=KAS.filter(k=>!k.arsip||saldo(k.id,D)).map(k=>[k.nama,k.coa,saldo(k.id,D)]);
 const piut=INV.filter(i=>i.tgl<=D&&!(i.status==='Lunas'&&i.jt<=D)).reduce((s,i)=>s+invTotal(i),0)+PES.filter(x=>!x.batal&&x.daftar<=D&&(PLT.find(p=>p.kode===x.plt).mulai||'')<=D).reduce((s,x)=>s+Math.max(0,netTot(x)-paidTo(x,D)),0);
 const pph23=PES.filter(x=>!x.batal&&x.bayar.every(b=>b.tgl<=D)).reduce((s,x)=>s+pesInvs(x).filter(v=>v.paid>=v.net).reduce((a,v)=>a+v.pph,0),0);
 const pers=now?nilaiPersediaan():MOV.filter(m=>m.tgl<=D).reduce((s,m)=>s+m.qty*m.harga,0);
 const bdd=PLT.reduce((s,p)=>{const out=allTrx().filter(t=>t.plt===p.kode&&t.tgl<=D).reduce((a,t)=>a+t.keluar,0);return s+Math.max(0,out-pltBiaya(p)*shareTo(p,D))},0);
 const mb=now?0:(+today.slice(0,4)-+D.slice(0,4))*12+(+today.slice(5,7)-+D.slice(5,7)),AS=ASET.filter(a=>a.tgl<=D),asH=AS.reduce((s,a)=>s+a.harga,0),asA=AS.reduce((s,a)=>s+Math.max(0,a.akum-a.susut*mb),0);
 const A=[...kas,['Piutang Usaha','1-1301',piut],['Uang Muka Kegiatan','1-1401',7500000],['PPh 23 Dibayar Dimuka','1-1501',pph23],['Persediaan Perlengkapan Peserta','1-1601',pers],['Biaya Dibayar Dimuka','1-1402',bdd]];
 const pdd=PLT.reduce((s,p)=>{const rc=PES.filter(x=>x.plt===p.kode&&!x.batal).reduce((a,x)=>a+paidTo(x,D),0);return s+Math.max(0,rc-pltPend(p)*shareTo(p,D))},0);
 const L=[['Utang Usaha','2-1101',UTANG.filter(u=>!(u.lunas&&(u.tglBayar||today)<=D)).reduce((a,u)=>a+u.n,0)],['Utang Komisi','2-1103',KOM.filter(k=>k.tgl<=D&&!(k.bayar&&k.bayar<=D)).reduce((a,k)=>a+k.n,0)],['Pendapatan Diterima Dimuka','2-1201',pdd],
  ['Utang Refund Peserta','2-1202',PES.filter(x=>x.batal&&x.batal.tgl<=D&&x.batal.refund&&!(x.batal.cair&&x.batal.cair<=D)).reduce((a,x)=>a+x.batal.refund,0)],['Utang Pajak (PPh 21/23)','2-1301',6200000]];
 const AL=A.reduce((s,x)=>s+x[2],0),AT=asH-asA,TA=AL+AT,TL=L.reduce((s,x)=>s+x[2],0),lbj=TA-TL-MODAL-LABA_DITAHAN;
 return {A,AL,asH,asA,AT,TA,L,TL,E:[['Modal Disetor','3-1101',MODAL],['Laba Ditahan (s.d. tahun lalu)','3-1201',LABA_DITAHAN],['Laba Tahun Berjalan','3-1301',lbj]],TE:MODAL+LABA_DITAHAN+lbj}}
function nrDate(k){return k==='today'?today:k==='akhirtahun'?today.slice(0,4)+'-12-31':k==='custom'?nrCustom:k}
const nrLbl=k=>{const d=nrDate(k);return k==='akhirtahun'&&d>today?'31 Des '+d.slice(0,4)+' (sementara)':tgF(d>today?today:d)};
const prevMonthEnd=D=>{const d=new Date(D.slice(0,8)+'01T00:00:00Z');d.setUTCDate(0);return d.toISOString().slice(0,10)};
function neracaView(){const d1=nrDate(nrD),D1=d1>today?today:d1,N1=nrcAt(D1),d2=nrCmp==='prev'?prevMonthEnd(D1):nrCmp==='prevyear'?(+D1.slice(0,4)-1)+'-12-31':'',N2=nrCmp?nrcAt(d2):null,two=!!nrCmp;
 const cell=(N,f)=>N?`<td class="num">${rp(f(N))}</td>`:'<td class="num mut">–</td>';
 const row=(l,code,f,cls='ind')=>`<tr class="${cls}"><td>${l}${code?` <span class="mono mut">${code}</span>`:''}</td>${cell(N1,f)}${two?cell(N2,f):''}</tr>`;
 const head=(l)=>`<tr class="sub"><td>${l}</td><td></td>${two?'<td></td>':''}</tr>`;
 const th=`<thead><tr><th>Akun</th><th class="num">${nrLbl(nrD)}</th>${two?`<th class="num">${tgF(d2)}</th>`:''}</tr></thead>`;
 const ok=N=>!N||Math.abs(N.TA-(N.TL+N.TE))<1;
 return `<div class="card"><div class="filters">
  <div class="field"><label for="nr-d">Posisi per</label><select id="nr-d" onchange="nrD=this.value;render()">${opt('today','Hari ini ('+tgF(today)+')',nrD)+opt('2026-10-31','Akhir bulan: 31 Oktober 2026',nrD)+opt('akhirtahun','Akhir tahun buku: 31 Desember '+today.slice(0,4),nrD)+opt('custom','Tanggal lain…',nrD)}</select></div>
  ${nrD==='custom'?`<div class="field"><label for="nr-c">Tanggal</label><input type="date" id="nr-c" value="${nrCustom}" min="${DATA_MULAI}" max="${today}" onchange="nrCustom=this.value;render()"></div>`:''}
  <div class="field"><label for="nr-cmp">Bandingkan dengan</label><select id="nr-cmp" onchange="nrCmp=this.value;render()">${opt('','Tidak dibandingkan',nrCmp)+opt('prev','Akhir bulan sebelumnya',nrCmp)+opt('prevyear','31 Desember tahun sebelumnya',nrCmp)}</select></div>
  <div class="row" style="margin-left:auto"><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh neraca sebagai Excel, siap dipakai untuk lampiran SPT.')">Unduh Excel</button><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh neraca sebagai PDF bertanda tangan.')">Unduh PDF</button></div>
 </div>
 ${nrD==='akhirtahun'&&d1>today?`<div class="note" style="margin-top:12px;border-color:var(--warn)">Tahun buku ${d1.slice(0,4)} belum berakhir. Angka di bawah adalah posisi sementara per ${tgF(today)}. Setelah 31 Desember dan tutup buku, neraca per 31 Desember terkunci dan siap dipakai untuk SPT Tahunan.</div>`:''}
 ${two&&!N2?`<div class="note" style="margin-top:12px">Data per ${tgF(d2)} berasal dari sistem lama (Kledo). Kolom pembanding ini terisi otomatis setelah saldo awal hasil migrasi dikunci.</div>`:''}</div>
 <div class="card"><h2>Neraca <small>${two?'komparatif':'per '+nrLbl(nrD)}</small> <span class="pill ${ok(N1)&&ok(N2)?'p-in':'p-out'}">${ok(N1)&&ok(N2)?'Seimbang':'Tidak seimbang'}</span></h2>
  <div class="grid ${two?'':'g2'}"><div class="tbl-wrap"><table class="tbl lr">${th}<tbody>
   ${head('Aset lancar')}${N1.A.map((x,i)=>row(x[0],x[1],N=>N.A[i]?N.A[i][2]:0)).join('')}${row('Total aset lancar','',N=>N.AL,'sub')}
   ${head('Aset tetap')}${row('Aset Tetap (harga perolehan)','1-2101',N=>N.asH)}${row('Akumulasi Penyusutan','1-2201',N=>-N.asA)}${row('Total aset tetap','',N=>N.AT,'sub')}
   ${row('Total aset','',N=>N.TA,'grand')}</tbody></table></div>
  <div class="tbl-wrap"><table class="tbl lr">${th}<tbody>
   ${head('Liabilitas')}${N1.L.map((x,i)=>row(x[0],x[1],N=>N.L[i][2])).join('')}${row('Total liabilitas','',N=>N.TL,'sub')}
   ${head('Ekuitas')}${N1.E.map((x,i)=>row(x[0],x[1],N=>N.E[i][2])).join('')}${row('Total ekuitas','',N=>N.TE,'sub')}
   ${row('Total liabilitas & ekuitas','',N=>N.TL+N.TE,'grand')}</tbody></table></div></div>
  <p class="note" style="margin:12px 0 0">Neraca bisa dilihat per tanggal berapa pun sejak sistem dipakai. Untuk <b>SPT Tahunan Badan</b>, pilih posisi <b>31 Desember</b> dan bandingkan dengan <b>31 Desember tahun sebelumnya</b>, lalu unduh bersama Laba Rugi tahunan. Aset tetap dan penyusutan diambil dari tab Aset Tetap.</p></div>`}
function lrView(){const R=lrCalc(lapBln),yr=lapBln.length===4,row=(l,v,c='ind',code='')=>`<tr class="${c}"><td>${l}${code?` <span class="mono mut">${code}</span>`:''}</td><td class="num">${v===null?'':rp(v)}</td></tr>`;
 const ms=Object.keys(OPEX).sort(),ys=[...new Set(ms.map(m=>m.slice(0,4)))];
 return `<div class="card"><h2><span>Laporan Laba Rugi <select aria-label="Periode" onchange="lapBln=this.value;render()" style="font-size:12.5px">${ys.map(y=>opt(y,'Tahun '+y+' (Jan–Des)',lapBln)).join('')+ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),lapBln)).join('')}</select></span>
  <span class="row"><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh laba rugi sebagai Excel.')">Unduh Excel</button><button class="btn sm" onclick="toast('Di versi final tombol ini mengunduh laba rugi sebagai PDF.')">Unduh PDF</button></span></h2>
  ${yr?`<div class="note" style="margin-bottom:12px">Tahun ${lapBln}: bulan yang sudah tercatat di sistem baru ${R.mons.map(m=>BLN[+m.slice(5)-1]).join(', ')}. Bulan sebelumnya akan terisi dari data migrasi Kledo, dan Desember terisi setelah bulannya berjalan. Laba rugi Januari–Desember inilah yang dipakai untuk SPT Tahunan.</div>`:''}
  <div class="tbl-wrap"><table class="tbl lr"><tbody>
   ${row('Pendapatan',null,'sub')}${row('Pendapatan Pelatihan Publik',R.pub,'ind','4-1101')}${row('Pendapatan In-House Training',R.iht,'ind','4-1102')}${row('Total pendapatan',R.pend,'sub')}
   ${row('Biaya langsung pelatihan (HPP)',null,'sub')}${Object.entries(R.hpp).sort().map(([c,v])=>row(coaN(c),v,'ind',c)).join('')}${row('Total biaya langsung',R.tHpp,'sub')}
   ${row('Laba kotor',R.lk,'sub')}
   ${row('Beban operasional',null,'sub')}${Object.entries(R.op).sort().map(([c,v])=>row(coaN(c),v,'ind',c)).join('')}${row('Total beban operasional',R.tOp,'sub')}
   ${row('Laba operasional',R.lo,'sub')}${Object.keys(R.lain).length?row('Pendapatan & beban lain-lain',null,'sub')+Object.entries(R.lain).map(([c,v])=>row(coaN(c),v,'ind',c)).join('')+row('Laba sebelum pajak',R.lo+R.lln,'sub'):''}${row('Estimasi PPh Badan 22%',R.pph,'ind','2-1302')}
   ${row('Laba bersih',R.lb,'grand')}
  </tbody></table></div>
  ${R.lintas.length?`<p class="note" style="margin:12px 0 0">Batch yang melewati bulan dibagi per hari pelatihan: ${R.lintas.map(x=>esc(x.p.nama)+' ('+pct(x.f,1)+' masuk '+blnL(lapBln)+')').join(', ')}.</p>`:''}
  <p class="note" style="margin:12px 0 0">Perusahaan memakai PPh Badan (bukan PPh Final) dan berstatus non-PKP, jadi tidak ada PPN di invoice. PPh Badan di sini estimasi 22% dari laba. Kalau omzet setahun di bawah Rp 50 miliar, ada fasilitas Pasal 31E (tarif 50% lebih rendah untuk sebagian omzet). Angka final dihitung saat SPT Tahunan, setelah koreksi fiskal.</p></div>`}

/* ---------- TUTUP BUKU (tanggal kunci) ---------- */
let LOCK={tgl:'',riwayat:[]};
const lockErr=t=>LOCK.tgl&&t&&t<=LOCK.tgl?'Periode s.d. '+tgF(LOCK.tgl)+' sudah ditutup. Pakai tanggal setelahnya, atau minta Direktur membuka kunci.':'';
const monthEnds=()=>{const r=[];let d=prevMonthEnd(today);for(let i=0;i<6;i++){r.push(d);d=prevMonthEnd(d)}return r};
function tutupView(){const boss=ROLE==='Direktur',yr=+today.slice(0,4),yEnd=(yr-1)+'-12-31',canYear=today>yr+'-12-31';
 return `<div class="card"><h2>Tutup buku <small>status sekarang</small></h2>
  <div class="kpi"><span class="v" style="font-size:18px">${LOCK.tgl?'Terkunci s.d. '+tgF(LOCK.tgl):'Belum ada periode yang dikunci'}</span>
  <span class="d">${LOCK.tgl?'Transaksi bertanggal sampai '+tgF(LOCK.tgl)+' tidak bisa ditambah, diubah, atau dihapus. Laporan periode itu tidak akan berubah lagi.':'Semua tanggal masih bisa diisi dan diubah.'}</span></div>
 </div>
 ${boss?`<div class="grid g2">
  <div class="card"><h2>Tutup buku bulanan <small>disarankan setiap awal bulan</small></h2>
   <p class="mut" style="font-size:13px;margin-top:0">Setelah rekening koran bulan lalu dicocokkan, kunci bulan itu supaya angkanya tidak berubah lagi.</p>
   <div class="row"><select id="lk-d" aria-label="Kunci sampai tanggal">${monthEnds().filter(d=>!LOCK.tgl||d>LOCK.tgl).map(d=>opt(d,'Kunci s.d. '+tgF(d))).join('')||opt('','Semua bulan yang sudah lewat sudah dikunci')}</select><button class="btn pri" onclick="doLock($('lk-d').value,'Tutup buku bulanan')">Kunci</button></div></div>
  <div class="card"><h2>Tutup buku tahunan <small>untuk SPT Tahunan</small></h2>
   <p class="mut" style="font-size:13px;margin-top:0">Mengunci seluruh transaksi sampai 31 Desember. Laba tahun itu otomatis pindah ke Laba Ditahan, dan neraca serta laba rugi tahunan tersimpan sebagai arsip.</p>
   <div class="row"><button class="btn pri" ${canYear?'':'disabled'} onclick="doLock('${yr}-12-31','Tutup buku tahun ${yr}')">Tutup buku tahun ${yr}</button>${!LOCK.tgl||LOCK.tgl<yEnd?`<button class="btn" onclick="doLock('${yEnd}','Tutup buku tahun ${yr-1}')">Tutup buku tahun ${yr-1}</button>`:''}</div>
   ${canYear?'':`<p class="note" style="margin:10px 0 0">Tahun ${yr} baru bisa ditutup setelah 31 Desember ${yr}.</p>`}</div>
 </div>
 ${LOCK.tgl?`<div class="card"><h2>Buka kunci <small>hanya untuk koreksi, wajib alasan</small></h2><div class="row"><input id="lk-al" placeholder="mis. salah input tanggal transaksi Oktober" style="flex:1;min-width:220px"><button class="btn danger" onclick="doUnlock()">Buka kunci</button><span class="err" id="lk-err"></span></div>
  <p class="mut" style="font-size:12.5px;margin:8px 0 0">Membuka kunci akan mengembalikan tanggal kunci ke akhir bulan sebelumnya. Kejadian ini tercatat di log aktivitas.</p></div>`:''}`
 :'<p class="note">Hanya Direktur yang bisa menutup buku atau membuka kunci. Kamu tetap bisa melihat laporan periode yang sudah ditutup.</p>'}
 <div class="card"><h2>Riwayat tutup buku</h2>
  ${LOCK.riwayat.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>Tindakan</th><th>Oleh</th><th>Keterangan</th></tr></thead><tbody>${LOCK.riwayat.map(h=>`<tr><td class="num">${h.w}</td><td>${esc(h.t)}</td><td>${esc(h.by)}</td><td>${esc(h.ket||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="mut" style="margin:0">Belum pernah tutup buku.</p>'}</div>`}
function doLock(d,t){if(!d)return;LOCK.tgl=d;LOCK.riwayat.unshift({w:nowStr(),t:t+' (kunci s.d. '+tgF(d)+')',by:meUser().nama});audit(t+', kunci s.d. '+tgF(d));toast('Periode s.d. '+tgF(d)+' dikunci.');render()}
function doUnlock(){const al=$('lk-al').value.trim();if(!al){$('lk-err').textContent='Tulis alasan membuka kunci.';return}
 const old=LOCK.tgl,nw=prevMonthEnd(old);LOCK.tgl=nw<dataMulai()?'':nw;LOCK.riwayat.unshift({w:nowStr(),t:'Buka kunci '+tgF(old)+(LOCK.tgl?' (kembali ke '+tgF(LOCK.tgl)+')':''),by:meUser().nama,ket:al});audit('Membuka kunci periode '+tgF(old)+': '+al);toast('Kunci dibuka. '+(LOCK.tgl?'Sekarang terkunci s.d. '+tgF(LOCK.tgl)+'.':'Tidak ada periode terkunci.'));render()}

/* ---------- INVOICE & KUITANSI GABUNGAN ---------- */
function allInv(){return INV.map((i,ix)=>({...i,src:'Korporat',_ix:ix})).concat(PES.filter(x=>!x.batal).flatMap(x=>{const p=PLT.find(q=>q.kode===x.plt);return pesInvs(x).map(v=>({no:v.no,tgl:x.daftar,klien:x.nama,alamat:x.inst,plt:x.plt,
 desk:'Biaya pelatihan '+p.nama+' ('+p.tgl+')'+(v.jenis==='DP'?', uang muka (DP)':v.jenis==='Pelunasan'?', pelunasan':''),ket:x.ket||'',qty:1,harga:v.gross,pot:v.pot||0,potNm:v.pot?srcN(x.src):'',ppn:false,pph23:!!x.pph23,
 jt:v.jenis==='DP'?(x.jtDp||x.daftar):(x.jt||p.mulai||x.daftar),status:v.paid>=v.net?'Lunas':v.paid>0?'Sebagian':'Belum Lunas',src:'Peserta',pes:x.id,paid:v.paid,by:x.by,
 judul:v.jenis==='DP'?'INVOICE DP':v.jenis==='Pelunasan'?'INVOICE PELUNASAN':'INVOICE'}))}))}
function kwAll(){const pk=[];PES.forEach(x=>{const p=PLT.find(q=>q.kode===x.plt);let j=0,cum=0;const iv=pesInvs(x);x.bayar.forEach(b=>{if(!b.verif)return;j++;let acc=0;const t=iv.find(v=>(acc+=v.net)>cum)||iv[iv.length-1];cum+=b.n;
  pk.push({by:b.by,no:b.kw||('KW/'+x.plt.slice(4)+'/'+pad3(x.no)+'-'+j),tgl:b.tgl,dari:x.nama+(x.inst&&x.inst!=='Perorangan'?' ('+x.inst+')':''),untuk:b.jenis+' pelatihan '+p.nama+' a.n. '+x.nama+' ('+t.no+')',n:b.n,kas:b.kas,src:'Peserta',pes:x.id})})});
 return KW.map(k=>({...k,src:'Korporat'})).concat(pk).sort((a,b)=>a.tgl<b.tgl?1:a.tgl>b.tgl?-1:0)}
function kwList(){return kwAll().filter(k=>!kwF||k.src===kwF)}

/* ---------- PESERTA & PEMBAYARAN ---------- */
let selBatch='',selPes=null,upOpen=false,upRows=null,addOpenP=false,docTab='i0',setOpen=false;
const HDR=['Nama','Instansi','No HP','Email','Didaftarkan Oleh','Harga','Potong PPh 23','Invoice DP','Tgl DP','Nominal DP','Tgl Pelunasan','Nominal Pelunasan','Kas'];
const stP={Lunas:'p-in',DP:'p-tr','Belum bayar':'p-mut'};
const kb=s=>s<1048576?Math.max(1,Math.round(s/1024))+' KB':(s/1048576).toFixed(1).replace('.',',')+' MB';
const chip=b=>b.bukti?`<button class="file" data-id="${esc(b.bukti.id||'')}" data-n="${esc(b.bukti.nama)}" onclick="event.stopPropagation();buktiInfo(this)" title="${esc(b.bukti.nama)} · ${kb(b.bukti.size)}"><b>${/\.(jpe?g|png|webp|heic)$/i.test(b.bukti.nama)?'IMG':'PDF'}</b><span>${esc(b.bukti.nama)}</span></button>`:'<span class="pill p-out">tanpa bukti</span>';
function buktiInfo(el){toast('Bukti '+el.dataset.n+' tersimpan. Di versi final file PDF bisa dibuka dan diunduh dari server.')}
const payCell=b=>b?`<div style="white-space:nowrap">${tg(b.tgl)} · <b class="num">${nn(b.n)}</b></div><div style="margin-top:3px">${chip(b)}</div>`:'<span class="mut">–</span>';
const batchOpts=()=>PLT.filter(p=>p.status!=='Selesai'||PES.some(x=>x.plt===p.kode)).map(p=>opt(p.kode,p.kode+' · '+p.nama+' ('+p.status+')',selBatch)).join('');
const tags=(q,p)=>`${q.pph23?'<span class="pill p-tr">PPh 23</span> ':''}${q.dpInv?'<span class="pill p-mut">Inv DP '+jt(q.dpInv)+'</span> ':''}${q.harga!==p.harga?'<span class="pill p-acc">harga khusus</span>':''}`;

VIEWS.peserta=()=>{const r=ROLES[ROLE],p=PLT.find(q=>q.kode===selBatch),L=PES.filter(x=>x.plt===selBatch&&!x.batal).sort((a,b)=>(+a.no||0)-(+b.no||0)||(a.daftar||'').localeCompare(b.daftar||'')),LB=PES.filter(x=>x.plt===selBatch&&x.batal);
 const tag=L.reduce((s,x)=>s+netTot(x),0),byr=L.reduce((s,x)=>s+paid(x),0),nInv=L.reduce((s,x)=>s+pesInvs(x).length,0);
 const x=L.concat(LB).find(q=>q.id===selPes)||L[0];if(x)selPes=x.id;
 const cnt=s=>L.filter(q=>pesSt(q)===s).length;
 return `<div class="card"><div class="filters">
  ${batchPicker()}
 </div><div class="filters" style="margin-top:10px;justify-content:flex-end">
  <div class="row"><button class="btn pri" onclick="upOpen=!upOpen;addOpenP=false;upRows=null;render()">${upOpen?'Tutup upload':'Upload data peserta'}</button><button class="btn" onclick="addOpenP=!addOpenP;upOpen=false;render()">${addOpenP?'Tutup form':'+ Tambah peserta'}</button><a class="btn" style="text-decoration:none" href="#pelatihan" onclick="pltOpen=true;pltEditK=null">+ Batch baru</a></div>
 </div><div class="mut" style="font-size:12.5px;margin-top:8px">${esc(p.nama)} · ${p.tipe} · ${p.tgl} · harga normal ${rp(p.harga)} per peserta${p.kuota?' · '+L.length+' dari kuota '+p.kuota+' peserta':''}${p.lokasi?' · '+esc(p.lokasi):''} · <span class="pill ${isArsip(p)?'p-mut':p.status==='Selesai'?'p-warn':'p-acc'}">${stLbl2(p)}</span></div>
 ${(p.jadwalLama||[]).length?`<div class="note" style="margin-top:8px">Batch ini sudah dijadwalkan ulang: ${p.jadwalLama.map(j=>esc(j.dari)+' → '+esc(j.ke)+' ('+esc(j.alasan)+')').join('; ')}. Semua peserta ikut jadwal baru.</div>`:''}</div>
 ${upOpen?upPanel(p,r):''}${addOpenP?addPanel(p):''}
 <div class="grid g4">
  <div class="card kpi"><span class="l">Peserta</span><span class="v">${L.length}</span><span class="d">${cnt('Lunas')} lunas · ${cnt('DP')} sebagian · ${cnt('Belum bayar')} belum bayar${LB.length?' · '+LB.length+' batal':''}</span></div>
  <div class="card kpi"><span class="l">Total tagihan</span><span class="v">${rp(tag)}</span><span class="d">${nInv} invoice · setelah potongan PPh 23</span></div>
  <div class="card kpi"><span class="l">Sudah diterima</span><span class="v in">${rp(byr)}</span><span class="d">${pct(byr,tag)} dari tagihan</span></div>
  <div class="card kpi"><span class="l">Sisa tagihan</span><span class="v ${tag-byr>0?'out':''}">${rp(tag-byr)}</span><span class="d">${L.filter(q=>q.pph23).length} peserta dipotong PPh 23</span></div>
 </div>
 ${L.length?`${r.cair?pesBulkBar(L):''}<div class="tbl-wrap"><table class="tbl"><thead><tr>${r.cair?`<th style="width:30px"><input type="checkbox" aria-label="Pilih semua peserta" ${L.length&&L.every(q=>pesChk.has(q.id))?'checked':''} onclick="event.stopPropagation();pesChkAll(this.checked)"></th>`:''}<th class="num">No</th><th>Peserta</th><th class="num">Tagihan</th><th>DP</th><th>Pelunasan</th><th class="num">Sisa</th><th>Status</th><th>Invoice</th></tr></thead><tbody>
 ${L.map((q,qi)=>{const dp=q.bayar.find(b=>b.jenis==='DP'),pl=q.bayar.find(b=>b.jenis!=='DP'),st=pesSt(q),n=netTot(q),s=n-paid(q);
  return `<tr class="click ${q.id===selPes?'sel':''}" onclick="selPes='${q.id}';docTab='i0';setOpen=false;render()">${r.cair?`<td onclick="event.stopPropagation()"><input type="checkbox" aria-label="Pilih ${esc(q.nama)}" ${pesChk.has(q.id)?'checked':''} onclick="event.stopPropagation();pesChkTog('${q.id}',this.checked)"></td>`:''}<td class="num" title="Nomor invoice: ${pad3(q.no)}">${qi+1}</td><td style="min-width:190px"><b>${esc(q.nama)}</b><div class="mut" style="font-size:12px">${esc(q.inst)}</div><div style="margin-top:3px">${tags(q,p)}<span class="mut" style="font-size:11.5px">via ${esc(srcN(q.src))}</span></div></td>
  <td class="num">${nn(n)}${n!==q.harga?`<div class="mut" style="font-size:11.5px">harga ${nn(q.harga)}</div>`:''}</td><td>${payCell(dp)}</td><td>${payCell(pl)}</td><td class="num ${s>0?'out':''}">${nn(s)}</td><td><span class="pill ${stP[st]}">${st==='DP'?'Sebagian':st}</span></td>
  <td style="white-space:nowrap;font-size:12px" class="mono">${pesInvs(q).map(v=>v.no).join('<br>')}</td></tr>`}).join('')}
 </tbody></table></div>
 <p class="mut" style="font-size:12.5px;margin:-6px 0 0">Peserta boleh didaftarkan walau belum DP. Invoice langsung terbit, dan DP dicatat saat uangnya masuk. Peserta yang belum DP menjelang pelatihan muncul di lonceng pengingat.</p>`:`<div class="card"><p class="mut" style="margin:0">Belum ada peserta aktif di batch ini. Klik <b>Upload data peserta</b> untuk impor dari Excel atau CSV, atau tambah satu per satu. Peserta boleh didaftarkan walau belum DP.</p></div>`}
 ${LB.length?batalTable(LB):''}
 ${x?(x.batal?batalDetail(x,p,r):detailPes(x,p,r)):''}`};

function detailPes(x,p,r){const iv=pesInvs(x),sisa=netTot(x)-paid(x);
 const invs=allInv().filter(i=>i.pes===x.id),kws=kwAll().filter(k=>k.pes===x.id).reverse();
 const tl={INVOICE:'Invoice','INVOICE DP':'Invoice DP','INVOICE PELUNASAN':'Invoice pelunasan'};
 const tabs=invs.map((v,i)=>`<button class="${docTab==='i'+i?'on':''}" onclick="docTab='i${i}';render()">${tl[v.judul]}</button>`).join('')+kws.map((k,i)=>`<button class="${docTab==='k'+i?'on':''}" onclick="docTab='k${i}';render()">Kuitansi ${i+1}</button>`).join('');
 const k=docTab[0]==='k'&&kws[+docTab.slice(1)],v=invs[+docTab.slice(1)]||invs[0];
 const nx=x.dpInv&&paid(x)<iv[0].net?['DP',iv[0].net-paid(x)]:[paid(x)>0?'Pelunasan':'Lunas penuh',sisa];
 return `<div class="split">
 <div class="card"><h2>${esc(x.nama)} <small>${esc(x.inst)} · ${esc(x.hp)} · ${esc(x.email)}</small></h2>
  <div class="mut" style="font-size:12.5px;margin-bottom:10px">Daftar ${tg(x.daftar)} · ${esc(p.nama)}${x.ket?' · '+esc(x.ket):''}</div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Invoice</th><th class="num">Nilai</th><th class="num">PPh 23</th><th class="num">Ditagih</th><th class="num">Dibayar</th><th>Status</th></tr></thead><tbody>
  ${iv.map(v=>`<tr><td class="mono">${v.no}<div class="mut" style="font-family:var(--f-ui)">${v.jenis==='Penuh'?'Invoice penuh':v.jenis}</div></td><td class="num">${nn(v.gross)}</td><td class="num">${v.pph?'('+nn(v.pph)+')':'–'}</td><td class="num"><b>${nn(v.net)}</b></td><td class="num">${nn(v.paid)}</td><td><span class="pill ${v.paid>=v.net?'p-in':v.paid?'p-tr':'p-warn'}">${v.paid>=v.net?'Lunas':v.paid?'Sebagian':'Belum'}</span></td></tr>`).join('')}
  </tbody></table></div>
  ${r.cair?`<div class="row" style="margin-top:10px"><button class="btn" onclick="setOpen=!setOpen;lcOpen='';render()">${setOpen?'Tutup pengaturan':'Atur harga & invoice'}</button><button class="btn" onclick="lcOpen=lcOpen==='pindah'?'':'pindah';setOpen=false;render()">${lcOpen==='pindah'?'Tutup':'Pindah batch'}</button><button class="btn danger" onclick="lcOpen=lcOpen==='batal'?'':'batal';setOpen=false;render()">${lcOpen==='batal'?'Tutup':'Batalkan / refund'}</button>${pesDelOk(x)?`<button class="btn danger" onclick="pesDel('${x.id}')">Hapus peserta</button>`:''}</div>`:''}
  ${setOpen&&r.cair?setPanel(x,p):''}${lcOpen==='pindah'&&r.cair?pindahPanel(x):''}${lcOpen==='batal'&&r.cair?batalPanel(x):''}
  ${(x.riwayat||[]).length?`<div class="note" style="margin-top:10px">${x.riwayat.map(h=>`${tg(h.tgl)} · ${esc(h.t)}${h.ket?' · '+esc(h.ket):''}${h.inv?' · invoice lama '+h.inv.join(', ')+' dibatalkan':''}`).join('<br>')}</div>`:''}
  <h2 style="margin-top:16px">Pembayaran</h2>
  ${x.bayar.map((b,j)=>`<div class="pd"><div class="t"><span><b>${b.jenis}</b> · ${tg(b.tgl)} · ${kasN(b.kas)}</span><b class="num">${rp(b.n)}</b></div>
   <div class="row" style="justify-content:space-between"><div class="row" ${b.bukti||!r.cair?'':`data-drop="ab-${j}"`}>${chip(b)}${b.bukti||!r.cair?'':`<label class="btn sm" for="ab-${j}">Lampirkan bukti</label><input type="file" id="ab-${j}" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,.heic" hidden onchange="attachB('${x.id}',${j},this.files[0])">`}</div>
   <div class="row"><span class="pill p-in">Tercatat · kuitansi terbit</span>${r.cair?`<button class="btn sm danger" onclick="batalPay('${x.id}',${j})">Batalkan</button>`:''}</div></div></div>`).join('')||'<p class="mut">Belum ada pembayaran.</p>'}
  ${sisa>0&&r.cair?`<h2 style="margin-top:16px">Catat pembayaran & upload bukti</h2><div class="form">
   <div class="field"><label for="y-jenis">Jenis</label><select id="y-jenis">${['DP','Pelunasan','Lunas penuh'].map(o=>opt(o,o,nx[0])).join('')}</select></div>
   <div class="field"><label for="y-tgl">Tanggal transfer</label><input type="date" id="y-tgl" value="${today}"></div>
   <div class="field"><label for="y-n">Nominal diterima (Rp)</label><input id="y-n" inputmode="numeric" value="${nx[1]}"></div>
   <div class="field"><label for="y-kas">Masuk ke kas</label><select id="y-kas">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select></div>
   <div class="field full dropz" data-drop="y-file"><label for="y-file">Bukti transfer (PDF, JPG, PNG · maks. 5 MB) <span class="mut" style="font-weight:400">tarik & lepas file ke sini</span></label><input type="file" id="y-file" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,.heic"></div>
   <div class="full row"><button class="btn pri" onclick="savePay('${x.id}')">Simpan pembayaran</button><span class="err" id="y-err"></span></div>
   ${x.pph23?'<div class="full note">Peserta ini dipotong PPh 23, jadi nominal yang ditransfer sudah 98% dari nilai invoice. Minta bukti potong PPh 23 ke perusahaannya.</div>':''}
  </div>`:sisa>0?'<p class="note" style="margin-top:12px">Pembayaran dan bukti transfer diinput oleh Admin Keuangan.</p>':'<p class="note" style="margin-top:12px">Tagihan peserta ini sudah lunas.</p>'}
 </div>
 <div class="card"><div class="tabs" style="margin-bottom:12px">${tabs}</div>
  <div class="doc">${k?kwDoc(k):invDoc(v,v.no)}</div>
 </div></div>`}

function setPanel(x,p){return `<div class="upbox" style="margin-top:10px"><div class="form">
 <div class="field"><label for="s-harga">Harga untuk peserta ini (Rp)</label><input id="s-harga" inputmode="numeric" value="${x.harga}"><span class="mut" style="font-size:11.5px">Harga normal ${rp(p.harga)}. Isi harga setelah diskon.</span></div>
 <div class="field"><label for="s-pph">Potong PPh 23 (2%)</label><select id="s-pph">${opt('0','Tidak',x.pph23?'1':'0')+opt('1','Ya, dipotong perusahaan',x.pph23?'1':'0')}</select></div>
 <div class="field"><label for="s-mode">Bentuk invoice</label><select id="s-mode" onchange="$('s-dpw').hidden=this.value!=='dp'">${opt('full','1 invoice penuh',x.dpInv?'dp':'full')+opt('dp','Invoice DP + invoice pelunasan',x.dpInv?'dp':'full')}</select></div>
 <div class="field" id="s-dpw" ${x.dpInv?'':'hidden'}><label for="s-dp">Nilai invoice DP (Rp, sebelum PPh)</label><input id="s-dp" inputmode="numeric" value="${x.dpInv||Math.round(x.harga*0.3)}">
  <div class="row" style="margin-top:4px">${[25,30,40,50].map(q=>`<button class="btn sm" type="button" onclick="$('s-dp').value=Math.round(readFileNum('s-harga')*${q}/100)">${q}%</button>`).join('')}</div></div>
 <div class="field"><label for="s-src">Didaftarkan oleh</label><select id="s-src">${srcOpts(x.src||'','Belum tercatat')}</select></div>
 <div class="field"><label for="s-pot">Fee rekom dipotong di invoice (Rp)</label><input id="s-pot" inputmode="numeric" value="${x.pot||''}" placeholder="kosongkan kalau tidak dipotong"><span class="mut" style="font-size:11.5px">Khusus peserta dari alumni / marketing freelance yang minta fee-nya langsung dipotong.</span></div>
 <div class="field"><label for="s-jt">Jatuh tempo pelunasan</label><input type="date" id="s-jt" value="${x.jt||p.mulai||today}"></div>
 <div class="field"><label for="s-jtdp">Jatuh tempo DP</label><input type="date" id="s-jtdp" value="${x.jtDp||x.daftar}"></div>
 <div class="field full"><label for="s-ket">Catatan di invoice (opsional)</label><input id="s-ket" value="${esc(x.ket||'')}" placeholder="mis. No. PO 4500123, dibayar oleh ${esc(x.inst)}"></div>
 <div class="full row"><button class="btn pri" onclick="saveSet('${x.id}')">Simpan & perbarui invoice</button><span class="err" id="s-err"></span></div>
</div></div>`}
function saveSet(id){const x=PES.find(q=>q.id===id),e=$('s-err'),h=readFileNum('s-harga'),dp=$('s-mode').value==='dp'?readFileNum('s-dp'):0,pph=$('s-pph').value==='1';
 if(!h){e.textContent='Isi harga.';return}
 if($('s-mode').value==='dp'&&(!dp||dp>=h)){e.textContent='Nilai DP harus lebih kecil dari harga.';return}
 const net=Math.round(dp*(pph?.98:1))+Math.round((h-dp)*(pph?.98:1));
 if(paid(x)>net){e.textContent='Pembayaran yang sudah masuk ('+rp(paid(x))+') melebihi tagihan baru.';return}
 if(($('s-src').value||'')!==(x.src||''))audit('Mengubah sumber pendaftar '+x.nama+' menjadi '+srcN($('s-src').value));Object.assign(x,{src:$('s-src').value,harga:h,dpInv:dp||0,pph23:pph,jt:$('s-jt').value,jtDp:$('s-jtdp').value,ket:$('s-ket').value.trim()});
 setOpen=false;docTab='i0';toast('Invoice '+x.nama+' diperbarui: '+pesInvs(x).map(v=>v.no).join(' dan ')+'.');render()}

function readFileNum(id){return parseInt(($(id).value||'').replace(/\D/g,''))||0}
function pdfErr(f){if(!f)return'Lampirkan bukti transfer dalam format PDF.';if(!/\.pdf$/i.test(f.name)&&f.type!=='application/pdf')return'File harus PDF.';if(f.size>5*1048576)return'Ukuran file maksimal 5 MB.';return''}
function savePay(id){if(lockErr($('y-tgl').value)){$('y-err').textContent=lockErr($('y-tgl').value);return}const x=PES.find(q=>q.id===id),f=$('y-file').files[0],n=readFileNum('y-n'),kas=$('y-kas').value,e=$('y-err'),sisa=netTot(x)-paid(x);
 if(!n){e.textContent='Isi nominal.';return}if(n>sisa){e.textContent='Melebihi sisa tagihan ('+rp(sisa)+').';return}
 const pe=pdfErr(f);if(pe){e.textContent=pe;return}
 x.bayar.push({kw:mkKw(x),by:meUser().id,jenis:$('y-jenis').value,tgl:$('y-tgl').value,n,kas,verif:true,bukti:{nama:f.name,size:f.size}});
 toast('Pembayaran '+rp(n)+' tercatat. Kuitansi terbit, saldo '+kasN(kas)+' bertambah.');docTab='k0';render()}
function attachB(id,j,f){const pe=pdfErr(f);if(pe){toast(pe);return}PES.find(q=>q.id===id).bayar[j].bukti={nama:f.name,size:f.size};toast('Bukti '+f.name+' terlampir.');render()}
function batalPay(id,j){const x=PES.find(q=>q.id===id);x.bayar.splice(j,1);docTab='i0';toast('Pembayaran dibatalkan. Kuitansi dan catatan arus kasnya ikut dihapus.');render()}

function addPanel(p){return `<div class="card"><h2>Tambah peserta ke ${p.kode}</h2><div class="form">
 <div class="field"><label for="a-nama">Nama peserta (tertulis di invoice)</label><input id="a-nama"></div>
 <div class="field"><label for="a-inst">Instansi yang membayar</label><input id="a-inst" placeholder="Perorangan"></div>
 <div class="field"><label for="a-hp">No HP / WA</label><input id="a-hp"></div>
 <div class="field"><label for="a-email">Email</label><input id="a-email" type="email"></div>
 <div class="field"><label for="a-harga">Harga (Rp)</label><input id="a-harga" inputmode="numeric" value="${p.harga}"></div>
 <div class="field"><label for="a-pph">Potong PPh 23 (2%)</label><select id="a-pph">${opt('0','Tidak')+opt('1','Ya')}</select></div>
 <div class="field"><label for="a-src">Didaftarkan oleh</label><select id="a-src">${srcOpts('','Pilih CS / alumni / marketing…')}</select></div>
 <div class="full row"><button class="btn pri" onclick="addPes()">Daftarkan & buat invoice</button><span class="err" id="a-err"></span></div>
 <div class="full note">Peserta boleh didaftarkan walau belum DP. Invoice DP atau jatuh tempo khusus bisa diatur setelah peserta terdaftar.</div></div></div>`}
function nextNo(){return nextNoFor(selBatch)}
function addPes(){const nm=$('a-nama').value.trim();if(!nm){$('a-err').textContent='Isi nama peserta.';return}if(!$('a-src').value){$('a-err').textContent='Pilih siapa yang mendaftarkan peserta ini.';return}const n0=nextNo();
 const x={by:meUser().id,id:selBatch+'-'+n0,no:n0,plt:selBatch,nama:nm,inst:$('a-inst').value.trim()||'Perorangan',hp:$('a-hp').value||'–',email:$('a-email').value||'–',harga:readFileNum('a-harga')||PLT.find(q=>q.kode===selBatch).harga,pph23:$('a-pph').value==='1',src:$('a-src').value,daftar:today,bayar:[]};
 PES.push(x);syncPes();selPes=x.id;addOpenP=false;docTab='i0';toast(nm+' terdaftar. Invoice '+invNoP(x)+' dibuat otomatis.');render()}

function upPanel(p,r){return `<div class="card"><h2>Upload data peserta ke ${p.kode} <small>file .xlsx, .xls, atau .csv dengan judul kolom di baris pertama</small></h2>
 <div class="grid g2"><div class="upbox">
  <div class="field"><label for="u-file">Pilih file</label><input type="file" id="u-file" accept=".xlsx,.xls,.csv" onchange="readPes(this.files[0])"></div>
  <div class="row"><button class="btn sm" onclick="copyHdr()">Salin judul kolom</button></div>
  <div class="mut" style="font-size:12.5px">${r.cair?'Kolom pembayaran langsung dicatat sebagai uang masuk dan dibuatkan kuitansi. Bukti PDF dilampirkan per pembayaran setelah impor.':'Kamu bukan Admin Keuangan, jadi kolom pembayaran diabaikan. Hanya data peserta dan invoice yang dibuat.'}</div>
 </div>
 <div style="min-width:0"><div class="mut" style="font-size:12px;margin-bottom:6px">Kolom yang dibaca. Huruf besar/kecil bebas, kolom kosong boleh. <b>Invoice DP</b> kosong = 1 invoice penuh. Tanggal format 02/11/2026 atau 2026-11-02.</div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr>${HDR.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody><tr><td>Siti Rahmawati</td><td>PT PLN</td><td>0812…</td><td>siti@…</td><td>Agung Wicaksono</td><td>4500000</td><td>Ya</td><td>1350000</td><td>03/11/2026</td><td>1323000</td><td></td><td></td><td>BCA</td></tr></tbody></table></div></div></div>
 ${upRows?upPreview(r):''}</div>`}
function upPreview(r){const ok=upRows.filter(x=>!x.err),bad=upRows.length-ok.length;
 return `<h2 style="margin-top:16px">Pratinjau ${upRows.length} baris <small>${ok.length} siap diimpor${bad?' · '+bad+' bermasalah dan akan dilewati':''}</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Instansi</th><th>Didaftarkan oleh</th><th class="num">Harga</th><th>PPh 23</th><th class="num">Inv DP</th><th>DP</th><th>Pelunasan</th><th>Kas</th><th>Cek</th></tr></thead><tbody>
 ${upRows.map(q=>`<tr><td>${esc(q.nama||'–')}</td><td>${esc(q.inst)}</td><td>${q.src?esc(srcN(q.src)):esc(q.srcRaw||'–')}</td><td class="num">${nn(q.harga)}</td><td>${q.pph23?'Ya':'–'}</td><td class="num">${nn(q.dpInv)}</td><td style="white-space:nowrap">${q.dp?(q.tdp?tg(q.tdp):'tgl ?')+' · '+nn(q.dp):'–'}</td><td style="white-space:nowrap">${q.pel?(q.tpel?tg(q.tpel):'tgl ?')+' · '+nn(q.pel):'–'}</td><td>${kasN(q.kas)}</td><td>${q.err?`<span class="pill p-out">${q.err}</span>`:'<span class="pill p-in">OK</span>'}</td></tr>`).join('')}
 </tbody></table></div>
 <div class="row" style="margin-top:12px"><button class="btn pri" ${ok.length?'':'disabled'} onclick="doImport()">Impor ${ok.length} peserta</button><span class="mut" style="font-size:12.5px">Tiap peserta otomatis dapat invoice (atau invoice DP + pelunasan).${r.cair?' Tiap pembayaran otomatis dapat kuitansi dan tercatat di arus kas.':''}</span></div>`}
function toIso(v){if(v===''||v==null)return'';if(v instanceof Date)return isNaN(v)?'':v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0');
 if(typeof v==='number')return toIso(new Date(Math.round((v-25569)*864e5)));const s=String(v).trim();let a;
 if((a=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return a[1]+'-'+a[2].padStart(2,'0')+'-'+a[3].padStart(2,'0');
 if((a=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/)))return a[3]+'-'+a[2].padStart(2,'0')+'-'+a[1].padStart(2,'0');return''}
function kasMatch(v){v=String(v).toLowerCase().trim();if(!v)return (KAS.find(k=>!k.arsip)||{}).id||'';const k=KAS.find(k=>k.id.toLowerCase()===v||k.nama.toLowerCase().includes(v));return k?k.id:((KAS.find(k=>!k.arsip)||{}).id||'')}
function normRow(o,p){const m={},cair=ROLES[ROLE].cair;Object.keys(o).forEach(k=>m[k.toLowerCase().replace(/[^a-z]/g,'')]=o[k]);
 const g=(...ks)=>{for(const k of ks)if(m[k]!==undefined&&m[k]!=='')return m[k];return''};
 const num=v=>typeof v==='number'?Math.round(v):parseInt(String(v).replace(/[^\d]/g,''))||0;
 const r={nama:String(g('nama','namapeserta')).trim(),inst:String(g('instansi','perusahaan')||'Perorangan').trim(),hp:String(g('nohp','hp','wa','telepon')),email:String(g('email')),
  srcRaw:String(g('didaftarkanoleh','sumber','referral','marketing')).trim(),harga:num(g('harga','biaya'))||p.harga,pph23:/^(ya|y|yes|1|true|potong)$/i.test(String(g('potongpph','pph')).trim()),dpInv:num(g('invoicedp')),
  tdp:cair?toIso(g('tgldp','tanggaldp')):'',dp:cair?num(g('nominaldp','dp')):0,tpel:cair?toIso(g('tglpelunasan','tanggalpelunasan')):'',pel:cair?num(g('nominalpelunasan','pelunasan')):0,kas:kasMatch(g('kas','rekening'))};
 const f=r.pph23?.98:1,net=Math.round(r.dpInv*f)+Math.round((r.harga-r.dpInv)*f);
 r.src=srcMatch(r.srcRaw);
 if(!r.nama)r.err='Nama kosong';else if(!r.srcRaw)r.err='Sumber pendaftar kosong';else if(r.src===null)r.err='Sumber "'+r.srcRaw+'" belum ada di daftar';else if(r.dpInv&&r.dpInv>=r.harga)r.err='Invoice DP ≥ harga';else if(r.dp&&!r.tdp)r.err='Tanggal DP kosong';else if(r.pel&&!r.tpel)r.err='Tanggal pelunasan kosong';
 else if(r.dp+r.pel>net)r.err='Bayar melebihi tagihan';else if(PES.some(x=>x.plt===p.kode&&x.nama.toLowerCase()===r.nama.toLowerCase()))r.err='Sudah terdaftar';
 r.net=net;return r}
function readPes(f){if(!f)return;if(!window.XLSX){toast('Pembaca file Excel belum termuat. Coba lagi sebentar.');return}
 const p=PLT.find(q=>q.kode===selBatch),csv=/\.csv$/i.test(f.name);
 f.arrayBuffer().then(buf=>{try{const wb=XLSX.read(buf,{type:'array',cellDates:true,raw:csv});const ws=wb.Sheets[wb.SheetNames[0]];
  const raw=XLSX.utils.sheet_to_json(ws,{defval:''});if(!raw.length){toast('File kosong atau baris judul tidak ditemukan.');return}
  upRows=raw.map(o=>normRow(o,p));render()}catch(e){toast('File tidak bisa dibaca. Pastikan formatnya .xlsx, .xls, atau .csv.')}})}
function sampleUp(){const p=PLT.find(q=>q.kode===selBatch),h=p.harga,R=a=>Object.fromEntries(HDR.map((k,i)=>[k,a[i]]));
 upRows=[R(['Taufik Hidayat','PT Jasa Marga','0813-2211-4455','taufik@contoh.id','Agung Wicaksono',h,'Ya','','23/11/2026',h/2,'','','BCA']),
  R(['Ratna Sari','PT Hutama Karya','0812-7788-1200','ratna@contoh.id','Putri Ayu',h,'Tidak',h*0.3,'24/11/2026',h*0.3,'26/11/2026',h*0.7,'Mandiri']),
  R(['Bagus Wicaksono','Perorangan','0857-1234-9876','bagus@contoh.id','Bambang Sutrisno',h*0.9,'Tidak','','25/11/2026',h*0.9,'','','BRI']),
  R(['Wulan Septiani','PT Len Industri','0821-5566-7788','wulan@contoh.id','Rudi (marketing baru)',h,'Ya','','','','','','']),
  R(['','PT Contoh Abadi','','','Putri Ayu',h,'','','25/11/2026',h/2,'','','BCA']),
  R(['Doni Saputra','CV Sinar Teknik','0812-0000-1111','doni@contoh.id','Lestari Dewi',h,'Tidak','','26/11/2026',h,'26/11/2026',h/2,'BCA'])].map(o=>normRow(o,p));render()}
function copyHdr(){const fb=()=>toast('Salin manual: '+HDR.join(', '));try{navigator.clipboard.writeText(HDR.join('\t')).then(()=>toast('Judul kolom disalin. Tempel di baris pertama Excel.'),fb)}catch(e){fb()}}
function doImport(){const ok=upRows.filter(r=>!r.err);let kw=0,ni=0;
 ok.forEach(r=>{const by=[],mkB=(j,t,n)=>{by.push({jenis:j,tgl:t,n,kas:r.kas,verif:true,bukti:null});kw++};
  if(r.dp)mkB(r.dp>=r.net?'Lunas penuh':'DP',r.tdp,r.dp);if(r.pel)mkB(!r.dp&&r.pel>=r.net?'Lunas penuh':'Pelunasan',r.tpel,r.pel);
  const n0=nextNo();PES.push({id:selBatch+'-'+n0,no:n0,plt:selBatch,nama:r.nama,inst:r.inst,hp:r.hp||'–',email:r.email||'–',harga:r.harga,pph23:r.pph23,dpInv:r.dpInv,src:r.src,daftar:r.tdp||today,bayar:by});const nw=PES[PES.length-1];nw.bayar.forEach(b=>b.kw=mkKw(nw));ni+=r.dpInv?2:1});
 syncPes();upRows=null;upOpen=false;toast(ok.length+' peserta diimpor. '+ni+' invoice dan '+kw+' kuitansi dibuat otomatis.');render()}



/* =====================================================================
   BAGIAN APLIKASI ASLI
   Semua data disimpan di server (api.php). Perubahan di layar dikirim
   otomatis setelah setiap aksi, dan server memeriksa hak akses serta
   tanggal tutup buku sebelum menyimpan.
   ===================================================================== */

/* ---------- Status global ---------- */
let SET={lock:{tgl:'',riwayat:[]},perusahaan:{},mulai:'',saldoAwal:{}},VER=0,CSRF='',SNAP=new Map(),AUD_Q=[],SYNCING=null,ME={},RC=0,_AT=null,_JC=null;
const COLS=['kas','coa','trx','trf','plt','pes','inv','kw','pd','src','kom','items','mov','aset','utang','rab','rabk'];
const NEWEST_FIRST=['inv','kw','pd'];
const AUTO_ID=['trx','trf','mov','aset'];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function getCol(c){switch(c){case'kas':return KAS;case'coa':return COA;case'trx':return TRX;case'trf':return TRF;case'plt':return PLT;case'pes':return PES;case'inv':return INV;case'kw':return KW;case'pd':return PD;case'src':return SRC;case'kom':return KOM;case'items':return ITEMS;case'mov':return MOV;case'aset':return ASET;case'utang':return UTANG;case'rab':return RABT;case'rabk':return RABK}}
function setCol(c,v){switch(c){case'kas':KAS=v;break;case'coa':COA=v;break;case'trx':TRX=v;break;case'trf':TRF=v;break;case'plt':PLT=v;break;case'pes':PES=v;break;case'inv':INV=v;break;case'kw':KW=v;break;case'pd':PD=v;break;case'src':SRC=v;break;case'kom':KOM=v;break;case'items':ITEMS=v;break;case'mov':MOV=v;break;case'aset':ASET=v;break;case'utang':UTANG=v;break;case'rab':RABT=v;break;case'rabk':RABK=v;break}}
function keyOf(c,d){return String(c==='coa'?d[0]:c==='plt'?d.kode:['inv','kw','pd'].includes(c)?d.no:d.id)}

/* ---------- Komunikasi dengan server ---------- */
async function api(a,body){
 const isForm=body instanceof FormData;
 let r;
 try{r=await fetch('api.php?a='+a,{method:body===undefined?'GET':'POST',credentials:'same-origin',
  headers:isForm?{'X-CSRF':CSRF}:{'Content-Type':'application/json','X-CSRF':CSRF},body:body===undefined?undefined:(isForm?body:JSON.stringify(body))})}
 catch(e){throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.')}
 let j=null;try{j=await r.json()}catch(e){}
 if(r.status===401&&a!=='login'){CUR=null;render(true);throw new Error((j&&j.error)||'Sesi berakhir. Silakan masuk lagi.')}
 if(r.status===409){await reload();throw new Error((j&&j.error)||'Data berubah. Silakan ulangi.')}
 if(!r.ok)throw new Error((j&&j.error)||('Gagal menghubungi server ('+r.status+').'));
 return j}
function busy(on){let b=document.querySelector('.busy');if(on&&!b){b=document.createElement('div');b.className='busy';document.body.appendChild(b)}if(!on&&b)b.remove()}

function applyState(st){
 VER=st.version;CSRF=st.csrf;today=st.today;
 COLS.forEach(c=>{let arr=(st.cols&&st.cols[c])||[];if(NEWEST_FIRST.includes(c))arr=arr.slice().reverse();setCol(c,arr)});
 USERS=st.users||[];AUDIT=st.audit||[];SET=st.settings||SET;LOCK=SET.lock||{tgl:'',riwayat:[]};ME=st.me||{};CUR=ME.id||null;
 const u=USERS.find(x=>x.id===CUR);ROLE=u?u.peran:'';
 derive();snapshot();RC++;fixSel()}
function derive(){PLT.forEach(p=>{if(p.mulai){const s=autoSt(p.mulai,p.selesai);if(p.status!==s)p.status=s}});syncPes()}
function snapshot(){SNAP=new Map();COLS.forEach(c=>getCol(c).forEach(d=>SNAP.set(c+'\u0001'+keyOf(c,d),JSON.stringify(d))))}
function diffOps(){const ops=[],seen=new Set();
 COLS.forEach(c=>{const arr=getCol(c);if(AUTO_ID.includes(c))arr.forEach(d=>{if(!d.id)d.id=uid()});
  arr.forEach(d=>{const id=keyOf(c,d),key=c+'\u0001'+id;if(seen.has(key))return;seen.add(key);const j=JSON.stringify(d),o=SNAP.get(key);if(o!==j)ops.push({c,id,d:JSON.parse(j),n:o===undefined?1:0})})});
 SNAP.forEach((v,key)=>{if(!seen.has(key)){const i=key.indexOf('\u0001');ops.push({c:key.slice(0,i),id:key.slice(i+1),d:null})}});
 return ops}
function scheduleSync(){clearTimeout(scheduleSync.t);scheduleSync.t=setTimeout(syncNow,20)}
async function syncNow(){
 if(!CUR)return;if(SYNCING){SYNCING.then(scheduleSync);return}
 derive();const ops=diffOps();if(!ops.length&&!AUD_Q.length)return;
 const aud=AUD_Q.splice(0);
 SYNCING=(async()=>{busy(true);try{applyState(await api('commit',{ops,base:VER,audit:aud}));render(true)}
  catch(e){toast(e.message);await reload()}finally{busy(false);SYNCING=null}})();
 return SYNCING}
async function reload(){try{applyState(await api('bootstrap'))}catch(e){}render(true)}
async function boot(){
 try{applyState(await api('bootstrap'));initDefaults()}catch(e){CUR=null}
 $('boot').hidden=true;render(true);
 if(CUR&&!ME.must_change){const R=reminders();if(R.some(x=>x.lv==='high')){bellOpen=true;renderBell()}}}

/* ---------- Bantuan ---------- */
const thisYM=()=>today.slice(0,7);
const monthEnd=s=>{const d=new Date(s.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(0);return d.toISOString().slice(0,10)};
const seqNo=(pre,nums)=>pre+pad3(nums.filter(n=>n&&String(n).startsWith(pre)).map(n=>parseInt(String(n).slice(pre.length))||0).reduce((a,b)=>Math.max(a,b),0)+1);
const pdNo=()=>seqNo('PD-'+today.slice(2,4)+today.slice(5,7)+'-',PD.map(p=>p.no));
const co=k=>esc((SET.perusahaan||{})[k]||'');
const dataMulai=()=>SET.mulai||'2000-01-01';
const monthsWithData=()=>{const s=new Set([thisYM()]);allTrx().forEach(t=>s.add(t.tgl.slice(0,7)));PLT.forEach(p=>pltMonths(p).forEach(m=>{if(m<=thisYM())s.add(m)}));return [...s].sort().reverse()};
const monthOpts=sel=>monthsWithData().map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),sel)).join('');
function fixSel(){
 const act=PLT.filter(p=>!isArsip(p)),first=(act[0]||PLT[0]||{}).kode||'';
 if(!PLT.some(p=>p.kode===selBatch))selBatch=first;
 if(!PLT.some(p=>p.kode===selPlt))selPlt=(PLT[PLT.length-1]||{}).kode||'';
 if(!PLT.some(p=>p.kode===usePlt))usePlt=first;
 if(!PLT.some(p=>p.kode===RF.plt))RF.plt=(PLT[PLT.length-1]||{}).kode||'';
 const k=KAS.filter(x=>!x.arsip);if(!KAS.some(x=>x.id===M.kas))M.kas=(k[0]||{}).id||'';
 if(ID&&ID.plt&&!PLT.some(p=>p.kode===ID.plt))ID.plt=''}
function initDefaults(){const ym=thisYM();F.bln=ym;coaBln=ym;spBln=ym;lapBln=ym;RF.th=today.slice(0,4);RF.bln=ym;nrCustom=today;M.dari=ym+'-01';M.sd=today;
 ID={klien:'',alamat:'',plt:'',desk:'',qty:1,harga:0,ppn:false,pph23:false,jt:addDays(today,14),src:''};BF={mode:'rentang',hari:new Set(),ym};fixSel()}
function emptyCard(t,d,href,btn){return `<div class="card empty"><h2 style="justify-content:center">${t}</h2><p>${d}</p>${href?`<a class="btn pri" style="text-decoration:none" href="#${href}" onclick="${href==='pelatihan'?'pltOpen=true;pltEditK=null':''}">${btn}</a>`:''}</div>`}
function audit(t){AUDIT.unshift([nowStr(),(meUser()||{}).nama||'',t]);AUD_Q.push(t);RC++}

/* ---------- Tampilan utama ---------- */
function guardView(v){
 const kasAktif=KAS.filter(k=>!k.arsip).length;
 if(['arus-kas','mutasi','transfer'].includes(v)&&!kasAktif)return emptyCard('Belum ada kas','Tambahkan kas dulu di Kelola Kas, misalnya Kas Besar dan rekening bank perusahaan.','kelola-kas','Buka Kelola Kas');
 if(v==='transfer'&&kasAktif<2)return emptyCard('Perpindahan dana butuh minimal dua kas','Tambahkan kas kedua di Kelola Kas.','kelola-kas','Buka Kelola Kas');
 if(v==='peserta'&&!PLT.length)return emptyCard('Belum ada batch pelatihan','Buat batch dulu, lalu daftarkan pesertanya.','pelatihan','Buat batch');
 if(v==='pelatihan'&&!PLT.length){pltOpen=true;return `<div class="card"><h2>Batch pelatihan</h2><p class="mut" style="margin:0">Belum ada batch. Isi formulir di bawah untuk membuat batch pertama.</p></div>`+pltForm()}
 if(v==='margin'&&!PLT.some(p=>batchRevenue(p)>0))return emptyCard('Belum ada data margin','Margin muncul setelah ada batch yang punya peserta atau nilai kontrak.','pelatihan','Lihat batch');
 return VIEWS[v]()}
function render(fromServer){
 RC++;
 if(!CUR||ME.must_change){$('app').hidden=true;$('login').hidden=false;$('login').innerHTML=loginShell(CUR?pwChangeView():loginView());return}
 $('app').hidden=false;$('login').hidden=true;toggleMenu(false);fixSel();
 const v=cur();renderNav();const me=meUser()||{nama:'',peran:''};$('me').innerHTML=`<b>${esc(me.nama)}</b><small>${me.peran}</small>`;
 $('title').textContent=TITLES[v][0];$('subtitle').textContent=TITLES[v][1];
 let html;try{html=guardView(v)}catch(e){console.error(e);html=`<div class="card"><h2>Halaman ini gagal ditampilkan</h2><p class="mut">${esc(e.message)}</p><p class="mut">Coba muat ulang halaman. Kalau masih terjadi, catat pesan di atas dan hubungi pengelola sistem.</p></div>`}
 $('view').innerHTML=html;
 try{renderBell();if(v==='invoice')invPreview();if(v==='peserta'){if(lcOpen==='pindah')pmHint(selPes);if(lcOpen==='batal')btHint()}if(v==='pelatihan'&&rsK)rsHint(rsK);if(v==='pengguna')sigInit();if(v==='pelatihan'&&pltOpen)renderCal();if(v==='rab')rabCalc();if(v==='kuitansi')kwPreview();if(v==='transfer')trfHint();if(v==='pengguna')gmTrimPengguna()}catch(e){console.error(e)}
 addPrintButtons();
 if(!fromServer)scheduleSync()}

/* ---------- Login & ganti password ---------- */
function loginView(){return `<div class="login-card">
 <img src="${LOGO_D}" alt="Artha Safety Indonesia" style="width:250px;max-width:100%;display:block;margin:0 auto 8px">
 <div style="text-align:center;color:var(--muted);margin-bottom:20px">Sistem keuangan perusahaan</div>
 <form onsubmit="event.preventDefault();doLogin()" style="display:flex;flex-direction:column;gap:12px" novalidate>
  <div class="field"><label for="lg-email">Email</label><input id="lg-email" type="email" autocomplete="username" placeholder="nama@perusahaan.id"></div>
  <div class="field"><label for="lg-pw">Password</label><div class="row" style="flex-wrap:nowrap"><input id="lg-pw" type="password" autocomplete="current-password" style="flex:1"><button type="button" class="btn sm" onclick="const i=$('lg-pw');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'Lihat':'Sembunyikan'">Lihat</button></div></div>
  <label class="row" for="lg-rem" style="font-size:13px"><input type="checkbox" id="lg-rem"> Ingat saya di perangkat ini (30 hari)</label>
  <button class="btn pri" type="submit" id="lg-go" style="padding:10px;font-size:14px">Masuk</button>
  <div class="err" id="lg-err" role="alert"></div>
  <button type="button" class="linkbtn" onclick="toast('Hubungi Direktur untuk reset password. Kamu akan diberi password sementara yang wajib diganti saat login.')">Lupa password?</button>
 </form></div>`}
async function doLogin(){const em=$('lg-email').value.trim().toLowerCase(),pw=$('lg-pw').value,e=$('lg-err');
 if(!em||!pw){e.textContent='Isi email dan password.';return}
 $('lg-go').disabled=true;e.textContent='';
 try{applyState(await api('login',{email:em,password:pw,remember:$('lg-rem').checked}));initDefaults();
  if(location.hash&&location.hash!=='#dashboard')location.hash='dashboard';
  const R=ME.must_change?[]:reminders();bellOpen=R.some(x=>x.lv==='high');render(true);
  if(!ME.must_change)toast('Selamat datang, '+(meUser().nama||'').split(' ')[0]+'.'+(R.length?' Ada '+R.length+' pengingat untukmu.':''))}
 catch(err){e.textContent=err.message;$('lg-go').disabled=false}}
async function logout(){try{await api('logout',{})}catch(e){}CUR=null;ME={};bellOpen=false;COLS.forEach(c=>setCol(c,[]));USERS=[];if(location.hash)history.replaceState(null,'',location.pathname);render(true)}
function pwChangeView(){return `<div class="login-card">
 <img src="${LOGO_D}" alt="Artha Safety Indonesia" style="width:220px;max-width:100%;display:block;margin:0 auto 12px">
 <h2 style="margin:0 0 6px;font-size:17px">Buat password baru</h2>
 <p class="mut" style="margin:0 0 14px;font-size:13px">Kamu masuk dengan password sementara. Buat password baru dulu sebelum memakai sistem.</p>
 <form onsubmit="event.preventDefault();firstPw()" style="display:flex;flex-direction:column;gap:12px">
  <div class="field"><label for="fp-old">Password sementara</label><input id="fp-old" type="password" autocomplete="current-password"></div>
  <div class="field"><label for="fp-new">Password baru</label><input id="fp-new" type="password" autocomplete="new-password"></div>
  <div class="field"><label for="fp-new2">Ulangi password baru</label><input id="fp-new2" type="password" autocomplete="new-password"></div>
  <span class="mut" style="font-size:12px">Minimal 8 karakter, campuran huruf dan angka.</span>
  <button class="btn pri" type="submit" style="padding:10px">Simpan & masuk</button><div class="err" id="fp-err"></div>
  <button type="button" class="linkbtn" onclick="logout()">Keluar</button></form></div>`}
async function firstPw(){const o=$('fp-old').value,n=$('fp-new').value,e=$('fp-err');
 if(n.length<8||!/[a-zA-Z]/.test(n)||!/\d/.test(n)){e.textContent='Password baru minimal 8 karakter dengan huruf dan angka.';return}
 if(n!==$('fp-new2').value){e.textContent='Ulangan password tidak sama.';return}
 try{applyState(await api('password',{old:o,new:n}));render(true);toast('Password tersimpan. Selamat bekerja.')}catch(err){e.textContent=err.message}}

/* ---------- Pengguna (lewat server) ---------- */
function showModal(html){const m=document.createElement('div');m.className='modal-bg';m.innerHTML=`<div class="modal" role="dialog" aria-modal="true">${html}</div>`;m.addEventListener('click',ev=>{if(ev.target===m)m.remove()});document.body.appendChild(m);return m}
function showTemp(nama,email,pw){showModal(`<h3>Password sementara untuk ${esc(nama)}</h3>
 <p class="mut" style="font-size:13px;margin:0">Berikan langsung ke ${esc(nama)} bersama email login <b>${esc(email)}</b>. Password ini hanya ditampilkan sekali dan wajib diganti saat login pertama.</p>
 <div class="pw-box" id="tmp-pw">${esc(pw)}</div>
 <div class="row" style="justify-content:flex-end"><button class="btn" onclick="copyText('${esc(pw)}')">Salin</button><button class="btn pri" onclick="this.closest('.modal-bg').remove()">Selesai</button></div>`)}
function copyText(t){try{navigator.clipboard.writeText(t).then(()=>toast('Disalin.'),()=>toast('Pilih teksnya lalu salin manual.'))}catch(e){toast('Pilih teksnya lalu salin manual.')}}
async function addUser(){const nm=$('un-nama').value.trim(),em=$('un-email').value.trim().toLowerCase(),pr=$('un-peran').value,e=$('un-err');
 if(!nm){e.textContent='Isi nama.';return}if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){e.textContent='Email tidak valid.';return}
 try{const r=await api('user_save',{nama:nm,email:em,peran:pr});applyState(r.state);uAdd=false;render(true);showTemp(nm,em,r.temp)}catch(err){e.textContent=err.message}}
async function saveUser(id){const nm=$('ue-nama').value.trim();if(!nm){toast('Nama tidak boleh kosong.');return}
 try{const r=await api('user_save',{id,nama:nm,email:$('ue-email').value.trim(),peran:$('ue-peran').value});applyState(r.state);uEdit=null;render(true);toast('Data '+nm+' disimpan.')}catch(err){toast(err.message)}}
async function resetPw(id){const u=USERS.find(x=>x.id===id);try{const r=await api('user_reset',{id});applyState(r.state);render(true);showTemp(u.nama,u.email,r.temp)}catch(err){toast(err.message)}}
async function togUser(id){try{const r=await api('user_toggle',{id});applyState(r.state);render(true);const u=USERS.find(x=>x.id===id);toast('Akun '+u.nama+(u.aktif?' aktif lagi.':' dinonaktifkan dan tidak bisa login.'))}catch(err){toast(err.message)}}
async function gantiPw(){const o=$('pw-old').value,n=$('pw-new').value,e=$('pw-err');
 if(!o){e.textContent='Isi password lama.';return}if(n.length<8||!/[a-zA-Z]/.test(n)||!/\d/.test(n)){e.textContent='Password baru minimal 8 karakter dengan huruf dan angka.';return}
 if(n!==$('pw-new2').value){e.textContent='Ulangan password baru tidak sama.';return}
 try{applyState(await api('password',{old:o,new:n}));render(true);toast('Password diganti.')}catch(err){e.textContent=err.message}}
async function sigSave(){if(!sigDirty){toast('Gambar tanda tangan dulu di kotak putih.');return}try{applyState(await api('ttd',{data:$('sig-c').toDataURL('image/png')}));render(true);toast('Tanda tangan disimpan. Dipakai otomatis di invoice dan kuitansi yang kamu buat.')}catch(e){toast(e.message)}}
function sigUpload(f){if(!f)return;if(!/^image\/(png|jpeg)$/.test(f.type)){toast('File harus PNG atau JPG.');return}if(f.size>1048576){toast('Ukuran gambar maksimal 1 MB.');return}
 const rd=new FileReader();rd.onload=async()=>{try{applyState(await api('ttd',{data:rd.result}));render(true);toast('Tanda tangan diunggah.')}catch(e){toast(e.message)}};rd.readAsDataURL(f)}
async function sigDel(){try{applyState(await api('ttd',{data:null}));render(true);toast('Tanda tangan dihapus.')}catch(e){toast(e.message)}}

/* ---------- Tutup buku (lewat server) ---------- */
async function doLock(d,t){if(!d)return;try{applyState(await api('setting',{k:'lock',v:{tgl:d,judul:t}}));render(true);toast('Periode s.d. '+tgF(d)+' dikunci.')}catch(e){toast(e.message)}}
async function doUnlock(){const al=$('lk-al').value.trim();if(!al){$('lk-err').textContent='Tulis alasan membuka kunci.';return}
 const nw=prevMonthEnd(LOCK.tgl);try{applyState(await api('setting',{k:'lock',v:{tgl:nw<dataMulai()?'':nw,alasan:al,judul:'Buka kunci'}}));render(true);toast('Kunci dibuka.')}catch(e){toast(e.message)}}

/* ---------- Bukti transfer (PDF disimpan di server) ---------- */
async function uploadPdf(f){const fd=new FormData();fd.append('file',f);return api('upload',fd)}
function buktiInfo(el){if(!el.dataset.id){toast('Bukti ini belum diunggah ke server.');return}window.open('api.php?a=file&id='+encodeURIComponent(el.dataset.id),'_blank','noopener')}
async function savePay(id){const x=PES.find(q=>q.id===id),f=$('y-file').files[0],n=readFileNum('y-n'),kas=$('y-kas').value,e=$('y-err'),tgl=$('y-tgl').value,jenis=$('y-jenis').value,sisa=netTot(x)-paid(x);
 if(lockErr(tgl)){e.textContent=lockErr(tgl);return}
 if(!n){e.textContent='Isi nominal.';return}if(n>sisa){e.textContent='Melebihi sisa tagihan ('+rp(sisa)+').';return}
 const pe=pdfErr(f);if(pe){e.textContent=pe;return}
 e.textContent='Mengunggah bukti…';let up;try{up=await uploadPdf(f)}catch(err){e.textContent=err.message;return}
 x.bayar.push({kw:mkKw(x),by:meUser().id,jenis,tgl,n,kas,verif:true,bukti:{id:up.id,nama:up.nama,size:up.size}});
 audit('Mencatat pembayaran '+jenis+' '+x.nama+' '+rp(n));toast('Pembayaran '+rp(n)+' tercatat. Kuitansi terbit, saldo '+kasN(kas)+' bertambah.');docTab='k0';render()}
async function attachB(id,j,f){const pe=pdfErr(f);if(pe){toast(pe);return}let up;try{up=await uploadPdf(f)}catch(e){toast(e.message);return}
 const x=PES.find(q=>q.id===id);x.bayar[j].bukti={id:up.id,nama:up.nama,size:up.size};audit('Melampirkan bukti pembayaran '+x.nama);toast('Bukti '+up.nama+' terlampir.');render()}

/* ---------- PEMBUKUAN: jurnal otomatis dari semua kejadian ---------- */
const REV=p=>p.tipe==='IHT'?'4-1102':'4-1101';
const kasCoa=id=>(KAS.find(k=>k.id===id)||{}).coa;
const normSign=a=>(a==='1-2201'||/^[234]/.test(a)||a[0]==='7')?-1:1;
/* Pendapatan batch: publik = harga semua peserta aktif + invoice korporat ke batch itu; IHT = nilai kontrak (harga per peserta × jumlah peserta). */
function batchRevenue(p){if(p.tipe==='IHT')return (+p.harga||0)*(+p.peserta||0);
 return PES.filter(x=>x.plt===p.kode&&!x.batal&&paid(x)>0).reduce((s,x)=>s+(+x.harga||0),0)+INV.filter(i=>i.plt===p.kode&&!i.awal).reduce((s,i)=>s+i.qty*i.harga,0)}
function batchCost(p){const by={},lines=[];const add=(a,v,l)=>{if(!v)return;by[a]=(by[a]||0)+v;lines.push({a,v,l})};
 TRX.filter(t=>t.plt===p.kode&&t.coa&&t.coa[0]==='5').forEach(t=>add(t.coa,(+t.keluar||0)-(+t.masuk||0),t.ket));
 MOV.filter(m=>m.jenis==='pakai'&&m.plt===p.kode).forEach(m=>{const it=ITEMS.find(i=>i.id===m.item)||{kat:'perlengkapan',satuan:''};add((BKAT[it.kat]||BKAT.perlengkapan)[0],-m.qty*m.harga,itemN(m.item)+' ('+(-m.qty)+' '+(it.satuan||'')+' × '+nn(m.harga)+', dari persediaan)')});
 KOM.filter(k=>k.plt===p.kode).forEach(k=>add('5-1109',+k.n,'Komisi '+srcN(k.src)+' ('+k.label+(k.status==='Dibayar'?', sudah dibayar':', belum dibayar')+')'));
 UTANG.filter(u=>u.plt===p.kode&&u.coa&&u.coa[0]==='5'&&!u.awal).forEach(u=>add(u.coa,+u.n,u.vendor+': '+u.ket+(u.lunas?'':' (belum dibayar)')));
 return {by,lines,total:Object.values(by).reduce((a,b)=>a+b,0)}}
function spread(days,total,cb){const n=days.length;if(!n||!total)return;const base=Math.trunc(total/n);let left=total;days.forEach((d,i)=>{const v=i===n-1?left:base;left-=v;if(v)cb(d,v)})}
function journal(){
 if(_JC&&_JC.rc===RC)return _JC.j;
 const J=[],L=(t,a,v,r)=>{v=Math.round(v||0);if(v&&a&&t)J.push({t,a,v,r})};
 const T0=dataMulai(),T0o=addDays(T0,-1);
 let open=0;const O=(a,v,r)=>{v=Math.round(v||0);if(!v)return;L(T0o,a,v,r||'Saldo awal');open+=v};
 KAS.forEach(k=>O(k.coa,+k.awal||0,'Saldo awal '+k.nama));
 Object.entries(SET.saldoAwal||{}).forEach(([a,v])=>O(a,normSign(a)*(+v||0)));
 ASET.forEach(a=>{if(a.tgl&&a.tgl<=T0o){O('1-2101',+a.harga||0,'Saldo awal aset '+a.nama);O('1-2201',-(+a.akum||0),'Akumulasi penyusutan awal '+a.nama)}});
 MOV.filter(m=>m.jenis==='awal').forEach(m=>O('1-1601',m.qty*m.harga,'Stok awal '+itemN(m.item)));
 if(open)L(T0o,'3-1201',-open,'Penyeimbang saldo awal');
 TRX.forEach(t=>{const kc=kasCoa(t.kas),amt=(+t.masuk||0)-(+t.keluar||0);if(!kc||!amt)return;L(t.tgl,kc,amt,t.ket);
  L(t.tgl,(t.coa&&t.coa[0]==='5'&&t.plt)?'1-1402':(t.coa||'8-1101'),-amt,t.ket)});
 TRF.forEach(t=>{L(t.tgl,kasCoa(t.ke),+t.n,'Transfer');L(t.tgl,kasCoa(t.dari),-t.n,'Transfer')});
 PES.forEach(x=>{if(!x.batal&&!paid(x))return;const G=+x.harga||0;L(x.daftar,'1-1301',G,'Tagihan '+x.nama);L(x.daftar,'2-1201',-G,'Tagihan '+x.nama);
  let pd=0,last=null;x.bayar.filter(b=>b.verif!==false).forEach(b=>{L(b.tgl,kasCoa(b.kas),b.n,'Bayar '+x.nama);L(b.tgl,'1-1301',-b.n,'Bayar '+x.nama);pd+=b.n;if(!last||b.tgl>last)last=b.tgl});
  let pph=0;if(x.pph23&&last&&pd>=netTot(x)){pph=pesInvs(x).reduce((s,v)=>s+v.pph,0);L(last,'1-1501',pph,'PPh 23 '+x.nama);L(last,'1-1301',-pph,'PPh 23 '+x.nama)}
  if(x.batal){const b=x.batal,rem=Math.max(0,G-pd-pph-(+x.pot||0)),R=+b.refund||0;L(b.tgl,'2-1201',G,'Batal '+x.nama);L(b.tgl,'1-1301',-rem,'Batal '+x.nama);L(b.tgl,'2-1202',-R,'Refund '+x.nama);L(b.tgl,'4-1103',-(G-rem-R),'Pembatalan '+x.nama)}});
 INV.forEach(i=>{const g=i.qty*i.harga;if(!i.awal){L(i.tgl,'1-1301',g,i.no);L(i.tgl,'2-1201',-g,i.no);
   if(!PLT.some(q=>q.kode===i.plt)){L(i.tgl,'2-1201',g,i.no);L(i.tgl,'4-1101',-g,i.no)}}
  if(i.status==='Lunas'&&i.pph23){const pph=Math.round(g*0.02),t=i.tglLunas||i.tgl;L(t,'1-1501',pph,'PPh 23 '+i.no);L(t,'1-1301',-pph,'PPh 23 '+i.no)}});
 MOV.forEach(m=>{const v=m.qty*m.harga;if(m.jenis==='pakai'){L(m.tgl,'1-1402',-v,'Pakai '+itemN(m.item));L(m.tgl,'1-1601',v,'Pakai '+itemN(m.item))}
  else if(m.jenis==='opname'){L(m.tgl,'1-1601',v,'Opname '+itemN(m.item));L(m.tgl,'6-1107',-v,'Opname '+itemN(m.item))}});
 KOM.forEach(k=>{L(k.tgl,'1-1402',+k.n,'Komisi '+k.label);L(k.tgl,'2-1103',-k.n,'Komisi '+k.label)});
 UTANG.forEach(u=>{if(u.awal)return;L(u.tgl,(u.coa&&u.coa[0]==='5'&&u.plt)?'1-1402':(u.coa||'8-1101'),+u.n,u.vendor);L(u.tgl,'2-1101',-u.n,u.vendor)});
 PLT.forEach(p=>{const days=pltDays(p);if(!days.length)return;
  spread(days,batchRevenue(p),(d,v)=>{L(d,'2-1201',v,'Pengakuan pendapatan '+p.kode);L(d,REV(p),-v,'Pendapatan '+p.kode)});
  Object.entries(batchCost(p).by).forEach(([a,c])=>spread(days,c,(d,v)=>{L(d,a,v,'Biaya '+p.kode);L(d,'1-1402',-v,'Biaya '+p.kode)}))});
 const endM=monthEnd(today);
 ASET.forEach(a=>{const s=+a.susut||0,h=+a.harga||0;if(!s||!a.tgl)return;const opening=a.tgl<=T0o;let acc=opening?(+a.akum||0):0,m=monthEnd(opening?T0:a.tgl);
  while(m<=endM&&acc<h){const v=Math.min(s,h-acc);L(m,'6-1106',v,'Penyusutan '+a.nama);L(m,'1-2201',-v,'Penyusutan '+a.nama);acc+=v;m=monthEnd(addDays(m,1))}});
 _JC={rc:RC,j:J};return J}
const isPL=a=>/^[45678]/.test(a);
function balances(D,from){const b={};journal().forEach(l=>{if(l.t<=D&&(!from||l.t>=from))b[l.a]=(b[l.a]||0)+l.v});return b}
function profit(from,to){let s=0;journal().forEach(l=>{if(isPL(l.a)&&l.t<=to&&(!from||l.t>=from))s-=l.v});return s}
function journalBalanced(){let s=0;journal().forEach(l=>s+=l.v);return Math.abs(s)<1}

/* ---------- Margin per bulan (khusus pelatihan) ---------- */
function bulanData(){const r=[],ym=thisYM();for(let i=5;i>=0;i--){const d=new Date(ym+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-i);const k=d.toISOString().slice(0,7);
 let pe=0,bi=0;PLT.forEach(p=>{const f=shareIn(p,k);if(f){pe+=batchRevenue(p)*f;bi+=batchCost(p).total*f}});r.push({k,l:BLN[+k.slice(5)-1],pend:pe,biaya:bi})}return r}

/* ---------- Laporan Laba Rugi ---------- */
function lrCalc(per){const from=per.length===4?per+'-01-01':per+'-01',to=per.length===4?per+'-12-31':monthEnd(per+'-01');
 const by={};journal().forEach(l=>{if(isPL(l.a)&&l.t>=from&&l.t<=to)by[l.a]=(by[l.a]||0)+l.v});
 const g=d=>Object.entries(by).filter(([a])=>a[0]===d).map(([a,v])=>[a,(d==='4'||d==='7')?-v:v]).filter(x=>Math.round(x[1])).sort();
 const R={rev:g('4'),hpp:g('5'),op:g('6'),lainIn:g('7'),lainOut:g('8'),from,to};const S=a=>a.reduce((s,x)=>s+x[1],0);
 R.pend=S(R.rev);R.tHpp=S(R.hpp);R.tOp=S(R.op);R.lln=S(R.lainIn)-S(R.lainOut);R.lk=R.pend-R.tHpp;R.lo=R.lk-R.tOp;R.lsp=R.lo+R.lln;R.pph=Math.max(0,Math.round(R.lsp*0.22));R.lb=R.lsp-R.pph;
 R.lintas=per.length===7?PLT.map(p=>({p,f:shareIn(p,per)})).filter(x=>x.f>0&&x.f<1):[];return R}
function lrView(){const R=lrCalc(lapBln),yr=lapBln.length===4,row=(l,v,c='ind',code='')=>`<tr class="${c}"><td>${code?`<a href="javascript:void 0" class="bb-link" onclick="bbOpen('${code}','${R.from}','${R.to}')">${l}</a>`:l}${code?` <span class="mono mut">${code}</span>`:''}</td><td class="num">${v===null?'':rp(v)}</td></tr>`;
 const ms=monthsWithData(),ys=[...new Set(ms.map(m=>m.slice(0,4)))];const rows=a=>a.map(([c,v])=>row(coaN(c),v,'ind',c)).join('');
 return `<div class="card"><h2><span>Laporan Laba Rugi <select aria-label="Periode" onchange="lapBln=this.value;render()" style="font-size:12.5px">${ys.map(y=>opt(y,'Tahun '+y+' (Jan–Des)',lapBln)).join('')+ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),lapBln)).join('')}</select></span>
  <span class="row"><button class="btn sm" onclick="xlsTables('Laba Rugi '+lapBln)">Unduh Excel</button><button class="btn sm" onclick="printEl(document.querySelector('#view .card'))">Cetak / PDF</button></span></h2>
  <p class="mut" style="font-size:12.5px;margin:-4px 0 10px">Periode ${tgF(R.from)} – ${tgF(R.to)}${yr&&R.to>today?' (tahun berjalan, sampai hari ini)':''}</p>
  <div class="tbl-wrap"><table class="tbl lr"><tbody>
   ${row('Pendapatan',null,'sub')}${rows(R.rev)||row('<span class="mut">Belum ada pendapatan</span>',0)}${row('Total pendapatan',R.pend,'sub')}
   ${row('Biaya langsung pelatihan (HPP)',null,'sub')}${rows(R.hpp)}${row('Total biaya langsung',R.tHpp,'sub')}
   ${row('Laba kotor',R.lk,'sub')}
   ${row('Beban operasional',null,'sub')}${rows(R.op)}${row('Total beban operasional',R.tOp,'sub')}
   ${row('Laba operasional',R.lo,'sub')}
   ${R.lainIn.length||R.lainOut.length?row('Pendapatan & beban lain-lain',null,'sub')+rows(R.lainIn)+R.lainOut.map(([c,v])=>row(coaN(c),-v,'ind',c)).join('')+row('Laba sebelum pajak',R.lsp,'sub'):''}
   ${row('Estimasi PPh Badan 22%',R.pph,'ind','2-1302')}
   ${row('Laba bersih',R.lb,'grand')}
  </tbody></table></div>
  ${R.lintas.length?`<p class="note" style="margin:12px 0 0">Batch yang melewati bulan dibagi per hari pelatihan: ${R.lintas.map(x=>esc(x.p.nama)+' ('+pct(x.f,1)+' masuk '+blnL(lapBln)+')').join(', ')}.</p>`:''}
  <p class="note" style="margin:12px 0 0">Pendapatan pelatihan diakui per hari pelatihan, bukan saat uang masuk. Biaya batch ikut diakui di hari yang sama. Gaji, sewa, dan beban kantor lain diakui saat dibayar. PPh Badan di sini estimasi 22% dari laba sebelum pajak dan tidak dibukukan. Angka final dihitung saat SPT Tahunan setelah koreksi fiskal.</p></div>`}

/* ---------- Laporan Neraca ---------- */
function nrcAt(D){if(D<addDays(dataMulai(),-1))return null;
 const b=balances(D),y0=D.slice(0,4)+'-01-01',codes=new Set([...COA.map(c=>c[0]),...Object.keys(b)]);
 const val=a=>Math.round(b[a]||0),list=pfx=>[...codes].filter(a=>a.startsWith(pfx)).sort().map(a=>[coaN(a),a,a[0]==='1'?val(a):-val(a)]).filter(x=>x[2]||KAS.some(k=>k.coa===x[1]&&!k.arsip));
 const A=list('1-1'),AT=list('1-2'),Lb=list('2'),lbjalan=profit(y0,D),ldPrev=profit(null,addDays(y0,-1));
 const E=[...codes].filter(a=>a[0]==='3'&&a!=='3-1301').sort().map(a=>[coaN(a),a,-val(a)+(a==='3-1201'?ldPrev:0)]).filter(x=>x[2]||x[1]==='3-1201');
 E.push(['Laba Tahun Berjalan','3-1301',lbjalan]);
 const S=a=>a.reduce((s,x)=>s+x[2],0);
 return {A,AL:S(A),AT,ATt:S(AT),TA:S(A)+S(AT),L:Lb,TL:S(Lb),E,TE:S(E)}}
function neracaView(){const d1=nrDate(nrD),D1=d1>today?today:d1,N1=nrcAt(D1),d2=nrCmp==='prev'?prevMonthEnd(D1):nrCmp==='prevyear'?(+D1.slice(0,4)-1)+'-12-31':'',N2=nrCmp?nrcAt(d2):null,two=!!nrCmp;
 if(!N1)return `<div class="card">${emptyCard('Belum ada data per tanggal ini','Sistem mulai dipakai '+tgF(dataMulai())+'.')}</div>`;
 const keys=sec=>{const m=new Map();[N1,N2].forEach(N=>N&&N[sec].forEach(x=>m.set(x[1],x[0])));return [...m.entries()].sort((a,b)=>a[0]<b[0]?-1:1)};
 const get=(N,sec,code)=>{if(!N)return null;const x=N[sec].find(r=>r[1]===code);return x?x[2]:0};
 const cell=v=>v===null?'<td class="num mut">–</td>':`<td class="num">${rp(v)}</td>`;
 const rowsOf=sec=>keys(sec).map(([code,nama])=>`<tr class="ind"><td>${/^\d-\d{4}$/.test(code)?`<a href="javascript:void 0" class="bb-link" onclick="bbOpen('${code}','','${D1}')">${esc(nama)}</a>`:esc(nama)} <span class="mono mut">${code}</span></td>${cell(get(N1,sec,code))}${two?cell(get(N2,sec,code)):''}</tr>`).join('');
 const tot=(l,f,cls='sub')=>`<tr class="${cls}"><td>${l}</td>${cell(f(N1))}${two?cell(N2?f(N2):null):''}</tr>`;
 const head=l=>`<tr class="sub"><td>${l}</td><td></td>${two?'<td></td>':''}</tr>`;
 const th=`<thead><tr><th>Akun</th><th class="num">${nrLbl(nrD)}</th>${two?`<th class="num">${tgF(d2)}</th>`:''}</tr></thead>`;
 const ok=N=>!N||Math.abs(N.TA-(N.TL+N.TE))<2;
 const pm=prevMonthEnd(today);
 return `<div class="card"><div class="filters">
  <div class="field"><label for="nr-d">Posisi per</label><select id="nr-d" onchange="nrD=this.value;render()">${opt('today','Hari ini ('+tgF(today)+')',nrD)+opt(pm,'Akhir bulan: '+tgF(pm),nrD)+opt('akhirtahun','Akhir tahun buku: 31 Desember '+today.slice(0,4),nrD)+opt('lalu',' Akhir tahun lalu: 31 Desember '+(+today.slice(0,4)-1),nrD)+opt('custom','Tanggal lain…',nrD)}</select></div>
  ${nrD==='custom'?`<div class="field"><label for="nr-c">Tanggal</label><input type="date" id="nr-c" value="${nrCustom}" max="${today}" onchange="nrCustom=this.value;render()"></div>`:''}
  <div class="field"><label for="nr-cmp">Bandingkan dengan</label><select id="nr-cmp" onchange="nrCmp=this.value;render()">${opt('','Tidak dibandingkan',nrCmp)+opt('prev','Akhir bulan sebelumnya',nrCmp)+opt('prevyear','31 Desember tahun sebelumnya',nrCmp)}</select></div>
  <div class="row" style="margin-left:auto"><button class="btn sm" onclick="xlsTables('Neraca '+nrLbl(nrD))">Unduh Excel</button><button class="btn sm" onclick="printEl(document.querySelectorAll('#view .card')[1])">Cetak / PDF</button></div>
 </div>
 ${nrD==='akhirtahun'&&d1>today?`<div class="note" style="margin-top:12px;border-color:var(--warn)">Tahun buku ${d1.slice(0,4)} belum berakhir. Angka di bawah adalah posisi sementara per ${tgF(today)}.</div>`:''}
 ${two&&!N2?`<div class="note" style="margin-top:12px">Per ${tgF(d2)} sistem belum dipakai (mulai ${tgF(dataMulai())}), jadi kolom pembanding kosong.</div>`:''}</div>
 <div class="card"><h2>Neraca <small>${two?'komparatif':'per '+nrLbl(nrD)}</small> <span class="pill ${ok(N1)&&ok(N2)?'p-in':'p-out'}">${ok(N1)&&ok(N2)?'Seimbang':'Tidak seimbang'}</span></h2>
  <div class="grid ${two?'':'g2'}"><div class="tbl-wrap"><table class="tbl lr">${th}<tbody>
   ${head('Aset lancar')}${rowsOf('A')}${tot('Total aset lancar',N=>N.AL)}
   ${head('Aset tetap')}${rowsOf('AT')}${tot('Total aset tetap',N=>N.ATt)}
   ${tot('Total aset',N=>N.TA,'grand')}</tbody></table></div>
  <div class="tbl-wrap"><table class="tbl lr">${th}<tbody>
   ${head('Liabilitas')}${rowsOf('L')}${tot('Total liabilitas',N=>N.TL)}
   ${head('Ekuitas')}${rowsOf('E')}${tot('Total ekuitas',N=>N.TE)}
   ${tot('Total liabilitas & ekuitas',N=>N.TL+N.TE,'grand')}</tbody></table></div></div>
  <p class="note" style="margin:12px 0 0">Semua angka dihitung dari jurnal otomatis setiap transaksi. Untuk <b>SPT Tahunan Badan</b>, pilih posisi <b>31 Desember</b> dan bandingkan dengan <b>31 Desember tahun sebelumnya</b>, lalu unduh bersama Laba Rugi tahunan.</p></div>`}
function nrDate(k){return k==='today'?today:k==='akhirtahun'?today.slice(0,4)+'-12-31':k==='lalu'?(+today.slice(0,4)-1)+'-12-31':k==='custom'?nrCustom:k}

/* ---------- Ekspor Excel & cetak ---------- */
function cleanNum(t){const s=t.replace(/\s+/g,' ').trim();if(/^[−-]?(Rp )?[\d.]+(,\d+)?$/.test(s)){const neg=/^[−-]/.test(s);const n=Number(s.replace(/[−\-]|Rp |\./g,'').replace(',','.'));return neg?-n:n}if(/^\((Rp )?[\d.]+\)$/.test(s))return -Number(s.replace(/[()]|Rp |\./g,''));return null}
function xlsTables(name){if(!window.XLSX){toast('Pembuat file Excel belum termuat. Coba lagi sebentar.');return}
 const wb=XLSX.utils.book_new();[...document.querySelectorAll('#view table.tbl')].forEach((t,i)=>{const c=t.cloneNode(true);c.querySelectorAll('input,select,button').forEach(el=>el.replaceWith(document.createTextNode(el.value||el.textContent||'')));
  c.querySelectorAll('td,th').forEach(td=>{const n=cleanNum(td.textContent);if(n!==null&&td.tagName==='TD'){td.textContent=String(n);td.setAttribute('data-t','n');td.setAttribute('data-v',String(n))}});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.table_to_sheet(c,{raw:false}),('Tabel '+(i+1)).slice(0,31))});
 if(!wb.SheetNames.length){toast('Tidak ada tabel untuk diunduh.');return}
 XLSX.writeFile(wb,name.replace(/[\\/:*?"<>|]+/g,'-')+'.xlsx');audit('Mengunduh '+name+' (Excel)')}
function printEl(el){if(!el)return;document.body.classList.add('print-one');el.classList.add('print-target');const done=()=>{document.body.classList.remove('print-one');el.classList.remove('print-target');window.removeEventListener('afterprint',done)};window.addEventListener('afterprint',done);window.print();setTimeout(done,1500)}
function addPrintButtons(){document.querySelectorAll('#view .doc').forEach(d=>{if(d.previousElementSibling&&d.previousElementSibling.classList.contains('doc-print'))return;const b=document.createElement('button');b.className='btn sm doc-print';b.style.marginBottom='8px';b.textContent='Cetak / simpan PDF';b.onclick=()=>printEl(d);d.parentNode.insertBefore(b,d)})}
function dl(f){if(f==='PDF'){printEl(document.querySelectorAll('#view .tbl-wrap')[0]);return}
 if(!window.XLSX){toast('Pembuat file belum termuat.');return}const t=document.querySelector('#view table.tbl');if(!t)return;const c=t.cloneNode(true);c.querySelectorAll('td').forEach(td=>{const n=cleanNum(td.textContent);if(n!==null)td.textContent=String(n)});
 const wb=XLSX.utils.table_to_book(c,{raw:false}),nm='Mutasi '+kasN(M.kas)+' '+M.dari+' sd '+M.sd;XLSX.writeFile(wb,nm+(f==='CSV'?'.csv':'.xlsx'),{bookType:f==='CSV'?'csv':'xlsx'});audit('Mengunduh '+nm)}

/* ---------- Utang vendor ---------- */
let utForm=false,utF='belum';
VIEWS.utang=()=>{const r=ROLES[ROLE],L=UTANG.filter(u=>utF==='semua'||(utF==='lunas'?u.lunas:!u.lunas)).sort((a,b)=>(a.jt||'')<(b.jt||'')?-1:1),open=UTANG.filter(u=>!u.lunas),tot=open.reduce((s,u)=>s+(+u.n||0),0),late=open.filter(u=>daysLate(u.jt)>0);
 return `<div class="grid g3"><div class="card kpi"><span class="l">Utang belum dibayar</span><span class="v out">${rp(tot)}</span><span class="d">${open.length} tagihan vendor</span></div>
  <div class="card kpi"><span class="l">Lewat jatuh tempo</span><span class="v">${rp(late.reduce((s,u)=>s+(+u.n||0),0))}</span><span class="d">${late.length} tagihan</span></div>
  <div class="card kpi"><span class="l">Jatuh tempo 7 hari ke depan</span><span class="v">${rp(open.filter(u=>daysLate(u.jt)<=0&&daysLate(u.jt)>=-7).reduce((s,u)=>s+(+u.n||0),0))}</span><span class="d">siapkan dananya</span></div></div>
 <div class="card"><div class="row" style="justify-content:space-between"><div class="tabs" style="border:0">${[['belum','Belum dibayar'],['lunas','Sudah dibayar'],['semua','Semua']].map(([k,l])=>`<button class="${utF===k?'on':''}" onclick="utF='${k}';render()">${l}</button>`).join('')}</div>
  ${r.cair?`<button class="btn pri" onclick="utForm=!utForm;render()">${utForm?'Tutup form':'+ Catat utang vendor'}</button>`:''}</div>
 ${utForm&&r.cair?`<div class="upbox" style="margin-top:12px"><div class="form">
  <div class="field"><label for="ut-v">Vendor</label><input id="ut-v" placeholder="mis. Hotel Santika Premiere"></div>
  <div class="field"><label for="ut-n">Nominal (Rp)</label><input id="ut-n" inputmode="numeric" placeholder="0"></div>
  <div class="field full"><label for="ut-k">Keterangan</label><input id="ut-k" placeholder="mis. Sewa venue K3 Umum Batch 13"></div>
  <div class="field"><label for="ut-t">Tanggal tagihan</label><input type="date" id="ut-t" value="${today}"></div>
  <div class="field"><label for="ut-j">Jatuh tempo</label><input type="date" id="ut-j" value="${addDays(today,14)}"></div>
  <div class="field"><label for="ut-c">Akun biaya</label><select id="ut-c">${COA.filter(c=>/^[568]/.test(c[0])||c[0]==='1-2101'||c[0]==='1-1601').filter(coaActive).map(c=>opt(c[0],c[0]+' '+c[1])).join('')}</select></div>
  <div class="field"><label for="ut-p">Untuk batch (kalau biaya pelatihan)</label><select id="ut-p">${pltOpts('','Bukan biaya batch')}</select></div>
  <label class="full row" for="ut-a" style="font-size:13px"><input type="checkbox" id="ut-a"> Utang dari sebelum mulai pakai sistem (sudah masuk saldo awal Utang Usaha)</label>
  <div class="full row"><button class="btn pri" onclick="utSave()">Simpan utang</button><span class="err" id="ut-err"></span></div></div></div>`:''}</div>
 ${L.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Vendor</th><th>Keterangan</th><th>Akun</th><th>Tagihan</th><th>Jatuh tempo</th><th class="num">Nominal</th><th>Status</th><th></th></tr></thead><tbody>
 ${L.map(u=>{const d=daysLate(u.jt);return `<tr><td><b>${esc(u.vendor)}</b></td><td>${esc(u.ket||'')}${u.plt?`<div class="mut mono" style="font-size:12px">${u.plt}</div>`:''}</td><td><span class="mono">${u.coa||''}</span> ${coaN(u.coa||'')}</td><td class="num">${u.tgl?tg(u.tgl):'–'}</td><td class="num">${tg(u.jt)}${u.lunas?'':'<div>'+latePill(d)+'</div>'}</td><td class="num"><b>${nn(u.n)}</b></td>
  <td>${u.lunas?`<span class="pill p-in">Dibayar ${tg(u.tglBayar)}</span>`:'<span class="pill p-warn">Belum dibayar</span>'}${u.awal?' <span class="pill p-mut">saldo awal</span>':''}</td>
  <td>${!u.lunas&&r.cair?`<div class="row"><select id="ub-${u.id}" aria-label="Bayar dari kas">${kasOpts((KAS.find(k=>!k.arsip)||{}).id)}</select><button class="btn sm pri" onclick="bayarUtang('${u.id}',$('ub-${u.id}').value)">Bayar</button><button class="btn sm danger" onclick="utDel('${u.id}')">Hapus</button></div>`:''}</td></tr>`}).join('')}
 </tbody></table></div>`:`<div class="card empty">Tidak ada utang di daftar ini.</div>`}
 <p class="note">Utang dicatat sebagai biaya pada tanggal tagihan. Saat dibayar, uang keluar dari kas yang dipilih dan utangnya lunas. Pengingat jatuh tempo muncul di lonceng.</p>`};
function utSave(){const v=$('ut-v').value.trim(),n=readFileNum('ut-n'),e=$('ut-err'),t=$('ut-t').value,awal=$('ut-a').checked;
 if(!v||!n){e.textContent='Isi vendor dan nominal.';return}if(!awal&&lockErr(t)){e.textContent=lockErr(t);return}
 UTANG.push({id:'U'+uid(),vendor:v,ket:$('ut-k').value.trim(),n,tgl:awal?addDays(dataMulai(),-1):t,jt:$('ut-j').value||t,coa:$('ut-c').value,plt:$('ut-p').value,awal,lunas:false});
 utForm=false;audit('Mencatat utang '+v+' '+rp(n));toast('Utang '+v+' '+rp(n)+' dicatat.');render()}
function utDel(id){const u=UTANG.find(x=>x.id===id);if(lockErr(u.tgl)){toast(lockErr(u.tgl));return}UTANG=UTANG.filter(x=>x.id!==id);audit('Menghapus utang '+u.vendor);toast('Utang dihapus.');render()}
function bayarUtang(id,kas){const u=UTANG.find(x=>x.id===id);kas=kas||(KAS.find(k=>!k.arsip)||{}).id;if(!kas){toast('Belum ada kas.');return}
 if(saldo(kas)<u.n){toast('Saldo '+kasN(kas)+' tidak cukup.');return}
 TRX.push({id:uid(),tgl:today,kas,coa:'2-1101',ket:'Bayar utang '+u.vendor+(u.ket?': '+u.ket:''),plt:'',masuk:0,keluar:+u.n});u.lunas=true;u.tglBayar=today;u.kasBayar=kas;
 audit('Membayar utang '+u.vendor+' '+rp(u.n));toast('Utang '+u.vendor+' '+rp(u.n)+' dibayar dari '+kasN(kas)+'.');render()}

/* ---------- Pengaturan: profil perusahaan, saldo awal, cadangan ---------- */
let saOpen=false;
VIEWS.pengaturan=()=>{const r={...ROLES[ROLE],dir:ROLE==='Direktur'},P=SET.perusahaan||{},sa=SET.saldoAwal||{},locked=!!LOCK.tgl,canSA=r.kelola&&!locked;
 const accs=COA.filter(c=>/^[123]/.test(c[0])&&!KAS.some(k=>k.coa===c[0])&&!['3-1201','3-1301','1-2101','1-2201','1-1601'].includes(c[0]));
 const kasTot=KAS.reduce((s,k)=>s+(+k.awal||0),0),asetO=ASET.filter(a=>a.tgl&&a.tgl<addDays(dataMulai(),0)),asetTot=asetO.reduce((s,a)=>s+(+a.harga||0)-(+a.akum||0),0),stokTot=MOV.filter(m=>m.jenis==='awal').reduce((s,m)=>s+m.qty*m.harga,0);
 const sumG=g=>accs.filter(c=>c[0][0]===g).reduce((s,c)=>s+(+sa[c[0]]||0),0);
 const aset=kasTot+asetTot+stokTot+sumG('1'),liab=sumG('2'),modal=sumG('3'),ld=aset-liab-modal;
 const f=(k,l,ph='')=>`<div class="field"><label for="co-${k}">${l}</label><input id="co-${k}" value="${esc(P[k]||'')}" placeholder="${ph}" ${r.dir?'':'disabled'}></div>`;
 return `<div class="card"><h2>Profil perusahaan <small>tampil di kop invoice, kuitansi, dan bukti refund</small></h2><div class="form">
  ${f('nama','Nama perusahaan','Artha Safety Indonesia')}${f('kota','Kota (untuk tanda tangan)','Jakarta')}
  <div class="field full"><label for="co-alamat">Alamat</label><input id="co-alamat" value="${esc(P.alamat||'')}" ${r.dir?'':'disabled'}></div>
  ${f('npwp','NPWP','00.000.000.0-000.000')}${f('telepon','Telepon')}${f('email','Email')}
  <div class="field full"><label for="co-bank">Rekening pembayaran (tampil di invoice)</label><input id="co-bank" value="${esc(P.bank||'')}" placeholder="mis. Bank BCA 123-456-7890 a.n. PT Artha Safety Indonesia" ${r.dir?'':'disabled'}></div>
  ${r.dir?`<div class="full row"><button class="btn pri" onclick="saveCo()">Simpan profil</button></div>`:'<p class="full note">Hanya Direktur yang bisa mengubah profil perusahaan.</p>'}</div></div>
 <div class="card"><h2>Saldo awal <small>posisi keuangan saat mulai memakai sistem</small></h2>
  <div class="filters"><div class="field"><label for="sa-mulai">Tanggal mulai pakai sistem</label><input type="date" id="sa-mulai" value="${dataMulai()}" ${canSA?'':'disabled'}></div>
  ${canSA?`<button class="btn" onclick="saveMulai()">Simpan tanggal</button>`:''}<span class="mut" style="font-size:12.5px">Saldo awal dihitung per ${tgF(addDays(dataMulai(),-1))}.</span></div>
  ${locked?`<p class="note" style="margin:10px 0 0">Saldo awal terkunci karena sudah ada periode yang ditutup buku (s.d. ${tgF(LOCK.tgl)}).</p>`:''}
  <div class="grid g2" style="margin-top:12px"><div><div class="kpi"><span class="l">Diambil otomatis dari menu lain</span></div>
   <table class="tbl lr"><tbody><tr><td>Saldo awal semua kas <a href="#kelola-kas" class="mut" style="font-size:12px">(Kelola Kas)</a></td><td class="num">${rp(kasTot)}</td></tr>
   <tr><td>Aset tetap bersih <a href="#laporan" onclick="lapTab='aset'" class="mut" style="font-size:12px">(Aset Tetap)</a></td><td class="num">${rp(asetTot)}</td></tr>
   <tr><td>Stok awal persediaan <a href="#persediaan" class="mut" style="font-size:12px">(Persediaan)</a></td><td class="num">${rp(stokTot)}</td></tr></tbody></table></div>
  <div><div class="kpi"><span class="l">Ringkasan</span></div><table class="tbl lr"><tbody>
   <tr><td>Total aset</td><td class="num">${rp(aset)}</td></tr><tr><td>Total liabilitas</td><td class="num">${rp(liab)}</td></tr><tr><td>Modal & ekuitas lain</td><td class="num">${rp(modal)}</td></tr>
   <tr class="sub"><td>Laba ditahan (otomatis, selisih)</td><td class="num">${rp(ld)}</td></tr></tbody></table></div></div>
  <div class="row" style="margin-top:14px"><button class="btn" onclick="saOpen=!saOpen;render()">${saOpen?'Tutup daftar akun':'Isi saldo awal per akun'}</button></div>
  ${saOpen?`<div class="tbl-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Akun</th><th>Kelompok</th><th class="num">Saldo awal (Rp)</th></tr></thead><tbody>
   ${accs.map(c=>`<tr><td><span class="mono">${c[0]}</span> ${esc(c[1])}</td><td>${c[2]}</td><td class="num"><input id="sa-${c[0]}" inputmode="numeric" value="${sa[c[0]]?Math.round(sa[c[0]]):''}" placeholder="0" style="width:150px;text-align:right" ${canSA?'':'disabled'}></td></tr>`).join('')}
   </tbody></table></div>${canSA?`<div class="row" style="margin-top:12px"><button class="btn pri" onclick="saveSA()">Simpan saldo awal</button><span class="mut" style="font-size:12.5px">Isi angka positif sesuai saldo normalnya. Piutang dan utang yang masih harus ditagih/dibayar sebaiknya juga dicatat per dokumen di Invoice dan Utang Vendor dengan tanda "saldo awal".</span></div>`:''}`:''}
 </div>
 <div class="card"><h2>Cadangan data <small>disimpan di hosting</small></h2>
  <p class="mut" style="font-size:13px;margin-top:0">Unduh cadangan secara rutin, misalnya setiap akhir bulan, dan simpan di tempat lain. Cadangan berisi semua data dan bukti transfer.</p>
  <div class="row">${r.kelola?`<a class="btn pri" style="text-decoration:none" href="api.php?a=backup" onclick="setTimeout(()=>toast('Cadangan sedang disiapkan dan akan terunduh.'),50)">Unduh cadangan sekarang</a>`:'<span class="mut">Hanya Admin Keuangan dan Direktur yang bisa mengunduh cadangan.</span>'}</div>
  ${r.dir?`<details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Pulihkan dari cadangan</summary><div class="upbox" style="margin-top:10px;border-color:var(--out)">
   <p class="out" style="margin:0;font-size:13px">Semua data saat ini akan diganti dengan isi berkas cadangan. Unduh cadangan terbaru dulu sebelum memulihkan.</p>
   <div class="field"><label for="rs-file">Berkas cadangan (.zip)</label><input type="file" id="rs-file" accept=".zip"></div>
   <div class="field"><label for="rs-ok">Ketik PULIHKAN untuk mengonfirmasi</label><input id="rs-ok"></div>
   <div class="row"><button class="btn danger" onclick="doRestore()">Pulihkan data</button><span class="err" id="rs-err"></span></div></div></details>`:''}
  <p class="note" style="margin:12px 0 0">Pencadangan otomatis ke Google Drive bisa ditambahkan nanti.</p></div>`};
async function saveCo(){const v={};['nama','kota','alamat','npwp','telepon','email','bank'].forEach(k=>v[k]=$('co-'+k).value.trim());try{applyState(await api('setting',{k:'perusahaan',v}));render(true);toast('Profil perusahaan disimpan.')}catch(e){toast(e.message)}}
async function saveMulai(){try{applyState(await api('setting',{k:'mulai',v:$('sa-mulai').value}));render(true);toast('Tanggal mulai disimpan.')}catch(e){toast(e.message)}}
async function saveSA(){const v={};COA.forEach(c=>{const el=$('sa-'+c[0]);if(el){const n=parseInt(el.value.replace(/\D/g,''))||0;if(n)v[c[0]]=n}});try{applyState(await api('setting',{k:'saldoAwal',v}));render(true);toast('Saldo awal disimpan.')}catch(e){toast(e.message)}}
async function doRestore(){const f=$('rs-file').files[0],e=$('rs-err');if(!f){e.textContent='Pilih berkas cadangan.';return}if($('rs-ok').value!=='PULIHKAN'){e.textContent='Ketik PULIHKAN dengan huruf besar.';return}
 const fd=new FormData();fd.append('file',f);fd.append('konfirmasi','PULIHKAN');e.textContent='Memulihkan…';try{await api('restore',fd);CUR=null;render(true);toast('Data dipulihkan. Silakan masuk lagi.')}catch(err){e.textContent=err.message}}

/* ---------- Persediaan: pembelian atau stok awal ---------- */
function invBeli(){const e=$('iv-err'),q=+$('iv-qty').value||0,h=readFileNum('iv-hrg'),awal=$('iv-src')&&$('iv-src').value==='awal',kas=$('iv-kas').value,tgl=awal?addDays(dataMulai(),-1):$('iv-tgl').value;let id=$('iv-item').value;
 if(!awal&&lockErr(tgl)){e.textContent=lockErr(tgl);return}
 if(id==='_new'){const nm=$('iv-new').value.trim();if(!nm){e.textContent='Isi nama barang baru.';return}id='I'+uid();ITEMS.push({id,nama:nm,satuan:$('iv-sat').value.trim()||'pcs',kat:$('iv-kat')?$('iv-kat').value:'perlengkapan',stok:0,avg:0,min:0})}
 if(!q||!h){e.textContent='Isi jumlah dan harga per satuan.';return}if(!awal&&saldo(kas)<q*h){e.textContent='Saldo '+kasN(kas)+' tidak cukup.';return}
 const i=ITEMS.find(x=>x.id===id),na=Math.round((i.stok*i.avg+q*h)/(i.stok+q));i.avg=na;i.stok+=q;
 MOV.push({id:uid(),tgl,item:id,jenis:awal?'awal':'beli',qty:q,harga:h,kas:awal?'':kas,ket:(awal?'Stok awal ':'Beli ')+q+' '+i.satuan+' '+i.nama});
 if(!awal)TRX.push({id:uid(),tgl,kas,coa:'1-1601',ket:'Beli '+q+' '+i.satuan+' '+i.nama+' (masuk persediaan)',plt:'',masuk:0,keluar:q*h});
 invForm='';audit((awal?'Mencatat stok awal ':'Membeli ')+q+' '+i.satuan+' '+i.nama);toast((awal?'Stok awal ':'Pembelian ')+q+' '+i.satuan+' '+i.nama+' dicatat. Harga rata-rata '+rp(na)+'.');render()}

/* ---------- Invoice & kuitansi korporat ---------- */
function saveInv(){if(!ID.klien.trim()){toast('Isi nama klien dulu.');return}if(!ID.plt){toast('Pilih pelatihan untuk invoice ini.');return}if(!ID.src){toast('Pilih dari siapa klien ini didapat (CS, alumni, atau marketing).');return}
 if(!ID.harga){toast('Isi harga.');return}
 const no=nextInv();INV.unshift({...ID,no,tgl:today,status:'Belum Lunas',by:meUser().id});audit('Membuat invoice '+no+' untuk '+ID.klien);toast('Invoice '+no+' tersimpan.');
 ID={klien:'',alamat:'',plt:'',desk:'',qty:1,harga:0,ppn:false,pph23:false,jt:addDays(today,14),src:''};render()}
function lunasi(ix){const i=INV[ix],kas=$('lk-'+ix).value,n=invTotal(i);if(lockErr(today)){toast(lockErr(today));return}
 i.status='Lunas';i.tglLunas=today;i.kasLunas=kas;const no=seqNo('KW/'+today.slice(0,4)+'/'+today.slice(5,7)+'/',KW.map(k=>k.no));
 TRX.push({id:uid(),tgl:today,kas,coa:'1-1301',ket:'Pelunasan '+i.no+', '+i.klien,plt:i.plt,masuk:n,keluar:0});
 KW.unshift({no,tgl:today,dari:i.klien,untuk:i.desk+' ('+i.no+')',n,kas,by:meUser().id,inv:i.no});selKw=0;
 audit('Mencatat pelunasan '+i.no+' '+rp(n));toast('Lunas. '+rp(n)+' masuk ke '+kasN(kas)+', kuitansi '+no+' dibuat.');render()}
function saveKw(){const n=parseInt(($('k-n').value||'').replace(/\D/g,''))||0,d=$('k-dari').value.trim(),u=$('k-untuk').value.trim();
 if(!n||!d||!u){$('k-err').textContent='Lengkapi nama, keperluan, dan nominal.';return}
 const no=seqNo('KW/'+today.slice(0,4)+'/'+today.slice(5,7)+'/',KW.map(k=>k.no)),kas=$('k-kas').value,akun=$('k-coa')?$('k-coa').value:'7-1101';
 KW.unshift({no,tgl:today,dari:d,untuk:u,n,kas,by:meUser().id});TRX.push({id:uid(),tgl:today,kas,coa:akun,ket:'Penerimaan: '+u+' ('+d+')',plt:'',masuk:n,keluar:0});selKw=0;
 audit('Membuat kuitansi '+no+' '+rp(n));toast('Kuitansi '+no+' dibuat dan tercatat di arus kas.');render()}

/* ---------- Tutup kebocoran data contoh di pilihan sumber ---------- */
function srcRows(){const r=[],P=k=>PLT.find(q=>q.kode===k)||{};
 PES.forEach(x=>{const p=P(x.plt);r.push({src:x.src||'',tgl:p.mulai||x.daftar,plt:x.plt,jenis:'Peserta',ref:x.id,label:x.nama+(x.inst&&x.inst!=='Perorangan'?' · '+x.inst:''),peserta:x.batal?0:1,nilai:x.batal?0:(+x.harga||0),dibayar:x.batal?0:Math.min(paid(x),netTot(x)),batal:x.batal?1:0,pes:x.id})});
 PLT.filter(p=>p.tipe==='IHT').forEach(p=>{const inv=INV.filter(i=>i.plt===p.kode);r.push({src:p.src||'',tgl:p.mulai,plt:p.kode,jenis:'In-house',ref:'IHT:'+p.kode,label:p.klien||p.nama,peserta:+p.peserta||0,nilai:batchRevenue(p),dibayar:inv.filter(i=>i.status==='Lunas').reduce((s,i)=>s+invTotal(i),0),batal:0,iht:1})});
 INV.filter(i=>{const p=P(i.plt);return p.kode&&p.tipe!=='IHT'}).forEach(i=>{const p=P(i.plt);r.push({src:i.src||'',tgl:p.mulai,plt:i.plt,jenis:'Korporat',ref:'INV:'+i.no,label:i.klien+' · '+i.qty+' peserta',peserta:+i.qty||0,nilai:i.qty*i.harga,dibayar:i.status==='Lunas'?invTotal(i):0,batal:0})});
 return r.filter(x=>x.tgl)}


/* =====================================================================
   REVISI: akses General Manager & kalkulator RAB (pajak, fee, template)
   ===================================================================== */

/* ---------- Kalkulator RAB ---------- */
let RABT=[],rabSel='publik',rabDelAsk=false;
const RAB_DEF={on21:true,p21:2.5,on23:true,p23:2,fee:0};
function rabNorm(r){return {...RAB_DEF,...JSON.parse(JSON.stringify(r))}}
RAB=rabNorm(RAB);
function rabLoad(v){rabSel=v;rabDelAsk=false;const t=RAB_TPL[v]||RABT.find(x=>x.id===v);if(!t)return;RAB=rabNorm({nama:t.nama,peserta:t.peserta,harga:t.harga,rows:t.rows,on21:t.on21,p21:t.p21,on23:t.on23,p23:t.p23,fee:t.fee});render()}
function rabNum(){const biaya=RAB.rows.reduce((s,r)=>s+qtyOf(r)*(+r[4]||0)*(+r[5]||0),0),pend=(+RAB.peserta||0)*(+RAB.harga||0);
 const t21=RAB.on21?(+RAB.p21||0)/100:0,t23=RAB.on23?(+RAB.p23||0)/100:0,honor=RAB.rows.filter(r=>isHonor(r[1])).reduce((s,r)=>s+qtyOf(r)*(+r[4]||0)*(+r[5]||0),0),pph21=Math.round(honor*t21),pph23=Math.round(pend*t23);
 const profit=pend-biaya-pph21-pph23,fee=profit>0?Math.round(profit*(+RAB.fee||0)/100):0,bersih=profit-fee,netPer=(+RAB.harga||0)*(1-t23);
 return {biaya,pend,honor,pph21,pph23,pajak:pph21+pph23,profit,fee,bersih,bep:netPer>0?Math.ceil((biaya+pph21)/netPer):0}}
VIEWS.rab=()=>{const own=RABT.find(x=>x.id===rabSel);
 return `<div class="card"><div class="filters">
  <div class="field" style="min-width:230px"><label for="r-tpl">Mulai dari template</label><select id="r-tpl" onchange="rabLoad(this.value)">
   <optgroup label="Template bawaan">${opt('publik','Pelatihan publik 3 hari',rabSel)+opt('iht','In-house 2 hari',rabSel)}</optgroup>
   ${RABT.length?`<optgroup label="Template tersimpan">${RABT.slice().sort((a,b)=>a.nama<b.nama?-1:1).map(t=>opt(t.id,t.nama,rabSel)).join('')}</optgroup>`:''}</select></div>
  <div class="field" style="flex:1;min-width:180px"><label for="r-nama">Nama pelatihan</label><input id="r-nama" value="${esc(RAB.nama)}" oninput="RAB.nama=this.value"></div>
  <div class="field"><label for="r-pes">Target peserta</label><input id="r-pes" type="number" min="1" value="${RAB.peserta}" style="width:110px" oninput="RAB.peserta=+this.value;rabCalc()"></div>
  <div class="field"><label for="r-hrg">Harga / peserta (Rp)</label><input id="r-hrg" type="number" min="0" step="50000" value="${RAB.harga}" style="width:150px" oninput="RAB.harga=+this.value;rabCalc()"></div>
 </div></div>
 <div class="tbl-wrap"><table class="tbl rab-t"><thead><tr><th>Item biaya</th><th>Kategori</th><th class="num">Qty</th><th>Satuan</th><th class="num" title="Frekuensi (hari)">Frek.</th><th class="num">Harga satuan</th><th class="num">Jumlah</th><th></th></tr></thead><tbody>
 ${RAB.rows.map((r,i)=>`<tr><td><input aria-label="Item" value="${esc(r[0])}" oninput="RAB.rows[${i}][0]=this.value" style="width:100%;min-width:150px"></td>
  <td><select aria-label="Kategori" style="max-width:170px" onchange="rabKat(${i},this.value)">${katOpts(r[1])}</select></td>
  <td style="white-space:nowrap"><input id="r-q-${i}" aria-label="Qty" type="number" min="0" value="${r[6]?RAB.peserta:r[2]}" ${r[6]?'disabled':''} style="width:60px" oninput="RAB.rows[${i}][2]=+this.value;rabCalc()"><label class="row" style="font-size:11.5px;gap:4px;margin-top:4px;color:var(--muted);flex-wrap:nowrap"><input type="checkbox" aria-label="Qty sama dengan jumlah peserta" ${r[6]?'checked':''} onchange="rabAuto(${i},this.checked)"> = peserta</label></td>
  <td><input aria-label="Satuan" value="${esc(r[3])}" style="width:64px" oninput="RAB.rows[${i}][3]=this.value"></td>
  <td><input aria-label="Frekuensi" type="number" min="0" value="${r[4]}" style="width:60px" oninput="RAB.rows[${i}][4]=+this.value;rabCalc()"></td>
  <td><input aria-label="Harga satuan" type="number" min="0" step="10000" value="${r[5]}" style="width:112px" oninput="RAB.rows[${i}][5]=+this.value;rabCalc()"></td>
  <td class="num" id="r-row-${i}"></td><td><button class="btn sm danger" onclick="RAB.rows.splice(${i},1);render()" aria-label="Hapus baris">Hapus</button></td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="6"><div class="row"><button class="btn sm" onclick="RAB.rows.push(['Item baru','modul',1,'paket',1,0]);render()">+ Tambah baris</button><button class="btn sm" onclick="rabFas()">+ Tambah fasilitas peserta</button><button class="btn sm" onclick="katOpen=!katOpen;render()">${katOpen?'Tutup kelola kategori':'Kelola kategori'}</button></div></td><td class="num" id="r-tot"></td><td></td></tr></tfoot></table></div>
${katOpen?katPanel():''}
 <div class="card"><h2>Pajak & fee marketing <small>dihitung otomatis</small></h2><div class="form">
  <div class="field"><label class="row" for="r-on21" style="font-size:13px;color:var(--ink)"><input type="checkbox" id="r-on21" ${RAB.on21?'checked':''} onchange="RAB.on21=this.checked;rabCalc()"> PPh 21 narasumber (% dari honor narasumber)</label><input id="r-p21" type="number" min="0" step="0.1" value="${RAB.p21}" style="width:110px" oninput="RAB.p21=+this.value;rabCalc()"></div>
  <div class="field"><label class="row" for="r-on23" style="font-size:13px;color:var(--ink)"><input type="checkbox" id="r-on23" ${RAB.on23?'checked':''} onchange="RAB.on23=this.checked;rabCalc()"> PPh 23 (% dari omzet)</label><input id="r-p23" type="number" min="0" step="0.1" value="${RAB.p23}" style="width:110px" oninput="RAB.p23=+this.value;rabCalc()"></div>
  <div class="field full"><label for="r-fee">Fee marketing (% dari profit setelah pajak)</label>
   <div class="row"><input id="r-fee" type="number" min="0" max="100" step="0.5" value="${RAB.fee||''}" placeholder="0 = tanpa fee" style="width:130px" oninput="RAB.fee=+this.value;rabCalc()">
   ${[10,15].map(q=>`<button class="btn sm" type="button" onclick="RAB.fee=${q};$('r-fee').value=${q};rabCalc()">${q}%</button>`).join('')}<button class="btn sm" type="button" onclick="RAB.fee=0;$('r-fee').value='';rabCalc()">Tanpa fee</button></div></div>
 </div></div>
 <div class="grid g4" id="r-sum"></div>
 <div class="card"><h2>Rincian perhitungan</h2><div class="tbl-wrap"><table class="tbl lr"><tbody id="r-calc"></tbody></table></div></div>
 <div class="card"><h2>Simpan sebagai template <small>supaya tidak perlu menyusun ulang untuk pelatihan yang sama</small></h2>
  <div class="row"><input id="r-tname" value="${esc(own?own.nama:RAB.nama)}" placeholder="Nama template" style="flex:1;min-width:200px" aria-label="Nama template">
   ${own?`<button class="btn pri" onclick="rabSave('${own.id}')">Simpan perubahan</button><button class="btn" onclick="rabSave()">Simpan sebagai template baru</button>`
   :`<button class="btn pri" onclick="rabSave()">Simpan template</button>`}
   ${own?(rabDelAsk?`<span class="out" style="font-size:13px">Hapus template ini?</span><button class="btn danger" onclick="rabDel('${own.id}')">Ya, hapus</button><button class="btn" onclick="rabDelAsk=false;render()">Batal</button>`:`<button class="btn danger" onclick="rabDelAsk=true;render()">Hapus template</button>`):''}
  </div>
  ${own?`<p class="mut" style="font-size:12.5px;margin:8px 0 0">Template "${esc(own.nama)}" disimpan ${esc(own.by||'')} pada ${tg(own.tgl||today)}${own.ubah?', terakhir diubah '+tg(own.ubah):''}.</p>`:''}
  <p class="mut" style="font-size:12.5px;margin:8px 0 0">Yang disimpan: daftar biaya, target peserta, harga, persentase pajak, dan fee marketing. Template bisa dipakai semua pengguna.</p></div>
 <div class="card"><h2>Simpan & ajukan</h2><div class="row"><button class="btn" onclick="rabPdf()">Unduh PDF</button><button class="btn pri" onclick="rabToPd()">Ajukan dana dari RAB ini</button><span class="mut" style="font-size:12.5px">Unduh PDF untuk arsip RAB. Ajukan dana membuat pengajuan sebesar total biaya, menunggu persetujuan Direktur.</span></div></div>`};
function rabCalc(){RAB.rows.forEach((r,i)=>{if(r[6]){const q=$('r-q-'+i);if(q)q.value=RAB.peserta}const c=$('r-row-'+i);if(c)c.textContent=nn(qtyOf(r)*(+r[4]||0)*(+r[5]||0))});
 const N=rabNum();if(!$('r-tot'))return;$('r-tot').innerHTML='<b>'+rp(N.biaya)+'</b>';
 $('r-sum').innerHTML=`<div class="card kpi"><span class="l">Proyeksi pendapatan (omzet)</span><span class="v">${rp(N.pend)}</span><span class="d">${RAB.peserta} × ${rp(RAB.harga)}</span></div>
 <div class="card kpi"><span class="l">Profit setelah pajak</span><span class="v ${N.profit>=0?'':'out'}">${rp(N.profit)}</span><span class="d">margin ${pct(N.profit,N.pend)}</span></div>
 <div class="card kpi"><span class="l">Laba bersih setelah fee</span><span class="v ${N.bersih>=0?'in':'out'}">${rp(N.bersih)}</span><span class="d">margin ${pct(N.bersih,N.pend)}</span></div>
 <div class="card kpi"><span class="l">Titik impas</span><span class="v">${N.bep} peserta</span><span class="d">${N.bep>RAB.peserta?'<span class="out">di atas target peserta</span>':'aman, di bawah target'}</span></div>`;
 const row=(l,v,c='ind')=>`<tr class="${c}"><td>${l}</td><td class="num">${rp(v)}</td></tr>`;
 $('r-calc').innerHTML=row('Proyeksi pendapatan (omzet)',N.pend,'sub')+row('Total biaya pelatihan (RAB)',-N.biaya)
  +(RAB.on21?row('PPh 21 narasumber '+String(RAB.p21).replace('.',',')+'% × honor narasumber '+rp(N.honor)+(N.honor?'':' <span class="mut">(belum ada baris berkategori honor)</span>'),-N.pph21):'')+(RAB.on23?row('PPh 23 '+String(RAB.p23).replace('.',',')+'% × omzet',-N.pph23):'')
  +row('Profit setelah pajak',N.profit,'sub')
  +((+RAB.fee||0)?row('Fee marketing '+String(RAB.fee).replace('.',',')+'% × profit'+(N.profit<=0?' (tidak ada, profit tidak positif)':''),-N.fee):row('<span class="mut">Tanpa fee marketing</span>',0))
  +row('Laba bersih',N.bersih,'grand')}
function rabSave(id){const nama=($('r-tname').value||'').trim();if(!nama){toast('Isi nama template.');return}
 const dup=RABT.find(t=>t.nama.toLowerCase()===nama.toLowerCase()&&t.id!==id);if(dup){toast('Nama template "'+nama+'" sudah dipakai. Pilih template itu lalu klik Simpan perubahan, atau pakai nama lain.');return}
 const data={nama,peserta:+RAB.peserta||0,harga:+RAB.harga||0,rows:JSON.parse(JSON.stringify(RAB.rows)),on21:!!RAB.on21,p21:+RAB.p21||0,on23:!!RAB.on23,p23:+RAB.p23||0,fee:+RAB.fee||0};
 if(id){const t=RABT.find(x=>x.id===id);Object.assign(t,data,{ubah:today});audit('Memperbarui template RAB '+nama);toast('Template "'+nama+'" diperbarui.')}
 else{const t={id:'R'+uid(),...data,by:meUser().nama,tgl:today};RABT.push(t);rabSel=t.id;audit('Menyimpan template RAB '+nama);toast('Template "'+nama+'" tersimpan.')}
 render()}
function rabDel(id){const t=RABT.find(x=>x.id===id);RABT=RABT.filter(x=>x.id!==id);rabSel='publik';rabDelAsk=false;audit('Menghapus template RAB '+(t?t.nama:''));toast('Template dihapus.');render()}
function rabToPd(){const N=rabNum(),no=pdNo();
 PD.unshift({no,tgl:today,judul:'Dana pelaksanaan '+RAB.nama+' (dari RAB)',oleh:meUser().nama+' ('+ROLE+')',plt:'',kas:(KAS.find(k=>!k.arsip)||{}).id||'',coa:'1-1401',n:N.biaya,butuh:addDays(today,7),status:'Diajukan',
  rinci:RAB.rows.map(r=>r[0]+': '+rp(qtyOf(r)*r[4]*r[5])).join('; ')+'. Proyeksi omzet '+rp(N.pend)+', pajak '+rp(N.pajak)+', fee marketing '+rp(N.fee)+', laba bersih '+rp(N.bersih)+'.'});
 audit('Mengajukan dana dari RAB '+RAB.nama+' '+rp(N.biaya));toast('Pengajuan '+no+' dibuat ('+rp(N.biaya)+') dan dikirim ke Direktur.');if(can('pengajuan'))location.hash='pengajuan';else render()}

/* ---------- General Manager: hanya menu Pelatihan + akun sendiri ---------- */
function firstView(){for(const [,items] of MENU)for(const [id] of items)if(can(id))return id;return 'dashboard'}
function cur(){const h=location.hash.slice(1);return TITLES[h]&&can(h)?h:firstView()}
function gmTrimPengguna(){if(ROLE!=='General Manager')return;document.querySelectorAll('#view > .card').forEach(c=>c.remove());const sp=document.querySelector('#view .split');if(sp&&sp.children[1])sp.children[1].remove()}


/* ---------- Unduh RAB sebagai PDF ---------- */
async function imgData(src){const r=await fetch(src);const b=await r.blob();return await new Promise(res=>{const f=new FileReader();f.onload=()=>res(f.result);f.readAsDataURL(b)})}
async function rabPdf(){
 if(!window.jspdf||!window.jspdf.jsPDF){toast('Pembuat PDF belum termuat. Muat ulang halaman lalu coba lagi.');return}
 const N=rabNum(),P=SET.perusahaan||{},me=meUser()||{},{jsPDF}=window.jspdf,doc=new jsPDF({unit:'mm',format:'a4'});
 const W=doc.internal.pageSize.getWidth(),M=15,f=n=>(n<0?'-':'')+'Rp '+Math.abs(Math.round(n)).toLocaleString('id-ID'),pc=v=>String(v).replace('.',',')+'%';
 const blue=[11,111,191],ink=[16,35,58],mut=[91,110,130];
 try{doc.addImage(await imgData('assets/logo-dark.png'),'PNG',M,12,58,8.6)}catch(e){}
 /* kop: teks perusahaan di kolom kanan selebar tetap, dipecah per baris supaya tidak menabrak logo */
 const hdrW=W-2*M-64,lh=3.7;let hl=[];doc.setFontSize(8.5);
 doc.setFont('helvetica','bold');const nm=doc.splitTextToSize(String(P.nama||''),hdrW);doc.setFont('helvetica','normal');
 [P.alamat,P.npwp?'NPWP '+P.npwp:'',[P.telepon?'Telp '+P.telepon:'',P.email||''].filter(Boolean).join(' · ')].filter(Boolean).forEach(t=>{hl=hl.concat(doc.splitTextToSize(String(t),hdrW))});
 let hy=13;doc.setTextColor(...ink);doc.setFont('helvetica','bold');nm.forEach(t=>{doc.text(t,W-M,hy,{align:'right'});hy+=lh});
 doc.setFont('helvetica','normal');doc.setTextColor(...mut);hl.forEach(t=>{doc.text(t,W-M,hy,{align:'right'});hy+=lh});
 const dy=Math.max(0,hy-lh+4-25);
 doc.setDrawColor(...blue);doc.setLineWidth(0.6);doc.line(M,25+dy,W-M,25+dy);
 doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(...blue);doc.text('RENCANA ANGGARAN BIAYA (RAB)',M,33+dy);
 doc.setFontSize(12);doc.setTextColor(...ink);doc.text(doc.splitTextToSize(String(RAB.nama||'Tanpa nama'),W-2*M)[0],M,40+dy);
 doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(...mut);
 const info=[['Target peserta',RAB.peserta+' orang'],['Harga per peserta',f(RAB.harga)],['Proyeksi omzet',f(N.pend)],['Tanggal',tgF(today)]];
 info.forEach(([k,v],i)=>{const x=M+(i%2)*((W-2*M)/2),y=47+dy+Math.floor(i/2)*6;doc.setTextColor(...mut);doc.text(k,x,y);doc.setTextColor(...ink);doc.text(String(v),x+36,y)});
 doc.autoTable({startY:61+dy,margin:{left:M,right:M},head:[['No','Item biaya','Kategori','Qty','Satuan','Frek.','Harga satuan','Jumlah']],
  body:RAB.rows.map((r,i)=>[i+1,r[0],katName(r[1]),qtyOf(r),r[3],r[4],f(r[5]),f(qtyOf(r)*(+r[4]||0)*(+r[5]||0))]),
  foot:[[{content:'Total biaya pelatihan',colSpan:7,styles:{halign:'right'}},f(N.biaya)]],
  styles:{fontSize:8.5,cellPadding:1.8,textColor:ink,lineColor:[216,227,238],lineWidth:0.1},headStyles:{fillColor:[234,243,251],textColor:ink,fontStyle:'bold'},footStyles:{fillColor:[245,249,254],textColor:ink,fontStyle:'bold'},
  columnStyles:{0:{halign:'center',cellWidth:9},3:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{halign:'right'}},didParseCell:d=>{if(d.section==='head'&&[3,5,6,7].includes(d.column.index))d.cell.styles.halign='right'}});
 const calc=[['Proyeksi pendapatan (omzet)',f(N.pend),1],['Total biaya pelatihan',f(-N.biaya)]];
 if(RAB.on21)calc.push(['PPh 21 narasumber '+pc(RAB.p21)+' x honor narasumber '+f(N.honor),f(-N.pph21)]);
 if(RAB.on23)calc.push(['PPh 23 '+pc(RAB.p23)+' x omzet',f(-N.pph23)]);
 calc.push(['Profit setelah pajak',f(N.profit),1]);
 calc.push((+RAB.fee||0)?['Fee marketing '+pc(RAB.fee)+' x profit',f(-N.fee)]:['Tanpa fee marketing',f(0)]);
 calc.push(['Laba bersih',f(N.bersih),2],['Margin laba bersih',pct(N.bersih,N.pend)],['Titik impas',N.bep+' peserta']);
 doc.autoTable({startY:doc.lastAutoTable.finalY+7,margin:{left:M,right:M},head:[[{content:'Rincian perhitungan',colSpan:2}]],body:calc.map(r=>[r[0],r[1]]),
  styles:{fontSize:9,cellPadding:1.8,textColor:ink,lineColor:[216,227,238],lineWidth:0.1},headStyles:{fillColor:[234,243,251],textColor:ink,fontStyle:'bold'},columnStyles:{1:{halign:'right',cellWidth:50}},
  didParseCell:d=>{if(d.section!=='body')return;const t=calc[d.row.index][2];if(t){d.cell.styles.fontStyle='bold';if(t===2){d.cell.styles.fillColor=[224,240,255]}}}});
 let y=doc.lastAutoTable.finalY+12;if(y>245){doc.addPage();y=25}
 doc.setFontSize(9.5);doc.setTextColor(...ink);const sx=W-M-60;doc.text((P.kota||'Jakarta')+', '+tgF(today),sx+30,y,{align:'center'});doc.text('Disusun oleh,',sx+30,y+5,{align:'center'});
 if(me.ttd&&/^data:image\/(png|jpeg)/.test(me.ttd)){try{doc.addImage(me.ttd,me.ttd.includes('jpeg')?'JPEG':'PNG',sx+12,y+7,36,16)}catch(e){}}
 doc.setFont('helvetica','bold');doc.text(me.nama||'',sx+30,y+28,{align:'center'});doc.setFont('helvetica','normal');doc.setTextColor(...mut);doc.text(me.peran||'',sx+30,y+33,{align:'center'});
 const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(7.5);doc.setTextColor(...mut);doc.text('RAB '+(RAB.nama||'')+' · dibuat '+tgF(today)+' · halaman '+i+' dari '+n,W/2,290,{align:'center'})}
 doc.save('RAB '+String(RAB.nama||'pelatihan').replace(/[\\/:*?"<>|]+/g,'-')+' '+today+'.pdf');audit('Mengunduh PDF RAB '+(RAB.nama||''));toast('PDF RAB diunduh.')}


/* ---------- RAB: kategori biaya yang bisa diubah & qty ikut jumlah peserta ---------- */
let RABK=[],katOpen=false,katDelAsk='';
const KAT_DEF=()=>Object.entries(BKAT).filter(([k])=>k!=='komisi').map(([k,v])=>({id:k,nama:v[1],fas:['modul','perlengkapan','sertifikat'].includes(k),pph21:k==='honor'})).concat([{id:'fasilitas',nama:'Fasilitas peserta',fas:true}]);
const rabKats=()=>RABK.length?RABK:KAT_DEF();
const isHonor=id=>{const k=rabKats().find(x=>x.id===id);return k&&k.pph21!==undefined?!!k.pph21:id==='honor'};
const katName=id=>(rabKats().find(k=>k.id===id)||{nama:id||'–'}).nama;
const qtyOf=r=>r[6]?(+RAB.peserta||0):(+r[2]||0);
function katOpts(sel){const L=rabKats().filter(k=>!k.hapus||k.id===sel);let h=L.filter(k=>!k.hapus).map(k=>opt(k.id,k.nama,sel)).join('');
 if(sel&&!rabKats().some(k=>k.id===sel&&!k.hapus))h+=opt(sel,katName(sel)+' (kategori dihapus)',sel);return h}
function rabKat(i,v){RAB.rows[i][1]=v;const k=rabKats().find(x=>x.id===v);if(k&&k.fas)RAB.rows[i][6]=true;render()}
function rabAuto(i,on){RAB.rows[i][6]=!!on;if(!on)RAB.rows[i][2]=+RAB.peserta||0;rabCalc();const q=$('r-q-'+i);if(q){q.disabled=!!on;q.value=on?RAB.peserta:RAB.rows[i][2]}}
function rabFas(){const k=rabKats().find(x=>x.fas&&!x.hapus);RAB.rows.push(['Fasilitas baru',k?k.id:'fasilitas',+RAB.peserta||0,'pcs',1,0,true]);render()}
function seedKat(){if(!RABK.length)RABK=KAT_DEF().map(k=>({...k}))}
function katPanel(){const L=rabKats().filter(k=>!k.hapus);
 return `<div class="card"><h2>Kategori biaya <small>berlaku untuk semua RAB dan template</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama kategori</th><th>Fasilitas peserta</th><th>PPh 21</th><th class="num">Dipakai di RAB ini</th><th></th></tr></thead><tbody>
 ${L.map(k=>{const n=RAB.rows.filter(r=>r[1]===k.id).length;return `<tr><td><input aria-label="Nama kategori" value="${esc(k.nama)}" style="width:240px" onchange="katRen('${k.id}',this.value)"></td>
  <td><label class="row" style="font-size:13px;gap:6px"><input type="checkbox" ${k.fas?'checked':''} onchange="katFas('${k.id}',this.checked)"> qty otomatis = jumlah peserta</label></td>
  <td><label class="row" style="font-size:13px;gap:6px"><input type="checkbox" ${isHonor(k.id)?'checked':''} onchange="katP21('${k.id}',this.checked)"> honor narasumber</label></td><td class="num">${n||'–'}</td>
  <td>${katDelAsk===k.id?`<div class="row"><span class="out" style="font-size:12.5px">Hapus?</span><button class="btn sm danger" onclick="katDel('${k.id}')">Ya</button><button class="btn sm" onclick="katDelAsk='';render()">Batal</button></div>`:`<button class="btn sm danger" onclick="katDelAsk='${k.id}';render()">Hapus</button>`}</td></tr>`}).join('')}
 </tbody></table></div>
 <div class="row" style="margin-top:12px"><input id="kt-nama" placeholder="Nama kategori baru, mis. Kemeja peserta" style="flex:1;min-width:200px" aria-label="Nama kategori baru">
  <label class="row" for="kt-fas" style="font-size:13px;gap:6px"><input type="checkbox" id="kt-fas" checked> fasilitas peserta</label><button class="btn pri" onclick="katAdd()">Tambah kategori</button><span class="err" id="kt-err"></span></div>
 <p class="mut" style="font-size:12.5px;margin:8px 0 0">Kategori bertanda <b>fasilitas peserta</b> (misalnya modul, kemeja, tumbler, buku undang-undang) otomatis memakai jumlah peserta sebagai qty. Kategori bertanda <b>honor narasumber</b> menjadi dasar PPh 21 narasumber. Kategori yang dihapus tidak muncul lagi di pilihan, tapi template lama yang memakainya tetap terbaca.</p></div>`}
function katAdd(){const nm=($('kt-nama').value||'').trim(),e=$('kt-err');if(!nm){e.textContent='Isi nama kategori.';return}
 seedKat();if(RABK.some(k=>!k.hapus&&k.nama.toLowerCase()===nm.toLowerCase())){e.textContent='Kategori itu sudah ada.';return}
 RABK.push({id:'K'+uid(),nama:nm,fas:$('kt-fas').checked});audit('Menambah kategori RAB '+nm);toast('Kategori "'+nm+'" ditambahkan.');render()}
function katRen(id,v){v=(v||'').trim();if(!v){render();return}seedKat();const k=RABK.find(x=>x.id===id);if(!k)return;const old=k.nama;k.nama=v;audit('Mengganti nama kategori RAB '+old+' menjadi '+v);render()}
function katP21(id,on){seedKat();const k=RABK.find(x=>x.id===id);if(!k)return;k.pph21=on;audit((on?'Menandai':'Melepas tanda')+' kategori RAB '+k.nama+' sebagai honor narasumber (PPh 21)');render()}
function katFas(id,on){seedKat();const k=RABK.find(x=>x.id===id);if(!k)return;k.fas=on;if(on)RAB.rows.forEach(r=>{if(r[1]===id)r[6]=true});render()}
function katDel(id){seedKat();const k=RABK.find(x=>x.id===id);if(!k)return;k.hapus=true;katDelAsk='';audit('Menghapus kategori RAB '+k.nama);toast('Kategori "'+k.nama+'" dihapus.');render()}

/* =====================================================================
   TAGIHAN RUTIN (Direktur & Admin Keuangan; bayar lewat persetujuan Direktur)
   ===================================================================== */
let RUTIN=[],rtForm=false,rtEdit=null,rtHist='';
const RT_FREQ={bulanan:['Setiap bulan',1],'3bulan':['Setiap 3 bulan',3],'6bulan':['Setiap 6 bulan',6],tahunan:['Setiap tahun',12]};
function addMonths(d,n){const [y,m,dd]=d.split('-').map(Number);const t=new Date(Date.UTC(y,m-1+n,1));const last=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();return t.toISOString().slice(0,8)+String(Math.min(dd,last)).padStart(2,'0')}
function rtPeriods(t){const step=(RT_FREQ[t.freq]||RT_FREQ.bulanan)[1],lim=addDays(today,+t.ingat||0),out=[];let d=t.mulai,i=0;if(!d)return out;
 while(d<=lim&&i<240){out.push({per:d.slice(0,7),due:d});i++;d=addMonths(t.mulai,step*i)}return out}
const rtPd=(t,per)=>PD.find(p=>p.rutin&&p.rutin.id===t.id&&p.rutin.per===per&&p.status!=='Ditolak');
function rtState(t,x){const p=rtPd(t,x.per),d=daysLate(x.due);return p?{st:p.status,pd:p,d}:{st:d>0?'Terlambat':'Belum dibayar',pd:null,d}}
function rtOpen(t){return rtPeriods(t).map(x=>({...x,...rtState(t,x)})).filter(x=>x.st!=='Dicairkan')}
function rtNext(t){const step=(RT_FREQ[t.freq]||RT_FREQ.bulanan)[1];let i=0,d=t.mulai;while(d&&d<today&&i<240){i++;d=addMonths(t.mulai,step*i)}return d}
VIEWS.rutin=()=>{const r=ROLES[ROLE],act=RUTIN.filter(t=>t.aktif!==false),open=act.flatMap(t=>rtOpen(t).map(x=>({t,...x})));
 const late=open.filter(x=>x.d>0&&x.st!=='Disetujui'&&x.st!=='Diajukan'),soon=open.filter(x=>x.d<=0);
 const e=rtEdit?RUTIN.find(t=>t.id===rtEdit):null,v=(k,d)=>e&&e[k]!=null?e[k]:d;
 return `<div class="grid g4"><div class="card kpi"><span class="l">Tagihan rutin aktif</span><span class="v">${act.length}</span><span class="d">${RUTIN.length-act.length} nonaktif</span></div>
  <div class="card kpi"><span class="l">Perlu dibayar sekarang</span><span class="v">${soon.length+late.length}</span><span class="d">${rp(open.reduce((s,x)=>s+(+x.t.nominal||0),0))} perkiraan</span></div>
  <div class="card kpi"><span class="l">Terlambat</span><span class="v ${late.length?'out':''}">${late.length}</span><span class="d">belum diajukan / belum cair</span></div>
  <div class="card kpi"><span class="l">Menunggu Direktur</span><span class="v">${open.filter(x=>x.st==='Diajukan').length}</span><span class="d">${open.filter(x=>x.st==='Disetujui').length} sudah disetujui, siap dicairkan</span></div></div>
 <div class="card"><h2>Tagihan rutin <small>BPJS, internet, hosting, domain, dll.</small>${r.cair?`<button class="btn pri sm" onclick="rtForm=!rtForm;rtEdit=null;render()">${rtForm&&!rtEdit?'Tutup form':'+ Tambah tagihan rutin'}</button>`:''}</h2>
 ${rtForm&&r.cair?`<div class="upbox" style="margin-bottom:14px"><b>${e?'Ubah '+esc(e.nama):'Tagihan rutin baru'}</b><div class="form">
  <div class="field"><label for="rt-nama">Nama tagihan</label><input id="rt-nama" value="${esc(v('nama',''))}" placeholder="mis. BPJS Ketenagakerjaan"></div>
  <div class="field"><label for="rt-vendor">Dibayar ke</label><input id="rt-vendor" value="${esc(v('vendor',''))}" placeholder="mis. BPJS / Indihome / Hostinger"></div>
  <div class="field"><label for="rt-freq">Pengulangan</label><select id="rt-freq">${Object.entries(RT_FREQ).map(([k,x])=>opt(k,x[0],v('freq','bulanan'))).join('')}</select></div>
  <div class="field"><label for="rt-mulai">Jatuh tempo pertama</label><input type="date" id="rt-mulai" value="${v('mulai',today)}"></div>
  <div class="field"><label for="rt-ingat">Mulai diingatkan (hari sebelum jatuh tempo)</label><input id="rt-ingat" type="number" min="0" max="90" value="${v('ingat',5)}"></div>
  <div class="field"><label for="rt-n">Perkiraan nominal (Rp)</label><input id="rt-n" inputmode="numeric" value="${v('nominal','')}" placeholder="bisa diubah saat bayar"></div>
  <div class="field"><label for="rt-coa">Akun biaya</label><select id="rt-coa">${COA.filter(c=>/^[568]/.test(c[0])||c[0]==='2-1301').filter(coaActive).map(c=>opt(c[0],c[0]+' '+c[1],v('coa','6-1103'))).join('')}</select></div>
  <div class="field"><label for="rt-kas">Biasanya dibayar dari</label><select id="rt-kas">${kasOpts(v('kas',(KAS.find(k=>!k.arsip)||{}).id))}</select></div>
  <div class="field full"><label for="rt-ket">Catatan</label><input id="rt-ket" value="${esc(v('ket',''))}" placeholder="mis. nomor pelanggan / ID akun"></div>
  <div class="full row"><button class="btn pri" onclick="rtSave()">${e?'Simpan perubahan':'Simpan tagihan'}</button><button class="btn" onclick="rtForm=false;rtEdit=null;render()">Batal</button><span class="err" id="rt-err"></span></div>
  <div class="full mut" style="font-size:12.5px">Contoh: BPJS jatuh tempo pertama 10 Januari, pengulangan setiap bulan, diingatkan 5 hari sebelumnya. Hosting jatuh tempo 15 Maret, setiap tahun, diingatkan 30 hari sebelumnya.</div></div></div>`:''}
 ${RUTIN.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tagihan</th><th>Pengulangan</th><th>Akun</th><th class="num">Perkiraan</th><th>Periode berjalan</th><th>Status</th>${r.cair?'<th></th>':''}</tr></thead><tbody>
 ${RUTIN.map(t=>{const op=rtOpen(t),cur=op[0],nx=rtNext(t);const st=!t.aktif&&t.aktif!==undefined?'<span class="pill p-mut">Nonaktif</span>':cur?(cur.st==='Diajukan'?'<span class="pill p-warn">Menunggu persetujuan Direktur</span>':cur.st==='Disetujui'?'<span class="pill p-tr">Disetujui, siap dicairkan</span>':cur.d>0?`<span class="pill p-out">Terlambat ${cur.d} hari</span>`:`<span class="pill p-warn">${cur.d===0?'Jatuh tempo hari ini':(-cur.d)+' hari lagi'}</span>`):'<span class="pill p-in">Lunas periode ini</span>';
  return `<tr><td><b>${esc(t.nama)}</b><div class="mut" style="font-size:12px">${esc(t.vendor||'')}${t.ket?' · '+esc(t.ket):''}</div></td><td>${RT_FREQ[t.freq]?RT_FREQ[t.freq][0]:''}<div class="mut" style="font-size:12px">diingatkan H-${+t.ingat||0}</div></td><td><span class="mono">${t.coa}</span> ${coaN(t.coa)}</td><td class="num">${nn(t.nominal)}</td>
  <td style="white-space:nowrap">${cur?BLNF[+cur.per.slice(5)-1]+' '+cur.per.slice(0,4)+'<div class="mut" style="font-size:12px">jatuh tempo '+tg(cur.due)+'</div>'+(op.length>1?'<div class="out" style="font-size:12px">+'+(op.length-1)+' periode lain belum lunas</div>':''):'<span class="mut">berikutnya '+tg(nx)+'</span>'}</td><td>${st}</td>
  ${r.cair?`<td><div class="row">${t.aktif!==false&&cur&&!cur.pd?`<input id="rb-${t.id}" aria-label="Nominal" inputmode="numeric" value="${t.nominal||''}" style="width:110px;text-align:right"><button class="btn sm pri" onclick="rtAjukan('${t.id}','${cur.per}','${cur.due}')">Ajukan bayar</button>`:''}${cur&&cur.st==='Disetujui'?`<a class="btn sm" style="text-decoration:none" href="#pengajuan">Cairkan</a>`:''}
   <button class="btn sm" onclick="rtHist=rtHist==='${t.id}'?'':'${t.id}';render()">Riwayat</button><button class="btn sm" onclick="rtForm=true;rtEdit='${t.id}';render();window.scrollTo(0,0)">Ubah</button><button class="btn sm" onclick="rtTog('${t.id}')">${t.aktif===false?'Aktifkan':'Nonaktifkan'}</button></div></td>`:''}</tr>
  ${rtHist===t.id?`<tr><td colspan="7" style="background:var(--surface-2)"><b>Riwayat ${esc(t.nama)}</b><div class="tbl-wrap" style="margin-top:6px"><table class="tbl"><thead><tr><th>Periode</th><th>Jatuh tempo</th><th>Status</th><th>Pengajuan</th><th class="num">Nominal</th></tr></thead><tbody>
   ${rtPeriods(t).slice().reverse().map(x=>{const s=rtState(t,x);return `<tr><td>${BLNF[+x.per.slice(5)-1]} ${x.per.slice(0,4)}</td><td class="num">${tg(x.due)}</td><td>${s.st==='Dicairkan'?'<span class="pill p-in">Lunas</span>':s.st==='Diajukan'?'<span class="pill p-warn">Menunggu Direktur</span>':s.st==='Disetujui'?'<span class="pill p-tr">Disetujui</span>':s.d>0?'<span class="pill p-out">Terlambat</span>':'<span class="pill p-mut">Belum dibayar</span>'}</td><td class="mono">${s.pd?s.pd.no:'–'}</td><td class="num">${s.pd?nn(s.pd.n):'–'}</td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Belum ada periode.</td></tr>'}
   </tbody></table></div></td></tr>`:''}`}).join('')}
 </tbody></table></div>`:'<div class="empty">Belum ada tagihan rutin. Tambahkan BPJS, internet, hosting, domain, dan tagihan berkala lainnya.</div>'}
 <p class="note" style="margin:12px 0 0">Alurnya: Admin Keuangan klik <b>Ajukan bayar</b> → Direktur menyetujui di Pengajuan Dana → Admin Keuangan mencairkan. Setelah dicairkan, periode itu otomatis tercatat lunas dan uangnya tercatat di arus kas dengan akun biaya yang dipilih. Pengingat muncul di lonceng mulai H-sekian sebelum jatuh tempo sampai dibayar.</p></div>`};
function rtSave(){const nama=$('rt-nama').value.trim(),e=$('rt-err'),mulai=$('rt-mulai').value;if(!nama){e.textContent='Isi nama tagihan.';return}if(!mulai){e.textContent='Isi tanggal jatuh tempo pertama.';return}
 const d={nama,vendor:$('rt-vendor').value.trim(),freq:$('rt-freq').value,mulai,ingat:Math.max(0,+$('rt-ingat').value||0),nominal:readFileNum('rt-n'),coa:$('rt-coa').value,kas:$('rt-kas').value,ket:$('rt-ket').value.trim()};
 if(rtEdit){Object.assign(RUTIN.find(t=>t.id===rtEdit),d);audit('Mengubah tagihan rutin '+nama)}else{RUTIN.push({id:'T'+uid(),aktif:true,...d});audit('Menambah tagihan rutin '+nama)}
 toast('Tagihan rutin "'+nama+'" disimpan.');rtForm=false;rtEdit=null;render()}
function rtTog(id){const t=RUTIN.find(x=>x.id===id);t.aktif=t.aktif===false;audit((t.aktif?'Mengaktifkan':'Menonaktifkan')+' tagihan rutin '+t.nama);toast(t.nama+(t.aktif?' aktif lagi.':' dinonaktifkan. Pengingatnya berhenti.'));render()}
function rtAjukan(id,per,due){const t=RUTIN.find(x=>x.id===id),n=readFileNum('rb-'+id);if(!n){toast('Isi nominal tagihan.');return}if(!t.kas){toast('Pilih kas pembayaran di pengaturan tagihan.');return}
 const no=pdNo(),lbl=BLNF[+per.slice(5)-1]+' '+per.slice(0,4);
 PD.unshift({no,tgl:today,judul:'Tagihan rutin: '+t.nama+' ('+lbl+')',oleh:meUser().nama+' ('+ROLE+')',plt:'',kas:t.kas,coa:t.coa,n,butuh:due,status:'Diajukan',rinci:(t.vendor?'Dibayar ke '+t.vendor+'. ':'')+'Jatuh tempo '+tg(due)+'.'+(t.ket?' '+t.ket:''),rutin:{id,per}});
 audit('Mengajukan pembayaran tagihan rutin '+t.nama+' '+lbl+' '+rp(n));toast('Pengajuan '+no+' untuk '+t.nama+' '+lbl+' dikirim ke Direktur.');render()}

/* =====================================================================
   FEE MARKETING BULANAN (Direktur, Admin Keuangan, GM)
   ===================================================================== */
let FMS=[],FM=[],fmBln='',fmSetOpen=false,fmNewPen=false;
const FM_DEF={id:'set',skema:[{id:'kemnaker',nama:'Kemnaker',tarif:175000,target:10},{id:'bnsp',nama:'BNSP',tarif:125000,target:10}],ihtPct:15,pph:5,sumber:['CS'],penerima:[]};
const fmSet=()=>FMS.find(x=>x.id==='set')||JSON.parse(JSON.stringify(FM_DEF));
function fmSetEdit(){let s=FMS.find(x=>x.id==='set');if(!s){s=JSON.parse(JSON.stringify(FM_DEF));FMS.push(s)}return s}
const fmSk=id=>fmSet().skema.find(k=>k.id===id);
const fmMonth=p=>(p.mulai||p.bln+'-01').slice(0,7);
function fmBatch(p,S){S=S||fmSet();const aktif=PES.filter(x=>x.plt===p.kode&&!x.batal),cs=aktif.filter(x=>S.sumber.includes(srcJ(x.src))).length;
 if(p.tipe==='IHT'){const profit=batchRevenue(p)-batchCost(p).total-abatTotal(p.kode),ok=!p.src||S.sumber.includes(srcJ(p.src));return {kode:p.kode,nama:p.nama,tipe:'IHT',skema:'In-house',peserta:+p.peserta||0,cs:ok?+p.peserta||0:0,target:0,dasar:'15% × profit '+rp(profit),fee:ok&&profit>0?Math.round(profit*(+S.ihtPct||0)/100):0,memenuhi:ok&&profit>0,ket:ok?'':'klien dari '+srcJ(p.src)+' (dapat fee rekom)'}}
 const sk=fmSk(p.skema),target=+(p.targetMin||(sk?sk.target:0))||0,tarif=sk?+sk.tarif:0;
 return {kode:p.kode,nama:p.nama,tipe:'Reguler',skema:sk?sk.nama:'Belum diatur',peserta:aktif.length,cs,target,dasar:cs+' peserta CS × '+rp(tarif),fee:cs*tarif,memenuhi:!!sk&&aktif.length>=target,ket:sk?'':'pilih skema'}}
const fmDoc=b=>FM.find(x=>x.id==='FM-'+b);
const fmPdOf=d=>d&&d.pd?PD.find(p=>p.no===d.pd):null;
function fmMonths(){const s=new Set(PLT.map(fmMonth));s.add(thisYM());return [...s].filter(Boolean).sort().reverse()}
function fmCalc(bln){const d=fmDoc(bln),pd=fmPdOf(d),locked=pd&&pd.status!=='Ditolak';
 if(locked)return {locked:true,doc:d,pd,rows:d.rows,pen:d.pen,total:d.total,pph:d.pph};
 const S=fmSet(),rows=PLT.filter(p=>fmMonth(p)===bln).map(p=>{const b=fmBatch(p,S);const c=d&&d.cair&&d.cair[p.kode]!==undefined?d.cair[p.kode]:b.memenuhi;return {...b,cair:!!c}});
 const total=rows.filter(r=>r.cair).reduce((s,r)=>s+r.fee,0),pphPct=+S.pph||0;
 const pen=S.penerima.map(x=>{const bruto=Math.round(total*(+x.persen||0)/100),pph=Math.round(bruto*pphPct/100);return {...x,bruto,pph,neto:bruto-pph}});
 return {locked:false,doc:d,pd:null,rows,pen,total,pph:pphPct}}
VIEWS.fee=()=>{const r=ROLES[ROLE],ed=r.kelola,S=fmSet(),ms=fmMonths();if(!fmBln||!ms.includes(fmBln))fmBln=thisYM();
 const C=fmCalc(fmBln),sumP=S.penerima.reduce((s,x)=>s+(+x.persen||0),0),bagi=C.pen.reduce((s,x)=>s+x.bruto,0),lbl=BLNF[+fmBln.slice(5)-1]+' '+fmBln.slice(0,4);
 const st=C.pd?(!C.pd.status?'<span class="pill p-tr">Sudah diajukan</span>':C.pd.status==='Dicairkan'?'<span class="pill p-in">Sudah dibayar</span>':C.pd.status==='Disetujui'?'<span class="pill p-tr">Disetujui, siap dicairkan</span>':'<span class="pill p-warn">Menunggu persetujuan Direktur</span>'):'<span class="pill p-mut">Belum diajukan</span>';
 return `<div class="card"><div class="filters">
  <div class="field"><label for="fm-b">Bulan</label><select id="fm-b" onchange="fmBln=this.value;render()">${ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),fmBln)).join('')}</select></div>
  <div class="sum" style="margin-left:auto"><span>Status ${st}${C.pd?' <span class="mono mut">'+C.pd.no+'</span>':''}</span></div>
  <div class="row"><button class="btn sm" onclick="fmPdf()">Unduh rekap PDF</button><button class="btn sm" onclick="fmSetOpen=!fmSetOpen;render()">${fmSetOpen?'Tutup pengaturan':'Pengaturan fee'}</button></div></div>
  <p class="mut" style="font-size:12.5px;margin:8px 0 0">Batch masuk ke bulan tanggal mulainya. Batch 30 Nov – 5 Des dihitung bulan November.</p></div>
 ${fmSetOpen?fmSetView(ed):''}
 <div class="grid g4"><div class="card kpi"><span class="l">Batch bulan ini</span><span class="v">${C.rows.length}</span><span class="d">${C.rows.filter(x=>x.cair).length} dicentang cair</span></div>
  <div class="card kpi"><span class="l">Total fee marketing</span><span class="v">${rp(C.total)}</span><span class="d">dari batch yang dicentang</span></div>
  <div class="card kpi"><span class="l">Dibagikan ke karyawan</span><span class="v">${rp(bagi)}</span><span class="d">${C.locked?'':sumP+'% dari total'}${C.total-bagi>0?' · sisa '+rp(C.total-bagi)+' tetap di perusahaan':''}</span></div>
  <div class="card kpi"><span class="l">Diterima bersih</span><span class="v in">${rp(C.pen.reduce((s,x)=>s+x.neto,0))}</span><span class="d">setelah PPh 21 ${String(C.pph).replace('.',',')}%</span></div></div>
 <div class="card"><h2>Batch ${lbl} <small>${C.locked?'terkunci karena sudah diajukan':'centang batch yang fee marketingnya bisa cair'}</small></h2>
 ${C.rows.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Cair</th><th>Batch</th><th>Tipe / skema</th><th class="num">Peserta</th><th class="num">Dari CS</th><th class="num">Target min.</th><th>Dasar hitung</th><th class="num">Fee</th><th>Keterangan</th></tr></thead><tbody>
 ${C.rows.map(b=>{const p=PLT.find(q=>q.kode===b.kode)||{};const canSk=ed&&!C.locked&&b.tipe==='Reguler';
  return `<tr><td><input type="checkbox" aria-label="Cair ${esc(b.nama)}" ${b.cair?'checked':''} ${ed&&!C.locked?'':'disabled'} onchange="fmCair('${b.kode}',this.checked)"></td><td><span class="mono">${b.kode}</span><div>${esc(b.nama)}</div></td>
  <td>${b.tipe}${canSk?`<div><select aria-label="Skema" onchange="fmSkema('${b.kode}',this.value)">${opt('','Pilih skema…',p.skema||'')+S.skema.map(k=>opt(k.id,k.nama,p.skema||'')).join('')}</select></div>`:'<div class="mut" style="font-size:12px">'+esc(b.skema)+'</div>'}</td>
  <td class="num">${b.peserta}</td><td class="num">${b.cs}</td><td class="num">${b.tipe==='IHT'?'–':canSk?`<input aria-label="Target minimal" type="number" min="0" value="${b.target}" style="width:64px" onchange="fmTarget('${b.kode}',this.value)">`:b.target}</td>
  <td style="font-size:12.5px">${b.dasar}</td><td class="num"><b>${nn(b.fee)}</b></td>
  <td>${b.ket?'<span class="mut" style="font-size:12px">'+esc(b.ket)+'</span>':b.tipe==='IHT'?(b.memenuhi?'<span class="pill p-in">Profit positif</span>':'<span class="pill p-out">Tidak ada profit</span>'):(b.memenuhi?'<span class="pill p-in">Memenuhi target</span>':`<span class="pill p-warn">Kurang ${b.target-b.peserta} peserta</span>`)}</td></tr>`}).join('')}
 </tbody><tfoot><tr><td colspan="7">Total fee marketing yang cair</td><td class="num">${nn(C.total)}</td><td></td></tr></tfoot></table></div>`:'<div class="empty">Tidak ada batch yang mulai di bulan ini.</div>'}</div>
 <div class="card"><h2>Pembagian ke karyawan</h2>
 ${C.pen.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Jabatan</th><th class="num">Persentase</th><th class="num">Bruto</th><th class="num">PPh 21</th><th class="num">Diterima</th><th></th></tr></thead><tbody>
 ${C.pen.map((x,i)=>`<tr><td><b>${esc(x.nama)}</b></td><td>${esc(x.jabatan||'')}</td><td class="num">${String(x.persen).replace('.',',')}%</td><td class="num">${nn(x.bruto)}</td><td class="num">${x.pph?'('+nn(x.pph)+')':'–'}</td><td class="num"><b>${nn(x.neto)}</b></td><td><button class="btn sm" onclick="fmSlip(${i})">Slip PDF</button></td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${nn(bagi)}</td><td class="num">${nn(C.pen.reduce((s,x)=>s+x.pph,0))}</td><td class="num">${nn(C.pen.reduce((s,x)=>s+x.neto,0))}</td><td></td></tr></tfoot></table></div>`:`<div class="empty">Belum ada penerima. ${ed?'Tambahkan di Pengaturan fee.':''}</div>`}
 ${r.cair&&!C.locked&&C.total>0&&C.pen.length?`<div class="row" style="margin-top:12px"><label for="fm-kas" class="mut" style="font-size:13px">Dibayar dari</label><select id="fm-kas">${kasOpts((KAS.filter(k=>!k.arsip).sort((x,y)=>saldo(y.id)-saldo(x.id))[0]||{}).id)}</select><button class="btn pri" onclick="fmAjukan()">Ajukan pembayaran fee marketing ${lbl}</button><span class="mut" style="font-size:12.5px">Dibayarkan ${rp(C.pen.reduce((s,x)=>s+x.neto,0))} ke karyawan. PPh 21 ${rp(C.pen.reduce((s,x)=>s+x.pph,0))} dicatat sebagai utang pajak untuk disetor.</span></div>`:''}
 ${C.pd&&C.pd.status==='Disetujui'&&r.cair?`<div class="row" style="margin-top:12px"><a class="btn pri" style="text-decoration:none" href="#pengajuan">Cairkan di Pengajuan Dana</a></div>`:''}
 <p class="note" style="margin:12px 0 0">Aturan hitung: batch <b>in-house</b> = ${String(S.ihtPct).replace('.',',')}% × profit batch (pendapatan − biaya batch, termasuk fee rekom). Batch <b>reguler</b> = jumlah peserta yang sumbernya ${S.sumber.join(' / ')} × tarif skema, dan hanya bisa cair kalau total peserta batch memenuhi target minimal. Setelah diajukan, angka bulan itu terkunci; kalau Direktur menolak, bulan itu bisa diubah lagi.</p></div>`};
function fmSetView(ed){const S=fmSet(),dis=ed?'':'disabled',sumP=S.penerima.reduce((s,x)=>s+(+x.persen||0),0);
 return `<div class="card"><h2>Pengaturan fee marketing ${ed?'':'<small>hanya Admin Keuangan dan Direktur yang bisa mengubah</small>'}</h2>
 <div class="grid g2"><div><div class="kpi"><span class="l">Tarif per peserta (batch reguler)</span></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Skema</th><th class="num">Tarif / peserta</th><th class="num">Target min.</th>${ed?'<th></th>':''}</tr></thead><tbody>
  ${S.skema.map(k=>`<tr><td><input aria-label="Nama skema" value="${esc(k.nama)}" style="width:120px" ${dis} onchange="fmSkSet('${k.id}','nama',this.value)"></td><td class="num"><input aria-label="Tarif" inputmode="numeric" value="${k.tarif}" style="width:110px;text-align:right" ${dis} onchange="fmSkSet('${k.id}','tarif',this.value)"></td><td class="num"><input aria-label="Target minimal" type="number" min="0" value="${k.target}" style="width:64px" ${dis} onchange="fmSkSet('${k.id}','target',this.value)"></td>${ed?`<td><button class="btn sm danger" onclick="fmSkDel('${k.id}')">Hapus</button></td>`:''}</tr>`).join('')}
  </tbody></table></div>${ed?`<button class="btn sm" style="margin-top:8px" onclick="fmSkAdd()">+ Tambah skema</button>`:''}
  <p class="mut" style="font-size:12px">Target minimal di sini jadi nilai awal. Target tiap batch bisa diubah langsung di tabel batch.</p></div>
 <div><div class="form">
  <div class="field"><label for="fs-iht">Batch in-house: % dari profit</label><input id="fs-iht" type="number" min="0" step="0.5" value="${S.ihtPct}" ${dis} onchange="fmSetVal('ihtPct',this.value)"></div>
  <div class="field"><label for="fs-pph">Potongan PPh 21 (%)</label><input id="fs-pph" type="number" min="0" step="0.5" value="${S.pph}" ${dis} onchange="fmSetVal('pph',this.value)"></div>
  <div class="field full"><label>Peserta yang dihitung fee marketing (berdasarkan sumber pendaftar)</label><div class="row">${SRC_J.map(j=>`<label class="row" style="font-size:13px;gap:6px"><input type="checkbox" ${S.sumber.includes(j)?'checked':''} ${dis} onchange="fmSumber('${j}',this.checked)"> ${j}</label>`).join('')}</div></div></div></div></div>
 <h2 style="margin-top:16px">Penerima fee marketing <small>total ${String(sumP).replace('.',',')}%${sumP<100?' · sisa '+(100-sumP)+'% tetap di perusahaan':''}</small></h2>
 <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Jabatan</th><th class="num">Persentase</th>${ed?'<th></th>':''}</tr></thead><tbody>
 ${S.penerima.map(x=>`<tr><td><input aria-label="Nama" value="${esc(x.nama)}" ${dis} onchange="fmPen('${x.id}','nama',this.value)"></td><td><input aria-label="Jabatan" value="${esc(x.jabatan||'')}" ${dis} onchange="fmPen('${x.id}','jabatan',this.value)"></td><td class="num"><input aria-label="Persen" type="number" min="0" max="100" step="0.5" value="${x.persen}" style="width:80px" ${dis} onchange="fmPen('${x.id}','persen',this.value)"></td>${ed?`<td><button class="btn sm danger" onclick="fmPenDel('${x.id}')">Hapus</button></td>`:''}</tr>`).join('')||'<tr><td colspan="4" class="mut">Belum ada penerima.</td></tr>'}
 </tbody></table></div>
 ${ed?`<div class="row" style="margin-top:10px"><input id="fp-nama" placeholder="Nama" style="min-width:160px"><input id="fp-jab" placeholder="Jabatan, mis. Manajer Marketing" style="min-width:200px"><input id="fp-pct" type="number" min="0" max="100" step="0.5" placeholder="%" style="width:80px"><button class="btn pri" onclick="fmPenAdd()">Tambah penerima</button><span class="err" id="fp-err"></span></div>`:''}
 <p class="mut" style="font-size:12px;margin:8px 0 0">Perubahan pengaturan berlaku untuk bulan yang belum diajukan. Bulan yang sudah diajukan memakai angka saat diajukan.</p></div>`}
function fmSetVal(k,v){fmSetEdit()[k]=Math.max(0,+v||0);audit('Mengubah pengaturan fee marketing ('+k+')');render()}
function fmSumber(j,on){const s=fmSetEdit();s.sumber=on?[...new Set([...s.sumber,j])]:s.sumber.filter(x=>x!==j);audit('Mengubah sumber peserta fee marketing');render()}
function fmSkSet(id,k,v){const s=fmSetEdit(),x=s.skema.find(q=>q.id===id);if(!x)return;x[k]=k==='nama'?(v.trim()||x.nama):Math.max(0,parseInt(String(v).replace(/\D/g,''))||0);audit('Mengubah skema fee '+x.nama);render()}
function fmSkAdd(){const s=fmSetEdit();s.skema.push({id:'S'+uid(),nama:'Skema baru',tarif:0,target:10});render()}
function fmSkDel(id){const s=fmSetEdit();s.skema=s.skema.filter(x=>x.id!==id);audit('Menghapus skema fee');render()}
function fmPen(id,k,v){const s=fmSetEdit(),x=s.penerima.find(q=>q.id===id);if(!x)return;if(k==='persen'){const n=Math.max(0,+v||0),other=s.penerima.filter(q=>q.id!==id).reduce((a,q)=>a+(+q.persen||0),0);if(other+n>100){toast('Total persentase tidak boleh lebih dari 100%.');render();return}x.persen=n}else x[k]=v.trim();audit('Mengubah penerima fee marketing '+x.nama);render()}
function fmPenAdd(){const nm=$('fp-nama').value.trim(),pct=+$('fp-pct').value||0,e=$('fp-err'),s=fmSetEdit();if(!nm||!pct){e.textContent='Isi nama dan persentase.';return}
 if(s.penerima.reduce((a,q)=>a+(+q.persen||0),0)+pct>100){e.textContent='Total persentase tidak boleh lebih dari 100%.';return}
 s.penerima.push({id:'P'+uid(),nama:nm,jabatan:$('fp-jab').value.trim(),persen:pct});audit('Menambah penerima fee marketing '+nm+' '+pct+'%');render()}
function fmPenDel(id){const s=fmSetEdit();s.penerima=s.penerima.filter(x=>x.id!==id);audit('Menghapus penerima fee marketing');render()}
function fmDocEdit(bln){let d=fmDoc(bln);if(!d){d={id:'FM-'+bln,bulan:bln,cair:{}};FM.push(d)}if(!d.cair)d.cair={};return d}
function fmCair(kode,on){fmDocEdit(fmBln).cair[kode]=on;render()}
function fmSkema(kode,v){const p=PLT.find(q=>q.kode===kode);p.skema=v;const sk=fmSk(v);if(sk&&!p.targetMin)p.targetMin=sk.target;audit('Mengatur skema batch '+kode);render()}
function fmTarget(kode,v){const p=PLT.find(q=>q.kode===kode);p.targetMin=Math.max(0,+v||0);audit('Mengatur target minimal batch '+kode);render()}
function fmAjukan(){const C=fmCalc(fmBln),lbl=BLNF[+fmBln.slice(5)-1]+' '+fmBln.slice(0,4);if(!C.total||!C.pen.length)return;const k=KAS.find(x=>x.id===($('fm-kas')||{}).value)||KAS.find(x=>!x.arsip);if(!k){toast('Belum ada kas.');return}
 const neto=C.pen.reduce((s,x)=>s+x.neto,0),pph=C.pen.reduce((s,x)=>s+x.pph,0),no=pdNo(),d=fmDocEdit(fmBln);
 Object.assign(d,{rows:C.rows,pen:C.pen,total:C.total,pph:C.pph,pphRp:pph,neto,pd:no,tgl:today,by:meUser().nama});
 PD.unshift({no,tgl:today,judul:'Fee marketing karyawan '+lbl,oleh:meUser().nama+' ('+ROLE+')',plt:'',kas:k.id,coa:'6-1110',n:neto,butuh:addDays(today,5),status:'Diajukan',rinci:C.pen.map(x=>x.nama+' ('+x.persen+'%): '+rp(x.neto)).join('; ')+'. Total fee '+rp(C.total)+', PPh 21 '+rp(pph)+'.',fm:d.id});
 audit('Mengajukan fee marketing '+lbl+' '+rp(neto));toast('Pengajuan '+no+' fee marketing '+lbl+' dikirim ke Direktur.');render()}
/* rekap & slip PDF */
async function fmPdfHead(doc,title,sub){const P=SET.perusahaan||{},W=doc.internal.pageSize.getWidth(),M=15,blue=[11,111,191],ink=[16,35,58],mut=[91,110,130];
 try{doc.addImage(await imgData('assets/logo-dark.png'),'PNG',M,12,58,8.6)}catch(e){}
 const hdrW=W-2*M-64,lh=3.7;doc.setFontSize(8.5);doc.setFont('helvetica','bold');doc.setTextColor(...ink);let hy=13;doc.splitTextToSize(String(P.nama||''),hdrW).forEach(t=>{doc.text(t,W-M,hy,{align:'right'});hy+=lh});
 doc.setFont('helvetica','normal');doc.setTextColor(...mut);[P.alamat,P.npwp?'NPWP '+P.npwp:''].filter(Boolean).forEach(t=>doc.splitTextToSize(String(t),hdrW).forEach(l=>{doc.text(l,W-M,hy,{align:'right'});hy+=lh}));
 const y0=Math.max(25,hy+1);doc.setDrawColor(...blue);doc.setLineWidth(0.6);doc.line(M,y0,W-M,y0);
 doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(...blue);doc.text(title,M,y0+8);doc.setFontSize(11);doc.setTextColor(...ink);doc.text(sub,M,y0+15);doc.setFont('helvetica','normal');return y0+21}
async function fmPdf(){if(!window.jspdf){toast('Pembuat PDF belum termuat.');return}const C=fmCalc(fmBln),lbl=BLNF[+fmBln.slice(5)-1]+' '+fmBln.slice(0,4),doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),M=15,f=n=>'Rp '+Math.round(n).toLocaleString('id-ID');
 let y=await fmPdfHead(doc,'REKAP FEE MARKETING','Bulan '+lbl);const st={fontSize:8.5,cellPadding:1.8,textColor:[16,35,58],lineColor:[216,227,238],lineWidth:0.1},hs={fillColor:[234,243,251],textColor:[16,35,58],fontStyle:'bold'};
 doc.autoTable({startY:y,margin:{left:M,right:M},head:[['Batch','Tipe / skema','Peserta','Dari CS','Target','Dasar hitung','Fee','Cair']],body:C.rows.map(b=>[b.kode+'\n'+b.nama,b.tipe+' / '+b.skema,b.peserta,b.cs,b.tipe==='IHT'?'-':b.target,b.dasar.replace('×','x'),f(b.fee),b.cair?'Ya':'Tidak']),foot:[[{content:'Total fee marketing yang cair',colSpan:6,styles:{halign:'right'}},f(C.total),'']],styles:st,headStyles:hs,footStyles:hs,columnStyles:{0:{cellWidth:46},1:{cellWidth:24},2:{halign:'right',cellWidth:15},3:{halign:'right',cellWidth:13},4:{halign:'right',cellWidth:14},6:{halign:'right',cellWidth:25},7:{cellWidth:13}}});
 doc.autoTable({startY:doc.lastAutoTable.finalY+7,margin:{left:M,right:M},head:[['Nama','Jabatan','%','Bruto','PPh 21','Diterima']],body:C.pen.map(x=>[x.nama,x.jabatan||'',String(x.persen).replace('.',',')+'%',f(x.bruto),f(x.pph),f(x.neto)]),
  foot:[[{content:'Total',colSpan:3,styles:{halign:'right'}},f(C.pen.reduce((s,x)=>s+x.bruto,0)),f(C.pen.reduce((s,x)=>s+x.pph,0)),f(C.pen.reduce((s,x)=>s+x.neto,0))]],styles:st,headStyles:hs,footStyles:hs,columnStyles:{2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'}}});
 doc.save('Rekap fee marketing '+lbl+'.pdf');audit('Mengunduh rekap fee marketing '+lbl)}
async function fmSlip(i){if(!window.jspdf){toast('Pembuat PDF belum termuat.');return}const C=fmCalc(fmBln),x=C.pen[i],lbl=BLNF[+fmBln.slice(5)-1]+' '+fmBln.slice(0,4),doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'}),M=15,f=n=>'Rp '+Math.round(n).toLocaleString('id-ID'),P=SET.perusahaan||{};
 let y=await fmPdfHead(doc,'SLIP FEE MARKETING','Bulan '+lbl);
 const st={fontSize:8.5,cellPadding:1.8,textColor:[16,35,58],lineColor:[216,227,238],lineWidth:0.1},hs={fillColor:[234,243,251],textColor:[16,35,58],fontStyle:'bold'};
 doc.setFontSize(10);doc.setFont('helvetica','bold');doc.setTextColor(16,35,58);doc.text('Rincian fee marketing per batch',M,y);doc.setFont('helvetica','normal');
 doc.autoTable({startY:y+3,margin:{left:M,right:M},head:[['Batch','Tipe / skema','Peserta','Dari CS','Target','Dasar hitung','Fee','Cair']],body:C.rows.map(b=>[b.kode+'\n'+b.nama,b.tipe+' / '+b.skema,b.peserta,b.cs,b.tipe==='IHT'?'-':b.target,b.dasar.replace('×','x'),f(b.fee),b.cair?'Ya':'Tidak']),
  foot:[[{content:'Total fee marketing yang cair',colSpan:6,styles:{halign:'right'}},f(C.total),'']],styles:st,headStyles:hs,footStyles:hs,columnStyles:{0:{cellWidth:46},1:{cellWidth:24},2:{halign:'right',cellWidth:15},3:{halign:'right',cellWidth:13},4:{halign:'right',cellWidth:14},6:{halign:'right',cellWidth:25},7:{cellWidth:13}},
  didParseCell:d=>{if(d.section==='body'&&d.column.index===7)d.cell.styles.textColor=d.cell.raw==='Ya'?[19,119,74]:[150,150,150]}});
 doc.setFontSize(10);doc.setFont('helvetica','bold');doc.text('Bagian penerima',M,doc.lastAutoTable.finalY+9);doc.setFont('helvetica','normal');
 doc.autoTable({startY:doc.lastAutoTable.finalY+12,margin:{left:M,right:M},theme:'plain',body:[['Nama',x.nama],['Jabatan',x.jabatan||'-'],['Total fee marketing bulan ini',f(C.total)],['Bagian ('+String(x.persen).replace('.',',')+'%)',f(x.bruto)],['Potongan PPh 21 ('+String(C.pph).replace('.',',')+'%)','-'+f(x.pph)],['Diterima',f(x.neto)]],styles:{fontSize:10,cellPadding:1.6,textColor:[16,35,58]},columnStyles:{0:{cellWidth:70},1:{halign:'right'}},tableWidth:130,didParseCell:d=>{if(d.row.index===5)d.cell.styles.fontStyle='bold'}});
 if(doc.lastAutoTable.finalY>250)doc.addPage();
 const W=doc.internal.pageSize.getWidth(),yy=doc.lastAutoTable.finalY>250?25:doc.lastAutoTable.finalY+12;doc.setFontSize(9.5);doc.text((P.kota||'Jakarta')+', '+tgF(today),W-M-30,yy,{align:'center'});doc.text('Admin Keuangan',W-M-30,yy+24,{align:'center'});doc.text('Penerima',M+30,yy,{align:'center'});doc.text(x.nama,M+30,yy+24,{align:'center'});
 doc.save('Slip fee marketing '+x.nama+' '+lbl+'.pdf');audit('Mengunduh slip fee marketing '+x.nama+' '+lbl)}

/* ---------- sambungan: menu, akses, pengingat, jurnal ---------- */
TITLES.rutin=['Tagihan Rutin','BPJS, internet, hosting, domain, dan tagihan berkala lain'];
TITLES.fee=['Fee Marketing Bulanan','Rekap fee marketing per bulan dan pembagian ke karyawan'];
MENU.forEach(g=>{if(g[0]==='Dokumen')g[1].push(['rutin','Tagihan Rutin','']);if(g[0]==='Pelatihan')g[1].splice(2,0,['fee','Fee Marketing','']) });
ROLES['General Manager'].views.push('fee');
const _reminders0=reminders;
reminders=function(){const r=_reminders0(),R=ROLES[ROLE];
 if(R.cair||ROLE==='Direktur')RUTIN.filter(t=>t.aktif!==false).forEach(t=>rtOpen(t).forEach(x=>{if(x.st==='Diajukan'&&!R.approve)return;if(x.st==='Disetujui'&&!R.cair)return;
  const lbl=BLNF[+x.per.slice(5)-1]+' '+x.per.slice(0,4);
  r.push({lv:x.d>0?'high':'mid',t:(x.st==='Disetujui'?'Siap dicairkan: ':x.st==='Diajukan'?'Tagihan rutin menunggu persetujuan: ':x.d>0?'Tagihan rutin terlambat: ':'Tagihan rutin jatuh tempo: ')+esc(t.nama)+' '+lbl,d:(t.vendor?esc(t.vendor)+' · ':'')+'jatuh tempo '+tg(x.due)+(x.d>0?' (telat '+x.d+' hari)':x.d===0?' (hari ini)':' ('+(-x.d)+' hari lagi)')+(t.nominal?' · perkiraan '+rp(t.nominal):''),go:x.st==='Diajukan'||x.st==='Disetujui'?"location.hash='pengajuan'":"location.hash='rutin'",btn:x.st==='Disetujui'?'Cairkan':x.st==='Diajukan'?'Tinjau':'Ajukan bayar'})}));
 return r.filter(x=>{const m=/location\.hash='([a-z-]+)'/.exec(x.go||'');return !m||can(m[1])}).sort((a,b)=>({high:0,mid:1,low:2}[a.lv]-{high:0,mid:1,low:2}[b.lv]))};
const _journal0=journal;
journal=function(){const fresh=!(_JC&&_JC.rc===RC),J=_journal0();if(!fresh||J._fm)return J;J._fm=1;
 FM.forEach(d=>{const p=d.pd&&PD.find(q=>q.no===d.pd);if(!p||p.status!=='Dicairkan'||!d.pphRp)return;const t=(TRX.find(x=>(x.ket||'').startsWith('Pencairan '+p.no))||{}).tgl;if(!t)return;
  J.push({t,a:'6-1110',v:Math.round(d.pphRp),r:'PPh 21 fee marketing'},{t,a:'2-1301',v:-Math.round(d.pphRp),r:'PPh 21 fee marketing'})});return J};
function ensureCoa(){if(!ROLES[ROLE]||!ROLES[ROLE].kelola)return;if(!COA.some(c=>c[0]==='6-1110')){COA.push(['6-1110','Fee Marketing Karyawan','Beban Operasional']);COA.sort((a,b)=>a[0]<b[0]?-1:1)}}
const _derive0=derive;derive=function(){_derive0();ensureCoa()};

/* koleksi baru */
COLS.push('rutin','fm','fmset');
const _getCol0=getCol,_setCol0=setCol;
getCol=function(c){return c==='rutin'?RUTIN:c==='fm'?FM:c==='fmset'?FMS:_getCol0(c)};
setCol=function(c,v){if(c==='rutin')RUTIN=v;else if(c==='fm')FM=v;else if(c==='fmset')FMS=v;else _setCol0(c,v)};


/* ---------- tampilan halaman login (bertema) ---------- */
function loginShell(card){return `<div class="lg-bg" aria-hidden="true"><span class="b1"></span><span class="b2"></span><span class="b3"></span></div>
<div class="lg-shell"><div class="lg-form">${card}</div>
<div class="lg-art" aria-hidden="true"><svg class="lg-wave" viewBox="0 0 60 600" preserveAspectRatio="none"><path d="M0 0H22c-26 40 18 80-6 125s30 80 4 130 26 85 0 130 24 85-2 125-8 60-2 90H0Z" fill="currentColor"/></svg>
<div class="lg-art-in">${LG_SVG}
<h2>Keuangan perusahaan rapi dalam satu tempat.</h2>
<ul><li>Arus kas semua rekening</li><li>Batch pelatihan &amp; margin</li><li>Neraca &amp; laba rugi otomatis</li></ul></div></div></div>`}
const LG_SVG=`<svg class="lg-ill" viewBox="0 0 420 300" role="img"><title>Ilustrasi keuangan</title>
<ellipse cx="210" cy="272" rx="190" ry="16" fill="#ffffff" opacity=".18"/>
<ellipse cx="215" cy="140" rx="185" ry="110" fill="#ffffff" opacity=".10"/>
<g><rect x="108" y="38" width="210" height="146" rx="10" fill="#14314f"/><rect x="118" y="48" width="190" height="122" rx="5" fill="#1d4570"/>
<g stroke="#ffffff" stroke-opacity=".12"><path d="M128 80H298M128 108H298M128 136H298"/></g>
<path d="M130 158 158 140 182 148 206 118 232 128 258 96 296 74V160H130Z" fill="#5fb3ff" opacity=".45"/>
<path d="M130 158 158 140 182 148 206 118 232 128 258 96 296 74" fill="none" stroke="#9fd2ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#ffffff"><circle cx="158" cy="140" r="3.5"/><circle cx="206" cy="118" r="3.5"/><circle cx="258" cy="96" r="3.5"/><circle cx="296" cy="74" r="4.5" fill="#2ee59d"/></g>
<rect x="198" y="184" width="30" height="40" fill="#14314f"/><rect x="168" y="222" width="90" height="10" rx="4" fill="#14314f"/></g>
<g><rect x="318" y="150" width="62" height="92" rx="9" fill="#ffffff"/><rect x="327" y="160" width="44" height="17" rx="3" fill="#d8ecff"/><text x="366" y="173" font-size="11" text-anchor="end" fill="#1c7be0" font-family="sans-serif" font-weight="700">Rp</text>
<g fill="#cfe4fb">${[0,1,2].map(r=>[0,1,2].map(c=>`<rect x="${327+c*15}" y="${185+r*16}" width="11" height="11" rx="2"/>`).join('')).join('')}</g><rect x="357" y="217" width="11" height="11" rx="2" fill="#2ee59d"/></g>
<g><path d="M48 236c0-34 16-58 40-58s40 24 40 58c0 8-6 12-14 12H62c-8 0-14-4-14-12Z" fill="#7cc4ff"/><path d="M70 178h36l-6-14H76Z" fill="#5aa9f0"/><rect x="68" y="174" width="40" height="8" rx="4" fill="#1c7be0"/>
<text x="88" y="230" font-size="34" text-anchor="middle" fill="#ffffff" font-family="sans-serif" font-weight="800">Rp</text></g>
<g>${[0,1,2,3,4].map(i=>`<ellipse cx="150" cy="${262-i*8}" rx="22" ry="7" fill="${i%2?'#ffc83d':'#f5a524'}"/>`).join('')}${[0,1,2].map(i=>`<ellipse cx="190" cy="${262-i*8}" rx="22" ry="7" fill="${i%2?'#ffc83d':'#f5a524'}"/>`).join('')}
<circle cx="292" cy="246" r="20" fill="#f5a524"/><circle cx="292" cy="246" r="14" fill="#ffc83d"/><text x="292" y="251" font-size="13" text-anchor="middle" fill="#b86e00" font-family="sans-serif" font-weight="800">Rp</text></g>
<g transform="translate(36 70)"><path d="M0 36a34 30 0 0 1 68 0Z" fill="#2ee59d"/><rect x="-6" y="34" width="80" height="8" rx="4" fill="#1fbf80"/><rect x="29" y="4" width="10" height="30" rx="4" fill="#1fbf80"/></g>
<g fill="#ffffff" opacity=".7"><circle cx="356" cy="58" r="4"/><circle cx="380" cy="96" r="2.5"/><circle cx="52" cy="40" r="3"/></g></svg>`;

/* =====================================================================
   IMPOR TRANSAKSI ARUS KAS DARI EXCEL (Admin Keuangan)
   ===================================================================== */
let tiOpen=false,tiRows=null,tiName='';
const TI_HDR=['Tanggal','Kas','Jenis','Akun','Keterangan','Batch','Nominal','Ke Kas'];
const tiKey=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function tiKas(v){const s=String(v||'').trim().toLowerCase();if(!s)return null;return KAS.find(k=>k.nama.toLowerCase()===s||k.id.toLowerCase()===s)||null}
function tiPlt(v){const s=String(v||'').trim().toLowerCase();if(!s)return {p:null};const ex=PLT.find(p=>p.kode.toLowerCase()===s);if(ex)return {p:ex};
 const w=s.split(/\s+/).filter(Boolean),m=PLT.filter(p=>{const t=(p.kode+' '+p.nama).toLowerCase();return w.every(x=>t.includes(x))});
 return m.length===1?{p:m[0]}:{err:m.length?'Batch "'+v+'" cocok dengan '+m.length+' batch, tulis kode batchnya':'Batch "'+v+'" tidak ditemukan'}}
function tiParse(m){const g=(...ks)=>{for(const k of ks)if(m[k]!==undefined&&m[k]!=='')return m[k];return''};
 const tgl=toIso(g('tanggal','tgl')),jr=tiKey(g('jenis')),jenis=jr.startsWith('masuk')||jr==='terima'?'masuk':jr.startsWith('keluar')||jr==='kirim'?'keluar':(jr.startsWith('transfer')||jr.startsWith('pindah'))?'transfer':'';
 const n=Math.round(Math.abs(typeof g('nominal')==='number'?g('nominal'):parseFloat(String(g('nominal')).replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'))||0));
 const kas=tiKas(g('kas')),ke=tiKas(g('kekas','tujuan')),akunRaw=String(g('akun','coa')).trim(),akun=(akunRaw.match(/^\d-\d{4}/)||[''])[0],bt=tiPlt(g('batch','pelatihan'));
 const r={tgl,jenis,n,kas:kas&&kas.id,ke:ke&&ke.id,coa:akun,plt:bt.p?bt.p.kode:'',ket:String(g('keterangan','ket')).trim(),raw:{kas:g('kas'),ke:g('kekas','tujuan'),akun:akunRaw,batch:g('batch','pelatihan')}};
 if(!tgl)r.err='Tanggal kosong/tidak terbaca (pakai dd/mm/yyyy)';else if(tgl<dataMulai())r.err='Sebelum tanggal mulai pakai sistem ('+tgF(dataMulai())+')';else if(lockErr(tgl))r.err='Periode sudah ditutup buku';
 else if(!jenis)r.err='Jenis harus Masuk, Keluar, atau Transfer';else if(!n)r.err='Nominal kosong';else if(!kas)r.err='Kas "'+r.raw.kas+'" tidak ditemukan';else if(kas.arsip)r.err='Kas '+kas.nama+' sudah diarsipkan';
 else if(jenis==='transfer'&&!ke)r.err='Ke Kas "'+r.raw.ke+'" tidak ditemukan';else if(jenis==='transfer'&&ke.id===kas.id)r.err='Kas asal dan tujuan sama';
 else if(jenis!=='transfer'&&!COA.some(c=>c[0]===akun))r.err='Akun "'+akunRaw+'" belum ada di COA';else if(jenis!=='transfer'&&COA_OFF.has(akun))r.err='Akun '+akun+' nonaktif';
 else if(jenis!=='transfer'&&KAS.some(k=>k.coa===akun))r.err='Akun lawan tidak boleh akun kas, pakai jenis Transfer';else if(bt.err)r.err=bt.err;
 else if(jenis==='transfer'?TRF.some(t=>t.tgl===tgl&&t.dari===r.kas&&t.ke===r.ke&&+t.n===n):TRX.some(t=>t.tgl===tgl&&t.kas===r.kas&&t.coa===akun&&(jenis==='masuk'?+t.masuk:+t.keluar)===n&&(t.ket||'')===r.ket))r.err='Sudah ada transaksi yang sama (mungkin sudah pernah diimpor)';
 return r}
function tiRead(f){if(!f)return;if(!window.XLSX){toast('Pembaca file Excel belum termuat. Coba lagi sebentar.');return}const csv=/\.csv$/i.test(f.name);tiName=f.name;
 f.arrayBuffer().then(buf=>{try{const wb=XLSX.read(buf,{type:'array',cellDates:true,raw:csv});const ws=wb.Sheets[wb.SheetNames[0]];
  const rows=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true}).map(o=>{const m={};Object.keys(o).forEach(k=>m[tiKey(k)]=o[k]);return m}).filter(m=>Object.values(m).some(v=>v!==''));
  tiRows=rows.map(tiParse);const seen=new Set();tiRows.forEach(r=>{if(r.err)return;const k=[r.tgl,r.jenis,r.kas,r.ke,r.coa,r.n,r.ket].join('|');if(seen.has(k))r.warn='Baris kembar di file ini, periksa lagi';seen.add(k)});render()}catch(e){toast('File tidak bisa dibaca: '+e.message)}})}
function tiImport(){const ok=(tiRows||[]).filter(r=>!r.err);if(!ok.length)return;let a=0,b=0;
 ok.forEach(r=>{if(r.jenis==='transfer'){TRF.push({tgl:r.tgl,dari:r.kas,ke:r.ke,n:r.n,ket:r.ket||'Perpindahan dana'});b++}else{TRX.push({tgl:r.tgl,kas:r.kas,coa:r.coa,ket:r.ket||coaN(r.coa),plt:r.plt,masuk:r.jenis==='masuk'?r.n:0,keluar:r.jenis==='keluar'?r.n:0});a++}});
 audit('Mengimpor '+a+' transaksi kas dan '+b+' perpindahan dana dari '+tiName);toast(a+' transaksi dan '+b+' perpindahan dana diimpor.');tiRows=null;tiOpen=false;render()}
function tiTemplate(){if(!window.XLSX){toast('Pembaca file Excel belum termuat.');return}const k=(KAS.find(x=>!x.arsip)||{nama:'Rekening Induk'}).nama,k2=(KAS.filter(x=>!x.arsip)[1]||{nama:'Kas Kecil'}).nama;
 const ws=XLSX.utils.aoa_to_sheet([TI_HDR,['01/12/2026',k,'Keluar','6-1105','Biaya admin bank','',2500,''],['01/12/2026',k,'Keluar','5-1101','Honor narasumber','PLT-2611-01',2000000,''],['01/12/2026',k,'Masuk','7-1101','Bunga bank','',15000,''],['01/12/2026',k,'Transfer','','Isi kas kecil','',1000000,k2]]);
 const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Transaksi');XLSX.writeFile(wb,'Format impor arus kas.xlsx')}
function tiPanel(){const ok=(tiRows||[]).filter(r=>!r.err),bad=(tiRows||[]).filter(r=>r.err),sIn=ok.filter(r=>r.jenis==='masuk').reduce((s,r)=>s+r.n,0),sOut=ok.filter(r=>r.jenis==='keluar').reduce((s,r)=>s+r.n,0);
 return `<div class="card"><h2>Impor transaksi dari Excel <small>untuk banyak transaksi sekaligus</small><button class="btn sm" onclick="tiTemplate()">Unduh format</button></h2>
 <p class="mut" style="font-size:12.5px;margin:0 0 10px">Kolom: <b>${TI_HDR.join(', ')}</b>. Jenis diisi Masuk, Keluar, atau Transfer. Kas dan Ke Kas ditulis persis seperti di Kelola Kas. Akun ditulis kodenya (mis. 6-1105). Batch boleh kosong, atau diisi kode batch / kata kunci nama batch. Perpindahan dana cukup ditulis sekali di kas pengirim.</p>
 <div class="row"><input type="file" id="ti-file" accept=".xlsx,.xls,.csv" onchange="tiRead(this.files[0])">${tiRows?`<span class="mut">${esc(tiName)}: ${tiRows.length} baris, <b class="in">${ok.length} siap</b>${bad.length?`, <b class="out">${bad.length} bermasalah</b>`:''}</span>`:''}</div>
 ${tiRows?`<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kas</th><th>Jenis</th><th>Akun / ke kas</th><th>Keterangan</th><th>Batch</th><th class="num">Nominal</th><th>Status</th></tr></thead><tbody>
 ${tiRows.map(r=>`<tr${r.err?' style="background:var(--out-soft)"':''}><td class="num">${r.tgl?tg(r.tgl):'–'}</td><td>${r.kas?kasN(r.kas):esc(r.raw.kas)}</td><td>${r.jenis||'–'}</td><td>${r.jenis==='transfer'?'→ '+(r.ke?kasN(r.ke):esc(r.raw.ke)):'<span class="mono">'+esc(r.coa||r.raw.akun)+'</span> '+(r.coa?coaN(r.coa):'')}</td><td>${esc(r.ket)}</td><td class="mono">${r.plt||esc(r.raw.batch||'')}</td><td class="num">${nn(r.n)}</td><td>${r.err?'<span class="out" style="font-size:12.5px">'+esc(r.err)+'</span>':r.warn?'<span class="pill p-warn">'+esc(r.warn)+'</span>':'<span class="pill p-in">Siap</span>'}</td></tr>`).join('')}
 </tbody></table></div>
 <div class="row" style="margin-top:12px">${ok.length?`<button class="btn pri" onclick="tiImport()">Impor ${ok.length} transaksi</button>`:''}<button class="btn" onclick="tiRows=null;render()">Batal</button><span class="mut" style="font-size:12.5px">Masuk ${rp(sIn)} · Keluar ${rp(sOut)}${bad.length?' · baris bermasalah tidak ikut diimpor, perbaiki filenya lalu upload lagi':''}</span></div>`:''}</div>`}
const _arusKas0=VIEWS['arus-kas'];
VIEWS['arus-kas']=()=>{let h=_arusKas0();if(!ROLES[ROLE].cair)return h;
 h=h.replace('<button class="btn pri" onclick="addOpen=!addOpen;render()">',`<button class="btn" onclick="tiOpen=!tiOpen;tiRows=null;render()">${tiOpen?'Tutup impor':'Impor Excel'}</button><button class="btn pri" onclick="addOpen=!addOpen;render()">`);
 if(tiOpen){const i=h.indexOf('</div></div>')+12;h=h.slice(0,i)+tiPanel()+h.slice(i)}return h};

/* ---------- batalkan transaksi persediaan terakhir (salah input) ---------- */
function movLast(m){const L=MOV.filter(x=>x.item===m.item);return L[L.length-1]===m}
function movUndoBtn(m){if(!ROLES[ROLE].cair||!movLast(m)||lockErr(m.tgl))return'';const i=MOV.indexOf(m);return `<button class="btn sm danger" onclick="movUndo(${i})">Batalkan</button>`}
function movUndo(ix){const m=MOV[ix];if(!m||!movLast(m))return;const it=ITEMS.find(x=>x.id===m.item)||{nama:'',satuan:''};
 const lbl=(m.jenis==='beli'?'pembelian':m.jenis==='awal'?'stok awal':m.jenis==='pakai'?'pemakaian':'opname')+' '+Math.abs(m.qty)+' '+it.satuan+' '+it.nama+' tanggal '+tg(m.tgl);
 if(!confirm('Batalkan '+lbl+'?'+(m.jenis==='beli'?' Uang '+rp(m.qty*m.harga)+' dikembalikan ke saldo '+kasN(m.kas).replace(/&amp;/g,'&')+'.':'')))return;
 if(m.jenis==='beli'||m.jenis==='awal'){const s0=it.stok,s1=s0-m.qty;it.avg=s1>0?Math.round((s0*it.avg-m.qty*m.harga)/s1):0;it.stok=Math.max(0,s1);
  if(m.jenis==='beli'){const t=TRX.findIndex(t=>t.tgl===m.tgl&&t.kas===m.kas&&t.coa==='1-1601'&&+t.keluar===m.qty*m.harga);if(t>=0)TRX.splice(t,1)}}
 else it.stok-=m.qty;
 MOV.splice(ix,1);audit('Membatalkan '+lbl);toast('Dibatalkan: '+lbl+'. Silakan catat ulang dengan angka yang benar.');render()}

/* ---------- bukti transfer: PDF atau gambar, bisa drag & drop ---------- */
const BUKTI_IMG=/^image\//,BUKTI_EXT=/\.(pdf|jpe?g|png|webp|heic|heif)$/i;
function pdfErr(f){if(!f)return'Lampirkan bukti transfer (PDF atau foto/screenshot).';
 const img=BUKTI_IMG.test(f.type)||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name),pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);
 if(!img&&!pdf)return'File harus PDF atau gambar (JPG, PNG).';if(pdf&&f.size>5*1048576)return'Ukuran PDF maksimal 5 MB.';if(img&&f.size>25*1048576)return'Ukuran gambar terlalu besar (maks. 25 MB).';return''}
function shrinkImg(f){return new Promise((ok,no)=>{const url=URL.createObjectURL(f),im=new Image();
 im.onload=()=>{const max=2000,k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
  c.toBlob(b=>b?ok(new File([b],f.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'})):no(new Error('Gambar gagal diproses.')),'image/jpeg',0.85)};
 im.onerror=()=>{URL.revokeObjectURL(url);no(new Error('Format gambar ini tidak bisa dibaca browser. Simpan sebagai JPG atau PNG, lalu coba lagi.'))};im.src=url})}
async function uploadPdf(f){const img=BUKTI_IMG.test(f.type)||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name);
 if(img&&(f.size>1.5*1048576||!/^image\/(jpeg|png|webp)$/.test(f.type)))f=await shrinkImg(f);
 if(f.size>5*1048576)throw new Error('Ukuran file maksimal 5 MB.');const fd=new FormData();fd.append('file',f);return api('upload',fd)}
(function(){const zone=e=>e.target&&e.target.closest&&e.target.closest('[data-drop]'),hasF=e=>e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files');
 let cur=null;const clr=()=>{if(cur){cur.classList.remove('drag');cur=null}};
 window.addEventListener('dragover',e=>{if(!hasF(e))return;e.preventDefault();const z=zone(e);if(z!==cur){clr();if(z){z.classList.add('drag');cur=z}}e.dataTransfer.dropEffect=z?'copy':'none'});
 window.addEventListener('dragleave',e=>{if(!e.relatedTarget)clr()});
 window.addEventListener('drop',e=>{if(!hasF(e))return;e.preventDefault();const z=zone(e);clr();if(!z)return;const inp=document.getElementById(z.dataset.drop),f=e.dataTransfer.files;if(!inp||!f.length)return;
  try{const dt=new DataTransfer();(inp.multiple?[...f]:[f[0]]).forEach(x=>dt.items.add(x));inp.files=dt.files}catch(err){}inp.dispatchEvent(new Event('change',{bubbles:true}));toast(inp.multiple&&f.length>1?f.length+' file dipilih.':'File '+f[0].name+' dipilih.')})})();

/* ---------- hapus peserta (salah input / sudah batal & direfund sebelum pakai sistem) ---------- */
function pesDelOk(x){return ROLES[ROLE].cair&&!x.batal&&!(x.riwayat||[]).length&&!KOM.some(k=>k.ref===x.id||k.pes===x.id)&&!PD.some(p=>p.refund===x.id)&&!x.bayar.some(b=>lockErr(b.tgl))}
function pesDel(id){const x=PES.find(p=>p.id===id);if(!x||!pesDelOk(x))return;const byKas={};x.bayar.forEach(b=>{byKas[b.kas]=(byKas[b.kas]||0)+b.n});
 const ks=Object.entries(byKas).map(([k,n])=>rp(n)+' dari '+kasN(k).replace(/&amp;/g,'&')).join(', ');
 if(!confirm('Hapus peserta '+x.nama+' dari '+x.plt+'?\n\nPakai ini hanya untuk salah input, atau peserta yang sudah batal dan direfund SEBELUM mulai pakai sistem.\nUntuk pembatalan baru, pakai tombol "Batalkan / refund".'+(ks?'\n\nPembayaran yang tercatat ikut terhapus, jadi saldo kas berkurang: '+ks+'.':'')))return;
 PES.splice(PES.indexOf(x),1);selPes=null;audit('Menghapus peserta '+x.nama+' ('+x.plt+')'+(ks?', pembayaran terhapus: '+ks:''));toast('Peserta '+x.nama+' dihapus.'+(ks?' Saldo kas berkurang '+ks+'.':''));render()}

/* =====================================================================
   REVISI: edit arus kas, alihkan dana tak dikenal, hapus batch,
   filter bulan & nama peserta, piutang & laba rugi hanya batch berjalan
   ===================================================================== */
function pltJalan(p){return !!p&&((p.mulai||(p.bln?p.bln+'-01':''))||'9999')<=today}
/* ---------- arus kas: ubah / hapus ---------- */
let trxEd=null,trfEd=null,alh={plt:'',pes:'',jenis:'DP'};
const TRX_AUTO=[[/^Pelunasan INV/,'dari menu Invoice'],[/^Penerimaan: /,'dari menu Invoice'],[/^Bayar komisi/,'dari Pengajuan Dana'],[/^Pencairan /,'dari Pengajuan Dana'],[/^Bayar utang /,'dari menu Utang Vendor']];
function trxAuto(t){if(t.coa==='1-1601'&&/^Beli /.test(t.ket||''))return 'dari menu Persediaan';const m=TRX_AUTO.find(([r])=>r.test(t.ket||''));return m?m[1]:''}
function trxAct(t){if(!ROLES[ROLE].cair)return'';
 if(t._p)return `<a class="btn sm" style="text-decoration:none" href="#peserta" onclick="selBatch='${t.plt}';selPes='${t._p}';docTab='i0'">Buka</a>`;
 if(t._f)return lockErr(t._f.tgl)?'':`<button class="btn sm" onclick="trfEd='${t._f.id}';trxEd=null;render();window.scrollTo(0,0)">Ubah</button>`;
 if(t._t){const a=trxAuto(t._t);if(a)return `<span class="mut" style="font-size:11.5px" title="Transaksi otomatis ${a}">otomatis</span>`;if(lockErr(t._t.tgl))return'';
  if(!t._t.id)t._t.id=uid();return `<button class="btn sm" onclick="trxEd='${t._t.id}';trfEd=null;alh={plt:'',pes:'',jenis:'DP'};render();window.scrollTo(0,0)">Ubah</button>`}
 return''}
function trxEdPanel(){const t=TRX.find(x=>x.id===trxEd);if(!t)return'';const j=+t.masuk>0?'masuk':'keluar',n=j==='masuk'?+t.masuk:+t.keluar;
 const coas=COA.filter(c=>(!c[0].startsWith('1-1')||c[0]===t.coa)&&(coaActive(c)||c[0]===t.coa)&&!KAS.some(k=>k.coa===c[0]));
 const tak=t.coa==='2-1501'&&j==='masuk',ps=alh.plt?PES.filter(x=>x.plt===alh.plt&&!x.batal):[];
 return `<div class="card"><h2>Ubah transaksi <small>${tg(t.tgl)} · ${kasN(t.kas)}</small></h2><div class="form">
  <div class="field"><label for="e-tgl">Tanggal</label><input type="date" id="e-tgl" value="${t.tgl}"></div>
  <div class="field"><label for="e-kas">Kas</label><select id="e-kas">${kasOpts(t.kas)}</select></div>
  <div class="field"><label for="e-jenis">Jenis</label><select id="e-jenis">${opt('keluar','Uang keluar',j)+opt('masuk','Uang masuk',j)}</select></div>
  <div class="field"><label for="e-coa">Akun (COA)</label><select id="e-coa">${coas.map(c=>opt(c[0],c[0]+' '+c[1],t.coa)).join('')}</select></div>
  <div class="field"><label for="e-plt">Pelatihan (opsional)</label><select id="e-plt">${pltOpts(t.plt||'','Bukan biaya pelatihan')}</select></div>
  <div class="field"><label for="e-n">Nominal (Rp)</label><input id="e-n" inputmode="numeric" value="${n}"></div>
  <div class="field full"><label for="e-ket">Keterangan</label><input id="e-ket" value="${esc(t.ket||'')}"></div>
  <div class="full row"><button class="btn pri" onclick="trxSave()">Simpan perubahan</button><button class="btn danger" onclick="trxDel()">Hapus transaksi</button><button class="btn" onclick="trxEd=null;render()">Batal</button><span class="err" id="e-err"></span></div></div>
  ${tak?`<div class="upbox" style="margin-top:14px"><b>Sudah tahu uang ini dari siapa?</b><p class="mut" style="font-size:12.5px;margin:4px 0 10px">Alihkan menjadi pembayaran peserta. Transaksi penampung ini dihapus, lalu pembayaran ${rp(n)} tanggal ${tg(t.tgl)} ke ${kasN(t.kas)} dicatat di peserta yang dipilih (kuitansi terbit otomatis). Kalau ternyata bukan dari peserta, cukup ganti akunnya di atas, misalnya ke 7-1101 Pendapatan Lain-lain.</p>
   <div class="form"><div class="field"><label for="al-plt">Batch</label><select id="al-plt" onchange="alh.plt=this.value;alh.pes='';render()">${opt('','Pilih batch…',alh.plt)+PLT.slice().sort((a,b)=>(b.mulai||b.bln)<(a.mulai||a.bln)?-1:1).map(p=>opt(p.kode,p.kode+' · '+p.nama,alh.plt)).join('')}</select></div>
   <div class="field"><label for="al-pes">Peserta</label><select id="al-pes" onchange="alh.pes=this.value">${opt('','Pilih peserta…',alh.pes)+ps.map(x=>opt(x.id,x.nama+' · sisa '+nn(netTot(x)-paid(x)),alh.pes)).join('')}</select></div>
   <div class="field"><label for="al-jenis">Jenis pembayaran</label><select id="al-jenis" onchange="alh.jenis=this.value">${['DP','Pelunasan','Lunas penuh'].map(o=>opt(o,o,alh.jenis)).join('')}</select></div>
   <div class="full row"><button class="btn pri" onclick="trxAlih()">Alihkan ke pembayaran peserta</button><span class="err" id="al-err"></span></div></div></div>`:''}</div>`}
function trxSave(){const t=TRX.find(x=>x.id===trxEd),e=$('e-err');if(!t)return;const tgl=$('e-tgl').value,n=readFileNum('e-n'),j=$('e-jenis').value,ket=$('e-ket').value.trim();
 if(!tgl||!n||!ket){e.textContent='Isi tanggal, nominal, dan keterangan.';return}const le=lockErr(t.tgl)||lockErr(tgl);if(le){e.textContent=le;return}
 const old=tg(t.tgl)+' '+kasN(t.kas)+' '+rp(+t.masuk||+t.keluar)+' '+t.coa;
 Object.assign(t,{tgl,kas:$('e-kas').value,coa:$('e-coa').value,plt:$('e-plt').value,ket,masuk:j==='masuk'?n:0,keluar:j==='keluar'?n:0});
 audit('Mengubah transaksi kas ('+old+' → '+tg(tgl)+' '+kasN(t.kas)+' '+rp(n)+' '+t.coa+'): '+ket);toast('Transaksi diperbarui.');trxEd=null;render()}
function trxDel(){const i=TRX.findIndex(x=>x.id===trxEd);if(i<0)return;const t=TRX[i];if(lockErr(t.tgl)){$('e-err').textContent=lockErr(t.tgl);return}
 if(!confirm('Hapus transaksi "'+t.ket+'" '+rp(+t.masuk||+t.keluar)+'?'))return;TRX.splice(i,1);audit('Menghapus transaksi kas '+tg(t.tgl)+' '+rp(+t.masuk||+t.keluar)+': '+t.ket);toast('Transaksi dihapus.');trxEd=null;render()}
function trxAlih(){const t=TRX.find(x=>x.id===trxEd),e=$('al-err');if(!t)return;const x=PES.find(q=>q.id===($('al-pes').value||alh.pes));if(!x){e.textContent='Pilih peserta.';return}
 const n=+t.masuk,sisa=netTot(x)-paid(x);if(n>sisa){e.textContent='Nominal '+rp(n)+' melebihi sisa tagihan '+x.nama+' ('+rp(sisa)+'). Cek lagi pesertanya atau ubah harga peserta dulu.';return}
 if(lockErr(t.tgl)){e.textContent=lockErr(t.tgl);return}const jenis=$('al-jenis').value;
 x.bayar.push({kw:mkKw(x),by:meUser().id,jenis,tgl:t.tgl,n,kas:t.kas,verif:true,ket:'Dialihkan dari dana masuk belum teridentifikasi'});TRX.splice(TRX.indexOf(t),1);
 audit('Mengalihkan dana masuk '+rp(n)+' tanggal '+tg(t.tgl)+' menjadi pembayaran '+jenis+' '+x.nama+' ('+x.plt+')');toast(rp(n)+' sekarang tercatat sebagai pembayaran '+x.nama+'. Kuitansi terbit otomatis.');trxEd=null;render()}
function trfEdPanel(){const t=TRF.find(x=>x.id===trfEd);if(!t)return'';
 return `<div class="card"><h2>Ubah perpindahan dana</h2><div class="form">
  <div class="field"><label for="f-tgl">Tanggal</label><input type="date" id="f-tgl" value="${t.tgl}"></div>
  <div class="field"><label for="f-dari">Dari kas</label><select id="f-dari">${kasOpts(t.dari)}</select></div>
  <div class="field"><label for="f-ke">Ke kas</label><select id="f-ke">${kasOpts(t.ke)}</select></div>
  <div class="field"><label for="f-n">Nominal (Rp)</label><input id="f-n" inputmode="numeric" value="${t.n}"></div>
  <div class="field full"><label for="f-ket">Keterangan</label><input id="f-ket" value="${esc(t.ket||'')}"></div>
  <div class="full row"><button class="btn pri" onclick="trfSave()">Simpan perubahan</button><button class="btn danger" onclick="trfDel()">Hapus perpindahan</button><button class="btn" onclick="trfEd=null;render()">Batal</button><span class="err" id="f-err"></span></div></div></div>`}
function trfSave(){const t=TRF.find(x=>x.id===trfEd),e=$('f-err');if(!t)return;const tgl=$('f-tgl').value,n=readFileNum('f-n'),d=$('f-dari').value,k=$('f-ke').value;
 if(!tgl||!n){e.textContent='Isi tanggal dan nominal.';return}if(d===k){e.textContent='Kas asal dan tujuan tidak boleh sama.';return}const le=lockErr(t.tgl)||lockErr(tgl);if(le){e.textContent=le;return}
 Object.assign(t,{tgl,dari:d,ke:k,n,ket:$('f-ket').value.trim()||'Perpindahan dana'});audit('Mengubah perpindahan dana '+kasN(d)+' → '+kasN(k)+' '+rp(n));toast('Perpindahan dana diperbarui.');trfEd=null;render()}
function trfDel(){const i=TRF.findIndex(x=>x.id===trfEd);if(i<0)return;const t=TRF[i];if(lockErr(t.tgl)){$('f-err').textContent=lockErr(t.tgl);return}
 if(!confirm('Hapus perpindahan dana '+rp(t.n)+'?'))return;TRF.splice(i,1);audit('Menghapus perpindahan dana '+tg(t.tgl)+' '+rp(t.n));toast('Perpindahan dana dihapus.');trfEd=null;render()}
const _arusKasR=VIEWS['arus-kas'];
VIEWS['arus-kas']=()=>{let h=_arusKasR();if(!ROLES[ROLE].cair||(!trxEd&&!trfEd))return h;const i=h.indexOf('</div></div>')+12;return h.slice(0,i)+(trxEd?trxEdPanel():trfEdPanel())+h.slice(i)};
/* ---------- hapus batch ---------- */
function pltDelWhy(k){const p=PLT.find(q=>q.kode===k);if(!p)return'Batch tidak ditemukan.';
 const n=PES.filter(x=>x.plt===k).length;if(n)return'Batch masih punya '+n+' peserta (termasuk yang batal). Pindahkan atau hapus pesertanya dulu.';
 const used=[[TRX,'transaksi kas'],[UTANG,'utang vendor'],[MOV,'pemakaian persediaan'],[KOM,'komisi'],[INV,'invoice'],[PD,'pengajuan dana']].filter(([c])=>c.some(x=>x.plt===k)).map(x=>x[1]);
 if(used.length)return'Batch sudah dipakai di '+used.join(', ')+'. Ubah kode batch di data tersebut dulu.';if(lockErr(p.mulai))return lockErr(p.mulai);return''}
function pltDel(k){const w=pltDelWhy(k);if(w){toast('Batch tidak bisa dihapus. '+w);return}const p=PLT.find(q=>q.kode===k);
 if(!confirm('Hapus batch '+k+' · '+p.nama+'?'))return;PLT.splice(PLT.indexOf(p),1);if(selPlt===k)selPlt=(PLT[0]||{}).kode;if(selBatch===k)selBatch=(PLT[0]||{}).kode;audit('Menghapus batch '+k+' '+p.nama);toast('Batch '+k+' dihapus.');render()}
/* ---------- peserta: filter bulan & cari nama peserta ---------- */
BP.bl=BP.bl||'';BP.pq=BP.pq||'';
const _batchList0=batchList;
batchList=function(){return _batchList0().filter(p=>!BP.bl||(p.mulai||p.bln||'').slice(0,7)===BP.bl)};
const _batchPicker0=batchPicker;
batchPicker=function(){let h=_batchPicker0();const ms=[...new Set(PLT.map(p=>(p.mulai||p.bln||'').slice(0,7)).filter(m=>m&&(!BP.th||m.startsWith(BP.th))))].sort().reverse();
 const bl=`<div class="field"><label for="bp-bl">Bulan mulai</label><select id="bp-bl" onchange="BP.bl=this.value;batchPick()">${opt('','Semua',BP.bl)+ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),BP.bl)).join('')}</select></div>`;
 h=h.replace('<div class="field" style="min-width:150px"><label for="bp-q">',bl+'<div class="field" style="min-width:150px"><label for="bp-q">');
 const q=BP.pq.trim().toLowerCase(),hit=q?PES.filter(x=>x.nama.toLowerCase().includes(q)).slice(0,30):[];
 h+=`<div class="field" style="min-width:180px"><label for="bp-pq">Cari nama peserta</label><input id="bp-pq" value="${esc(BP.pq)}" placeholder="semua batch" oninput="clearTimeout(window._pqT);window._pqT=setTimeout(()=>{BP.pq=this.value;render();const e=$('bp-pq');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}},350)"></div>`;
 if(q)h+=`<div style="flex-basis:100%"><div class="mut" style="font-size:12.5px;margin-bottom:6px">${hit.length?hit.length+' peserta cocok "'+esc(BP.pq)+'", klik untuk membuka':'Tidak ada peserta bernama "'+esc(BP.pq)+'"'}</div><div class="row" style="flex-wrap:wrap;gap:6px">${hit.map(x=>{const p=PLT.find(z=>z.kode===x.plt)||{};return `<button class="btn sm" onclick="BP.st='semua';BP.th='';BP.bl='';BP.q='';selBatch='${x.plt}';selPes='${x.id}';BP.pq='';render()">${esc(x.nama)} <span class="mut">· ${esc(p.nama||x.plt)}${x.batal?' · batal':''}</span></button>`}).join('')}</div></div>`;
 return h};
/* ---------- piutang: hanya batch yang sudah berjalan & peserta yang sudah bertransaksi ---------- */
const _piutangRows0=piutangRows;
piutangRows=function(){return _piutangRows0().filter(r=>{const p=PLT.find(q=>q.kode===r.plt);if(p&&!pltJalan(p))return false;if(r.pes){const x=PES.find(q=>q.id===r.pes);if(x&&!x.batal&&!paid(x))return false}return true})};

/* =====================================================================
   ARSIP KLEDO (Direktur & Admin Keuangan) + impor piutang & aset saldo awal
   ===================================================================== */
const AK_DEF={"1-10000":["Pajak Di bayar Di muka PPh Final","Akun Piutang","1-1501"],"1-10001":["Rekening Pemasukan","Kas & Bank","KAS"],"1-100013":["Rekening Online Mandiri 2700","Kas & Bank","KAS"],"1-100014":["Rekekning Offline Mandiri 6800","Kas & Bank","KAS"],"1-10002":["Rekening Induk","Kas & Bank","KAS"],"1-10003":["Rekening Operasional Kantor","Kas & Bank","KAS"],"1-10004":["Rekening PNBP","Kas & Bank","KAS"],"1-10005":["Rekening Dana Iklan","Kas & Bank","KAS"],"1-10006":["Kas Kecil","Kas & Bank","KAS"],"1-10007":["Rekening BRI Saving Lian-lain","Kas & Bank","KAS"],"1-10008":["Rekening Jenius","Kas & Bank","KAS"],"1-10009":["Rekening THR & Uang Gedung","Kas & Bank","KAS"],"1-10010":["Rekening Pemasukan Relvia","Kas & Bank","KAS"],"1-10100":["Piutang Usaha","Akun Piutang","1-1301"],"1-10101":["Piutang Belum Ditagih","Akun Piutang","1-1304"],"1-10102":["Cadangan Kerugian Piutang","Akun Piutang","1-1301"],"1-10200":["Persediaan Barang","Persediaan","1-1601"],"1-10300":["Piutang Lainnya","Aktiva Lancar Lainnya","1-1303"],"1-10301":["Piutang Karyawan","Aktiva Lancar Lainnya","1-1302"],"1-10400":["Dana Belum Disetor","Aktiva Lancar Lainnya","1-1303"],"1-10401":["Aset Lancar Lainnya","Aktiva Lancar Lainnya","1-1303"],"1-10402":["Biaya Dibayar Di Muka","Aktiva Lancar Lainnya","1-1402"],"1-10403":["Uang Muka","Aktiva Lancar Lainnya","1-1401"],"1-10500":["PPN Masukan","Aktiva Lancar Lainnya","1-1501"],"1-10501":["Pajak Dibayar Di Muka - PPh 22","Aktiva Lancar Lainnya","1-1501"],"1-10502":["Pajak Dibayar Di Muka - PPh 23","Aktiva Lancar Lainnya","1-1501"],"1-10503":["Pajak Dibayar Di Muka - PPh 25","Aktiva Lancar Lainnya","1-1501"],"1-10700":["Aset Tetap - Tanah","Aktiva Tetap","1-2101"],"1-10701":["Aset Tetap - Bangunan","Aktiva Tetap","1-2101"],"1-10702":["Aset Tetap - Building Improvements","Aktiva Tetap","1-2101"],"1-10703":["Aset Tetap - Kendaraan","Aktiva Tetap","1-2101"],"1-10704":["Aset Tetap - Mesin & Peralatan","Aktiva Tetap","1-2101"],"1-10705":["Aset Tetap - Perlengkapan Kantor","Aktiva Tetap","1-2101"],"1-10706":["Aset Tetap - Aset Sewa Guna Usaha","Aktiva Tetap","1-2101"],"1-10707":["Aset Tak Berwujud","Aktiva Tetap","1-2101"],"1-10751":["Akumulasi Penyusutan - Bangunan","Depresiasi & Amortisasi","1-2201"],"1-10752":["Akumulasi Penyusutan - Building Improvements","Depresiasi & Amortisasi","1-2201"],"1-10753":["Akumulasi penyusutan - Kendaraan","Depresiasi & Amortisasi","1-2201"],"1-10754":["Akumulasi Penyusutan - Mesin & Peralatan","Depresiasi & Amortisasi","1-2201"],"1-10755":["Akumulasi Penyusutan - Peralatan Kantor","Depresiasi & Amortisasi","1-2201"],"1-10756":["Akumulasi Penyusutan - Aset Sewa Guna Usaha","Depresiasi & Amortisasi","1-2201"],"1-10757":["Akumulasi Amortisasi","Depresiasi & Amortisasi","1-2201"],"1-10800":["Investasi","Aktiva Lainnya","1-1701"],"2-20100":["Hutang Usaha","Akun Hutang","2-1101"],"2-20101":["Hutang Belum Ditagih","Akun Hutang","2-1101"],"2-20200":["Hutang Lain Lain","Kewajiban Lancar Lainnya","2-1101"],"2-20201":["Hutang Gaji","Kewajiban Lancar Lainnya","2-1101"],"2-20202":["Hutang Deviden","Kewajiban Lancar Lainnya","2-1101"],"2-20203":["Pendapatan Diterima Di Muka","Kewajiban Lancar Lainnya","2-1201"],"2-20205":["Hutang Konsinyasi","Kewajiban Lancar Lainnya","2-1101"],"2-20301":["Sarana Kantor Terhutang","Kewajiban Lancar Lainnya","2-1101"],"2-20302":["Bunga Terhutang","Kewajiban Lancar Lainnya","2-1101"],"2-20399":["Biaya Terhutang Lainnya","Kewajiban Lancar Lainnya","2-1101"],"2-20400":["Hutang Bank","Kewajiban Lancar Lainnya","2-1401"],"2-20500":["PPN Keluaran","Kewajiban Lancar Lainnya","2-1301"],"2-20501":["Hutang Pajak - PPh 21","Kewajiban Lancar Lainnya","2-1301"],"2-20502":["Hutang Pajak - PPh 22","Kewajiban Lancar Lainnya","2-1301"],"2-20503":["Hutang Pajak - PPh 23","Kewajiban Lancar Lainnya","2-1301"],"2-20504":["Hutang Pajak - PPh 29","Kewajiban Lancar Lainnya","2-1302"],"2-20505":["PPH Final","Kewajiban Lancar Lainnya","2-1301"],"2-20507":["Keperluan Batch","Beban","5-1115"],"2-20508":["PNBP","Akun Hutang","5-1110"],"2-20599":["Hutang Pajak Lainnya","Kewajiban Lancar Lainnya","2-1301"],"2-20600":["Hutang dari Pemegang Saham","Kewajiban Lancar Lainnya","3-1102"],"2-20601":["Kewajiban Lancar Lainnya","Kewajiban Lancar Lainnya","2-1101"],"2-20602":["Uang Titipan","Akun Hutang","2-1101"],"2-20700":["Kewajiban Manfaat Karyawan","Kewajiban Jangka Panjang","2-1101"],"3-30000":["Modal Saham","Ekuitas","3-1101"],"3-30001":["Tambahan Modal Disetor","Ekuitas","3-1102"],"3-30100":["Laba Ditahan","Ekuitas","3-1201"],"3-30200":["Deviden","Ekuitas","3-1401"],"3-30300":["Pendapatan Komprehensif Lainnya","Ekuitas","3-1201"],"3-30999":["Ekuitas Saldo Awal","Ekuitas","3-1101"],"4-40000":["Pendapatan","Pendapatan","4-1101"],"4-40100":["Diskon Penjualan","Pendapatan","4-1101"],"4-40200":["Retur Penjualan","Pendapatan","4-1101"],"4-40201":["Pendapatan Belum Ditagih","Pendapatan","4-1101"],"5-50000":["Beban Pokok Pendapatan","Harga Pokok Penjualan","5-1115"],"5-50100":["Diskon Pembelian","Harga Pokok Penjualan","5-1115"],"5-50200":["Retur Pembelian","Harga Pokok Penjualan","5-1115"],"5-50300":["Pengiriman & Pengangkutan","Harga Pokok Penjualan","5-1116"],"5-50400":["Biaya Impor","Harga Pokok Penjualan","5-1115"],"5-50500":["Biaya Produksi","Harga Pokok Penjualan","5-1115"],"6-600000":["Biaya PNBP","Beban","5-1110"],"6-60001":["Iklan & Promosi","Beban","6-1104"],"6-600010":["Fee PIC","Beban","5-1112"],"6-600011":["Honor Evaluator","Beban","5-1111"],"6-600015":["Internet","Beban Lainnya","6-1103"],"6-600016":["Biaya Adm Bank","Beban","6-1105"],"6-60002":["Komisi & Fee","Beban","5-1109"],"6-60003":["Bensin, Tol dan Parkir - Penjualan","Beban","6-1117"],"6-60004":["Perjalanan Dinas - Penjualan","Beban","6-1117"],"6-60005":["Komunikasi - Penjualan","Beban","6-1103"],"6-60006":["Marketing Lainnya","Beban","6-1104"],"6-60007":["Pembayaran Asesmen","Beban","5-1111"],"6-60008":["Fee Marketing","Beban","6-1110"],"6-60009":["Honor Narasumber","Beban","5-1101"],"6-60010":["Honor Praktisi","Beban","5-1101"],"6-600100":["Saham","Aktiva Lancar Lainnya","1-1701"],"6-60011":["Beban PPH Final","Beban","6-1124"],"6-60012":["Beban PPH 21","Beban","6-1124"],"6-600123":["Akomodasi","Beban","5-1107"],"6-600124":["Pembayaran Vendor Pelatihan","Beban","5-1113"],"6-60014":["Beban PPH 23","Beban","6-1124"],"6-60019":["Refund Dana","Beban Lainnya","4-1101"],"6-6009":["Honor Dinas","Beban","5-1101"],"6-60101":["Gaji","Beban","6-1101"],"6-60102":["Upah","Beban","6-1101"],"6-60103":["Makanan & Transportasi","Beban","6-1111"],"6-60104":["Lembur","Beban","6-1101"],"6-60105":["Pengobatan","Beban","6-1111"],"6-60106":["THR & Bonus","Beban","6-1109"],"6-60107":["Jamsostek","Beban","6-1108"],"6-601071":["BPJS Kesehatan","Beban","6-1108"],"6-60108":["Insentif","Beban","6-1109"],"6-60109":["Pesangon","Beban","6-1101"],"6-60110":["Manfaat dan Tunjangan Lain","Beban","6-1111"],"6-60200":["Donasi","Beban","6-1123"],"6-60201":["Hiburan","Beban","6-1122"],"6-60202":["Bensin, Tol dan Parkir - Umum","Beban","6-1117"],"6-60203":["Perbaikan & Pemeliharaan","Beban","6-1118"],"6-60204":["Perjalanan Dinas - Umum","Beban","6-1117"],"6-60205":["Makanan","Beban","6-1112"],"6-60206":["Komunikasi - Umum","Beban","6-1103"],"6-60207":["Iuran & Langganan","Beban","6-1114"],"6-60208":["Asuransi","Beban","6-1120"],"6-60209":["Legal & Profesional","Beban","6-1120"],"6-60210":["Beban Manfaat Karyawan","Beban","6-1111"],"6-60211":["Sarana Kantor","Beban","6-1112"],"6-60212":["Pelatihan & Pengembangan","Beban","6-1119"],"6-60213":["Beban Piutang Tak Tertagih","Beban","8-1101"],"6-60214":["Pajak dan Perizinan","Beban","6-1120"],"6-60215":["Denda","Beban","8-1101"],"6-60216":["Pengeluaran Barang Rusak","Beban","6-1107"],"6-60217":["Listrik","Beban","6-1103"],"6-60218":["Air","Beban","6-1103"],"6-60219":["IPL","Beban","6-1115"],"6-60220":["Langganan Software","Beban","6-1114"],"6-602201":["Kirim Paket","Beban","6-1121"],"6-60221":["Fasilitas Peserta","Harga Pokok Penjualan","5-1108"],"6-60222":["Penerbitan Sertifikat","Harga Pokok Penjualan","5-1105"],"6-60223":["Penerbitan Lisensi","Beban","5-1114"],"6-60227":["Operasional Batch","Beban","5-1115"],"6-60300":["Beban Kantor","Beban","6-1112"],"6-60301":["Alat Tulis Kantor & Printing","Beban","6-1113"],"6-60302":["Bea Materai","Beban","6-1120"],"6-60303":["Keamanan dan Kebersihan","Beban","6-1115"],"6-60304":["Supplies dan Material","Beban","6-1112"],"6-60305":["Pemborong","Beban","6-1118"],"6-60400":["Biaya Sewa - Bangunan","Beban","6-1102"],"6-60401":["Biaya Sewa - Kendaraan","Beban","6-1116"],"6-60402":["Biaya Sewa - Operasional","Beban","6-1116"],"6-60403":["Biaya Sewa - Lain - lain","Beban","6-1116"],"6-60500":["Penyusutan - Bangunan","Beban","6-1106"],"6-60501":["Penyusutan - Perbaikan Bangunan","Beban","6-1106"],"6-60502":["Penyusutan - Kendaraan","Beban","6-1106"],"6-60503":["Penyusutan - Mesin & Peralatan","Beban","6-1106"],"6-60504":["Penyusutan - Peralatan Kantor","Beban","6-1106"],"6-60599":["Penyusutan - Aset Sewa Guna Usaha","Beban","6-1106"],"7-70000":["Pendapatan Bunga - Bank","Pendapatan Lainnya","7-1102"],"7-70001":["Pendapatan Bunga - Deposito","Pendapatan Lainnya","7-1102"],"7-70002":["Pendapatan Komisi - Barang Konsinyasi","Pendapatan Lainnya","7-1101"],"7-70003":["Pembulatan","Pendapatan Lainnya","7-1101"],"7-70099":["Pendapatan Lain - lain","Pendapatan Lainnya","7-1101"],"7-70100":["Pendapatan lainnya (Service Charge)","Pendapatan Lainnya","7-1101"],"7-70101":["Biaya Tambahan Pelanggan","Pendapatan Lainnya","7-1101"],"8-80000":["Beban Bunga","Beban Lainnya","8-1102"],"8-80001":["Provisi","Beban Lainnya","8-1102"],"8-80002":["(Laba)/Rugi Pelepasan Aset Tetap","Beban Lainnya","8-1101"],"8-80100":["Penyesuaian Persediaan","Beban Lainnya","6-1107"],"8-80999":["Beban Lain - lain","Beban Lainnya","8-1101"],"8-81001":["Revaluasi Bank","Beban Lainnya","8-1101"],"8-81002":["Laba/Rugi Selisih Kurs - Belum Direalisasikan","Beban Lainnya","8-1101"],"8-81002-1":["Laba/Rugi Selisih Kurs - Belum Direalisasikan","Beban Lainnya","8-1101"],"8-81003":["Laba/Rugi Selisih Kurs - Realisasikan","Beban Lainnya","8-1101"],"9-90000":["Beban Pajak - Kini","Beban Lainnya","8-1103"],"9-90001":["Beban Pajak - Tangguhan","Beban Lainnya","8-1103"],"9-90002":["Akun Kledo","Beban","6-1114"]};
const AK_NEED={'1-1302':['Piutang Karyawan','Aset'],'1-1304':['Piutang Direksi & Pemegang Saham','Aset'],'1-1303':['Piutang Lain-lain','Aset'],'1-1701':['Investasi Saham','Aset'],'2-1401':['Utang Bank & Pinjaman','Liabilitas'],'2-1501':['Dana Masuk Belum Teridentifikasi','Liabilitas'],
 '3-1102':['Tambahan Modal Disetor','Ekuitas'],'3-1401':['Penarikan Pemilik','Ekuitas'],'5-1110':['Biaya PNBP','HPP Pelatihan'],'5-1111':['Honor Asesor & Evaluator','HPP Pelatihan'],'5-1112':['Fee PIC','HPP Pelatihan'],'5-1113':['Vendor Pelatihan','HPP Pelatihan'],
 '5-1114':['Penerbitan Lisensi','HPP Pelatihan'],'5-1115':['Operasional Batch Lainnya','HPP Pelatihan'],'5-1116':['Pengiriman Sertifikat & Paket Peserta','HPP Pelatihan'],'6-1108':['BPJS Karyawan','Beban Operasional'],'6-1109':['THR & Bonus','Beban Operasional'],
 '6-1111':['Tunjangan & Kesehatan Karyawan','Beban Operasional'],'6-1112':['Konsumsi & Kebutuhan Kantor','Beban Operasional'],'6-1113':['ATK & Printing','Beban Operasional'],'6-1114':['Langganan Software & Hosting','Beban Operasional'],'6-1115':['IPL & Kebersihan Gedung','Beban Operasional'],
 '6-1116':['Sewa Kendaraan & Peralatan','Beban Operasional'],'6-1117':['Transportasi & Perjalanan Dinas','Beban Operasional'],'6-1118':['Perbaikan & Pemeliharaan','Beban Operasional'],'6-1119':['Pelatihan & Pengembangan Karyawan','Beban Operasional'],'6-1120':['Pajak, Perizinan, Legal & Materai','Beban Operasional'],
 '6-1121':['Ongkos Kirim & Kurir Kantor','Beban Operasional'],'6-1122':['Jamuan & Hiburan Relasi','Beban Operasional'],'6-1123':['Donasi & Sumbangan','Beban Operasional'],'6-1124':['Beban Pajak Ditanggung Perusahaan','Beban Operasional'],'6-1125':['Operasional Direktur','Beban Operasional'],
 '7-1102':['Pendapatan Bunga Bank','Pendapatan Lain-lain'],'8-1102':['Beban Bunga','Beban Lain-lain'],'8-1103':['Beban Pajak Penghasilan (PPh Badan)','Beban Lain-lain']};
const AK_RULES=[{id:'r1',acc:'8-80999',kw:'rokok',coa:'6-1125'},{id:'r2',acc:'8-80999',kw:'cicilan mobil, angsuran mobil',coa:'3-1401'},{id:'r3',acc:'8-80999',kw:'bengkel, servis, service, ganti oli',coa:'6-1118'},
 {id:'r4',acc:'8-80999',kw:'tissu, tisu, kopi, wipol, gula, galon, aqua, snack, sabun',coa:'6-1112'},{id:'r5',acc:'8-80999',kw:'ongkir, go send, gosend, grab, gojek, paket',coa:'6-1121'},{id:'r6',acc:'8-80999',kw:'bensin, tol, parkir, bbm',coa:'6-1117'},
 {id:'r7',acc:'4-40000',kw:'in house, inhouse, iht',coa:'4-1102'},{id:'r8',acc:'1-10100',kw:'modal dariibu erna, modal dari ibu erna',coa:'3-1102'},{id:'r9',acc:'1-10100',kw:'ipo supa, saham ipo',coa:'1-1701'},{id:'r10',acc:'1-10705',kw:'ibox regan, ibox hp regan, iphone regan, hp regan',coa:'3-1401'},{id:'r11',acc:'4-40000',kw:'inv/02324, inv/02325, inv/02326, inv/02327, inv/02329, inv/02330, inv/02331, inv/02332, inv/02333, inv/02334, inv/02335, inv/02336, inv/02338, inv/02339, inv/02340, inv/02352, inv/02353, inv/02344, inv/02345, inv/02346, inv/02347, inv/02348, inv/02349, inv/02350, inv/02351, inv/02355, inv/02357, inv/02245',coa:'2-1201'},{id:'r12',acc:'4-40100',kw:'inv/02324, inv/02325, inv/02326, inv/02327, inv/02329, inv/02330, inv/02331, inv/02332, inv/02333, inv/02334, inv/02335, inv/02336, inv/02338, inv/02339, inv/02340, inv/02352, inv/02353, inv/02344, inv/02345, inv/02346, inv/02347, inv/02348, inv/02349, inv/02350, inv/02351, inv/02355, inv/02357, inv/02245',coa:'2-1201'}];
let AMAP=[],ARS={tab:'lr',info:null,sum:null,rr:null,rrKey:'',loading:false,err:'',up:'',y:'',mode:'rapi',asOf:'',cari:{q:'',acc:'',y:'',m:'',off:0},hasil:null,gy:''};
const akMerge=d=>(d.rules||[]).concat(AK_RULES.filter(r=>!(d.rules||[]).some(x=>x.id===r.id)&&!(d.del||[]).includes(r.id)));
const amapDoc=()=>{const d=AMAP.find(x=>x.id==='map');return d?{...d,rules:akMerge(d)}:{id:'map',acc:{},rules:AK_RULES}};
function amapEdit(){let d=AMAP.find(x=>x.id==='map');if(!d){d={id:'map',acc:{},rules:JSON.parse(JSON.stringify(AK_RULES))};AMAP.push(d)}const m=akMerge(d);if(m.length!==(d.rules||[]).length)d.rules=JSON.parse(JSON.stringify(m));return d}
const akNorm=s=>String(s||'').toLowerCase().replace('rekekning','rekening').replace('lian-lain','lain-lain').replace(/\s+/g,' ').trim();
function akKas(nm){const k=KAS.find(x=>akNorm(x.nama)===akNorm(nm));return k?k.coa:''}
function akCoa(acc){const o=amapDoc().acc||{};if(o[acc]!==undefined&&o[acc]!=='')return o[acc];const d=AK_DEF[acc];if(!d)return'';return d[2]==='KAS'?akKas(d[0]):d[2]}
const akNm=(acc,fb)=>(AK_DEF[acc]||[])[0]||fb||acc;
const akKat=acc=>(AK_DEF[acc]||[])[1]||'';
const AK_PLKAT=['Pendapatan','Pendapatan Lainnya','Harga Pokok Penjualan','Beban','Beban Lainnya'];
const akPL=acc=>AK_DEF[acc]?AK_PLKAT.includes(akKat(acc)):/^[4-9]/.test(acc);
const akInc=acc=>AK_DEF[acc]?['Pendapatan','Pendapatan Lainnya'].includes(akKat(acc)):/^[47]/.test(acc);
const sysPL=c=>/^[4-8]/.test(c||''),sysInc=c=>/^[47]/.test(c||''),arsPLk=a=>a[0]==='?'?akPL(a.slice(1)):sysPL(a);
const coaNm=c=>{const x=COA.find(q=>q[0]===c);return x?x[1]:(AK_NEED[c]||[])[0]||''};
/* ---------- muat data ---------- */
async function arsLoad(force){if(ARS.loading)return;ARS.loading=true;ARS.err='';
 try{if(force||!ARS.info)ARS.info=(await api('arsip_info')).per;if(force||!ARS.sum)ARS.sum=(await api('arsip_sum')).rows.map(r=>({ym:r[0],acc:r[1],nm:r[2],v:(+r[3])-(+r[4])}));
  const accs=[...new Set((amapDoc().rules||[]).map(r=>r.acc))].sort().join(',');
  if(force||ARS.rrKey!==accs){ARS.rr=accs?(await api('arsip_rows&mode=rule&limit=20000&accs='+encodeURIComponent(accs))).rows.map(r=>({ym:r[1],acc:r[2],v:(+r[3])-(+r[4]),t:r[5]||''})):[];ARS.rrKey=accs}}
 catch(e){ARS.err=e.message}ARS.loading=false;render()}
const _kwRe={};function kwHit(t,k){const re=_kwRe[k]||(_kwRe[k]=new RegExp('(^|[^a-z0-9])'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^a-z0-9]|$)'));return re.test(t)}
function ruleOf(acc,t){for(const r of amapDoc().rules||[]){if(r.acc!==acc||!r.coa)continue;const ks=String(r.kw||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);if(ks.some(k=>kwHit(t,k)))return r}return null}
function arsAgg(){const M={};const get=ym=>M[ym]||(M[ym]={k:{},s:{}});
 (ARS.sum||[]).forEach(r=>{const m=get(r.ym);m.k[r.acc]=(m.k[r.acc]||0)+r.v;const c=akCoa(r.acc)||('?'+r.acc);m.s[c]=(m.s[c]||0)+r.v});
 (ARS.rr||[]).forEach(r=>{const ru=ruleOf(r.acc,r.t);if(!ru)return;const from=akCoa(r.acc)||('?'+r.acc);if(from===ru.coa)return;const m=get(r.ym);m.s[from]=(m.s[from]||0)-r.v;m.s[ru.coa]=(m.s[ru.coa]||0)+r.v});
 return M}
const arsYms=()=>[...new Set((ARS.sum||[]).map(r=>r.ym))].sort();
/* ---------- unggah buku besar ---------- */
const BLN_ID={januari:1,februari:2,maret:3,april:4,mei:5,juni:6,juli:7,agustus:8,september:9,oktober:10,november:11,desember:12};
function idDate(s){const m=String(s||'').trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);if(!m||!BLN_ID[m[2].toLowerCase()])return'';return m[3]+'-'+String(BLN_ID[m[2].toLowerCase()]).padStart(2,'0')+'-'+m[1].padStart(2,'0')}
function arsParse(buf,name){const wb=XLSX.read(buf,{type:'array',cellDates:true});const ws=wb.Sheets[wb.SheetNames[0]];const A=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
 if(!A[1]||String(A[1][0]||'').trim().toLowerCase()!=='buku besar')throw new Error(name+': bukan file Buku Besar Kledo');
 const pr=String(A[2][0]||'').split(' - '),a=idDate(pr[0]),b=idDate(pr[1]);if(!a||!b)throw new Error(name+': periode di baris ke-3 tidak terbaca');
 const per=a+'_'+b,awalTgl=addDays(a,-1),rows=[];let acc=null,nm='';const num=v=>typeof v==='number'?v:parseFloat(String(v||'0').replace(/,/g,''))||0;
 for(let i=5;i<A.length;i++){const r=A[i];if(!r)continue;
  if((r[0]===null||r[0]==='')&&r[1]&&r[2]&&r[1]!=='Saldo Awal'&&r[1]!=='Saldo Akhir'){acc=String(r[1]).trim();nm=String(r[2]).trim();continue}
  if(!acc)continue;if(r[1]==='Saldo Akhir')continue;
  if(r[1]==='Saldo Awal'){const d=num(r[6]),k=num(r[7]);if(d||k)rows.push([awalTgl,acc,nm,'Saldo Awal','','','','',d,k,1]);continue}
  if(!r[0])continue;const t=r[0] instanceof Date?toIso(r[0]):toIso(String(r[0]));if(!t)continue;
  rows.push([t,acc,nm,String(r[1]||''),String(r[2]||''),String(r[3]||''),String(r[4]||''),String(r[5]||''),num(r[6]),num(r[7]),0])}
 return {per,a,b,rows}}
async function arsUpload(files){if(!files||!files.length)return;if(!window.XLSX){toast('Pembaca Excel belum termuat.');return}
 for(const f of files){try{ARS.up='Membaca '+f.name+'…';render();const P=arsParse(await f.arrayBuffer(),f.name);
   const sd=P.rows.filter(r=>!r[10]).reduce((s,r)=>s+r[8],0),sk=P.rows.filter(r=>!r[10]).reduce((s,r)=>s+r[9],0);
   if(Math.abs(sd-sk)>1)throw new Error(f.name+': total debit dan kredit tidak sama, file mungkin terpotong');
   for(let i=0;i<P.rows.length||i===0;i+=2000){ARS.up='Mengunggah '+f.name+' ('+Math.min(i+2000,P.rows.length)+' / '+P.rows.length+' baris)…';render();
    await api('arsip_put',{per:P.per,reset:i===0,last:i+2000>=P.rows.length,rows:P.rows.slice(i,i+2000)})}
   toast(f.name+': '+P.rows.length+' baris tersimpan ('+tg(P.a)+' – '+tg(P.b)+').')}catch(e){ARS.up='';toast(e.message);render();return}}
 ARS.up='';audit('Mengunggah '+files.length+' berkas buku besar Kledo ke arsip');await arsLoad(true)}
async function arsDel(per){if(!confirm('Hapus arsip periode '+per.replace('_',' s.d. ')+'?'))return;try{await api('arsip_del',{per});toast('Arsip periode itu dihapus.');await arsLoad(true)}catch(e){toast(e.message)}}
/* ---------- laporan ---------- */
function arsLR(y,mode){const M=arsAgg(),v={};Object.entries(M).forEach(([ym,m])=>{if(!ym.startsWith(y))return;const src=mode==='asli'?m.k:m.s;Object.entries(src).forEach(([a,x])=>{if(mode==='asli'?akPL(a):arsPLk(a))v[a]=(v[a]||0)+x})});
 const lab=-Object.values(v).reduce((s,x)=>s+x,0);return {v,lab}}
function arsNrc(asOf,mode){const M=arsAgg(),v={};let ld=0,lb=0;const y=asOf.slice(0,4);
 Object.entries(M).forEach(([ym,m])=>{if(ym>asOf)return;const src=mode==='asli'?m.k:m.s;Object.entries(src).forEach(([a,x])=>{const pl=mode==='asli'?akPL(a):arsPLk(a);if(pl){if(ym.slice(0,4)<y)ld-=x;else lb-=x}else v[a]=(v[a]||0)+x})});
 return {v,ld,lb}}
const arsSecs=mode=>mode==='asli'?[['Pendapatan',a=>akKat(a)==='Pendapatan'||(!AK_DEF[a]&&a[0]==='4'),1],['Harga Pokok Penjualan',a=>akKat(a)==='Harga Pokok Penjualan'||(!AK_DEF[a]&&a[0]==='5'),0],['Beban',a=>akKat(a)==='Beban'||(!AK_DEF[a]&&a[0]==='6'),0],['Pendapatan Lainnya',a=>akKat(a)==='Pendapatan Lainnya'||(!AK_DEF[a]&&a[0]==='7'),1],['Beban Lainnya',a=>akKat(a)==='Beban Lainnya'||(!AK_DEF[a]&&/^[89]/.test(a)),0]]
 :[['Pendapatan',a=>a[0]==='4',1],['HPP Pelatihan',a=>a[0]==='5',0],['Beban Operasional',a=>a[0]==='6',0],['Pendapatan Lain-lain',a=>a[0]==='7',1],['Beban Lain-lain',a=>a[0]==='8',0]];
const arsLbl=(a,mode)=>a[0]==='?'?'<span class="out">'+esc(a.slice(1))+' '+esc(akNm(a.slice(1)))+' (belum dipetakan)</span>':mode==='asli'?'<span class="mono mut">'+esc(a)+'</span> '+esc(akNm(a,(ARS.sum.find(r=>r.acc===a)||{}).nm)):'<span class="mono mut">'+esc(a)+'</span> '+esc(coaNm(a)||kasNameByCoa(a));
const kasNameByCoa=c=>(KAS.find(k=>k.coa===c)||{}).nama||'';
function arsLRTable(y,mode){const {v,lab}=arsLR(y,mode),secs=arsSecs(mode);let h='',rows=[];
 secs.forEach(([t,f,inc])=>{const ks=Object.keys(v).filter(f).filter(a=>Math.abs(v[a])>=1).sort();const tot=ks.reduce((s,a)=>s+(inc?-v[a]:v[a]),0);if(!ks.length)return;
  h+=`<tr class="sub"><td>${t}</td><td class="num">${rp(tot)}</td></tr>`+ks.map(a=>`<tr class="ind"><td><a href="javascript:void 0" class="bb-link" onclick="arsDet('${a}','${y}','${mode}',0)">${arsLbl(a,mode)}</a></td><td class="num">${nn(inc?-v[a]:v[a])}</td></tr>`).join('');
  rows.push([t,'',Math.round(tot)],...ks.map(a=>['',a+' '+(mode==='asli'?akNm(a):coaNm(a)),Math.round(inc?-v[a]:v[a])]))});
 const un=Object.keys(v).filter(a=>!secs.some(s=>s[1](a))&&Math.abs(v[a])>=1);
 if(un.length)h+=`<tr class="sub"><td class="out">Belum dipetakan</td><td></td></tr>`+un.map(a=>`<tr class="ind"><td>${arsLbl(a,mode)}</td><td class="num">${nn(v[a])}</td></tr>`).join('');
 h+=`<tr class="grand"><td>Laba (rugi) bersih</td><td class="num ${lab>=0?'in':'out'}">${rp(lab)}</td></tr>`;rows.push(['Laba (rugi) bersih','',Math.round(lab)]);return {h,rows,lab}}
function arsNrcTable(asOf,mode){const {v,ld,lb}=arsNrc(asOf,mode);const G=mode==='asli'?[['Aset',a=>a[0]==='1'||(a[0]==='6'&&!akPL(a)),1],['Liabilitas',a=>a[0]==='2'&&!akPL(a),-1],['Ekuitas',a=>a[0]==='3',-1]]:[['Aset',a=>a[0]==='1'||a.startsWith('?1'),1],['Liabilitas',a=>a[0]==='2'||a.startsWith('?2'),-1],['Ekuitas',a=>a[0]==='3'||a.startsWith('?3'),-1]];
 let h='',rows=[],tot={};G.forEach(([t,f,sg])=>{const ks=Object.keys(v).filter(f).filter(a=>Math.abs(v[a])>=1).sort();let s=ks.reduce((x,a)=>x+sg*v[a],0);if(t==='Ekuitas')s+=ld+lb;tot[t]=s;
  h+=`<tr class="sub"><td>${t}</td><td class="num">${rp(s)}</td></tr>`+ks.map(a=>`<tr class="ind"><td><a href="javascript:void 0" class="bb-link" onclick="arsDetN('${a}','${asOf}','${mode}')">${arsLbl(a,mode)}</a></td><td class="num">${nn(sg*v[a])}</td></tr>`).join('')+(t==='Ekuitas'?`<tr class="ind"><td>Laba ditahan (laba tahun-tahun sebelumnya)</td><td class="num">${nn(ld)}</td></tr><tr class="ind"><td>Laba tahun berjalan</td><td class="num">${nn(lb)}</td></tr>`:'');
  rows.push([t,'',Math.round(s)],...ks.map(a=>['',a+' '+(mode==='asli'?akNm(a):coaNm(a)||kasNameByCoa(a)),Math.round(sg*v[a])]));if(t==='Ekuitas')rows.push(['','Laba ditahan',Math.round(ld)],['','Laba tahun berjalan',Math.round(lb)])});
 const un=Object.keys(v).filter(a=>!G.some(g=>g[1](a))&&Math.abs(v[a])>=1);if(un.length)h+=`<tr class="sub"><td class="out">Belum dipetakan / lain</td><td></td></tr>`+un.map(a=>`<tr class="ind"><td><a href="javascript:void 0" class="bb-link" onclick="arsDetN('${a}','${asOf}','${mode}')">${arsLbl(a,mode)}</a></td><td class="num">${nn(v[a])}</td></tr>`).join('');
 const sel=Math.round(tot.Aset-tot.Liabilitas-tot.Ekuitas);h+=`<tr class="grand"><td>Liabilitas + Ekuitas</td><td class="num">${rp(tot.Liabilitas+tot.Ekuitas)}</td></tr>`;return {h,rows,ok:Math.abs(sel)<2,sel}}
function arsXlsx(name,aoa){const ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new();ws['!cols']=[{wch:26},{wch:48},{wch:18},{wch:18},{wch:18}];XLSX.utils.book_append_sheet(wb,ws,'Laporan');XLSX.writeFile(wb,name+'.xlsx')}
function arsSysPL(y){const v={},m0=dataMulai();journal().forEach(l=>{if(!l.t.startsWith(y)||!sysPL(l.a))return;if(l.t<m0&&!/^(Pendapatan|Biaya) PLT-/.test(l.r||''))return;v[l.a]=(v[l.a]||0)+l.v});return v}
/* ---------- tampilan ---------- */
VIEWS.arsip=()=>{if(!ROLES[ROLE].kelola)return emptyCard?emptyCard('Arsip hanya untuk Direktur dan Admin Keuangan.'):'';
 if(!ARS.sum&&!ARS.loading&&!ARS.err){arsLoad();return '<div class="card"><p class="mut">Memuat arsip…</p></div>'}
 if(ARS.loading&&!ARS.sum)return '<div class="card"><p class="mut">Memuat arsip…</p></div>';
 const tabs=[['lr','Laba Rugi'],['nrc','Neraca'],['gab','Laba Rugi Gabungan'],['cari','Cari Transaksi'],['map','Pemetaan COA'],['data','Data Arsip']];
 const yms=arsYms(),ys=[...new Set(yms.map(m=>m.slice(0,4)))];if(!ARS.y||!ys.includes(ARS.y))ARS.y=ys[ys.length-1]||'';
 let body='';
 if(ARS.err)body=`<div class="card"><p class="out">${esc(ARS.err)}</p><button class="btn" onclick="ARS.err='';arsLoad(true)">Coba lagi</button></div>`;
 else if(!yms.length&&ARS.tab!=='data')body=`<div class="card"><div class="empty">Arsip masih kosong. Buka tab <b>Data Arsip</b> lalu unggah file Buku Besar dari Kledo.</div></div>`;
 else body=({lr:arsVLR,nrc:arsVNrc,gab:arsVGab,cari:arsVCari,map:arsVMap,data:arsVData}[ARS.tab])();
 return `<div class="card" style="padding-bottom:0"><div class="tabs" style="border:0">${tabs.map(([k,l])=>`<button class="${ARS.tab===k?'on':''}" onclick="ARS.tab='${k}';render()">${l}</button>`).join('')}</div></div>${body}`};
function arsModeSel(){return `<div class="field"><label for="ar-mode">Tampilan</label><select id="ar-mode" onchange="ARS.mode=this.value;render()">${opt('rapi','Dirapikan (COA sistem)',ARS.mode)+opt('asli','Sesuai Kledo (asli)',ARS.mode)}</select></div>`}
function arsSelisih(y){const out={};const add=(k,l,v)=>{if(!v)return;out[k]=out[k]||{l,v:0};out[k].v+=v};
 (ARS.sum||[]).forEach(r=>{if(!r.ym.startsWith(y))return;const a=akPL(r.acc),b=arsPLk(akCoa(r.acc)||('?'+r.acc));if(a===b)return;add('m'+r.acc,r.acc+' '+akNm(r.acc)+' → '+(akCoa(r.acc)||'?')+' '+coaNm(akCoa(r.acc)),b?-r.v:r.v)});
 (ARS.rr||[]).forEach(r=>{if(!r.ym.startsWith(y))return;const ru=ruleOf(r.acc,r.t);if(!ru)return;const from=akCoa(r.acc)||('?'+r.acc),a=arsPLk(from),b=arsPLk(ru.coa);if(a===b)return;add('r'+ru.id,'Aturan "'+ru.kw+'" di '+r.acc+' → '+ru.coa+' '+coaNm(ru.coa),b?-r.v:r.v)});
 return Object.values(out).filter(x=>Math.abs(x.v)>=1).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v))}
function arsVLR(){const ys=[...new Set(arsYms().map(m=>m.slice(0,4)))],y=ARS.y,last=arsYms().filter(m=>m.startsWith(y)).pop()||'';const T=arsLRTable(y,ARS.mode),A=arsLR(y,'asli').lab,R=arsLR(y,'rapi').lab;
 return `<div class="card"><div class="filters"><div class="field"><label for="ar-y">Tahun</label><select id="ar-y" onchange="ARS.y=this.value;render()">${ys.map(x=>opt(x,x,y)).join('')}</select></div>${arsModeSel()}
  <div class="sum" style="margin-left:auto"><span>Laba asli Kledo <b>${rp(A)}</b></span><span>Laba dirapikan <b>${rp(R)}</b></span><span>Selisih <b class="${Math.abs(R-A)>=1?'out':''}">${rp(R-A)}</b></span></div>
  <button class="btn" onclick="arsXlsx('Laba rugi arsip ${y} (${ARS.mode==='asli'?'asli Kledo':'dirapikan'})',[['Laba Rugi ${y} · ${ARS.mode==='asli'?'sesuai Kledo':'dirapikan, COA sistem'}'],[]].concat(arsLRTable('${y}',ARS.mode).rows))">Unduh Excel</button></div>
  <p class="mut" style="font-size:12.5px;margin:8px 0 0">Periode ${tg(y+'-'+(arsYms().find(m=>m.startsWith(y))||'').slice(5)+'-01')} – akhir ${BLNF[+last.slice(5)-1]} ${y}. ${ARS.mode==='asli'?'Angka sama dengan laporan Laba Rugi Kledo.':'Akun Kledo dipindah ke COA sistem sesuai tab Pemetaan COA. Selisih laba muncul karena ada akun atau transaksi yang pindah antara neraca dan laba rugi, rinciannya di bawah.'}</p>${Math.abs(R-A)>=1?`<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Penyebab selisih laba ${y}</th><th class="num">Pengaruh ke laba</th></tr></thead><tbody>${arsSelisih(y).map(x=>`<tr><td style="font-size:12.5px">${esc(x.l)}</td><td class="num ${x.v<0?'out':'in'}">${nn(x.v)}</td></tr>`).join('')}</tbody></table></div>`:''}</div>
 <div class="card"><table class="tbl lr"><tbody>${T.h}</tbody></table></div>`}
function arsVNrc(){const yms=arsYms();const opts=[...new Set(yms.map(m=>m.slice(0,4)))].map(y=>yms.filter(m=>m.startsWith(y)).pop());if(!ARS.asOf||!opts.includes(ARS.asOf))ARS.asOf=opts[opts.length-1];
 const T=arsNrcTable(ARS.asOf,ARS.mode),end=ARS.asOf+'-'+String(new Date(Date.UTC(+ARS.asOf.slice(0,4),+ARS.asOf.slice(5),0)).getUTCDate()).padStart(2,'0');
 return `<div class="card"><div class="filters"><div class="field"><label for="ar-as">Per tanggal</label><select id="ar-as" onchange="ARS.asOf=this.value;render()">${opts.map(m=>{const e=m+'-'+String(new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate()).padStart(2,'0');return opt(m,tgF(e),ARS.asOf)}).join('')}</select></div>${arsModeSel()}
  <div class="sum" style="margin-left:auto"><span>${T.ok?'<span class="pill p-in">Seimbang</span>':'<span class="pill p-out">Selisih '+rp(T.sel)+'</span>'}</span></div>
  <button class="btn" onclick="arsXlsx('Neraca arsip ${end} (${ARS.mode==='asli'?'asli Kledo':'dirapikan'})',[['Neraca per ${tgF(end)} · ${ARS.mode==='asli'?'sesuai Kledo':'dirapikan, COA sistem'}'],[]].concat(arsNrcTable(ARS.asOf,ARS.mode).rows))">Unduh Excel</button></div></div>
 <div class="card"><table class="tbl lr"><tbody>${T.h}</tbody></table>${ARS.mode==='asli'?'<p class="note" style="margin:12px 0 0">Sesuai Kledo: akun "Saham" tetap di aset lancar dan aset tetap tanpa akumulasi penyusutan, persis seperti neraca Kledo.</p>':''}</div>`}
function arsVGab(){const yms=arsYms(),ys=[...new Set(yms.map(m=>m.slice(0,4)).concat([dataMulai().slice(0,4)]))].sort();if(!ARS.gy||!ys.includes(ARS.gy))ARS.gy=dataMulai().slice(0,4);const y=ARS.gy,m0=dataMulai();
 const A={},M=arsAgg();Object.entries(M).forEach(([ym,m])=>{if(!ym.startsWith(y)||ym>=m0.slice(0,7))return;Object.entries(m.s).forEach(([a,x])=>{if(arsPLk(a))A[a]=(A[a]||0)+x})});
 const B=arsSysPL(y),keys=[...new Set(Object.keys(A).concat(Object.keys(B)))].filter(a=>Math.abs(A[a]||0)>=1||Math.abs(B[a]||0)>=1).sort();
 const am=yms.filter(m=>m.startsWith(y)&&m<m0.slice(0,7)),lA=am.length?BLNF[+am[0].slice(5)-1]+'–'+BLNF[+am[am.length-1].slice(5)-1]:'–',lB=y>=m0.slice(0,4)?BLNF[+m0.slice(5,7)-1]+'–Des':'–';
 const sg=a=>sysInc(a)?-1:1,secs=arsSecs('rapi');let h='',rows=[['Laba Rugi Gabungan '+y,'','Arsip Kledo ('+lA+')','Sistem baru ('+lB+')','Total '+y],[]];const tot=[0,0];
 secs.forEach(([t,f,inc])=>{const ks=keys.filter(f);if(!ks.length)return;const s=[0,0];ks.forEach(a=>{s[0]+=sg(a)*(A[a]||0);s[1]+=sg(a)*(B[a]||0)});
  h+=`<tr class="sub"><td>${t}</td><td class="num">${nn(s[0])}</td><td class="num">${nn(s[1])}</td><td class="num">${nn(s[0]+s[1])}</td></tr>`+ks.map(a=>`<tr class="ind"><td><a href="javascript:void 0" class="bb-link" onclick="arsDet('${a}','${y}','rapi',1)">${arsLbl(a,'rapi')}</a></td><td class="num">${nn(sg(a)*(A[a]||0))}</td><td class="num">${nn(sg(a)*(B[a]||0))}</td><td class="num">${nn(sg(a)*((A[a]||0)+(B[a]||0)))}</td></tr>`).join('');
  rows.push([t,'',Math.round(s[0]),Math.round(s[1]),Math.round(s[0]+s[1])],...ks.map(a=>['',a+' '+coaNm(a),Math.round(sg(a)*(A[a]||0)),Math.round(sg(a)*(B[a]||0)),Math.round(sg(a)*((A[a]||0)+(B[a]||0)))]))});
 const LA=-keys.reduce((s,a)=>s+(A[a]||0),0),LB=-keys.reduce((s,a)=>s+(B[a]||0),0);rows.push(['Laba (rugi) bersih','',Math.round(LA),Math.round(LB),Math.round(LA+LB)]);ARS.gabRows=rows;
 return `<div class="card"><div class="filters"><div class="field"><label for="ar-gy">Tahun</label><select id="ar-gy" onchange="ARS.gy=this.value;render()">${ys.map(x=>opt(x,x,y)).join('')}</select></div>
  <div class="sum" style="margin-left:auto"><span>Laba setahun <b>${rp(LA+LB)}</b></span></div><button class="btn" onclick="arsXlsx('Laba rugi gabungan ${y}',ARS.gabRows)">Unduh Excel</button></div>
  <p class="mut" style="font-size:12.5px;margin:8px 0 0">Bulan sebelum ${tgF(m0)} diambil dari arsip Kledo (versi dirapikan), mulai ${tgF(m0)} dari pembukuan sistem baru. Pendapatan & biaya batch yang dicatat di sistem baru ikut dihitung penuh (termasuk hari batch sebelum tanggal mulai), dan pendapatan Kledo untuk invoice peserta yang sama sudah dikeluarkan dari arsip lewat aturan di Pemetaan COA, jadi tidak dobel. Semua memakai COA sistem, jadi bisa langsung dipakai untuk SPT tahunan.</p></div>
 <div class="card"><div class="tbl-wrap"><table class="tbl lr"><thead><tr><th>Akun</th><th class="num">Arsip Kledo<br><small>${lA}</small></th><th class="num">Sistem baru<br><small>${lB}</small></th><th class="num">Total ${y}</th></tr></thead><tbody>${h}
 <tr class="grand"><td>Laba (rugi) bersih</td><td class="num">${rp(LA)}</td><td class="num">${rp(LB)}</td><td class="num ${LA+LB>=0?'in':'out'}">${rp(LA+LB)}</td></tr></tbody></table></div></div>`}
async function arsCari(off){const C=ARS.cari;C.off=off||0;const p=['limit=100','offset='+C.off];if(C.q)p.push('q='+encodeURIComponent(C.q));if(C.acc)p.push('acc='+encodeURIComponent(C.acc));if(C.y)p.push('y='+C.y);if(C.m)p.push('m='+C.m);
 try{ARS.hasil=await api('arsip_rows&'+p.join('&'))}catch(e){toast(e.message)}render()}
function arsVCari(){const C=ARS.cari,accs=[...new Set((ARS.sum||[]).map(r=>r.acc))].sort(),ys=[...new Set(arsYms().map(m=>m.slice(0,4)))],H=ARS.hasil;
 return `<div class="card"><div class="filters">
  <div class="field" style="flex:1;min-width:200px"><label for="ac-q">Cari (nama, keterangan, no. transaksi)</label><input id="ac-q" value="${esc(C.q)}" placeholder="mis. Pertamina, INV/02217, honor" onkeydown="if(event.key==='Enter'){ARS.cari.q=this.value;arsCari(0)}"></div>
  <div class="field"><label for="ac-acc">Akun Kledo</label><select id="ac-acc" onchange="ARS.cari.acc=this.value">${opt('','Semua akun',C.acc)+accs.map(a=>opt(a,a+' '+akNm(a),C.acc)).join('')}</select></div>
  <div class="field"><label for="ac-y">Tahun</label><select id="ac-y" onchange="ARS.cari.y=this.value">${opt('','Semua',C.y)+ys.map(y=>opt(y,y,C.y)).join('')}</select></div>
  <div class="field"><label for="ac-m">Bulan</label><select id="ac-m" onchange="ARS.cari.m=this.value">${opt('','Semua',C.m)+BLNF.map((b,i)=>opt(String(i+1),b,C.m)).join('')}</select></div>
  <button class="btn pri" onclick="ARS.cari.q=$('ac-q').value;arsCari(0)">Cari</button></div></div>
 ${H?`<div class="card"><div class="sum"><span>${H.n} transaksi</span><span>Debit <b>${rp(H.d)}</b></span><span>Kredit <b>${rp(H.k)}</b></span></div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Akun Kledo → sistem</th><th>Sumber</th><th>Kontak</th><th>Keterangan</th><th>No.</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead><tbody>
  ${H.rows.map(r=>{const c=akCoa(r[2]);return `<tr><td class="num">${tg(r[1])}</td><td><span class="mono">${esc(r[2])}</span> ${esc(r[3])}<div class="mut" style="font-size:12px">→ ${c?'<span class="mono">'+c+'</span> '+esc(coaNm(c)||kasNameByCoa(c)):'<span class="out">belum dipetakan</span>'}</div></td><td style="font-size:12.5px">${esc(r[4])}</td><td style="font-size:12.5px">${esc(r[5])}</td><td style="font-size:12.5px;min-width:200px">${esc(r[6])}${r[7]?'<div class="mut">'+esc(r[7])+'</div>':''}</td><td class="mono" style="font-size:12px">${esc(r[8])}</td><td class="num">${nn(+r[9])}</td><td class="num">${nn(+r[10])}</td></tr>`}).join('')||'<tr><td colspan="8" class="mut">Tidak ada transaksi yang cocok.</td></tr>'}
  </tbody></table></div><div class="row" style="margin-top:10px">${C.off>0?`<button class="btn sm" onclick="arsCari(${Math.max(0,C.off-100)})">← Sebelumnya</button>`:''}<span class="mut" style="font-size:12.5px">${H.n?(C.off+1)+'–'+Math.min(C.off+100,H.n)+' dari '+H.n:''}</span>${C.off+100<H.n?`<button class="btn sm" onclick="arsCari(${C.off+100})">Berikutnya →</button>`:''}</div></div>`:'<div class="card"><p class="mut" style="margin:0">Ketik kata kunci lalu klik Cari. Bisa dikombinasikan dengan filter akun, tahun, dan bulan.</p></div>'}`}
function arsVMap(){const ed=ROLES[ROLE].kelola,d=amapDoc(),cnt={};(ARS.sum||[]).forEach(r=>{cnt[r.acc]=(cnt[r.acc]||0)+Math.abs(r.v)});const accs=Object.keys(cnt).sort();
 const coaOpts=sel=>opt('','— belum dipetakan —',sel)+COA.map(c=>opt(c[0],c[0]+' '+c[1],sel)).join('')+Object.keys(AK_NEED).filter(k=>!COA.some(c=>c[0]===k)).map(k=>opt(k,k+' '+AK_NEED[k][0]+' (belum ada di COA)',sel)).join('');
 const used=new Set(accs.map(akCoa).concat((d.rules||[]).map(r=>r.coa)).filter(Boolean)),miss=[...used].filter(c=>!COA.some(x=>x[0]===c));const un=accs.filter(a=>!akCoa(a));
 const hit={};(ARS.rr||[]).forEach(r=>{const ru=ruleOf(r.acc,r.t);if(ru){hit[ru.id]=hit[ru.id]||[0,0];hit[ru.id][0]++;hit[ru.id][1]+=r.v}});
 return `<div class="card"><h2>Pemetaan akun Kledo → COA sistem <small>${accs.length} akun dipakai di arsip</small></h2>
  ${miss.length?`<div class="note" style="margin-bottom:10px">${miss.length} akun tujuan belum ada di COA: ${miss.map(c=>'<span class="mono">'+c+'</span> '+esc((AK_NEED[c]||[''])[0])).join(', ')}. ${ed?`<button class="btn sm pri" onclick="akAddMissing()">Tambahkan ke COA</button>`:''}</div>`:''}
  ${un.length?`<div class="note" style="margin-bottom:10px;border-color:var(--out)">${un.length} akun belum dipetakan: ${un.map(a=>'<span class="mono">'+a+'</span> '+esc(akNm(a))).join(', ')}.</div>`:''}
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Akun Kledo</th><th>Kategori Kledo</th><th>Akun sistem</th></tr></thead><tbody>
  ${accs.map(a=>{const c=akCoa(a),ov=(d.acc||{})[a]!==undefined;return `<tr><td><span class="mono">${esc(a)}</span> ${esc(akNm(a,(ARS.sum.find(r=>r.acc===a)||{}).nm))}</td><td class="mut" style="font-size:12.5px">${esc(akKat(a))}</td><td>${ed?`<select aria-label="Akun sistem untuk ${esc(a)}" onchange="akSet('${a}',this.value)">${coaOpts(c)}</select>${ov?' <span class="pill p-tr">diubah</span>':''}`:(c?c+' '+esc(coaNm(c)):'–')}</td></tr>`}).join('')}
  </tbody></table></div></div>
 <div class="card"><h2>Aturan kata kunci <small>memindahkan transaksi tertentu ke akun lain</small></h2>
  <p class="mut" style="font-size:12.5px;margin:0 0 10px">Transaksi di akun Kledo yang dipilih, yang kontak/keterangan/referensinya mengandung salah satu kata kunci (pisahkan dengan koma), dipindah ke akun tujuan. Aturan dicek dari atas; yang pertama cocok dipakai.</p>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Akun Kledo</th><th>Kata kunci</th><th>Pindah ke</th><th class="num">Transaksi terkena</th>${ed?'<th></th>':''}</tr></thead><tbody>
  ${(d.rules||[]).map((r,i)=>`<tr><td>${ed?`<select aria-label="Akun Kledo" onchange="akRule(${i},'acc',this.value)">${accs.concat(accs.includes(r.acc)?[]:[r.acc]).map(a=>opt(a,a+' '+akNm(a),r.acc)).join('')}</select>`:esc(r.acc)}</td>
   <td>${ed?`<input aria-label="Kata kunci" value="${esc(r.kw)}" style="min-width:220px" onchange="akRule(${i},'kw',this.value)">`:esc(r.kw)}</td><td>${ed?`<select aria-label="Akun tujuan" onchange="akRule(${i},'coa',this.value)">${coaOpts(r.coa)}</select>`:esc(r.coa)}</td>
   <td class="num">${hit[r.id]?hit[r.id][0]+' · '+nn(Math.abs(hit[r.id][1])):'0'}</td>${ed?`<td><button class="btn sm danger" onclick="akRuleDel(${i})">Hapus</button></td>`:''}</tr>`).join('')}
  </tbody></table></div>${ed?`<div class="row" style="margin-top:10px"><button class="btn sm" onclick="akRuleAdd()">+ Tambah aturan</button>${(ARS.rrKey!==[...new Set((d.rules||[]).map(r=>r.acc))].sort().join(','))?'<button class="btn sm pri" onclick="arsLoad(true)">Terapkan aturan</button>':''}</div>`:''}</div>`}
function akSet(a,c){const d=amapEdit();d.acc=d.acc||{};const def=(AK_DEF[a]||[])[2];const dc=def==='KAS'?akKas(AK_DEF[a][0]):def;if(c===dc)delete d.acc[a];else d.acc[a]=c;audit('Mengubah pemetaan arsip '+a+' → '+(c||'kosong'));render()}
function akRule(i,k,v){const d=amapEdit();d.rules[i][k]=k==='kw'?v.trim():v;render()}
function akRuleAdd(){const d=amapEdit();d.rules.push({id:'r'+uid(),acc:'8-80999',kw:'',coa:'8-1101'});render()}
function akRuleDel(i){const d=amapEdit();const r=d.rules.splice(i,1)[0];if(r&&AK_RULES.some(x=>x.id===r.id))d.del=[...new Set((d.del||[]).concat(r.id))];render()}
function akAddMissing(){const used=new Set(Object.keys(ARS.sum?Object.fromEntries(ARS.sum.map(r=>[r.acc,1])):{}).map(akCoa).concat((amapDoc().rules||[]).map(r=>r.coa)).filter(Boolean));let n=0;
 used.forEach(c=>{if(COA.some(x=>x[0]===c))return;const nd=AK_NEED[c];if(!nd)return;COA.push([c,nd[0],nd[1]]);n++});COA.sort((a,b)=>a[0]<b[0]?-1:1);audit('Menambah '+n+' akun COA untuk arsip Kledo');toast(n+' akun ditambahkan ke COA.');render()}
function arsVData(){const I=ARS.info||[];
 return `<div class="card"><h2>Unggah Buku Besar Kledo</h2>
  <p class="mut" style="font-size:12.5px;margin:0 0 10px">Ekspor dari Kledo: Laporan → Buku Besar → semua akun → Ekspor Excel. Boleh beberapa file sekaligus (mis. per tahun). Mengunggah ulang file dengan periode yang sama akan menggantikan data periode itu, tidak dobel.</p>
  <div class="row dropz" data-drop="ar-file" style="padding:14px"><input type="file" id="ar-file" multiple accept=".xlsx,.xls" onchange="arsUpload([...this.files])"><span class="mut">atau tarik & lepas file ke sini</span></div>
  ${ARS.up?`<p class="note" style="margin:10px 0 0">${esc(ARS.up)}</p>`:''}</div>
 <div class="card"><h2>Periode yang tersimpan</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Periode</th><th class="num">Transaksi</th><th>Tanggal pertama</th><th>Tanggal terakhir</th><th class="num">Debit = Kredit</th><th></th></tr></thead><tbody>
  ${I.map(p=>`<tr><td>${tgF(p.per.slice(0,10))} – ${tgF(p.per.slice(11))}</td><td class="num">${nn(+p.trx)}</td><td>${tg(p.a)}</td><td>${tg(p.b)}</td><td class="num">${Math.abs((+p.d)-(+p.k))<2?'<span class="pill p-in">Cocok</span>':'<span class="pill p-warn">beda '+nn((+p.d)-(+p.k))+'</span>'}</td><td><button class="btn sm danger" onclick="arsDel('${p.per}')">Hapus</button></td></tr>`).join('')||'<tr><td colspan="6" class="mut">Belum ada data.</td></tr>'}
  </tbody></table></div><p class="note" style="margin:12px 0 0">Arsip hanya untuk dilihat dan tidak mengubah pembukuan aktif. Arsip ikut tersimpan saat Unduh cadangan.</p></div>`}
/* ---------- piutang saldo awal per invoice ---------- */
let paRows=null,paOpen=false;
function paRead(f){if(!f)return;f.arrayBuffer().then(buf=>{try{const wb=XLSX.read(buf,{type:'array',cellDates:true});const ws=wb.Sheets[wb.SheetNames[0]];
 const R=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true}).map(o=>{const m={};Object.keys(o).forEach(k=>m[tiKey(k)]=o[k]);return m});
 paRows=R.filter(m=>Object.values(m).some(v=>v!=='')).map(m=>{const g=(...ks)=>{for(const k of ks)if(m[k]!==undefined&&m[k]!=='')return m[k];return''};
  const r={no:String(g('noinvoice','nomorinvoice','invoice','nomortagihan')).trim(),tgl:toIso(g('tanggal','tanggalinvoice')),jt:toIso(g('jatuhtempo','tanggaljatuhtempo')),klien:String(g('klien','pelanggan','nama')).trim(),alamat:String(g('instansi','perusahaan','alamat')).trim(),
   desk:String(g('deskripsi','keterangan')).trim(),n:Math.round(+String(g('sisatagihan','sisa','nominal')).replace(/[^\d.-]/g,'')||0),pph23:/^(ya|y|yes|1|true)$/i.test(String(g('potongpph23','pph23')).trim())};
  if(typeof g('sisatagihan','sisa','nominal')==='number')r.n=Math.round(g('sisatagihan','sisa','nominal'));
  if(!r.no)r.err='No. invoice kosong';else if(!r.klien)r.err='Nama klien kosong';else if(!r.n)r.err='Sisa tagihan kosong';else if(!r.tgl)r.err='Tanggal tidak terbaca';else if(INV.some(i=>i.no===r.no))r.err='Sudah ada di sistem';return r});render()}catch(e){toast('File tidak bisa dibaca: '+e.message)}})}
function paImport(){const ok=(paRows||[]).filter(r=>!r.err);ok.forEach(r=>INV.push({no:r.no,tgl:r.tgl,jt:r.jt||r.tgl,klien:r.klien,alamat:r.alamat,plt:'',desk:r.desk||'Sisa tagihan '+r.no+' (dari sistem lama)',qty:1,harga:r.n,ppn:false,pph23:r.pph23,src:'',status:'Belum Lunas',awal:true,by:meUser().id}));
 audit('Mengimpor '+ok.length+' piutang saldo awal ('+rp(ok.reduce((s,r)=>s+r.n,0))+')');toast(ok.length+' piutang saldo awal diimpor. Isi saldo awal akun 1-1301 sebesar '+rp(ok.reduce((s,r)=>s+r.n,0))+' supaya neraca cocok.');paRows=null;paOpen=false;render()}
function paPanel(){const ok=(paRows||[]).filter(r=>!r.err);return `<div class="card"><h2>Impor piutang saldo awal <small>tagihan dari sistem lama yang belum lunas</small></h2>
 <p class="mut" style="font-size:12.5px;margin:0 0 10px">Kolom: <b>No Invoice, Tanggal, Jatuh Tempo, Klien, Instansi, Deskripsi, Sisa Tagihan, Potong PPh 23</b>. Tagihan ini tidak menambah pendapatan atau piutang lagi (sudah tercatat di saldo awal 1-1301), tapi muncul di Piutang dan bisa ditandai lunas di menu Invoice.</p>
 <div class="row"><input type="file" accept=".xlsx,.xls,.csv" onchange="paRead(this.files[0])"></div>
 ${paRows?`<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>No</th><th>Klien</th><th>Tanggal</th><th>Jatuh tempo</th><th class="num">Sisa tagihan</th><th>PPh 23</th><th>Status</th></tr></thead><tbody>
 ${paRows.map(r=>`<tr${r.err?' style="background:var(--out-soft)"':''}><td class="mono">${esc(r.no)}</td><td>${esc(r.klien)}<div class="mut" style="font-size:12px">${esc(r.alamat)}</div></td><td>${r.tgl?tg(r.tgl):'–'}</td><td>${r.jt?tg(r.jt):'–'}</td><td class="num">${nn(r.n)}</td><td>${r.pph23?'Ya':'–'}</td><td>${r.err?'<span class="out">'+esc(r.err)+'</span>':'<span class="pill p-in">Siap</span>'}</td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="4">Total siap diimpor</td><td class="num">${nn(ok.reduce((s,r)=>s+r.n,0))}</td><td colspan="2"></td></tr></tfoot></table></div>
 <div class="row" style="margin-top:10px">${ok.length?`<button class="btn pri" onclick="paImport()">Impor ${ok.length} piutang</button>`:''}<button class="btn" onclick="paRows=null;render()">Batal</button></div>`:''}</div>`}
const _piutangV=VIEWS.piutang;
VIEWS.piutang=()=>{let h=_piutangV();if(!ROLES[ROLE].cair)return h;const n=INV.filter(i=>i.awal).length;
 const btn=`<div class="card"><div class="row" style="justify-content:space-between"><span class="mut" style="font-size:12.5px">${n?n+' tagihan dari sistem lama tercatat (saldo awal).':'Tagihan dari sistem lama yang belum lunas bisa dimasukkan per invoice.'}</span><button class="btn" onclick="paOpen=!paOpen;paRows=null;render()">${paOpen?'Tutup impor':'Impor piutang saldo awal'}</button></div></div>`;
 return btn+(paOpen?paPanel():'')+h};
/* ---------- impor aset tetap ---------- */
let asRows=null,asOpen=false;
function asRead(f){if(!f)return;f.arrayBuffer().then(buf=>{try{const wb=XLSX.read(buf,{type:'array',cellDates:true});const ws=wb.Sheets[wb.SheetNames[0]];
 asRows=XLSX.utils.sheet_to_json(ws,{defval:'',raw:true}).map(o=>{const m={};Object.keys(o).forEach(k=>m[tiKey(k)]=o[k]);return m}).filter(m=>Object.values(m).some(v=>v!=='')).map(m=>{const g=(...ks)=>{for(const k of ks)if(m[k]!==undefined&&m[k]!=='')return m[k];return''},n=v=>typeof v==='number'?Math.round(v):parseInt(String(v).replace(/\D/g,''))||0;
  const r={nama:String(g('nama','namaaset')).trim(),kat:String(g('kategori')).trim()||'Peralatan kantor',tgl:toIso(g('tanggalperolehan','tanggal','tanggalbeli')),harga:n(g('hargaperolehan','harga','hargabeli')),susut:n(g('penyusutanperbulan','penyusutan','susut')),akum:n(g('akumulasipenyusutan','akumulasi','akum'))};
  if(!r.nama)r.err='Nama kosong';else if(!r.tgl)r.err='Tanggal tidak terbaca';else if(!r.harga)r.err='Harga kosong';else if(r.akum>r.harga)r.err='Akumulasi melebihi harga';else if(ASET.some(a=>a.nama===r.nama&&a.tgl===r.tgl))r.err='Sudah ada';return r});render()}catch(e){toast('File tidak bisa dibaca: '+e.message)}})}
function asImport(){const ok=(asRows||[]).filter(r=>!r.err);ok.forEach(r=>ASET.push({nama:r.nama,kat:r.kat,tgl:r.tgl,harga:r.harga,susut:r.susut,akum:r.akum}));audit('Mengimpor '+ok.length+' aset tetap');toast(ok.length+' aset tetap diimpor.');asRows=null;asOpen=false;render()}
const _asetView0=asetView;
asetView=function(){let h=_asetView0();if(!ROLES[ROLE].kelola)return h;const ok=(asRows||[]).filter(r=>!r.err);
 const p=`<div class="card"><div class="row" style="justify-content:space-between"><span class="mut" style="font-size:12.5px">Banyak aset sekaligus bisa diimpor dari Excel. Kolom: <b>Nama, Kategori, Tanggal perolehan, Harga perolehan, Penyusutan per bulan, Akumulasi penyusutan</b>.</span><button class="btn" onclick="asOpen=!asOpen;asRows=null;render()">${asOpen?'Tutup impor':'Impor aset dari Excel'}</button></div>
 ${asOpen?`<div class="row" style="margin-top:10px"><input type="file" accept=".xlsx,.xls,.csv" onchange="asRead(this.files[0])"></div>${asRows?`<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>Nama</th><th>Kategori</th><th>Tgl perolehan</th><th class="num">Harga</th><th class="num">Penyusutan/bln</th><th class="num">Akumulasi</th><th>Status</th></tr></thead><tbody>
 ${asRows.map(r=>`<tr${r.err?' style="background:var(--out-soft)"':''}><td>${esc(r.nama)}</td><td>${esc(r.kat)}</td><td>${r.tgl?tg(r.tgl):'–'}</td><td class="num">${nn(r.harga)}</td><td class="num">${nn(r.susut)}</td><td class="num">${nn(r.akum)}</td><td>${r.err?'<span class="out">'+esc(r.err)+'</span>':'<span class="pill p-in">Siap</span>'}</td></tr>`).join('')}
 </tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${nn(ok.reduce((s,r)=>s+r.harga,0))}</td><td class="num">${nn(ok.reduce((s,r)=>s+r.susut,0))}</td><td class="num">${nn(ok.reduce((s,r)=>s+r.akum,0))}</td><td></td></tr></tfoot></table></div>
 <div class="row" style="margin-top:10px">${ok.length?`<button class="btn pri" onclick="asImport()">Impor ${ok.length} aset</button>`:''}<button class="btn" onclick="asRows=null;render()">Batal</button></div>`:''}`:''}</div>`;return p+h};
/* ---------- sambungan ---------- */
COLS.push('amap');
const _getColA=getCol,_setColA=setCol;
getCol=function(c){return c==='amap'?AMAP:_getColA(c)};setCol=function(c,v){if(c==='amap')AMAP=v;else _setColA(c,v)};
TITLES.arsip=['Arsip Kledo','Riwayat transaksi sistem lama: laba rugi & neraca per tahun, pencarian, laba rugi gabungan untuk SPT'];
MENU.forEach(g=>{if(g[0]==='Laporan')g[1].push(['arsip','Arsip Kledo',''])});
ensureCoa=function(){if(!ROLES[ROLE]||!ROLES[ROLE].kelola)return;let ch=0;[['6-1110','Fee Marketing Karyawan','Beban Operasional'],['1-1701','Investasi Saham','Aset'],['1-1304','Piutang Direksi & Pemegang Saham','Aset']].forEach(c=>{if(!COA.some(x=>x[0]===c[0])){COA.push(c);ch=1}});if(ch)COA.sort((a,b)=>a[0]<b[0]?-1:1)};

/* ---------- rincian per akun (buku besar) ---------- */
let BB=null;
function bbOpen(a,from,to){const sg=normSign(a),pl=/^[4-8]/.test(a),L=journal().filter(l=>l.a===a&&l.t<=to&&!(pl&&from&&l.t<from)).sort((x,y)=>x.t<y.t?-1:x.t>y.t?1:0).map(l=>({...l,r:(l.r||'').replace(/(PLT-\d{4}-\d{2})/,(m)=>{const n=(PLT.find(p=>p.kode===m)||{}).nama;return m+(n?' · '+n:'')})}));let awal=0;const rows=[];L.forEach(l=>{if(from&&l.t<from)awal+=l.v;else rows.push(l)});
 let run=awal;const body=rows.map(l=>{run+=l.v;return `<tr><td class="num" style="white-space:nowrap">${tg(l.t)}</td><td style="font-size:12.5px">${esc(l.r||'')}</td><td class="num">${l.v>0?nn(l.v):''}</td><td class="num">${l.v<0?nn(-l.v):''}</td><td class="num">${nn(sg*run)}</td></tr>`}).join('');
 const td=rows.reduce((s,l)=>s+(l.v>0?l.v:0),0),tk=rows.reduce((s,l)=>s+(l.v<0?-l.v:0),0);BB={a,from,to,awal,rows,sg};
 showModal(`<h3>Rincian akun <span class="mono">${a}</span> ${esc(coaN(a))}</h3><div class="mut" style="font-size:12.5px;margin-bottom:10px">${from?tgF(from)+' – ':'s.d. '}${tgF(to)} · ${rows.length} baris jurnal</div>
  <div class="tbl-wrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>Tanggal</th><th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th><th class="num">Saldo</th></tr></thead><tbody>
  ${from&&!pl?`<tr><td></td><td><i>Saldo sebelum ${tgF(from)}</i></td><td></td><td></td><td class="num">${nn(sg*awal)}</td></tr>`:''}${body||'<tr><td colspan="5" class="mut">Tidak ada transaksi.</td></tr>'}
  </tbody><tfoot><tr><td colspan="2">Total</td><td class="num">${nn(td)}</td><td class="num">${nn(tk)}</td><td class="num">${nn(sg*run)}</td></tr></tfoot></table></div>
  <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" onclick="bbXlsx()">Unduh Excel</button><button class="btn pri" onclick="this.closest('.modal-bg').remove()">Tutup</button></div>`);
 const ms=document.querySelectorAll('.modal-bg .modal');if(ms.length)ms[ms.length-1].style.width='min(980px,100%)'}
function bbXlsx(){if(!BB||!window.XLSX)return;const {a,from,to,awal,rows,sg}=BB;let run=awal;const aoa=[['Rincian akun '+a+' '+coaN(a)],[(from?from+' s.d. ':'s.d. ')+to],[],['Tanggal','Keterangan','Debit','Kredit','Saldo']];
 if(from)aoa.push(['','Saldo sebelum '+from,'','',Math.round(sg*awal)]);rows.forEach(l=>{run+=l.v;aoa.push([l.t,l.r||'',l.v>0?Math.round(l.v):'',l.v<0?Math.round(-l.v):'',Math.round(sg*run)])});
 const ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new();ws['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,'Rincian');XLSX.writeFile(wb,'Rincian akun '+a+'.xlsx')}
F.coa=F.coa||'';
const _arusKasB=VIEWS['arus-kas'];
VIEWS['arus-kas']=()=>{let h=_arusKasB();if(!F.coa)return h;const i=h.indexOf('</div></div>')+12;
 return h.slice(0,i)+`<div class="note" style="margin-bottom:14px">Menampilkan akun <b><span class="mono">${F.coa}</span> ${esc(coaN(F.coa))}</b>${F.kas?' di '+kasN(F.kas):''}. <button class="btn sm" onclick="F.coa='';render()">Tampilkan semua akun</button></div>`+h.slice(i)};

/* ---------- arsip: rincian transaksi saat angka laba rugi diklik ---------- */
let ADET=null;
async function arsDet(key,y,mode,gab){const m0=dataMulai(),un=key[0]==='?',acc0=un?key.slice(1):key,asli=mode==='asli'||un;
 const tgt=r=>{const ru=ruleOf(r.acc,r.t);return ru?ru.coa:akCoa(r.acc)};
 const accs=asli?[acc0]:[...new Set((ARS.sum||[]).map(r=>r.acc).filter(a=>akCoa(a)===key).concat((amapDoc().rules||[]).filter(r=>r.coa===key).map(r=>r.acc)))];
 let res=[];try{if(accs.length)res=(await api('arsip_rows&limit=20000&y='+y+'&accs='+encodeURIComponent(accs.join(','))+(gab?'&sd='+addDays(m0,-1):''))).rows}catch(e){toast(e.message);return}
 const L=[];res.forEach(r=>{const o={id:r[0],tgl:r[1],acc:r[2],nm:r[3],src:r[4],kontak:r[5],desk:r[6],ref:r[7],no:r[8],d:+r[9],k:+r[10]};o.t=[o.kontak,o.desk,o.ref,o.no].join(' ').toLowerCase();
  if(asli||tgt(o)===key)L.push({tgl:o.tgl,dari:'Kledo',akun:o.acc+' '+akNm(o.acc,o.nm),ket:[o.kontak,o.ref||o.desk].filter(Boolean).join(' · ')+(o.no?' ('+o.no+')':''),d:o.d,k:o.k})});
 if(gab&&!asli)journal().forEach(l=>{if(l.a!==key||!l.t.startsWith(y))return;if(l.t<m0&&!/^(Pendapatan|Biaya) PLT-/.test(l.r||''))return;
  L.push({tgl:l.t,dari:'Sistem baru',akun:key+' '+coaNm(key),ket:(l.r||'').replace(/(PLT-\d{4}-\d{2})/,m=>{const n=(PLT.find(p=>p.kode===m)||{}).nama;return m+(n?' · '+n:'')}),d:l.v>0?l.v:0,k:l.v<0?-l.v:0})});
 L.sort((a,b)=>a.tgl<b.tgl?-1:a.tgl>b.tgl?1:0);const inc=asli?akInc(acc0):sysInc(key),sg=inc?-1:1,td=L.reduce((s,x)=>s+x.d,0),tk=L.reduce((s,x)=>s+x.k,0);
 const title=asli?acc0+' '+akNm(acc0):key+' '+(coaNm(key)||kasNameByCoa(key));ADET={title,y,L,sg,gab};
 showModal(`<h3>${esc(title)}</h3><div class="mut" style="font-size:12.5px;margin-bottom:10px">Tahun ${y}${gab?' · gabungan arsip Kledo + sistem baru':asli?' · sesuai Kledo':' · dirapikan'} · ${L.length} transaksi${asli?'':' · termasuk transaksi yang dipindah lewat aturan kata kunci'}</div>
  <div class="tbl-wrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>Tanggal</th><th>Sumber</th>${asli?'':'<th>Akun Kledo</th>'}<th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead><tbody>
  ${L.map(x=>`<tr><td class="num" style="white-space:nowrap">${tg(x.tgl)}</td><td style="font-size:12px">${x.dari==='Kledo'?'<span class="pill p-mut">Kledo</span>':'<span class="pill p-acc">Sistem</span>'}</td>${asli?'':`<td style="font-size:12px">${x.dari==='Kledo'?esc(x.akun):'–'}</td>`}<td style="font-size:12.5px;min-width:220px">${esc(x.ket)}</td><td class="num">${x.d?nn(x.d):''}</td><td class="num">${x.k?nn(x.k):''}</td></tr>`).join('')||'<tr><td colspan="6" class="mut">Tidak ada transaksi.</td></tr>'}
  </tbody><tfoot><tr><td colspan="${asli?3:4}">Total · nilai di laporan ${rp(sg*(td-tk))}</td><td class="num">${nn(td)}</td><td class="num">${nn(tk)}</td></tr></tfoot></table></div>
  <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" onclick="arsDetXlsx()">Unduh Excel</button><button class="btn pri" onclick="this.closest('.modal-bg').remove()">Tutup</button></div>`);
 const ms=document.querySelectorAll('.modal-bg .modal');if(ms.length)ms[ms.length-1].style.width='min(1080px,100%)'}
function arsDetXlsx(){if(!ADET||!window.XLSX)return;const aoa=[[ADET.title+' · '+ADET.y],[],['Tanggal','Sumber','Akun Kledo','Keterangan','Debit','Kredit']].concat(ADET.L.map(x=>[x.tgl,x.dari,x.dari==='Kledo'?x.akun:'',x.ket,Math.round(x.d)||'',Math.round(x.k)||'']));
 const ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new();ws['!cols']=[{wch:12},{wch:12},{wch:34},{wch:70},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,'Rincian');XLSX.writeFile(wb,'Rincian '+ADET.title.replace(/[\\/:*?"<>|]+/g,'-')+' '+ADET.y+'.xlsx')}

/* ---------- biaya batch dari masa Kledo (hanya tampilan laba rugi batch, tidak masuk jurnal) ---------- */
let ABAT=[],abOpen='',abQ={q:'',dari:'',sd:''},abHasil=null;
const abatDoc=k=>ABAT.find(x=>x.id===k);
function abatLines(k){const d=abatDoc(k);return d?(d.rows||[]).map(r=>({a:r.coa||'5-1115',v:+r.n,l:r.ket+' (arsip Kledo, '+tg(r.tgl)+')'})):[]}
function abatTotal(k){const d=abatDoc(k);return d?(d.rows||[]).reduce((s,r)=>s+(+r.n||0),0):0}
async function abCari(){const p=PLT.find(x=>x.kode===abOpen);if(!p)return;const q=$('ab-q')?$('ab-q').value.trim():abQ.q;abQ={q,dari:$('ab-dari')?$('ab-dari').value:abQ.dari,sd:$('ab-sd')?$('ab-sd').value:abQ.sd};
 const prm=['limit=2000'];if(abQ.q)prm.push('q='+encodeURIComponent(abQ.q));if(abQ.dari)prm.push('dari='+abQ.dari);if(abQ.sd)prm.push('sd='+abQ.sd);
 try{const r=(await api('arsip_rows&'+prm.join('&'))).rows;abHasil=r.map(x=>({id:+x[0],tgl:x[1],acc:x[2],nm:x[3],kontak:x[5],desk:x[6],ref:x[7],no:x[8],n:(+x[9])-(+x[10])})).filter(x=>akPL(x.acc)&&!akInc(x.acc)&&x.n>0)}catch(e){toast(e.message)}render()}
function abOpenFor(k){const p=PLT.find(x=>x.kode===k);abOpen=k;abHasil=null;const nm=p.nama.toLowerCase(),bt=(nm.match(/batch\s*\d+/)||[''])[0],jn=['offline','online','blanded','blended','bnsp','iht','in house'].find(t=>nm.includes(t))||'';abQ={q:[jn,bt].filter(Boolean).join(' ')||p.nama.split(' ').slice(-2).join(' '),dari:addDays(p.mulai||dataMulai(),-75),sd:addDays(dataMulai(),-1)};render();setTimeout(abCari,0)}
function abToggle(id,on){const r=(abHasil||[]).find(x=>x.id===id);if(!r)return;let d=abatDoc(abOpen);if(!d){d={id:abOpen,rows:[]};ABAT.push(d)}
 const key=r.tgl+'|'+r.acc+'|'+r.no+'|'+r.n;if(on){const other=ABAT.find(x=>x.id!==abOpen&&(x.rows||[]).some(y=>y.key===key));if(other){toast('Transaksi ini sudah dikaitkan ke batch '+other.id+'.');render();return}
  if(!d.rows.some(y=>y.key===key))d.rows.push({key,tgl:r.tgl,acc:r.acc,coa:akCoa(r.acc)||'5-1115',n:Math.round(r.n),ket:[r.kontak,r.ref||r.desk].filter(Boolean).join(' · ')})}
 else d.rows=d.rows.filter(y=>y.key!==key);audit((on?'Mengaitkan':'Melepas')+' biaya arsip Kledo '+rp(r.n)+' ke batch '+abOpen);render()}
function abRemove(k,key){const d=abatDoc(k);if(!d)return;d.rows=d.rows.filter(y=>y.key!==key);audit('Melepas biaya arsip Kledo dari batch '+k);render()}
function abPanel(){const p=PLT.find(x=>x.kode===abOpen);if(!p)return'';const d=abatDoc(abOpen),linked=new Set(((d||{}).rows||[]).map(r=>r.key)),tot=abatTotal(abOpen);
 return `<div class="card"><h2>Biaya dari masa Kledo untuk ${esc(p.nama)} <small class="mono">${p.kode}</small><button class="btn sm" onclick="abOpen='';render()">Tutup</button></h2>
  <p class="mut" style="font-size:12.5px;margin:0 0 10px">Centang pengeluaran sebelum ${tgF(dataMulai())} (masih tercatat di Kledo) yang milik batch ini. Biaya ini ikut tampil di laba rugi batch, tapi <b>tidak dicatat ulang</b> di pembukuan karena sudah ada di arsip Kledo.</p>
  <div class="filters"><div class="field" style="flex:1;min-width:180px"><label for="ab-q">Kata kunci</label><input id="ab-q" value="${esc(abQ.q)}" placeholder="mis. batch 74" onkeydown="if(event.key==='Enter')abCari()"></div>
   <div class="field"><label for="ab-dari">Dari</label><input type="date" id="ab-dari" value="${abQ.dari}"></div><div class="field"><label for="ab-sd">Sampai</label><input type="date" id="ab-sd" value="${abQ.sd}"></div><button class="btn pri" onclick="abCari()">Cari</button></div>
  ${abHasil?`<div class="tbl-wrap" style="margin-top:10px;max-height:420px;overflow:auto"><table class="tbl"><thead><tr><th></th><th>Tanggal</th><th>Akun Kledo → sistem</th><th>Keterangan</th><th class="num">Nominal</th></tr></thead><tbody>
  ${abHasil.map(r=>{const key=r.tgl+'|'+r.acc+'|'+r.no+'|'+Math.round(r.n),c=akCoa(r.acc);return `<tr><td><input type="checkbox" aria-label="Kaitkan" ${linked.has(key)?'checked':''} onchange="abToggle(${r.id},this.checked)"></td><td class="num">${tg(r.tgl)}</td><td style="font-size:12px"><span class="mono">${r.acc}</span> ${esc(akNm(r.acc,r.nm))}<div class="mut">→ ${c} ${esc(coaNm(c))}</div></td><td style="font-size:12.5px">${esc([r.kontak,r.ref||r.desk].filter(Boolean).join(' · '))} <span class="mono mut">${esc(r.no)}</span></td><td class="num">${nn(r.n)}</td></tr>`}).join('')||'<tr><td colspan="5" class="mut">Tidak ada pengeluaran yang cocok. Ganti kata kunci atau rentang tanggal.</td></tr>'}
  </tbody></table></div>`:'<p class="mut">Mencari…</p>'}
  <div class="sum" style="margin-top:10px"><span>${((d||{}).rows||[]).length} transaksi dikaitkan</span><span>Total biaya dari Kledo <b>${rp(tot)}</b></span></div></div>`}
const _pltViewA=VIEWS.pelatihan;
VIEWS.pelatihan=()=>{let h=_pltViewA();const ed=ROLES[ROLE].kelola,p=PLT.find(x=>x.kode===selPlt);if(!p)return h;
 const rowMark='+ Pakai barang dari persediaan</a></td></tr>';
 if(ed&&ARS_HAS()){const btn=`<tr class="ind"><td colspan="2"><button class="btn sm" onclick="abOpenFor('${p.kode}')">+ Biaya dari masa Kledo (sebelum ${tg(dataMulai())})</button></td></tr>`;h=h.includes(rowMark)?h.replace(rowMark,rowMark+btn):h}
 const d=abatDoc(p.kode);if(d&&(d.rows||[]).length&&ed)h=h.replace('<tr class="grand"><td>Laba pelatihan</td>',`<tr class="ind"><td colspan="2" class="mut" style="font-size:12px">${d.rows.length} biaya dari arsip Kledo ikut dihitung. <a href="javascript:void 0" class="bb-link" onclick="abOpenFor('${p.kode}')">Ubah</a></td></tr><tr class="grand"><td>Laba pelatihan</td>`);
 if(abOpen===p.kode){const i=h.indexOf('</div></div>')+12;h=h.slice(0,i)+abPanel()+h.slice(i)}return h};
function ARS_HAS(){return true}
COLS.push('abat');
const _getColB=getCol,_setColB=setCol;
getCol=function(c){return c==='abat'?ABAT:_getColB(c)};setCol=function(c,v){if(c==='abat')ABAT=v;else _setColB(c,v)};

/* ---------- filter di jendela rincian (arsip & buku besar) ---------- */
let DF={q:'',bln:'',dari:'',sd:''};
function rfMatch(x,txt){const q=DF.q.trim().toLowerCase();if(q&&!q.split(/\s+/).every(w=>txt.toLowerCase().includes(w)))return false;
 if(DF.bln&&!x.tgl.startsWith(DF.bln))return false;if(DF.dari&&x.tgl<DF.dari)return false;if(DF.sd&&x.tgl>DF.sd)return false;return true}
function rfBar(list,fn){const ms=[...new Set(list.map(x=>x.tgl.slice(0,7)))].sort();
 return `<div class="filters" style="margin-bottom:10px"><div class="field" style="flex:1;min-width:180px"><label for="rf-q">Cari nama / keterangan</label><input id="rf-q" value="${esc(DF.q)}" placeholder="mis. Medisa, p3k, BANK/06858" oninput="clearTimeout(window._rfT);window._rfT=setTimeout(()=>{DF.q=this.value;${fn}()},250)"></div>
  <div class="field"><label for="rf-bln">Bulan</label><select id="rf-bln" onchange="DF.bln=this.value;${fn}()">${opt('','Semua',DF.bln)+ms.map(m=>opt(m,BLNF[+m.slice(5)-1]+' '+m.slice(0,4),DF.bln)).join('')}</select></div>
  <div class="field"><label for="rf-dari">Dari tanggal</label><input type="date" id="rf-dari" value="${DF.dari}" onchange="DF.dari=this.value;${fn}()"></div>
  <div class="field"><label for="rf-sd">Sampai</label><input type="date" id="rf-sd" value="${DF.sd}" onchange="DF.sd=this.value;${fn}()"></div>
  <button class="btn sm" onclick="DF={q:'',bln:'',dari:'',sd:''};['rf-q','rf-dari','rf-sd'].forEach(i=>{const e=$(i);if(e)e.value=''});const b=$('rf-bln');if(b)b.value='';${fn}()">Reset</button></div>`}
/* arsip */
const adetTxt=x=>x.akun+' '+x.ket+' '+x.dari;
function adetRows(){return ADET?ADET.L.filter(x=>rfMatch(x,adetTxt(x))):[]}
function adetFill(){const L=adetRows(),asli=ADET.asli,td=L.reduce((s,x)=>s+x.d,0),tk=L.reduce((s,x)=>s+x.k,0),tb=$('adet-tb'),tf=$('adet-tf'),info=$('adet-n');if(!tb)return;
 tb.innerHTML=L.map(x=>`<tr><td class="num" style="white-space:nowrap">${tg(x.tgl)}</td><td style="font-size:12px">${x.dari==='Kledo'?'<span class="pill p-mut">Kledo</span>':'<span class="pill p-acc">Sistem</span>'}</td>${asli?'':`<td style="font-size:12px">${x.dari==='Kledo'?esc(x.akun):'–'}</td>`}<td style="font-size:12.5px;min-width:220px">${esc(x.ket)}</td><td class="num">${x.d?nn(x.d):''}</td><td class="num">${x.k?nn(x.k):''}</td></tr>`).join('')||`<tr><td colspan="6" class="mut">Tidak ada transaksi yang cocok.</td></tr>`;
 tf.innerHTML=`<tr><td colspan="${asli?3:4}">Total ${L.length} transaksi · nilai ${rp(ADET.sg*(td-tk))}</td><td class="num">${nn(td)}</td><td class="num">${nn(tk)}</td></tr>`;info.textContent=L.length+' dari '+ADET.L.length+' transaksi'}
const _arsDet0=arsDet;
arsDet=async function(key,y,mode,gab){DF={q:'',bln:'',dari:'',sd:''};await _arsDet0(key,y,mode,gab);if(!ADET)return;ADET.asli=mode==='asli'||key[0]==='?';
 const m=[...document.querySelectorAll('.modal-bg .modal')].pop();if(!m)return;const tw=m.querySelector('.tbl-wrap');const tb=tw.querySelector('tbody'),tf=tw.querySelector('tfoot');tb.id='adet-tb';tf.id='adet-tf';
 tw.insertAdjacentHTML('beforebegin',rfBar(ADET.L,'adetFill')+'<div class="mut" id="adet-n" style="font-size:12.5px;margin-bottom:6px"></div>');adetFill()};
arsDetXlsx=function(){if(!ADET||!window.XLSX)return;const L=adetRows(),f=[DF.q&&'cari "'+DF.q+'"',DF.bln,DF.dari&&'dari '+DF.dari,DF.sd&&'s.d. '+DF.sd].filter(Boolean).join(', ');
 const aoa=[[ADET.title+' · '+ADET.y+(f?' · filter: '+f:'')],[],['Tanggal','Sumber','Akun Kledo','Keterangan','Debit','Kredit']].concat(L.map(x=>[x.tgl,x.dari,x.dari==='Kledo'?x.akun:'',x.ket,Math.round(x.d)||'',Math.round(x.k)||'']));
 aoa.push(['','','','Total',Math.round(L.reduce((s,x)=>s+x.d,0)),Math.round(L.reduce((s,x)=>s+x.k,0))]);
 const ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new();ws['!cols']=[{wch:12},{wch:12},{wch:34},{wch:70},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,'Rincian');XLSX.writeFile(wb,'Rincian '+ADET.title.replace(/[\\/:*?"<>|]+/g,'-')+' '+ADET.y+'.xlsx')};
/* buku besar (neraca & laba rugi) */
function bbRowsF(){return BB?BB.rows.filter(l=>rfMatch({tgl:l.t},l.r||'')):[]}
function bbFill(){const tb=$('bb-tb'),tf=$('bb-tf');if(!tb||!BB)return;const R=bbRowsF(),flt=DF.q||DF.bln||DF.dari||DF.sd;let run=BB.awal;const sg=BB.sg;
 const body=BB.rows.map(l=>{run+=l.v;return {l,run}}).filter(x=>R.includes(x.l)).map(({l,run})=>`<tr><td class="num" style="white-space:nowrap">${tg(l.t)}</td><td style="font-size:12.5px">${esc(l.r||'')}</td><td class="num">${l.v>0?nn(l.v):''}</td><td class="num">${l.v<0?nn(-l.v):''}</td><td class="num">${nn(sg*run)}</td></tr>`).join('');
 tb.innerHTML=(BB.from&&!BB.pl&&!flt?`<tr><td></td><td><i>Saldo sebelum ${tgF(BB.from)}</i></td><td></td><td></td><td class="num">${nn(sg*BB.awal)}</td></tr>`:'')+(body||'<tr><td colspan="5" class="mut">Tidak ada transaksi yang cocok.</td></tr>');
 const td=R.reduce((s,l)=>s+(l.v>0?l.v:0),0),tk=R.reduce((s,l)=>s+(l.v<0?-l.v:0),0);tf.innerHTML=`<tr><td colspan="2">Total ${R.length} baris${flt?' (hasil filter)':''}</td><td class="num">${nn(td)}</td><td class="num">${nn(tk)}</td><td class="num">${flt?'':nn(sg*run)}</td></tr>`}
const _bbOpen0=bbOpen;
bbOpen=function(a,from,to){DF={q:'',bln:'',dari:'',sd:''};_bbOpen0(a,from,to);if(!BB)return;BB.pl=/^[4-8]/.test(a);const m=[...document.querySelectorAll('.modal-bg .modal')].pop();if(!m)return;const tw=m.querySelector('.tbl-wrap');
 tw.querySelector('tbody').id='bb-tb';tw.querySelector('tfoot').id='bb-tf';tw.insertAdjacentHTML('beforebegin',rfBar(BB.rows.map(l=>({tgl:l.t})),'bbFill'));bbFill()};
const _bbXlsx0=bbXlsx;
bbXlsx=function(){if(!(DF.q||DF.bln||DF.dari||DF.sd))return _bbXlsx0();if(!BB||!window.XLSX)return;const R=bbRowsF();const aoa=[['Rincian akun '+BB.a+' '+coaN(BB.a)+' (hasil filter)'],[],['Tanggal','Keterangan','Debit','Kredit']].concat(R.map(l=>[l.t,l.r||'',l.v>0?Math.round(l.v):'',l.v<0?Math.round(-l.v):'']));
 const ws=XLSX.utils.aoa_to_sheet(aoa),wb=XLSX.utils.book_new();ws['!cols']=[{wch:12},{wch:60},{wch:16},{wch:16}];XLSX.utils.book_append_sheet(wb,ws,'Rincian');XLSX.writeFile(wb,'Rincian akun '+BB.a+'.xlsx')};

/* ---------- arsip: rincian saldo neraca (kumulatif sampai tanggal neraca) ---------- */
async function arsDetN(key,asOf,mode){const un=key[0]==='?',acc0=un?key.slice(1):key,asli=mode==='asli'||un;
 const end=asOf+'-'+String(new Date(Date.UTC(+asOf.slice(0,4),+asOf.slice(5),0)).getUTCDate()).padStart(2,'0');
 const tgt=r=>{const ru=ruleOf(r.acc,r.t);return ru?ru.coa:akCoa(r.acc)};
 const accs=asli?[acc0]:[...new Set((ARS.sum||[]).map(r=>r.acc).filter(a=>akCoa(a)===key).concat((amapDoc().rules||[]).filter(r=>r.coa===key).map(r=>r.acc)))];
 let res=[];try{if(accs.length)res=(await api('arsip_rows&limit=20000&sd='+end+'&accs='+encodeURIComponent(accs.join(',')))).rows}catch(e){toast(e.message);return}
 const L=[];res.forEach(r=>{const o={tgl:r[1],acc:r[2],nm:r[3],src:r[4],kontak:r[5],desk:r[6],ref:r[7],no:r[8],d:+r[9],k:+r[10]};o.t=[o.kontak,o.desk,o.ref,o.no].join(' ').toLowerCase();
  if(asli||tgt(o)===key)L.push({tgl:o.tgl,dari:'Kledo',akun:o.acc+' '+akNm(o.acc,o.nm),ket:o.src==='Saldo Awal'?'Saldo awal saat mulai Kledo':[o.kontak,o.ref||o.desk].filter(Boolean).join(' · ')+(o.no?' ('+o.no+')':''),d:o.d,k:o.k})});
 L.sort((a,b)=>a.tgl<b.tgl?-1:a.tgl>b.tgl?1:0);const aset=asli?(acc0[0]==='1'||(acc0[0]==='6'&&!akPL(acc0))):key[0]==='1'||key.startsWith('?1'),sg=aset?1:-1;
 const title=asli?acc0+' '+akNm(acc0):key+' '+(coaNm(key)||kasNameByCoa(key));ADET={title,y:'s.d. '+tgF(end),L,sg,gab:0,asli};DF={q:'',bln:'',dari:'',sd:''};
 showModal(`<h3>${esc(title)}</h3><div class="mut" style="font-size:12.5px;margin-bottom:10px">Saldo neraca per ${tgF(end)} · ${asli?'sesuai Kledo':'dirapikan'} · semua transaksi sejak awal pakai Kledo</div>
  ${rfBar(L,'adetFill')}<div class="mut" id="adet-n" style="font-size:12.5px;margin-bottom:6px"></div>
  <div class="tbl-wrap" style="max-height:55vh;overflow:auto"><table class="tbl"><thead><tr><th>Tanggal</th><th>Sumber</th>${asli?'':'<th>Akun Kledo</th>'}<th>Keterangan</th><th class="num">Debit</th><th class="num">Kredit</th></tr></thead><tbody id="adet-tb"></tbody><tfoot id="adet-tf"></tfoot></table></div>
  <div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" onclick="arsDetXlsx()">Unduh Excel</button><button class="btn pri" onclick="this.closest('.modal-bg').remove()">Tutup</button></div>`);
 const ms=document.querySelectorAll('.modal-bg .modal');if(ms.length)ms[ms.length-1].style.width='min(1080px,100%)';adetFill()}
/* neraca sistem: Laba tahun berjalan diarahkan ke laporan laba rugi */
const _bbOpenN=bbOpen;
bbOpen=function(a,from,to){if(a==='3-1301'){lapTab='lr';lapBln=to.slice(0,4);render();toast('Rincian laba tahun berjalan ada di Laba Rugi '+to.slice(0,4)+'. Klik akun di sana untuk melihat transaksinya.');return}return _bbOpenN(a,from,to)};

/* ---------- Ringkasan: pelatihan terlaris tahun ini ---------- */
const TOP_CAT=[['Ahli K3 Umum BNSP',/ahli k3 umum bnsp|bnsp online|bnsp offline|\bbnsp\b.*\bbatch\b/],['Ahli K3 Umum Kemnaker',/calon ahli k3 umum|\bak3u\b|ahli k3 umum/],['K3 Konstruksi',/konstruksi/],['Ahli K3 Listrik',/listrik/],
 ['Petugas P3K',/p3k/],['Kerja di Ketinggian',/ketinggian|\btkpt\b|\btkbt\b/],['Pengurusan SKP & Lisensi',/\bskp\b|lisensi|penerbitan baru/],['Penanggulangan Kebakaran',/kebakaran|\bfire\b|damkar/],['K3 Migas',/migas|\bbbm\b/],
 ['Operator & Alat Berat',/operator|forklift|excavator|boiler|crane|rigger/],['Lingkungan (PPPU/PPPLB3)',/\bpppu\b|ppplb3|lingkungan|limbah/],['Basic Safety Training',/basic safety/],['Auditor SMK3',/smk3|auditor/],['HSE Training',/\bhse\b/],['Hazops',/hazop/]];
const topCat=t=>{t=String(t||'').toLowerCase();if(/penginapan|ongkir|pengiriman fasilitas/.test(t))return null;for(const [n,r] of TOP_CAT)if(r.test(t))return n;return 'Lainnya'};
let TOPD={y:'',sort:'rev',cache:{},loading:''};
async function topLoad(y){if(TOPD.loading===y)return;TOPD.loading=y;const m0=dataMulai();let rows=[];
 try{if(y<=addDays(m0,-1).slice(0,4))rows=(await api('arsip_rows&accs=4-40000&limit=20000&y='+y+'&sd='+addDays(m0,-1))).rows}catch(e){rows=[]}
 const A={};rows.forEach(r=>{const o={acc:r[2],t:[r[5],r[6],r[7],r[8]].join(' ').toLowerCase(),v:(+r[10])-(+r[9])};const ru=ruleOf(o.acc,o.t);if(ru&&/^2-/.test(ru.coa))return;
  const c=topCat(r[6]+' '+r[7]);if(!c)return;A[c]=A[c]||{rev:0,n:0,ars:0,sys:0};A[c].rev+=o.v;A[c].ars+=o.v;if(o.v>0)A[c].n++});
 TOPD.cache[y]=A;TOPD.loading='';render()}
function topData(y){const base=TOPD.cache[y];if(!base)return null;const D=JSON.parse(JSON.stringify(base)),rev={};
 journal().forEach(l=>{const m=/^Pendapatan (PLT-\d{4}-\d{2})/.exec(l.r||'');if(!m||!l.t.startsWith(y)||!sysInc(l.a))return;rev[m[1]]=(rev[m[1]]||0)-l.v});
 Object.entries(rev).forEach(([k,v])=>{const p=PLT.find(x=>x.kode===k);if(!p)return;const c=topCat(p.nama)||'Lainnya';D[c]=D[c]||{rev:0,n:0,ars:0,sys:0};D[c].rev+=v;D[c].sys+=v;
  D[c].n+=p.tipe==='IHT'?(+p.peserta||0):PES.filter(x=>x.plt===k&&!x.batal&&paid(x)>0).length});
 return Object.entries(D).map(([nama,x])=>({nama,...x})).filter(x=>Math.round(x.rev)>0)}
function topCard(){if(!ROLES[ROLE].kelola)return'';const ys=[...new Set([today.slice(0,4)].concat(typeof arsYms==='function'&&ARS.sum?arsYms().map(m=>m.slice(0,4)):[]))].sort().reverse();if(!TOPD.y)TOPD.y=today.slice(0,4);const y=TOPD.y;
 if(!TOPD.cache[y]){setTimeout(()=>topLoad(y),0);return `<div class="card"><h2>Pelatihan terlaris ${y}</h2><p class="mut">Menghitung…</p></div>`}
 const L=(topData(y)||[]).sort((a,b)=>TOPD.sort==='n'?b.n-a.n||b.rev-a.rev:b.rev-a.rev),top=L.slice(0,10),max=Math.max(1,...top.map(x=>TOPD.sort==='n'?x.n:x.rev)),tot=L.reduce((s,x)=>s+x.rev,0),m0=dataMulai();
 return `<div class="card"><h2><span>Pelatihan terlaris <select aria-label="Tahun" onchange="TOPD.y=this.value;render()" style="font-size:12.5px">${ys.map(x=>opt(x,x,y)).join('')}</select></span>
  <span class="row"><select aria-label="Urutkan" onchange="TOPD.sort=this.value;render()" style="font-size:12.5px">${opt('rev','Urut pendapatan',TOPD.sort)+opt('n','Urut jumlah terjual',TOPD.sort)}</select></span></h2>
  ${top.length?`<div class="sp top-sp">${top.map((x,i)=>{const val=TOPD.sort==='n'?x.n:x.rev;return `<div class="sp-row"><div class="sp-n"><b>${i+1}. ${esc(x.nama)}</b><small>${x.n} terjual · ${pct(x.rev,tot)} dari pendapatan</small></div><div class="sp-trk"><div class="sp-fill ${i===0?'top':''}" style="width:${(val/max*100).toFixed(1)}%"></div></div><div class="sp-v"><b>${jt(x.rev)}</b><small>${rp(x.rev)}</small></div></div>`}).join('')}</div>`:'<div class="empty">Belum ada penjualan di tahun ini.</div>'}
  <p class="note" style="margin:12px 0 0">${y<m0.slice(0,4)?'Data dari arsip Kledo.':y===m0.slice(0,4)?'Sebelum '+tgF(m0)+' dari arsip Kledo, sesudahnya dari batch di sistem baru (pendapatan diakui per hari pelatihan).':'Dari batch di sistem baru.'} "Terjual" = jumlah peserta/tagihan. Jenis pelatihan dikenali dari nama produk/batch; yang tidak dikenali masuk "Lainnya". Penginapan dan ongkir tidak dihitung.</p></div>`}
const _dashTop=VIEWS.dashboard;
VIEWS.dashboard=()=>{const h=_dashTop();return h+topCard()};

/* ---------- fee rekom (alumni / marketing freelance) dipotong langsung di invoice ---------- */
const potOk=src=>!!src&&['Alumni','Marketing freelance'].includes(srcJ(src));
function komPot(ref,src,plt,n,label){const k=KOM.find(q=>q.ref===ref);
 if(k&&(k.status==='Diajukan'||k.status==='Dibayar')){toast('Komisi untuk '+label+' sudah '+k.status.toLowerCase()+' lewat pengajuan, jadi tidak bisa dipotong di invoice.');return false}
 if(n>0){if(k)Object.assign(k,{n,src,plt,status:'Dipotong',label});else KOM.push({id:'K'+uid(),ref,src,plt,n,tgl:today,status:'Dipotong',label});}
 else if(k&&k.status==='Dipotong')KOM.splice(KOM.indexOf(k),1);return true}
const _saveSet0=saveSet;
saveSet=function(id){const x=PES.find(q=>q.id===id),e=$('s-err'),pot=$('s-pot')?readFileNum('s-pot'):(+x.pot||0),src=$('s-src').value;
 if(pot&&!potOk(src)){e.textContent='Potongan fee hanya untuk peserta dari alumni atau marketing freelance.';return}
 const h=readFileNum('s-harga'),dp=$('s-mode').value==='dp'?readFileNum('s-dp'):0,f=$('s-pph').value==='1'?.98:1,net=Math.round(dp*f)+Math.round((h-dp)*f)-pot;
 if(pot&&pot>=Math.round((h-dp)*f)){e.textContent='Potongan fee terlalu besar dibanding '+(dp?'invoice pelunasan':'tagihan')+'.';return}
 if(paid(x)>net){e.textContent='Pembayaran yang sudah masuk ('+rp(paid(x))+') melebihi tagihan setelah potongan fee.';return}
 const k=KOM.find(q=>q.ref===x.id);if(pot&&k&&(k.status==='Diajukan'||k.status==='Dibayar')){e.textContent='Komisi peserta ini sudah '+k.status.toLowerCase()+' lewat pengajuan dana.';return}
 const old=+x.pot||0;x.pot=0;_saveSet0(id);if(setOpen){x.pot=old;return}
 x.pot=pot;komPot(x.id,x.src,x.plt,pot,x.nama+(x.inst&&x.inst!=='Perorangan'?' · '+x.inst:''));if(pot!==old)audit((pot?'Memotong fee rekom '+rp(pot)+' di invoice ':'Menghapus potongan fee rekom di invoice ')+x.nama);if(pot)toast('Invoice '+x.nama+' dipotong fee '+srcN(x.src)+' '+rp(pot)+'. Komisinya tercatat lunas lewat potongan.');render()};
const _saveInv0=saveInv;
saveInv=function(){const pot=potOk(ID.src)?(+ID.pot||0):0;if(pot&&pot>=ID.qty*ID.harga*(ID.pph23?.98:1)){toast('Potongan fee lebih besar dari tagihan.');return}
 ID.pot=pot;ID.potNm=pot?srcN(ID.src):'';const n0=INV.length,snap={src:ID.src,plt:ID.plt,klien:ID.klien};_saveInv0();
 if(INV.length>n0&&pot){const i=INV[0];komPot('INV:'+i.no,snap.src,snap.plt,pot,snap.klien);audit('Memotong fee rekom '+rp(pot)+' di invoice '+i.no);render()}};
const _journalPot=journal;
journal=function(){const fresh=!(_JC&&_JC.rc===RC),J=_journalPot();if(!fresh||J._pot)return J;J._pot=1;
 PES.forEach(x=>{const n=Math.round(+x.pot||0);if(!n||(!x.batal&&!paid(x)))return;J.push({t:x.daftar,a:'2-1103',v:n,r:'Fee rekom dipotong di invoice '+x.nama},{t:x.daftar,a:'1-1301',v:-n,r:'Fee rekom dipotong di invoice '+x.nama})});
 INV.forEach(i=>{const n=Math.round(+i.pot||0);if(!n||i.awal)return;J.push({t:i.tgl,a:'2-1103',v:n,r:'Fee rekom dipotong di '+i.no},{t:i.tgl,a:'1-1301',v:-n,r:'Fee rekom dipotong di '+i.no})});return J};
const _komCell0=komCell;
komCell=function(x,src){const k=KOM.find(q=>q.ref===x.ref);if(k&&k.status==='Dipotong')return nn(k.n)+'<div><span class="pill p-in">Dipotong di invoice</span></div>';return _komCell0(x,src)};

/* ---------- cetak / simpan PDF: hanya dokumen yang dicetak (tanpa halaman kosong) ---------- */
function printTitle(el){const no=(el.querySelector('.hd .mono')||{}).textContent||'',j=(el.querySelector('.hd h3')||{}).textContent||'',who=(el.querySelector('b')||{}).textContent||'';
 const h=(el.querySelector('h2')||{}).textContent||'';const t=no?[j.trim(),no.trim(),who.trim()].filter(Boolean).join(' '):h.trim().split('\n')[0];
 return t.replace(/[\\/:*?"<>|]+/g,'-').replace(/\s+/g,' ').slice(0,120)}
printEl=function(el){if(!el)return;let pa=document.getElementById('print-area');if(!pa){pa=document.createElement('div');pa.id='print-area';document.body.appendChild(pa)}
 const c=el.cloneNode(true);c.classList.remove('print-target');
 el.querySelectorAll('select').forEach((s,i)=>{const t=c.querySelectorAll('select')[i];if(t){const sp=document.createElement('span');sp.textContent=s.options[s.selectedIndex]?s.options[s.selectedIndex].text:'';t.replaceWith(sp)}});
 c.querySelectorAll('button,.btn,.doc-print,input[type=file]').forEach(b=>b.remove());
 pa.className=el.classList.contains('doc')?'pa-doc':'pa-rep';pa.innerHTML='';pa.appendChild(c);document.body.classList.add('printing');
 const t0=document.title;document.title=printTitle(el)||t0;let fin=false;
 const done=()=>{if(fin)return;fin=true;document.body.classList.remove('printing');pa.innerHTML='';document.title=t0;window.removeEventListener('afterprint',done)};
 window.addEventListener('afterprint',done);setTimeout(()=>{window.print();setTimeout(()=>{if(!('onafterprint' in window))done()},500)},60);setTimeout(done,120000)};

/* ---------- pilih akun: bisa diketik (cari) atau di-scroll ---------- */
const CP_IDS=['n-coa','e-coa','d-coa','k-coa','rt-coa'];
function coaPick(sel){if(!sel||sel.dataset.cp)return;sel.dataset.cp='1';
 const w=document.createElement('div');w.className='cp';const inp=document.createElement('input');inp.type='text';inp.className='cp-in';inp.autocomplete='off';inp.id=sel.id+'-cari';inp.placeholder='Ketik kode atau nama akun…';inp.setAttribute('role','combobox');inp.setAttribute('aria-expanded','false');
 const lst=document.createElement('div');lst.className='cp-list';lst.hidden=true;lst.setAttribute('role','listbox');
 const lb=document.querySelector('label[for="'+sel.id+'"]');if(lb)lb.htmlFor=inp.id;
 sel.parentNode.insertBefore(w,sel);w.append(inp,lst,sel);sel.style.display='none';
 const cur=()=>{const o=sel.options[sel.selectedIndex];return o?o.text:''};inp.value=cur();
 let hi=0,items=[];
 const mark=()=>{lst.querySelectorAll('.cp-o').forEach((d,i)=>d.classList.toggle('hi',i===hi));const h=lst.querySelector('.cp-o.hi');if(h)h.scrollIntoView({block:'nearest'})};
 const draw=q=>{const ws=String(q||'').toLowerCase().split(/\s+/).filter(Boolean);items=[...sel.options].filter(o=>{const t=o.text.toLowerCase();return ws.every(x=>t.includes(x))});
  hi=ws.length?0:Math.max(0,items.findIndex(o=>o.value===sel.value));
  lst.innerHTML=items.map((o,i)=>`<div class="cp-o${o.value===sel.value?' on':''}" data-i="${i}" role="option">${esc(o.text)}</div>`).join('')||'<div class="cp-none">Akun tidak ditemukan</div>';
  lst.hidden=false;inp.setAttribute('aria-expanded','true');mark()};
 const close=()=>{lst.hidden=true;inp.setAttribute('aria-expanded','false');inp.value=cur()};
 const pick=i=>{const o=items[i];if(!o)return;sel.value=o.value;sel.dispatchEvent(new Event('change',{bubbles:true}));close()};
 inp.addEventListener('focus',()=>{inp.select();draw('')});
 inp.addEventListener('click',()=>{if(lst.hidden){inp.select();draw('')}});
 inp.addEventListener('input',()=>draw(inp.value));
 inp.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(lst.hidden){draw('');return}hi=Math.max(0,Math.min(items.length-1,hi+(e.key==='ArrowDown'?1:-1)));mark()}
  else if(e.key==='Enter'){if(!lst.hidden){e.preventDefault();pick(hi)}}
  else if(e.key==='Escape'){if(!lst.hidden){e.stopPropagation();close()}}
  else if(e.key==='Tab'){if(!lst.hidden&&inp.value!==cur()&&items.length)pick(hi);else close()}});
 inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)close()},150));
 lst.addEventListener('mousedown',e=>{e.preventDefault();const d=e.target.closest('.cp-o');if(d)pick(+d.dataset.i)});
 sel.addEventListener('change',()=>{if(document.activeElement!==inp)inp.value=cur()})}
function coaPickAll(){CP_IDS.forEach(id=>coaPick($(id)));document.querySelectorAll('select.cp-sel').forEach(coaPick)}
{const _renderCP=render;render=function(...a){const r=_renderCP.apply(this,a);try{coaPickAll()}catch(e){console.error(e)}return r}}

/* ---------- catat transaksi: beberapa baris akun sekaligus + lampiran bukti ---------- */
let NT=null;
function ntInit(){NT={tgl:today,kas:F.kas&&KAS.some(k=>k.id===F.kas&&!k.arsip)?F.kas:(KAS.find(k=>!k.arsip)||{}).id,jenis:'keluar',ket:'',rows:[{coa:'',ket:'',plt:'',n:''}],files:[],up:0,err:''}}
const ntCoas=()=>COA.filter(c=>!c[0].startsWith('1-1')&&coaActive(c));
const ntTot=()=>NT.rows.reduce((s,r)=>s+(parseInt(String(r.n).replace(/\D/g,''))||0),0);
function ntSum(){const el=$('nt-tot');if(el)el.textContent=rp(ntTot())}
function trxNewForm(){if(!NT)ntInit();const cs=ntCoas();
 const row=(r,i)=>`<div class="nt-row">
  <div class="nt-c"><span class="nt-l">Akun</span><select id="nr-coa-${i}" class="cp-sel" aria-label="Akun baris ${i+1}" onchange="NT.rows[${i}].coa=this.value">${opt('','Pilih akun…',r.coa)+cs.map(c=>opt(c[0],c[0]+' '+c[1],r.coa)).join('')}</select></div>
  <div class="nt-c"><span class="nt-l">Deskripsi</span><input aria-label="Deskripsi baris ${i+1}" value="${esc(r.ket)}" placeholder="${i?'mis. Biaya admin transfer':'kosongkan = pakai keterangan'}" oninput="NT.rows[${i}].ket=this.value"></div>
  <div class="nt-c"><span class="nt-l">Pelatihan</span><select aria-label="Pelatihan baris ${i+1}" onchange="NT.rows[${i}].plt=this.value">${pltOpts(r.plt,'Bukan biaya pelatihan')}</select></div>
  <div class="nt-c"><span class="nt-l">Nominal (Rp)</span><input class="num" inputmode="numeric" aria-label="Nominal baris ${i+1}" value="${esc(r.n)}" placeholder="0" oninput="NT.rows[${i}].n=this.value;ntSum()"></div>
  <button class="btn sm danger nt-x" type="button" title="Hapus baris" aria-label="Hapus baris ${i+1}" ${NT.rows.length>1?'':'disabled'} onclick="NT.rows.splice(${i},1);render()">✕</button></div>`;
 return `<div class="card"><h2>Catat transaksi baru <small>otomatis jadi jurnal: kas ↔ akun lawan</small></h2><div class="form">
  <div class="field"><label for="n-tgl">Tanggal</label><input type="date" id="n-tgl" value="${NT.tgl}" onchange="NT.tgl=this.value"></div>
  <div class="field"><label for="n-kas">Kas</label><select id="n-kas" onchange="NT.kas=this.value">${kasOpts(NT.kas)}</select></div>
  <div class="field"><label for="n-jenis">Jenis</label><select id="n-jenis" onchange="NT.jenis=this.value">${opt('keluar','Uang keluar',NT.jenis)+opt('masuk','Uang masuk',NT.jenis)}</select></div>
  <div class="field"><label for="n-ket">Keterangan</label><input id="n-ket" value="${esc(NT.ket)}" placeholder="mis. Pembelian snack peserta" oninput="NT.ket=this.value"></div>
  <div class="field full"><div class="nt-head"><span>Akun</span><span>Deskripsi</span><span>Pelatihan (opsional)</span><span class="num">Nominal (Rp)</span><span></span></div>
   ${NT.rows.map(row).join('')}
   <div class="row" style="justify-content:space-between;margin-top:8px"><button class="btn sm" type="button" onclick="NT.rows.push({coa:'',ket:'',plt:'',n:''});render()">+ Tambah baris</button><span>Total <b class="num" id="nt-tot">${rp(ntTot())}</b></span></div></div>
  <div class="field full dropz" data-drop="nt-file"><label for="nt-file">Lampiran bukti bayar <span class="mut" style="font-weight:400">(opsional · PDF/JPG/PNG · bisa beberapa file · tarik & lepas ke sini)</span></label>
   <input type="file" id="nt-file" multiple accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,.heic" onchange="ntUpload([...this.files]);this.value=''">
   <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${NT.files.map((f,i)=>`<span class="row" style="gap:2px">${chip({bukti:f})}<button class="btn sm" type="button" title="Lepas lampiran" aria-label="Lepas lampiran ${esc(f.nama)}" onclick="NT.files.splice(${i},1);render()">✕</button></span>`).join('')}${NT.up?`<span class="mut">Mengunggah ${NT.up} file…</span>`:''}</div></div>
  <div class="full row"><button class="btn pri" onclick="addTrxM()" ${NT.up?'disabled':''}>Simpan transaksi</button><button class="btn" type="button" onclick="ntInit();render()">Kosongkan</button><span class="err" id="n-err">${esc(NT.err||'')}</span></div>
 </div></div>`}
async function ntUpload(fs){if(!fs.length)return;const st=NT;for(const f of fs){const pe=pdfErr(f);if(pe){toast(f.name+': '+pe);continue}st.up++;render();
 try{const up=await uploadPdf(f);st.files.push({id:up.id,nama:up.nama,size:up.size})}catch(e){toast(f.name+': '+e.message)}st.up--;render()}}
function addTrxM(){const e=m=>{NT.err=m;const el=$('n-err');if(el)el.textContent=m};
 const rows=NT.rows.map(r=>({...r,n:parseInt(String(r.n).replace(/\D/g,''))||0})).filter(r=>r.n||r.coa||r.ket.trim());
 if(!rows.length)return e('Isi minimal satu baris (akun dan nominal).');
 for(let i=0;i<rows.length;i++){const r=rows[i];if(!r.coa)return e('Baris '+(i+1)+': pilih akunnya.');if(!r.n)return e('Baris '+(i+1)+': isi nominal.');if(!(r.ket.trim()||NT.ket.trim()))return e('Baris '+(i+1)+': isi deskripsi, atau isi Keterangan di atas.')}
 if(!NT.tgl)return e('Isi tanggal.');{const le=lockErr(NT.tgl);if(le)return e(le)}
 const tot=rows.reduce((s,r)=>s+r.n,0),kas=NT.kas,j=NT.jenis;
 if(j==='keluar'&&saldo(kas)<tot)return e('Saldo '+kasN(kas)+' tidak cukup ('+rp(saldo(kas))+').');
 const grp=rows.length>1?'G'+Date.now().toString(36):'',files=NT.files.map(f=>({...f}));
 rows.forEach(r=>{const ket=r.ket.trim()?(NT.ket.trim()&&rows.length>1?NT.ket.trim()+' · '+r.ket.trim():r.ket.trim()):NT.ket.trim();
  const d={id:uid(),tgl:NT.tgl,kas,coa:r.coa,ket,plt:r.plt,masuk:j==='masuk'?r.n:0,keluar:j==='keluar'?r.n:0};if(grp)d.grp=grp;if(files.length)d.bukti=files;TRX.push(d)});
 audit('Mencatat transaksi kas '+tg(NT.tgl)+' '+kasN(kas)+' '+rp(tot)+' ('+rows.length+' baris'+(files.length?', '+files.length+' lampiran':'')+')');
 addOpen=false;NT=null;toast('Transaksi tersimpan'+(rows.length>1?' ('+rows.length+' baris)':'')+'. Saldo '+kasN(kas)+' sekarang '+rp(saldo(kas))+'.');render()}
function trxFiles(t){const b=t._t&&t._t.bukti;if(!b||!b.length)return'';return `<div class="row" style="flex-wrap:wrap;gap:4px;margin-top:4px">${b.map(f=>chip({bukti:f})).join('')}</div>`}
/* lampiran di form Ubah transaksi */
const _trxEdPanelF=trxEdPanel;
trxEdPanel=function(){let h=_trxEdPanelF();const t=TRX.find(x=>x.id===trxEd);if(!h||!t)return h;const b=t.bukti||[],lk=!!lockErr(t.tgl);
 const box=`<div class="field full dropz" ${lk?'':'data-drop="e-file"'}><label for="e-file">Lampiran bukti bayar <span class="mut" style="font-weight:400">${lk?'':'(bisa beberapa file · tarik & lepas ke sini)'}</span></label>
  ${lk?'':`<input type="file" id="e-file" multiple accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,.heic" onchange="trxAttach([...this.files]);this.value=''">`}
  <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${b.map((f,i)=>`<span class="row" style="gap:2px">${chip({bukti:f})}${lk?'':`<button class="btn sm" type="button" title="Lepas lampiran" aria-label="Lepas lampiran ${esc(f.nama)}" onclick="trxUnattach(${i})">✕</button>`}</span>`).join('')||'<span class="mut">Belum ada lampiran.</span>'}</div></div>`;
 const k='<div class="full row"><button class="btn pri" onclick="trxSave()">';return h.includes(k)?h.replace(k,box+k):h};
async function trxAttach(fs){const t=TRX.find(x=>x.id===trxEd);if(!t)return;let n=0;for(const f of fs){const pe=pdfErr(f);if(pe){toast(f.name+': '+pe);continue}
 try{const up=await uploadPdf(f);t.bukti=(t.bukti||[]).concat([{id:up.id,nama:up.nama,size:up.size}]);n++}catch(e){toast(f.name+': '+e.message)}}
 if(n){audit('Melampirkan '+n+' bukti ke transaksi kas '+tg(t.tgl)+': '+t.ket);toast(n+' lampiran ditambahkan.');render()}}
function trxUnattach(i){const t=TRX.find(x=>x.id===trxEd);if(!t||!t.bukti)return;const f=t.bukti[i];if(!f||!confirm('Lepas lampiran '+f.nama+' dari transaksi ini?'))return;
 t.bukti=t.bukti.filter((_,j)=>j!==i);if(!t.bukti.length)delete t.bukti;audit('Melepas lampiran '+f.nama+' dari transaksi kas '+tg(t.tgl));render()}

/* ---------- peserta: pilih banyak (centang) + hapus massal ---------- */
const pesChk=new Set();
function pesChkTog(id,on){on?pesChk.add(id):pesChk.delete(id);render()}
function pesChkAll(on){PES.filter(x=>x.plt===selBatch&&!x.batal).forEach(x=>on?pesChk.add(x.id):pesChk.delete(x.id));render()}
function pesBulkBar(L){const sel=L.filter(q=>pesChk.has(q.id));if(!sel.length)return'';const ok=sel.filter(pesDelOk);
 return `<div class="note row" style="justify-content:space-between;margin-bottom:10px;flex-wrap:wrap"><span><b>${sel.length} peserta dipilih</b>${ok.length<sel.length?` · <span class="mut">${sel.length-ok.length} tidak bisa dihapus (sudah batal/refund, punya komisi, atau pembayarannya di periode yang ditutup)</span>`:''}</span>
  <span class="row"><button class="btn sm danger" ${ok.length?'':'disabled'} onclick="pesBulkDel()">Hapus ${ok.length} peserta</button><button class="btn sm" onclick="pesChk.clear();render()">Batal pilih</button></span></div>`}
function pesBulkDel(){const L=PES.filter(x=>x.plt===selBatch&&!x.batal&&pesChk.has(x.id)),ok=L.filter(pesDelOk);if(!ok.length)return;
 const byKas={};ok.forEach(x=>x.bayar.forEach(b=>{byKas[b.kas]=(byKas[b.kas]||0)+b.n}));const ks=Object.entries(byKas).map(([k,n])=>rp(n)+' dari '+kasN(k).replace(/&amp;/g,'&')).join(', ');
 if(!confirm('Hapus '+ok.length+' peserta dari '+selBatch+'?\n\n'+ok.map(x=>'• '+x.nama).join('\n')+'\n\nPakai ini hanya untuk salah input. Untuk pembatalan peserta, pakai "Batalkan / refund" di masing-masing peserta.'+(ks?'\n\nPembayaran yang tercatat ikut terhapus, jadi saldo kas berkurang: '+ks+'.':'')))return;
 ok.forEach(x=>{PES.splice(PES.indexOf(x),1);pesChk.delete(x.id);audit('Menghapus peserta '+x.nama+' ('+x.plt+') lewat hapus massal')});
 if(ok.some(x=>x.id===selPes))selPes=null;toast(ok.length+' peserta dihapus.'+(ks?' Saldo kas berkurang '+ks+'.':''));render()}

/* ---------- invoice: lihat & cetak invoice yang sudah ada, batalkan pelunasan ---------- */
let invSel='';
const _invPreviewS=invPreview;
invPreview=function(){const e=$('i-prev');if(!e)return;if(!invSel)return _invPreviewS();const i=allInv().find(v=>v.no===invSel);if(!i){invSel='';return _invPreviewS()}
 const d={...i};if(i.src==='Korporat'&&i.status==='Lunas')d.paid=invTotal(i);e.innerHTML=invDoc(d,i.no);if(typeof addPrintButtons==='function')addPrintButtons()};
function invShow(no){invSel=no;render();const el=$('i-prev');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
const _invView=VIEWS.invoice;
VIEWS.invoice=()=>{let h=_invView();
 const bar=invSel?`<div class="note row" style="justify-content:space-between;margin-bottom:10px"><span>Menampilkan invoice <b class="mono">${esc(invSel)}</b>. Klik <b>Cetak / PDF</b> di atas dokumen untuk mencetak.</span><button class="btn sm" onclick="invSel='';render()">Kembali ke invoice baru</button></div>`:'';
 h=h.replace('<div class="doc" id="i-prev"></div>',`<div>${bar}<div class="doc" id="i-prev"></div></div>`);
 h=h.replace(/<tr><td class="mono">(INV[^<]*)<\/td>/g,(m,no)=>`<tr${no===invSel?' class="sel"':''}><td class="mono">${no}<div><button class="btn sm" style="margin-top:4px;font-family:var(--f-ui)" onclick="invShow('${no.replace(/'/g,"\\'")}')">Lihat / cetak</button></div></td>`);
 return h};
function invUnpaidOk(i){return ROLES[ROLE].cair&&i&&i.status==='Lunas'&&!lockErr(i.tglLunas||today)}
function invUnpay(ix){const i=INV[ix];if(!invUnpaidOk(i))return;const n=invTotal(i);
 if(!confirm('Batalkan pelunasan '+i.no+' ('+i.klien+')?\n\nUang masuk '+rp(n)+(i.kasLunas?' di '+kasN(i.kasLunas).replace(/&amp;/g,'&'):'')+' dan kuitansinya dihapus, invoice kembali Belum Lunas.'))return;
 const tj=TRX.findIndex(t=>(t.ket||'').startsWith('Pelunasan '+i.no+',')&&+t.masuk===n&&(!i.kasLunas||t.kas===i.kasLunas)&&(!i.tglLunas||t.tgl===i.tglLunas));
 if(tj>=0)TRX.splice(tj,1);const kj=KW.findIndex(k=>k.inv===i.no||(k.untuk||'').includes('('+i.no+')'));let kw='';if(kj>=0){kw=KW[kj].no;KW.splice(kj,1)}
 i.status='Belum Lunas';delete i.tglLunas;delete i.kasLunas;
 audit('Membatalkan pelunasan '+i.no+' '+rp(n)+(kw?' (kuitansi '+kw+' dihapus)':'')+(tj<0?' — transaksi kas tidak ditemukan, cek Arus Kas':''));
 toast('Pelunasan '+i.no+' dibatalkan.'+(tj<0?' Transaksi kasnya tidak ditemukan, cek Arus Kas.':''));render()}

/* ---------- pelunasan invoice yang invoicenya sudah tidak lunas: boleh diubah/dihapus di Arus Kas ---------- */
const invOfTrx=t=>{const m=/^Pelunasan (\S+),/.exec((t&&t.ket)||'');return m?m[1]:''};
function trxOrphan(t){const no=invOfTrx(t);if(!no||+t.keluar)return false;const i=INV.find(x=>x.no===no);return !i||i.status!=='Lunas'}
const _trxAutoO=trxAuto;
trxAuto=function(t){const a=_trxAutoO(t);return a&&trxOrphan(t)?'':a};
const _trxDelO=trxDel;
trxDel=function(){const t=TRX.find(x=>x.id===trxEd),no=t&&trxOrphan(t)?invOfTrx(t):'';const n0=TRX.length;_trxDelO();
 if(no&&TRX.length<n0){const kj=KW.findIndex(k=>k.inv===no||(k.untuk||'').includes('('+no+')'));if(kj>=0){const kw=KW[kj].no;KW.splice(kj,1);audit('Menghapus kuitansi '+kw+' karena pelunasan '+no+' dihapus');render()}}};
const _trxEdPanelO=trxEdPanel;
trxEdPanel=function(){const h=_trxEdPanelO(),t=TRX.find(x=>x.id===trxEd);if(!h||!t||!trxOrphan(t))return h;const no=invOfTrx(t);
 return h.replace('<div class="form">',`<div class="note" style="margin-bottom:10px">Ini uang masuk pelunasan <b class="mono">${esc(no)}</b>, tetapi invoicenya sekarang <b>belum lunas</b>. Kalau pelunasan ini salah pencet, klik <b>Hapus transaksi</b>; kuitansinya ikut terhapus.</div><div class="form">`)};
/* batalkan pelunasan: pencarian transaksi kas lebih longgar */
invUnpay=function(ix){const i=INV[ix];if(!invUnpaidOk(i))return;const n=invTotal(i);
 if(!confirm('Batalkan pelunasan '+i.no+' ('+i.klien+')?\n\nUang masuk pelunasan dan kuitansinya dihapus, invoice kembali Belum Lunas.'))return;
 const c=TRX.filter(t=>invOfTrx(t)===i.no&&+t.masuk>0),t=c.find(t=>+t.masuk===n&&(!i.kasLunas||t.kas===i.kasLunas)&&(!i.tglLunas||t.tgl===i.tglLunas))||c.find(t=>+t.masuk===n)||c[0];
 let tn=0;if(t){tn=+t.masuk;TRX.splice(TRX.indexOf(t),1)}
 const kj=KW.findIndex(k=>k.inv===i.no||(k.untuk||'').includes('('+i.no+')'));let kw='';if(kj>=0){kw=KW[kj].no;KW.splice(kj,1)}
 i.status='Belum Lunas';delete i.tglLunas;delete i.kasLunas;
 audit('Membatalkan pelunasan '+i.no+(t?' '+rp(tn)+' dihapus dari '+kasN(t.kas):' (transaksi kas tidak ditemukan)')+(kw?', kuitansi '+kw+' dihapus':''));
 toast('Pelunasan '+i.no+' dibatalkan.'+(t?' '+rp(tn)+' dihapus dari arus kas.':' Transaksi kasnya tidak ditemukan, cek Arus Kas.'));render()};

/* ---------- perpindahan dana: ubah/hapus langsung dari riwayat ---------- */
{const _trV=VIEWS.transfer;VIEWS.transfer=()=>{const h=_trV();return ROLES[ROLE].cair&&trfEd&&TRF.some(x=>x.id===trfEd)?trfEdPanel()+h:h}}

/* ---------- piutang: hapus tagihan (klien/peserta tidak jadi ikut) ---------- */
function ptgDelBtn(r){if(!ROLES[ROLE].cair)return'';
 if(r.src==='Peserta'){const x=PES.find(q=>q.id===r.pes);if(!x)return'';return `<button class="btn sm danger" onclick="ptgDel('P','${x.id}')" title="${pesDelOk(x)?'Hapus peserta beserta tagihannya':'Sudah ada pembayaran: batalkan / refund di halaman peserta'}">Hapus</button>`}
 const i=INV[r._ix];if(!i||i.status==='Lunas')return'';const why=lockErr(i.tgl||today)?'Periode invoice ini sudah ditutup buku':KOM.some(q=>(q.ref===i.no||q.ref==='INV:'+i.no)&&q.status!=='Dipotong')?'Invoice ini punya komisi tercatat':'';return why?`<button class="btn sm" disabled title="${why}">Hapus</button>`:`<button class="btn sm danger" onclick="ptgDel('I',${r._ix})">Hapus</button>`}
function ptgDel(k,id){
 if(k==='P'){const x=PES.find(q=>q.id===id);if(!x)return;
  if(!pesDelOk(x)){if(paid(x)>0||x.bayar.length){if(confirm(x.nama+' sudah membayar '+rp(paid(x))+'.\n\nKarena ada uang yang sudah masuk, peserta ini tidak dihapus tetapi dibatalkan (refund atau hangus) supaya kas tetap cocok.\n\nBuka halaman peserta sekarang?')){selBatch=x.plt;selPes=x.id;lcOpen='batal';setOpen=false;location.hash='peserta'}}else toast('Peserta ini tidak bisa dihapus (punya komisi, sudah dibatalkan, atau periodenya sudah ditutup).');return}
  pesDel(x.id);return}
 const i=INV[id];if(!i||i.status==='Lunas')return;const n=invTotal(i);
 if(!confirm('Hapus invoice '+i.no+' ('+i.klien+') senilai '+rp(n)+'?\n\n'+(i.awal?'Ini tagihan dari sistem lama (saldo awal). Menghapusnya berarti piutang ini dianggap tidak ada / tidak ditagih lagi, dan saldo awal piutang berkurang.':'Tagihan ini hilang dari daftar piutang dan tidak dihitung sebagai pendapatan.')+'\n\nPakai hanya kalau klien tidak jadi ikut atau invoice salah dibuat.'))return;
 KOM.filter(q=>q.ref==='INV:'+i.no&&q.status==='Dipotong').forEach(q=>KOM.splice(KOM.indexOf(q),1));if(invEdNo===i.no)invEdCancel(1);
 INV.splice(id,1);audit('Menghapus invoice '+i.no+' '+i.klien+' '+rp(n)+(i.awal?' (piutang saldo awal)':''));toast('Invoice '+i.no+' dihapus.');render()}

/* ---------- pengajuan dana: ubah (selama belum dicairkan) ---------- */
let pdEd='';
function pdEdOk(p){const r=ROLES[ROLE],me=meUser();if(!p||!['Diajukan','Disetujui'].includes(p.status)||p.komisi||p.refund||p.fm)return false;
 if(p.status==='Disetujui')return !!(r.cair||r.approve);return !!(r.cair||r.approve||(me&&String(p.oleh||'').startsWith(me.nama+' (')))}
function pdEdForm(p){const cs=COA.filter(c=>(/^[568]/.test(c[0])&&coaActive(c))||c[0]===p.coa);
 return `<div class="pd" style="border:1px solid var(--accent);border-radius:8px;padding:12px"><div class="t"><span><span class="mono mut">${p.no}</span> <b>Ubah pengajuan</b></span>${p.status==='Disetujui'?'<span class="pill p-warn">Sudah disetujui: setelah diubah perlu disetujui ulang</span>':''}</div>
  <div class="form" style="margin-top:8px">
  <div class="field full"><label for="pe-judul">Keperluan</label><input id="pe-judul" value="${esc(p.judul)}"></div>
  <div class="field full"><label for="pe-plt">Untuk pelatihan</label><select id="pe-plt">${pltOpts(p.plt||'','Operasional kantor (bukan pelatihan)')}</select></div>
  <div class="field"><label for="pe-coa">Pos biaya</label><select id="pe-coa" class="cp-sel">${cs.map(c=>opt(c[0],c[0]+' '+c[1],p.coa)).join('')}</select></div>
  <div class="field"><label for="pe-kas">Dicairkan dari kas</label><select id="pe-kas">${kasOpts(p.kas)}</select></div>
  <div class="field"><label for="pe-n">Nominal (Rp)</label><input id="pe-n" inputmode="numeric" value="${+p.n||''}"></div>
  <div class="field"><label for="pe-butuh">Dibutuhkan tanggal</label><input id="pe-butuh" type="date" value="${p.butuh||''}"></div>
  <div class="field full"><label for="pe-rinci">Rincian</label><textarea id="pe-rinci" rows="3">${esc(p.rinci==='–'?'':p.rinci||'')}</textarea></div>
  <div class="full row"><button class="btn pri" onclick="pdEdSave('${p.no}')">Simpan perubahan</button><button class="btn" onclick="pdEd='';render()">Batal</button><span class="err" id="pe-err"></span></div></div></div>`}
function pdEdSave(no){const p=PD.find(x=>x.no===no),e=$('pe-err');if(!pdEdOk(p))return;const n=readFileNum('pe-n'),j=$('pe-judul').value.trim();
 if(!n||!j){e.textContent='Isi keperluan dan nominal.';return}
 const old=rp(p.n),re=p.status==='Disetujui';
 Object.assign(p,{judul:j,plt:$('pe-plt').value,coa:$('pe-coa').value,kas:$('pe-kas').value,n,butuh:$('pe-butuh').value,rinci:$('pe-rinci').value.trim()||'–'});
 if(re){p.status='Diajukan';delete p.setujuBy;delete p.setujuTgl}
 audit('Mengubah pengajuan '+p.no+(old!==rp(n)?' ('+old+' → '+rp(n)+')':'')+(re?', kembali menunggu persetujuan Direktur':''));
 pdEd='';toast('Pengajuan '+p.no+' diperbarui.'+(re?' Perlu disetujui ulang oleh Direktur.':''));render()}

/* ---------- pengajuan dana: batalkan pencairan yang salah (opsional jadikan perpindahan dana) ---------- */
let pdUn='';
const pdTrx=p=>TRX.find(t=>(t.ket||'').startsWith('Pencairan '+p.no+':')&&+t.keluar===+p.n&&t.kas===p.kas)||TRX.find(t=>(t.ket||'').startsWith('Pencairan '+p.no+':'));
function pdUnOk(p){const r=ROLES[ROLE];if(!p||p.status!=='Dicairkan'||p.komisi||p.refund||p.fm||!(r.cair||r.approve))return false;const t=pdTrx(p);return !!t&&!lockErr(t.tgl)}
function pdUnPanel(p){const t=pdTrx(p);return `<div class="upbox" style="margin-top:10px"><b>Batalkan pencairan ${p.no}</b>
 <p class="mut" style="font-size:12.5px;margin:4px 0 10px">Uang keluar ${rp(p.n)} dari ${kasN(p.kas)} tanggal ${tg(t.tgl)} dihapus dari arus kas, dan pengajuan ini dihapus. Kalau uangnya memang sudah ditransfer ke rekening lain milik kantor, pilih <b>jadikan perpindahan dana</b> supaya saldo kedua kas tetap sesuai bank.</p>
 <div class="form"><div class="field"><label for="pu-mode">Setelah dibatalkan</label><select id="pu-mode" onchange="$('pu-kew').hidden=this.value!=='trf'">${opt('trf','Jadikan perpindahan dana')+opt('hapus','Hapus saja (uang tidak jadi keluar)')}</select></div>
 <div class="field" id="pu-kew"><label for="pu-ke">Ke kas</label><select id="pu-ke">${kasOpts((KAS.find(k=>!k.arsip&&k.id!==p.kas)||{}).id)}</select></div>
 <div class="full row"><button class="btn danger" onclick="pdUnDo('${p.no}')">Batalkan pencairan</button><span class="err" id="pu-err"></span></div></div></div>`}
function pdUnDo(no){const p=PD.find(x=>x.no===no);if(!pdUnOk(p))return;const t=pdTrx(p),mode=$('pu-mode').value,ke=$('pu-ke').value,e=$('pu-err');
 if(mode==='trf'&&ke===p.kas){e.textContent='Kas tujuan tidak boleh sama dengan kas asal.';return}
 if(!confirm('Batalkan pencairan '+p.no+' '+rp(p.n)+'?'+(mode==='trf'?'\n\nDicatat ulang sebagai perpindahan dana '+kasN(p.kas).replace(/&amp;/g,'&')+' → '+kasN(ke).replace(/&amp;/g,'&')+' tanggal '+tg(t.tgl)+'.':'\n\nSaldo '+kasN(p.kas).replace(/&amp;/g,'&')+' bertambah kembali '+rp(p.n)+'.')))return;
 TRX.filter(x=>x===t||(x.ket||'').startsWith('Pencairan '+p.no+':')).forEach(x=>TRX.splice(TRX.indexOf(x),1));PD.splice(PD.indexOf(p),1);
 if(mode==='trf')TRF.push({id:uid(),tgl:t.tgl,dari:p.kas,ke,n:+p.n,ket:p.judul+' (dari '+p.no+')'});
 audit('Membatalkan pencairan '+p.no+' '+rp(p.n)+' ('+p.judul+')'+(mode==='trf'?', dicatat ulang sebagai perpindahan dana ke '+kasN(ke):''));
 pdUn='';toast('Pencairan '+p.no+' dibatalkan.'+(mode==='trf'?' Tercatat sebagai perpindahan dana ke '+kasN(ke)+'.':''));render()}

/* ---------- pengajuan dana: rincian beberapa baris (akun · keterangan · nominal) + lampiran ---------- */
let PDN=null,PDE=null;
const pdCoas=cur=>COA.filter(c=>(/^[568]/.test(c[0])&&coaActive(c))||(cur&&c[0]===cur));
const pdNum=v=>parseInt(String(v||'').replace(/\D/g,''))||0;
const pdTot=S=>S.rows.reduce((a,r)=>a+pdNum(r.n),0);
function pdNInit(){PDN={judul:'',plt:'',kas:(KAS.find(k=>!k.arsip)||{}).id,butuh:addDays(today,5),rinci:'',rows:[{coa:'',ket:'',n:''}],files:[],up:0,err:''}}
function pdRows(S,V,pre){const row=(r,i)=>`<div class="nt-row pd-row">
  <div class="nt-c"><span class="nt-l">Pos biaya</span><select id="${pre}-coa-${i}" class="cp-sel" aria-label="Pos biaya baris ${i+1}" onchange="${V}.rows[${i}].coa=this.value">${opt('','Pilih pos biaya…',r.coa)+pdCoas(r.coa).map(c=>opt(c[0],c[0]+' '+c[1],r.coa)).join('')}</select></div>
  <div class="nt-c"><span class="nt-l">Keterangan</span><input aria-label="Keterangan baris ${i+1}" value="${esc(r.ket)}" placeholder="mis. ${['Honor instruktur','Transport','Makan peserta'][i%3]}" oninput="${V}.rows[${i}].ket=this.value"></div>
  <div class="nt-c"><span class="nt-l">Nominal (Rp)</span><input class="num" inputmode="numeric" aria-label="Nominal baris ${i+1}" value="${esc(r.n)}" placeholder="0" oninput="${V}.rows[${i}].n=this.value;const e=$('${pre}-tot');if(e)e.textContent=rp(pdTot(${V}))"></div>
  <button class="btn sm danger nt-x" type="button" title="Hapus baris" aria-label="Hapus baris ${i+1}" ${S.rows.length>1?'':'disabled'} onclick="${V}.rows.splice(${i},1);render()">✕</button></div>`;
 return `<div class="field full"><div class="nt-head pd-row"><span>Pos biaya</span><span>Keterangan</span><span class="num">Nominal (Rp)</span><span></span></div>${S.rows.map(row).join('')}
  <div class="row" style="justify-content:space-between;margin-top:8px"><button class="btn sm" type="button" onclick="${V}.rows.push({coa:'',ket:'',n:''});render()">+ Tambah baris</button><span>Total <b class="num" id="${pre}-tot">${rp(pdTot(S))}</b></span></div></div>`}
function pdFiles(S,V,pre){return `<div class="field full dropz" data-drop="${pre}-file"><label for="${pre}-file">Lampiran (penawaran / nota) <span class="mut" style="font-weight:400">opsional · bisa beberapa file · tarik & lepas ke sini</span></label>
  <input type="file" id="${pre}-file" multiple accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/heic,.heic" onchange="pdUpload(${V},[...this.files]);this.value=''">
  <div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${S.files.map((f,i)=>`<span class="row" style="gap:2px">${chip({bukti:f})}<button class="btn sm" type="button" aria-label="Lepas lampiran ${esc(f.nama)}" onclick="${V}.files.splice(${i},1);render()">✕</button></span>`).join('')}${S.up?`<span class="mut">Mengunggah ${S.up} file…</span>`:''}</div></div>`}
async function pdUpload(S,fs){for(const f of fs){const pe=pdfErr(f);if(pe){toast(f.name+': '+pe);continue}S.up++;render();try{const u=await uploadPdf(f);S.files.push({id:u.id,nama:u.nama,size:u.size})}catch(e){toast(f.name+': '+e.message)}S.up--;render()}}
function pdNewForm(){if(!PDN)pdNInit();const S=PDN;
 return `<div class="field full"><label for="d-judul">Keperluan</label><input id="d-judul" value="${esc(S.judul)}" placeholder="mis. Operasional K3 Umum Batch 12" oninput="PDN.judul=this.value"></div>
  <div class="field full"><label for="d-plt">Untuk pelatihan</label><select id="d-plt" onchange="PDN.plt=this.value">${pltOpts(S.plt,'Operasional kantor (bukan pelatihan)')}</select></div>
  <div class="field"><label for="d-kas">Dicairkan dari kas</label><select id="d-kas" onchange="PDN.kas=this.value">${kasOpts(S.kas)}</select></div>
  <div class="field"><label for="d-butuh">Dibutuhkan tanggal</label><input id="d-butuh" type="date" value="${S.butuh}" onchange="PDN.butuh=this.value"></div>
  ${pdRows(S,'PDN','dn')}
  <div class="field full"><label for="d-rinci">Catatan <span class="mut" style="font-weight:400">(opsional)</span></label><textarea id="d-rinci" rows="2" placeholder="mis. 40 pax × 3 hari × Rp 150.000" oninput="PDN.rinci=this.value">${esc(S.rinci)}</textarea></div>
  ${pdFiles(S,'PDN','dn')}
  <div class="full row"><button class="btn pri" onclick="savePd()" ${S.up?'disabled':''}>Kirim pengajuan</button><button class="btn" type="button" onclick="pdNInit();render()">Kosongkan</button><span class="err" id="d-err">${esc(S.err||'')}</span></div>`}
function pdItemsOf(S,errEl){const rows=S.rows.map(r=>({coa:r.coa,ket:String(r.ket||'').trim(),n:pdNum(r.n)})).filter(r=>r.coa||r.n||r.ket);
 if(!rows.length){errEl('Isi minimal satu baris rincian (pos biaya dan nominal).');return null}
 for(let i=0;i<rows.length;i++){if(!rows[i].coa){errEl('Baris '+(i+1)+': pilih pos biaya.');return null}if(!rows[i].n){errEl('Baris '+(i+1)+': isi nominal.');return null}}return rows}
savePd=function(){const S=PDN,e=m=>{S.err=m;const el=$('d-err');if(el)el.textContent=m};const j=S.judul.trim();if(!j)return e('Isi keperluan.');
 const items=pdItemsOf(S,e);if(!items)return;const n=items.reduce((a,r)=>a+r.n,0),no=pdNo();
 const d={no,tgl:today,judul:j,oleh:meUser().nama+' ('+ROLE+')',plt:S.plt,kas:S.kas,coa:items[0].coa,n,butuh:S.butuh,status:'Diajukan',rinci:S.rinci.trim()||'–',items};if(S.files.length)d.bukti=S.files.map(f=>({...f}));
 PD.unshift(d);audit('Mengajukan dana '+no+' '+rp(n)+' ('+items.length+' rincian)');PDN=null;toast('Pengajuan '+no+' terkirim ke Direktur.');render()};
function pdRinciHtml(p){const it=p.items&&p.items.length?p.items:null;
 return `${it&&(it.length>1||it[0].ket)?`<table class="tbl" style="margin:6px 0;font-size:12.5px"><tbody>${it.map((r,i)=>`<tr><td class="num mut" style="width:22px">${i+1}.</td><td>${esc(r.ket||coaN(r.coa))}<div class="mut" style="font-size:11.5px"><span class="mono">${r.coa}</span> ${coaN(r.coa)}</div></td><td class="num">${nn(r.n)}</td></tr>`).join('')}</tbody></table>`:''}
 ${p.rinci&&p.rinci!=='–'||!it?`<div style="font-size:12.5px">${esc(p.rinci||'–')}</div>`:''}${(p.bukti||[]).length?`<div class="row" style="flex-wrap:wrap;gap:4px;margin:4px 0">${p.bukti.map(f=>chip({bukti:f})).join('')}</div>`:''}`}
/* ubah pengajuan dengan rincian */
function pdEdOpen(no){const p=PD.find(x=>x.no===no);if(!p)return;pdEd=no;
 PDE={no,judul:p.judul,plt:p.plt||'',kas:p.kas,butuh:p.butuh||'',rinci:p.rinci==='–'?'':p.rinci||'',rows:(p.items&&p.items.length?p.items:[{coa:p.coa,ket:'',n:p.n}]).map(r=>({coa:r.coa,ket:r.ket||'',n:String(r.n)})),files:(p.bukti||[]).map(f=>({...f})),up:0,err:''};render()}
pdEdForm=function(p){if(!PDE||PDE.no!==p.no)pdEdOpen(p.no);const S=PDE;
 return `<div class="pd" style="border:1px solid var(--accent);border-radius:8px;padding:12px"><div class="t"><span><span class="mono mut">${p.no}</span> <b>Ubah pengajuan</b></span>${p.status==='Disetujui'?'<span class="pill p-warn">Sudah disetujui: setelah diubah perlu disetujui ulang</span>':''}</div>
  <div class="form" style="margin-top:8px">
  <div class="field full"><label for="pe-judul">Keperluan</label><input id="pe-judul" value="${esc(S.judul)}" oninput="PDE.judul=this.value"></div>
  <div class="field full"><label for="pe-plt">Untuk pelatihan</label><select id="pe-plt" onchange="PDE.plt=this.value">${pltOpts(S.plt,'Operasional kantor (bukan pelatihan)')}</select></div>
  <div class="field"><label for="pe-kas">Dicairkan dari kas</label><select id="pe-kas" onchange="PDE.kas=this.value">${kasOpts(S.kas)}</select></div>
  <div class="field"><label for="pe-butuh">Dibutuhkan tanggal</label><input id="pe-butuh" type="date" value="${S.butuh}" onchange="PDE.butuh=this.value"></div>
  ${pdRows(S,'PDE','pe')}
  <div class="field full"><label for="pe-rinci">Catatan</label><textarea id="pe-rinci" rows="2" oninput="PDE.rinci=this.value">${esc(S.rinci)}</textarea></div>
  ${pdFiles(S,'PDE','pe')}
  <div class="full row"><button class="btn pri" onclick="pdEdSave('${p.no}')" ${S.up?'disabled':''}>Simpan perubahan</button><button class="btn" onclick="pdEd='';PDE=null;render()">Batal</button><span class="err" id="pe-err">${esc(S.err||'')}</span></div></div></div>`};
pdEdSave=function(no){const p=PD.find(x=>x.no===no),S=PDE;if(!pdEdOk(p)||!S)return;const e=m=>{S.err=m;const el=$('pe-err');if(el)el.textContent=m};const j=S.judul.trim();if(!j)return e('Isi keperluan.');
 const items=pdItemsOf(S,e);if(!items)return;const n=items.reduce((a,r)=>a+r.n,0),old=rp(p.n),re=p.status==='Disetujui';
 Object.assign(p,{judul:j,plt:S.plt,kas:S.kas,butuh:S.butuh,rinci:S.rinci.trim()||'–',coa:items[0].coa,n,items});if(S.files.length)p.bukti=S.files.map(f=>({...f}));else delete p.bukti;
 if(re){p.status='Diajukan';delete p.setujuBy;delete p.setujuTgl}
 audit('Mengubah pengajuan '+p.no+(old!==rp(n)?' ('+old+' → '+rp(n)+')':'')+(re?', kembali menunggu persetujuan Direktur':''));
 pdEd='';PDE=null;toast('Pengajuan '+p.no+' diperbarui.'+(re?' Perlu disetujui ulang oleh Direktur.':''));render()};
/* pencairan: satu transaksi kas per baris rincian */
{const _pdCairI=pdCair;pdCair=function(i){const p=PD[i];if(!p||p.komisi||p.refund||!p.items||p.items.length<2)return _pdCairI(i);
 if(saldo(p.kas)<p.n){toast('Saldo '+kasN(p.kas)+' tidak cukup. Pindahkan dana dulu.');return}
 p.status='Dicairkan';p.items.forEach(r=>TRX.push({id:uid(),tgl:today,kas:p.kas,coa:r.coa,ket:'Pencairan '+p.no+': '+p.judul+(r.ket?' · '+r.ket:''),plt:p.plt,masuk:0,keluar:+r.n,...(p.bukti?{bukti:p.bukti.map(f=>({...f}))}:{})}));
 audit('Mencairkan '+p.no+' '+rp(p.n)+' ('+p.items.length+' rincian)');toast('Dana '+rp(p.n)+' dicairkan dari '+kasN(p.kas)+' dan tercatat di arus kas ('+p.items.length+' baris).');render()}}

/* ---------- invoice korporat: ubah & hapus ---------- */
let invEdNo='';
const invEdIxOf=()=>INV.findIndex(x=>x.no===invEdNo);
function invEdBtns(ix){if(!ROLES[ROLE].cair)return'';const i=INV[ix];if(!i||i.status==='Lunas')return'';const lk=lockErr(i.tgl||today);
 return `<div class="row" style="margin-top:4px"><button class="btn sm" ${lk?'disabled title="Periode invoice ini sudah ditutup buku"':''} onclick="invEdit(${ix})">Ubah</button>${ptgDelBtn({src:'Korporat',_ix:ix})}</div>`}
function invEdit(ix){const i=INV[ix];if(!i||i.status==='Lunas'||lockErr(i.tgl||today))return;invEdNo=i.no;invSel='';
 ID={klien:i.klien||'',alamat:i.alamat||'',plt:i.plt||'',desk:i.desk||'',qty:+i.qty||1,harga:+i.harga||0,ppn:!!i.ppn,pph23:!!i.pph23,jt:i.jt||'',src:i.src||'',pot:+i.pot||0,potNm:i.potNm||''};render();window.scrollTo(0,0)}
function invEdCancel(q){invEdNo='';ID={klien:'',alamat:'',plt:'',desk:'',qty:1,harga:0,ppn:false,pph23:false,jt:addDays(today,14),src:''};if(!q)render()}
function invEdSave(){const ix=invEdIxOf(),i=INV[ix];if(!i){invEdCancel();return}if(i.status==='Lunas'){toast('Invoice sudah lunas. Batalkan pelunasan dulu kalau mau diubah.');return}
 if(!ID.klien.trim()){toast('Isi nama klien.');return}if(!(+ID.harga>0)||!(+ID.qty>0)){toast('Isi jumlah dan harga.');return}
 const pot=potOk(ID.src)?(+ID.pot||0):0;if(pot&&pot>=ID.qty*ID.harga*(ID.pph23?.98:1)){toast('Potongan fee lebih besar dari tagihan.');return}
 const old=rp(invTotal(i));Object.assign(i,{klien:ID.klien.trim(),alamat:ID.alamat,plt:ID.plt,desk:ID.desk,qty:+ID.qty,harga:+ID.harga,ppn:!!ID.ppn,pph23:!!ID.pph23,jt:ID.jt,src:ID.src,pot,potNm:pot?srcN(ID.src):''});
 if(typeof komPot==='function'&&(pot||KOM.some(q=>q.ref==='INV:'+i.no)))komPot('INV:'+i.no,i.src,i.plt,pot,i.klien);
 audit('Mengubah invoice '+i.no+' '+i.klien+(old!==rp(invTotal(i))?' ('+old+' → '+rp(invTotal(i))+')':''));toast('Invoice '+i.no+' diperbarui.');invEdCancel()}
function invDel(ix){ptgDel('I',ix)}
{const _iv=VIEWS.invoice;VIEWS.invoice=()=>{let h=_iv();if(!invEdNo)return h;const i=INV[invEdIxOf()];if(!i){invEdNo='';return h}
 h=h.replace(/<h2>Buat invoice <small>nomor otomatis: <span class="mono">[^<]*<\/span><\/small><\/h2>/,`<h2>Ubah invoice <small><span class="mono">${esc(i.no)}</span>${i.awal?' · tagihan sistem lama':''}</small></h2>`);
 h=h.replace('<button class="btn pri" onclick="saveInv()">Simpan invoice</button>','<button class="btn pri" onclick="invEdSave()">Simpan perubahan</button><button class="btn" onclick="invEdCancel()">Batal</button>');
 return h.replace(/<tr( class="sel")?><td class="mono">(INV[^<]*)/g,(m,c,no)=>no===invEdNo?`<tr class="sel"><td class="mono">${no}`:m)}}
{const _ip=invPreview;invPreview=function(){const e=$('i-prev');if(e&&invEdNo&&!invSel){const i=INV[invEdIxOf()];if(i){e.innerHTML=invDoc({...ID,tgl:i.tgl,by:i.by},i.no);return}}return _ip()}}

/* ---------- kuitansi bermeterai + pilih penandatangan ---------- */
let kwMet=false,kwSign='';const kwMetSet={};const kwMetOn=k=>k?(k.no in kwMetSet?kwMetSet[k.no]:+k.n>5000000):false;
function kwSigMet(by,pre){const u=userBy(by||3);
 return `${pre}<div style="position:relative;height:92px;margin:4px 0">
  <div style="position:absolute;left:0;top:4px;width:70px;height:84px;border:1.5px dashed #9aa5b4;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#8a94a3;font-size:9px;line-height:1.25;text-align:center;background:#fafbfc">METERAI<b style="font-size:11px;color:#6b7686">10000</b><span>tempel di sini</span></div>
  <div style="position:absolute;left:40px;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center">${u.ttd?`<img src="${u.ttd}" alt="Tanda tangan ${esc(u.nama)}" style="max-height:70px;max-width:160px">`:''}</div></div>
  <b>${esc(u.nama)}</b><div style="color:#777">${esc(u.peran)}</div>`}
{const _kd=kwDoc;kwDoc=function(k){const h=_kd(k);const kwMet=kwMetOn(k);if(!kwMet&&!kwSign)return h;const pre=(co('kota')||'Jakarta')+', '+tgF(k.tgl),by=kwSign?+kwSign||kwSign:k.by;
 const a='<div style="text-align:center;width:180px">'+sigBlock(k.by,pre)+'</div>';
 const b='<div style="text-align:center;width:'+(kwMet?'240':'180')+'px">'+(kwMet?kwSigMet(by,pre):sigBlock(by,pre))+'</div>';return h.includes(a)?h.replace(a,b):h}}
{const _kv=VIEWS.kuitansi;VIEWS.kuitansi=()=>{const h=_kv(),us=USERS.filter(u=>u.aktif!==false&&(u.peran==='Direktur'||u.peran==='Admin Keuangan'));
 const ctl=`<div class="card" style="margin-bottom:12px;padding:12px 14px"><div class="row" style="flex-wrap:wrap;gap:14px;align-items:flex-end">
  <label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" ${kwMetOn(KWL[selKw])?'checked':''} onchange="const k=KWL[selKw];if(k)kwMetSet[k.no]=this.checked;render()"> <b>Kuitansi bermeterai</b></label>
  <div class="field" style="min-width:220px;margin:0"><label for="kw-sign">Ditandatangani oleh</label><select id="kw-sign" onchange="kwSign=this.value;render()">${opt('','Pembuat kuitansi (bawaan)',kwSign)+us.map(u=>opt(String(u.id),u.nama+' · '+u.peran,kwSign)).join('')}</select></div>
  <span class="mut" style="font-size:12px;flex:1;min-width:200px">${(()=>{const k=KWL[selKw],on=kwMetOn(k),big=k&&+k.n>5000000;return (big?'Nominal di atas Rp5.000.000, jadi otomatis bermeterai. ':'Nominal sampai Rp5.000.000 tidak wajib meterai. ')+(on?'Cetak, tempel meterai Rp10.000 di kotaknya, lalu tanda tangan basah melewati meterai.':'Centang kalau klien tetap minta meterai.')})()}</span></div></div>`;
 return h.replace('<div class="doc" id="k-prev"></div>',`<div>${ctl}<div class="doc" id="k-prev"></div></div>`)}}

/* ---------- invoice bermeterai + pilih penandatangan (seperti kuitansi) ---------- */
let ivSign='';const ivMetSet={};
const ivAmt=i=>{const sub=(+i.qty||0)*(+i.harga||0);return sub+(i.ppn?sub*0.11:0)-(i.pph23?Math.round(sub*0.02):0)-(+i.pot||0)};
const ivMetOn=(i,no)=>no in ivMetSet?ivMetSet[no]:ivAmt(i)>5000000;
const ivCurNo=()=>invSel||invEdNo||nextInv();
let _ivLast=null;
{const _id=invDoc;invDoc=function(i,no){const h=_id(i,no);_ivLast={i,no};const met=ivMetOn(i,no);if(!met&&!ivSign)return h;
 const a='<div class="sign"><div>'+sigBlock(i.by,'Hormat kami,')+'</div></div>',by=ivSign?+ivSign||ivSign:i.by;
 const b='<div class="sign"><div style="width:'+(met?'240':'180')+'px">'+(met?kwSigMet(by,'Hormat kami,'):sigBlock(by,'Hormat kami,'))+'</div></div>';return h.includes(a)?h.replace(a,b):h}}
function ivMetTog(on){ivMetSet[ivCurNo()]=on;render()}
{const _iv2=VIEWS.invoice;VIEWS.invoice=()=>{const h=_iv2(),us=USERS.filter(u=>u.aktif!==false&&(u.peran==='Direktur'||u.peran==='Admin Keuangan'));
 const no=ivCurNo(),cur=invSel?allInv().find(v=>v.no===invSel):invEdNo?INV.find(v=>v.no===invEdNo):ID,amt=cur?ivAmt(cur):0,on=cur?ivMetOn(cur,no):false;
 const ctl=`<div class="card" style="margin-bottom:12px;padding:12px 14px"><div class="row" style="flex-wrap:wrap;gap:14px;align-items:flex-end">
  <label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" ${on?'checked':''} onchange="ivMetTog(this.checked)"> <b>Invoice bermeterai</b></label>
  <div class="field" style="min-width:220px;margin:0"><label for="iv-sign">Ditandatangani oleh</label><select id="iv-sign" onchange="ivSign=this.value;render()">${opt('','Pembuat invoice (bawaan)',ivSign)+us.map(u=>opt(String(u.id),u.nama+' · '+u.peran,ivSign)).join('')}</select></div>
  <span class="mut" style="font-size:12px;flex:1;min-width:200px">${(amt>5000000?'Nominal di atas Rp5.000.000, jadi otomatis bermeterai. ':'Nominal sampai Rp5.000.000 tidak wajib meterai. ')+(on?'Cetak, tempel meterai Rp10.000 di kotaknya, lalu tanda tangan basah melewati meterai.':'Centang kalau klien tetap minta meterai.')}</span></div></div>`;
 return h.replace('<div class="doc" id="i-prev"></div>',ctl+'<div class="doc" id="i-prev"></div>')}}

/* ---------- ringkasan: posisi kas + piutang (untuk Direktur) ---------- */
function posKP(){const kas=totalKas(),pr=piutangRows(),piu=pr.reduce((a,r)=>a+r.sisa,0),telat=pr.filter(r=>r.late>0).reduce((a,r)=>a+r.sisa,0);
 const ids=new Set(pr.map(r=>r.no)),fut=allInv().filter(i=>i.status!=='Lunas'&&!ids.has(i.no)).reduce((a,i)=>a+Math.max(0,invTotal(i)-(i.paid||0)),0);
 return {kas,piu,telat,fut,tot:kas+piu,nk:KAS.filter(k=>!k.arsip).length,np:pr.length}}
{const _dKP=VIEWS.dashboard;VIEWS.dashboard=()=>{const h=_dKP(),P=posKP();
 const card=`<div class="card" style="margin-bottom:16px"><h2>Posisi kas + piutang <small>per ${tg(today)}</small></h2>
  <div class="grid g4" style="margin:0">
   <div class="kpi" style="padding:0"><span class="l">Total kas & bank</span><span class="v">${rp(P.kas)}</span><span class="d">${P.nk} kas · <a href="#arus-kas">lihat arus kas</a></span></div>
   <div class="kpi" style="padding:0"><span class="l">Piutang (belum dibayar)</span><span class="v">${rp(P.piu)}</span><span class="d">${P.np} tagihan${P.telat?` · <span class="out">${rp(P.telat)} lewat jatuh tempo</span>`:''} · <a href="#piutang">lihat piutang</a></span></div>
   <div class="kpi" style="padding:0;grid-column:span 2"><span class="l">Kas + piutang</span><span class="v in" style="font-size:30px">${rp(P.tot)}</span><span class="d">uang yang sudah ada ditambah tagihan yang akan masuk${P.fut?` · belum termasuk tagihan peserta batch yang akan datang ${rp(P.fut)}`:''}</span></div>
  </div></div>`;
 return card+h}}

boot();
