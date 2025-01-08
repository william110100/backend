function saveBeforeInstallPromptEvent(evt) {
  let deferredInstallPrompt = evt;
  // installButton.removeAttribute('hidden');
  // deferredInstallPrompt.prompt();
  // evt.srcElement.setAttribute('hidden', true);
  deferredInstallPrompt.userChoice
    .then((choice) => {
      if (choice.outcome === 'accepted') {
        console.log('User accepted the A2HS prompt', choice);
      } else {
        console.log('User dismissed the A2HS prompt', choice);
      }
      deferredInstallPrompt = null;
    });
}
function logAppInstalled(evt) {
  console.log('CMS MS One NG app was installed.', evt);
}

window.addEventListener('appinstalled', logAppInstalled);
window.addEventListener('beforeinstallprompt', saveBeforeInstallPromptEvent);
