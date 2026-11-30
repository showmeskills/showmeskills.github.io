import {dismissToast,showToast} from './ui/toast'
import {track} from './analytics.mjs'
import {encodeVoice,voiceLimitSeconds} from './voice'
type Captcha={render:(target:HTMLElement,options:Record<string,unknown>)=>number,reset:(id:number)=>void}
type CaptchaConfig={provider:'recaptcha',siteKey:string,voiceEnabled?:boolean}
type ChatMessage={role:'user'|'assistant',content:string}
const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
const app=element('contact-app')
const contactStatus:Record<string,string>=JSON.parse(app.dataset.statusCopy ?? '{}')
const api=app.dataset.api?.replace(/\/$/,'')
const verify=element<HTMLButtonElement>('verify')
const status=element('contact-status')
const chatForm=element<HTMLFormElement>('chat-form')
const chatFeedback=element('chat-feedback')
const questionInput=element<HTMLInputElement>('question')
const sendChat=element<HTMLButtonElement>('send-chat')
const recordVoice=element<HTMLButtonElement>('record-voice')
const discardVoice=element<HTMLButtonElement>('discard-voice')
const voicePreview=element<HTMLAudioElement>('voice-preview')
const voiceStatus=element('voice-status')
const messageForm=element<HTMLFormElement>('message-form')
const messageButton=element<HTMLButtonElement>('show-message')
const chatButton=element<HTMLButtonElement>('show-chat')
const history:ChatMessage[]=[]
let messageSelected=new URLSearchParams(window.location.search).get('tab')==='message'
let token=''
let widget:number|undefined
let captchaScript:Promise<Captcha>|undefined
let captchaConfig:CaptchaConfig|undefined
let submissionId:string|undefined
let voiceDraft:{blob:Blob,url:string}|undefined
let cancelCapture:(()=>void)|undefined
let stopRecording:(()=>void)|undefined

function scrollConversation() {
  const conversation=element('talia-conversation')
  conversation.scrollTop=conversation.scrollHeight
}

function setVoiceDraft(draft:typeof voiceDraft) {
  if(voiceDraft && !draft) URL.revokeObjectURL(voiceDraft.url)
  voiceDraft=draft
  element('voice-draft').hidden=!draft
  questionInput.required=!draft
  questionInput.hidden=!!draft
  recordVoice.hidden=!!draft
  voiceStatus.textContent=draft?contactStatus.voiceReady:''
  if(draft) voicePreview.src=draft.url
  else {voicePreview.removeAttribute('src');voicePreview.load()}
}

discardVoice.addEventListener('click',()=>{
  setVoiceDraft(undefined)
  recordVoice.focus()
})
recordVoice.addEventListener('click',async()=>{
  if(stopRecording) {stopRecording();return}
  if(!token || cancelCapture || sendChat.disabled || voiceDraft) return
  let stream:MediaStream | undefined
  let recorder:MediaRecorder | undefined
  let timer:number | undefined
  let cancelled=false
  const close=()=>{
    window.clearTimeout(timer)
    stream?.getTracks().forEach(track=>track.stop())
    cancelCapture=undefined
    stopRecording=undefined
    recordVoice.disabled=false
    sendChat.disabled=false
    recordVoice.setAttribute('aria-pressed','false')
  }
  cancelCapture=()=>{
    cancelled=true
    stopRecording?.()
    close()
    voiceStatus.textContent=''
  }
  recordVoice.disabled=true
  sendChat.disabled=true
  try {
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(cancelled) {stream.getTracks().forEach(track=>track.stop());return}
    recorder=new MediaRecorder(stream,{audioBitsPerSecond:64000})
    const chunks:Blob[]=[]
    recorder.ondataavailable=event=>{if(event.data.size) chunks.push(event.data)}
    recorder.onstop=()=>{
      if(cancelled) return
      close()
      const blob=new Blob(chunks,{type:recorder?.mimeType})
      if(blob.size) {setVoiceDraft({blob,url:URL.createObjectURL(blob)});sendChat.focus()}
      else voiceStatus.textContent=contactStatus.voiceFailed
    }
    recorder.onerror=()=>{
      cancelled=true
      close()
      voiceStatus.textContent=contactStatus.voiceFailed
    }
    recorder.start()
    stopRecording=()=>{if(recorder?.state==='recording') recorder.stop()}
    timer=window.setTimeout(stopRecording,voiceLimitSeconds*1000)
    recordVoice.disabled=false
    recordVoice.setAttribute('aria-pressed','true')
    voiceStatus.textContent=contactStatus.recording
  } catch {
    if(cancelled) return
    close()
    voiceStatus.textContent=contactStatus.voiceFailed
  }
})
window.addEventListener('pagehide',()=>cancelCapture?.())

