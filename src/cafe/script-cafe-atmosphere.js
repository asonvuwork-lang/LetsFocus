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
  const RENDER_EDGE=1536,RENDER_PIXELS=1600000,RENDER_DEBOUNCE=100,CHUNK_PIXELS=65536;
  const PHOTO_SOURCES=Object.freeze({
    rainy:['assets/break-window/rainy.webp','assets/cafe-atmospheres/rainy.svg'],
    morning:['assets/break-window/morning.webp','assets/cafe-atmospheres/morning.svg'],
    midnight:['assets/break-window/moonlit.webp','assets/cafe-atmospheres/midnight.svg'],
    snowy:['assets/break-window/snowy.webp','assets/cafe-atmospheres/snowy.svg'],
    'lantern-library':['assets/cafe-atmospheres/lantern-library.webp'],
    'starlit-cafe':['assets/cafe-atmospheres/starlit-cafe.webp'],
    'enchanted-greenhouse':['assets/cafe-atmospheres/enchanted-greenhouse.webp'],
    'sky-islands':['assets/cafe-atmospheres/sky-islands.webp'],
    'moonlit-city':['assets/cafe-atmospheres/moonlit-city.webp']
  });
  let renderRevision=0,requestKey='',renderTimer=null,rendered=null,sourceCache=null,failedKey='',paintedUrl='';
  const forcedColors=window.matchMedia?.('(forced-colors: active)');
  const find=selector=>document.querySelectorAll(selector);
  const read=(key)=>{try{return localStorage.getItem(key);}catch{return null;}};
  const canWrite=()=>!document.getElementById('sessionMenuDialog')?.hasAttribute('data-tour-preview')&&
    (typeof TabGuardModule==='undefined'||TabGuardModule.canWrite());
  const photoActive=()=>preference!=='classic'&&preference!=='solid'&&(preference!=='custom'||!!photoUrl);
  // Processing is bounded, ephemeral and event-driven. Timer paints never
  // execute this pipeline: source, style or ink changes alone schedule it.
  function photoSource(){
    if(preference==='custom'&&photoUrl)return {key:photoUrl,urls:[photoUrl]};
    if(Object.hasOwn(PHOTO_SOURCES,preference))return {key:preference,urls:PHOTO_SOURCES[preference]};
    return null;
  }
  function releaseRendered(){
    if(rendered)URL.revokeObjectURL(rendered.url);
    rendered=null;
  }
  const clamp=value=>Math.max(0,Math.min(1,value));
  function renderDimensions(width,height){
    if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
    const scale=Math.min(1,RENDER_EDGE/Math.max(width,height),Math.sqrt(RENDER_PIXELS/(width*height)));
    return [Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale))];
  }
  async function chunks(width,height,current,process){
    const span=Math.max(1,Math.floor(CHUNK_PIXELS/width));
    for(let y=0;y<height;y+=span){
      if(!current())return false;
      const end=Math.min(height,y+span);process(y,end);
      // Yield only during a finite, requested conversion. The clock and drink
      // can run between chunks; no interval or per-frame work is introduced.
      if(end<height)await new Promise(resolve=>setTimeout(resolve,0));
    }
    return current();
  }
  async function lumaPixels(rgba,width,height,current){
    const out=new Float32Array(width*height);
    if(!await chunks(width,height,current,(start,end)=>{
      for(let i=start*width;i<end*width;i++){
        const j=i*4;out[i]=(.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2])/255;
      }
    }))return null;
    return out;
  }
  async function paperPixels(luma,width,height,style,current){
    const tone=new Uint8ClampedArray(width*height);
    if(!await chunks(width,height,current,(start,end)=>{
      if(style==='outline'){
        for(let y=start;y<end;y++){
          const row=y*width,top=Math.max(0,y-1)*width,bottom=Math.min(height-1,y+1)*width;
          for(let x=0;x<width;x++){
            const l=Math.max(0,x-1),r=Math.min(width-1,x+1),i=row+x;
            // Identical biased 3×3 Laplacian. Duplicate edge pixels so a
            // uniform image is pure white, not surrounded by a false frame.
            const edge=8*luma[i]-(luma[top+l]+luma[top+x]+luma[top+r]+luma[row+l]+luma[row+r]+luma[bottom+l]+luma[bottom+x]+luma[bottom+r]);
            tone[i]=255*clamp(1+edge);
          }
        }
      }else{
        for(let i=start*width;i<end*width;i++)tone[i]=255*clamp(1.14*luma[i]-.055);
      }
    }))return null;
    return tone;
  }
  async function inkPixels(tone,out,width,height,color,current){
    const [r,g,b]=normalizeSketch(color).slice(1).match(/../g).map(v=>parseInt(v,16));
    const dr=(255-r)/255,dg=(255-g)/255,db=(255-b)/255;
    return chunks(width,height,current,(start,end)=>{
      for(let i=start*width;i<end*width;i++){
        const j=i*4,t=tone[i];
        out[j]=r+dr*t;out[j+1]=g+dg*t;out[j+2]=b+db*t;out[j+3]=255;
      }
    });
  }
  async function readPhotoLuma(source,current){
    let img=null;
    for(const url of source.urls){
      try{img=await decodeImage(url);}catch{}
      if(!current())return null;
      if(img)break;
    }
    if(!img)throw Error('Could not load this background.');
    const size=renderDimensions(img.naturalWidth,img.naturalHeight);
    if(!size)throw Error('Could not read the background dimensions.');
    const [width,height]=size,canvas=document.createElement('canvas');
    let pixels;
    try{
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error('Photo canvas unavailable.');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);ctx.drawImage(img,0,0,width,height);
      pixels=ctx.getImageData(0,0,width,height).data;
    }finally{canvas.width=0;canvas.height=0;}
    const luma=await lumaPixels(pixels,width,height,current);
    return luma?{key:source.key,width,height,luma,tones:Object.create(null)}:null;
  }
  async function encodeInk(cache,tone,color,current){
    const {width,height}=cache,canvas=document.createElement('canvas');
    try{
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      if(!ctx)throw Error('Photo canvas unavailable.');
      const pixels=ctx.createImageData(width,height);
      if(!await inkPixels(tone,pixels.data,width,height,color,current))return null;
      ctx.putImageData(pixels,0,0);
      // PNG keeps fine lines crisp and ink endpoints exact; the encoder is
      // asynchronous and its Blob lives only for this document.
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!current())return null;
      if(!blob||!blob.size||blob.type!=='image/png')throw Error('Could not render photo style.');
      return blob;
    }finally{canvas.width=0;canvas.height=0;}
  }
  async function renderPhotoStyle(request,revision){
    const current=()=>renderRevision===revision&&requestKey===request.key;
    if(!current())return;
    try{
      let cache=sourceCache?.key===request.source.key?sourceCache:null;
      if(!cache){
        cache=await readPhotoLuma(request.source,current);
        if(!cache||!current())return;
        sourceCache=cache;
      }
      let tone=cache.tones[request.style];
      if(!tone){
        tone=await paperPixels(cache.luma,cache.width,cache.height,request.style,current);
        if(!tone||!current())return;
        cache.tones[request.style]=tone;
      }
      const blob=await encodeInk(cache,tone,request.color,current);
      if(!blob||!current())return;
      const url=URL.createObjectURL(blob);
      if(!current()){URL.revokeObjectURL(url);return;}
      const previous=rendered;
      rendered={key:request.key,source:request.source.key,style:request.style,url};
      try{paint();}finally{if(previous)URL.revokeObjectURL(previous.url);}
    }catch{
      if(!current())return;
      releaseRendered();failedKey=request.key;
      status='Could not prepare this photo style. The original photo is shown.';
      paint();
    }
  }
  function paintSketch(root){
    root.dataset.cafePhotoStyle=photoStyle;
    const source=photoSource();
    if(sourceCache&&sourceCache.key!==source?.key)sourceCache=null;
    const active=!!source&&!!document.body&&photoStyle!=='original'&&!forcedColors?.matches;
    const key=active?JSON.stringify([source.key,photoStyle,sketchColor]):'';
    if(key!==requestKey){
      requestKey=key;const revision=++renderRevision;failedKey='';
      if(renderTimer!==null){clearTimeout(renderTimer);renderTimer=null;}
      // Retain the previously completed ink while editing its palette, but
      // never display a bitmap belonging to a different photo or style.
      if(rendered&&(!active||rendered.source!==source.key||rendered.style!==photoStyle))releaseRendered();
      if(active&&rendered?.key!==key){
        const request={key,source,style:photoStyle,color:sketchColor};
        renderTimer=setTimeout(()=>{renderTimer=null;renderPhotoStyle(request,revision);},RENDER_DEBOUNCE);
      }
    }
    const ready=active&&!!rendered&&rendered.source===source.key&&rendered.style===photoStyle;
    root.dataset.cafeSketchReady=String(ready);
    root.dataset.cafeSketchPending=String(active&&failedKey!==key&&rendered?.key!==key);
    root.dataset.cafeOutlineExact=String(ready&&photoStyle==='outline');
    const url=ready?rendered.url:'';
    if(url!==paintedUrl){
      paintedUrl=url;
      if(url)root.style?.setProperty('--cafe-rendered-photo','url("'+url+'")');
      else root.style?.removeProperty('--cafe-rendered-photo');
    }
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
    find('[data-cafe-atmosphere-status]').forEach(el=>{el.textContent=status||(root.dataset.cafeSketchPending==='true'&&root.dataset.cafeSketchReady!=='true'?'Preparing photo style…':'');});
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
    if(value===photoStyle){if(failedKey)requestKey='';paint();return true;}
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
    if(persist&&failedKey)requestKey='';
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
  forcedColors?.addEventListener?.('change',paint);
  window.addEventListener('pagehide',e=>{
    if(!e.persisted){
      renderRevision++;requestKey='';if(renderTimer!==null)clearTimeout(renderTimer);renderTimer=null;
      releaseRendered();sourceCache=null;
    }
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted){sync();if(!busy&&(photoStarted||preference==='custom'||read(PHOTO_SIGNAL)!==null))refreshPhoto();}
  });
  document.addEventListener('DOMContentLoaded',init);
  document.addEventListener('letsfocus:ready',init);
  document.addEventListener('letsfocus:interactive',init);
  return {normalize,setPreference,getPreference:()=>preference,normalizeClarity,setClarity,getClarity:()=>clarity,normalizeSolid,setSolidColor,getSolidColor:()=>solidColor,setPhotoStyle,getPhotoStyle:()=>photoStyle,setSketchColor,getSketchColor:()=>sketchColor,makeClarityButton,init};
})();
