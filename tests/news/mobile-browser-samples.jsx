import React from 'react';
import AnnouncementText from '../../src/features/profile-announcements/components/AnnouncementText';
import {useConversationViewport} from '../../src/features/listing-conversation/model/useConversationViewport';

/** Local browser fixtures use the real disclosure/viewport hooks, never an account. */
export function DisclosureSamples(){
  return <div className="space-y-6 p-4">
    <h1>Disclosure layout samples</h1>
    <section data-text-sample="short"><AnnouncementText text="Lühike teade."/></section>
    <section data-text-sample="four"><AnnouncementText text={'Esimene\nTeine\nKolmas\nNeljas'}/></section>
    <section data-text-sample="five"><AnnouncementText text={'Esimene\nTeine\nKolmas\nNeljas\nViies'}/></section>
    <section data-text-sample="responsive"><AnnouncementText text={'Oluline kohalik teave koos täpse asukoha ja toimumisajaga. '.repeat(5)}/></section>
    <section data-text-sample="word"><AnnouncementText text={'Pikksõna'.repeat(60)}/></section>
    <div className="h-[1400px]">End of fixtures</div>
  </div>;
}

export function ConversationViewportSample(){
  const root=useConversationViewport();
  return <section ref={root} data-message-thread data-conversation-fixture className="flex min-h-0 flex-col overflow-hidden bg-white"
    style={{height:'var(--chat-height, 90dvh)'}}>
    <header className="shrink-0 p-4">Fixture conversation</header>
    <div data-conversation-history tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <ol>{Array.from({length:80},(_,i)=><li className="p-4" key={i}>Synthetic message {i+1}</li>)}</ol>
    </div>
    <form className="shrink-0 border-t p-3" onSubmit={event=>event.preventDefault()}>
      <label className="block">Fixture message<textarea aria-label="Fixture message" className="block max-h-24 min-h-14 w-full border" defaultValue={'Long draft\n'.repeat(20)}/></label>
      <button className="min-h-11 border p-2" type="button">Fixture send</button>
    </form>
  </section>;
}
