export async function checkDomainFixtures(assert, fixture, url) {
  function get(path, scene = fixture.initialScene) {
    return (fixture.scenes[scene].routes['GET ' + path] ?? fixture.routes['GET ' + path]).body;
  }

  const prior=get('/scim/v2/Users').Resources[0];
  const [,reopened]=get('/scim/events','peopleArrived').events;
  assert.equal(prior.externalId,reopened.resource.externalId);
  assert.notEqual(prior.id,reopened.resource.id);
  assert.equal(prior.id,get('/checkins')[0].term);
  assert.equal(get('/schedule/full','advanceRoster').complete,false);
  assert.deepEqual(get('/schedule/deltas','advanceRoster').events.map(row=>row.seq),[22,22]);
  assert.deepEqual(get('/schedule/deltas','rosterComplete').events.map(row=>row.seq),[20,21,22]);
  assert.equal(get('/scim/events','corrected').events[0].resource.id,reopened.resource.id);
  assert.notEqual(get('/scim/events','corrected').events[0].resource.externalId,reopened.resource.externalId);
}
