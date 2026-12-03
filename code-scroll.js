/* Support legacy div/span snippets as well as pre/code, without changing text. */
(() => {
  'use strict';
  const selector = 'pre,code,.code,.mono,.inline-code,.codeblock,.code-block,.snippet,.code-snippet,.code-example,.terminal';
  const names = {js:'JS',javascript:'JS',jsx:'JSX',ts:'TS',typescript:'TS',tsx:'TSX',sh:'Bash',shell:'Command line',bash:'Bash',console:'Command line',terminal:'Command line',cmd:'Command line',powershell:'PowerShell',ps1:'PowerShell',css:'CSS',scss:'SCSS',html:'HTML',xml:'XML',json:'JSON',sql:'SQL',python:'Python',py:'Python',yaml:'YAML',yml:'YAML',text:'Text',txt:'Text',plaintext:'Text',markdown:'Markdown',md:'Markdown'};
  function language(node) {
    const code=node.querySelector('code');
    for (const el of [node,code].filter(Boolean)) {
      const hint=el.dataset.language || el.dataset.lang || (el.className.match(/(?:language|lang)-([\w]+)/i)||[])[1];
      if(hint) return names[hint.toLowerCase()] || hint;
    }
    const text=node.textContent.trim();
    const lines=text.split('\n').map(line=>line.trim()).filter(line=>line && !/^(?:#(?!\!)|\/\/)/.test(line));
    const main=lines.join('\n');
    if (/^#!.*(?:bash|\/sh)\b/.test(text)) return 'Bash';
    if (/\b(?:Get-ChildItem|Set-Location|Write-Host|Get-Content|New-Item|Remove-Item)\b|\$env:/.test(main)) return 'PowerShell';
    if (/^(?:\$\s*)?(?:npm|npx|pnpm|yarn|node|git|cd|mkdir|curl|aws|docker|tsc|pip|python|code)\s/m.test(main)) return 'Command line';
    if (/^(?:export\s+)?[A-Z][A-Z_\d]*\s*=.+/m.test(main) && !/\b(?:const|let|function)\b/.test(main)) return 'Environment / .env';
    if (/^(?:SELECT\b|CREATE\s+TABLE\b|INSERT\s+INTO\b|UPDATE\s+\w+\s+SET\b|ALTER\s+TABLE\b|DELETE\s+FROM\b)/im.test(main)) return 'SQL';
    try { if (/^[\[{]/.test(text)) { JSON.parse(text); return 'JSON'; } } catch {}
    if (/^\s*(?:<!doctype\s+html|<html\b|<head\b|<body\b)/i.test(text)) return 'HTML';
    if (/(?:^|\n)\s*(?:[.#][\w-]+|@media\b|:root\b|\w[\w .:#>\[\]="'-]*)\s*\{[^}]*[\w-]+\s*:\s*[^;{}]+[;}]/s.test(main) && !/\b(?:const|let|return|function|export)\b/.test(main)) return 'CSS';
    const typed=/\b(?:interface\s+\w+|type\s+\w+\s*=)|\b(?:const|let)\s+\w+\s*:\s*\w+|\b\w+\s*:\s*(?:string|number|boolean)(?:\[\])?\b/.test(main);
    const jsx=/<[A-Za-z][\w.]*(?:\s[^<>]*|)\s*\/?>|<>/.test(main) && /(?:className=|\{[^}]*\}|\breturn\b|\/>|<>)/.test(main);
    if(jsx) return typed?'TSX':'JSX';
    if(typed) return 'TS';
    if (/^\s*<\/?[a-z][^>]*>/im.test(main)) return 'HTML';
    if (/\b(?:const|let|var|function|import|export|await|console\.|useState\(|useEffect\()|=>/.test(main)) return 'JS';
    if (/^(?:def\s+\w+\(|from\s+\w+\s+import\s|print\()/m.test(main)) return 'Python';
    if (/^[\w./-]+\/\s*$|[├└]─/m.test(main)) return 'File structure';
    return 'Code / Text';
  }
  function addLabel(node) {
    // The TypeScript viewer already renders a caption from its Markdown fence.
    const figure=node.closest('figure');
    if (figure && figure.querySelector('figcaption')) return;
    const box=document.createElement('div');
    box.className='study-code-box';
    const header=document.createElement('div');
    header.className='study-code-language';
    header.textContent=language(node);
    node.before(box);
    box.append(header,node);
  }
  function enhance(node) {
    if (node.closest('.study-code-scroll') || node.querySelector('pre')) return;
    const style = getComputedStyle(node);
    // Inline terms such as useState within paragraphs should still wrap normally.
    if (node.tagName !== 'PRE' && !['block','inline-block','flex','grid'].includes(style.display)) return;
    // A figure around a pre is a container, not another scrolling surface.
    if (node.querySelector('figcaption,button,textarea,input')) return;
    addLabel(node);
    node.classList.add('study-code-scroll');
    node.tabIndex = 0;
    if (!node.hasAttribute('role')) node.setAttribute('role','region');
    if (!node.hasAttribute('aria-label')) node.setAttribute('aria-label','Code example; scroll left or right to read long lines');
    // Some legacy lessons set white-space on inline styles with !important.
    for (const element of [node,...node.querySelectorAll('code,span,b,strong,em,i,a')]) {
      element.style.setProperty('white-space',element === node ? 'pre' : 'inherit','important');
      element.style.setProperty('overflow-wrap','normal','important');
      element.style.setProperty('word-break','normal','important');
    }
    for (let parent=node.parentElement;parent && parent !== document.body;parent=parent.parentElement) parent.classList.add('study-code-container');
  }
  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches(selector)) enhance(root);
    root.querySelectorAll(selector).forEach(enhance);
  }
  scan(document.body);
  // React lesson changes and dynamically rendered examples use the same rules.
  new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(scan)))
    .observe(document.body,{childList:true,subtree:true});
  function setPrintMode(printing) {
    document.querySelectorAll('.study-code-scroll').forEach(block => {
      for (const element of [block,...block.querySelectorAll('code,span,b,strong,em,i,a')]) {
        element.style.setProperty('white-space',element === block ? (printing ? 'pre-wrap' : 'pre') : 'inherit','important');
        element.style.setProperty('overflow-wrap',printing ? 'anywhere' : 'normal','important');
      }
    });
  }
  window.addEventListener('beforeprint',() => setPrintMode(true));
  window.addEventListener('afterprint',() => setPrintMode(false));
})();
