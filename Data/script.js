let masterCategories = [];
let masterGranthas = [];
let navFlattened = [];
let currentIndex = -1;
let currentUser = null;
let authToken = null;
let authMode = 'login';

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;'
    }[ch]));
}

function getEnglishSlug(saStr) {
    const chars = {
        'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ॠ':'rii','ऌ':'li','ए':'e','ऐ':'ai','ओ':'o','औ':'au',
        'क':'ka','ख':'kha','ग':'ga','घ':'gha','ङ':'nga','च':'cha','छ':'chha','ज':'ja','झ':'jha','ञ':'nya',
        'ट':'ta','ठ':'tha','ड':'da','ढ':'dha','ण':'na','त':'ta','थ':'tha','द':'da','ध':'dha','न':'na',
        'प':'pa','फ':'pha','ब':'ba','भ':'bha','म':'ma','य':'ya','र':'ra','ल':'la','व':'va','श':'sha','ष':'sha','स':'sa','ह':'ha',
        'ा':'a','ि':'i','ी':'ee','ु':'u','ू':'oo','ृ':'ri','ॄ':'rii','े':'e','ै':'ai','ो':'o','ौ':'au','ं':'m','ः':'h','ँ':'m','्':''
    };
    let str = "";
    for (const ch of String(saStr || "")) {
        if (chars[ch] !== undefined) {
            if (ch === '्') {
                if (str.endsWith('a')) str = str.slice(0, -1);
            } else if (['ा','ि','ी','ु','ू','ृ','ॄ','े','ै','ो','ौ'].includes(ch)) {
                if (str.endsWith('a')) str = str.slice(0, -1);
                str += chars[ch];
            } else str += chars[ch];
        } else str += ch;
    }
    const slug = str.replace(/[^a-z0-9]/gi, '').toLowerCase();
    return slug || 'item_' + Date.now();
}

window.addEventListener('load', fetchAllData);

async function apiFetch(url, options = {}) {
    const headers = new Headers(options.headers || {});
    if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json; charset=utf-8');
    if (authToken) headers.set('X-Auth-Token', authToken);
    const response = await fetch(url, {...options, headers});
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(data.message || `HTTP ${response.status}`);
    return data;
}

async function fetchAllData() {
    try {
        const data = await apiFetch('/api/data');
        masterCategories = Array.isArray(data.categories) ? data.categories : [];
        masterGranthas = Array.isArray(data.granthas) ? data.granthas : [];
        buildTreeAndScope();
        updateDatalists();
        if (currentIndex >= navFlattened.length) currentIndex = navFlattened.length - 1;
        if (currentIndex >= 0) showContent(currentIndex);
        else {
            $('text-display').style.display = 'none';
            $('home-intro').style.display = 'block';
        }
    } catch (err) {
        console.error(err);
        alert("डेटा लोड् कर्तुं न शक्यते। सर्वरः चालितः अस्ति वा?\n" + err.message);
    }
}

function getCategoryNameSa(catId) {
    const cat = masterCategories.find(c => c.id === catId);
    return cat ? cat.name_sa : catId;
}

function buildTreeAndScope() {
    const treeRoot = $('treeView');
    const scopeSelect = $('searchScope');
    treeRoot.innerHTML = '';
    scopeSelect.innerHTML = '<option value="all">सर्वे विभागाः (All)</option>';
    navFlattened = [];

    masterCategories.forEach(catObj => {
        const catId = catObj.id;
        const catNameSa = catObj.name_sa;

        const opt = document.createElement('option');
        opt.value = catId;
        opt.textContent = catNameSa;
        scopeSelect.appendChild(opt);

        const cDet = document.createElement('details');
        const cSummary = document.createElement('summary');
        cSummary.textContent = catNameSa;
        cDet.appendChild(cSummary);
        const cUl = document.createElement('ul');

        masterGranthas.filter(g => g.category_id === catId).forEach(g => {
            const gDet = document.createElement('details');
            const gSummary = document.createElement('summary');
            gSummary.textContent = g.name_sa || 'अनामग्रन्थः';
            gDet.appendChild(gSummary);
            const gUl = document.createElement('ul');
            const levelMap = {"": gUl};

            (Array.isArray(g.nodes) ? g.nodes : []).forEach((node, nIdx) => {
                const pathArr = Array.isArray(node.path) ? node.path : [];
                let currentUl = gUl;
                let pathKey = "";

                for (let i = 0; i < Math.max(0, pathArr.length - 1); i++) {
                    pathKey += pathArr[i] + "|||";
                    if (!levelMap[pathKey]) {
                        const det = document.createElement('details');
                        const summary = document.createElement('summary');
                        summary.textContent = pathArr[i];
                        det.appendChild(summary);
                        const nUl = document.createElement('ul');
                        det.appendChild(nUl);
                        currentUl.appendChild(det);
                        levelMap[pathKey] = nUl;
                    }
                    currentUl = levelMap[pathKey];
                }

                const leafName = pathArr.length ? pathArr[pathArr.length - 1] : "पाठः (Root)";
                const globalIndex = navFlattened.length;
                navFlattened.push({categoryId: catId, grantha: g, node, nodeIndex: nIdx});

                const li = document.createElement('li');
                li.className = "search-item";
                li.dataset.category = catId;
                li.dataset.search = buildSearchText(catNameSa, g.name_sa, pathArr, node.sections);
                const span = document.createElement('span');
                span.className = "file";
                span.textContent = leafName;
                span.tabIndex = 0;
                span.addEventListener('click', () => showContent(globalIndex));
                span.addEventListener('keydown', e => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showContent(globalIndex); }
                });
                li.appendChild(span);
                currentUl.appendChild(li);
            });

            gDet.appendChild(gUl);
            cUl.appendChild(gDet);
        });

        cDet.appendChild(cUl);
        treeRoot.appendChild(cDet);
    });
    filterTree();
}

