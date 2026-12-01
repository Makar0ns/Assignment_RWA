// Jest counts test.failing as passed when the expected assertion fails. Make the
// distinction visible so a green run cannot be mistaken for working validation.
module.exports = class KnownDefectsReporter {
  onRunComplete(_contexts, results) {
    const cases = results.testResults.flatMap(result => result.testResults);
    const defects = cases.filter(result => result.fullName.includes('KNOWN DEFECT:'));
    if (!defects.length) return;
    const reproduced = defects.filter(result => result.status === 'passed');
    process.stdout.write(`\nKnown-defect regressions: ${reproduced.length}/${defects.length} expected failures reproduced.\n`);
    process.stdout.write('These are existing app defects, not successful feature checks:\n');
    for (const result of defects) process.stdout.write(`  - ${result.fullName}\n`);
  }
};
