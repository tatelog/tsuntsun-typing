// ひらがな → ローマ字。打ち方が何通りあっても受けつける
const T={あ:'a',い:'i yi',う:'u wu whu',え:'e',お:'o',か:'ka ca',き:'ki',く:'ku cu qu',け:'ke',こ:'ko co',さ:'sa',し:'si shi ci',す:'su',せ:'se ce',そ:'so',た:'ta',ち:'ti chi',つ:'tu tsu',て:'te',と:'to',な:'na',に:'ni',ぬ:'nu',ね:'ne',の:'no',は:'ha',ひ:'hi',ふ:'hu fu',へ:'he',ほ:'ho',ま:'ma',み:'mi',む:'mu',め:'me',も:'mo',や:'ya',ゆ:'yu',よ:'yo',ら:'ra',り:'ri',る:'ru',れ:'re',ろ:'ro',わ:'wa',を:'wo',
が:'ga',ぎ:'gi',ぐ:'gu',げ:'ge',ご:'go',ざ:'za',じ:'zi ji',ず:'zu',ぜ:'ze',ぞ:'zo',だ:'da',ぢ:'di',づ:'du',で:'de',ど:'do',ば:'ba',び:'bi',ぶ:'bu',べ:'be',ぼ:'bo',ぱ:'pa',ぴ:'pi',ぷ:'pu',ぺ:'pe',ぽ:'po',
ぁ:'xa la',ぃ:'xi li',ぅ:'xu lu',ぇ:'xe le',ぉ:'xo lo',ゃ:'xya lya',ゅ:'xyu lyu',ょ:'xyo lyo',っ:'xtu ltu xtsu ltsu',ゔ:'vu','ー':'-','、':',','。':'.','！':'!','？':'?',
きゃ:'kya',きゅ:'kyu',きょ:'kyo',しゃ:'sya sha',しゅ:'syu shu',しょ:'syo sho',ちゃ:'tya cha cya',ちゅ:'tyu chu cyu',ちょ:'tyo cho cyo',にゃ:'nya',にゅ:'nyu',にょ:'nyo',ひゃ:'hya',ひゅ:'hyu',ひょ:'hyo',みゃ:'mya',みゅ:'myu',みょ:'myo',りゃ:'rya',りゅ:'ryu',りょ:'ryo',ぎゃ:'gya',ぎゅ:'gyu',ぎょ:'gyo',じゃ:'zya ja jya',じゅ:'zyu ju jyu',じょ:'zyo jo jyo',びゃ:'bya',びゅ:'byu',びょ:'byo',ぴゃ:'pya',ぴゅ:'pyu',ぴょ:'pyo',
ふぁ:'fa hwa',ふぃ:'fi hwi',ふぇ:'fe hwe',ふぉ:'fo hwo',てぃ:'thi',でぃ:'dhi',でゅ:'dhu',うぃ:'wi',うぇ:'we',うぉ:'who',ちぇ:'tye che cye',しぇ:'sye she',じぇ:'zye je jye',とぅ:'twu',どぅ:'dwu',ゔぁ:'va',ゔぃ:'vi',ゔぇ:'ve',ゔぉ:'vo'};
const HEP={し:'shi',ち:'chi',つ:'tsu',ふ:'fu',じ:'ji',しゃ:'sha',しゅ:'shu',しょ:'sho',ちゃ:'cha',ちゅ:'chu',ちょ:'cho',じゃ:'ja',じゅ:'ju',じょ:'jo',ちぇ:'che',しぇ:'she',じぇ:'je'};
const KUN={ふぁ:'fa',じゃ:'ja',じゅ:'ju',じょ:'jo'};
export const toHira=s=>s.replace(/[ァ-ヴ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
export const style={hep:true};
function opts(k,i){ // [ローマ字, 次の位置, 正式か]
  const o=[],c=k[i],c2=k.substr(i,2);if(c===undefined)return o;
  if(/[a-z]/.test(c))return[[c,i+1]];
  const put=(key,n)=>{if(!T[key]||key.length!==n)return;let l=T[key].split(' ');const pf=(style.hep?HEP:KUN)[key];if(pf)l=[pf,...l.filter(x=>x!==pf)];for(const r of l)o.push([r,i+n])};
  if(c==='ん'){const nx=k[i+1];const nn=nx===undefined||/[あいうえおなにぬねのやゆよん]/.test(nx);if(nn)o.push(['nn',i+1]);else o.push(['n',i+1,1],['nn',i+1]);o.push(['xn',i+1]);return o}
  if(c==='っ'&&k[i+1]){for(const[r,n]of opts(k,i+1))if(!/^[aiueonxl-]/.test(r)&&/[a-z]/.test(r[0]))o.push([r[0]+r,n])}
  if(c2.length===2)put(c2,2);put(c,1);return o}
export class Typer{
  constructor(kana){this.k=toHira(kana).replace(/[ 　]/g,'');this.raw=kana;this.i=0;this.buf='';this.done='';this.n=0;this.len=this.plan(0,'').length}
  cur(){return opts(this.k,this.i)}
  // key を打つ。'ok' / 'miss' / 'end'
  key(c){
    let b=this.buf+c,o=this.cur().filter(x=>x[0].startsWith(b));
    if(!o.length&&this.buf==='n'&&this.k[this.i]==='ん'){ // 「ん」を n ひとつで済ませて次へ
      const nx=opts(this.k,this.i+1).filter(x=>x[0].startsWith(c));if(this.k[this.i+1]!==undefined&&!/[aiueony]/.test(c)&&nx.length){this.done+='n';this.i++;this.buf='';b=c;o=nx}else return'miss'}
    if(!o.length)return'miss';
    this.buf=b;this.n++;const hit=o.find(x=>x[0]===b);
    if(hit&&!(hit[2]&&this.k[this.i]==='ん')){this.done+=b;this.i=hit[1];this.buf='';if(this.i>=this.k.length)return'end'}
    return'ok'}
  plan(i,buf){let s='';while(i<this.k.length){const o=opts(this.k,i).find(x=>x[0].startsWith(buf));if(!o)break;s+=o[0].slice(buf.length);i=o[1];buf=''}return s}
  get typed(){return this.done+this.buf}
  get rest(){
    if(this.buf==='n'&&this.k[this.i]==='ん'&&this.k[this.i+1]!==undefined&&!/[あいうえおなにぬねのやゆよん]/.test(this.k[this.i+1]))return this.plan(this.i+1,'');
    return this.plan(this.i,this.buf)}
  get next(){return this.rest[0]}
  // いま何文字目のかなか
  get kanaPos(){let p=0,n=0;for(const ch of this.raw){if(n>=this.i)break;p++;if(!/[ 　]/.test(ch))n++}while(/[ 　]/.test(this.raw[p]||''))p++;const o=this.cur()[0];let e=p,m=0;const w=o?this.cur().filter(x=>x[0].startsWith(this.buf))[0]?.[1]-this.i||1:1;while(m<w&&e<this.raw.length){if(!/[ 　]/.test(this.raw[e]))m++;e++}return[p,e]}
}
