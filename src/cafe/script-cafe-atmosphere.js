// Device-local presentation only. The uploaded photo is re-encoded to a small
// JPEG Blob and stored separately from study data; no upload or backup entry.
const CafeAtmosphereModule = (() => {
  const KEY='letsfocus_cafe_atmosphere_v1';
  const CLARITY_KEY='letsfocus_cafe_clarity_v1';
  const SOLID_KEY='letsfocus_cafe_solid_colour_v1', DEFAULT_SOLID='#806b59';
  const PHOTO_STYLE_KEY='letsfocus_cafe_photo_style_v1', SKETCH_KEY='letsfocus_cafe_sketch_colour_v1', DEFAULT_SKETCH='#594d69';
  const PHOTO_SIGNAL='letsfocus_cafe_photo_revision_v1';
  const PHOTO_DB='letsfocus_cafe_photo_v1', PHOTO_STORE='photos', PHOTO_ID='background';
  const MAX_SOURCE=15*1024*1024, MAX_PIXELS=48*1000*1000, MAX_EDGE=1920, MAX_OUTPUT=550*1024;
  const descriptions=Object.freeze({
    classic:'Original walnut and warm honey light.',
    solid:'A plain colour, exactly as you choose. Clear and blur only apply to photo backgrounds.',
    rainy:'Rain-streaked windows over a quiet street.',
    morning:'Soft sunlight and a green garden beyond the glass.',
    midnight:'Moonlight and distant city lights.',
    snowy:'Frosted windows and snow-covered evergreens.',
    'lantern-library':'A welcoming library lit by floating lanterns.',
    'starlit-cafe':'A quiet café at the edge of the stars.',
    'enchanted-greenhouse':'An enchanted garden under glass.',
    'sky-islands':'Floating islands above a sea of clouds.',
    'moonlit-city':'An old city alive with soft moonlight.',
    custom:'Your personal photo, saved only on this device.'
  });
  const valid=value=>typeof value==='string'&&Object.hasOwn(descriptions,value);
  const normalize=value=>valid(value)?value:'classic';
  const normalizeClarity=value=>value==='clear'?'clear':'soft';
  const validSolid=value=>typeof value==='string'&&value.length===(value.startsWith('#')?7:6)&&/^#?[0-9a-f]{6}$/i.test(value);
  const normalizeHex=(value,fallback)=>validSolid(value)?('#'+value.replace(/^#/,'').toLowerCase()):fallback;
  const normalizeSolid=value=>normalizeHex(value,DEFAULT_SOLID);
  const normalizeSketch=value=>normalizeHex(value,DEFAULT_SKETCH);
  const normalizePhotoStyle=value=>['sketch','outline'].includes(value)?value:'original';
  let preference='classic', clarity='soft', solidColor=DEFAULT_SOLID, photoStyle='original', sketchColor=DEFAULT_SKETCH, status='', photoUrl='', busy=false, photoStarted=false, photoGeneration=0, selectionGeneration=0;
  let sketchMatrix=null, outlineMatrix=null, sketchFilterColor='', sketchFilterRef='', sketchUnavailable=false, outlineExact=false;
  const find=selector=>document.querySelectorAll(selector);
  const read=(key)=>{try{return localStorage.getItem(key);}catch{return null;}};
  const canWrite=()=>!document.getElementById('sessionMenuDialog')?.hasAttribute('data-tour-preview')&&
    (typeof TabGuardModule==='undefined'||TabGuardModule.canWrite());
  const photoActive=()=>preference!=='classic'&&preference!=='solid'&&(preference!=='custom'||!!photoUrl);
  // The shadow ink is the user's own RGB; highlights are pure white. Luma
  // is measured in sRGB and receives a restrained clipped contrast
  // so bright areas resemble white paper while fine detail survives.
  const LUMA_MATRIX=Array(3).fill([.2126*1.14,.7152*1.14,.0722*1.14,0,-.055]).flat().concat([0,0,0,1,0]);
  const GRAY_MATRIX=Array(3).fill([.2126,.7152,.0722,0,0]).flat().concat([0,0,0,1,0]);
  const LIGHT_PAPER_MATRIX=Array(3).fill([.2126*.32,.7152*.32,.0722*.32,0,.68]).flat().concat([0,0,0,1,0]);
  function sketchValues(hex){
    const [r,g,b]=normalizeSketch(hex).slice(1).match(/../g).map(x=>parseInt(x,16)/255);
    return [1-r,0,0,0,r,0,1-g,0,0,g,0,0,1-b,0,b,0,0,0,1,0];
  }
  function svgElement(tag,attrs){
    const element=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [key,value] of Object.entries(attrs))element.setAttribute(key,String(value));
    return element;
  }
  function ensureSketchFilter(){
    if(sketchUnavailable)return false;
    if(sketchMatrix)return true;
    // This script also runs before <body> and in the timer popup. Wait for
    // the actual document to exist; never insert markup into the head.
    if(!document.body)return false;
    try{
      if(!document.createElementNS||typeof CSS!=='undefined'&&CSS.supports&&!CSS.supports('filter','url("#cafeSketchFilter")'))throw Error('SVG filters unavailable');
      const svg=svgElement('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false',style:'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'});
      const defs=svgElement('defs',{}), filter=svgElement('filter',{id:'cafeSketchFilter','color-interpolation-filters':'sRGB'});
      const luminance=svgElement('feColorMatrix',{in:'SourceGraphic',type:'matrix',values:LUMA_MATRIX.join(' '),result:'cafePaperTone'});
      const ink=svgElement('feColorMatrix',{in:'cafePaperTone',type:'matrix',values:sketchValues(sketchColor).join(' ')});
      filter.append(luminance,ink);
      // Positive bias turns all flat regions into white paper. The symmetric
      // zero-sum Laplacian exposes the darker side of horizontal, vertical and
      // diagonal edges. Duplicating border pixels avoids a false image frame.
      // Only this optional static filter runs when outline mode is selected.
      const outline=svgElement('filter',{id:'cafeInkOutlineFilter','color-interpolation-filters':'sRGB'});
      const gray=svgElement('feColorMatrix',{in:'SourceGraphic',type:'matrix',values:GRAY_MATRIX.join(' '),result:'cafeOutlineGray'});
      const edges=svgElement('feConvolveMatrix',{in:'cafeOutlineGray',order:'3',kernelMatrix:'-1 -1 -1 -1 8 -1 -1 -1 -1',divisor:'1',bias:1,edgeMode:'duplicate',preserveAlpha:'true',result:'cafeOutlinePaper'});
      outlineExact='kernelMatrix' in edges;
      const outlineInk=svgElement('feColorMatrix',{in:'cafeOutlinePaper',type:'matrix',values:sketchValues(sketchColor).join(' ')});
      if(outlineExact)outline.append(gray,edges,outlineInk);
      else outline.append(svgElement('feColorMatrix',{in:'SourceGraphic',type:'matrix',values:LIGHT_PAPER_MATRIX.join(' '),result:'cafeOutlinePaper'}),outlineInk);
      defs.append(filter,outline);svg.append(defs);document.body.append(svg);
      sketchMatrix=ink;outlineMatrix=outlineInk;sketchFilterColor=sketchColor;
      return true;
    }catch{
      sketchUnavailable=true;sketchMatrix=null;outlineMatrix=null;
      return false;
    }
  }
  function paintSketch(root){
    root.dataset.cafePhotoStyle=photoStyle;
    const active=photoActive()&&photoStyle!=='original';
    const ready=active&&ensureSketchFilter();
    root.dataset.cafeSketchReady=String(ready);
    root.dataset.cafeOutlineExact=String(ready&&photoStyle==='outline'&&outlineExact);
    if(ready){
      // Resolve a local SVG reference in the document, not a network URL.
      const ref=photoStyle==='outline'?'url("#cafeInkOutlineFilter")':'url("#cafeSketchFilter")';
      if(ref!==sketchFilterRef){root.style.setProperty('--cafe-sketch-filter',ref);sketchFilterRef=ref;}
      if(sketchColor!==sketchFilterColor){
        const values=sketchValues(sketchColor).join(' ');
        sketchMatrix.setAttribute('values',values);outlineMatrix.setAttribute('values',values);
        sketchFilterColor=sketchColor;
      }
      if(photoStyle==='outline'&&!outlineExact&&!status)status='This browser uses a simplified light-paper tint for ink outline.';
    }
    if(active&&sketchUnavailable&&!status)status='Colour sketch is unavailable in this browser; the original photo is shown.';
  }
  function paintClarity(el){
    el.setAttribute('aria-pressed',String(clarity==='clear'));
    el.hidden=el.disabled=!photoActive();
    el.title=photoActive()?(clarity==='clear'?'Soften the background photo':'See the background photo clearly'):'Choose a photo to use clear or blurred backgrounds.';
  }
  function paint(){
    const root=document.documentElement;
    root.dataset.cafeAtmosphere=preference;
    root.dataset.cafeClarity=clarity;
    root.dataset.cafeHasPhoto=String(!!photoUrl);
    root.dataset.cafePhotoActive=String(photoActive());
    root.style?.setProperty('--cafe-solid-colour',solidColor);
    paintSketch(root);
    if(photoUrl)root.style?.setProperty('--cafe-custom-photo','url("'+photoUrl+'")');
    else root.style?.removeProperty('--cafe-custom-photo');
    find('[data-cafe-atmosphere-select]').forEach(el=>{
      el.value=preference;
      const custom=Array.from(el.options||[]).find(op=>op.value==='custom');
      if(custom)custom.disabled=!photoUrl;
    });
    find('[data-cafe-atmosphere-description]').forEach(el=>{
      el.textContent=(preference==='custom'&&!photoUrl?'Your photo is not available here.':descriptions[preference])+' Visual only — your sound mix stays as it is.';
    });
    find('[data-cafe-atmosphere-status]').forEach(el=>{el.textContent=status;});
    find('[data-cafe-photo-input]').forEach(el=>{el.disabled=busy;});
    find('[data-cafe-photo-remove]').forEach(el=>{el.hidden=!photoUrl;el.disabled=busy;});
    find('button[data-cafe-clarity]').forEach(paintClarity);
    find('[data-cafe-solid-controls]').forEach(el=>{el.hidden=preference!=='solid';});
    find('input[data-cafe-solid-picker]').forEach(el=>{el.value=solidColor;});
    find('input[data-cafe-solid-hex]').forEach(el=>{el.value=solidColor.toUpperCase();});
    find('button[data-cafe-solid-swatch]').forEach(el=>{
      el.setAttribute('aria-pressed',String(el.dataset.cafeSolidSwatch===solidColor));
    });
    find('[data-cafe-photo-style-controls]').forEach(el=>{el.hidden=!photoActive();});
    find('select[data-cafe-photo-style-select]').forEach(el=>{el.value=photoStyle;});
    find('[data-cafe-sketch-controls]').forEach(el=>{el.hidden=!photoActive()||photoStyle==='original';});
    find('input[data-cafe-sketch-picker]').forEach(el=>{el.value=sketchColor;});
    find('input[data-cafe-sketch-hex]').forEach(el=>{el.value=sketchColor.toUpperCase();});
    find('[data-cafe-sketch-help]').forEach(el=>{el.textContent=photoStyle==='outline'?'Edges become coloured ink; flat areas become white paper.':'Details and shadows take your ink colour. Highlights stay white.';});
  }
  function setPreference(next){
    if(!valid(next)||(next==='custom'&&!photoUrl)||!canWrite()){paint();return false;}
    if(next===preference){paint();return true;}
    preference=next;selectionGeneration++;status='';
    try{localStorage.setItem(KEY,next);}catch{status='Atmosphere changed for this visit. Browser storage is unavailable.';}
    paint();return true;
  }
  function setClarity(value){
    if(!canWrite()||!photoActive()||!['clear','soft'].includes(value)){paint();return false;}
    if(value===clarity)return true;
    clarity=value;
    try{localStorage.setItem(CLARITY_KEY,clarity);}
    catch{status='Background clarity changed for this visit. Browser storage is unavailable.';}
    paint();return true;
  }
  // Native picker input is live; commit only on change to avoid storage writes
  // for every drag sample. A valid text entry or swatch commits immediately.
  function setSolidColor(value,{persist=true}={}){
    if(!canWrite()||preference!=='solid'){paint();return false;}
    if(!validSolid(value)){
      status='Enter a valid six-digit hex colour, such as #806B59.';
      paint();return false;
    }
    solidColor=normalizeSolid(value);status='';
    if(persist){
      try{if(read(SOLID_KEY)!==solidColor)localStorage.setItem(SOLID_KEY,solidColor);}
      catch{status='Colour changed for this visit. Browser storage is unavailable.';}
    }
    paint();return true;
  }
  function setPhotoStyle(value){
    if(!canWrite()||!photoActive()||!['original','sketch','outline'].includes(value)){paint();return false;}
    if(value===photoStyle){paint();return true;}
    photoStyle=value;status='';
    try{localStorage.setItem(PHOTO_STYLE_KEY,value);}
    catch{status='Photo style changed for this visit. Browser storage is unavailable.';}
    paint();return true;
  }
  function setSketchColor(value,{persist=true}={}){
    if(!canWrite()||!photoActive()||photoStyle==='original'){paint();return false;}
    if(!validSolid(value)){
      status='Enter a valid six-digit ink colour, such as #594D69.';
      paint();return false;
    }
    sketchColor=normalizeSketch(value);status='';
    if(persist){
      try{if(read(SKETCH_KEY)!==sketchColor)localStorage.setItem(SKETCH_KEY,sketchColor);}
      catch{status='Sketch colour changed for this visit. Browser storage is unavailable.';}
    }
    paint();return true;
  }
  function bindClarity(el){
    if(el.dataset.cafeClarityBound)return;
    el.dataset.cafeClarityBound='true';
    el.addEventListener('click',()=>setClarity(clarity==='clear'?'soft':'clear'));
  }
  function makeClarityButton(){
    const button=document.createElement('button');
    button.type='button';button.className='cafe-clarity-btn';button.dataset.cafeClarity='';
    button.textContent='Clear';button.setAttribute('aria-label','Clear background photo');
    paintClarity(button);bindClarity(button);
    return button;
  }

  // Parsing dimensions from image headers before decoding keeps a compressed
  // but enormous file from allocating an unbounded bitmap. Restrict to still
  // JPEG, PNG and WebP; SVG and animated formats are deliberately excluded.
  function dimensions(bytes){
    const b=new Uint8Array(bytes),v=new DataView(bytes);
    if(b.length>=24&&b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10&&
        b[12]===73&&b[13]===72&&b[14]===68&&b[15]===82){
      // Reject APNG; it is otherwise silently reduced to one frame.
      for(let i=8;i+12<=b.length;){
        const size=v.getUint32(i);if(size>b.length-i-12)break;
        if(String.fromCharCode(...b.subarray(i+4,i+8))==='acTL')return null;
        if(String.fromCharCode(...b.subarray(i+4,i+8))==='IDAT')break;
        i+=size+12;
      }
      return [v.getUint32(16),v.getUint32(20)];
    }
    if(b.length>=4&&b[0]===255&&b[1]===216){
      for(let i=2;i+4<=b.length;){
        if(b[i++]!==255)return null;
        while(b[i]===255)i++;
        const marker=b[i++];
        if(marker===217||marker===218||i+2>b.length)break;
        if(marker===1||(marker>=208&&marker<=215))continue;
        const len=v.getUint16(i);if(len<2||i+len>b.length)break;
        if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){
          if(len<7)return null;
          return [v.getUint16(i+5),v.getUint16(i+3)];
        }
        i+=len;
      }
    }
    if(b.length>=30&&String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP'){
      const chunk=String.fromCharCode(...b.subarray(12,16));
      const u24=i=>b[i]+256*b[i+1]+65536*b[i+2];
      if(chunk==='VP8X')return b[20]&2?null:[u24(24)+1,u24(27)+1];
      if(chunk==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42)return [v.getUint16(26,true)&16383,v.getUint16(28,true)&16383];
      if(chunk==='VP8L'&&b[20]===47){
        const bits=v.getUint32(21,true);
        return [(bits&16383)+1,((bits>>>14)&16383)+1];
      }
    }
    return null;
  }
  const safeSize=(width,height)=>Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width<=16384&&height<=16384&&width*height<=MAX_PIXELS;
  const imageType=type=>['image/jpeg','image/png','image/webp'].includes(type);
  function decodeImage(url){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not read this image. Try a JPEG, PNG or WebP photo.'));
      img.src=url;
    });
  }
  async function preparePhoto(file){
    if(!file||!imageType(file.type)||!file.size||file.size>MAX_SOURCE)throw Error('Choose a JPEG, PNG or WebP photo up to 15 MB.');
    const dims=dimensions(await file.arrayBuffer());
    if(!dims||!safeSize(...dims))throw Error('Choose a still photo under 48 megapixels in JPEG, PNG or WebP format.');
    const url=URL.createObjectURL(file);
    const canvas=document.createElement('canvas');
    try{
      const img=await decodeImage(url),w=img.naturalWidth,h=img.naturalHeight;
      if(!safeSize(w,h))throw Error('This photo is too large to resize.');
      let scale=Math.min(1,MAX_EDGE/Math.max(w,h));
      for(const quality of [.86,.76,.66,.62,.58,.52]){
        canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
        const ctx=canvas.getContext('2d');
        if(!ctx)throw Error('Could not resize this photo on your device.');
        ctx.fillStyle='#ede0cc';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(blob&&blob.type==='image/jpeg'&&blob.size>0&&blob.size<=MAX_OUTPUT)return blob;
        scale*=.78;
      }
      throw Error('Could not make this photo small enough. Try a smaller image.');
    } finally {
      URL.revokeObjectURL(url);canvas.width=0;canvas.height=0;
    }
  }
  function photoStore(mode,operation){
    return new Promise((resolve,reject)=>{
      if(typeof indexedDB==='undefined'){reject(Error('Browser photo storage is unavailable.'));return;}
      let open;
      try{open=indexedDB.open(PHOTO_DB,1);}catch(error){reject(error);return;}
      let blocked=false;
      open.onupgradeneeded=()=>{
        if(!open.result.objectStoreNames.contains(PHOTO_STORE))open.result.createObjectStore(PHOTO_STORE);
      };
      open.onerror=()=>reject(open.error);
      open.onblocked=()=>{blocked=true;reject(Error('Photo storage is busy.'));};
      open.onsuccess=()=>{
        const db=open.result;
        if(blocked){db.close();return;}
        if(mode==='readwrite'&&!canWrite()){db.close();reject(Error('This session can no longer save changes.'));return;}
        let tx,request;
        try{
          tx=db.transaction(PHOTO_STORE,mode);
          request=operation(tx.objectStore(PHOTO_STORE));
        }catch(error){db.close();reject(error);return;}
        tx.oncomplete=()=>{db.close();resolve(request.result);};
        tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('Could not save this photo.'));};
      };
    });
  }
  const validBlob=blob=>blob&&blob.type==='image/jpeg'&&blob.size>0&&blob.size<=MAX_OUTPUT;
  function applyPhoto(blob){
    const next=validBlob(blob)?URL.createObjectURL(blob):'';
    if(photoUrl)URL.revokeObjectURL(photoUrl);
    photoUrl=next;
  }
  async function refreshPhoto(){
    photoStarted=true;
    const generation=++photoGeneration;
    try{
      const blob=await photoStore('readonly',store=>store.get(PHOTO_ID));
      if(generation!==photoGeneration)return;
      applyPhoto(blob);
    }catch{
      if(generation!==photoGeneration)return;
      if(preference==='custom'&&!photoUrl)status='Saved photo is unavailable in this browser. Choose another scene or photo.';
    }
    paint();
  }
  function signalPhotoChange(){
    try{localStorage.setItem(PHOTO_SIGNAL,String(Date.now()));}catch{}
  }
  async function usePhoto(file){
    if(busy||!canWrite())return false;
    const generation=++photoGeneration, selection=selectionGeneration;
    busy=true;status='Preparing your photo…';paint();
    try{
      const blob=await preparePhoto(file);
      if(generation!==photoGeneration||!canWrite())return false;
      await photoStore('readwrite',store=>store.put(blob,PHOTO_ID));
      if(generation!==photoGeneration||!canWrite())return false;
      applyPhoto(blob);
      status='';
      // The user's newest preset choice takes priority over an async upload.
      if(selection===selectionGeneration)setPreference('custom');
      signalPhotoChange();
      status=status||'Photo saved on this device. Select My photo to use it anytime.';
      return true;
    }catch(error){
      status=error?.name==='QuotaExceededError'?'Not enough browser storage for this photo. Your current background is unchanged.':
        (error?.message?.startsWith('Choose a')||error?.message?.startsWith('Could not read')||error?.message?.startsWith('Could not make')||error?.message?.startsWith('This photo')?error.message:'Could not save your photo on this device. Your current background is unchanged.');
      return false;
    }finally{busy=false;paint();}
  }
  async function removePhoto(){
    if(busy||!canWrite()||!photoUrl)return false;
    const generation=++photoGeneration;busy=true;status='';paint();
    try{
      await photoStore('readwrite',store=>store.delete(PHOTO_ID));
      if(generation!==photoGeneration||!canWrite())return false;
      applyPhoto(null);
      if(preference==='custom')setPreference('classic');
      signalPhotoChange();
      status=status||'Photo removed from this device.';
      return true;
    }catch{status='Could not remove the saved photo. Please try again.';return false;}
    finally{busy=false;paint();}
  }
  function init(){
    find('[data-cafe-atmosphere-select]').forEach(el=>{
      if(el.dataset.cafeAtmosphereBound)return;
      el.dataset.cafeAtmosphereBound='true';el.addEventListener('change',()=>setPreference(el.value));
    });
    find('button[data-cafe-clarity]').forEach(bindClarity);
    find('input[data-cafe-solid-picker]').forEach(el=>{
      if(el.dataset.cafeSolidBound)return;
      el.dataset.cafeSolidBound='true';
      el.addEventListener('input',()=>setSolidColor(el.value,{persist:false}));
      el.addEventListener('change',()=>setSolidColor(el.value));
    });
    find('input[data-cafe-solid-hex]').forEach(el=>{
      if(el.dataset.cafeSolidBound)return;
      el.dataset.cafeSolidBound='true';
      el.addEventListener('change',()=>setSolidColor(el.value.trim()));
      el.addEventListener('keydown',e=>{
        if(e.key==='Enter'){e.preventDefault();setSolidColor(el.value.trim());}
      });
    });
    find('button[data-cafe-solid-swatch]').forEach(el=>{
      if(el.dataset.cafeSolidBound)return;
      el.dataset.cafeSolidBound='true';
      el.addEventListener('click',()=>setSolidColor(el.dataset.cafeSolidSwatch));
    });
    find('select[data-cafe-photo-style-select]').forEach(el=>{
      if(el.dataset.cafeStyleBound)return;
      el.dataset.cafeStyleBound='true';
      el.addEventListener('change',()=>setPhotoStyle(el.value));
    });
    find('input[data-cafe-sketch-picker]').forEach(el=>{
      if(el.dataset.cafeSketchBound)return;
      el.dataset.cafeSketchBound='true';
      el.addEventListener('input',()=>setSketchColor(el.value,{persist:false}));
      el.addEventListener('change',()=>setSketchColor(el.value));
    });
    find('input[data-cafe-sketch-hex]').forEach(el=>{
      if(el.dataset.cafeSketchBound)return;
      el.dataset.cafeSketchBound='true';
      el.addEventListener('change',()=>setSketchColor(el.value.trim()));
      el.addEventListener('keydown',e=>{
        if(e.key==='Enter'){e.preventDefault();setSketchColor(el.value.trim());}
      });
    });
    find('[data-cafe-photo-input]').forEach(el=>{
      if(el.dataset.cafePhotoBound)return;
      el.dataset.cafePhotoBound='true';
      el.addEventListener('change',()=>{const file=el.files?.[0];el.value='';if(file)usePhoto(file);});
    });
    find('[data-cafe-photo-remove]').forEach(el=>{
      if(el.dataset.cafePhotoBound)return;
      el.dataset.cafePhotoBound='true';el.addEventListener('click',removePhoto);
    });
    paint();
    if(!photoStarted&&(preference==='custom'||read(PHOTO_SIGNAL)!==null))refreshPhoto();
  }
  function sync(){
    const next=normalize(read(KEY));if(next!==preference)selectionGeneration++;
    preference=next;clarity=normalizeClarity(read(CLARITY_KEY));solidColor=normalizeSolid(read(SOLID_KEY));photoStyle=normalizePhotoStyle(read(PHOTO_STYLE_KEY));sketchColor=normalizeSketch(read(SKETCH_KEY));status='';paint();
    if(preference==='custom'&&!photoUrl&&!busy)refreshPhoto();
  }
  preference=normalize(read(KEY));clarity=normalizeClarity(read(CLARITY_KEY));solidColor=normalizeSolid(read(SOLID_KEY));photoStyle=normalizePhotoStyle(read(PHOTO_STYLE_KEY));sketchColor=normalizeSketch(read(SKETCH_KEY));paint();
  window.addEventListener('storage',e=>{
    if(e.key===KEY||e.key===CLARITY_KEY||e.key===SOLID_KEY||e.key===PHOTO_STYLE_KEY||e.key===SKETCH_KEY)sync();
    if(e.key===PHOTO_SIGNAL&&!busy)refreshPhoto();
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted){sync();if(!busy&&(photoStarted||preference==='custom'||read(PHOTO_SIGNAL)!==null))refreshPhoto();}
  });
  document.addEventListener('DOMContentLoaded',init);
  document.addEventListener('letsfocus:ready',init);
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,setPreference,getPreference:()=>preference,normalizeClarity,setClarity,getClarity:()=>clarity,normalizeSolid,setSolidColor,getSolidColor:()=>solidColor,setPhotoStyle,getPhotoStyle:()=>photoStyle,setSketchColor,getSketchColor:()=>sketchColor,makeClarityButton,init};
})();
