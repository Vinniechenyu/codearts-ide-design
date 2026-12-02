// Miniature interfaces used by task templates, published sites and extension recommendations.
function coverArt(scene) {
  const line = (width, tone = '') => `<i class="cv-line ${tone}" style="width:${width}%"></i>`;
  const lines = (...widths) => widths.map(w => line(w)).join('');
  const heading = label => `<b class="cv-heading">${label}</b>`;
  const badge = icon => `<span class="cv-badge">${ic(icon,20)}</span>`;
  const rows = icons => `<span class="cv-rows">${icons.map((icon,i) =>
    `<span>${ic(icon,12)}${line([68,50,59][i])}</span>`).join('')}</span>`;
  const columns = (left,right) => `<span class="cv-columns"><span>${left}</span><span>${right}</span></span>`;
  const bars = heights => `<span class="cv-bars">${heights.map(h=>`<i style="height:${h}%"></i>`).join('')}</span>`;
  const chart = '<span class="cv-chart"><i></i></span>';
  const list = '<span class="cv-outline"></span>';
  const code = '<span class="cv-code">'+line(38,'ink')+line(72,'accent')+line(53)+line(63,'ink')+'</span>';
  const swatches = '<span class="cv-swatches"><i></i><i></i><i></i><i></i></span>';
  const twins = (left,right) => columns(heading(left)+lines(81,62),heading(right)+line(85,'accent')+line(65));
  const browser = '<span class="cv-chrome"><i></i><i></i><i></i></span>';
  let tone, content;
  switch (scene) {
    case 'review': tone='coral'; content=heading('Code review')+code+badge('search'); break;
    case 'security': tone='lime'; content=heading('Security scan')+'<span class="cv-audit">'+line(63)+line(88,'risk')+line(47)+line(72)+'</span><span class="cv-scanner">'+ic('alert',18)+'</span>'; break;
    case 'refactor': tone='lilac'; content=heading('Refactor')+twins('Before','After'); break;
    case 'tests': tone='sky'; content=heading('Test suite')+rows(['check','check','code']); break;
    case 'commit': tone='lilac'; content=heading('Commit')+code+badge('check'); break;
    case 'checklist': tone='lime'; content=heading('Review checklist')+rows(['check','check','clock']); break;
    case 'guide': tone='coral'; content=heading('Skill guide')+columns(list,lines(79,96,61)); break;
    case 'topology': tone='coral'; content=heading('Services')+'<span class="cv-tree"><i>API</i><b></b><span><i></i><i></i><i></i></span></span>'; break;
    case 'sequence': tone='lime'; content=heading('Request trace')+'<span class="cv-sequence"><i></i><i></i><i></i><b></b><b></b><b></b></span>'; break;
    case 'entities': tone='lilac'; content=heading('Domain model')+'<span class="cv-entities"><i>Order</i><b></b><i>Item</i></span>'; break;
    case 'landing': tone='coral'; content=browser+heading('Launch')+line(54)+line(35,'accent')+'<span class="cv-hero"></span>'; break;
    case 'docs': tone='sky'; content=browser+heading('Components')+columns(list,code); break;
    case 'delivery': tone='lime'; content=heading('Delivery')+chart; break;
    case 'alerts': tone='lilac'; content=heading('On call')+rows(['alert','clock','check']); break;
    case 'analysis': tone='lilac'; content=heading('Analytics')+bars([30,55,43,69,87,77]); break;
    case 'slides': tone='coral'; content=heading('Presentation')+columns(list,bars([41,66,89])); break;
    case 'retro': tone='lime'; content=heading('Sprint review')+twins('Done','Next'); break;
    case 'design-system': tone='lilac'; content=heading('Aa')+swatches+line(69); break;
    case 'prototype': tone='lime'; content=browser+twins('Flow 01','Flow 02')+badge('chev'); break;
    case 'learning': tone='sky'; content=heading('Learning center')+rows(['play','doc','code']); break;
    case 'insights': tone='apricot'; content=heading('Insights')+columns(lines(86,94,62),bars([36,69,53,88])); break;
    case 'telemetry': tone='mint'; content=heading('Tokens')+chart; break;
    case 'planning': tone='lilac'; content=heading('Plan')+rows(['spark','list','check']); break;
    case 'dev-tools': tone='sky'; content=browser+heading('Terminal')+code; break;
    case 'generate': tone='lime'; content=heading('Generate')+twins('Input','Output'); break;
    case 'pipeline': tone='coral'; content=heading('Pipeline')+'<span class="cv-stages">'+['branch','code','check'].map(i=>ic(i,16)).join('')+'</span>'; break;
    case 'runtime': tone='lilac'; content=browser+heading('Runtime')+code; break;
    case 'collab': tone='mint'; content=heading('Team inbox')+'<span class="cv-bubbles"><i></i><i></i></span>'; break;
    case 'markdown': tone='sky'; content=browser+twins('MD','Preview'); break;
    case 'diff': tone='coral'; content=heading('Diff')+'<span class="cv-diff"><i>−</i><i>+</i></span>'; break;
    case 'table': tone='lime'; content=heading('Data table')+'<span class="cv-table"></span>'; break;
    default: return '';
  }
  return `<span class="micro-cover cv-${tone}" data-cover="${scene}" aria-hidden="true"><span class="cv-sheet"><span class="cv-content">${content}</span></span></span>`;
}
