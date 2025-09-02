const assert = require('assert');
const { computeStats } = require('./stats');

function testStats() {
  const videos = [
    { completed: true, dateCompleted: '2025-01-03' },
    { completed: true, dateCompleted: '2025-01-02' },
    { completed: false },
    { completed: true, dateCompleted: '2025-01-01' }
  ];
  const stats = computeStats(videos);
  assert.strictEqual(stats.total, 4);
  assert.strictEqual(stats.completed, 3);
  assert.strictEqual(stats.percentage, 75);
  assert.strictEqual(stats.streak, 3);
  console.log('All tests passed');
}

if (require.main === module) {
  testStats();
}
