import {execFileSync} from 'node:child_process'
import {mkdir,rename,rm} from 'node:fs/promises'
import {resolve} from 'node:path'

const filename=resolve('artifacts/terry-blog.zip')
const temporary=resolve('artifacts',`terry-blog-${process.pid}.zip`)
await mkdir('artifacts',{recursive:true})
try{
  execFileSync('zip',['-q','-r','-X','-9',temporary,'.'],{cwd:'out',stdio:'inherit'})
  await rename(temporary,filename)
  console.log('Static site packaged at artifacts/terry-blog.zip')
}finally{
  await rm(temporary,{force:true})
}
