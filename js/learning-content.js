(() => {
  'use strict';

  window.learningModules = window.learningModules || {};
  window.learningModules.electrical = window.learningModules.electrical || {};
  const electrical = window.learningModules.electrical;
  electrical.sections = Array.isArray(electrical.sections) ? electrical.sections : [];

  function registerSections(newSections) {
    const existingIds = new Set(electrical.sections.map((s) => s && s.id).filter(Boolean));
    for (const sec of newSections) {
      if (!sec || !sec.id || existingIds.has(sec.id)) continue;
      electrical.sections.push(sec);
      existingIds.add(sec.id);
    }
  }

  registerSections([
    {
      id: 'eim-nc2-overview',
      title: 'TESDA EIM NC II Reviewer Overview',
      summary: 'Core competencies, safety standards, conduit bending, and circuit verification.'
    },
    {
      id: 'eim-nc2-practice-exam',
      title: 'Practice Exam & Answer Key',
      summary: 'Scenario-based troubleshooting and code-compliance questions.'
    },
    {
      id: 'eim-nc2-glossary',
      title: 'Electrical Glossary & PPE Cards',
      summary: 'Terminology, insulated hand tools, and hazard-area reference cards.'
    }
  ]);
})();
