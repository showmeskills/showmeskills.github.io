import {dismissToast,showToast} from './ui/toast'
import {track} from './analytics.mjs'
import {encodeVoice,voiceLimitSeconds} from './voice'
type Captcha={render:(target:HTMLElement,options:Record<string,unknown>)=>number,reset:(id:number)=>void}
type CaptchaConfig={provider:'recaptcha',siteKey:string,voiceEnabled?:boolean}
type ChatMessage={role:'user'|'assistant',content:string}
type MessageDraft={category:string,message:string,email:string,consent:boolean,submissionId:string}
type Handoff={href:string,navigate:()=>void}
let pendingHandoff:{href:string,token:string,config:CaptchaConfig|undefined}|undefined

export function initializeContact(app:HTMLElement,{useQuery=false,handoff}:{useQuery?:boolean,handoff?:Handoff}={}) {
  const lifecycle=new AbortController()
  const element=<T extends HTMLElement>(id:string)=>app.querySelector<T>('#'+id)!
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
  const categoryButtons=[...app.querySelectorAll<HTMLButtonElement>('button[data-category]')]
  const messageFields=messageForm?.querySelector('fieldset')!
  const emailInput=element<HTMLInputElement>('email')
  const verification=element('verification')
  const chatHandoff=element<HTMLButtonElement>('chat-handoff')
  const params=new URLSearchParams(useQuery?window.location.search:'')
  let category=categoryButtons.find(button=>button.dataset.category===params.get('category'))?.dataset.category ?? 'general'
  let submitAfterVerification:MessageDraft|undefined
  let messageVerification=false
  let checkingCaptcha=false
  let chatTracked=false
  const chatButton=element<HTMLButtonElement>('show-chat')
  const history:ChatMessage[]=[]
  let messageSelected=params.get('tab')==='message'
  const transferred=useQuery&&messageSelected&&pendingHandoff?.href===location.pathname+location.search
    ?pendingHandoff:undefined
  if(transferred) pendingHandoff=undefined
  let token=transferred?.token ?? ''
  let widget:number|undefined
  let captchaScript:Promise<Captcha>|undefined
  let captchaConfig=transferred?.config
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
  function pauseMedia() {
    cancelCapture?.()
    for(const audio of app.querySelectorAll('audio')) audio.pause()
  }
  app.addEventListener('talia-close',pauseMedia,{signal:lifecycle.signal})
  window.addEventListener('pagehide',pauseMedia,{signal:lifecycle.signal})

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
  function syncContact(focus=false) {
    verification.hidden=!!api && (!!token || (messageSelected && !messageVerification))
    chatButton?.setAttribute('aria-pressed',String(!messageSelected))
    for(const button of categoryButtons)
      button.setAttribute('aria-pressed',String(messageSelected && button.dataset.category===category))
    element('chat-panel').hidden=messageSelected || !token
    if(messageForm) {
      element('message-panel').hidden=!messageSelected
      emailInput.required=category!=='general'
      element('email-label').textContent=emailInput.required?contactStatus.emailRequired:contactStatus.emailOptional
      element<HTMLTextAreaElement>('message').placeholder=contactStatus[category+'Hint'] ?? ''
    }
    if(!messageSelected && token && !chatTracked) {
      track('chat_unlocked')
      chatTracked=true
    }
    if(focus) {
      const target=messageSelected?'message':token?(voiceDraft?'send-chat':'question'):'verify'
      element(target)?.focus()
    }
  }

  function syncVoiceControls() {
    const canRecord=!!(captchaConfig?.voiceEnabled && navigator.mediaDevices?.getUserMedia && window.MediaRecorder && window.OfflineAudioContext)
    recordVoice.hidden=!canRecord || !!voiceDraft
    element('voice-note').hidden=!canRecord
  }

  function verificationError() {
    if(!verify.disabled || token || checkingCaptcha) return
    status.textContent=contactStatus.verificationError
    verify.disabled=false
  }

  async function startVerification() {
    if(!verify || verify.disabled || token) return
    verify.disabled=true
    status.textContent=contactStatus.verificationStart
    try {
      const config=captchaConfig ??= await fetchCaptchaConfig()
      const complete=async (challengeToken:string)=>{
        if(!verify.disabled || token || checkingCaptcha) return
        checkingCaptcha=true
        try {
          token=(await request('/api/session',{challengeToken})).token
        } catch {
          checkingCaptcha=false
          verificationError()
          return
        }
        checkingCaptcha=false
        const shouldSend=messageSelected && submitAfterVerification
        submitAfterVerification=undefined
        messageVerification=false
        status.textContent=''
        syncVoiceControls()
        syncContact(!shouldSend)
        if(shouldSend) await sendMessage(shouldSend)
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
  }
  verify?.addEventListener('click',()=>void startVerification())

  function clearSubmission() {
    submissionId=undefined
    submitAfterVerification=undefined
  }

  function selectPanel(message:boolean) {
    if(message) cancelCapture?.()
    else if(messageSelected) {
      submitAfterVerification=undefined
      messageVerification=false
    }
    messageSelected=message
    syncContact(true)
  }

  chatButton?.addEventListener('click',()=>selectPanel(false))
  for(const button of categoryButtons) button.addEventListener('click',()=>{
    if(messageFields.disabled) return
    if(category!==button.dataset.category) {
      category=button.dataset.category!
      clearSubmission()
      messageVerification=false
    }
    selectPanel(true)
  })
  chatHandoff.addEventListener('click',()=>{
    if(!handoff) {selectPanel(true);return}
    if(!token)return
    const transfer={href:handoff.href,token,config:captchaConfig}
    pendingHandoff=transfer
    window.setTimeout(()=>{if(pendingHandoff===transfer) pendingHandoff=undefined},30000)
    handoff.navigate()
  })
  if(transferred) syncVoiceControls()
  syncContact(!!transferred)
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
    chatTracked=false
    verify.disabled=false
    syncContact()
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
    chatHandoff.hidden=true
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
      chatHandoff.hidden=!result.suggestHandoff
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
      if(!element('chat-panel').hidden && document.activeElement===document.body) input.focus()
    }
  })
  async function sendMessage(draft:MessageDraft) {
    messageFields.disabled=true
    status.textContent=contactStatus.submitting
    try {
      await request('/api/messages',draft)
      status.textContent=''
      showToast('success',contactStatus.saved)
      track('message_submit_success')
      messageForm.reset()
      clearSubmission()
    } catch(error) {
      messageVerification=messageSelected
      if(sessionExpired(error)) {
        if(messageSelected) submitAfterVerification=draft
      } else {
        messageVerification=false
        status.textContent=''
        showToast('error',contactStatus.saveError)
      }
    } finally {messageFields.disabled=false}
  }

  messageForm?.addEventListener('input',clearSubmission)
  messageForm?.addEventListener('submit',event=>{
    event.preventDefault()
    if(!api || messageFields.disabled) return
    dismissToast()
    const values=new FormData(messageForm)
    const message=String(values.get('message')??'').trim()
    if(!message) {
      showToast('error',contactStatus.messageHint)
      element('message').focus()
      return
    }
    submissionId ??= crypto.randomUUID()
    const draft={category,message,email:emailInput.value.trim(),consent:values.get('consent')==='on',submissionId}
    if(token) {
      void sendMessage(draft)
      return
    }
    submitAfterVerification=draft
    messageVerification=true
    syncContact()
    void startVerification()
    status.focus()
    verification.scrollIntoView({block:'nearest'})
  })

  return ()=>{
    lifecycle.abort()
    pauseMedia()
    for(const audio of app.querySelectorAll('audio')) {
      if(audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src)
    }
  }
}
