// Driver-side adapter for observeTransition. Each dedicated origin is
// used for one redirect. The broker supplies a port, never the evidence.
import {once} from 'node:events';

function requireStep(ok) {
  if (!ok) throw Error('redirect_origin_evidence_invalid');
}

export async function redirectOrigin(child) {
  async function ask(message) {
    const pending=once(child,'message',{signal:AbortSignal.timeout(2500)});
    child.send(message);
    const [reply,handle]=await pending;
    requireStep(!handle);
    return reply;
  }
  requireStep(await ask('redirect')==='configured');
  let phase='ready', socket, notify, armedAt, expiresAt;
  return Object.freeze({
    watch(peer,callback) {
      requireStep(phase==='arming' && peer===socket && typeof callback==='function' && !notify);
      notify=callback;
      return ()=>{notify=undefined;};
    },
    async arm(peer,parent,capture) {
      requireStep(phase==='ready' && Number.isInteger(peer?.localPort) &&
        peer.localPort>=1024 && peer.localPort<=65535 && typeof capture==='function');
      armedAt=Date.now();
      expiresAt=parent?.expiresAt;
      requireStep(Number.isSafeInteger(parent?.issuedAt) && parent.issuedAt<=armedAt &&
        Number.isSafeInteger(expiresAt) && armedAt<expiresAt);
      phase='arming';
      socket=Object.freeze({localPort:peer.localPort});
      capture(socket,parent);
      requireStep(notify && await ask(socket)==='armed');
      phase='armed';
    },
    async confirm() {
      requireStep(phase==='armed' && notify);
      phase='consumed';
      const reply=await ask('witness');
      requireStep(reply && Object.keys(reply).length===4 && reply.localPort===socket.localPort &&
        reply.status===302 && reply.location==='/final' &&
        Number.isSafeInteger(reply.observedAt) && reply.observedAt>=armedAt &&
        reply.observedAt<=Date.now() && Date.now()<expiresAt);
      const {observedAt,status,location}=reply;
      notify(Object.freeze({observedAt,status,location}));
      notify=undefined;
    },
  });
}