function buildSearchText(cat, grantha, path, sections) {
    const sectionText = (sections || []).flatMap(s => [s.heading || '', s.text || '']).join(' ');
    return [cat, grantha, ...(path || []), sectionText].join(' ').toLocaleLowerCase();
}

function showContent(index) {
    if (index < 0 || index >= navFlattened.length) return;
    currentIndex = index;
    const item = navFlattened[index];
    const node = item.node || {};

    $('home-intro').style.display = 'none';
    $('category-editor').style.display = 'none';
    $('text-display').style.display = 'block';
    $('inline-editor').style.display = 'none';

    const path = Array.isArray(node.path) ? node.path : [];
    const bcParts = [getCategoryNameSa(item.categoryId), item.grantha.name_sa, ...path.slice(0, -1)];
    $('breadcrumb').textContent = bcParts.join(' › ');
    $('display-title').textContent = path.length ? path[path.length - 1] : "पाठः";

    const viewContainer = $('dynamic-sections-view');
    viewContainer.innerHTML = '';
    const sections = Array.isArray(node.sections) ? node.sections : [];
    if (!sections.length) {
        const empty = document.createElement('p');
        empty.className = 'empty-state';
        empty.textContent = 'अत्र पाठः उपलब्धः नास्ति।';
        viewContainer.appendChild(empty);
    } else {
        sections.forEach(sec => {
            const div = document.createElement('div');
            div.className = 'section-box';
            const h = document.createElement('h3');
            h.className = 'section-heading';
            h.textContent = sec.heading || 'पाठांशः';
            const body = document.createElement('div');
            body.className = 'section-text';
            body.textContent = sec.text || '';
            div.append(h, body);
            viewContainer.appendChild(div);
        });
    }

    $('prevBtn').disabled = currentIndex === 0;
    $('nextBtn').disabled = currentIndex === navFlattened.length - 1;
    document.querySelectorAll('.file.active').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`.file`);
    // Mark the actual active item without relying on generated HTML.
    document.querySelectorAll('.file').forEach(el => {
        if (el.parentElement && el.parentElement.classList.contains('search-item')) {
            const idx = Array.from(document.querySelectorAll('.search-item')).indexOf(el.parentElement);
            if (idx >= 0) {
                const nodeIndex = navFlattened.findIndex(x => x.node === item.node);
                if (idx === nodeIndex) el.classList.add('active');
            }
        }
    });
}

function navigate(step) {
    const newIndex = currentIndex + step;
    if (newIndex >= 0 && newIndex < navFlattened.length) showContent(newIndex);
}

function filterTree() {
    const input = ($('searchBox').value || '').trim().toLocaleLowerCase();
    const scope = $('searchScope').value;
    document.querySelectorAll('.search-item').forEach(li => {
        const itemCat = li.dataset.category;
        const text = li.dataset.search || '';
        const visible = (scope === 'all' || itemCat === scope) && (!input || text.includes(input));
        li.style.display = visible ? '' : 'none';
        if (visible && input) {
            let details = li.closest('details');
            while (details) {
                details.open = true;
                details = details.parentElement?.closest('details');
            }
        }
    });
}

