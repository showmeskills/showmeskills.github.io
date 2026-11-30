import ContactBoot from './ContactBoot'
import assistant from '../i18n/contact-assistant.json'

const api=process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV==='development'?'http://127.0.0.1:8080':'')
export default function Contact({copy}) {
  const {contact,contactStatus}=copy
  return (<><div className="shell"><section className="page contact-page" id="contact-app" data-api={api} data-status-copy={JSON.stringify({...contactStatus,assistant:assistant.name})}>
  <h1>{contact.title}</h1>
  <p className="lead">{contact.intro}</p>
  <div className="gate" id="verification">
    <h2>{contact.verification}</h2>
    <p>{contact.verificationIntro}</p>
    {api ? <><button className="button" id="verify" type="button">{contact.verify} <i className="ph ph-arrow-right" aria-hidden="true"></i></button><div id="challenge"></div></> : <p>{contact.unavailable}<a className="text-link" href="https://github.com/showmeskills">GitHub</a>.</p>}
  </div>
  <p role="status" id="contact-status"></p>
  <div hidden id="contact-panel">
    <div className="switcher">
      <button type="button" className="secondary" id="show-chat" aria-pressed="true">{contact.askAI}</button>
      <button type="button" className="secondary" id="show-message" aria-pressed="false">{contact.leaveMessage}</button>
    </div>
    <section id="chat-panel" className="talia-phone" aria-labelledby="talia-name">
      <header className="talia-header">
        <span className="talia-avatar" aria-hidden="true">T</span>
        <div><h2 id="talia-name">{assistant.name}</h2><p>{contact.aiRepresentative}</p></div>
      </header>
      <div className="talia-conversation" id="talia-conversation">
        <div className="log" id="chat-log" role="log" aria-label={contact.conversation} tabIndex={0}>
          <p className="bubble assistant" lang="en"><strong>{assistant.name}</strong>{assistant.greeting}</p>
        </div>
        <p className="chat-feedback" id="chat-feedback" role="status"></p>
      </div>
      <form id="chat-form" className="talia-composer">
        <div className="talia-input">
          <div id="voice-draft" className="talia-voice-draft" hidden>
            <audio id="voice-preview" controls preload="metadata" aria-label={contact.voicePreview} />
            <button className="talia-control" id="discard-voice" type="button" aria-label={contact.discardVoice} title={contact.discardVoice}><i className="ph ph-trash" aria-hidden="true"></i></button>
          </div>
          <label className="visually-hidden" htmlFor="question">{contact.question}</label>
          <input id="question" name="question" required maxLength="1000" autoComplete="off" placeholder={contact.placeholder} />
          <button className="talia-control" id="record-voice" type="button" aria-label={contact.recordVoice} title={contact.recordVoice} aria-pressed="false" aria-describedby="voice-note" hidden><i className="ph ph-microphone" aria-hidden="true"></i></button>
          <button className="talia-control talia-send" id="send-chat" type="submit" aria-label={contact.send} title={contact.send}><i className="ph ph-paper-plane-tilt" aria-hidden="true"></i></button>
        </div>
        <p id="voice-status" className="talia-voice-status" role="status"></p>
        <p id="voice-note" className="talia-voice-note" hidden>{contact.voiceNote}</p>
      </form>
    </section>
    <section id="message-panel" className="contact-card" hidden><h2>{contact.leaveTitle}</h2>
      <form id="message-form">
        <label htmlFor="message">{contact.message}</label><textarea id="message" name="message" rows="4" required maxLength="2000"></textarea>
        <label htmlFor="email">{contact.email}</label><input id="email" name="email" type="email" autoComplete="email" maxLength="254" />
        <label className="consent"><input type="checkbox" name="consent" required /> {contact.consent}</label>
        <button className="button" type="submit">{contact.submit}</button>
      </form>
    </section>
  </div>
</section></div>

<ContactBoot /></>)
}