function loadCaptcha() {
  if(captchaScript) return captchaScript
  captchaScript=new Promise<Captcha>((resolve,reject)=>{
    const script=document.createElement('script')
    const browser=window as Window & {grecaptcha?:Captcha,terryRecaptchaReady?:()=>void}
    const cleanup=()=>{window.clearTimeout(timeout);delete browser.terryRecaptchaReady}
    const fail=()=>{cleanup();script.remove();reject(new Error('CHALLENGE'))}
    const timeout=window.setTimeout(fail,12000)
    browser.terryRecaptchaReady=()=>{
      if(!browser.grecaptcha?.render){fail();return}
      cleanup()
      resolve(browser.grecaptcha)
    }
    const locale=document.documentElement.lang==='zh-Hans'?'zh-CN':'en'
    script.src='https://www.recaptcha.net/recaptcha/api.js?onload=terryRecaptchaReady&render=explicit&hl='+locale
    script.onerror=fail
    document.head.append(script)
  }).catch(error=>{captchaScript=undefined;throw error})
  return captchaScript
}

async function fetchCaptchaConfig():Promise<CaptchaConfig> {
  const response=await fetch(api+'/api/config',{signal:AbortSignal.timeout(5000)})
  if(!response.ok) throw new Error('CHALLENGE')
  const config:CaptchaConfig=await response.json()
  if(config.provider!=='recaptcha' || !config.siteKey) throw new Error('CHALLENGE')
  return config
}

