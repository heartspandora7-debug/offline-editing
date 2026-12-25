export const LIMITS={brightness:[0,200],contrast:[0,200],saturation:[0,300],sepia:[0,100],grayscale:[0,100],blur:[0,30],hue:[-180,180],invert:[0,100],scale:[0.1,3]};
export const DEFAULT_ADJUST=Object.freeze({brightness:100,contrast:100,saturation:100,sepia:0,grayscale:0,blur:0,hue:0,invert:0});
export const DEFAULT_TRANSFORM=Object.freeze({rotate:0,flipH:false,flipV:false,scale:1});
const NAMES={brightness:'السطوع',contrast:'التباين',saturation:'التشبع',sepia:'الدفء',grayscale:'الأبيض والأسود',blur:'الضباب',hue:'درجة اللون',invert:'عكس الألوان'};
const P=(label,re,a)=>({label,re,adjust:{...DEFAULT_ADJUST,...a}});
export const PRESETS={
vintage:P('فلتر فينتاج',/فينتا?ج|فنتا?ج|قديم|ريترو/,{brightness:105,contrast:92,saturation:78,sepia:45}),
dreamy:P('فلتر حالم',/حالم|ناعم/,{brightness:108,contrast:92,saturation:112,sepia:6,blur:1.4}),
cinematic:P('فلتر سينمائي',/سينما|درام/,{brightness:96,contrast:124,saturation:86,sepia:14}),
vivid:P('فلتر زاهي',/زاهي|حيوي|مشرق/,{brightness:105,contrast:110,saturation:150}),
faded:P('فلتر باهت',/باهت/,{brightness:108,contrast:84,saturation:82,sepia:8}),
noir:P('فلتر نوار',/نوار/,{brightness:96,contrast:135,saturation:0,grayscale:100})};
const norm=s=>String(s).toLowerCase().replace(/[\u064B-\u065F\u0640]/g,'').replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\s+/g,' ').trim();
// [key, words, default step, value when no number]
const TARGETS=[['invert',/نيجاتيف|نيغاتيف|(اعكس|عكس) الالوان|سلبي/,100,100],['grayscale',/ابيض و ?اسود|رمادي/,20,100],['sepia',/دافي|دفء|سيبيا/,15,35],['blur',/ضباب|تمويه/,2,4],['hue',/(درجه|درجات|تدرج|دوران) اللون/,15,30],['brightness',/سطوع|اضاءه|لمعان/,10],['contrast',/تباين|تضاد|وضوح|حده/,10],['saturation',/تشبع|اشباع|الالوان/,15]];
const UP=/(^| |و)(زيد|زود|ارفع|كتر|كثر|اضف|قوي|اشبع)/, DOWN=/(^| |و)(قلل|خفف|انقص|نقص|اخفض|خفض|اقل)/, OFF=/(^| |و)(شيل|ازل|الغ|بدون)/;
function one(c){
  const m=c.match(/\d+(\.\d+)?/), n=m?Number(m[0]):null;
  const is=r=>r.test(c);
  if(is(/مساعده|الاوامر/))return[{type:'help'}];
  if(is(/اعاده تعيين|ريست|من جديد|للاصل|الاصليه/))return[{type:'resetAll'}];
  if(is(/فلتر|فلاتر|تاثير/)&&is(OFF))return[{type:'clearFilters'}];
  if(is(/تراجع|^ارجع$/))return[{type:'undo'}];
  if(is(/^(اعاده|اعد|كرر)$/))return[{type:'redo'}];
  if(is(/صوره (جديده|ثانيه)|غير الصوره/))return[{type:'newImage'}];
  if(is(/احفظ|حفظ|نزل|حمل|تنزيل|تحميل/))return[{type:'download'}];
  for(const[name,p]of Object.entries(PRESETS))if(is(p.re))return[is(OFF)?{type:'clearFilters'}:{type:'preset',name}];
  if(is(/(^| )(دور|لف|تدوير)( |$)|حول الصوره/)&&!is(/اللون/)){
    const d=n??90;
    if(d%90||!(d%360))return[];
    return[{type:'rotate',degrees:is(/يسار|شمال/)?-(d%360):d%360}];
  }
  if(is(/اعكس|اقلب|قلب|مرايا/)&&!is(/الالوان/))return[{type:'flip',axis:is(/عمودي|فوق|اقلب|قلب/)&&!is(/افقي/)?'y':'x'}];
  const big=is(/كبر|تكبير/), small=is(/صغر|تصغير/);
  if(big||small||is(/حجم|مقاس/)){
    const v=n??(is(/نصف/)?50:null);
    if(big||small){const percent=v??25,up=big;return[{type:'scale',mode:'relative',factor:up?1+percent/100:1-percent/100,percent,direction:up?'up':'down'}];}
    return v>0?[{type:'scale',mode:'absolute',factor:v/100,percent:v}]:[];
  }
  const dir=is(DOWN)?-1:is(UP)?1:0, abs=is(/خلي|اجعل|(الي|علي) \d/);
  const hits=TARGETS.filter(([k,r])=>is(r)&&!(k==='saturation'&&is(TARGETS[0][1])));
  return hits.flatMap(([key,,step,def])=>{
    if(is(OFF))return[{type:'adjust',key,value:0}];
    if(dir&&!(abs&&n!==null))return[{type:'adjust',key,delta:dir*(n??step)}];
    const value=n??def;
    return value===undefined?[]:[{type:'adjust',key,value}];
  });
}
export function parseCommands(input){
  const parts=norm(input).split(/\s*(?:[،,;\n]| ثم | وبعدين | و(?=(?:زيد|زود|ارفع|خفف|قلل|خلي|اجعل|شيل|احفظ|نزل|حمل|اعكس|اقلب|دور|كبر|صغر)))\s*/).filter(Boolean);
  const actions=[],warnings=[];
  for(const c of parts){const r=one(c);if(r.length)actions.push(...r);else warnings.push(`لم أفهم: «${c}». اكتب «مساعدة».`);}
  return{ok:actions.length>0,actions,warnings,message:warnings[0]||(actions.length?'':'اكتب أمرًا أولًا.')};
}
export function describeAction(a){
  switch(a.type){
    case'adjust':return a.delta!==undefined?`${a.delta>0?'زيادة':'تقليل'} ${NAMES[a.key]} ${Math.abs(a.delta)}`:`ضبط ${NAMES[a.key]} على ${a.value}`;
    case'preset':return PRESETS[a.name].label;
    case'rotate':return`تدوير ${Math.abs(a.degrees)}° ${a.degrees>0?'يمين':'يسار'}`;
    case'flip':return a.axis==='y'?'قلب عمودي':'مرآة';
    case'scale':return a.mode==='absolute'?`الحجم ${a.percent}%`:`${a.direction==='up'?'تكبير':'تصغير'} ${a.percent}%`;
    default:return{clearFilters:'إزالة الفلاتر',resetAll:'إعادة تعيين',undo:'تراجع',redo:'إعادة',download:'تنزيل'}[a.type]||'تعديل';
  }
}
export function buildFilterString(a,px=1){
  const f=[`brightness(${a.brightness}%)`,`contrast(${a.contrast}%)`,`saturate(${a.saturation}%)`,`sepia(${a.sepia}%)`,`grayscale(${a.grayscale}%)`,`hue-rotate(${a.hue}deg)`,`invert(${a.invert}%)`];
  if(a.blur>0)f.push(`blur(${(a.blur*px).toFixed(2)}px)`);
  return f.join(' ');
}
