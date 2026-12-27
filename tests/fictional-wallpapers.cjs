const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const keys = ['lantern-library','starlit-cafe','enchanted-greenhouse','sky-islands','moonlit-city'];
const directory = path.join(__dirname, '..', 'assets', 'cafe-atmospheres');

function dimensions(webp) {
  assert.equal(webp.toString('ascii',0,4), 'RIFF');
  assert.equal(webp.toString('ascii',8,12), 'WEBP');
  assert.equal(webp.readUInt32LE(4) + 8, webp.length, 'complete WebP container');
  for (let offset=12; offset+8<=webp.length;) {
    const type=webp.toString('ascii',offset,offset+4);
    const size=webp.readUInt32LE(offset+4);
    const start=offset+8;
    assert(start+size<=webp.length);
    if (type==='VP8X') {
      assert(size>=10);
      assert.equal(webp[start] & 0x02,0,'single still image, not animation');
      return [webp.readUIntLE(start+4,3)+1,webp.readUIntLE(start+7,3)+1];
    }
    if (type==='VP8 ') {
      assert(size>=10 && webp.readUIntLE(start+3,3)===0x2a019d);
      return [webp.readUInt16LE(start+6)&0x3fff,webp.readUInt16LE(start+8)&0x3fff];
    }
    if (type==='VP8L') {
      assert(size>=5 && webp[start]===0x2f);
      const bits=webp.readUInt32LE(start+1);
      return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1];
    }
    offset=start+size+(size&1);
  }
  throw Error('WebP pixel dimensions not found');
}

let total=0;
for(const key of keys) {
  const file=path.join(directory,key+'.webp');
  const webp=fs.readFileSync(file);
  const [width,height]=dimensions(webp);
  assert(width>=1280 && height>=800 && width<=1920 && height<=1280, key+' bounded resolution');
  assert(width/height>=1.25 && width/height<=1.85,key+' center-cover-safe landscape');
  assert(webp.length<200000,key+' under 200 KB');
  total+=webp.length;
}
assert(total<1000000, 'all fictional wallpapers together weigh less than 1 MB');
console.log('Fictional wallpaper assets: 5 valid, static, responsive WebP files under 200 KB each.');
