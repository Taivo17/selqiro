// Synthetic transport for the unmodified reviewer component. No retry layer.
import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import {RedirectCaseReview} from '../../../src/features/advertising-observation/components/RedirectCaseReview';

const root = document.querySelector('main');
const scopeKey = root.dataset.scope;
async function request(path,body,signal) {
  const response = await fetch('/'+path,{
    method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',
    body:JSON.stringify(body),credentials:'omit',redirect:'error',signal,
  });
  if (!response.ok) throw Error('test_transport_failed');
  const reply = await response.json();
  if (reply.caseKey!==scopeKey || reply.operationId!==body.operationId) throw Error('wrong_case');
  return reply.value;
}
createRoot(root).render(createElement(RedirectCaseReview,{
  scopeKey,language:document.documentElement.lang,
  read:signal => request('read',{},signal),
  run:(action,signal,operationId) => request(action.kind,{action,operationId},signal),
  check:(selector,signal) => request('receipt',selector,signal),
}));
