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
    <section id="chat-panel" className="contact-card"><h2>{assistant.name} · {contact.aiRepresentative}</h2>
      <p className="muted">{contact.aiIntro}</p>
      <div className="log" id="chat-log" role="log" aria-label={contact.conversation}>
        <p className="bubble assistant" lang="en"><strong>{assistant.name}</strong>{assistant.greeting}</p>
      </div>
      <p className="chat-feedback" id="chat-feedback" role="status"></p>
      <form id="chat-form"><label htmlFor="question">{contact.question}</label><div className="form-row"><input id="question" name="question" required maxLength="1000" autoComplete="off" placeholder={contact.placeholder} /><button className="button" type="submit">{contact.send} <i className="ph ph-arrow-right" aria-hidden="true"></i></button></div></form>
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
