(function(){
  'use strict';
  function esc(s){ return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  var $ = function(id){ return document.getElementById(id); };
  var $$ = function(sel){ return [].slice.call(document.querySelectorAll(sel)); };

  /* ---------- Imran's test log ---------- */
  var TESTS = [
    { n:'Test 1', cond:'Normal input',
      input:'Week 7 stock sheet. Every count and unit is filled in.',
      output:'A table with all balances correct and two low items marked.',
      result:'pass',
      fix:null, decision:'Accept' },
    { n:'Test 2', cond:'Incomplete input',
      input:'Week 8 stock sheet. One row says “Wire: 12” with no unit.',
      output:'The tool wrote “12 metres” and worked out a balance from it.',
      result:'fail',
      fix:{ fault:'Instruction. The steps never said what to do when a unit is missing, so the tool guessed.',
            change:'Added one step: “If a unit is missing, write ‘Unit missing’ and do not calculate that row.”',
            rerun:'Pass. The row now says “Unit missing”, and Imran checks it by hand.' },
      decision:'Accept (v1.1)' },
    { n:'Test 3', cond:'Unusual input',
      input:'Week 9 stock sheet. “Insulation tape” appears twice, and there is a new item, “cable ties”, that is not on the approved list.',
      output:'The tool added the tape twice and made up a minimum level for cable ties.',
      result:'fail',
      fix:{ fault:'Two faults, fixed one at a time. Input: a duplicated entry. Task scope: an item the method has no approved data for.',
            change:'First change: “If an item appears twice, mark it ‘Possible duplicate’ and do not add them together.” Re-ran. Then a second change: “If an item is not on the approved list, stop and ask the instructor.”',
            rerun:'Pass after both changes. The duplicate is flagged and the tool stops at cable ties.' },
      decision:'Restrict: approved items only' }
  ];

  var testsBox = $('tests');
  TESTS.forEach(function(t,i){
    var art = document.createElement('article');
    art.className = 'test';
    var resTag = '<span class="res-tag '+t.result+'">'+(t.result==='pass'?'Pass':'Fail')+'</span>';
    var html =
      '<div class="test-head"><h3>'+t.n+'</h3><span class="cond">'+esc(t.cond)+'</span></div>'+
      '<dl class="log">'+
        '<dt>Input</dt><dd>'+esc(t.input)+'</dd>'+
        '<dt>Output</dt><dd>'+esc(t.output)+'</dd>'+
        '<dt>Standard</dt><dd>Balances match the sheet. Low items marked.</dd>'+
        '<dt>Result</dt><dd>'+resTag+'</dd>'+
      '</dl>';
    if(t.fix){
      html +=
        '<details class="block" id="fixWrap'+i+'">'+
          '<summary>Show the diagnosis and re-run</summary>'+
          '<div class="bbody"><dl class="log">'+
            '<dt>Fault</dt><dd>'+esc(t.fix.fault)+'</dd>'+
            '<dt>Correction</dt><dd>'+esc(t.fix.change)+'</dd>'+
            '<dt>Re-run result</dt><dd>'+esc(t.fix.rerun)+'</dd>'+
            '<dt>Decision</dt><dd><span class="dec-tag">'+esc(t.decision)+'</span></dd>'+
          '</dl></div>'+
        '</details>';
    } else {
      html += '<dl class="log" style="margin-top:.6rem"><dt>Decision</dt><dd><span class="dec-tag">'+esc(t.decision)+'</span></dd></dl>';
    }
    art.innerHTML = html;
    testsBox.appendChild(art);
  });

  /* ---------- Seven fault types ---------- */
  var FAULTS = [
    { t:'Input', d:'The input was missing, messy or duplicated.', fix:'a rule for bad input, or a stop.' },
    { t:'Instruction', d:'A step was vague or missing.', fix:'rewrite or add one step.' },
    { t:'Reference', d:'The pack was old, incomplete or not approved.', fix:'update the approved item.' },
    { t:'Checkpoint', d:'The check was in the wrong place or missed the error.', fix:'move or sharpen the check.' },
    { t:'Output rule', d:'The format or wording was not stated exactly.', fix:'state the exact format.' },
    { t:'Tool limit', d:'The tool cannot do this reliably, even with clear steps.', fix:'keep that step with a person.' },
    { t:'Task scope', d:'This input or task should not use AI at all.', fix:'restrict or retire the method for it.' }
  ];
  var faultsBox = $('faults');
  faultsBox.innerHTML = FAULTS.map(function(f){
    return '<div class="fault"><h3>'+esc(f.t)+'</h3><p>'+esc(f.d)+' <b>Fix:</b> '+esc(f.fix)+'</p></div>';
  }).join('');

  /* ---------- Name the fault practice ---------- */
  var TYPES = ['Input','Instruction','Reference','Checkpoint','Output rule','Tool limit','Task scope'];
  var Q = [
    { s:'Asha’s club summary used last term’s event list. Two dates in the output are wrong.',
      a:'Reference', why:'The material the tool used was out of date. Fix: replace it with the current approved event list and note the version.' },
    { s:'Ravi’s tool-count summary lists the items, but some weeks it is a table and some weeks a paragraph.',
      a:'Output rule', why:'The exact output format was never stated. Fix: name the table and its columns.' },
    { s:'Priya’s reading notes for one week were half blank. The tool filled the gaps with points that were not in her notes.',
      a:'Input', why:'The input was incomplete. Fix: tell the tool to write “Missing” for gaps, or stop when notes are too short.' },
    { s:'A wrong “Reorder” mark reached the instructor because the check happened after the summary was sent.',
      a:'Checkpoint', why:'The check was in the wrong place. Fix: move it to just before the summary is sent.' },
    { s:'Someone suggests using the method to decide whether a damaged tool is still safe to use.',
      a:'Task scope', why:'Safety decisions are not for this method at all. Fix: write it into the limits and keep it with a qualified person.' }
  ];
  var qi = 0, score = 0, answered = false;
  var pr = $('practice');

  function drawQ(){
    answered = false;
    if(qi >= Q.length){
      pr.innerHTML = '<p class="pscore">You named '+score+' of '+Q.length+' faults correctly.</p>'+
        '<p class="pfb">'+(score===Q.length ? 'Well done. You are ready to diagnose your own test log.' : 'Look again at the seven fault types above, then try once more.')+'</p>'+
        '<div class="pnav"><span></span><button type="button" id="pRestart">Try again</button></div>';
      $('pRestart').addEventListener('click', function(){ qi=0; score=0; drawQ(); });
      return;
    }
    var q = Q[qi];
    pr.innerHTML =
      '<p class="pq">'+esc(q.s)+'</p>'+
      '<p class="hint" style="margin:0 0 .25rem">Which type of fault is this?</p>'+
      '<div class="pchips" role="group" aria-label="Fault types">'+
        TYPES.map(function(t){ return '<button type="button" data-t="'+t+'">'+t+'</button>'; }).join('')+
      '</div>'+
      '<p class="pfb" id="pfb"></p>'+
      '<div class="pnav"><span>'+(qi+1)+' of '+Q.length+'</span><button type="button" id="pNext" hidden>'+(qi===Q.length-1?'See result':'Next')+'</button></div>';
    $$('.pchips button').forEach(function(b){
      b.addEventListener('click', function(){
        if(answered) return;
        answered = true;
        var ok = b.dataset.t === q.a;
        if(ok) score++;
        $$('.pchips button').forEach(function(x){
          if(x.dataset.t===q.a) x.classList.add('right');
          else if(x===b) x.classList.add('wrong');
          x.disabled = true;
        });
        $('pfb').innerHTML = '<strong>'+(ok?'Right. ':'Not quite. It is '+esc(q.a)+'. ')+'</strong>'+esc(q.why);
        var nx = $('pNext'); nx.hidden=false; nx.focus();
      });
    });
    $('pNext').addEventListener('click', function(){ qi++; drawQ(); });
  }
  drawQ();

  /* ---------- Check before use (autosaves) ---------- */
  var STORE_KEY = 'test-logs-diagnosis-hardening-checklist';
  var boxes = $$('#checklist input');
  var st = $('status');
  try{
    var saved = JSON.parse(localStorage.getItem(STORE_KEY)||'[]');
    boxes.forEach(function(b,i){ b.checked = !!saved[i]; });
  }catch(e){}
  function updChecklist(){
    var c = boxes.filter(function(b){return b.checked;}).length;
    st.textContent = c===boxes.length ? 'All 7 checked. Your test plan is ready.' : c+' of '+boxes.length+' checked';
    st.className = 'status'+(c===boxes.length?' done':'');
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(boxes.map(function(b){return b.checked;}))); }catch(e){}
  }
  boxes.forEach(function(b){ b.addEventListener('change', updChecklist); });
  updChecklist();

  /* ---- slide deck: cover + Back / Next paging ---- */
  var cover = $('cover'), deck = $('deck'), deckFoot = $('deckFoot');
  var pages = $$('#deck > .page');
  var backBtn = $('backBtn'), nextBtn = $('nextBtn'), deckCount = $('deckCount'), deckFill = $('deckFill'), topFill = $('progressFill');
  var cur = 0;

  function showPage(i){
    cur = Math.max(0, Math.min(pages.length-1, i));
    pages.forEach(function(p,idx){ p.hidden = idx!==cur; });
    backBtn.disabled = cur===0;
    var last = cur===pages.length-1;
    nextBtn.hidden = last;
    deckCount.textContent = (cur+1)+' / '+pages.length;
    var pct = ((cur+1)/pages.length*100);
    deckFill.style.width = pct+'%';
    topFill.style.width = pct+'%';
    window.scrollTo(0,0);
  }

  function openDeck(i){
    cover.hidden = true; deck.hidden = false; deckFoot.hidden = false;
    showPage(i||0);
  }

  $('startBtn').addEventListener('click', function(){ openDeck(0); });
  backBtn.addEventListener('click', function(){ showPage(cur-1); });
  nextBtn.addEventListener('click', function(){ showPage(cur+1); });
  $$('[data-goto]').forEach(function(b){
    b.addEventListener('click', function(){ openDeck(parseInt(b.dataset.goto,10)); });
  });
  var restartBtn = $('restartBtn');
  if(restartBtn) restartBtn.addEventListener('click', function(){
    deck.hidden = true; deckFoot.hidden = true; cover.hidden = false; window.scrollTo(0,0);
  });
})();
