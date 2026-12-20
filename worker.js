// Opens the local editor. Does not read the current tab or request a website.
chrome.action.onClicked.addListener(()=>chrome.tabs.create({url:chrome.runtime.getURL('editor.html')}));