async function request(path:string, body:object, timeout=15000) {
  const response=await fetch(api+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)})
  const payload=await response.json()
  if(!response.ok) throw new Error(payload.error)
  return payload
}
function openContact() {
  element('verification').hidden=true
  element('contact-panel').hidden=false
  status.textContent=''
  const canRecord=!!(captchaConfig?.voiceEnabled && navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.OfflineAudioContext)
  recordVoice.hidden=!canRecord || !!voiceDraft
  element('voice-note').hidden=!canRecord
  selectPanel(messageSelected)
  track('chat_unlocked')
}
function verificationError() {
  // Ignore widget callbacks once the challenge has ended or a Go session is open.
  if(!verify.disabled || token) return
  status.textContent=contactStatus.verificationError
  verify.disabled=false
}
verify?.addEventListener('click',async()=>{
  verify.disabled=true
  status.textContent=contactStatus.verificationStart
  try {
    const config=captchaConfig ??= await fetchCaptchaConfig()
    const complete=async (challengeToken:string)=>{
      try {token=(await request('/api/session',{challengeToken})).token;openContact()}
      catch {verificationError()}
    }
    const instance=await loadCaptcha()
    status.textContent=contactStatus.verificationReady
    if(widget!==undefined) {instance.reset(widget);return}
    widget=instance.render(element('challenge'),{
      sitekey:config.siteKey,
      size:matchMedia('(max-width: 430px)').matches?'compact':'normal',
      theme:document.documentElement.dataset.theme==='dark'?'dark':'light',
      callback:complete,'error-callback':verificationError,'expired-callback':verificationError,
    })
  } catch {verificationError()}
})
function selectPanel(message:boolean) {
  if(message) cancelCapture?.()
  messageSelected=message
  messageButton.setAttribute('aria-pressed',String(message))
  chatButton.setAttribute('aria-pressed',String(!message))
  element('chat-panel').hidden=message
  element('message-panel').hidden=!message
  element(message?'message':voiceDraft?'send-chat':'question').focus()
}
chatButton.addEventListener('click',()=>selectPanel(false))
messageButton.addEventListener('click',()=>selectPanel(true))
function appendChatBubble(item:ChatMessage) {
  const paragraph=document.createElement('p')
  paragraph.className='bubble '+item.role
  const label=document.createElement('strong')
  label.textContent=item.role==='assistant'?contactStatus.assistant:contactStatus.visitor
  paragraph.append(label,document.createTextNode(item.content))
  element('chat-log').append(paragraph)
  scrollConversation()
  return paragraph
}
function sessionExpired(error:unknown) {
  if(!(error instanceof Error) || error.message!=='SESSION') return false
  token=''
  element('contact-panel').hidden=true
  element('verification').hidden=false
  verify.disabled=false
  status.textContent=contactStatus.expired
  verify.focus()
  return true
}
chatForm.addEventListener('submit',async event=>{
  event.preventDefault()
  const input=questionInput
  const button=sendChat
  const draft=input.value
  const question=draft.trim()
  const recording=voiceDraft
  if((!question && !recording) || !token || button.disabled) return
  dismissToast()
  button.disabled=true
  recordVoice.disabled=true
  discardVoice.disabled=true
  if(!recording) input.value=''
  input.readOnly=true
  status.textContent=''
  const sent:ChatMessage={role:'user',content:question}
  const pendingBubble=recording?undefined:appendChatBubble(sent)
  chatFeedback.dataset.loading=''
  chatFeedback.textContent=recording?contactStatus.voiceWaiting:contactStatus.waiting
  scrollConversation()
  try {
    const context=history.slice(-6)
    const result=recording
      ?await request('/api/chat/voice',{audio:await encodeVoice(recording.blob),history:context},58000)
      :await request('/api/chat',{question,history:context},55000)
    if(recording) {
      sent.content=result.transcript
      const bubble=appendChatBubble(sent)
      const audio=document.createElement('audio')
      audio.controls=true
      audio.preload='metadata'
      audio.setAttribute('aria-label',contactStatus.voiceSent)
      audio.src=URL.createObjectURL(recording.blob)
      bubble.insertBefore(audio,bubble.lastChild)
      setVoiceDraft(undefined)
    }
    const reply:ChatMessage={role:'assistant',content:result.reply}
    appendChatBubble(reply)
    track('ai_reply_received')
    history.push(sent,reply)
    chatFeedback.textContent=result.suggestHandoff?contactStatus.handoff:''
  } catch (error) {
    pendingBubble?.remove()
    input.value=draft
    chatFeedback.textContent=''
    if(!sessionExpired(error)) {
      const transcriptError=error instanceof Error && error.message==='VOICE_TRANSCRIPT'
      showToast('error',recording?(transcriptError?contactStatus.voiceTranscript:contactStatus.voiceUnavailable):contactStatus.aiUnavailable)
    }
  } finally {
    delete chatFeedback.dataset.loading
    button.disabled=false
    recordVoice.disabled=false
    discardVoice.disabled=false
    input.readOnly=false
    scrollConversation()
    if(!element('contact-panel').hidden && !element('chat-panel').hidden && document.activeElement===document.body) input.focus()
  }
})
messageForm.addEventListener('input',()=>{submissionId=undefined})
messageForm.addEventListener('submit',async event=>{
  event.preventDefault()
  const button=messageForm.querySelector('button')!
  if(!token || button.disabled) return
  dismissToast()
  const values=new FormData(messageForm)
  submissionId ??= crypto.randomUUID()
  const payload={message:values.get('message'),email:values.get('email'),consent:values.get('consent')==='on',submissionId}
  button.disabled=true
  status.textContent=contactStatus.submitting
  try {
    await request('/api/messages',payload)
    status.textContent=''
    showToast('success',contactStatus.saved)
    track('message_submit_success')
    messageForm.reset()
    submissionId=undefined
  } catch(error) {
    if(!sessionExpired(error)) {
      status.textContent=''
      showToast('error',contactStatus.saveError)
    }
  }
  finally {button.disabled=false}
})
