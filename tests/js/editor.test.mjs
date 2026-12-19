// The editor's helpers that do not need a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTree, sectionsToIssueText, issueUrl, nameLines, partNames, sectionsForNode, alsoLabel,
  groupParts, partToggle,
} from '../../site/assets/js/editor.js';
import { parseRoute, href } from '../../site/assets/js/ui.js';

test('tree keeps document order and nests levels', () => {
  const tree = buildTree([
    { path: ['अ१', 'आ१', 'सू१'] },
    { path: ['अ१', 'आ१', 'सू२'] },
    { path: ['अ२'] },
    { path: [] },
  ]);
  assert.deepEqual(tree.children.map((c) => c.name), ['अ१', 'अ२']);
  assert.equal(tree.children[0].index, -1);
  assert.deepEqual(tree.children[0].children[0].children.map((c) => c.index), [0, 1]);
  assert.equal(tree.children[1].index, 2);
  assert.equal(tree.index, 3);
});

test('sections become the format tools/issue_to_content.py reads', () => {
  const text = sectionsToIssueText([
    { heading: 'सूत्रम्', text: 'पंक्तिः १\nपंक्तिः २' },
    { heading: 'भाष्यम्', text: 'व्याख्या' },
  ]);
  assert.equal(text, '## सूत्रम्\nपंक्तिः १\nपंक्तिः २\n\n## भाष्यम्\nव्याख्या');
});

test('a passage without part names is sent as plain text', () => {
  assert.equal(sectionsToIssueText([{ heading: '', text: 'मूलपाठः' }]), 'मूलपाठः');
  assert.equal(sectionsToIssueText([{ heading: '', text: 'अ' }, { heading: '', text: 'ब' }]), 'अ\n\n## \nब');
});

test('part names come from the grantha, never from a fixed list', () => {
  assert.deepEqual(nameLines(' मूलम्\n\nव्याख्या\nमूलम्'), ['मूलम्', 'व्याख्या']);
  const g = { nodes: [{ sections: [{ heading: 'कारिका', text: 'x' }, { heading: '', text: 'y' }] }, { sections: [{ heading: 'वृत्तिः', text: 'z' }] }] };
  assert.deepEqual(partNames({ section_names: [] }, g), ['कारिका', 'वृत्तिः']);
  assert.deepEqual(partNames({ section_names: ['मूलम्'] }, g), ['मूलम्']);
  assert.deepEqual(partNames({ section_names: [] }, null), []);
});

test('issue link fills the form fields', () => {
  const url = new URL(issueUrl({ repo: 'o/r' }, { grantha: 'न्यायसूत्राणि', path: 'अ१\nआ१', empty: '' }));
  assert.equal(url.origin + url.pathname, 'https://github.com/o/r/issues/new');
  assert.equal(url.searchParams.get('template'), 'contribution.yml');
  assert.equal(url.searchParams.get('grantha'), 'न्यायसूत्राणि');
  assert.equal(url.searchParams.get('path'), 'अ१\nआ१');
  assert.equal(url.searchParams.has('empty'), false);
});

test('routes round-trip through links', () => {
  const path = ['प्रथमोऽध्यायः', 'सूत्रम्–१'];
  const r = parseRoute(href.node('nyayasootrani', path));
  assert.deepEqual(r, { name: 'node', id: 'nyayasootrani', path });
  assert.deepEqual(parseRoute(href.search('न्याय', 'all')), { name: 'search', q: 'न्याय', c: 'all', n: 1 });
  const c = parseRoute(href.contribute({ g: 'x', p: JSON.stringify(path), mode: 'edit' }));
  assert.deepEqual(c, { name: 'contribute', g: 'x', p: path, mode: 'edit' });
  assert.equal(parseRoute('#/contribute?p=notjson').p, null);
  assert.equal(parseRoute('#main').name, 'home');
});

test('a joint commentary is shown under every passage it explains, in the part order', () => {
  const g = {
    section_names: ['सूत्रम्', 'उपस्कारः', 'विवृतिः', 'भाष्यम्'],
    nodes: [
      { path: ['अ', 'सू२३'], sections: [
        { heading: 'सूत्रम्', text: 'क' },
        { heading: 'उपस्कारः', text: 'सह', also: [['अ', 'सू२४'], ['अ', 'सू२५']] },
        { heading: 'भाष्यम्', text: 'भ२३' }] },
      { path: ['अ', 'सू२४'], sections: [
        { heading: 'सूत्रम्', text: 'ख' },
        { heading: 'भाष्यम्', text: 'भ२४', also: [['अ', 'सू२५']] }] },
      { path: ['अ', 'सू२५'], sections: [{ heading: 'सूत्रम्', text: 'ग' }] },
    ],
  };
  const at25 = sectionsForNode(g, g.nodes[2]);
  assert.deepEqual(at25.map((s) => s.heading), ['सूत्रम्', 'उपस्कारः', 'भाष्यम्']);
  assert.deepEqual(at25[1].from, ['अ', 'सू२३']);
  assert.deepEqual(at25[1].members, [['अ', 'सू२३'], ['अ', 'सू२४'], ['अ', 'सू२५']]);
  const at24 = sectionsForNode(g, g.nodes[1]);
  assert.deepEqual(at24.map((s) => s.heading), ['सूत्रम्', 'उपस्कारः', 'भाष्यम्']);
  assert.equal(at24[2].from, null);
  assert.equal(sectionsForNode(g, g.nodes[0])[0].members.length, 0);
});

test('joint places are written as sibling names, others in full', () => {
  assert.equal(alsoLabel(['अ', 'सू२४'], ['अ', 'सू२३']), 'सू२४');
  assert.equal(alsoLabel(['ब', 'सू१'], ['अ', 'सू२३']), 'ब › सू१');
  assert.equal(sectionsToIssueText([{ heading: 'उपस्कारः', text: 'सह', also: ['सू२४'] }]), '## उपस्कारः\n@ सू२४\nसह');
});

test('commentaries on the mūla and on the Dīpikā stand in their own groups', () => {
  const g = {
    section_names: ['मूलम्', 'न्यायबोधिनी', 'पदकृत्यम्', 'दीपिका', 'प्रकाशिका', 'किरणावली', 'वादः'],
    section_groups: [
      { name_sa: 'तर्कसङ्ग्रहव्याख्याः', sections: ['न्यायबोधिनी', 'पदकृत्यम्'] },
      { name_sa: 'दीपिकाव्याख्याः', sections: ['प्रकाशिका', 'किरणावली'] },
    ],
  };
  const parts = ['मूलम्', 'न्यायबोधिनी', 'पदकृत्यम्', 'दीपिका', 'प्रकाशिका', 'किरणावली']
    .map((heading) => ({ heading, text: 'x' }));
  const items = groupParts(g, parts);
  assert.deepEqual(items.map((it) => (it.group ? it.group.name_sa : it.part.heading)),
    ['मूलम्', 'तर्कसङ्ग्रहव्याख्याः', 'दीपिका', 'दीपिकाव्याख्याः']);
  assert.deepEqual(items[1].parts.map((p) => p.index), [1, 2]);
  assert.equal(partToggle(g, 'मूलम्'), null);
  assert.deepEqual(partToggle(g, 'दीपिका'), { open: true });
  assert.deepEqual(partToggle(g, 'पदकृत्यम्'), { open: false });
  assert.equal(partToggle({ section_names: ['मूलम्', 'भाष्यम्'] }, 'भाष्यम्'), null);
  assert.deepEqual(groupParts({}, parts).map((it) => it.part.heading), parts.map((p) => p.heading));
});
