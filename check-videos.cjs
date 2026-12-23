const assert=require('node:assert/strict')
const fs=require('node:fs')
const {execFileSync}=require('node:child_process')
const player=fs.readFileSync('tv.html','utf8')
const presets=Array.from(player.split('</select>')[0].matchAll(/<option value="([^"]+)"/g),m=>m[1])
assert.equal(new Set(presets).size,9)
let bytes=fs.statSync('index.html').size
for(const name of presets){
 for(const uhd of [true,false]){
  const file='tv/'+(uhd?'4k/':'')+name+'.mp4'
  const size=fs.statSync(file).size
  bytes+=size
  assert(size<100*1024*1024,file+' exceeds GitHub file limit')
  const {streams:[v]}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',file]))
  assert.deepEqual([v.width,v.height,v.codec_tag_string],uhd?[3840,2160,'hvc1']:[1536,864,'avc1'],file)
  assert.deepEqual([v.avg_frame_rate,+v.duration,+v.nb_frames],['24/1',100,2400],file)
  const fd=fs.openSync(file,'r')
  const header=Buffer.alloc(65536)
  fs.readSync(fd,header)
  fs.closeSync(fd)
  assert(header.includes('moov'),file+' needs faststart')
  console.log(file,(size/1e6).toFixed(1)+' MB')
 }
}
console.log('Total including interactive tour',Math.ceil(bytes/1e6)+' MB')
assert(bytes<995e6,'Leave space for icons and site metadata')