function toggleLoginBox() {
    const box = $('loginBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
}

function switchAuthMode(mode) {
    authMode = mode;
    $('authTitle').textContent =
        mode === 'login' ? 'प्रवेशः (Login)' :
        mode === 'register' ? 'पञ्जीकरणम् (Register)' : 'गुप्तशब्द-परिवर्तनम् (Reset Password)';
    $('email').style.display = mode === 'login' ? 'none' : 'block';
    $('pwd').placeholder = mode === 'reset' ? 'नूतनः गुप्तशब्दः (New Password)' : 'गुप्तशब्दः (Password)';
}

async function processAuth() {
    const payload = {
        action: authMode,
        uid: $('uid').value.trim(),
        pwd: $('pwd').value,
        email: $('email').value.trim()
    };
    if (!payload.uid || !payload.pwd || (authMode !== 'login' && !payload.email)) {
        alert("आवश्यकानि क्षेत्राणि पूरयतु।");
        return;
    }
    try {
        const data = await apiFetch('/api/auth', {method:'POST', body:JSON.stringify(payload)});
        alert(data.message);
        if (data.success) {
            currentUser = payload.uid;
            authToken = data.token || null;
            $('loginBox').style.display = 'none';
            $('loginToggleBtn').style.display = 'none';
            $('userPanel').style.display = 'flex';
            $('editCurrentBtn').style.display = 'inline-block';
            $('welcomeMsg').textContent = "Editor: " + currentUser;
            if (authMode === 'register') {
                $('pwd').value = '';
                $('email').value = '';
            }
        }
    } catch (err) { alert(err.message); }
}

function logout() {
    currentUser = null;
    authToken = null;
    $('loginToggleBtn').style.display = 'inline-block';
    $('userPanel').style.display = 'none';
    $('editCurrentBtn').style.display = 'none';
    closeInlineForm();
}

function updateDatalists() {
    const catSelect = $('form-category');
    catSelect.innerHTML = '';
    masterCategories.forEach(c => {
        const option = document.createElement('option');
        option.value = c.id;
        option.textContent = c.name_sa;
        catSelect.appendChild(option);
    });
    const dSaList = $('darshana-sa-list');
    dSaList.innerHTML = '';
    masterGranthas.forEach(g => {
        const option = document.createElement('option');
        option.value = g.name_sa;
        dSaList.appendChild(option);
    });
}

function openCategoryForm() {
    if (!currentUser) return alert("सम्पादनाय प्रवेशः आवश्यकः।");
    $('inline-editor').style.display = 'none';
    $('text-display').style.display = 'none';
    $('home-intro').style.display = 'none';
    $('category-editor').style.display = 'block';
    $('new-cat-name').focus();
}

async function saveNewCategory() {
    const catSa = $('new-cat-name').value.trim();
    if (!catSa) return alert("विभागस्य नाम आवश्यकम्।");
    try {
        const res = await apiFetch('/api/add_category', {method:'POST', body:JSON.stringify({id:getEnglishSlug(catSa), name_sa:catSa})});
        alert(res.message);
        if (res.success) {
            $('new-cat-name').value = '';
            $('category-editor').style.display = 'none';
            await fetchAllData();
        }
    } catch (err) { alert(err.message); }
}

function renderStructureManager(grantha) {
    const box = $('structure-manager'); box.innerHTML='';
    const nodes = Array.isArray(grantha?.nodes) ? grantha.nodes : [];
    if (!nodes.length) { const p=document.createElement('p'); p.className='empty-state'; p.textContent='ಇನ್ನೂ ಯಾವುದೇ ಹಂತ ಇಲ್ಲ. “ಹೊಸ ಹಂತ” ಮೂಲಕ ಸೇರಿಸಿ.'; box.appendChild(p); return; }
    nodes.forEach((node, idx) => {
        const row=document.createElement('div'); row.className='structure-row';
        const label=document.createElement('span'); label.className='path-label'; label.textContent=(node.path||[]).length ? node.path.join(' › ') : 'ಮೂಲ ಹಂತ (Root)';
        const actions=document.createElement('div'); actions.className='path-actions';
        const edit=document.createElement('button'); edit.className='btn btn-edit'; edit.type='button'; edit.textContent='Edit';
        edit.onclick=()=>{ const i=navFlattened.findIndex(x=>x.grantha.id===grantha.id && x.nodeIndex===idx && x.categoryId===grantha.category_id); if(i>=0){currentIndex=i; openInlineForm('edit');} };
        const child=document.createElement('button'); child.className='btn btn-primary'; child.type='button'; child.textContent='+ ಉಪಹಂತ';
        child.onclick=()=>{ $('form-mode').value='add'; $('dynamic-path-container').innerHTML=''; (node.path||[]).forEach(v=>addPathLevel(v)); addPathLevel(''); $('dynamic-sections-container').innerHTML=''; $('formHeader').textContent='ಹೊಸ ಉಪಹಂತ (Add Child)'; };
        const del=document.createElement('button'); del.className='btn btn-logout'; del.type='button'; del.textContent='ಅಳಿಸಿ';
        del.onclick=()=>deleteNodeByPath(grantha.category_id, grantha.id, node.path||[]);
        actions.append(edit,child,del); row.append(label,actions); box.appendChild(row);
    });
}

function addPathLevel(val = '') {
    const container=$('dynamic-path-container'); const div=document.createElement('div'); div.className='path-level-box';
    const input=document.createElement('input'); input.type='text'; input.className='input-field path-level-input'; input.placeholder='ಹಂತದ ಹೆಸರು: ಅಧ್ಯಾಯ / ಉಪಅಧ್ಯಾಯ / ವಿಭಾಗ / ಸೂತ್ರ...'; input.value=val;
    const button=document.createElement('button'); button.type='button'; button.className='btn btn-logout'; button.textContent='X'; button.title='ಈ ಹಂತವನ್ನು ತೆಗೆದುಹಾಕಿ'; button.onclick=()=>div.remove();
    div.append(input,button); container.appendChild(div);
}

function addDynamicSection(headingVal = '', textVal = '') {
    const container = $('dynamic-sections-container');
    const div = document.createElement('div');
    div.className = 'editor-section-card';

    const heading = document.createElement('input');
    heading.type = 'text';
    heading.className = 'input-field sec-heading';
    heading.placeholder = 'शीर्षकम् (Heading)...';
    heading.value = headingVal;

    const text = document.createElement('textarea');
    text.className = 'input-field sec-text';
    text.rows = 5;
    text.placeholder = 'पाठः (Text)...';
    text.value = textVal;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn btn-logout section-remove';
    remove.textContent = 'X Remove';
    remove.addEventListener('click', () => div.remove());

    div.append(heading, text, remove);
    container.appendChild(div);
}

function openInlineForm(mode) {
    if (!currentUser) return alert("सम्पादनाय प्रवेशः आवश्यकः।");
    $('home-intro').style.display = 'none';
    $('text-display').style.display = 'none';
    $('category-editor').style.display = 'none';
    $('inline-editor').style.display = 'block';
    $('form-mode').value = mode;

    $('dynamic-path-container').innerHTML = '';
    $('dynamic-sections-container').innerHTML = '';
    $('structure-manager').innerHTML = '';
    $('danger-zone').style.display = 'none';

    if (mode === 'add') {
        $('formHeader').textContent = "नूतनपाठं योजयतु (Add New)";
        $('form-category').value = masterCategories[0]?.id || '';
        $('form-darshana-sa').value = '';
        $('form-original-grantha-id').value = '';
        $('form-original-category-id').value = '';
        $('form-original-node-index').value = '-1';
        addPathLevel('');
        // Content fields are optional; user can add zero or more custom fields.
    } else {
        if (currentIndex < 0 || !navFlattened[currentIndex]) return closeInlineForm();
        $('formHeader').textContent = "पाठं सम्पाद्यताम् (Edit)";
        const item = navFlattened[currentIndex];
        const node = item.node || {};
        renderStructureManager(item.grantha);
        $('danger-zone').style.display = 'block';
        $('form-category').value = item.categoryId;
        $('form-darshana-sa').value = item.grantha.name_sa || '';
        $('form-original-grantha-id').value = item.grantha.id || '';
        $('form-original-category-id').value = item.categoryId;
        $('form-original-node-index').value = String(item.nodeIndex);

        const path = Array.isArray(node.path) ? node.path : [];
        (path.length ? path : ['']).forEach(p => addPathLevel(p));
        const sections = Array.isArray(node.sections) ? node.sections : [];
        sections.forEach(s => addDynamicSection(s.heading || '', s.text || ''));
    }
    $('inline-editor').scrollIntoView({behavior:'smooth', block:'start'});
}

function closeInlineForm() {
    $('inline-editor').style.display = 'none';
    $('category-editor').style.display = 'none';
    if (currentIndex !== -1 && navFlattened[currentIndex]) $('text-display').style.display = 'block';
    else $('home-intro').style.display = 'block';
}

async function deleteNodeByPath(categoryId, granthaId, path) {
    if (!currentUser) return alert('सम्पादनाय प्रवेशः आवश्यकः।');
    const label=(path||[]).length ? path.join(' › ') : 'Root';
    if (!confirm(`“${label}” ಮತ್ತು ಅದರ ಕೆಳಗಿನ ಉಪಹಂತಗಳನ್ನು ಅಳಿಸಬೇಕೇ?`)) return;
    try { const res=await apiFetch('/api/delete_node',{method:'POST',body:JSON.stringify({category_id:categoryId,id:granthaId,path:path||[]})}); alert(res.message); if(res.success){currentIndex=-1;closeInlineForm();await fetchAllData();} } catch(err){alert(err.message);}
}

async function deleteCurrentNode(){ if(currentIndex<0||!navFlattened[currentIndex]) return; const item=navFlattened[currentIndex]; await deleteNodeByPath(item.categoryId,item.grantha.id,item.node?.path||[]); }

async function deleteCurrentGrantha(){
    if(!currentUser||currentIndex<0||!navFlattened[currentIndex]) return; const item=navFlattened[currentIndex];
    if(!confirm(`“${item.grantha.name_sa}” ಸಂಪೂರ್ಣ ಗ್ರಂಥವನ್ನು ಅಳಿಸಬೇಕೇ? ಈ ಕ್ರಿಯೆಯನ್ನು ಹಿಂತಿರುಗಿಸಲಾಗುವುದಿಲ್ಲ.`)) return;
    try { const res=await apiFetch('/api/delete_grantha',{method:'POST',body:JSON.stringify({category_id:item.categoryId,id:item.grantha.id})}); alert(res.message); if(res.success){currentIndex=-1;closeInlineForm();await fetchAllData();} } catch(err){alert(err.message);}
}

async function saveFormData() {
    if (!currentUser) return alert("सम्पादनाय प्रवेशः आवश्यकः।");
    const catId = $('form-category').value;
    const dSa = $('form-darshana-sa').value.trim();
    if (!catId) return alert("मुख्य-विभागः चयननीयः।");
    if (!dSa) return alert("ग्रन्थस्य नाम आवश्यकम्।");

    const path = [...document.querySelectorAll('.path-level-input')].map(i => i.value.trim()).filter(Boolean);
    const sections = [...document.querySelectorAll('#dynamic-sections-container > div')].map(div => ({
        heading: div.querySelector('.sec-heading').value.trim(),
        text: div.querySelector('.sec-text').value
    })).filter(s => s.heading || s.text);

    const mode = $('form-mode').value;
    let granthaObj;
    const originalGranthaId = $('form-original-grantha-id').value;
    const originalCategoryId = $('form-original-category-id').value;
    const originalNodeIndex = parseInt($('form-original-node-index').value, 10);

    if (mode === 'edit' && originalGranthaId && originalCategoryId && originalNodeIndex >= 0) {
        const oldGrantha = masterGranthas.find(g => g.category_id === originalCategoryId && g.id === originalGranthaId);
        if (!oldGrantha || !Array.isArray(oldGrantha.nodes) || !oldGrantha.nodes[originalNodeIndex]) {
            return alert("सम्पाद्यः पाठः न प्राप्तः।");
        }

        // Preserve the old node removal logically; if category/grantha changes, server handles deletion.
        granthaObj = JSON.parse(JSON.stringify(oldGrantha));
        granthaObj.id = originalGranthaId;
        granthaObj.name_sa = dSa;
        granthaObj.category_id = catId;
        granthaObj.nodes[originalNodeIndex] = {path, sections};
        granthaObj._edit = {old_category_id: originalCategoryId, old_id: originalGranthaId, node_index: originalNodeIndex};
    } else {
        const granthaId = getEnglishSlug(dSa);
        granthaObj = masterGranthas.find(g => g.category_id === catId && g.id === granthaId);
        if (granthaObj) {
            granthaObj = JSON.parse(JSON.stringify(granthaObj));
            granthaObj.nodes = Array.isArray(granthaObj.nodes) ? granthaObj.nodes : [];
            granthaObj.nodes.push({path, sections});
        } else {
            granthaObj = {id: granthaId, name_sa:dSa, category_id:catId, nodes:[{path, sections}]};
        }
    }

    try {
        const res = await apiFetch('/api/save', {method:'POST', body:JSON.stringify(granthaObj)});
        alert(res.message);
        if (res.success) {
            closeInlineForm();
            await fetchAllData();
        }
    } catch (err) { alert(err.message); }
}

document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowLeft') navigate(-1);
    if (e.key === 'ArrowRight') navigate(1);
});
