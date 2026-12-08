const test = require("node:test");
const assert = require("node:assert/strict");
const { access, canAccess, validId } = require("../src/middleware/resourceAccess");
const { date, money } = require("../src/middleware/validation");
const { validateDates, validateTransition } = require("../src/utils/bookingRules");
const { rateLimit } = require("../src/middleware/rateLimit");

const owner = {id: 4, role: "landlord"}, tenant = {id: 5, role: "tenant"};
const record = {landlordId: 4, guestId: 5};
test("ownership rules deny cross-account and wrong-role operations", () => {
  assert.equal(canAccess(owner, record, "owner"), true);
  assert.equal(canAccess(tenant, record), true);
  assert.equal(canAccess(tenant, record, "owner"), false);
  assert.equal(canAccess({...owner,id:6}, record), false);
  assert.equal(canAccess({...tenant,id:6}, record), false);
  assert.equal(canAccess({id:8,role:"admin"}, record), true);
  assert.equal(canAccess({id:8,role:"admin"}, undefined), false);
});
function response() { return { code: 200, status(n) { this.code = n; return this; }, json(b) { this.body = b; return this; }, set() {} }; }
test("middleware rejects a foreign booking and does not call the handler", async () => {
  const db = {execute: async (query, params) => { assert.deepEqual(params,["11"]); return [[record]]; }};
  const req = {user:{...tenant,id:6},params:{id:"11"}};
  const res = response();
  await access("booking","id","read","params",db)(req,res,()=>assert.fail("handler reached"));
  assert.equal(res.code,404);
});
test("middleware allows owner and derives financial owner", async () => {
  const db = {execute: async () => [[record]]};
  const req = {user:owner,body:{bookingId:"11"}};
  let called = false;
  await access("booking","bookingId","owner","body",db)(req,response(),err=>{assert.ifError(err);called=true;});
  assert.equal(called,true);
  assert.equal(req.resourceOwner,4);
});
test("invalid IDs, calendar dates and amounts are rejected", () => {
  for (const x of [null,{},0,-1,"1.5","01","1e2",2147483648]) assert.equal(validId(x),false);
  assert.equal(validId("11"),true);
  assert.equal(date("2025-02-29"),false);
  assert.equal(date("2024-02-29"),true);
  for (const x of [0,-1,"1e3","0.001",Infinity,{},100000000]) assert.equal(money(x),false);
  assert.equal(money("1000.25"),true);
});
test("booking rules support open-ended dates and prevent invalid transitions", () => {
  assert.doesNotThrow(()=>validateDates("2026-12-08",null));
  assert.throws(()=>validateDates("2026-12-08","2026-12-08"));
  assert.throws(()=>validateDates("2026-12-08","2026-12-07"));
  assert.doesNotThrow(()=>validateTransition("pending","active"));
  assert.throws(()=>validateTransition("cancelled","active"));
  assert.throws(()=>validateTransition("pending","completed"));
});
test("rate limit rejects excess requests and resets the window", () => {
  let time = 1000;
  const limit = rateLimit({limit:2,windowMs:1000,now:()=>time});
  let passed = 0;
  for (let i=0;i<3;i++) {
    const res=response();
    limit({ip:"local"},res,()=>passed++);
    assert.equal(res.code,i===2?429:200);
  }
  time+=1000;
  limit({ip:"local"},response(),()=>passed++);
  assert.equal(passed,3);
});
