// Privacy-first, zero-cookie one-line beacon:
//   <script defer src="https://portal.websiterental.co.nz/b.js" data-site="websiterental"></script>
// Counts page views, referring hosts, and taps on tel:/sms:/mailto: links and form submits.
// Respects Do Not Track and Global Privacy Control. No cookies, IPs, or personal identifiers.
export const BEACON = `(function(){
var s=document.currentScript,id=s&&s.getAttribute('data-site');
if(!id||navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
var u=s.src.replace(/\\/b\\.js.*$/,'/hit');
function send(t){try{var d=JSON.stringify({s:id,t:t,p:location.pathname,r:t==='view'?document.referrer:''});
if(navigator.sendBeacon)navigator.sendBeacon(u,new Blob([d],{type:'text/plain'}));
else fetch(u,{method:'POST',body:d,keepalive:true,mode:'no-cors'});}catch(e){}}
send('view');
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;
var h=(a.getAttribute('href')||'').toLowerCase();
if(h.indexOf('tel:')===0)send('call');else if(h.indexOf('sms:')===0)send('sms');else if(h.indexOf('mailto:')===0)send('email');},true);
document.addEventListener('submit',function(){send('form');},true);
})();
`;
